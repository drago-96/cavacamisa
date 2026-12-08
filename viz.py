#!/usr/bin/env python3
"""Figures (PNG) and the static web pages.

  ./viz.py site [--out site] [--runs runs/full]   web/ + data/{summary,basins}.js -> open site/index.html
       [--known-only] [--long N] [--artifact [--url URL]]
                                                   only known_cycles.txt (+ N long games); for a claude.ai artifact
  ./viz.py game DEAL [--rule must] [--out figures] the trick-by-trick strip of one game, as PNG
  ./viz.py hist [--dir runs/full] [--out figures]  game lengths (steps, captures): PNGs + summary

More commands (nearmiss, wins) come with VIZ_PLAN.md's milestones.
"""
import argparse
import datetime
import json
import os
import shutil

import analysis as A

HERE = os.path.dirname(os.path.abspath(__file__))
DEAL_2017 = "0030202030310000031000100200002000000010"

# D3 for the artifact build, from the CDN (the artifact's content policy allows it): the
# version and SHA-256 pinned in the Makefile (make vendor), checked by the browser.
D3_CDN = "https://cdn.jsdelivr.net/npm/d3@7.9.2/dist/d3.min.js"
D3_SRI = "sha256-kSERCY6plQOm9JZzYdK73J2/WM+cZ4yOJ+WwLRoH8ME="

# Same colors as web/style.css (light mode): card values 0-3, ink, loops.
COLORS = dict(surface="#ffffff", ink="#191919", ink2="#666666", hair="#e7e7e7", axis="#c2c2c2",
              loop="#6a4ce2", cards=["#dcdcdc", "#257de0", "#f47230", "#00b894"])


def site_data(run_dir, known_only=False, long_games=3):
    """Presets and cycles for the pages (window.CVC_DATA), and every basin for
    basin.html (window.CVC_BASINS: per cycle, states as [leader, follower, next, dist],
    see analysis.basin_graph). known_only: only the cycles of known_cycles.txt and no run
    progress; long_games: how many of the run's longest finite games become presets."""
    have_run = bool(run_dir) and os.path.isdir(run_dir)
    cyc = A.all_cycles(None if known_only else run_dir)
    graphs = {c["n"]: A.basin_graph(c) for c in cyc}
    presets = [dict(label="The first infinite game found (2017)", deal=DEAL_2017, kind="start")]
    for c in cyc:
        presets.append(dict(label=f"Cycle {c['n']}{'' if c['known'] else ' (new)'}: "
                                  f"repeats every {c['period_steps']} cards", deal=c["deals"][0], kind="cycle"))
    if have_run and long_games:
        longest = sorted((r for r in A.run_records(run_dir) if r[2] != "loop"), key=lambda r: -r[3])[:long_games]
        for _, deal, outcome, steps, _ in longest:
            presets.append(dict(label=f"Long finite game: {steps:,} cards, {outcome} wins", deal=deal, kind="long"))
    cycles = [dict(n=c["n"], id=c["id"], known=c["known"], period_steps=c["period_steps"],
                   period_tricks=c["period_tricks"], swapped=c["swapped"], states=c["states"],
                   deals=len(c["deals"]), max_dist=max(st[3] for st in graphs[c["n"]])) for c in cyc]
    basins = [dict(n=c["n"], id=c["id"], known=c["known"], period_steps=c["period_steps"],
                   period_tricks=c["period_tricks"], swapped=c["swapped"], rule=c["rule"],
                   states=graphs[c["n"]]) for c in cyc]
    out = dict(generated=datetime.date.today().isoformat(), cycles=cycles, presets=presets)
    if have_run and not known_only:
        plan = A.O.load_plan(run_dir)
        done = sum(A.O.shard_state(run_dir, i, sh)[1] for i, sh in enumerate(plan["shards"]))
        all_masks = sum(sh["count"] for sh in plan["shards"])
        out["run"] = dict(masks=done, fraction=done / all_masks, space=all_masks * A.O.NPAT)
    return out, basins


def cmd_site(a):
    if not a.artifact and not os.path.exists(os.path.join(HERE, "web", "vendor", "d3.min.js")):
        print("note: web/vendor/d3.min.js is missing (make vendor); pages that need D3 won't work")
    skip = ("tests", "vendor") if a.artifact else ("tests",)
    shutil.copytree(os.path.join(HERE, "web"), a.out, dirs_exist_ok=True, ignore=shutil.ignore_patterns(*skip))
    os.makedirs(os.path.join(a.out, "data"), exist_ok=True)
    long_games = a.long if a.long is not None else 0 if a.known_only else 3
    data, basins = site_data(a.runs, a.known_only, long_games)
    if a.artifact:
        # index.html routes the other pages by #hash (web/nav.js); D3 comes from the CDN.
        data["artifact"] = True
        if a.url:
            data["site_url"] = a.url
        path = os.path.join(a.out, "basin.html")
        html = open(path).read()
        tag = '<script src="vendor/d3.min.js" onerror="void 0"></script>'
        assert tag in html
        open(path, "w").write(html.replace(tag, f'<script src="{D3_CDN}" integrity="{D3_SRI}" crossorigin="anonymous"></script>'))
    with open(os.path.join(a.out, "data", "summary.js"), "w") as f:
        f.write("window.CVC_DATA = " + json.dumps(data, indent=1) + ";\n")
    with open(os.path.join(a.out, "data", "basins.js"), "w") as f:
        f.write("window.CVC_BASINS = [\n" + ",\n".join(json.dumps(b, separators=(",", ":")) for b in basins) + "\n];\n")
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


SUPER = str.maketrans("-0123456789", "⁻⁰¹²³⁴⁵⁶⁷⁸⁹")


def sci(x, digits=2):
    """1.23·10¹³"""
    e = int(f"{x:e}".split("e")[1])
    return f"{x / 10**e:.{digits}f}·10{str(e).translate(SUPER)}"


LENGTHS = dict(steps=dict(title="Game length in cards played (steps)", unit="cards", axis="cards played, n", bin=10),
               captures=dict(title="Game length in tricks (captures)", unit="tricks", axis="tricks, n", bin=2))


def hist_figure(run, name):
    """Two panels for one length measure: the distribution, and P(length >= n) with an
    exponential fit to the tail and the levels of one game in the covered part and in
    the whole space."""
    import matplotlib.pyplot as plt
    import numpy as np

    C = COLORS
    h = run[name]
    st, fit = A.length_summary(h), A.tail_fit(h)
    N, space, L = st["games"], run["space"], LENGTHS[name]
    n = np.arange(len(h))
    S = A.survival(h) / N
    fit_cov = A.fit_longest(fit, N)
    x_end = max(st["max"], A.fit_longest(fit, space)) * 1.04

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 4.6), dpi=150)
    fig.subplots_adjust(left=0.06, right=0.985, top=0.74, bottom=0.12, wspace=0.14)
    for ax in (ax1, ax2):
        for side in ("top", "right"):
            ax.spines[side].set_visible(False)
        for side in ("left", "bottom"):
            ax.spines[side].set_color(C["axis"])
        ax.tick_params(colors=C["ink2"], labelsize=8, length=3)
        ax.grid(axis="y", color=C["hair"], lw=0.6)
        ax.set_axisbelow(True)
        ax.set_xlim(0, x_end)
        ax.set_xlabel(L["axis"], fontsize=8.5, color=C["ink2"])

    # left: share of games per unit of length, in bins of L["bin"] (the far tail has 0-2 games per value)
    w = L["bin"]
    hb = np.add.reduceat(h, np.arange(0, len(h), w))
    xb = np.arange(len(hb)) * w + (w - 1) / 2
    ok = hb > 0
    ax1.semilogy(xb[ok], hb[ok] / (N * w), color=C["ink"], lw=1.0, drawstyle="steps-mid")
    ax1.set_title(f"Share of games lasting n {L['unit']} (bins of {w})", loc="left", fontsize=9.5, color=C["ink"])
    ax1.text(0.98, 0.97, f"median {st['median']:,}   mean {st['mean']:.1f}\n99% of games ≤ {st['p99']:,}"
             f"   99.9% ≤ {st['p999']:,}\nlongest {st['max']:,}", transform=ax1.transAxes, ha="right", va="top",
             fontsize=8, color=C["ink2"], linespacing=1.5)

    # right: share of games lasting at least n, with the exponential fit
    ok = S > 0
    ax2.semilogy(n[ok], S[ok], color=C["ink"], lw=1.6, label="observed")
    xs = np.linspace(fit["lo"], x_end, 300)
    ax2.semilogy(xs, np.exp(fit["a"] - fit["decay"] * xs), color=C["ink2"], lw=1.1, ls=(0, (5, 3)),
                 label=f"exponential fit (n = {fit['lo']:,}–{fit['hi']:,}): halves every {fit['halving']:.1f} {L['unit']}")
    for y, text, k, va in ((1 / N, f"1 game in the part covered so far ({sci(N)})", 1.6, "bottom"),
                           (1 / space, f"1 game in the whole space ({sci(space)} deals)", 1 / 1.6, "top")):
        ax2.axhline(y, color=C["axis"], lw=0.8, ls=":")
        ax2.text(x_end * 0.01, y * k, text, fontsize=7.5, color=C["ink2"], va=va)
    ax2.plot([st["max"]], [1 / N], "o", ms=4.5, color=C["ink"])
    ax2.annotate(f"longest so far: {st['max']:,}", (st["max"], 1 / N), xytext=(-6, -14), textcoords="offset points",
                 ha="right", fontsize=7.5, color=C["ink"])
    ax2.set_ylim(1 / space / 40, 1.6)
    ax2.set_title(f"Share of games lasting at least n {L['unit']}", loc="left", fontsize=9.5, color=C["ink"])
    leg = ax2.legend(loc="upper right", fontsize=7.5, frameon=False, handlelength=2.6)
    for t in leg.get_texts():
        t.set_color(C["ink2"])

    counts = run["counts"]
    fig.text(0.06, 0.965, L["title"], fontsize=11.5, fontweight="bold", color=C["ink"], va="top")
    fig.text(0.06, 0.905, f"{N:,} finished games so far: {run['fraction']:.1%} of the masks ({counts['loop']} infinite deals "
             "not counted). This part is the start of the colex mask order, a biased sample.",
             fontsize=8.5, color=C["ink2"], va="top")
    fig.text(0.06, 0.86, f"P(length ≥ n) falls by half every {fit['halving']:.1f} {L['unit']}. Further out the "
             f"observed tail bends lower: the fit expects the longest covered game near {fit_cov:,.0f} {L['unit']}, "
             f"the longest is {st['max']:,}.", fontsize=8.5, color=C["ink2"], va="top")
    return fig, st, fit


def cmd_hist(a):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    run = A.load_run(a.dir)
    os.makedirs(a.out, exist_ok=True)
    rows = {}
    for name in ("steps", "captures"):
        fig, st, fit = hist_figure(run, name)
        path = os.path.join(a.out, f"lengths_{name}.png")
        fig.savefig(path, facecolor=COLORS["surface"])
        plt.close(fig)
        print(path)
        rows[name] = dict(st, halving=fit["halving"], fit=f"{fit['lo']}-{fit['hi']}",
                          naive=A.fit_longest(fit, run["space"]))
    print(f"\n{run['shards']} shards, {run['fraction']:.2%} of the masks (biased: colex order), "
          f"{run['counts']['games']:,} deals of {run['space']:,}")
    fmt = dict(games="{:,}", mean="{:.2f}", median="{:,}", p99="{:,}", p999="{:,}", max="{:,}",
               halving="{:.1f}", fit="{}", naive="{:,.0f}")
    label = dict(games="finished games", mean="mean", median="median", p99="99th percentile",
                 p999="99.9th percentile", max="longest", halving="tail halves every",
                 fit="tail fit range", naive="fit's longest in space")
    print(f"{'':24}{'steps':>20}{'captures':>20}")
    for k, f in fmt.items():
        print(f"{label[k]:24}{f.format(rows['steps'][k]):>20}{f.format(rows['captures'][k]):>20}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("site")
    p.add_argument("--out", default=os.path.join(HERE, "site"))
    p.add_argument("--runs", default=os.path.join(HERE, "runs", "full"), help="run folder for new cycles and long games")
    p.add_argument("--known-only", action="store_true", help="only the cycles of infinite/known_cycles.txt, no run data")
    p.add_argument("--long", type=int, help="how many of the run's longest finite games to offer (default 3, 0 with --known-only)")
    p.add_argument("--artifact", action="store_true", help="build for a claude.ai artifact (hash routing, D3 from the CDN)")
    p.add_argument("--url", help="the artifact's address, for shareable links (with --artifact)")
    p = sub.add_parser("game")
    p.add_argument("deal")
    p.add_argument("--rule", choices=("empty", "must"), default="empty")
    p.add_argument("--laps", type=int, default=2, help="laps of the cycle to draw (infinite games)")
    p.add_argument("--out", default=os.path.join(HERE, "figures"))
    p = sub.add_parser("hist")
    p.add_argument("--dir", default=os.path.join(HERE, "runs", "full"), help="run folder")
    p.add_argument("--out", default=os.path.join(HERE, "figures"))
    a = ap.parse_args()
    {"site": cmd_site, "game": cmd_game, "hist": cmd_hist}[a.cmd](a)


if __name__ == "__main__":
    main()
