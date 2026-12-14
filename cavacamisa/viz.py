"""Figures (PNG) and the static web pages.

  python3 -m cavacamisa.viz site [--out site] [--runs runs/full]   web/ + data/{summary,basins}.js -> open site/index.html
       [--sample runs/random]                      (cycles of the run and one swap away; stats.html from the sample)
       [--known-only] [--long N] [--artifact [--url URL]]
                                                   only known_cycles.txt (+ N long games); for a claude.ai artifact
  python3 -m cavacamisa.viz game DEAL [--rule must] [--out figures] the trick-by-trick strip of one game, as PNG
  python3 -m cavacamisa.viz hist [--dir results/full] [--out figures]
                                                   game lengths (steps, captures): PNGs + summary; --dir is a
                                                   merged run (tracked) or a run folder such as runs/full
  python3 -m cavacamisa.viz wins [--dir runs/random] [--by 1] [--out figures]
                                                   P(A wins) by A's court cards, from cvc_sample: PNGs + table
  python3 -m cavacamisa.viz nearmiss [--runs runs/full] [--sample runs/random] [--controls 10] [--no-search]
                                                   swaps of two cards of every infinite deal: PNGs + table
"""
import argparse
import datetime
import json
import math
import os
import shutil

from . import ROOT, analysis as A

ALL_DEALS = math.comb(40, 12) * A.O.NPAT  # 193,584,473,082,000: court-card masks x patterns of the court cards
DEAL_2017 = "0030202030310000031000100200002000000010"

# D3 for the artifact build, from the CDN (the artifact's content policy allows it): the
# version and SHA-256 pinned in the Makefile (make vendor), checked by the browser.
D3_CDN = "https://cdn.jsdelivr.net/npm/d3@7.9.2/dist/d3.min.js"
D3_SRI = "sha256-kSERCY6plQOm9JZzYdK73J2/WM+cZ4yOJ+WwLRoH8ME="

# Same colors as web/style.css (light mode): card values 0-3, ink, loops.
COLORS = dict(surface="#ffffff", ink="#191919", ink2="#666666", hair="#e7e7e7", axis="#c2c2c2",
              loop="#6a4ce2", cards=["#dcdcdc", "#257de0", "#f47230", "#00b894"])
# P(A wins): B wins more (plum) <- 50% (neutral #efefef) -> A wins more (green). Two arms of 5 steps,
# interpolated in OKLab from the neutral to poles at OKLCH L 0.42, C 0.13, hues 330 and 130; lightness
# symmetric and monotone. Not blue/orange/aqua, which are the card values. Under simulated colour
# blindness the arms differ by OKLab dE 14 at the poles but only ~7 halfway, so cells carry their values.
DIVERGING = ["#722c6e", "#8c5387", "#a579a1", "#be9fba", "#d7c6d5", "#efefef",
             "#c7d0c0", "#a0b293", "#7b9467", "#57773b", "#345a00"]


def site_data(run_dir, known_only=False, long_games=3, sample_dir=None, position_dir=None):
    """Presets and cycles for the pages (window.CVC_DATA), and every basin for
    basin.html (window.CVC_BASINS: per cycle, states as [leader, follower, next, dist],
    see analysis.basin_graph). The cycles are those of known_cycles.txt, of the run and those
    one swap away from their infinite deals (analysis.swap_search), each with `found`: known,
    run or swaps. known_only: only the cycles of known_cycles.txt, no run progress and no
    random-deal statistics; long_games: how many of the run's longest finite games become
    presets; sample_dir: output of cvc_sample, for the lengths of random deals and the watcher's
    evaluation; position_dir: output of python3 -m cavacamisa.position formula (formula_density.json), for the
    evaluation's density alternative."""
    have_run = bool(run_dir) and os.path.isdir(run_dir)
    cyc = A.all_cycles(None if known_only else run_dir)
    if not known_only:
        cyc = A.swap_search(cyc)
    for c in cyc:
        c.setdefault("found", "known" if c["known"] else "run")
    graphs = {c["n"]: A.basin_graph(c) for c in cyc}
    # the pages word them (web/strings.js, "game.preset")
    presets = [dict(deal=DEAL_2017, kind="start")]
    for c in cyc:
        presets.append(dict(deal=c["deals"][0], kind="cycle", n=c["n"], known=c["known"], period=c["period_steps"]))
    if have_run and long_games:
        longest = sorted((r for r in A.run_records(run_dir) if r[2] != "loop"), key=lambda r: -r[3])[:long_games]
        for _, deal, outcome, steps, tricks in longest:
            presets.append(dict(deal=deal, kind="long", steps=steps, tricks=tricks, outcome=outcome))
    cycles = [dict(n=c["n"], id=c["id"], known=c["known"], found=c["found"], period_steps=c["period_steps"],
                   period_tricks=c["period_tricks"], swapped=c["swapped"], states=c["states"],
                   deals=len(c["deals"]), max_dist=max(st[3] for st in graphs[c["n"]])) for c in cyc]
    basins = [dict(n=c["n"], id=c["id"], known=c["known"], found=c["found"], period_steps=c["period_steps"],
                   period_tricks=c["period_tricks"], swapped=c["swapped"], rule=c["rule"],
                   states=graphs[c["n"]]) for c in cyc]
    out = dict(generated=datetime.date.today().isoformat(), cycles=cycles, presets=presets)
    # Home illustration: keep just the paths from balanced deals to Orbit 1.
    # States are ordered by distance, so one backwards pass reaches the ring.
    first = graphs[1]
    reached = {i for i, (leader, _, _, dist) in enumerate(first) if dist == 0 or len(leader) == 20}
    for i in reversed(range(len(first))):
        if i in reached:
            reached.add(first[i][2])
    index = {i: j for j, i in enumerate(sorted(reached))}
    out["orbit1"] = [[index[first[i][2]], int(len(first[i][0]) == 20)] for i in index]
    if have_run and not known_only:
        r = A.run_totals(run_dir)
        c = r["counts"]
        out["run"] = dict(masks=r["masks"], fraction=r["fraction"], space=r["space"],
                          games=c["games"], A=c["A"], B=c["B"], loop=c["loop"])
        if r["fraction"] == 1:  # the mean length of a finite game, in cards played (home page; exact only when complete)
            import numpy as np
            h = A.load_run(run_dir)["steps"]
            out["run"]["mean"] = round(float((np.arange(len(h)) * h).sum() / h.sum()), 2)
            deals = {d for cycle in cyc for d in cycle["deals"]}
            total = breaks = 0
            for deal in deals:
                for _, _, neighbour in A.swaps(deal):
                    total += 1
                    breaks += neighbour not in deals
            out["run"]["swaps"] = dict(total=total, breaks=breaks)
    if sample_dir and os.path.exists(os.path.join(sample_dir, "summary.txt")) and not known_only:
        import numpy as np
        smp = A.load_sample(sample_dir)
        h = smp["steps"]
        cum = np.cumsum(h)
        out["random"] = dict(games=int(h.sum()), median=int(np.searchsorted(cum, h.sum() / 2)),
                             mean=round(float((np.arange(len(h)) * h).sum() / h.sum()), 2))
        # the game watcher's rough evaluation (CVC.evaluate): the card-worth fit of the stats page
        f = A.card_weights(smp)
        out["eval"] = dict(c=f["c"], w=[float(x) for x in f["w"]], games=smp["summary"]["games"])
        # its switchable alternative (CVC.evaluateDensity): python3 -m cavacamisa.position formula, if run
        dpath = os.path.join(position_dir or "", "formula_density.json")
        if position_dir and os.path.exists(dpath):
            with open(dpath) as fh:
                d = json.load(fh)
            out["evalDensity"] = {k: d[k] for k in ("c", "w", "cards", "adjacent", "close1", "link", "positions")}
    return out, basins


def stats_data(sample_dir, run_dir=None):
    """The data of stats.html (window.CVC_STATS), from the output of cvc_sample: per starting hand
    [n1, n2, n3, games, A wins, loops, total cards, total tricks (of the finished games)]; the length
    histograms (index = length);
    the card-worth fits (A.card_weights: c, w, rel, total), the tail fits (A.tail_fit); if run_dir
    holds a run, `run`: its progress, outcome counts, length histograms, tail fits and longest games
    (the page's length charts use it); and `check`: numbers the page computes itself, for
    web/tests/test_stats.mjs."""
    import numpy as np
    smp = A.load_sample(sample_dir)
    S, h = smp["summary"], smp["hands"]
    hands = [[n1, n2, n3] + [int(h[k][n1, n2, n3]) for k in ("games", "A", "loop", "steps", "captures")]
             for n1 in range(5) for n2 in range(5) for n3 in range(5)]
    p = h["A"] / h["games"]
    fits, check = {}, {}
    for key, f in (("value", A.card_weights(smp)), ("count", A.card_weights(smp, equal=True))):
        fits[key] = dict(c=f["c"], w=[float(x) for x in f["w"]], rel=[float(x) for x in f["rel"]], total=f["total"])
        d = 100 * np.abs(f["p"] - p)
        check[f"miss_{key}"] = [float(d.max()), float(np.average(d, weights=h["games"]))]
    lengths, tails = {}, {}
    for key, hist in (("cards", smp["steps"]), ("tricks", smp["captures"])):
        lengths[key] = [int(x) for x in hist]
        tails[key] = A.tail_fit(hist)
        s = A.length_summary(hist)
        check[f"length_{key}"] = [s["median"], s["mean"], s["max"]]
        check[f"longest_{key}"] = float(A.fit_longest(tails[key], ALL_DEALS))
    w = A.wins_by_count(smp)
    lead = 50 * (w["p"] + w["p"][::-1] - 1)  # leading with x court cards vs following with x, in points
    check["lead"] = [float(np.abs(lead).max()), int(np.abs(lead).argmax())]
    check["A"] = S["A"] / S["games"]
    out = dict(sample={k: S[k] for k in ("rule", "seed", "games", "A", "B", "loop")}, hands=hands, fit=fits,
               lengths=lengths, tail=tails, all_deals=ALL_DEALS, check=check)
    # game lengths of the full search (exhaustive; while unfinished, its colex prefix is a biased sample)
    if run_dir and (os.path.isfile(os.path.join(run_dir, "plan.json")) or A.is_merged(run_dir)):
        r = A.load_run(run_dir)
        c = r["counts"]
        rec = [x for x in r["records"] if x[2] != "loop"]
        if c["games"] and rec:
            run = dict(fraction=r["fraction"], shards=r["shards"], of=r["of"],
                       games=c["games"], A=c["A"], B=c["B"], loop=c["loop"], lengths={}, tail={}, longest={})
            for key, hist, col in (("cards", r["steps"], 3), ("tricks", r["captures"], 4)):
                run["lengths"][key] = [int(x) for x in hist]
                run["tail"][key] = A.tail_fit(hist)
                top = max(rec, key=lambda x: x[col])
                run["longest"][key] = dict(n=top[col], deal=top[1], outcome=top[2])
                s = A.length_summary(hist)
                check[f"run_length_{key}"] = [s["median"], s["mean"], s["max"]]
                check[f"run_longest_{key}"] = float(A.fit_longest(run["tail"][key], ALL_DEALS))
            # the longest games by cards (records.txt has every game of 4096 cards or more), and the deal
            # most of them run into (the earliest such meeting point): from there they are one game
            fin = sorted(rec, key=lambda x: (-x[3], -x[4], x[1]))
            top = fin[:10]
            by = {x[1]: x for x in fin}
            hits = A.joins([x[1] for x in top], by)
            meet = {}
            for d in hits:
                for other, before in hits[d]:
                    meet.setdefault(other, []).append(before)
            m = max(meet, key=lambda d: (len(meet[d]), by[d][3])) if meet else None
            if m and len(meet[m]) < 2:
                m = None
            if m:
                run["merge"] = dict(deal=m, steps=by[m][3], tricks=by[m][4], outcome=by[m][2],
                                    games=len(meet[m]), within=max(meet[m]))
            # [deal, winner, cards, tricks, cards played before reaching the merge deal or None]
            run["top"] = [[d, o, s, k, dict(hits[d]).get(m)] for _, d, o, s, k in top]
            # every game of 4096 cards or more, by the ending it shares (a tree): [[deal, winner, cards, cards
            # still to play where it meets an earlier game, the index of that game]], longest group first
            if r["fraction"] == 1:
                run["endings"] = A.endings([(d, o, s) for _, d, o, s, k in fin if s >= 4096])
                check["run_long_games"] = sum(x[3] >= 4096 for x in fin)
            out["run"] = run
    return out


def cmd_site(a):
    # the pages load D3 from the CDN, pinned by hash, and fall back to web/vendor (make vendor) offline
    for page in ("basin.html", "stats.html"):
        html = open(os.path.join(ROOT, "web", page)).read()
        assert f'src="{D3_CDN}" integrity="{D3_SRI}"' in html, f"web/{page}: D3 is not {D3_CDN} with {D3_SRI}"
    if not a.artifact and not os.path.exists(os.path.join(ROOT, "web", "vendor", "d3.min.js")):
        print("note: web/vendor/d3.min.js is missing (make vendor): offline, the pages that need D3 won't work")
    skip = ("tests", "vendor") if a.artifact else ("tests",)
    shutil.copytree(os.path.join(ROOT, "web"), a.out, dirs_exist_ok=True, ignore=shutil.ignore_patterns(*skip))
    os.makedirs(os.path.join(a.out, "data"), exist_ok=True)
    long_games = a.long if a.long is not None else 0 if a.known_only else 3
    data, basins = site_data(a.runs, a.known_only, long_games, a.sample, a.position)
    if a.artifact:
        # index.html routes the other pages by #hash (web/nav.js); D3 comes from the CDN only.
        data["artifact"] = True
        if a.url:
            data["site_url"] = a.url
    with open(os.path.join(a.out, "data", "summary.js"), "w") as f:
        f.write("window.CVC_DATA = " + json.dumps(data, indent=1) + ";\n")
    with open(os.path.join(a.out, "data", "basins.js"), "w") as f:
        f.write("window.CVC_BASINS = [\n" + ",\n".join(json.dumps(b, separators=(",", ":")) for b in basins) + "\n];\n")
    # stats.html: the random-deal sample (not with --known-only: unpublished results)
    path = os.path.join(a.out, "data", "stats.js")
    if not a.known_only and a.sample and os.path.exists(os.path.join(a.sample, "summary.txt")):
        with open(path, "w") as f:
            f.write("window.CVC_STATS = " + json.dumps(stats_data(a.sample, a.runs), separators=(",", ":")) + ";\n")
    elif os.path.exists(path):
        os.remove(path)  # left over from an earlier build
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
    done = run["fraction"] >= 1  # the whole space: no "so far", one level line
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
    levels = [(1 / space, f"1 game in the whole space ({sci(space)} deals)", 1 / 1.6, "top")]
    if not done:
        levels.insert(0, (1 / N, f"1 game in the part covered so far ({sci(N)})", 1.6, "bottom"))
    for y, text, k, va in levels:
        ax2.axhline(y, color=C["axis"], lw=0.8, ls=":")
        ax2.text(x_end * 0.01, y * k, text, fontsize=7.5, color=C["ink2"], va=va)
    ax2.plot([st["max"]], [1 / N], "o", ms=4.5, color=C["ink"])
    ax2.annotate(f"longest: {st['max']:,}" if done else f"longest so far: {st['max']:,}", (st["max"], 1 / N), xytext=(-6, -14), textcoords="offset points",
                 ha="right", fontsize=7.5, color=C["ink"])
    ax2.set_ylim(1 / space / 40, 1.6)
    ax2.set_title(f"Share of games lasting at least n {L['unit']}", loc="left", fontsize=9.5, color=C["ink"])
    leg = ax2.legend(loc="upper right", fontsize=7.5, frameon=False, handlelength=2.6)
    for t in leg.get_texts():
        t.set_color(C["ink2"])

    counts = run["counts"]
    fig.text(0.06, 0.965, L["title"], fontsize=11.5, fontweight="bold", color=C["ink"], va="top")
    about = (f"All {N:,} finished games of the exhaustive search ({counts['loop']} infinite deals not counted)."
             if done else f"{N:,} finished games so far: {run['fraction']:.1%} of the masks ({counts['loop']} infinite "
             "deals not counted). This part is the start of the colex mask order, a biased sample.")
    fig.text(0.06, 0.905, about, fontsize=8.5, color=C["ink2"], va="top")
    fig.text(0.06, 0.86, f"P(length ≥ n) falls by half every {fit['halving']:.1f} {L['unit']}. Further out the "
             f"observed tail bends lower: the fit expects the longest {'' if done else 'covered '}game near {fit_cov:,.0f} {L['unit']}, "
             f"the longest is {st['max']:,}.", fontsize=8.5, color=C["ink2"], va="top")
    return fig, st, fit


# ---------------------------------------------------------------- link preview and icons

# light colours of web/style.css
INK, INK2, PAGE, V = "#191919", "#666666", "#f9f9f9", {"0": "#dcdcdc", "1": "#257de0", "2": "#f47230", "3": "#00b894"}
LOOP = "#6a4ce2"
SANS = "Helvetica Neue, Helvetica, Arial, sans-serif"


def preview_svg(inf):
    """The link preview (1200 x 630): the title, the question, the answer and the 2017 infinite
    deal as the home page draws it (one tile per card, the court cards with their value)."""
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">',
           f'<rect width="1200" height="630" fill="{PAGE}"/>',
           f'<text x="80" y="168" font-family="{SANS}" font-size="92" font-weight="700" letter-spacing="-2" fill="{INK}">cavacamisa</text>',
           f'<text x="82" y="226" font-family="{SANS}" font-size="36" fill="{INK2}">Can a simple card game last forever?</text>',
           f'<text x="80" y="316" font-family="{SANS}" font-size="42" font-weight="600" fill="{INK}">{ALL_DEALS:,} possible deals.</text>',
           f'<text x="80" y="372" font-family="{SANS}" font-size="42" font-weight="600" fill="{LOOP}">Only {inf} never end.</text>',
           # the infinite-game badge of the replay page
           f'<rect x="984" y="84" width="136" height="136" rx="28" fill="{LOOP}"/>',
           f'<text x="1052" y="186" font-family="{SANS}" font-size="104" font-weight="600" fill="#ffffff" text-anchor="middle">∞</text>']
    w, h, gap, x0 = 42, 54, 7, 122
    for row, (who, hand) in enumerate((("A", DEAL_2017[:20]), ("B", DEAL_2017[20:]))):
        y = 428 + row * (h + 10)
        out.append(f'<text x="80" y="{y + h / 2 + 9}" font-family="{SANS}" font-size="26" font-weight="600" fill="{INK2}">{who}</text>')
        for i, v in enumerate(hand):
            x = x0 + i * (w + gap)
            out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="{V[v]}"/>')
            if v != "0":
                out.append(f'<text x="{x + w / 2}" y="{y + h / 2 + 9}" font-family="Menlo, monospace" font-size="26" font-weight="700"'
                           f' fill="#ffffff" text-anchor="middle">{v}</text>')
    out.append(f'<text x="80" y="600" font-family="{SANS}" font-size="24" fill="{INK2}">drago-96.github.io/cavacamisa</text>')
    return "\n".join(out + ["</svg>"]) + "\n"


def icon_svg(pad=0):
    """The icon: four card tiles, the three court cards and the loop colour."""
    s, g = (64 - 2 * pad - 6) / 2, 6
    tiles = [(pad, pad, V["1"]), (pad + s + g, pad, V["2"]), (pad, pad + s + g, V["3"]), (pad + s + g, pad + s + g, LOOP)]
    bg = f'<rect width="64" height="64" fill="#ffffff"/>' if pad else ""
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' + bg
            + "".join(f'<rect x="{x}" y="{y}" width="{s}" height="{s}" rx="{s * 0.22:.1f}" fill="{c}"/>' for x, y, c in tiles) + "</svg>\n")


def cmd_preview(a):
    """web/preview.svg + .png (link previews), web/favicon.svg + .png and web/apple-touch-icon.png.
    The PNGs need rsvg-convert (brew install librsvg); they are committed, so the site build doesn't."""
    cyc = A.all_cycles(None)
    files = {"preview.svg": preview_svg(sum(len(c["deals"]) for c in cyc)),
             "favicon.svg": icon_svg(), "apple-touch-icon.svg": icon_svg(pad=10)}
    tmp = os.path.join(a.out, "apple-touch-icon.svg")
    for name, svg in files.items():
        with open(os.path.join(a.out, name), "w") as f:
            f.write(svg)
    import subprocess
    for svg, png, size in (("preview.svg", "preview.png", (1200, 630)), ("favicon.svg", "favicon.png", (32, 32)),
                           ("apple-touch-icon.svg", "apple-touch-icon.png", (180, 180))):
        subprocess.run(["rsvg-convert", "-w", str(size[0]), "-h", str(size[1]), "-o", os.path.join(a.out, png),
                        os.path.join(a.out, svg)], check=True)
    os.remove(tmp)  # only its PNG is used
    print(f"wrote {', '.join(sorted(set(files) - {'apple-touch-icon.svg'}))} and their PNGs in {a.out}/")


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
    biased = "" if run["fraction"] >= 1 else " (biased: colex order)"
    print(f"\n{run['shards']} shards, {run['fraction']:.2%} of the masks{biased}, "
          f"{run['counts']['games']:,} deals of {run['space']:,}")
    fmt = dict(games="{:,}", mean="{:.2f}", median="{:,}", p99="{:,}", p999="{:,}", max="{:,}",
               halving="{:.1f}", fit="{}", naive="{:,.0f}")
    label = dict(games="finished games", mean="mean", median="median", p99="99th percentile",
                 p999="99.9th percentile", max="longest", halving="tail halves every",
                 fit="tail fit range", naive="fit's longest in space")
    print(f"{'':24}{'steps':>20}{'captures':>20}")
    for k, f in fmt.items():
        print(f"{label[k]:24}{f.format(rows['steps'][k]):>20}{f.format(rows['captures'][k]):>20}")


def _style(ax, grid="y"):
    C = COLORS
    for side in ("top", "right"):
        ax.spines[side].set_visible(False)
    for side in ("left", "bottom"):
        ax.spines[side].set_color(C["axis"])
    ax.tick_params(colors=C["ink2"], labelsize=8, length=3)
    if grid:
        ax.grid(axis=grid, color=C["hair"], lw=0.6)
    ax.set_axisbelow(True)


def _luminance(rgb):
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb[:3]]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def pct(p):
    """49.7, but 0 and 100 only when exact."""
    return "0" if p == 0 else "100" if p == 1 else f"{100 * p:.1f}"


WORDS = ["no", "one", "two", "three", "all four"]


def wins_heatmaps(sample, by=1):
    """Five heatmaps of P(A wins), one per number of `by`s in A's hand (1, 2 or 3), the other two
    counts as rows and columns; on the diverging ramp, values written in."""
    import matplotlib.pyplot as plt
    import numpy as np
    from matplotlib.colors import LinearSegmentedColormap

    C, h, S = COLORS, sample["hands"], sample["summary"]
    cmap = LinearSegmentedColormap.from_list("cvc_div", DIVERGING)
    p = h["A"] / h["games"]
    lo, hi = A.wilson(h["A"], h["games"])
    k = by - 1
    r, c = [i for i in range(3) if i != k]  # rows, columns: the other two counts
    fig, axes = plt.subplots(1, 5, figsize=(13, 3.9), dpi=150)
    fig.subplots_adjust(left=0.045, right=0.985, top=0.70, bottom=0.17, wspace=0.12)
    for v, ax in enumerate(axes):
        z = np.take(p, v, axis=k)  # [row count, column count]
        ax.pcolormesh(np.arange(6) - 0.5, np.arange(6) - 0.5, z, cmap=cmap, vmin=0, vmax=1,
                      edgecolors=C["surface"], linewidth=2)
        for i in range(5):
            for j in range(5):
                white = (1.05 / (_luminance(cmap(z[i, j])) + 0.05)) >= 4.5
                ax.text(j, i, pct(z[i, j]), ha="center", va="center", fontsize=7.5, color=C["surface"] if white else C["ink"])
        ax.set_aspect("equal")
        ax.set_xticks(range(5))
        ax.set_yticks(range(5))
        ax.tick_params(colors=C["ink2"], labelsize=8, length=0)
        for side in ax.spines.values():
            side.set_visible(False)
        ax.set_title(f"A holds {WORDS[v]} {by}{'' if v == 1 else 's'}", fontsize=9.5, color=C["ink"], loc="left")
        ax.set_xlabel(f"{c + 1}s in A's hand", fontsize=8.5, color=C["ink2"])
        if v == 0:
            ax.set_ylabel(f"{r + 1}s in A's hand", fontsize=8.5, color=C["ink2"])
        else:
            ax.set_yticklabels([])

    # scale legend: a strip of the ramp with its two meanings
    cax = fig.add_axes([0.66, 0.80, 0.32, 0.028])
    cax.imshow(np.linspace(0, 1, 256)[None, :], aspect="auto", cmap=cmap, extent=(0, 100, 0, 1))
    cax.set_yticks([])
    cax.set_xticks([0, 25, 50, 75, 100])
    cax.set_xticklabels(["0%", "25%", "50%", "75%", "100%"])
    cax.tick_params(colors=C["ink2"], labelsize=7.5, length=2)
    for side in cax.spines.values():
        side.set_visible(False)
    cax.text(0, 1.5, "B wins more", fontsize=7.5, color=C["ink2"], ha="left", transform=cax.transAxes)
    cax.text(1, 1.5, "A wins more", fontsize=7.5, color=C["ink2"], ha="right", transform=cax.transAxes)

    fig.text(0.045, 0.965, "Who wins: P(A wins) by the court cards A starts with", fontsize=11.5, fontweight="bold",
             color=C["ink"], va="top")
    fig.text(0.045, 0.905, f"{S['games']:,} random deals (rule {S['rule']}). Each cell: % of games A wins, "
             f"for A's {by}s (panels), {r + 1}s (rows) and {c + 1}s (columns); B holds the rest.",
             fontsize=8.5, color=C["ink2"], va="top")
    fig.text(0.045, 0.86, f"95% intervals: ±{100 * np.nanmax(hi - lo) / 2:.1f} points at most. A plays first; "
             f"overall A wins {100 * S['A'] / S['games']:.2f}%.", fontsize=8.5, color=C["ink2"], va="top")
    return fig


def wins_totals(sample):
    """Every hand's P(A wins) against two measures of A's court cards: how many there are, and
    their inferred value (A.card_weights); with each measure's logistic model and how common it is."""
    import matplotlib.pyplot as plt
    import numpy as np

    C, S, h = COLORS, sample["summary"], sample["hands"]
    p = h["A"] / h["games"]
    fc, fv = A.card_weights(sample, equal=True), A.card_weights(sample)
    r2, r3 = fv["rel"][1], fv["rel"][2]
    miss = {key: (100 * np.abs(f["p"] - p).max(), np.average(100 * np.abs(f["p"] - p), weights=h["games"]))
            for key, f in (("count", fc), ("value", fv))}

    fig, axes = plt.subplots(2, 2, figsize=(12, 5.8), dpi=150, sharex="col",
                             gridspec_kw=dict(height_ratios=[3, 1], hspace=0.12))
    fig.subplots_adjust(left=0.06, right=0.985, top=0.77, bottom=0.10, wspace=0.14)
    for ax in axes.ravel():
        _style(ax)
    axes[0, 0].set_ylabel("P(A wins)", fontsize=8.5, color=C["ink2"])
    axes[1, 0].set_ylabel("% of deals", fontsize=8.5, color=C["ink2"])
    four1, four3 = (4, 0, 0), (0, 0, 4)
    for j, (f, title, label) in enumerate((
            (fc, "Counting the court cards", "court cards in A's hand, n1 + n2 + n3 (of 12)"),
            (fv, "Weighing them (inferred value)",
             f"A's inferred value, in 1s: n1 + {r2:.2f}·n2 + {r3:.2f}·n3 (all 12 court cards: {fv['total']:.2f})"))):
        ax, bx = axes[:, j]
        v = f["value"]
        xs = np.linspace(0, f["total"], 300)
        ax.axhline(50, color=C["axis"], lw=0.8, ls=(0, (4, 3)))
        ax.axvline(f["total"] / 2, color=C["axis"], lw=0.8, ls=(0, (4, 3)))
        ax.plot(xs, 100 * f["curve"](xs), color=C["ink2"], lw=1.2, ls=(0, (5, 3)))
        ax.plot(v.ravel(), 100 * p.ravel(), "o", ms=4.5, color=C["ink"], markeredgecolor=C["surface"], markeredgewidth=1)
        ax.text(f["total"] / 2 + f["total"] / 120, 1, "equal", fontsize=7.5, color=C["ink2"])
        ax.set_ylim(-3, 103)
        ax.set_yticks([0, 25, 50, 75, 100])
        ax.set_yticklabels(["0%", "25%", "50%", "75%", "100%"])
        k = "count" if j == 0 else "value"
        ax.set_title(f"{title}: misses by up to {miss[k][0]:.0f} points, {miss[k][1]:.1f} on average",
                     loc="left", fontsize=9.5, color=C["ink"])
        # the same two hands in both panels: 4 court cards each
        for hand, text, dx, dy, ha, va in ((four1, "four 1s", -6 if j == 0 else 8, 4 if j == 0 else -3,
                                            "right" if j == 0 else "left", "bottom" if j == 0 else "top"),
                                           (four3, "four 3s", 8, -3, "left", "top")):
            ax.annotate(f"{text}, nothing else: {pct(p[hand])}%", (v[hand], 100 * p[hand]), xytext=(dx, dy),
                        textcoords="offset points", fontsize=7.5, color=C["ink"], va=va, ha=ha)
        bins = np.arange(-0.25, 12.5, 0.5) if j == 0 else np.arange(0, f["total"] + 0.5, 0.5)
        bx.hist(v.ravel(), bins=bins, weights=100 * A.hand_probs().ravel(), color=C["axis"], rwidth=0.8 if j else 1)
        bx.set_xlabel(label, fontsize=8.5, color=C["ink2"])
    axes[1, 0].set_xticks(range(13))

    fig.text(0.06, 0.965, "Who wins: what are A's court cards worth?", fontsize=11.5, fontweight="bold",
             color=C["ink"], va="top")
    fig.text(0.06, 0.905, f"Each dot: one of the 125 starting hands ({S['games']:,} random deals, rule {S['rule']}; "
             "95% intervals are smaller than the dots). Bars below: how common each value is (exact).",
             fontsize=8.5, color=C["ink2"], va="top")
    fig.text(0.06, 0.86, "Dashed: logit P(A wins) fitted as a straight line in each measure (maximum likelihood). "
             f"The inferred weights, a 1 = 1, a 2 = {r2:.2f}, a 3 = {r3:.2f}, come from that fit.",
             fontsize=8.5, color=C["ink2"], va="top")
    return fig


def cmd_wins(a):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import numpy as np

    sample = A.load_sample(a.dir)
    S, h = sample["summary"], sample["hands"]
    os.makedirs(a.out, exist_ok=True)
    suffix = ("" if S["rule"] == "empty" else "_" + S["rule"])
    for name, fig in ((f"hands{'' if a.by == 1 else f'_by{a.by}s'}", wins_heatmaps(sample, a.by)),
                      ("totals", wins_totals(sample))):
        path = os.path.join(a.out, f"wins_{name}{suffix}.png")
        fig.savefig(path, facecolor=COLORS["surface"])
        plt.close(fig)
        print(path)
    n = S["games"]
    lo, hi = A.wilson(S["A"], n)
    expect = A.hand_probs() * n
    chi2 = float(((h["games"] - expect) ** 2 / expect).sum())
    print(f"\n{n:,} random deals, rule {S['rule']}, seed {S['seed']}: A wins {100 * S['A'] / n:.3f}% "
          f"(95%: {100 * lo:.3f}-{100 * hi:.3f}), loops {S['loop']}")
    print(f"hands vs exact probabilities: chi2 = {chi2:.1f} on 124 degrees of freedom")
    w = A.wins_by_count(sample)
    print("\nP(A wins) by how many court cards A holds:")
    print("  " + "  ".join(f"{x:>5}" for x in w["x"]))
    print("  " + "  ".join(f"{pct(q):>5}" for q in w["p"]))
    p = h["A"] / h["games"]
    for label, f in (("counting the court cards", A.card_weights(sample, equal=True)),
                     ("inferred value", A.card_weights(sample))):
        d = 100 * np.abs(f["p"] - p)
        print(f"\nlogistic model, {label}: a 1, 2, 3 worth {', '.join(f'{x:.3f}' for x in f['rel'])}; "
              f"misses by up to {d.max():.1f} points, {np.average(d, weights=h['games']):.2f} on average")


def nearmiss_lengths(st, sample=None):
    """How long the neighbours of the infinite deals last: P(length >= n) against the neighbours
    of matched random deals (and random deals, from cvc_sample), and deal by deal."""
    import matplotlib.pyplot as plt
    import numpy as np

    C = COLORS
    nb, ct, K = st["nb"], st["ctrl"], st["controls"]
    nf, cf = nb["outcome"] != "loop", ct["outcome"] != "loop"
    fig, (ax, bx) = plt.subplots(1, 2, figsize=(12, 4.9), dpi=150, gridspec_kw=dict(width_ratios=[1.45, 1]))
    fig.subplots_adjust(left=0.06, right=0.985, top=0.75, bottom=0.12, wspace=0.16)
    _style(ax)
    _style(bx, grid="both")

    curves = [("neighbours of the infinite deals", np.bincount(nb["steps"][nf]), C["ink"], "-", 2),
              ("neighbours of matched random deals", np.bincount(ct["steps"][cf]), C["ink2"], (0, (5, 3)), 1.4)]
    if sample is not None:
        curves.append(("random deals (cvc_sample)", sample["steps"], C["axis"], (0, (1, 2)), 1.6))
    x_end = 1500
    for k, (label, h, color, ls, lw) in enumerate(curves):
        S = A.survival(h) / h.sum()
        n = np.arange(len(S))
        ok = S > 0
        ax.semilogy(n[ok], S[ok], color=color, ls=ls, lw=lw)
        x = 560 + 260 * k
        ax.annotate(label, (x, S[min(x, len(S) - 1)]), xytext=(6, 4), textcoords="offset points", fontsize=7.5,
                    color=C["ink"] if k == 0 else C["ink2"])
    ax.set_xlim(0, x_end)
    ax.set_ylim(1e-5, 1.5)
    ax.set_xlabel("cards played, n", fontsize=8.5, color=C["ink2"])
    ax.set_ylabel("share of games lasting at least n", fontsize=8.5, color=C["ink2"])
    ax.set_title("How long the swapped games last", loc="left", fontsize=9.5, color=C["ink"])

    # deal by deal: median neighbour length against the median for its matched random deals
    D = len(st["deals"])
    med_nb = np.array([np.median(nb["steps"][nf & (nb["src"] == k)]) for k in range(D)])
    med_ct = np.array([np.median(ct["steps"][cf & (ct["src"] // K == k)]) for k in range(D)])
    lo, hi = 0.9 * min(med_nb.min(), med_ct.min()), 1.05 * max(med_nb.max(), med_ct.max())
    bx.plot([lo, hi], [lo, hi], color=C["axis"], lw=0.9, ls=(0, (4, 3)))
    bx.plot(med_ct, med_nb, "o", ms=4.5, color=C["ink"], markeredgecolor=C["surface"], markeredgewidth=1)
    above = int((med_nb > med_ct).sum())
    bx.text(0.03, 0.97, f"{above} of {D} deals above the diagonal:\ntheir swapped games last longer", transform=bx.transAxes,
            fontsize=7.5, color=C["ink"], va="top")
    bx.set_xlim(lo, hi)
    bx.set_ylim(lo, hi)
    bx.set_aspect("equal")
    bx.set_xlabel(f"median, swaps of its {K} matched random deals", fontsize=8.5, color=C["ink2"])
    bx.set_ylabel("median, swaps of the infinite deal", fontsize=8.5, color=C["ink2"])
    bx.set_title("Deal by deal (cards played)", loc="left", fontsize=9.5, color=C["ink"])

    q = lambda x: f"{np.median(x):.0f}"  # noqa: E731
    fig.text(0.06, 0.965, "Near-misses: what happens when two cards of an infinite deal are swapped", fontsize=11.5,
             fontweight="bold", color=C["ink"], va="top")
    fig.text(0.06, 0.905, f"All 384 swaps of two different cards, for each of the {D} infinite deals known "
             f"({len(nb['deal']):,} games, {int((~nf).sum())} of them infinite). Baseline: the swaps of {K} random deals per "
             "infinite deal,", fontsize=8.5, color=C["ink2"], va="top")
    fig.text(0.06, 0.86, f"with the same cards in each hand ({len(ct['deal']):,} games, so its tail reaches further). "
             f"Median length {q(nb['steps'][nf])} cards against {q(ct['steps'][cf])}: slightly longer, but one swap gives "
             "an ordinary game.", fontsize=8.5, color=C["ink2"], va="top")
    return fig


def nearmiss_swaps(st, sample=None):
    """Which swaps keep an infinite deal infinite (by the two values swapped), and how long the
    swapped games last after they part from the original (by the step where they do)."""
    import matplotlib.pyplot as plt
    import numpy as np

    C = COLORS
    nb, ct = st["nb"], st["ctrl"]
    loop = nb["outcome"] == "loop"
    src_cycle = st["cycle"][nb["src"]]
    fig, (ax, bx) = plt.subplots(1, 2, figsize=(12, 4.6), dpi=150, gridspec_kw=dict(width_ratios=[1, 1.25]))
    fig.subplots_adjust(left=0.07, right=0.985, top=0.74, bottom=0.13, wspace=0.28)
    _style(ax, grid="x")
    _style(bx)

    # left: share of swaps that stay infinite, by the values swapped
    labels, share, text = [], [], []
    for t, (a, b) in enumerate(A.SWAP_TYPES):
        m = nb["type"] == t
        inf = int((loop & m).sum())
        same = int((loop & m & (nb["cycle"] == src_cycle)).sum())
        labels.append(f"{a} ↔ {b}")
        share.append(100 * inf / m.sum())
        text.append(f"{inf} of {m.sum():,}" + ("" if not inf else ", same cycle" if same == inf else
                                                   ", other cycles" if same == 0 else f" ({same} same cycle)"))
    y = np.arange(len(labels))[::-1]
    ax.barh(y, share, height=0.6, color=C["ink"])
    for yi, v, tx in zip(y, share, text):
        ax.text(v + 0.15, yi, tx, va="center", fontsize=7.5, color=C["ink2"])
    ax.set_yticks(y)
    ax.set_yticklabels(labels)
    ax.set_xlim(0, max(share) * 1.6)
    ax.set_xlabel("% of these swaps that stay infinite", fontsize=8.5, color=C["ink2"])
    ax.set_title("Which swaps keep the deal infinite", loc="left", fontsize=9.5, color=C["ink"])

    # right: median length after parting, by the step at which the swapped game parts
    edges = np.arange(1, 49, 4)
    for data, label, color, ls in ((nb, "swaps of the infinite deals", C["ink"], "-"),
                                   (ct, "swaps of matched random deals", C["ink2"], (0, (5, 3)))):
        f = data["outcome"] != "loop"
        x, med = [], []
        for a, b in zip(edges[:-1], edges[1:]):
            m = f & (data["diverge"] >= a) & (data["diverge"] < b)
            if m.sum() >= 200:
                x.append((a + b - 1) / 2)
                med.append(np.median(data["steps"][m] - data["diverge"][m]))
        bx.plot(x, med, color=color, ls=ls, lw=2 if color == C["ink"] else 1.4, marker="o", ms=4,
                markeredgecolor=C["surface"], markeredgewidth=1)
        first = color == C["ink"]  # infinite deals: label above the start; baseline: below the end
        bx.annotate(label, (x[0], med[0]) if first else (x[-1], med[-1]), xytext=(0, 9) if first else (0, -12),
                    textcoords="offset points", fontsize=7.5, color=C["ink"] if first else C["ink2"],
                    ha="left" if first else "right", va="bottom" if first else "top")
    if sample is not None:
        h = sample["steps"]
        rand_med = int(np.searchsorted(np.cumsum(h), h.sum() / 2))
        bx.axhline(rand_med, color=C["axis"], lw=0.9, ls=(0, (1, 2)))
        bx.text(24, rand_med - 2, f"a whole random game: {rand_med}", fontsize=7.5, color=C["ink2"], va="top")
    bx.set_ylim(0, 190)
    bx.set_xlabel("card at which the swapped game parts from the original (first swapped card played)",
                  fontsize=8.5, color=C["ink2"])
    bx.set_ylabel("median cards played after that", fontsize=8.5, color=C["ink2"])
    bx.set_title("After the swapped game parts from the original", loc="left", fontsize=9.5, color=C["ink"])

    n23 = int((loop & (nb["type"] == 5)).sum())
    fig.text(0.07, 0.965, "Near-misses: which swaps matter", fontsize=11.5, fontweight="bold", color=C["ink"], va="top")
    fig.text(0.07, 0.905, f"{int(loop.sum())} of the {len(nb['deal']):,} swaps stay infinite, {n23} of them by swapping "
             "a 2 and a 3; none lands outside the known cycles' basins.", fontsize=8.5, color=C["ink2"], va="top")
    fig.text(0.07, 0.86, "A swapped game repeats the original until a swapped card is played (within the first "
             f"{int(nb['diverge'].max())} cards); then, for an infinite deal, it lasts about as long as a whole new game.",
             fontsize=8.5, color=C["ink2"], va="top")
    return fig


def cmd_nearmiss(a):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import numpy as np

    cyc = A.all_cycles(a.runs)
    if not a.no_search:
        cyc = A.swap_search(cyc)
    st = A.near_miss_study(cyc, controls=a.controls, seed=a.seed)
    sample = A.load_sample(a.sample) if os.path.isdir(a.sample) else None
    os.makedirs(a.out, exist_ok=True)
    for name, fig in (("lengths", nearmiss_lengths(st, sample)), ("swaps", nearmiss_swaps(st, sample))):
        path = os.path.join(a.out, f"nearmiss_{name}.png")
        fig.savefig(path, facecolor=COLORS["surface"])
        plt.close(fig)
        print(path)
    nb, ct = st["nb"], st["ctrl"]
    loop = nb["outcome"] == "loop"
    print(f"\n{len(cyc)} cycles ({sum(1 for c in cyc if c.get('found') == 'swaps')} found by the swap search), "
          f"{len(st['deals'])} infinite deals, {len(nb['deal']):,} swaps; {len(ct['deal']):,} swaps of matched random deals")
    print(f"{'cycle':>5} {'period':>8} {'deals':>6} {'swaps':>7} {'infinite':>9} {'same':>5} {'median':>7} {'baseline':>9}")
    src_cycle = st["cycle"][nb["src"]]
    ctrl_cycle = st["cycle"][ct["src"] // st["controls"]]
    for c in cyc:
        m, mc = src_cycle == c["n"], ctrl_cycle == c["n"]
        f, fc = m & ~loop, mc & (ct["outcome"] != "loop")
        print(f"{c['n']:>5} {c['period_steps']:>4}/{c['period_tricks']:<3} {len(c['deals']):>6} {int(m.sum()):>7} "
              f"{int((m & loop).sum()):>9} {int((m & loop & (nb['cycle'] == c['n'])).sum()):>5} "
              f"{np.median(nb['steps'][f]):>7.0f} {np.median(ct['steps'][fc]):>9.0f}")
    print(f"infinite swaps outside the cycles' basins: {int((loop & (nb['cycle'] == -1)).sum())}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("site")
    p.add_argument("--out", default=os.path.join(ROOT, "site"))
    # by default the tracked results/ (copies of runs/full/merged, runs/random, runs/position): GitHub builds from them
    p.add_argument("--runs", default=os.path.join(ROOT, "results", "full"), help="run folder (or its merge) for new cycles and long games")
    p.add_argument("--sample", default=os.path.join(ROOT, "results", "random"), help="cvc_sample output, for random deals")
    p.add_argument("--position", default=os.path.join(ROOT, "results", "position"),
                   help="python3 -m cavacamisa.position formula output (formula_density.json), for the density evaluation")
    p.add_argument("--known-only", action="store_true", help="only the cycles of results/known_cycles.txt, no run data")
    p.add_argument("--long", type=int, help="how many of the run's longest finite games to offer (default 3, 0 with --known-only)")
    p.add_argument("--artifact", action="store_true", help="build for a claude.ai artifact (hash routing, D3 from the CDN)")
    p.add_argument("--url", help="the artifact's address, for shareable links (with --artifact)")
    p = sub.add_parser("game")
    p.add_argument("deal")
    p.add_argument("--rule", choices=("empty", "must"), default="empty")
    p.add_argument("--laps", type=int, default=2, help="laps of the cycle to draw (infinite games)")
    p.add_argument("--out", default=os.path.join(ROOT, "figures"))
    p = sub.add_parser("wins")
    p.add_argument("--dir", default=os.path.join(ROOT, "runs", "random"), help="output folder of cvc_sample")
    p.add_argument("--by", type=int, choices=(1, 2, 3), default=1, help="heatmap panels by the number of 1s, 2s or 3s")
    p.add_argument("--out", default=os.path.join(ROOT, "figures"))
    p = sub.add_parser("nearmiss")
    p.add_argument("--runs", default=os.path.join(ROOT, "runs", "full"), help="run folder, for the new cycles")
    p.add_argument("--sample", default=os.path.join(ROOT, "runs", "random"), help="cvc_sample output, for random deals")
    p.add_argument("--controls", type=int, default=10, help="matched random deals per infinite deal")
    p.add_argument("--seed", type=int, default=1)
    p.add_argument("--no-search", action="store_true", help="only the cycles of known_cycles.txt and the run")
    p.add_argument("--out", default=os.path.join(ROOT, "figures"))
    p = sub.add_parser("hist")
    p.add_argument("--dir", default=os.path.join(ROOT, "results", "full"),
                   help="merged run (orchestrate.py merge) or run folder")
    p.add_argument("--out", default=os.path.join(ROOT, "figures"))
    p = sub.add_parser("preview")
    p.add_argument("--out", default=os.path.join(ROOT, "web"))
    a = ap.parse_args()
    {"site": cmd_site, "game": cmd_game, "hist": cmd_hist, "wins": cmd_wins,
     "nearmiss": cmd_nearmiss, "preview": cmd_preview}[a.cmd](a)


if __name__ == "__main__":
    main()
