#!/usr/bin/env python3
"""Position research (POSITION_RESEARCH.md): how much does the order of the cards decide the winner?

  ./position.py depth [--deals 200000] [--replays 4] [--seed 1] [--rule empty]
                      [--out runs/position] [--fig figures]
      Experiment 1. For fresh uniform deals, keep the top (or the bottom) k cards of both hands,
      shuffle the rest of each hand independently and replay; the fraction of (original, replay)
      pairs with different winners, for k = 0..19. Loops are left out of the comparison and counted.
      Writes OUT/depth.csv and FIG/position_depth.png and prints a table.

  ./position.py positions [--games 1000000] [--rate 0.0333] [--replays 2] [--seed 1] [--rule empty]
                          [--sample runs/random] [--out runs/position]
      A1. Positions at trick boundaries of uniform games (each boundary kept with probability rate),
      each replayed with both hands reshuffled (keeping sizes and cards) and with the pile the
      leader just won kept in place; tables by hand size and trick number, the watcher's evaluation
      (fitted on runs/random) against both, and the "smaller hand at an even evaluation" check.
      Writes OUT/positions.npz and FIG/position_boundaries.png.

Why disagreement: if P(A wins | what is kept) = p, the original and a replay disagree with
probability 2 p (1 - p). So half the disagreement is the Brier score of the best possible
prediction from the kept information (the court-card counts plus the kept cards): a floor for
any evaluation that sees only that much.

Games are played by ./cvc_check (make; checked against reference.py by make test), in parallel.
"""
import argparse
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DECK = np.array([0] * 28 + [1] * 4 + [2] * 4 + [3] * 4, dtype=np.uint8)
A_WINS, B_WINS, LOOP = 0, 1, 2


def outcomes(deals, rule="empty", jobs=None, split=None):
    """Outcome of each deal, the rows of an (n, 40) array of card values: 0 = A wins, 1 = B wins,
    2 = loop (exact loop detection). Runs ./cvc_check on `jobs` processes.
    With split (n sizes): each row is a trick-boundary position, the leader's split[i] cards then
    the follower's; then 0 = the leader wins, 1 = the follower wins."""
    exe = os.path.join(HERE, "cvc_check")
    if not os.path.exists(exe):
        raise SystemExit("./cvc_check not built: run make")
    deals = np.ascontiguousarray(deals, dtype=np.uint8)
    jobs = jobs or os.cpu_count()
    if split is None:
        lines = np.c_[deals + ord("0"), np.full(len(deals), ord("\n"), np.uint8)]
    else:  # "LEADER|FOLLOWER"
        split = np.asarray(split)
        assert ((split >= 1) & (split <= 39)).all()
        j = np.arange(41)
        src = np.where(j < split[:, None], j, j - 1)
        lines = np.where(j == split[:, None], ord("|"), np.take_along_axis(deals, src.clip(0, 39), 1) + ord("0"))
        lines = np.c_[lines, np.full(len(deals), ord("\n"))].astype(np.uint8)
    width = lines.shape[1] - 1  # characters echoed before the outcome

    def run(buf):
        out = subprocess.run([exe, f"--rule={rule}"], input=np.ascontiguousarray(buf).tobytes(),
                             capture_output=True, check=True).stdout
        b = np.frombuffer(out, np.uint8)
        start = np.r_[0, np.flatnonzero(b == ord("\n"))[:-1] + 1]  # lines: "DEAL OUTCOME ..."
        assert len(start) == len(buf)
        assert (b[start[:, None] + np.arange(width)] == buf[:, :width]).all()
        c = b[start + width + 1]
        assert np.isin(c, [ord("A"), ord("B"), ord("l")]).all()
        return np.where(c == ord("A"), A_WINS, np.where(c == ord("B"), B_WINS, LOOP)).astype(np.int8)

    parts = np.array_split(lines, max(1, min(len(lines) // 2000, 4 * jobs)))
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


# ---------------------------------------------------------------- A1: positions at trick boundaries
# A position: the pile is empty and a player leads. As an array row: the leader's `split` cards, then
# the follower's (top first). Rows of outcome codes: 0 = the leader wins, 1 = the follower wins, 2 = loop.

def walk(leader, follower, lead=0, rule="empty", max_steps=20000):
    """Plays a game from a trick boundary card by card, with the rules of reference.play (checked
    against it by tests/test_positions.py). leader, follower: card values, top first; lead: the
    leader's label (0 = A, 1 = B). Returns (outcome, steps, captures, boundaries): outcome 0 = A
    wins, 1 = B wins, -1 = stopped after max_steps cards (a loop or a very long game: check with
    reference.play); boundaries = the trick boundaries with both hands non-empty, the first one
    included, as (leader's hand, follower's hand, leader label, pile), pile = the cards the leader
    collected at the end of the trick before (0 for the first boundary)."""
    from collections import deque
    hands = [None, None]
    hands[lead], hands[1 - lead] = deque(leader), deque(follower)
    pile, cur, penalty, steps, captures, last = [], lead, 0, 0, 0, 0
    out = []
    while True:
        if penalty == 0 and not pile and hands[0] and hands[1]:
            out.append((tuple(hands[cur]), tuple(hands[1 - cur]), cur, last))
        if steps >= max_steps:
            return -1, steps, captures, out
        hand = hands[cur]
        if not hand:  # only with rule 'must'
            return 1 - cur, steps, captures, out
        card = hand.popleft()
        pile.append(card)
        steps += 1
        if penalty and card == 0:
            penalty -= 1
            if penalty == 0:
                cur = 1 - cur
                hands[cur].extend(pile)
                last = len(pile)
                pile.clear()
                captures += 1
        else:
            penalty = card
            cur = 1 - cur
        if rule == "empty":
            if not hands[0]:
                return 1, steps, captures, out
            if not hands[1]:
                return 0, steps, captures, out


POSITION_FIELDS = ("game", "deal", "pos", "split", "t", "nb", "lead", "pile", "winner", "steps", "captures")


def _sample_chunk(args):
    """One block of sample_positions: games first .. first + n - 1, from the random stream (seed, block)."""
    import reference as R
    seed, block, first, n, rule, rate = args
    rng = np.random.default_rng([seed, block])
    deals = random_deals(n, rng)
    f = {k: [] for k in POSITION_FIELDS}
    loops = 0
    for g in range(n):
        d = deals[g].tolist()
        o, s, c, b = walk(d[:20], d[20:], 0, rule)
        if o < 0:
            if R.play(d, rule)["outcome"] == "loop":
                loops += 1
                continue
            o, s, c, b = walk(d[:20], d[20:], 0, rule, max_steps=10 ** 9)
        for k in np.flatnonzero(rng.random(len(b)) < rate):
            L, F, lab, pile = b[k]
            for key, v in zip(POSITION_FIELDS, (first + g, deals[g], L + F, len(L), k, len(b), lab, pile, o, s, c)):
                f[key].append(v)
    out = {k: np.array(v, np.int64) for k, v in f.items() if k not in ("deal", "pos")}
    for k in ("deal", "pos"):
        out[k] = np.array(f[k], np.uint8).reshape(-1, 40)
    out["loops"] = np.array([loops])
    return out


def sample_positions(n, seed=1, rule="empty", rate=1 / 30, block=10000, jobs=None):
    """Trick boundaries of n uniform deals: each boundary of each game (both hands non-empty, the
    deal itself included) is kept independently with probability `rate`. Whether a position is kept
    depends only on the game reaching it, not on what happens next, so its future is unbiased; a
    game gives about rate x (its tricks + 1) positions, as many as it has boundaries to evaluate.
    (Picking one boundary uniformly per game would not do: it favours the boundaries of short,
    lopsided games, whose outcome is easier to predict.)
    Returns a dict of arrays, one row per position: game (index of the game), deal (its 40 cards),
    pos (the leader's split cards, then the follower's), split, t (boundaries before this one), nb
    (boundaries of the game), lead (label of the leader), pile (cards the leader collected in the
    trick before; 0 if t = 0), winner (0 = A, 1 = B), steps, captures (of the whole game); and
    loops (looping games, which give no positions). Depends on seed, n, rate and block, not on the
    number of processes."""
    from concurrent.futures import ProcessPoolExecutor
    tasks = [(seed, b, first, min(block, n - first), rule, rate) for b, first in enumerate(range(0, n, block))]
    parts = None
    if (jobs or os.cpu_count()) > 1 and len(tasks) > 1:
        try:
            with ProcessPoolExecutor(jobs or os.cpu_count()) as ex:
                parts = list(ex.map(_sample_chunk, tasks))
        except (PermissionError, OSError) as e:  # e.g. no semaphores in a sandbox: same result, slower
            print(f"sample_positions: no process pool ({e}); one process", file=sys.stderr)
    if parts is None:
        parts = [_sample_chunk(x) for x in tasks]
    out = {k: np.concatenate([p[k] for p in parts]) for k in POSITION_FIELDS}
    out["loops"] = int(sum(p["loops"][0] for p in parts))
    return out


def reshuffle_positions(pos, split, keep, rng):
    """Copies of the positions where each hand is shuffled, keeping its size and its cards, except
    the bottom keep[i] cards of the leader's hand (keep = 0: everything is shuffled), which stay."""
    n = len(pos)
    j = np.arange(40)
    split, keep = np.asarray(split)[:, None], np.broadcast_to(np.asarray(keep), (n,))[:, None]
    seg = np.where(j < split - keep, 0, np.where(j < split, 1, 2))  # shuffled, kept, shuffled
    key = seg + np.where(seg == 1, j / 40, rng.random((n, 40)))
    return np.take_along_axis(pos, np.argsort(key, axis=1), axis=1)


def leader_counts(pos, split):
    """How many 1s, 2s and 3s the leader holds: an (n, 3) array."""
    lead_part = np.arange(40) < np.asarray(split)[:, None]
    return np.stack([((pos == v) & lead_part).sum(1) for v in (1, 2, 3)], axis=1)


def leader_eval(fit, counts):
    """The watcher's evaluation (web/cvc.js evaluate, fitted by analysis.card_weights) from the
    leader's side: P(leader wins) = 1 / (1 + exp(-(c + w . (n - 2)))), n = the leader's counts.
    (The same as the watcher's P(A wins) for A leading, and 1 minus it for B leading.)"""
    return 1 / (1 + np.exp(-(fit["c"] + (counts - 2) @ np.asarray(fit["w"]))))


def positions_experiment(n=1000000, seed=1, rule="empty", rate=1 / 30, replays=2):
    """Samples positions from n games (sample_positions) and replays each `replays` times with both
    hands reshuffled ('shuffled') and `replays` times keeping the pile the leader just won
    ('pile_kept'). Returns the sample_positions dict plus real (outcome code of the real game:
    0 = the leader wins, 1 = the follower wins) and shuffled, pile_kept (replays x positions)."""
    P = sample_positions(n, seed, rule, rate)
    P["real"] = (P["winner"] != P["lead"]).astype(np.int8)
    rng = np.random.default_rng([seed, 1 << 30])
    for name, keep in (("shuffled", 0), ("pile_kept", P["pile"])):
        P[name] = np.stack([outcomes(reshuffle_positions(P["pos"], P["split"], keep, rng), rule,
                                     split=P["split"]) for _ in range(replays)])
    return P


def cluster_se(x, game):
    """Standard error of the mean of x over positions when the positions of one game are
    correlated: from the sums of the deviations by game."""
    x = np.asarray(x, float)
    _, g = np.unique(game, return_inverse=True)
    return np.sqrt((np.bincount(g, weights=x - x.mean()) ** 2).sum()) / len(x)


STAT_NAMES = ("win_real", "win_shuffled", "d_win", "floor_shuffled", "floor_pile", "real_vs",
              "brier_real", "brier_shuffled")


def floor_stats(P, mask=None):
    """Statistics of a set of positions (all, or those where mask), each as (mean, 95% half-width
    with positions clustered by game): win_real, win_shuffled (P(the leader wins) in the real games
    and in a shuffled replay) and d_win, their difference; floor_shuffled, floor_pile: half the
    disagreement of two replays, i.e. the Brier score of the best prediction of such a replay from
    what it keeps (counts, sizes, who leads; and the last pile); real_vs: disagreement of the real
    game and a shuffled replay; brier_real, brier_shuffled: the watcher's evaluation (P['eval'])
    against the real games and against shuffled replays. Positions with a looping replay are left
    out (n_loop)."""
    m = np.ones(len(P["real"]), bool) if mask is None else mask
    (s0, s1), (k0, k1) = P["shuffled"][:, m], P["pile_kept"][:, m]
    ok = (s0 != LOOP) & (s1 != LOOP) & (k0 != LOOP) & (k1 != LOOP)
    s0, s1, k0, k1 = s0[ok], s1[ok], k0[ok], k1[ok]
    real = (P["real"][m][ok] == 0).astype(float)
    e, g = P["eval"][m][ok], P["game"][m][ok]
    x = dict(win_real=real, win_shuffled=s0 == 0, d_win=real - (s0 == 0), floor_shuffled=(s0 != s1) / 2,
             floor_pile=(k0 != k1) / 2, real_vs=real != (s0 == 0), brier_real=(e - real) ** 2,
             brier_shuffled=(e - (s0 == 0)) ** 2)
    out = {k: (float(np.mean(v)), 1.96 * cluster_se(v, g)) for k, v in x.items()}
    out["n"], out["n_loop"] = int(ok.sum()), int((~ok).sum())
    return out


def cmd_positions(a):
    import time
    import analysis
    t0 = time.time()
    P = positions_experiment(a.games, a.seed, a.rule, a.rate, a.replays)
    fit = analysis.card_weights(analysis.load_sample(a.sample))
    P["eval"] = leader_eval(fit, leader_counts(P["pos"], P["split"]))
    P["rate"] = a.rate
    os.makedirs(a.out, exist_ok=True)
    np.savez_compressed(os.path.join(a.out, "positions.npz"), **P)
    print(f"{a.games:,} games, rule {a.rule}, seed {a.seed}, rate {a.rate:.4f}: {len(P['real']):,} positions "
          f"from {len(np.unique(P['game'])):,} games, {a.replays} replays per variant ({time.time() - t0:.0f} s); "
          f"looping games: {P['loops']}; looping replays: "
          f"{int((P['shuffled'] == LOOP).sum() + (P['pile_kept'] == LOOP).sum())}")
    print("columns: P(leader wins) real / shuffled replay / difference; floor = Brier of the best prediction of a "
          "replay (shuffled; last pile kept); real vs shuffled disagreement; Brier of the watcher's eval on real games "
          "/ on shuffled replays. ± = 95% (clustered by game)")
    hdr = ("n", "win real", "shuffled", "diff", "±", "floor shuf", "±", "floor pile", "real vs", "Brier real",
           "±", "Brier shuf")

    def table(title, groups):
        print(f"\n{title}\n{'':>8}" + "".join(f"{c:>11}" for c in hdr))
        for name, m in groups:
            if m is not None and m.sum() < 300:
                continue
            st = floor_stats(P, m)
            v = lambda k: f"{st[k][0]:11.4f}"  # noqa: E731
            pm = lambda k: f"{st[k][1]:11.4f}"  # noqa: E731
            print(f"{name:>8}{st['n']:11,d}" + v("win_real") + v("win_shuffled") + v("d_win") + pm("d_win")
                  + v("floor_shuffled") + pm("floor_shuffled") + v("floor_pile") + v("real_vs") + v("brier_real")
                  + pm("brier_real") + v("brier_shuffled"))

    table("all positions", [("all", None)])
    sp, t = P["split"], P["t"]
    table("by the leader's hand size", [(f"{lo}-{hi}", (sp >= lo) & (sp <= hi)) for lo, hi in
                                        ((1, 9), (10, 14), (15, 19), (20, 20), (21, 25), (26, 30), (31, 35), (36, 39))])
    table("by trick number t", [(f"{lo}-{hi}", (t >= lo) & (t <= hi)) for lo, hi in
                                ((0, 0), (1, 4), (5, 14), (15, 29), (30, 59), (60, 10 ** 6))])
    # The watcher's open question: at an even evaluation, does the smaller hand win more often?
    even = np.abs(P["eval"] - 0.5) <= 0.05
    small = np.minimum(sp, 40 - sp)
    small_leads = sp < 40 - sp
    print("\nevaluation within 0.45-0.55: P(the smaller hand wins), real games and shuffled replays (± 95%, by game)")
    print(f"{'smaller':>8}{'positions':>11}{'leads':>8}{'real':>8}{'±':>7}{'shuffled':>10}{'±':>7}")
    for lo, hi in ((1, 4), (5, 9), (10, 14), (15, 19)):
        m = even & (small >= lo) & (small <= hi)
        s0 = P["shuffled"][0]
        m &= s0 != LOOP
        if m.sum() < 300:
            continue
        rw = np.where(small_leads[m], P["real"][m] == 0, P["real"][m] == 1)
        sw = np.where(small_leads[m], s0[m] == 0, s0[m] == 1)
        g = P["game"][m]
        print(f"{f'{lo}-{hi}':>8}{int(m.sum()):11,d}{small_leads[m].mean():8.2f}{rw.mean():8.3f}"
              f"{1.96 * cluster_se(rw, g):7.3f}{sw.mean():10.3f}{1.96 * cluster_se(sw, g):7.3f}")
    os.makedirs(a.fig, exist_ok=True)
    png = os.path.join(a.fig, "position_boundaries.png")
    positions_figure(P, png)
    print(f"-> {os.path.join(a.out, 'positions.npz')}, {png}")


def positions_figure(P, path, min_n=1000):
    """Two panels by the leader's hand size: P(the leader wins) in the real games, in shuffled
    replays and by the watcher's evaluation; and the Brier score of the evaluation (real games)
    against the floor for shuffled replays."""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from viz import COLORS as C

    sizes = [n for n in range(1, 40) if (P["split"] == n).sum() >= min_n]
    st = {n: floor_stats(P, P["split"] == n) for n in sizes}
    ev = {n: P["eval"][P["split"] == n].mean() for n in sizes}
    x = np.array(sizes)
    get = lambda k, i=0: np.array([st[n][k][i] for n in sizes])  # noqa: E731
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(10, 4.3), dpi=150)
    fig.patch.set_facecolor(C["surface"])
    a1.errorbar(x, 100 * get("win_real"), yerr=100 * get("win_real", 1), fmt="o", ms=3.5, color=C["ink"],
                lw=1, label="real games (95% interval)")
    a1.plot(x, 100 * get("win_shuffled"), color=C["ink2"], lw=2, ls=(0, (5, 3)), label="hands reshuffled")
    a1.plot(x, 100 * np.array([ev[n] for n in sizes]), color=C["axis"], lw=2, label="evaluation (average)")
    a1.set_ylabel("P(the leader wins), %", fontsize=8.5, color=C["ink2"])
    a1.set_ylim(0, 100)
    a1.set_title("Who wins", loc="left", fontsize=9.5, color=C["ink"])
    a2.plot(x, get("brier_real"), color=C["ink2"], lw=2, ls=(0, (5, 3)), label="evaluation, real games")
    a2.fill_between(x, get("floor_shuffled") - get("floor_shuffled", 1), get("floor_shuffled") + get("floor_shuffled", 1),
                    color=C["ink"], alpha=0.15, lw=0)
    a2.plot(x, get("floor_shuffled"), color=C["ink"], lw=2, label="best possible from counts, sizes, lead\n(reshuffled hands)")
    a2.axhline(0.25, color=C["axis"], lw=0.8, ls=":")
    a2.text(x[0], 0.252, "coin flip", fontsize=7.5, color=C["ink2"], va="bottom")
    a2.set_ylim(0, 0.27)
    a2.set_ylabel("Brier score (lower is better)", fontsize=8.5, color=C["ink2"])
    a2.set_title("How well the winner can be predicted", loc="left", fontsize=9.5, color=C["ink"])
    for ax in (a1, a2):
        ax.set_xlabel("leader's hand size (cards)", fontsize=8.5, color=C["ink2"])
        ax.axvline(20, color=C["hair"], lw=0.8)
        for s in ("top", "right"):
            ax.spines[s].set_visible(False)
        for s in ("left", "bottom"):
            ax.spines[s].set_color(C["axis"])
        ax.tick_params(colors=C["ink2"], labelsize=8)
        ax.grid(axis="y", color=C["hair"], lw=0.6)
        ax.set_axisbelow(True)
        ax.legend(frameon=False, fontsize=7.5, labelcolor=C["ink"], loc="upper left" if ax is a1 else "lower center")
    fig.text(0.01, 0.98, "Positions at the start of a trick", fontsize=10.5, fontweight="bold", color=C["ink"], va="top")
    fig.text(0.01, 0.925, f"{len(P['real']):,} positions from {len(np.unique(P['game'])):,} random games (each trick "
             f"boundary kept with probability {P['rate']:.3f}); sizes with at least {min_n:,} positions",
             fontsize=8, color=C["ink2"], va="top")
    fig.subplots_adjust(left=0.06, right=0.99, top=0.82, bottom=0.12, wspace=0.18)
    fig.savefig(path, facecolor=C["surface"])
    plt.close(fig)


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
    s = sub.add_parser("positions", help="A1: positions at trick boundaries, replayed reshuffled")
    s.add_argument("--games", type=int, default=1000000)
    s.add_argument("--rate", type=float, default=1 / 30, help="probability of keeping each trick boundary")
    s.add_argument("--replays", type=int, default=2)
    s.add_argument("--seed", type=int, default=1)
    s.add_argument("--rule", default="empty", choices=["empty", "must"])
    s.add_argument("--sample", default=os.path.join(HERE, "runs", "random"), help="cvc_sample output (eval fit)")
    s.add_argument("--out", default=os.path.join(HERE, "runs", "position"))
    s.add_argument("--fig", default=os.path.join(HERE, "figures"))
    s.set_defaults(func=cmd_positions)
    a = p.parse_args()
    a.func(a)


if __name__ == "__main__":
    main()
