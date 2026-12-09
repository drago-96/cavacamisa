#!/usr/bin/env python3
"""Position research (POSITION_RESEARCH.md): how much does the order of the cards decide the winner?

  ./position.py depth [--deals 200000] [--replays 4] [--seed 1] [--rule empty]
                      [--out runs/position] [--fig figures]
      Experiment 1. For fresh uniform deals, keep the top (or the bottom) k cards of both hands,
      shuffle the rest of each hand independently and replay; the fraction of (original, replay)
      pairs with different winners, for k = 0..19. Loops are left out of the comparison and counted.
      Writes OUT/depth.csv and FIG/position_depth.png and prints a table.

Why disagreement: if P(A wins | what is kept) = p, the original and a replay disagree with
probability 2 p (1 - p). So half the disagreement is the Brier score of the best possible
prediction from the kept information (the court-card counts plus the kept cards): a floor for
any evaluation that sees only that much.

Games are played by ./cvc_check (make; checked against reference.py by make test), in parallel.
"""
import argparse
import os
import subprocess
from concurrent.futures import ThreadPoolExecutor

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DECK = np.array([0] * 28 + [1] * 4 + [2] * 4 + [3] * 4, dtype=np.uint8)
A_WINS, B_WINS, LOOP = 0, 1, 2


def outcomes(deals, rule="empty", jobs=None):
    """Outcome of each deal, the rows of an (n, 40) array of card values: 0 = A wins, 1 = B wins,
    2 = loop (exact loop detection). Runs ./cvc_check on `jobs` processes."""
    exe = os.path.join(HERE, "cvc_check")
    if not os.path.exists(exe):
        raise SystemExit("./cvc_check not built: run make")
    deals = np.ascontiguousarray(deals, dtype=np.uint8)
    jobs = jobs or os.cpu_count()

    def run(chunk):
        buf = np.empty((len(chunk), 41), np.uint8)
        buf[:, :40] = chunk + ord("0")
        buf[:, 40] = ord("\n")
        out = subprocess.run([exe, f"--rule={rule}"], input=buf.tobytes(), capture_output=True,
                             check=True).stdout
        b = np.frombuffer(out, np.uint8)
        start = np.r_[0, np.flatnonzero(b == ord("\n"))[:-1] + 1]  # lines: "DEAL OUTCOME ..."
        assert len(start) == len(chunk)
        assert (b[start[:, None] + np.arange(40)] == buf[:, :40]).all()
        c = b[start + 41]
        assert np.isin(c, [ord("A"), ord("B"), ord("l")]).all()
        return np.where(c == ord("A"), A_WINS, np.where(c == ord("B"), B_WINS, LOOP)).astype(np.int8)

    parts = np.array_split(deals, max(1, min(len(deals) // 2000, 4 * jobs)))
    with ThreadPoolExecutor(jobs) as ex:
        return np.concatenate(list(ex.map(run, parts)))


def random_deals(n, rng):
    """n uniformly random deals, an (n, 40) uint8 array."""
    return rng.permuted(np.tile(DECK, (n, 1)), axis=1)


def shuffle_rest(deals, k, side, rng):
    """Copies of the deals where, in each hand, the top k cards (side 'top') or the bottom k
    cards (side 'bottom') stay and the other 20 - k are shuffled, independently per hand and deal."""
    d = deals.copy()
    for h in (0, 20):
        lo, hi = (h + k, h + 20) if side == "top" else (h, h + 20 - k)
        d[:, lo:hi] = rng.permuted(d[:, lo:hi], axis=1)
    return d


def ratio_stats(a, m):
    """Disagreement = sum(a) / sum(m) over deals (a = disagreeing pairs, m = finite pairs of each
    original deal), with its standard error over original deals (delta method: the replays of a
    deal are correlated through that deal). Also the per-deal influence, for paired differences."""
    M = m.sum()
    D = a.sum() / M
    infl = (a - D * m) / M
    n = len(a)
    return D, np.sqrt(n / (n - 1) * (infl ** 2).sum()), infl


def depth_experiment(n=200000, replays=4, seed=1, rule="empty"):
    """Runs experiment 1. Returns dict: rows (one per side, k: side, k, pairs, disagree, se,
    loops), diff (k -> top minus bottom disagreement and its standard error, paired by deal),
    and the counts of the original deals."""
    rng = np.random.default_rng(seed)
    deals = random_deals(n, rng)
    w0 = outcomes(deals, rule)
    rows, infl, diff = [], {}, {}
    for side in ("top", "bottom"):
        for k in range(20):
            if side == "bottom" and k == 0:  # nothing kept: the same experiment as top, k = 0
                r = dict(rows[0], side="bottom")
                rows.append(r)
                infl["bottom", 0] = infl["top", 0]
                continue
            a = np.zeros(n)
            m = np.zeros(n)
            loops = 0
            for _ in range(replays):
                w = outcomes(shuffle_rest(deals, k, side, rng), rule)
                fin = (w != LOOP) & (w0 != LOOP)
                a += fin & (w != w0)
                m += fin
                loops += int((w == LOOP).sum())
            D, se, infl[side, k] = ratio_stats(a, m)
            rows.append(dict(side=side, k=k, pairs=int(m.sum()), disagree=D, se=se, loops=loops))
    for k in range(20):
        t = next(r for r in rows if r["side"] == "top" and r["k"] == k)
        b = next(r for r in rows if r["side"] == "bottom" and r["k"] == k)
        e = infl["top", k] - infl["bottom", k]
        diff[k] = (t["disagree"] - b["disagree"], np.sqrt(n / (n - 1) * (e ** 2).sum()))
    return dict(rows=rows, diff=diff, n=n, replays=replays, seed=seed, rule=rule,
                original=dict(A=int((w0 == A_WINS).sum()), B=int((w0 == B_WINS).sum()),
                              loop=int((w0 == LOOP).sum())))


def half_depth(rows, side):
    """The (interpolated) k at which the disagreement falls to half its value at k = 0."""
    ks = np.array([r["k"] for r in rows if r["side"] == side])
    d = np.array([r["disagree"] for r in rows if r["side"] == side])
    target = d[0] / 2
    i = int(np.argmax(d <= target))
    return ks[i - 1] + (d[i - 1] - target) / (d[i - 1] - d[i]) * (ks[i] - ks[i - 1])


def depth_figure(res, path):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from viz import COLORS as C

    fig, ax = plt.subplots(figsize=(7.2, 4.4), dpi=150)
    fig.patch.set_facecolor(C["surface"])
    styles = dict(top=dict(color=C["ink"], ls="-", label="top k cards of each hand kept"),
                  bottom=dict(color=C["ink2"], ls=(0, (5, 3)), label="bottom k cards of each hand kept"))
    for side, st in styles.items():
        rs = [r for r in res["rows"] if r["side"] == side]
        k = np.array([r["k"] for r in rs])
        d = 100 * np.array([r["disagree"] for r in rs])
        se = 100 * np.array([r["se"] for r in rs])
        ax.fill_between(k, d - 1.96 * se, d + 1.96 * se, color=st["color"], alpha=0.15, lw=0)
        ax.plot(k, d, color=st["color"], ls=st["ls"], lw=2, label=st["label"])
        ax.plot(k, d, "o", ms=3.5, color=st["color"])
        j = 7 if side == "top" else 9
        ax.annotate("top k kept" if side == "top" else "bottom k kept", (k[j], d[j]),
                    xytext=(0, -16) if side == "top" else (0, 9), textcoords="offset points",
                    fontsize=8.5, color=C["ink"], ha="center")
    d0 = 100 * res["rows"][0]["disagree"]
    ax.axhline(d0 / 2, color=C["axis"], lw=0.8, ls=":")
    ax.text(0, d0 / 2 + 0.6, "half the disagreement at k = 0", fontsize=7.5, color=C["ink2"], ha="left")
    ax.set_xlim(-0.3, 19.3)
    ax.set_ylim(0, 47)
    ax.set_xticks([0, 1, 2, 4, 8, 12, 16, 19])
    ax.set_xlabel("k (cards kept in place in each hand)", fontsize=8.5, color=C["ink2"])
    ax.set_ylabel("winner differs (% of pairs)", fontsize=8.5, color=C["ink2"])
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    for s in ("left", "bottom"):
        ax.spines[s].set_color(C["axis"])
    ax.tick_params(colors=C["ink2"], labelsize=8)
    ax.grid(axis="y", color=C["hair"], lw=0.6)
    ax.set_axisbelow(True)
    ax.legend(frameon=False, fontsize=8, loc="lower left", labelcolor=C["ink"])
    fig.text(0.02, 0.97, "How often does reshuffling the rest of each hand change the winner?",
             fontsize=10.5, fontweight="bold", color=C["ink"], va="top")
    fig.text(0.02, 0.915, f"{res['n']:,} uniform deals x {res['replays']} reshuffles each, rule "
             f"'{res['rule']}', seed {res['seed']}; band: 95% interval over the original deals",
             fontsize=8, color=C["ink2"], va="top")
    fig.subplots_adjust(left=0.09, right=0.98, top=0.84, bottom=0.12)
    fig.savefig(path, facecolor=C["surface"])
    plt.close(fig)


def cmd_depth(a):
    import time
    t0 = time.time()
    res = depth_experiment(a.deals, a.replays, a.seed, a.rule)
    os.makedirs(a.out, exist_ok=True)
    os.makedirs(a.fig, exist_ok=True)
    csv = os.path.join(a.out, "depth.csv")
    with open(csv, "w") as f:
        f.write("side,k,pairs,disagree,se,loops\n")
        for r in res["rows"]:
            f.write(f"{r['side']},{r['k']},{r['pairs']},{r['disagree']:.6f},{r['se']:.6f},{r['loops']}\n")
    png = os.path.join(a.fig, "position_depth.png")
    depth_figure(res, png)
    o = res["original"]
    print(f"{res['n']:,} deals x {res['replays']} replays, rule {res['rule']}, seed {res['seed']} "
          f"({time.time() - t0:.0f} s). Originals: A {o['A']}, B {o['B']}, loops {o['loop']}")
    print(f"{'k':>3} {'top kept':>17} {'bottom kept':>17} {'top - bottom':>17} {'loops':>6}")
    for k in range(20):
        t = next(r for r in res["rows"] if r["side"] == "top" and r["k"] == k)
        b = next(r for r in res["rows"] if r["side"] == "bottom" and r["k"] == k)
        dd, dse = res["diff"][k]
        print(f"{k:3d} {100 * t['disagree']:9.2f} ±{196 * t['se']:5.2f}% {100 * b['disagree']:9.2f} ±{196 * b['se']:5.2f}%"
              f" {100 * dd:+9.2f} ±{196 * dse:5.2f}% {t['loops'] + b['loops']:6d}")
    for side in ("top", "bottom"):
        print(f"half of the k = 0 disagreement reached at k = {half_depth(res['rows'], side):.2f} ({side} kept)")
    print(f"-> {csv}, {png}")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("depth", help="experiment 1: winner disagreement vs cards kept at the top/bottom")
    s.add_argument("--deals", type=int, default=200000)
    s.add_argument("--replays", type=int, default=4)
    s.add_argument("--seed", type=int, default=1)
    s.add_argument("--rule", default="empty", choices=["empty", "must"])
    s.add_argument("--out", default=os.path.join(HERE, "runs", "position"))
    s.add_argument("--fig", default=os.path.join(HERE, "figures"))
    s.set_defaults(func=cmd_depth)
    a = p.parse_args()
    a.func(a)


if __name__ == "__main__":
    main()
