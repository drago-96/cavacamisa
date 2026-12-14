"""Position research (POSITION_RESEARCH.md): how much does the order of the cards decide the winner?

  python3 -m cavacamisa.position depth [--deals 200000] [--replays 4] [--seed 1] [--rule empty]
                      [--out runs/position] [--fig figures]
      Experiment 1. For fresh uniform deals, keep the top (or the bottom) k cards of both hands,
      shuffle the rest of each hand independently and replay; the fraction of (original, replay)
      pairs with different winners, for k = 0..19. Loops are left out of the comparison and counted.
      Writes OUT/depth.csv and FIG/position_depth.png and prints a table.

  python3 -m cavacamisa.position positions [--games 1000000] [--rate 0.0333] [--replays 2] [--seed 1] [--rule empty]
                          [--sample runs/random] [--out runs/position]
      A1. Positions at trick boundaries of uniform games (each boundary kept with probability rate),
      each replayed with both hands reshuffled (keeping sizes and cards) and with the pile the
      leader just won kept in place; tables by hand size and trick number, the watcher's evaluation
      (fitted on runs/random) against both, and the "smaller hand at an even evaluation" check.
      Writes OUT/positions.npz and FIG/position_boundaries.png.

  python3 -m cavacamisa.position variants [--replays 2] [--seed 1] [--out runs/position]
      A2. Replays every position of OUT/positions.npz after rearranging both hands so that only one
      kind of information survives: nothing more than counts and sizes (U), the gaps between court
      cards as a set (G), the sequence of ranks (S), the positions of the court cards (R), the top
      4 cards (T). Half the disagreement with the real game ~ the best Brier score from that
      information. Writes OUT/variants.npz.

  python3 -m cavacamisa.position models [--out runs/position] [--fig figures]
      A2. Nested logistic models of the leader's win (counts, sizes, first court card, second gap,
      density), fitted on even-numbered games and scored on odd ones; density measures one by one;
      calibration. Writes FIG/position_models.png (with the variants, if run).

  python3 -m cavacamisa.position density [--games 100000] [--seed 1] [--rule empty] [--out runs/position] [--fig figures]
      Do dense areas last? Every trick of uniform games (the first games of `positions`), every card
      followed: court cards per won pile and answered challenges; close pairs of court cards in the
      hands against a random order of each hand, through the game; the fate of each court card by
      the size of its cluster, and of consecutive court cards by their gap; how long a hand's
      density stays correlated; the effect of a close pair on the cards held d tricks later.
      Writes OUT/density.npz and FIG/position_density.png.

  python3 -m cavacamisa.position pairs [--out runs/position]
      Features of both hands together, from their layouts alone: who plays the first court card,
      its rank, whether it can be answered, the cards it nets if not, whether the answer can be
      answered back (pair_features); nested models on the positions of OUT/positions.npz, and, as a
      diagnostic only, the models applied after playing the next trick exactly.

  python3 -m cavacamisa.position formula [--out runs/position] [--replicate SEED [--games 1000000]]
      The compact evaluation formula (formula_terms: court cards, cards, excess close pairs, the
      first challenge; a cubic link), fitted on even games and scored on odd ones, with its
      calibration. Writes OUT/formula.json, and OUT/formula_density.json: the game page's "+ density"
      evaluation (court cards, cards held, excess close pairs). Also scores the easy formula,
          score = 1s + 0.3 x 2s + 0.15 x 3s + 0.6 x (adjacent pairs of court cards),
          P(the leader wins) from about 0.34 x (the leader's score - the follower's),
      which needs no card count and no correction for chance (easy_report; Brier 0.1842 on the games
      of seed 2, against 0.1883 for the watcher's weighted sum). With --replicate: positions of new games of that seed
      (OUT/positions_seedSEED.npz, made once), the formula fitted on all of OUT/positions.npz and
      scored on them, step by step from the weighted sum of court cards, against the watcher; and
      the coefficients refitted on the new seed.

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

from . import ROOT

DECK = np.array([0] * 28 + [1] * 4 + [2] * 4 + [3] * 4, dtype=np.uint8)
A_WINS, B_WINS, LOOP = 0, 1, 2


def outcomes(deals, rule="empty", jobs=None, split=None):
    """Outcome of each deal, the rows of an (n, 40) array of card values: 0 = A wins, 1 = B wins,
    2 = loop (exact loop detection). Runs ./cvc_check on `jobs` processes.
    With split (n sizes): each row is a trick-boundary position, the leader's split[i] cards then
    the follower's; then 0 = the leader wins, 1 = the follower wins."""
    exe = os.path.join(ROOT, "cvc_check")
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
    from .viz import COLORS as C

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
    from . import reference as R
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
    tasks = [(seed, b, first, min(block, n - first), rule, rate) for b, first in enumerate(range(0, n, block))]
    parts = _map_chunks(_sample_chunk, tasks, jobs)
    out ={k: np.concatenate([p[k] for p in parts]) for k in POSITION_FIELDS}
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
    from . import analysis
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


# ---------------------------------------------------------------- A2: what decides the winner
# Hands as (n, 40) int arrays, top card first, padded with -1 after the last card.

def split_hands(pos, split):
    """The leader's and the follower's hands of each position, padded with -1."""
    j = np.arange(40)
    s = np.asarray(split)[:, None]
    pos = np.asarray(pos).astype(np.int8)
    L = np.where(j < s, pos, -1).astype(np.int8)
    F = np.where(s + j < 40, np.take_along_axis(pos, np.minimum(s + j, 39), 1), -1).astype(np.int8)
    return L, F


def join_hands(L, F, split):
    """Positions (rows: the leader's cards, then the follower's) from the two hands."""
    j = np.arange(40)
    s = np.asarray(split)[:, None]
    return np.where(j < s, L, np.take_along_axis(F, np.clip(j - s, 0, 39), 1)).astype(np.uint8)


def court_layout(H):
    """Layout of hands H: m (cards), k (court cards), P (positions of the court cards in order, then
    99), V (their values in order, then 0) and gaps (n, 41): the plain cards before the first court
    card, between consecutive ones and after the last (k + 1 numbers summing to m - k), then 0."""
    n, j = len(H), np.arange(40)
    m, M = (H >= 0).sum(1), H > 0
    k = M.sum(1)
    order = np.argsort(np.where(M, j, 100 + j), axis=1, kind="stable")
    valid = j < k[:, None]
    P = np.where(valid, order, 99)
    V = np.where(valid, np.take_along_axis(H, order, 1), 0).astype(np.int8)
    prev = np.c_[np.full(n, -1), P[:, :-1]]
    gaps = np.zeros((n, 41), np.int64)
    gaps[:, :40] = np.where(valid, P - prev - 1, 0)
    last = np.where(k > 0, np.take_along_axis(P, np.maximum(k - 1, 0)[:, None], 1)[:, 0], -1)
    np.put_along_axis(gaps, k[:, None], (m - 1 - last)[:, None], 1)
    return m, k, P, V, gaps


def build_hands(m, k, gaps, V):
    """Hands from a layout (inverse of court_layout): court card i at sum(gaps[:i+1]) + i."""
    n, j = len(m), np.arange(40)
    at = np.cumsum(gaps[:, :40], 1) + j
    H = np.zeros((n, 41), np.int8)
    H[:, :40] = np.where(j < m[:, None], 0, -1)
    np.put_along_axis(H, np.where(j < k[:, None], at, 40), np.where(j < k[:, None], V, 0).astype(np.int8), 1)
    return H[:, :40]


def permute_prefix(A, q, rng):
    """Each row of A with its first q[i] entries in a random order (the rest unchanged)."""
    j = np.arange(A.shape[1])
    return np.take_along_axis(A, np.argsort(np.where(j < q[:, None], rng.random(A.shape), 2 + j), 1), 1)


def rearrange_hand(H, kind, rng, top=4):
    """A random rearrangement of each hand (sizes and cards unchanged) that keeps:
    'U' nothing else (uniform shuffle); 'G' the gaps between court cards as a set (pure density:
    gaps and ranks both reordered); 'R' the positions of the court cards (ranks reordered among
    them); 'S' the sequence of the ranks (at new uniform positions); 'T' the top `top` cards (the
    rest shuffled)."""
    j = np.arange(40)
    m = (H >= 0).sum(1)
    if kind in ("U", "T"):
        kept = j < np.minimum(top if kind == "T" else 0, m)[:, None]
        key = np.where(kept, j / 40 - 1, np.where(j < m[:, None], rng.random(H.shape), 2 + j))
        return np.take_along_axis(H, np.argsort(key, 1), 1)
    m, k, P, V, gaps = court_layout(H)
    if kind == "G":
        return build_hands(m, k, permute_prefix(gaps, k + 1, rng), permute_prefix(V, k, rng))
    if kind == "R":
        return build_hands(m, k, gaps, permute_prefix(V, k, rng))
    if kind == "S":
        m2, k2, _, _, gaps2 = court_layout(rearrange_hand(H, "U", rng))
        return build_hands(m2, k2, gaps2, V)
    raise ValueError(kind)


VARIANTS = dict(U="uniform reshuffle (counts, sizes, lead)", G="gaps kept as a set (density)",
                S="rank sequence kept", R="court positions kept (ranks reshuffled)", T="top 4 cards kept")


def variants_experiment(P, seed=1, replays=2, rule="empty"):
    """Replays every position `replays` times for each kind of rearrangement of both hands
    (rearrange_hand). Returns {kind: outcome codes (replays, n)}: 0 = the leader wins."""
    rng = np.random.default_rng([seed, 2 << 30])
    L, F = split_hands(P["pos"], P["split"])
    out = {}
    for kind in VARIANTS:
        out[kind] = np.stack([outcomes(join_hands(rearrange_hand(L, kind, rng), rearrange_hand(F, kind, rng),
                                                  P["split"]), rule, split=P["split"]) for _ in range(replays)])
    return out


def variant_stats(P, R, kind, mask=None):
    """For one kind of replay: real_vs = P(the real game and a replay disagree), whose half is about
    the Brier score of the best prediction from what the replay keeps; floor = half the disagreement
    of two replays. Both (mean, 95% half-width, clustered by game)."""
    m = np.ones(len(P["real"]), bool) if mask is None else mask
    r0, r1 = R[kind][0][m], R[kind][1][m]
    ok = (r0 != LOOP) & (r1 != LOOP)
    g = P["game"][m][ok]
    x = dict(real_vs=(P["real"][m][ok] != r0[ok]), floor=(r0[ok] != r1[ok]) / 2)
    out = {k: (float(np.mean(v)), 1.96 * cluster_se(v, g)) for k, v in x.items()}
    out["n_loop"] = int((~ok).sum())
    return out


def hand_features(H):
    """Features of hands H (padded with -1): counts c1, c2, c3; size m; d1, r1 (depth = plain cards
    above the first court card, and its value; d1 = -1, r1 = 0 if none); g2, r2 (plain cards between
    the first two court cards and the second's value; -1, 0 if fewer than 2); density: close0,
    close1, close2 (consecutive court cards with at most 0, 1, 2 plain cards between them), win4,
    win8 (most court cards in any 4 or 8 consecutive cards), top8 (court cards among the top 8)."""
    m, k, P, V, gaps = court_layout(H)
    M = (H > 0).astype(np.int64)
    f = {f"c{r}": (H == r).sum(1) for r in (1, 2, 3)}
    f["m"] = m
    f["d1"], f["r1"] = np.where(k > 0, gaps[:, 0], -1), V[:, 0].astype(np.int64)
    f["g2"], f["r2"] = np.where(k > 1, gaps[:, 1], -1), V[:, 1].astype(np.int64)
    inner = (np.arange(41) >= 1) & (np.arange(41) < k[:, None])  # gaps between consecutive court cards
    for g in (0, 1, 2):
        f[f"close{g}"] = (inner & (gaps <= g)).sum(1)
    cs = np.c_[np.zeros(len(H), np.int64), np.cumsum(M, 1)]
    for w in (4, 8):
        f[f"win{w}"] = (cs[:, w:] - cs[:, :-w]).max(1)
    f["top8"] = M[:, :8].sum(1)
    return f


DENSITY = ("close0", "close1", "close2", "win4", "win8", "top8")
DEPTH_BUCKETS = ((0, 0), (1, 1), (2, 2), (3, 3), (4, 5), (6, 8), (9, 39))
GAP_BUCKETS = ((0, 0), (1, 1), (2, 2), (3, 4), (5, 7), (8, 39))


NO_COURT = 99


def pair_features(fL, fF):
    """How the two hands meet in the first trick, from their layouts alone (no card is played).
    Play alternates leader, follower, ..., so with d = plain cards above a hand's first court card
    (NO_COURT if none), the leader plays the first court card iff dL <= dF. lead_first: that;
    rank: its value r; answered: the other hand's first court card lies within the r cards it must
    pay (offset dF - dL for the leader's challenge, dL - dF - 1 for the follower's); swing: if not
    answered, the cards the challenger nets (dL + r for the leader, -(dF + 1 + r) for the
    follower), else 0; back: answered, and the challenger's second court card lies within the
    answer's rank (gap to it < the answer's value)."""
    dL = np.where(fL["d1"] >= 0, fL["d1"], NO_COURT)
    dF = np.where(fF["d1"] >= 0, fF["d1"], NO_COURT)
    lf = dL <= dF
    r = np.where(lf, fL["r1"], fF["r1"])
    ans = np.where(lf, dF - dL, dL - dF - 1) < r
    swing = np.where(ans, 0, np.where(lf, dL + r, -(dF + 1 + r)))
    g2 = np.where(lf, fL["g2"], fF["g2"])
    back = ans & (g2 >= 0) & (g2 < np.where(lf, fF["r1"], fL["r1"]))
    return dict(lead_first=lf, rank=r, answered=ans, swing=swing, back=back)


def next_trick(L, F, rule="empty"):
    """Plays one trick from a boundary (leader's and follower's hands, top first), with the rules of
    walk. Returns (leader_won, L2, F2): L2, F2 = the hands of the next boundary (the trick's winner
    leads), or None for both if the game ended in the trick (leader_won = the leader won the game)."""
    from collections import deque
    hands, pile, cur, penalty = [deque(L), deque(F)], [], 0, 0
    while True:
        hand = hands[cur]
        if not hand:  # only with rule 'must'
            return cur == 1, None, None
        card = hand.popleft()
        pile.append(card)
        won = None
        if penalty and card == 0:
            penalty -= 1
            if penalty == 0:
                won = 1 - cur
                hands[won].extend(pile)
                cur = won
        else:
            penalty = card
            cur = 1 - cur
        if rule == "empty" and not (hands[0] and hands[1]):
            return bool(hands[0]), None, None
        if won is not None:
            return won == 0, tuple(hands[won]), tuple(hands[1 - won])


def design(fL, fF, parts):
    """Design matrix (with a column of ones first) of the leader's win, from the leader's and the
    follower's hand features. parts: 'counts' (the leader's c - 2; the follower's are 4 - those),
    'size' (piecewise linear in the leader's size, knots every 5 cards, and counts x size),
    'first' (for each hand: depth bucket x value of the first court card, one-hot; none = 0),
    'second' (for each hand: bucket of the gap to the second court card, one-hot, and its value),
    any density name of hand_features (for each hand), and from pair_features: 'pair' (who
    challenges first x its rank x answered, one-hot), 'swing' (cards an unanswered first challenge
    nets, for each side) and 'back' (the answer is answered back, for each challenger)."""
    cols = [np.ones(len(fL["m"]))]
    if any(p in parts for p in ("pair", "swing", "back")):
        pf = pair_features(fL, fF)
        if "pair" in parts:  # who challenges first x its rank x answered, one-hot
            for lf in (True, False):
                for r in (1, 2, 3):
                    for ans in (False, True):
                        cols.append(((pf["lead_first"] == lf) & (pf["rank"] == r) & (pf["answered"] == ans)).astype(float))
        if "swing" in parts:  # cards netted by an unanswered first challenge, for each side
            cols += [np.maximum(pf["swing"], 0) / 10, np.maximum(-pf["swing"], 0) / 10]
        if "back" in parts:  # an answered first challenge is answered back
            cols += [(pf["back"] & pf["lead_first"]).astype(float), (pf["back"] & ~pf["lead_first"]).astype(float)]
    if "counts" in parts:
        cols += [fL[f"c{r}"] - 2.0 for r in (1, 2, 3)]
    if "size" in parts:
        s = (fL["m"] - 20) / 20
        cols += [s] + [np.maximum(0, fL["m"] - kn) / 20 for kn in (5, 10, 15, 20, 25, 30, 35)]
        cols += [(fL[f"c{r}"] - 2.0) * s for r in (1, 2, 3)]
    for f in (fL, fF):
        if "first" in parts:
            for lo, hi in DEPTH_BUCKETS:
                for r in (1, 2, 3):
                    cols.append(((f["d1"] >= lo) & (f["d1"] <= hi) & (f["r1"] == r)).astype(float))
        if "second" in parts:
            for lo, hi in GAP_BUCKETS:
                cols.append(((f["g2"] >= lo) & (f["g2"] <= hi)).astype(float))
            cols += [(f["r2"] == 2).astype(float), (f["r2"] == 3).astype(float)]
        for name in DENSITY:
            if name in parts:
                cols.append(f[name].astype(float))
    return np.column_stack(cols)


def fit_logistic(X, y, l2=1e-3, iters=50):
    """Maximum likelihood logistic regression by Newton's method, with a small ridge penalty
    (not on the first column) so that empty one-hot columns do no harm. Returns the coefficients."""
    b = np.zeros(X.shape[1])
    pen = np.full(X.shape[1], l2 * len(y))
    pen[0] = 0
    for _ in range(iters):
        p = 1 / (1 + np.exp(-X @ b))
        step = np.linalg.solve(X.T @ (X * (p * (1 - p))[:, None]) + np.diag(pen), X.T @ (y - p) - pen * b)
        b += step
        if np.abs(step).max() < 1e-9:
            break
    return b


MODELS = [("M1 counts + lead", ("counts",)),
          ("M2 + hand sizes", ("counts", "size")),
          ("M2 + density", ("counts", "size") + DENSITY),
          ("M3 + first court card", ("counts", "size", "first")),
          ("M4 + second gap", ("counts", "size", "first", "second")),
          ("M5 + density", ("counts", "size", "first", "second") + DENSITY)]


def models_experiment(P):
    """Fits MODELS on the positions of even-numbered games and scores them on the others (the
    leader's win; Brier score, clustered by game). Also each density measure alone added to M2,
    and the watcher's evaluation. Returns dict: rows (name, Brier, ±, gain over the reference
    model, ±), single (density name -> gain over M2, ±), pred (name -> test predictions), test
    (mask), y."""
    L, F = split_hands(P["pos"], P["split"])
    fL, fF = hand_features(L), hand_features(F)
    y = (P["real"] == 0).astype(float)
    test = P["game"] % 2 == 1
    g = P["game"][test]
    pred, rows = {}, []

    def run(name, parts):
        X = design(fL, fF, parts)
        b = fit_logistic(X[~test], y[~test])
        pred[name] = 1 / (1 + np.exp(-X[test] @ b))
        return b

    brier = lambda p: (p - y[test]) ** 2  # noqa: E731
    pred["watcher's evaluation"] = P["eval"][test]
    coef = {}
    for name, parts in MODELS:
        coef[name] = run(name, parts)
    ref = {"M2 + hand sizes": "M1 counts + lead", "M2 + density": "M2 + hand sizes",
           "M3 + first court card": "M2 + hand sizes", "M4 + second gap": "M3 + first court card",
           "M5 + density": "M4 + second gap", "M1 counts + lead": "watcher's evaluation"}
    for name in ["watcher's evaluation"] + [n for n, _ in MODELS]:
        b = brier(pred[name])
        d = brier(pred[ref[name]]) - b if name in ref else None
        rows.append((name, b.mean(), 1.96 * cluster_se(b, g), ref.get(name),
                     None if d is None else d.mean(), None if d is None else 1.96 * cluster_se(d, g)))
    single = {}
    base = brier(pred["M2 + hand sizes"])
    for dn in DENSITY:
        run("M2 + " + dn, ("counts", "size", dn))
        d = base - brier(pred["M2 + " + dn])
        single[dn] = (d.mean(), 1.96 * cluster_se(d, g))
    return dict(rows=rows, single=single, pred=pred, test=test, y=y, coef=coef, fL=fL, fF=fF)


PAIR_MODELS = [
    ("P0 = M2 + density", ("counts", "size") + DENSITY),
    ("P1 = P0 + who challenges first x rank x answered", ("counts", "size", "pair") + DENSITY),
    ("P2 = P1 + cards an unanswered challenge nets", ("counts", "size", "pair", "swing") + DENSITY),
    ("P3 = P2 + answered back", ("counts", "size", "pair", "swing", "back") + DENSITY),
    ("P4 = P3 + each hand's first court card, second gap", ("counts", "size", "pair", "swing", "back", "first", "second")
     + DENSITY),
]


def pad_hands(hands):
    """Rows of card values (top first), padded with -1 to 40."""
    H = np.full((len(hands), 40), -1, np.int8)
    for i, h in enumerate(hands):
        H[i, :len(h)] = h
    return H


def lookahead_pred(L, F, b, parts, rule="empty"):
    """P(the leader wins) by playing the next trick exactly and applying the model with coefficients
    b (design parts) to the position it leads to; 1 or 0 if the game ends in that trick. A
    diagnostic, not an evaluation formula."""
    out = np.empty(len(L))
    nxt, keep, flip = [], [], []
    for i in range(len(L)):
        won, L2, F2 = next_trick(L[i][L[i] >= 0].tolist(), F[i][F[i] >= 0].tolist(), rule)
        if L2 is None:
            out[i] = float(won)
        else:
            nxt.append((L2, F2))
            keep.append(i)
            flip.append(not won)
    X = design(hand_features(pad_hands([x for x, _ in nxt])), hand_features(pad_hands([y for _, y in nxt])), parts)
    p = 1 / (1 + np.exp(-X @ b))
    out[keep] = np.where(flip, 1 - p, p)
    return out


def pairs_experiment(P, rule="empty"):
    """Fits PAIR_MODELS like models_experiment (even games; scored on odd games) and the one-trick
    lookahead of P0 and P3 as a reference. Returns dict: rows (name, Brier, ±, gain over the row
    before, ±), coef, pred, test, y, fL, fF, pf (pair_features)."""
    L, F = split_hands(P["pos"], P["split"])
    fL, fF = hand_features(L), hand_features(F)
    y = (P["real"] == 0).astype(float)
    test = P["game"] % 2 == 1
    g = P["game"][test]
    brier = lambda p: (p - y[test]) ** 2  # noqa: E731
    pred, coef, rows, prev = {}, {}, [], None
    for name, parts in PAIR_MODELS:
        X = design(fL, fF, parts)
        coef[name] = fit_logistic(X[~test], y[~test])
        pred[name] = 1 / (1 + np.exp(-X[test] @ coef[name]))
    for name, parts in PAIR_MODELS[:1] + PAIR_MODELS[3:4]:
        pred[name + ", one trick played"] = lookahead_pred(L[test], F[test], coef[name], parts, rule)
    for name in pred:
        b = brier(pred[name])
        ref = prev if not name.endswith("played") else name[: -len(", one trick played")]
        d = brier(pred[ref]) - b if ref else None
        rows.append((name, b.mean(), 1.96 * cluster_se(b, g), ref, None if d is None else d.mean(),
                     None if d is None else 1.96 * cluster_se(d, g)))
        if not name.endswith("played"):
            prev = name
    return dict(rows=rows, coef=coef, pred=pred, test=test, y=y, fL=fL, fF=fF, pf=pair_features(fL, fF))


def cmd_pairs(a):
    import time
    t0 = time.time()
    P = load_positions(a.out)
    res = pairs_experiment(P, a.rule)
    test, y, pf = res["test"], res["y"], res["pf"]
    print(f"{test.sum():,} held-out positions (odd games), fitted on {(~test).sum():,} ({time.time() - t0:.0f} s)")
    print(f"{'':62}{'Brier':>16}{'gain':>18}")
    for name, b, pm, ref, d, dpm in res["rows"]:
        gain = "" if d is None else f"{d:+.4f}±{dpm:.4f}"
        print(f"{name:62}{b:10.4f}±{pm:.4f}{gain:>18}")
    var_path = os.path.join(a.out, "variants.npz")
    if os.path.exists(var_path):
        R = dict(np.load(var_path))
        for kind in ("T", "R"):
            st = variant_stats(P, R, kind)
            print(f"{'best possible keeping ' + VARIANTS[kind]:62}{st['real_vs'][0] / 2:10.4f}±{st['real_vs'][1] / 2:.4f}")
    print("\nFirst challenge (all positions): share, P(leader wins), P3 logit coefficient")
    b3 = res["coef"][PAIR_MODELS[3][0]]
    j = 1
    for lf in (True, False):
        for r in (1, 2, 3):
            for ans in (False, True):
                m = (pf["lead_first"] == lf) & (pf["rank"] == r) & (pf["answered"] == ans)
                who = "leader" if lf else "follower"
                print(f"  {who:>8} challenges with a {r}, {'answered' if ans else 'unanswered':>10}: {m.mean():6.3f} "
                      f"{y[m].mean():7.3f} {b3[j]:+7.3f}")
                j += 1
    print(f"  swing coefficients (per 10 cards netted by the leader / follower): {b3[j]:+.3f} {b3[j + 1]:+.3f}; "
          f"answered back (leader / follower challenged): {b3[j + 2]:+.3f} {b3[j + 3]:+.3f}")
    print(f"  answered: {pf['answered'].mean():.3f}; answered back, of answered: {pf['back'][pf['answered']].mean():.3f}")


FORMULA_NAMES = {"1s": "1s held", "2s": "2s held", "3s": "3s held", "cards": "cards held",
                 "adjacent": "excess adjacent court-card pairs", "close1": "excess pairs at most 1 apart",
                 "answered1": "first challenge, a 1, answered", "answered2": "first challenge, a 2, answered",
                 "answered3": "first challenge, a 3, answered", "back": "first challenge answered back"}


def formula_terms(fL, fF, challenge=True):
    """Terms of the evaluation formula, each the leader's minus the follower's: court cards of each
    rank, cards, and excess close pairs (close0 and close1 minus their expectation for a random
    order of that hand, close_expected); with challenge, the first challenge from pair_features,
    +1 when it is the leader's and -1 when it is the follower's: answered (by the challenge's rank)
    and answered back."""
    def excess(f, g):
        return f[f"close{g}"] - close_expected(f["m"], f["c1"] + f["c2"] + f["c3"], g)

    T = {f"{r}s": (fL[f"c{r}"] - fF[f"c{r}"]).astype(float) for r in (1, 2, 3)}
    T["cards"] = (fL["m"] - fF["m"]).astype(float)
    T["adjacent"], T["close1"] = excess(fL, 0) - excess(fF, 0), excess(fL, 1) - excess(fF, 1)
    if challenge:
        pf = pair_features(fL, fF)
        sg = np.where(pf["lead_first"], 1.0, -1.0)
        for r in (1, 2, 3):
            T[f"answered{r}"] = sg * (pf["answered"] & (pf["rank"] == r))
        T["back"] = sg * pf["back"]
    return T


def fit_formula(T, y, train):
    """Logistic score z = b0 + sum b_i T_i fitted on train, then P = 1 / (1 + exp(-(c0 + c1 z + c3 z^3)))
    fitted on train too (it straightens the S-shaped miscalibration of z). Returns (b, c, z, p)."""
    X = np.column_stack([np.ones(len(y))] + list(T.values()))
    b = fit_logistic(X[train], y[train])
    z = X @ b
    Z = np.column_stack([np.ones(len(y)), z, z ** 3])
    c = fit_logistic(Z[train], y[train])
    return b, c, z, 1 / (1 + np.exp(-Z @ c))


LADDER = [("weighted sum of 1s, 2s, 3s (+ who leads), refitted", ("1s", "2s", "3s"), False),
          ("+ cards held", ("1s", "2s", "3s", "cards"), False),
          ("+ excess close pairs", ("1s", "2s", "3s", "cards", "adjacent", "close1"), False),
          ("+ first challenge", tuple(FORMULA_NAMES), False),
          ("+ cubic link = the formula", tuple(FORMULA_NAMES), True)]


def fit_terms(T, keys, y, mask, cubic):
    """fit_formula on a subset of the terms (keys), with or without the cubic link. Returns (b, c)."""
    X = np.column_stack([np.ones(len(y))] + [T[k] for k in keys])
    b = fit_logistic(X[mask], y[mask])
    if not cubic:
        return b, None
    z = X @ b
    Z = np.column_stack([np.ones(len(y)), z, z ** 3])
    return b, fit_logistic(Z[mask], y[mask])


def predict_terms(T, keys, b, c):
    z = np.column_stack([np.ones(len(T[keys[0]]))] + [T[k] for k in keys]) @ b
    return 1 / (1 + np.exp(-(z if c is None else c[0] + c[1] * z + c[2] * z ** 3)))


def logistic_se(X, y, b, game):
    """Standard errors of logistic coefficients b, with observations clustered by game (sandwich)."""
    p = 1 / (1 + np.exp(-X @ b))
    inv = np.linalg.inv(X.T @ (X * (p * (1 - p))[:, None]))
    _, gi = np.unique(game, return_inverse=True)
    S = np.stack([np.bincount(gi, weights=X[:, c] * (y - p)) for c in range(X.shape[1])], 1)
    return np.sqrt(np.diag(inv @ (S.T @ S) @ inv))


def eval_positions(n, seed, rule="empty", sample_dir=None):
    """Positions of n games (sample_positions, no replays) with real (0 = the leader wins) and the
    watcher's evaluation eval, as in `positions`."""
    from . import analysis
    P = sample_positions(n, seed, rule)
    P["real"] = (P["winner"] != P["lead"]).astype(np.int8)
    fit = analysis.card_weights(analysis.load_sample(sample_dir or os.path.join(ROOT, "runs", "random")))
    P["eval"] = leader_eval(fit, leader_counts(P["pos"], P["split"]))
    return P


def replicate_formula(A, B):
    """The formula fitted on all positions of A and scored on all of B (other games, other seed),
    against the watcher and each step of LADDER; and refitted on B to compare coefficients. Returns a
    dict of tables."""
    T, y = {}, {}
    for k, P in (("A", A), ("B", B)):
        L, F = split_hands(P["pos"], P["split"])
        T[k] = formula_terms(hand_features(L), hand_features(F))
        y[k] = (P["real"] == 0).astype(float)
    allA, allB = np.ones(len(y["A"]), bool), np.ones(len(y["B"]), bool)
    gB = B["game"]
    keys = tuple(FORMULA_NAMES)
    coef = {}
    for k, m in (("A", allA), ("B", allB)):
        b, c = fit_terms(T[k], keys, y[k], m, True)
        X = np.column_stack([np.ones(len(y[k]))] + [T[k][j] for j in keys])
        coef[k] = (b, logistic_se(X, y[k], b, (A if k == "A" else B)["game"]), c)
    yb = y["B"]
    brier = lambda p: (p - yb) ** 2  # noqa: E731
    pred = {"watcher's evaluation (fitted at the deal)": B["eval"]}
    for name, ks, cubic in LADDER:
        b, c = fit_terms(T["A"], ks, y["A"], allA, cubic)
        pred[name] = predict_terms(T["B"], ks, b, c)
    ladder, prev = [], None
    for name, p in pred.items():
        e = brier(p)
        d = None if prev is None else brier(pred[prev]) - e
        ladder.append((name, e.mean(), 1.96 * cluster_se(e, gB), None if d is None else d.mean(),
                       None if d is None else 1.96 * cluster_se(d, gB)))
        prev = name
    b, c = coef["B"][0], coef["B"][2]
    in_sample = brier(predict_terms(T["B"], keys, b, c)).mean()
    w, f = pred["watcher's evaluation (fitted at the deal)"], pred[LADDER[-1][0]]
    favw, favf = w >= 0.5, f >= 0.5
    differ = favw != favf
    t = B["t"]
    phases = []
    for lab, m in (("the deal", t == 0), ("tricks 1-9", (t >= 1) & (t <= 9)), ("trick 10 on", t >= 10)):
        ew, ef = brier(w)[m], brier(f)[m]
        phases.append((lab, int(m.sum()), ew.mean(), ef.mean(), 1.96 * cluster_se(ew - ef, gB[m]),
                       (favw[m] == yb[m]).mean(), (favf[m] == yb[m]).mean()))
    return dict(coef=coef, ladder=ladder, in_sample=in_sample, n=(len(y["A"]), len(yb)),
                fav=((favw == yb).mean(), (favf == yb).mean()), differ=differ.mean(),
                differ_right=(favf[differ] == yb[differ]).mean(), absdiff=np.abs(f - w).mean(),
                big=(np.abs(f - w) > 0.1).mean(), phases=phases)


def print_replication(r, seeds):
    nA, nB = r["n"]
    print(f"\nReplication: fitted on all {nA:,} positions of seed {seeds[0]}, scored on {nB:,} positions of "
          f"seed {seeds[1]} (other games); ± 95%, by game")
    print(f"{'':58}{'Brier':>16}{'gain':>18}")
    for name, e, pm, d, dpm in r["ladder"]:
        gain = "" if d is None else f"{d:+.4f}±{dpm:.4f}"
        print(f"{name:58}{e:10.4f}±{pm:.4f}{gain:>18}")
    print(f"{'(the formula refitted on seed ' + str(seeds[1]) + ' itself)':58}{r['in_sample']:10.4f}")
    (bA, sA, cA), (bB, sB, cB) = r["coef"]["A"], r["coef"]["B"]
    print(f"\nCoefficients (± 95%, by game){'':22}{'seed ' + str(seeds[0]):>18}{'seed ' + str(seeds[1]):>18}")
    for name, i in [("intercept", 0)] + [(FORMULA_NAMES[k], j + 1) for j, k in enumerate(FORMULA_NAMES)]:
        print(f"  {name:48}{bA[i]:+9.4f}±{1.96 * sA[i]:.4f}{bB[i]:+9.4f}±{1.96 * sB[i]:.4f}")
    print(f"  {'link c0, c1, c3':48}{cA[0]:+.3f} {cA[1]:.3f} {cA[2]:.4f}   {cB[0]:+.3f} {cB[1]:.3f} {cB[2]:.4f}")
    fw, ff = r["fav"]
    print(f"\nWatcher vs formula on seed {seeds[1]}: the favourite (> 50%) wins {fw:.3f} vs {ff:.3f}; they name different "
          f"favourites in {r['differ']:.3f} of positions, and then the formula's favourite wins {r['differ_right']:.3f}; "
          f"mean |difference| {r['absdiff']:.3f}, more than 10 points apart in {r['big']:.3f}")
    print(f"{'':14}{'positions':>11}{'Brier watcher':>15}{'formula':>9}{'gain':>16}{'favourite wins':>17}")
    for lab, n, ew, ef, pm, aw, af in r["phases"]:
        print(f"{lab:>14}{n:11,}{ew:15.4f}{ef:9.4f}{ew - ef:+10.4f}±{pm:.4f}{aw:10.3f} / {af:.3f}")


DENSITY_FORMULA = ("1s", "2s", "3s", "cards", "adjacent", "close1")


def density_fit(T, y, mask):
    """The website's density formula: DENSITY_FORMULA terms with the cubic link (fit_terms), as the
    dict written to formula_density.json: c (intercept: the leader's edge), w (1s, 2s, 3s), cards,
    adjacent, close1, link (c0, c1, c3)."""
    b, c = fit_terms(T, DENSITY_FORMULA, y, mask, True)
    return dict(c=float(b[0]), w=[float(x) for x in b[1:4]], cards=float(b[4]), adjacent=float(b[5]),
                close1=float(b[6]), link=[float(x) for x in c])


def density_eval(fit, A, B, a_leads):
    """P(A wins) by the density formula `fit` (density_fit) for hands A and B (rows of card values,
    top first, padded with -1) and who leads; the reference for web/cvc.js evaluateDensity. The
    terms are antisymmetric, so with B leading, P(A wins) = 1 - P(B wins as the leader)."""
    T = formula_terms(hand_features(A), hand_features(B), challenge=False)
    x = (sum(w * T[k] for w, k in zip(fit["w"], ("1s", "2s", "3s"))) + fit["cards"] * T["cards"]
         + fit["adjacent"] * T["adjacent"] + fit["close1"] * T["close1"])
    s = np.where(a_leads, 1.0, -1.0)
    z = fit["c"] + s * x
    k0, k1, k3 = fit["link"]
    pl = 1 / (1 + np.exp(-(k0 + k1 * z + k3 * z ** 3)))
    return np.where(a_leads, pl, 1 - pl)


def density_check(fit, n=300, seed=99):
    """Positions with P(A wins) by density_eval, for web/tests/test_eval.mjs: trick boundaries of
    random games, random splits of random deals, and a few extreme hands. Rows [A, B, A leads, p],
    hands as strings of digits."""
    rng = np.random.default_rng(seed)
    S = sample_positions(n // 3, seed=seed, rate=1 / 10, block=n // 3, jobs=1)
    hands = []
    for pos, sp, lead in list(zip(S["pos"], S["split"], S["lead"]))[: n // 2]:
        L, F = pos[:sp].tolist(), pos[sp:].tolist()
        hands.append((L, F, True) if lead == 0 else (F, L, False))
    for d in random_deals(n - len(hands) - 4, rng):
        cut = int(rng.integers(1, 40))
        hands.append((d[:cut].tolist(), d[cut:].tolist(), bool(rng.integers(2))))
    court = [1] * 4 + [2] * 4 + [3] * 4
    hands += [([3], court[:11] + [0] * 28, True), (court + [0] * 27, [0], False),
              ([0] * 20, court + [0] * 8, True), ([1, 0, 1, 1] + [0] * 16, [0] * 8 + court[1:4] + court[4:], False)]
    A, B = pad_hands([h[0] for h in hands]), pad_hands([h[1] for h in hands])
    lead = np.array([h[2] for h in hands])
    p = density_eval(fit, A, B, lead)
    return [["".join(map(str, a)), "".join(map(str, b)), bool(l), float(q)] for (a, b, l), q in zip(hands, p)]


EASY_ROUNDED = (1.0, 0.3, 0.15, 0.6)  # 1s, 2s, 3s, adjacent pairs


def easy_terms(fL, fF):
    """The easy formula's terms, the leader's minus the follower's: court cards of each rank and
    adjacent pairs of court cards (close0, raw: no correction for chance, no card count)."""
    T = {f"{r}s": (fL[f"c{r}"] - fF[f"c{r}"]).astype(float) for r in (1, 2, 3)}
    T["adjacent"] = (fL["close0"] - fF["close0"]).astype(float)
    return T


def easy_report(PA, PB=None):
    """Brier scores of the easy formula: fitted freely, and with the rounded weights EASY_ROUNDED
    (only a scale and the leader's edge fitted), each with the plain and the cubic link. Fitted on
    the even games of PA and scored on its odd games; with PB, fitted on all of PA, scored on PB."""
    def prep(P):
        L, F = split_hands(P["pos"], P["split"])
        T = easy_terms(hand_features(L), hand_features(F))
        T1 = {"score": sum(w * T[k] for w, k in zip(EASY_ROUNDED, T))}
        return T, T1, (P["real"] == 0).astype(float)
    TA, RA, yA = prep(PA)
    if PB is None:
        train, test = PA["game"] % 2 == 0, PA["game"] % 2 == 1
        TB, RB, yB = TA, RA, yA
    else:
        TB, RB, yB = prep(PB)
        train, test = np.ones(len(yA), bool), np.ones(len(yB), bool)
    rows = []
    for name, (Ta, Tb) in (("free weights", (TA, TB)), ("rounded weights", (RA, RB))):
        keys = tuple(Ta)
        for cubic in (False, True):
            b, c = fit_terms(Ta, keys, yA, train, cubic)
            p = predict_terms({k: v[test] for k, v in Tb.items()}, keys, b, c)
            rows.append((name, cubic, float(((p - yB[test]) ** 2).mean()), b))
    return rows


def calibration(p, y, groups):
    """Mean prediction and observed rate in each group (a list of masks)."""
    return [(int(m.sum()), p[m].mean(), y[m].mean()) for m in groups]


def cmd_formula(a):
    import json
    P = load_positions(a.out)
    L, F = split_hands(P["pos"], P["split"])
    fL, fF = hand_features(L), hand_features(F)
    y = (P["real"] == 0).astype(float)
    test = P["game"] % 2 == 1
    g = P["game"][test]
    yt = y[test]
    brier = lambda p: (p - yt) ** 2  # noqa: E731
    res = {}
    for name, ch in (("without the challenge", False), ("full", True)):
        T = formula_terms(fL, fF, ch)
        b, c, z, p = fit_formula(T, y, ~test)
        res[name] = dict(T=T, b=b, c=c, z=z, p=p)
    print(f"{test.sum():,} held-out positions (odd games); fitted on {(~test).sum():,} (even games)")
    print(f"{'':52}{'Brier':>16}{'gain over the watcher':>26}")
    ref = brier(P["eval"][test])
    print(f"{'watcher (counts and who leads, fitted at the deal)':52}{ref.mean():10.4f}±{1.96 * cluster_se(ref, g):.4f}")
    for name, r in res.items():
        for lab, pp in (("score z only", 1 / (1 + np.exp(-r["z"][test]))), ("with the cubic", r["p"][test])):
            bb = brier(pp)
            d = ref - bb
            print(f"{'formula ' + name + ', ' + lab:52}{bb.mean():10.4f}±{1.96 * cluster_se(bb, g):.4f}"
                  f"{d.mean():+16.4f}±{1.96 * cluster_se(d, g):.4f}")
    r = res["full"]
    b, c = r["b"], r["c"]
    print("\nThe formula (from the leader's side; every term is the leader's minus the follower's):")
    print(f"  z = {b[0]:+.3f}")
    for (k, v), coef in zip(r["T"].items(), b[1:]):
        print(f"      {coef:+.4f} x {FORMULA_NAMES[k]}")
    print(f"  P(the leader wins) = 1 / (1 + exp(-({c[0]:+.3f} {c[1]:+.3f} z {c[2]:+.4f} z^3)))")
    w = b[1:4] / b[1]
    print(f"  court-card worth 1 : {w[1]:.2f} : {w[2]:.2f}; a plain card is worth {b[4] / b[1]:+.3f} of a 1;"
          f" an excess adjacent pair {(b[5] + b[6]) / b[1]:+.2f}, an excess 1-apart pair {b[6] / b[1]:+.2f}")
    p = r["p"][test]
    q = np.quantile(p, np.linspace(0, 1, 11))
    dec = np.clip(np.searchsorted(q, p, side="right") - 1, 0, 9)
    print("calibration by decile of the prediction (predicted, observed):")
    print("  " + "  ".join(f"{pm:.2f}/{ob:.2f}" for _, pm, ob in calibration(p, yt, [dec == i for i in range(10)])))
    sp = P["split"][test]
    print("by the leader's cards (n, predicted, observed):")
    for lo, hi in ((1, 9), (10, 14), (15, 19), (20, 25), (26, 30), (31, 39)):
        (n, pm, ob), = calibration(p, yt, [(sp >= lo) & (sp <= hi)])
        print(f"  {lo:2}-{hi:2}: {n:8,} {pm:.3f} {ob:.3f}")
    even = (p >= 0.45) & (p <= 0.55)
    small = np.where(sp < 40 - sp, 0, 1)  # 0: the leader has the smaller hand
    for lo, hi in ((15, 19), (10, 14), (5, 9)):
        m = even & (np.minimum(sp, 40 - sp) >= lo) & (np.minimum(sp, 40 - sp) <= hi)
        print(f"  prediction 45-55%, smaller hand {lo}-{hi} cards: it wins {np.where(small[m] == 0, yt[m], 1 - yt[m]).mean():.3f}"
              f" (n = {m.sum():,})")
    out = dict(terms=list(r["T"]), names=FORMULA_NAMES, intercept=b[0], coef=dict(zip(r["T"], b[1:])),
               link=dict(c0=c[0], c1=c[1], c3=c[2]), positions=int((~test).sum()),
               note="P(leader wins) = 1/(1+exp(-(c0 + c1 z + c3 z^3))), z = intercept + sum coef * (leader - follower) "
                    "terms; see position.formula_terms")
    path = os.path.join(a.out, "formula.json")
    with open(path, "w") as f:
        json.dump(out, f, indent=1, default=float)
    print(f"-> {path}")

    # the website's density formula (the game page's eval switch): no challenge terms, fitted on all positions
    Td = res["without the challenge"]["T"]
    dfit = density_fit(Td, y, np.ones(len(y), bool))
    held = brier(res["without the challenge"]["p"][test])
    dfit.update(positions=int(len(y)), brier=float(held.mean()), brier_watcher=float(ref.mean()),
                note="P(A wins): z = (c if A leads else -c) + w . (A's 1s, 2s, 3s - B's) + cards * (A's cards - B's) "
                     "+ adjacent * (A's excess adjacent court-card pairs - B's) + close1 * (excess pairs at most 1 apart); "
                     "P(the leader wins) = 1/(1+exp(-(c0 + c1 z + c3 z^3))) with z from the leader's side; "
                     "excess = observed - close_expected(cards, court cards); brier: fitted on even games, scored on odd")
    print(f"\nThe website's density formula (fitted on all {len(y):,} positions; held-out Brier {held.mean():.4f} "
          f"against {ref.mean():.4f}):")
    print(f"  z = {dfit['c']:+.4f} (leading) " + " ".join(f"{w:+.4f} x {k}" for w, k in zip(dfit["w"], ("1s", "2s", "3s")))
          + f" {dfit['cards']:+.4f} x cards {dfit['adjacent']:+.4f} x excess adjacent {dfit['close1']:+.4f} x excess ≤1 apart")
    print("  link c0, c1, c3: " + " ".join(f"{x:+.4f}" for x in dfit["link"]))
    dfit["check"] = density_check(dfit)
    print(f"\nThe easy formula: score = 1s + {EASY_ROUNDED[1]} x 2s + {EASY_ROUNDED[2]} x 3s + {EASY_ROUNDED[3]} x adjacent "
          "court-card pairs (no chance correction, no card count); held-out Brier:")
    for name, cubic, e, b in easy_report(P):
        w = "" if name.startswith("rounded") else "  per 1: " + " ".join(f"{x / b[1]:+.3f}" for x in b[2:])
        print(f"  {name}, {'cubic' if cubic else 'plain'} link: {e:.4f}  (scale {b[1]:.3f}, leader {b[0]:+.3f}){w}")
    dpath = os.path.join(a.out, "formula_density.json")
    with open(dpath, "w") as f:
        json.dump(dfit, f, indent=1)
    print(f"-> {dpath}")
    if a.replicate is not None:
        rpath = os.path.join(a.out, f"positions_seed{a.replicate}.npz")
        if os.path.exists(rpath):
            B = dict(np.load(rpath))
        else:
            B = eval_positions(a.games, a.replicate)
            np.savez_compressed(rpath, **{k: v for k, v in B.items() if k != "loops"})
        print_replication(replicate_formula(P, B), (1, a.replicate))
        LB, FB = split_hands(B["pos"], B["split"])
        yB = (B["real"] == 0).astype(float)
        pB = density_eval(dfit, LB, FB, np.ones(len(yB), bool))  # leader's side: the leader as "A", leading
        eB = (pB - yB) ** 2
        q = np.quantile(pB, np.linspace(0, 1, 11))
        dec = np.clip(np.searchsorted(q, pB, side="right") - 1, 0, 9)
        print(f"\nThe website's density formula on seed {a.replicate}: Brier {eB.mean():.4f}±{1.96 * cluster_se(eB, B['game']):.4f}; "
              "deciles (predicted/observed): " + " ".join(f"{pm:.2f}/{ob:.2f}" for _, pm, ob in
                                                           calibration(pB, yB, [dec == i for i in range(10)])))
        print(f"The easy formula fitted on seed 1, on seed {a.replicate}: "
              + "; ".join(f"{name}, {'cubic' if cubic else 'plain'} {e:.4f}" for name, cubic, e, _ in easy_report(P, B)))
        print(f"-> {rpath}")


def load_positions(out):
    path = os.path.join(out, "positions.npz")
    if not os.path.exists(path):
        raise SystemExit(f"{path} missing: run python3 -m cavacamisa.position positions first")
    return dict(np.load(path))


def cmd_variants(a):
    import time
    t0 = time.time()
    P = load_positions(a.out)
    R = variants_experiment(P, a.seed, a.replays, a.rule)
    np.savez_compressed(os.path.join(a.out, "variants.npz"), **R)
    loops = sum(int((v == LOOP).sum()) for v in R.values())
    print(f"{len(P['real']):,} positions, {a.replays} replays per variant, seed {a.seed} ({time.time() - t0:.0f} s); "
          f"looping replays: {loops}")
    print("half of real-vs-replay disagreement ~ the best Brier score from what the replay keeps; "
          "floor = half the disagreement of two replays (± 95%, by game)")
    sp = P["split"]
    groups = [("all", None), ("leader 1-14", sp <= 14), ("leader 15-25", (sp >= 15) & (sp <= 25)),
              ("leader 26-39", sp >= 26)]
    print(f"{'':42}" + "".join(f"{g:>22}" for g, _ in groups))
    for kind, label in VARIANTS.items():
        cells = []
        for _, m in groups:
            st = variant_stats(P, R, kind, m)
            cells.append(f"{st['real_vs'][0] / 2:.4f}±{st['real_vs'][1] / 2:.4f} {st['floor'][0]:.4f}")
        print(f"{kind} {label:40}" + "".join(f"{c:>22}" for c in cells))
    print(f"-> {os.path.join(a.out, 'variants.npz')}")


def models_figure(res, var, path):
    """Held-out Brier score of each model, and about the best score possible from what each kind
    of replay keeps (half its disagreement with the real game), on one axis."""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from .viz import COLORS as C

    items = [(name, b, pm, "model") for name, b, pm, *_ in res["rows"]]
    if var:
        items += [("best possible: " + VARIANTS[k], v[0], v[1], "replay") for k, v in var.items()]
    items.sort(key=lambda r: -r[1])
    fig, ax = plt.subplots(figsize=(8.6, 0.34 * len(items) + 1.5), dpi=150)
    fig.patch.set_facecolor(C["surface"])
    for i, (name, b, pm, kind) in enumerate(items):
        ax.errorbar(b, i, xerr=pm, fmt="o" if kind == "model" else "D", ms=5, lw=1,
                    color=C["ink"] if kind == "model" else C["ink2"], mfc=C["ink"] if kind == "model" else C["surface"])
        ax.text(b + 0.0012, i, f"{b:.4f}", va="center", fontsize=7.5, color=C["ink2"])
    ax.set_yticks(range(len(items)))
    ax.set_yticklabels([n for n, *_ in items], fontsize=8, color=C["ink"])
    ax.set_xlabel("Brier score on held-out positions (lower is better)", fontsize=8.5, color=C["ink2"])
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    for s in ("left", "bottom"):
        ax.spines[s].set_color(C["axis"])
    ax.tick_params(colors=C["ink2"], labelsize=8)
    ax.grid(axis="x", color=C["hair"], lw=0.6)
    ax.set_axisbelow(True)
    lo = min(b - pm for _, b, pm, _ in items)
    hi = max(b + pm for _, b, pm, _ in items)
    ax.set_xlim(lo - 0.004, hi + 0.008)
    fig.text(0.01, 0.99, "What predicts the winner of a position", fontsize=10.5, fontweight="bold",
             color=C["ink"], va="top")
    fig.text(0.01, 0.99 - 0.3 / fig.get_figheight(), "● fitted models (even games), scored on odd games   "
             "◇ half the disagreement of the real game with a replay keeping only that information; ± 95%, by game",
             fontsize=7.5, color=C["ink2"], va="top")
    fig.subplots_adjust(left=0.42, right=0.98, top=1 - 0.75 / fig.get_figheight(), bottom=0.7 / fig.get_figheight())
    fig.savefig(path, facecolor=C["surface"])
    plt.close(fig)


def cmd_models(a):
    import time
    t0 = time.time()
    P = load_positions(a.out)
    res = models_experiment(P)
    test, y = res["test"], res["y"]
    print(f"{len(P['real']):,} positions; fitted on {int((~test).sum()):,} (even games), "
          f"scored on {int(test.sum()):,} (odd games) ({time.time() - t0:.0f} s)")
    print(f"{'model':28}{'Brier':>9}{'±':>8}   gain over{'':16}{'gain':>9}{'±':>8}")
    for name, b, pm, ref, d, dpm in res["rows"]:
        print(f"{name:28}{b:9.4f}{pm:8.4f}   " + ("" if ref is None else f"{ref:25}{d:9.4f}{dpm:8.4f}"))
    print("\neach density measure added alone to M2 (for both hands): gain in Brier")
    for dn, (d, pm) in res["single"].items():
        print(f"  {dn:8}{d:9.4f} ± {pm:.4f}")
    best = "M5 + density"
    p, yt = res["pred"][best], y[test]
    g = P["game"][test]
    print(f"\ncalibration of {best} (held-out): predicted vs observed P(leader wins)")
    edges = np.quantile(p, np.linspace(0, 1, 11))
    for lo, hi in zip(edges[:-1], edges[1:]):
        m = (p >= lo) & (p <= hi)
        print(f"  {lo:.3f}-{hi:.3f}: predicted {p[m].mean():.3f}, observed {yt[m].mean():.3f} ± {1.96 * cluster_se(yt[m], g[m]):.3f}")
    sp = P["split"][test]
    print("by the leader's hand size: predicted (M5 / watcher) vs observed")
    pw = res["pred"]["watcher's evaluation"]
    for lo, hi in ((1, 9), (10, 14), (15, 19), (20, 20), (21, 25), (26, 30), (31, 35), (36, 39)):
        m = (sp >= lo) & (sp <= hi)
        print(f"  {lo:2d}-{hi:2d}: {p[m].mean():.3f} / {pw[m].mean():.3f} vs {yt[m].mean():.3f}")
    small_leads = sp < 40 - sp
    small = np.minimum(sp, 40 - sp)
    print(f"{best} within 0.45-0.55: P(the smaller hand wins)")
    for lo, hi in ((5, 9), (10, 14), (15, 19)):
        m = (np.abs(p - 0.5) <= 0.05) & (small >= lo) & (small <= hi)
        if m.sum() >= 300:
            w = np.where(small_leads[m], yt[m] == 1, yt[m] == 0)
            print(f"  smaller {lo}-{hi}: {w.mean():.3f} ± {1.96 * cluster_se(w, g[m]):.3f} ({int(m.sum()):,} positions)")
    b = res["coef"]["M2 + density"]
    k = len(b) - 2 * len(DENSITY)
    print("M2 + density coefficients (logit per unit), leader / follower:")
    for i, dn in enumerate(DENSITY):
        print(f"  {dn:8}{b[k + i]:+.3f} / {b[k + len(DENSITY) + i]:+.3f}")
    var = None
    vpath = os.path.join(a.out, "variants.npz")
    if os.path.exists(vpath):
        R = dict(np.load(vpath))
        var = {}
        for kind in VARIANTS:
            st = variant_stats(P, R, kind, P["game"] % 2 == 1)
            var[kind] = (st["real_vs"][0] / 2, st["real_vs"][1] / 2)
    os.makedirs(a.fig, exist_ok=True)
    png = os.path.join(a.fig, "position_models.png")
    models_figure(res, var, png)
    print(f"-> {png}")


def positions_figure(P, path, min_n=1000):
    """Two panels by the leader's hand size: P(the leader wins) in the real games, in shuffled
    replays and by the watcher's evaluation; and the Brier score of the evaluation (real games)
    against the floor for shuffled replays."""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from .viz import COLORS as C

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


# --- Do dense areas last? (POSITION_RESEARCH.md §3) ---

def trace(deal, rule="empty", max_steps=20000):
    """Plays a deal like walk, following every card by its id, its place in the deal (0-19 are A's
    cards, 20-39 B's). Returns (outcome, bounds, tricks): outcome as in walk (0 = A wins, 1 = B wins,
    -1 = stopped after max_steps cards); bounds = the trick boundaries with both hands non-empty, the
    deal first, as (A's hand, B's hand, leader label, cards A has played so far, cards B has played
    so far), hands as ids, top first; tricks = the won piles in order, as (ids in the order played,
    label of the player of each, winner label). Trick k starts at boundary k; its pile lies at the
    bottom of the winner's hand at boundary k + 1, if there is one."""
    from collections import deque
    hands = [deque(range(20)), deque(range(20, 40))]
    played, pile, who = [0, 0], [], []
    cur, penalty, steps = 0, 0, 0
    bounds, tricks = [], []
    while True:
        if penalty == 0 and not pile and hands[0] and hands[1]:
            bounds.append((tuple(hands[0]), tuple(hands[1]), cur, played[0], played[1]))
        if steps >= max_steps:
            return -1, bounds, tricks
        hand = hands[cur]
        if not hand:  # only with rule 'must'
            return 1 - cur, bounds, tricks
        c = hand.popleft()
        pile.append(c)
        who.append(cur)
        played[cur] += 1
        steps += 1
        v = deal[c]
        if penalty and v == 0:
            penalty -= 1
            if penalty == 0:
                cur = 1 - cur
                hands[cur].extend(pile)
                tricks.append((tuple(pile), tuple(who), cur))
                pile, who = [], []
        else:
            penalty = v
            cur = 1 - cur
        if rule == "empty":
            if not hands[0]:
                return 1, bounds, tricks
            if not hands[1]:
                return 0, bounds, tricks


def _gap_to_previous(H):
    """For each card of hands H (padded with -1): plain cards since the previous court card of its
    hand (at least 99 if there is none), and the court-card mask."""
    M = H > 0
    j = np.arange(H.shape[1])
    last = np.maximum.accumulate(np.where(M, j, -100), axis=1)
    prev = np.c_[np.full(len(H), -100), last[:, :-1]]
    return j - prev - 1, M


def close_counts(H, gs=(0, 1, 2)):
    """close_g of hands H, as in hand_features: consecutive court cards with at most g plain cards
    between them. A dict g -> (n,) array."""
    gap, M = _gap_to_previous(H)
    return {g: (M & (gap <= g)).sum(1) for g in gs}


def cluster_sizes(H, g=1):
    """For each card of hands H: the number of court cards in its cluster, a maximal run of court
    cards with at most g plain cards between consecutive ones; 0 for plain cards and padding."""
    gap, M = _gap_to_previous(H)
    cid = np.cumsum((M & (gap > g)).ravel()).reshape(H.shape)
    size = np.bincount(cid[M], minlength=int(cid.max()) + 1)
    return np.where(M, size[cid], 0).astype(np.int8)


_CLOSE_EXPECTED = {}


def close_expected(n, c, g):
    """E[close_g] for a uniformly random order of n cards with c court cards. The c + 1 gaps are a
    uniform composition of n - c, so each of the c - 1 inner gaps is at least j with probability
    C(n - j, c) / C(n, c)."""
    from math import comb
    if g not in _CLOSE_EXPECTED:
        tab = np.zeros((41, 13))
        for nn in range(41):
            for cc in range(2, min(nn, 12) + 1):
                tab[nn, cc] = (cc - 1) * (1 - comb(max(nn - g - 1, 0), cc) / comb(nn, cc))
        _CLOSE_EXPECTED[g] = tab
    return _CLOSE_EXPECTED[g][np.asarray(n), np.asarray(c)]


CLUSTER_GAP = 1  # clusters: court cards at most 1 plain card apart
BOUND_FIELDS = ("game", "t", "nb", "lead", "winner", "nA", "pA", "pB", "c1", "c2", "c3",
                "A0", "A1", "A2", "B0", "B1", "B2")
LIFE_FIELDS = ("game", "card", "rank", "t", "owner", "deal", "s", "next", "trick", "cpile", "answered", "back")
TRICK_FIELDS = ("game", "k", "c", "len", "leader_won", "last")
PAIR_FIELDS = ("x", "y", "gap")


def _density_chunk(args):
    """One block of density_experiment: games first .. first + n - 1, the deals of sample_positions."""
    from . import reference as R
    from itertools import chain
    seed, block, first, n, rule = args
    deals = random_deals(n, np.random.default_rng([seed, block]))
    games, loops = [], 0
    for g in range(n):
        d = deals[g].tolist()
        o, b, tr = trace(d, rule)
        if o < 0:
            if R.play(d, rule)["outcome"] == "loop":
                loops += 1
                continue
            o, b, tr = trace(d, rule, max_steps=10 ** 9)
        games.append((g, d, o, b, tr))
    bl = [x for gm in games for x in gm[3]]
    N, per = len(bl), [len(gm[3]) for gm in games]
    gl = np.repeat([gm[0] for gm in games], per)

    def hands(side):
        lens = np.fromiter((len(x[side]) for x in bl), np.int64, N)
        flat = np.fromiter(chain.from_iterable(x[side] for x in bl), np.int64, int(lens.sum()))
        ids = np.full((N, 40), -1, np.int64)
        ids[np.repeat(np.arange(N), lens), np.arange(len(flat)) - np.repeat(np.cumsum(lens) - lens, lens)] = flat
        return np.where(ids >= 0, np.take_along_axis(deals[gl].astype(np.int8), np.maximum(ids, 0), 1), -1).astype(np.int8)

    HA, HB = hands(0), hands(1)
    B = dict(game=first + gl, t=np.concatenate([np.arange(k) for k in per]) if per else np.zeros(0, int),
             nb=np.repeat(per, per), winner=np.repeat([gm[2] for gm in games], per),
             nA=(HA >= 0).sum(1), **{f"c{r}": (HA == r).sum(1) for r in (1, 2, 3)})
    for i, key in ((2, "lead"), (3, "pA"), (4, "pB")):
        B[key] = np.fromiter((x[i] for x in bl), np.int64, N)
    for side, H in (("A", HA), ("B", HB)):
        for g, v in close_counts(H).items():
            B[f"{side}{g}"] = v
    S = (cluster_sizes(HA, CLUSTER_GAP), cluster_sizes(HB, CLUSTER_GAP))

    # Lives of the court cards: from entering a hand (the deal, or the bottom of the winner's hand
    # after a capture) to the next capture. Pairs: each court card and the court card before it in
    # its hand when it enters.
    L = {k: [] for k in LIFE_FIELDS}
    T = {k: [] for k in TRICK_FIELDS}
    Q = {k: [] for k in PAIR_FIELDS}

    def enter(gid, cid, v, t, owner, deal, s):
        for k, x in zip(LIFE_FIELDS, (gid, cid, v, t, owner, deal, s, -1, -1, 0, -1, -1)):
            L[k].append(x)
        return len(L["card"]) - 1

    def enter_run(gid, d, hand, lo, hi, t, owner, deal, Srow, cur, ended):
        prev = None
        for pos in range(lo - 1, -1, -1):
            if d[hand[pos]]:
                prev = (cur[hand[pos]], pos)
                break
        for pos in range(lo, hi):
            cid = hand[pos]
            if d[cid]:
                li = enter(gid, cid, d[cid], t, owner, deal, int(Srow[pos]))
                if cid in ended:
                    L["next"][ended[cid]] = li
                cur[cid] = li
                if prev is not None:
                    for k, x in zip(PAIR_FIELDS, (prev[0], li, pos - prev[1] - 1)):
                        Q[k].append(x)
                prev = (li, pos)

    row = 0
    for g, d, o, b, tr in games:
        gid, cur = first + g, {}
        for side in (0, 1):
            enter_run(gid, d, b[0][side], 0, len(b[0][side]), 0, side, 1, S[side][row], cur, {})
        for k, (pile, who, w) in enumerate(tr):
            courts = [i for i, c in enumerate(pile) if d[c]]
            ended = {}
            for i in courts:
                li = cur.pop(pile[i])
                L["trick"][li], L["cpile"][li] = gid * 100000 + k, len(courts)
                L["answered"][li], L["back"][li] = int(i != courts[-1]), int(who[i] == w)
                ended[pile[i]] = li
            for key, x in zip(TRICK_FIELDS, (gid, k, len(courts), len(pile), int(w == b[k][2]), d[pile[courts[-1]]])):
                T[key].append(x)
            if k + 1 < len(b):
                hand = b[k + 1][w]
                enter_run(gid, d, hand, len(hand) - len(pile), len(hand), k + 1, w, 0, S[w][row + k + 1], cur, ended)
        row += len(b)
    out = {"b_" + k: np.asarray(B[k], np.int32) for k in BOUND_FIELDS}
    out.update({"l_" + k: np.asarray(L[k], np.int64 if k == "trick" else np.int32) for k in LIFE_FIELDS})
    out.update({"t_" + k: np.asarray(T[k], np.int32) for k in TRICK_FIELDS})
    out.update({"q_" + k: np.asarray(Q[k], np.int32) for k in PAIR_FIELDS})
    out["loops"] = np.array([loops])
    return out


def _map_chunks(fn, tasks, jobs=None):
    """fn over tasks in a process pool, or in this process where there is none (same results)."""
    from concurrent.futures import ProcessPoolExecutor
    if (jobs or os.cpu_count()) > 1 and len(tasks) > 1:
        try:
            with ProcessPoolExecutor(jobs or os.cpu_count()) as ex:
                return list(ex.map(fn, tasks))
        except (PermissionError, OSError) as e:  # e.g. no semaphores in a sandbox
            print(f"{fn.__name__}: no process pool ({e}); one process", file=sys.stderr)
    return [fn(x) for x in tasks]


def density_experiment(n=100000, seed=1, rule="empty", block=10000, jobs=None):
    """Every trick of n uniform deals (the first n games of sample_positions with the same seed),
    following every card. Returns a dict of arrays: b_* one row per trick boundary (game, t, nb,
    lead, winner, A's size nA, cards played so far pA, pB, A's counts c1-c3, close_g of A's and B's
    hands A0-A2, B0-B2), in game order then t; l_* one row per life of a court card (from entering
    a hand to its next capture: game, card, rank, t = boundary of entry, owner, deal = entered with
    the deal, s = size of its cluster there, next = its next life, trick = id of the pile it is
    captured in next, cpile = court cards in that pile, answered = its challenge was answered,
    back = the pile went to its player; -1 if never captured again); t_* one row per won pile (game,
    k, c = court cards, len, leader_won, last = rank of the last court card); q_* pairs of lives of
    consecutive court cards of a hand (x before y, gap = plain cards between them when y entered);
    loops. Depends on seed, n and block, not on the number of processes."""
    tasks = [(seed, b, first, min(block, n - first), rule) for b, first in enumerate(range(0, n, block))]
    parts = _map_chunks(_density_chunk, tasks, jobs)
    off = 0
    for p in parts:
        p["l_next"] = np.where(p["l_next"] >= 0, p["l_next"] + off, -1)
        p["q_x"] += off
        p["q_y"] += off
        off += len(p["l_card"])
    out = {k: np.concatenate([p[k] for p in parts]) for k in parts[0] if k != "loops"}
    out["loops"] = int(sum(p["loops"][0] for p in parts))
    return out


T_BUCKETS = ((0, 0), (1, 1), (2, 2), (3, 4), (5, 8), (9, 16), (17, 32), (33, 64), (65, 10 ** 6))
DELTAS = (1, 2, 4, 8, 16, 32, 64, 128)


def hand_rows(D):
    """Both hands of every boundary as rows: size n, court cards k, close_g (dict), share of the
    hand that came from piles (not the deal), and t, game."""
    nA = D["b_nA"]
    kA = D["b_c1"] + D["b_c2"] + D["b_c3"]
    fresh = lambda p, n: np.maximum(0, 20 - p) / n  # a player's deal cards are the top of its hand until played
    return dict(n=np.r_[nA, 40 - nA], k=np.r_[kA, 12 - kA], t=np.r_[D["b_t"], D["b_t"]],
                game=np.r_[D["b_game"], D["b_game"]],
                piles=np.r_[1 - fresh(D["b_pA"], nA), 1 - fresh(D["b_pB"], 40 - nA)],
                close={g: np.r_[D[f"b_A{g}"], D[f"b_B{g}"]] for g in (0, 1, 2)})


def density_by(Hr, mask):
    """Observed / expected (random order of the same hand) close_g, pooled over the hands in mask,
    with its 95% half-width (delta method, hands clustered by game): g -> (ratio, half-width)."""
    out = {}
    for g in (0, 1, 2):
        obs, exp = Hr["close"][g][mask], close_expected(Hr["n"][mask], Hr["k"][mask], g)
        r = obs.sum() / exp.sum()
        out[g] = (r, 1.96 * cluster_se((obs - r * exp) / exp.mean(), Hr["game"][mask]))
    return out


def persistence(D, deltas=DELTAS, g=1):
    """For A's hand at boundaries t and t + d of the same game: correlation of its excess close_g
    (observed - expected for its size and court cards), of its size, and the mean share of its
    cards at t not yet played at t + d."""
    t, nb, nA, pA = D["b_t"], D["b_nb"], D["b_nA"], D["b_pA"]
    k = D["b_c1"] + D["b_c2"] + D["b_c3"]
    ex = D[f"b_A{g}"] - close_expected(nA, k, g)
    rows = []
    for d in deltas:
        i = np.flatnonzero(t + d < nb)
        j = i + d
        rows.append(dict(d=d, n=len(i), corr=np.corrcoef(ex[i], ex[j])[0, 1],
                         corr_n=np.corrcoef(nA[i], nA[j])[0, 1],
                         unplayed=float(np.mean(np.maximum(0, nA[i] - (pA[j] - pA[i])) / nA[i]))))
    return rows


def ols_cluster(X, y, game):
    """Least squares with standard errors clustered by game."""
    XtX = X.T @ X
    beta = np.linalg.solve(XtX, X.T @ y)
    e = y - X @ beta
    _, gi = np.unique(game, return_inverse=True)
    Sg = np.stack([np.bincount(gi, weights=X[:, c] * e) for c in range(X.shape[1])], 1)
    inv = np.linalg.inv(XtX)
    return beta, np.sqrt(np.diag(inv @ (Sg.T @ Sg) @ inv))


def density_effect(D, deltas=DELTAS, g=1, thin=4, seed=1):
    """Effect of one more close_g pair in A's hand (and in B's) on A's cards d tricks later, at
    equal counts, size and lead (least squares; a finished game counts as 40 or 0 cards); d = None
    is the end of the game. A random 1/thin of the boundaries are used as starting points."""
    rng = np.random.default_rng([seed, 3 << 30])
    i = np.flatnonzero(rng.random(len(D["b_t"])) < 1 / thin)
    nA = D["b_nA"][i].astype(float)
    X = np.column_stack([np.ones(len(i)), D["b_c1"][i], D["b_c2"][i], D["b_c3"][i], D["b_lead"][i] == 0, nA]
                        + [np.maximum(nA - kn, 0) for kn in range(5, 40, 5)]
                        + [D[f"b_A{g}"][i], D[f"b_B{g}"][i]]).astype(float)
    final = 40.0 * (D["b_winner"][i] == 0)
    rows = []
    for d in list(deltas) + [None]:
        if d is None:
            end = final
        else:
            alive = D["b_t"][i] + d < D["b_nb"][i]
            end = np.where(alive, D["b_nA"][np.where(alive, i + d, i)], final)
        beta, se = ols_cluster(X, end - nA, D["b_game"][i])
        rows.append(dict(d=d, a=beta[-2], a_se=se[-2], b=beta[-1], b_se=se[-1]))
    return rows, len(i)


S_BUCKETS = ((1, 1), (2, 2), (3, 3), (4, 12))
GAP_PAIR_BUCKETS = ((0, 0), (1, 1), (2, 2), (3, 4), (5, 39))


def card_fate(D, mask=None):
    """Lives of court cards captured again, by the size s of their cluster on entering: how many,
    the share that entered with the deal, P(its challenge was answered), P(it came back to its
    player), the court cards of the pile it was captured in, and its next cluster."""
    done = D["l_trick"] >= 0
    if mask is not None:
        done &= mask
    rows = []
    for lo, hi in S_BUCKETS + ((1, 12),):
        m = done & (D["l_s"] >= lo) & (D["l_s"] <= hi)
        nx = D["l_next"][m]
        sn = D["l_s"][nx[nx >= 0]]
        rows.append(dict(lo=lo, hi=hi, n=int(m.sum()), deal=D["l_deal"][m].mean(),
                         answered=(D["l_answered"][m] == 1).mean(), back=(D["l_back"][m] == 1).mean(),
                         cpile=D["l_cpile"][m].mean(), s_next=sn.mean(), s_next2=(sn >= 2).mean()))
    return rows


def pair_fate(D):
    """Consecutive court cards of a hand, both captured again, by the plain cards between them:
    P(captured in the same pile), P(both go to the same player), for all pairs and for pairs that
    entered after the deal."""
    x, y, gap = D["q_x"], D["q_y"], D["q_gap"]
    ok = (D["l_trick"][x] >= 0) & (D["l_trick"][y] >= 0)
    same = D["l_trick"][x] == D["l_trick"][y]
    owner = D["l_back"][x] == D["l_back"][y]
    later = D["l_deal"][y] == 0
    rows = []
    for lo, hi in GAP_PAIR_BUCKETS:
        m = ok & (gap >= lo) & (gap <= hi)
        rows.append(dict(lo=lo, hi=hi, n=int(m.sum()), same=same[m].mean(), owner=owner[m].mean(),
                         same_later=same[m & later].mean(), n_later=int((m & later).sum())))
    return rows


def density_figure(D, by_t, pers, eff, path):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from .viz import COLORS as C

    fig, axes = plt.subplots(1, 3, figsize=(13, 4.3), dpi=150)
    fig.patch.set_facecolor(C["surface"])
    shades = {0: C["ink"], 1: C["ink2"], 2: C["axis"]}
    names = {0: "adjacent", 1: "at most 1 plain card apart", 2: "at most 2 plain cards apart"}
    ax = axes[0]
    x = np.arange(len(by_t))
    for g in (0, 1, 2):
        y, hw = np.array([r[g][0] for r in by_t]), np.array([r[g][1] for r in by_t])
        ax.fill_between(x, y - hw, y + hw, color=shades[g], alpha=0.15, lw=0)
        ax.plot(x, y, "o-", ms=3.5, lw=2, color=shades[g], label=names[g])
    ax.axhline(1, color=C["axis"], lw=0.8, ls=":")
    ax.set_ylim(0.85, 1.15)
    ax.text(0, 0.975, "1 = random order of each hand", fontsize=7.5, color=C["ink2"], ha="left", va="top")
    ax.set_xticks(x)
    ax.set_xticklabels([str(lo) if lo == hi else (f"{lo}+" if hi > 1000 else f"{lo}–{hi}") for lo, hi in T_BUCKETS],
                       fontsize=7.5)
    ax.set_xlabel("trick number", fontsize=8.5, color=C["ink2"])
    ax.set_ylabel("close pairs of court cards, observed / random", fontsize=8.5, color=C["ink2"])
    ax.set_title("Density of the hands through the game", fontsize=9.5, color=C["ink"], loc="left")
    ax.legend(frameon=False, fontsize=7.5, labelcolor=C["ink"], loc="upper right")

    ax = axes[1]
    d = np.array([r["d"] for r in pers])
    ax.plot(d, [r["corr"] for r in pers], "o-", ms=3.5, lw=2, color=C["ink"], label="excess density (corr.)")
    ax.plot(d, [r["unplayed"] for r in pers], "o-", ms=3.5, lw=2, color=C["axis"],
            label="share of the hand not yet played")
    ax.plot(d, [r["corr_n"] for r in pers], "o--", ms=3.5, lw=1.5, color=C["ink2"], label="hand size (corr.)")
    ax.set_xscale("log", base=2)
    ax.set_xticks(d)
    ax.set_xticklabels([str(v) for v in d], fontsize=7.5)
    ax.set_ylim(-0.1, 1.02)
    ax.axhline(0, color=C["axis"], lw=0.8)
    ax.set_xlabel("tricks later", fontsize=8.5, color=C["ink2"])
    ax.set_title("How long a hand's density lasts", fontsize=9.5, color=C["ink"], loc="left")
    ax.legend(frameon=False, fontsize=7.5, labelcolor=C["ink"])

    ax = axes[2]
    fin = [r for r in eff if r["d"] is None][0]
    rs = [r for r in eff if r["d"] is not None]
    d = np.array([r["d"] for r in rs])
    ax.errorbar(d, [r["a"] for r in rs], yerr=[1.96 * r["a_se"] for r in rs], fmt="o-", ms=3.5, lw=2,
                color=C["ink"], capsize=0, label="its own hand")
    ax.errorbar(d, [-r["b"] for r in rs], yerr=[1.96 * r["b_se"] for r in rs], fmt="o--", ms=3.5, lw=1.5,
                color=C["ink2"], capsize=0, label="the opponent's hand (sign flipped)")
    ax.axhline(fin["a"], color=C["ink"], lw=0.8, ls=":")
    ax.text(d[0], fin["a"], " end of the game", fontsize=7.5, color=C["ink2"], va="bottom")
    ax.axhline(0, color=C["axis"], lw=0.8)
    ax.set_xscale("log", base=2)
    ax.set_xticks(d)
    ax.set_xticklabels([str(v) for v in d], fontsize=7.5)
    ax.set_xlabel("tricks later", fontsize=8.5, color=C["ink2"])
    ax.set_ylabel("cards gained per close pair (≤ 1 apart)", fontsize=8.5, color=C["ink2"])
    ax.set_title("Is a density advantage spent or kept?", fontsize=9.5, color=C["ink"], loc="left")
    ax.legend(frameon=False, fontsize=7.5, labelcolor=C["ink"], loc="lower right")
    for ax in axes:
        for s in ("top", "right"):
            ax.spines[s].set_visible(False)
        for s in ("left", "bottom"):
            ax.spines[s].set_color(C["axis"])
        ax.tick_params(colors=C["ink2"], labelsize=7.5)
        ax.grid(axis="y", color=C["hair"], lw=0.6)
        ax.set_axisbelow(True)
    fig.text(0.01, 0.98, "Do dense areas last?", fontsize=10.5, fontweight="bold", color=C["ink"], va="top")
    fig.text(0.01, 0.925, f"every trick of {len(np.unique(D['b_game'])):,} uniform games; ± 95%, by game",
             fontsize=7.5, color=C["ink2"], va="top")
    fig.subplots_adjust(left=0.05, right=0.99, top=0.8, bottom=0.12, wspace=0.22)
    fig.savefig(path, facecolor=C["surface"])
    plt.close(fig)


def cmd_density(a):
    import time
    t0 = time.time()
    D = density_experiment(a.games, a.seed, a.rule)
    os.makedirs(a.out, exist_ok=True)
    np.savez_compressed(os.path.join(a.out, "density.npz"), **{k: v for k, v in D.items() if k != "loops"})
    ng = len(np.unique(D["b_game"]))
    print(f"{a.games:,} games ({ng:,} finished, {D['loops']} loops), {len(D['b_t']):,} boundaries, "
          f"{len(D['t_c']):,} won piles, seed {a.seed} ({time.time() - t0:.0f} s)")

    c = D["t_c"]
    print("\nWon piles by court cards in them (a battle: 2 or more)")
    print(f"{'court cards':>12}{'share':>8}{'mean length':>13}{'leader wins':>13}")
    for lo, hi in ((1, 1), (2, 2), (3, 3), (4, 4), (5, 12)):
        m = (c >= lo) & (c <= hi)
        print(f"{str(lo) if lo == hi else f'{lo}+':>12}{m.mean():8.3f}{D['t_len'][m].mean():13.1f}"
              f"{D['t_leader_won'][m].mean():13.3f}")
    print(f"{'all':>12}{1:8.3f}{D['t_len'].mean():13.1f}{D['t_leader_won'].mean():13.3f}   mean court cards {c.mean():.3f}")
    done = D["l_trick"] >= 0
    print("P(a challenge is answered) by rank, first plays (from the deal) and later "
          "(random order: 1 - 0.7^r ~ 0.30, 0.51, 0.66):")
    for r in (1, 2, 3):
        m = done & (D["l_rank"] == r)
        print(f"  rank {r}: deal {(D['l_answered'][m & (D['l_deal'] == 1)] == 1).mean():.3f}"
              f"  later {(D['l_answered'][m & (D['l_deal'] == 0)] == 1).mean():.3f}")

    Hr = hand_rows(D)
    print("\nClose pairs of court cards in the hands, observed / expected for a random order of each hand")
    print(f"{'trick':>10}{'hands':>11}{'adjacent':>16}{'≤1 apart':>16}{'≤2 apart':>16}{'from piles':>12}")
    by_t = []
    for lo, hi in T_BUCKETS:
        m = (Hr["t"] >= lo) & (Hr["t"] <= hi)
        r = density_by(Hr, m)
        by_t.append(r)
        lab = str(lo) if lo == hi else (f"{lo}+" if hi > 1000 else f"{lo}-{hi}")
        print(f"{lab:>10}{m.sum():11,}" + "".join(f"{r[g][0]:10.3f}±{r[g][1]:.3f}" for g in (0, 1, 2))
              + f"{Hr['piles'][m].mean():12.2f}")
    print("by the share of the hand that came from piles:")
    pl = Hr["piles"]
    for lab, m in (("none", pl == 0), ("1-50%", (pl > 0) & (pl <= 0.5)), ("50-99%", (pl > 0.5) & (pl < 1)),
                   ("all", pl == 1)):
        r = density_by(Hr, m)
        print(f"{lab:>10}{m.sum():11,}" + "".join(f"{r[g][0]:10.3f}±{r[g][1]:.3f}" for g in (0, 1, 2)))

    print(f"\nFate of a court card, by the size s of its cluster (≤ {CLUSTER_GAP} apart) when it entered the hand;"
          " cards captured again")
    print(f"{'s':>6}{'lives':>11}{'deal':>7}{'answered':>10}{'came back':>11}{'pile courts':>13}{'next s':>8}{'next s≥2':>10}")
    for r in card_fate(D):
        lab = str(r["lo"]) if r["lo"] == r["hi"] else ("all" if r["lo"] == 1 else f"{r['lo']}+")
        print(f"{lab:>6}{r['n']:11,}{r['deal']:7.2f}{r['answered']:10.3f}{r['back']:11.3f}{r['cpile']:13.2f}"
              f"{r['s_next']:8.2f}{r['s_next2']:10.3f}")
    print("Consecutive court cards of a hand, both captured again, by the plain cards between them")
    print(f"{'gap':>6}{'pairs':>11}{'same pile':>11}{'same owner':>12}{'same pile, after the deal':>27}")
    for r in pair_fate(D):
        lab = str(r["lo"]) if r["lo"] == r["hi"] else f"{r['lo']}-{r['hi']}" if r["hi"] < 39 else f"{r['lo']}+"
        print(f"{lab:>6}{r['n']:11,}{r['same']:11.3f}{r['owner']:12.3f}{r['same_later']:15.3f} ({r['n_later']:,})")

    pers = persistence(D)
    print(f"\nPersistence of A's hand (excess close{1}: observed - random expectation)")
    print(f"{'tricks':>7}{'pairs':>11}{'corr density':>14}{'corr size':>11}{'not yet played':>16}")
    for r in pers:
        print(f"{r['d']:7}{r['n']:11,}{r['corr']:14.3f}{r['corr_n']:11.3f}{r['unplayed']:16.3f}")
    eff, ne = density_effect(D)
    print(f"\nCards of A d tricks later, per close pair (≤ 1 apart), at equal counts, size and lead "
          f"({ne:,} starting boundaries; ± 95% by game)")
    print(f"{'tricks':>7}{'in A':>18}{'in B':>18}")
    for r in eff:
        print(f"{'end' if r['d'] is None else r['d']:>7}{r['a']:11.3f} ± {1.96 * r['a_se']:.3f}"
              f"{r['b']:11.3f} ± {1.96 * r['b_se']:.3f}")
    os.makedirs(a.fig, exist_ok=True)
    path = os.path.join(a.fig, "position_density.png")
    density_figure(D, by_t, pers, eff, path)
    print(f"-> {os.path.join(a.out, 'density.npz')}, {path} ({time.time() - t0:.0f} s)")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("depth", help="experiment 1: winner disagreement vs cards kept at the top/bottom")
    s.add_argument("--deals", type=int, default=200000)
    s.add_argument("--replays", type=int, default=4)
    s.add_argument("--seed", type=int, default=1)
    s.add_argument("--rule", default="empty", choices=["empty", "must"])
    s.add_argument("--out", default=os.path.join(ROOT, "runs", "position"))
    s.add_argument("--fig", default=os.path.join(ROOT, "figures"))
    s.set_defaults(func=cmd_depth)
    s = sub.add_parser("positions", help="A1: positions at trick boundaries, replayed reshuffled")
    s.add_argument("--games", type=int, default=1000000)
    s.add_argument("--rate", type=float, default=1 / 30, help="probability of keeping each trick boundary")
    s.add_argument("--replays", type=int, default=2)
    s.add_argument("--seed", type=int, default=1)
    s.add_argument("--rule", default="empty", choices=["empty", "must"])
    s.add_argument("--sample", default=os.path.join(ROOT, "runs", "random"), help="cvc_sample output (eval fit)")
    s.add_argument("--out", default=os.path.join(ROOT, "runs", "position"))
    s.add_argument("--fig", default=os.path.join(ROOT, "figures"))
    s.set_defaults(func=cmd_positions)
    s = sub.add_parser("variants", help="A2: replays keeping only gaps, court positions, rank sequence or top cards")
    s.add_argument("--replays", type=int, default=2)
    s.add_argument("--seed", type=int, default=1)
    s.add_argument("--rule", default="empty", choices=["empty", "must"])
    s.add_argument("--out", default=os.path.join(ROOT, "runs", "position"))
    s.set_defaults(func=cmd_variants)
    s = sub.add_parser("models", help="A2: nested evaluation models, fitted on even games, scored on odd games")
    s.add_argument("--out", default=os.path.join(ROOT, "runs", "position"))
    s.add_argument("--fig", default=os.path.join(ROOT, "figures"))
    s.set_defaults(func=cmd_models)
    s = sub.add_parser("pairs", help="features of both hands together: the first challenge, its answer")
    s.add_argument("--rule", default="empty", choices=["empty", "must"])
    s.add_argument("--out", default=os.path.join(ROOT, "runs", "position"))
    s.set_defaults(func=cmd_pairs)
    s = sub.add_parser("formula", help="the compact evaluation formula: fit, score, calibration")
    s.add_argument("--out", default=os.path.join(ROOT, "runs", "position"))
    s.add_argument("--replicate", type=int, default=None, metavar="SEED",
                   help="also fit on all of OUT/positions.npz and score on the positions of GAMES new games of SEED")
    s.add_argument("--games", type=int, default=1000000)
    s.set_defaults(func=cmd_formula)
    s = sub.add_parser("density", help="do dense areas last? every trick of uniform games, every card followed")
    s.add_argument("--games", type=int, default=100000)
    s.add_argument("--seed", type=int, default=1)
    s.add_argument("--rule", default="empty", choices=["empty", "must"])
    s.add_argument("--out", default=os.path.join(ROOT, "runs", "position"))
    s.add_argument("--fig", default=os.path.join(ROOT, "figures"))
    s.set_defaults(func=cmd_density)
    a = p.parse_args()
    a.func(a)


if __name__ == "__main__":
    main()
