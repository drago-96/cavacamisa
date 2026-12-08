#!/usr/bin/env python3
"""Figures (PNG) and the static web pages.

  ./viz.py site [--out site] [--runs runs/full]   web/ + data/summary.js -> open site/index.html
  ./viz.py game DEAL [--rule must] [--out figures] the trick-by-trick strip of one game, as PNG

More commands (hist, nearmiss, wins) come with VIZ_PLAN.md's milestones.
"""
import argparse
import datetime
import json
import os
import shutil

import analysis as A

HERE = os.path.dirname(os.path.abspath(__file__))
DEAL_2017 = "0030202030310000031000100200002000000010"

# Same colors as web/style.css (light mode): card values 0-3, ink, loops.
COLORS = dict(surface="#ffffff", ink="#191919", ink2="#666666", hair="#e7e7e7", loop="#6a4ce2",
              cards=["#dcdcdc", "#257de0", "#f47230", "#00b894"])


def site_data(run_dir):
    """Presets and cycles for the pages (window.CVC_DATA)."""
    cyc = A.all_cycles(run_dir)
    presets = [dict(label="The first infinite game found (2017)", deal=DEAL_2017)]
    for c in cyc:
        presets.append(dict(label=f"Cycle {c['n']}{'' if c['known'] else ' (new)'}: "
                                  f"repeats every {c['period_steps']} cards", deal=c["deals"][0]))
    if run_dir and os.path.isdir(run_dir):
        longest = sorted((r for r in A.run_records(run_dir) if r[2] != "loop"), key=lambda r: -r[3])[:3]
        for _, deal, outcome, steps, _ in longest:
            presets.append(dict(label=f"Long finite game: {steps:,} cards, {outcome} wins", deal=deal))
    cycles = [dict(n=c["n"], id=c["id"], known=c["known"], period_steps=c["period_steps"],
                   period_tricks=c["period_tricks"], swapped=c["swapped"], states=c["states"],
                   deals=len(c["deals"])) for c in cyc]
    out = dict(generated=datetime.date.today().isoformat(), cycles=cycles, presets=presets)
    if run_dir and os.path.isdir(run_dir):
        plan = A.O.load_plan(run_dir)
        done = sum(A.O.shard_state(run_dir, i, sh)[1] for i, sh in enumerate(plan["shards"]))
        out["run"] = dict(masks=done, fraction=done / sum(sh["count"] for sh in plan["shards"]))
    return out


def cmd_site(a):
    if not os.path.exists(os.path.join(HERE, "web", "vendor", "d3.min.js")):
        print("note: web/vendor/d3.min.js is missing (make vendor); pages that need D3 won't work")
    shutil.copytree(os.path.join(HERE, "web"), a.out, dirs_exist_ok=True, ignore=shutil.ignore_patterns("tests"))
    os.makedirs(os.path.join(a.out, "data"), exist_ok=True)
    data = site_data(a.runs)
    with open(os.path.join(a.out, "data", "summary.js"), "w") as f:
        f.write("window.CVC_DATA = " + json.dumps(data, indent=1) + ";\n")
    print(f"site written to {a.out}/ ({len(data['cycles'])} cycles, {len(data['presets'])} presets)"
          f" - open {os.path.join(a.out, 'index.html')}")


def strip_rows(g, laps=2):
    """Rows of the strip, as in web/game.js: (A's hand, B's hand, leader) at each trick
    start; infinite games get `laps` laps of the cycle, finite games end with the hands
    at the end (leader None)."""
    rp = A.replay(g["deal"], g["rule"])
    rows = [(a, b, who) for a, b, who, _ in rp["starts"]]
    if g["outcome"] == "loop":
        cycle = rows[g["mu_tricks"]:]
        for lap in range(1, laps):
            flip = g["swapped"] and lap % 2 == 1
            rows += [(b, a, 1 - w) if flip else (a, b, w) for a, b, w in cycle]
    else:
        rows.append(rp["end"] + (None,))
    return rows


def cmd_game(a):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import numpy as np
    from matplotlib.colors import to_rgb

    g = A.game(a.deal, a.rule)
    rows = strip_rows(g, a.laps)
    n = len(rows)
    # Image units: a card is 6 wide; rows get flatter for long games.
    px, gut = 7, 12
    py = 7 if n <= 100 else 4 if n <= 250 else 3
    cw, ch = px - 1, py - 1
    half = 40 * px
    W, H = 2 * half + gut, n * py
    img = np.ones((H, W, 3)) * np.array(to_rgb(COLORS["surface"]))
    cards = [np.array(to_rgb(c)) for c in COLORS["cards"]]
    for i, (ah, bh, who) in enumerate(rows):
        y = i * py
        for j, v in enumerate(ah):
            x = half - (j + 1) * px
            img[y:y + ch, x:x + cw] = cards[v]
        for j, v in enumerate(bh):
            x = half + gut + j * px + 1
            img[y:y + ch, x:x + cw] = cards[v]
        if who is not None:
            x = half + 3 if who == 0 else half + gut - 5
            img[y + max(0, ch // 2 - 1):y + max(1, ch // 2 + 1), x:x + 2] = to_rgb(COLORS["ink"])

    # Figure in the same units, 2 pixels per unit: margins left 46, right 175, top 58, bottom 14.
    L, Rm, T, B = 46, 175, 58, 14
    FW, FH = L + W + Rm, T + H + B
    dpi, scale = 100, 2
    fig = plt.figure(figsize=(FW * scale / dpi, FH * scale / dpi), dpi=dpi)
    ax = fig.add_axes([L / FW, B / FH, (W + Rm - 5) / FW, H / FH])
    ax.imshow(img, interpolation="nearest", aspect="auto", extent=(0, W, H, 0))
    ax.set_xlim(0, W + Rm - 5)
    ax.set_ylim(H, 0)
    ax.set_axis_off()
    every = 5 if n <= 60 else 10 if n <= 150 else 50
    for i in range(n):
        if i == 0 or (i + 1) % every == 0 or rows[i][2] is None:
            ax.text(-8, i * py + ch / 2, "end" if rows[i][2] is None else f"{i + 1}",
                    ha="right", va="center", fontsize=7, color=COLORS["ink2"])
    ax.text(half - 4, -6, "A's hand  ←", ha="right", va="bottom", fontsize=8, color=COLORS["ink2"])
    ax.text(half + gut + 4, -6, "→  B's hand", ha="left", va="bottom", fontsize=8, color=COLORS["ink2"])

    bx = W + 10
    if g["outcome"] == "loop":
        mu, P = g["mu_tricks"], g["period_tricks"]
        ax.plot([-4, bx - 4], [mu * py - 0.5] * 2, color=COLORS["loop"], lw=1, ls=(0, (4, 3)))
        for lap in range(a.laps):
            y0, y1 = (mu + lap * P) * py, (mu + (lap + 1) * P) * py - 1
            ax.plot([bx - 4, bx, bx, bx - 4], [y0, y0, y1, y1], color=COLORS["loop"], lw=1.5)
            ax.text(bx + 6, y0 + 2, "cycle starts" if lap == 0 else f"lap {lap + 1}", va="top",
                    fontsize=8, color=COLORS["loop"], fontweight="bold")
        start = ("the deal is already on the cycle" if mu == 0
                 else f"entered after {mu} tricks ({g['mu_steps']:,} cards)")
        title = f"Infinite game: a cycle of {P} tricks ({g['period_steps']} cards), {start}"
    else:
        ax.text(bx - 4, (n - 1) * py + ch / 2, f"{g['outcome']} wins", va="center", fontsize=8,
                color=COLORS["ink"], fontweight="bold")
        title = f"{g['outcome']} wins after {g['steps']:,} cards and {g['captures']:,} tricks"
    fig.text(0.5, 1 - 6 / FH, f"{g['deal'][:20]} | {g['deal'][20:]}", ha="center", va="top",
             fontsize=9, family="monospace", color=COLORS["ink"])
    fig.text(0.5, 1 - 22 / FH, title, ha="center", va="top", fontsize=9, color=COLORS["ink"])
    lx = bx + 6
    for k, c in enumerate(COLORS["cards"]):
        y = H - 9 * (4 - k) - 2
        ax.add_patch(matplotlib.patches.Rectangle((lx, y - 3), 6, 6, color=c, lw=0))
        ax.text(lx + 10, y, f"{k}" + (" (other cards)" if k == 0 else ""), fontsize=7, color=COLORS["ink2"], va="center")
    ax.text(lx, H - 9 * 5 - 2, "●  leads the trick", fontsize=7, color=COLORS["ink2"], va="center")
    os.makedirs(a.out, exist_ok=True)
    path = os.path.join(a.out, f"game_{g['deal']}{'_must' if a.rule == 'must' else ''}.png")
    fig.savefig(path, dpi=dpi, facecolor=COLORS["surface"])
    plt.close(fig)
    print(path)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("site")
    p.add_argument("--out", default=os.path.join(HERE, "site"))
    p.add_argument("--runs", default=os.path.join(HERE, "runs", "full"), help="run folder for new cycles and long games")
    p = sub.add_parser("game")
    p.add_argument("deal")
    p.add_argument("--rule", choices=("empty", "must"), default="empty")
    p.add_argument("--laps", type=int, default=2, help="laps of the cycle to draw (infinite games)")
    p.add_argument("--out", default=os.path.join(HERE, "figures"))
    a = ap.parse_args()
    {"site": cmd_site, "game": cmd_game}[a.cmd](a)


if __name__ == "__main__":
    main()
