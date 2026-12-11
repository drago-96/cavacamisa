"""Shared analysis code for viz.py, the notebooks and the data of the web pages.

  import analysis as A
  run = A.load_run("runs/full")     # totals, histograms, records of a (partial) run
  A.length_summary(run["steps"]), A.tail_fit(run["steps"])   # game lengths
  g = A.game("0030202030310000031000100200002000000010")
  cyc = A.known_cycles()            # infinite/known_cycles.txt

Game logic lives in reference.py and cycles.py, run files in orchestrate.py;
this module only reads and reshapes their results.
"""
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import cycles  # noqa: E402,F401  (re-exported for notebooks)
import orchestrate as O  # noqa: E402
import reference as R  # noqa: E402


def _read_hist(path, into):
    for line in open(path).read().split()[1:]:
        x, c = line.split(",")
        into[int(x)] = into.get(int(x), 0) + int(c)


def _to_array(hist):
    a = np.zeros(max(hist) + 1 if hist else 0, dtype=np.int64)
    for x, c in hist.items():
        a[x] = c
    return a


def is_merged(run_dir):
    """True for the output of orchestrate.py merge (e.g. results/full): no plan.json, one
    summary.txt, records.txt and two histograms for the whole run."""
    return not os.path.exists(os.path.join(run_dir, "plan.json")) and os.path.exists(os.path.join(run_dir, "summary.txt"))


def run_records(run_dir, shards=None):
    """Every line of records.txt in the checkpointed shards of a run (or only in the
    shard indices `shards`), as (deal number, deal, outcome, steps, captures): all
    infinite deals and the finite games with at least 4096 steps or 1024 captures.
    run_dir can also be a merged folder (is_merged), without `shards`."""
    if is_merged(run_dir):
        assert shards is None, "a merged run has no shards"
        return [(int(i), d, o, int(s), int(c)) for i, d, o, s, c in
                (line.split() for line in open(os.path.join(run_dir, "records.txt")))]
    plan = O.load_plan(run_dir)
    want = None if shards is None else set(shards)
    out = []
    for i, sh in enumerate(plan["shards"]):
        if want is not None and i not in want:
            continue
        s = O.read_summary(os.path.join(O.shard_dir(run_dir, i), "summary.txt"))
        if s is None:
            continue
        for line in open(os.path.join(O.shard_dir(run_dir, i), "records.txt")):
            idx, deal, outcome, st, cp = line.split()
            if int(idx) < s["next_rank"] * O.NPAT:  # skip records past the checkpoint
                out.append((int(idx), deal, outcome, int(st), int(cp)))
    return out


def all_cycles(run_dir=None, rule="empty"):
    """Every cycle in infinite/known_cycles.txt or reached by an infinite deal of the
    run, with its whole basin (cycles.basin). Returns a list of dicts: n, id, known,
    period_steps, period_tricks, swapped, states (number of boundary states in the
    basin), deals (the infinite deals, lowest first in the --stop-lower order), cycle
    (its boundary states in playing order, starting from the one that names it), basin
    (the set of boundary states) and rule. Known cycles keep their number; new ones
    follow, ordered by period then id."""
    known = known_cycles()
    seeds = [c["deals"][0] for c in known.values()]
    if run_dir and os.path.isdir(run_dir):
        seeds += [d for _, d, outcome, _, _ in run_records(run_dir) if outcome == "loop"]
    found, member = {}, set()
    for deal in seeds:
        if deal in member:
            continue
        states, r = cycles.cycle_states(R.parse_deal(deal), rule)
        if states is None:
            continue
        cid = cycles.cycle_id(states)
        if cid in found:
            continue
        b = cycles.basin(states, rule)
        deals = sorted((R.deal_str(L + F) for L, F in b if len(L) == 20), key=O.deal_key)
        k = states.index(min(states))  # start the cycle at the state that names it
        found[cid] = dict(id=cid, period_steps=r["period_steps"], period_tricks=r["period_tricks"],
                          swapped=r["swapped"], states=len(b), deals=deals,
                          cycle=states[k:] + states[:k], basin=b, rule=rule)
        member.update(deals)
    numbers = {c["id"]: n for n, c in known.items()}
    new = sorted((c for c in found.values() if c["id"] not in numbers), key=lambda c: (c["period_steps"], c["id"]))
    for k, c in enumerate(new, max(numbers.values(), default=0) + 1):
        numbers[c["id"]] = k
    for c in found.values():
        c["n"], c["known"] = numbers[c["id"]], c["id"] in {k["id"] for k in known.values()}
    return sorted(found.values(), key=lambda c: c["n"])


def basin_graph(c):
    """The basin of a cycle from all_cycles(), for drawing: a list of states
    (leader's hand, follower's hand, next, dist). The cycle's states come first, in
    playing order (state i leads to i + 1, the last one to 0), then the others by
    distance. next = index of the state one trick later; dist = tricks until the game
    reaches the cycle (0 on it). A state where the leader holds 20 cards is a deal."""
    cyc = list(c["cycle"])
    on = set(cyc)
    rest = sorted((s for s in c["basin"] if s not in on), key=lambda s: (len(s[0]) + len(s[1]), s))
    nxt = {}
    for L, F in rest:
        t = R.play_trick(L, F, c["rule"])
        nxt[(L, F)] = (t[1], t[2])
    dist = {s: 0 for s in cyc}

    def d(s):
        path = []
        while s not in dist:
            path.append(s)
            s = nxt[s]
        for k, p in enumerate(reversed(path), 1):
            dist[p] = dist[s] + k
        return dist[path[0]] if path else dist[s]

    for s in rest:
        d(s)
    rest.sort(key=lambda s: (dist[s], s))
    order = cyc + rest
    index = {s: i for i, s in enumerate(order)}
    out = []
    for i, (L, F) in enumerate(order):
        n = (i + 1) % len(cyc) if i < len(cyc) else index[nxt[(L, F)]]
        out.append((R.deal_str(L), R.deal_str(F), n, dist[(L, F)]))
    return out


def load_run(run_dir, shards=None):
    """Sums every checkpointed shard of an orchestrate.py run (or only the shard
    indices in `shards`).

    Returns a dict with: plan, shards (checkpointed shards summed), masks, fraction
    (of the plan's masks), space (deals in the plan's whole range), counts {A, B, loop,
    limit, stopped, games}, steps and captures (numpy arrays: index = steps or
    captures, value = number of finished games) and records (every line of
    records.txt as (deal number, deal, outcome, steps, captures)). The masks are in
    colex order, so a partial run is a biased sample. run_dir can also be a merged
    folder (is_merged, e.g. results/full): then plan is None and `shards` must be None.
    """
    if is_merged(run_dir):
        assert shards is None, "a merged run has no shards"
        s = O.read_summary(os.path.join(run_dir, "summary.txt"))
        steps, caps = {}, {}
        _read_hist(os.path.join(run_dir, "steps_hist.csv"), steps)
        _read_hist(os.path.join(run_dir, "captures_hist.csv"), caps)
        return dict(plan=None, shards=s["shards"], of=s["of_shards"], masks=s["masks"], fraction=s["masks"] / s["all_masks"],
                    space=s["all_masks"] * O.NPAT,
                    counts={k: s[k] for k in ("A", "B", "loop", "limit", "stopped", "games")},
                    steps=_to_array(steps), captures=_to_array(caps), records=run_records(run_dir))
    plan = O.load_plan(run_dir)
    want = None if shards is None else set(shards)
    counts = dict.fromkeys(("A", "B", "loop", "limit", "stopped", "games"), 0)
    steps, caps = {}, {}
    nshards = masks = 0
    for i, sh in enumerate(plan["shards"]):
        if want is not None and i not in want:
            continue
        s, done, _ = O.shard_state(run_dir, i, sh)
        if s is None:
            continue
        nshards += 1
        masks += done
        for k in counts:
            counts[k] += s[k]
        d = O.shard_dir(run_dir, i)
        _read_hist(os.path.join(d, "steps_hist.csv"), steps)
        _read_hist(os.path.join(d, "captures_hist.csv"), caps)
    all_masks = sum(sh["count"] for sh in plan["shards"])
    return dict(plan=plan, shards=nshards, of=len(plan["shards"]), masks=masks, fraction=masks / all_masks,
                space=all_masks * O.NPAT, counts=counts, steps=_to_array(steps), captures=_to_array(caps),
                records=run_records(run_dir, shards))


def run_totals(run_dir):
    """The totals of a run (or merged folder) without its histograms: shards, of, masks,
    fraction, space and counts {A, B, loop, limit, stopped, games}, as in load_run."""
    if is_merged(run_dir):
        r = load_run(run_dir)
        return {k: r[k] for k in ("shards", "of", "masks", "fraction", "space", "counts")}
    plan = O.load_plan(run_dir)
    counts = dict.fromkeys(("A", "B", "loop", "limit", "stopped", "games"), 0)
    nshards = masks = 0
    for i, sh in enumerate(plan["shards"]):
        s, done, _ = O.shard_state(run_dir, i, sh)
        if s is None:
            continue
        nshards += 1
        masks += done
        for k in counts:
            counts[k] += s[k]
    all_masks = sum(sh["count"] for sh in plan["shards"])
    return dict(shards=nshards, of=len(plan["shards"]), masks=masks, fraction=masks / all_masks,
                space=all_masks * O.NPAT, counts=counts)


# ---------------------------------------------------------------- game lengths
# A histogram here is a numpy array: index = steps (or captures), value = number of games.

def survival(hist):
    """S[n] = number of games lasting at least n (n = 0 .. len(hist) - 1)."""
    return np.cumsum(np.asarray(hist)[::-1])[::-1]


def length_summary(hist):
    """games, mean, median, 99th and 99.9th percentiles (smallest n with at least that
    share of games <= n) and max of a histogram."""
    h = np.asarray(hist, dtype=np.int64)
    N = int(h.sum())
    n = np.arange(len(h))
    cum = np.cumsum(h)
    pct = lambda q: int(np.searchsorted(cum, q * N))  # noqa: E731
    return dict(games=N, mean=float((n * h).sum() / N), median=pct(0.5), p99=pct(0.99),
                p999=pct(0.999), max=int(n[h > 0][-1]))


def tail_fit(hist, lo=None, hi=None, min_games=10**6):
    """Exponential fit to the tail: least squares of ln P(length >= n) = a - decay * n
    over lo <= n <= hi. Defaults: lo = the 90th percentile, hi = the last n with at
    least `min_games` games lasting n or more (further out the observed tail bends
    below the exponential, see notebooks/lengths.ipynb).

    Returns dict(lo, hi, a, decay, halving = ln 2 / decay): P(length >= n) ~ exp(a - decay * n)."""
    h = np.asarray(hist, dtype=np.float64)
    S = survival(h)
    N = S[0]
    if lo is None:
        lo = int(np.searchsorted(-S, -0.1 * N))  # first n with P(length >= n) < 10%
    if hi is None:
        hi = int(np.nonzero(S >= min_games)[0][-1])
    n = np.arange(lo, hi + 1)
    decay, a = np.polyfit(n, np.log(S[lo:hi + 1] / N), 1)
    return dict(lo=lo, hi=hi, a=float(a), decay=float(-decay), halving=float(np.log(2) / -decay))


def fit_longest(fit, games):
    """The n at which the fit expects one game lasting n or more among `games` games."""
    return (fit["a"] + np.log(games)) / fit["decay"]


def replay(deal, rule="empty"):
    """Card by card replay of a game with reference.py's rules, for drawing it.

    Returns dict(starts, end): starts = every trick start as (A's hand, B's hand,
    leader 0/1, cards played so far), up to the loop closing for infinite games;
    end = (A's hand, B's hand) when a finite game ends (the pile may still hold
    cards), None for infinite ones. Checked against reference.play (outcome,
    steps, captures, and for loops the cycle start and period)."""
    d = R.parse_deal(deal)
    g = R.play(d, rule)
    hands, pile = [list(d[:20]), list(d[20:])], []
    cur = penalty = steps = captures = 0
    starts, seen = [], {}
    while True:
        if penalty == 0 and not pile:
            key = (tuple(hands[cur]), tuple(hands[1 - cur]))
            if key in seen:
                s0, c0 = seen[key]
                assert ("loop", steps, captures, s0, c0) == (g["outcome"], g["steps"], g["captures"],
                                                            g["mu_steps"], g["mu_tricks"])
                return dict(starts=starts, end=None)
            seen[key] = (steps, captures)
            starts.append((tuple(hands[0]), tuple(hands[1]), cur, steps))
        if not hands[cur]:  # only reachable with rule 'must'
            winner = "AB"[1 - cur]
            break
        card = hands[cur].pop(0)
        pile.append(card)
        steps += 1
        if penalty and card == 0:
            penalty -= 1
            if penalty == 0:
                cur = 1 - cur
                hands[cur].extend(pile)
                pile = []
                captures += 1
        else:
            penalty = card
            cur = 1 - cur
        if rule == "empty" and (not hands[0] or not hands[1]):
            winner = "B" if not hands[0] else "A"
            break
    assert (winner, steps, captures) == (g["outcome"], g["steps"], g["captures"])
    return dict(starts=starts, end=(tuple(hands[0]), tuple(hands[1])))


def endings(games, rule="empty"):
    """Long games as trees. Two games that reach the same trick start (the leader's hand and the
    follower's, whoever of A and B leads) play the same cards from there to the end. games =
    [(deal, outcome, cards)] of finite games; returns their families (games linked by shared trick
    starts), the family of the longest game first, each a tree: [[deal, outcome, cards, meet, into]],
    longest first, where game `into` (an index into the family, earlier in it) is the first one the
    game meets on the way, and meet = cards still to play there. Each trick start belongs to the
    first game in this order that reaches it, so the games before a game's meeting point are its
    branch; the longest game (meet 0, into None) is the trunk."""
    path, par = {}, {}

    def find(x):
        while par.setdefault(x, x) != x:
            par[x] = par[par[x]]
            x = par[x]
        return x
    for d, o, cards in games:
        p = []
        for a, b, lead, steps in replay(d, rule)["starts"]:
            L, F = (a, b) if lead == 0 else (b, a)
            p.append((R.deal_str(L) + "|" + R.deal_str(F), cards - steps))
        path[d] = p
        for k, _ in p:
            par[find(k)] = find(p[0][0])
    fam = {}
    for g in sorted(games, key=lambda g: (-g[2], g[0])):
        fam.setdefault(find(path[g[0]][0][0]), []).append(list(g))
    out = []
    for f in fam.values():
        owner, tree = {}, []
        for i, g in enumerate(f):
            meet, into = 0, None
            for k, left in path[g[0]]:
                if k in owner:
                    meet, into = left, owner[k]
                    break
                owner[k] = i
            tree.append(g + [meet, into])
        out.append(tree)
    return out


def joins(deals, others, rule="empty"):
    """Where games run into other deals: for each deal, every deal of `others` whose starting
    position its game reaches later (a trick start with 20 cards each, the leader's hand first:
    from there it plays that deal's game card for card), as [(other deal, cards played before)]."""
    others = set(others)
    out = {}
    for d in deals:
        hits = []
        for a, b, lead, steps in replay(d, rule)["starts"][1:]:
            L, F = (a, b) if lead == 0 else (b, a)
            if len(L) == 20 and R.deal_str(L + F) in others:
                hits.append((R.deal_str(L + F), steps))
        out[d] = hits
    return out


def game(deal, rule="empty"):
    """reference.play on a deal string, plus the deal, the rule and, for loops, the cycle id."""
    d = R.parse_deal(deal)
    r = R.play(d, rule)
    r["deal"] = R.deal_str(d)
    r["rule"] = rule
    if r["outcome"] == "loop":
        states, _ = cycles.cycle_states(d, rule)
        r["cycle_id"] = cycles.cycle_id(states)
    return r


def known_cycles(path=os.path.join(HERE, "infinite", "known_cycles.txt")):
    """The known cycles: {number: {id, period_steps, period_tricks, deals}}."""
    out = {}
    for line in open(path):
        p = line.split()
        if line.startswith("# cycle"):
            n = int(p[2].rstrip(":"))
            kv = dict(x.split("=") for x in p[4:])
            out[n] = dict(id=p[3], period_steps=int(kv["period_steps"]),
                          period_tricks=int(kv["period_tricks"]), deals=[])
        elif p:
            out[int(p[1])]["deals"].append(p[0])
    return out


# ---------------------------------------------------------------- who wins (cvc_sample)
# A hand is (n1, n2, n3): how many 1s, 2s and 3s A starts with (0-4 each). B holds the rest.

def load_sample(sample_dir):
    """Reads the output of cvc_sample (uniformly random deals).

    Returns a dict with: summary (rule, seed, games, A, B, loop, ... and loop_deals),
    hands (dict of 5x5x5 numpy arrays indexed [n1, n2, n3]: games, A, B, loop, and steps,
    captures = sums over the finished games), steps and captures (histograms, as in
    load_run: index = length, value = number of finished games). Unlike a partial run,
    this is an unbiased sample of all deals."""
    summary = dict(loop_deals=[])
    for line in open(os.path.join(sample_dir, "summary.txt")):
        k, v = line.split()
        if k == "loop_deal":
            summary["loop_deals"].append(v)
        else:
            summary[k] = v if k == "rule" else float(v) if k == "seconds" else int(v)
    t = np.loadtxt(os.path.join(sample_dir, "wins.csv"), delimiter=",", skiprows=1, dtype=np.int64)
    hands = {}
    for j, name in enumerate(("games", "A", "B", "loop", "steps", "captures")):
        a = np.zeros((5, 5, 5), dtype=np.int64)
        a[t[:, 0], t[:, 1], t[:, 2]] = t[:, 3 + j]
        hands[name] = a
    steps, caps = {}, {}
    _read_hist(os.path.join(sample_dir, "steps_hist.csv"), steps)
    _read_hist(os.path.join(sample_dir, "captures_hist.csv"), caps)
    assert hands["games"].sum() == summary["games"] and hands["A"].sum() == summary["A"]
    return dict(summary=summary, hands=hands, steps=_to_array(steps), captures=_to_array(caps))


def hand_probs():
    """P(A starts with n1 1s, n2 2s, n3 3s) for a uniformly random deal, as a 5x5x5 array
    (multivariate hypergeometric: A gets 20 of the 40 cards)."""
    from math import comb
    p = np.zeros((5, 5, 5))
    for n1 in range(5):
        for n2 in range(5):
            for n3 in range(5):
                p[n1, n2, n3] = (comb(4, n1) * comb(4, n2) * comb(4, n3) * comb(28, 20 - n1 - n2 - n3)
                                 / comb(40, 20))
    return p


def court_count():
    """How many court cards A holds (0-12), as a 5x5x5 array indexed [n1, n2, n3]."""
    return np.indices((5, 5, 5)).sum(axis=0)


def wilson(k, n, z=1.96):
    """Wilson score interval for a proportion k / n (arrays fine): (low, high)."""
    k, n = np.asarray(k, dtype=float), np.asarray(n, dtype=float)
    p = k / n
    c = (p + z * z / (2 * n)) / (1 + z * z / n)
    h = z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return c - h, c + h


def wins_by_count(sample):
    """P(A wins) by how many court cards A holds. Returns dict of arrays: x (0-12), games, A,
    p, lo, hi (95% Wilson interval), share (of all deals, exact)."""
    k = court_count()
    h, prob = sample["hands"], hand_probs()
    x = np.arange(k.max() + 1)
    g = np.array([h["games"][k == i].sum() for i in x])
    a = np.array([h["A"][k == i].sum() for i in x])
    lo, hi = wilson(a, g)
    return dict(x=x, games=g, A=a, p=a / g, lo=lo, hi=hi, share=np.array([prob[k == i].sum() for i in x]))


def card_weights(sample, equal=False, iters=100):
    """What each court card is worth: the maximum likelihood fit (Newton's method) of
    logit P(A wins | n1, n2, n3) = c + w1 (n1 - 2) + w2 (n2 - 2) + w3 (n3 - 2) to the 125 hands.
    n - 2 is half of (A's count - B's count), so c is the effect of leading when both hold the same.
    A rough model: compare p with the observed values. With equal=True, w1 = w2 = w3: only the
    number of court cards counts (the baseline to compare with).

    Returns dict: c, w (w1, w2, w3), rel (w / w1: the worth of a 1, 2, 3 in 1s), value (5x5x5: A's
    inferred value n1 + rel2 n2 + rel3 n3), total (all 12 court cards), p (5x5x5 model P(A wins)),
    curve (model P(A wins) as a function of A's inferred value)."""
    h = sample["hands"]
    n = np.indices((5, 5, 5)).reshape(3, -1).T
    X = np.c_[np.ones(len(n)), (n - 2).sum(axis=1)] if equal else np.c_[np.ones(len(n)), n - 2]
    g, a = h["games"].ravel().astype(float), h["A"].ravel().astype(float)
    b = np.zeros(X.shape[1])
    for _ in range(iters):
        p = 1 / (1 + np.exp(-X @ b))
        step = np.linalg.solve(X.T @ (X * (g * p * (1 - p))[:, None]), X.T @ (a - g * p))
        b += step
        if np.abs(step).max() < 1e-12:
            break
    c, w = float(b[0]), np.repeat(b[1], 3) if equal else b[1:]
    rel = w / w[0]
    total = 4 * rel.sum()
    n1, n2, n3 = np.indices((5, 5, 5))
    return dict(c=c, w=w, rel=rel, value=n1 + rel[1] * n2 + rel[2] * n3, total=float(total),
                p=(1 / (1 + np.exp(-X @ b))).reshape(5, 5, 5),
                curve=lambda v: 1 / (1 + np.exp(-(c + w[0] * (np.asarray(v) - total / 2)))))


# ---------------------------------------------------------------- near-misses
# A deal's neighbours: the 384 deals one swap of two different cards away
# (28 x 12 swaps of a 0 with a court card, 3 x 16 of two different court cards).

def swaps(deal):
    """The neighbours of a deal: a list of (i, j, deal string), i < j, for every swap of two
    different cards at positions i and j."""
    d = R.parse_deal(deal)
    out = []
    for i in range(40):
        for j in range(i + 1, 40):
            if d[i] != d[j]:
                e = d[:]
                e[i], e[j] = e[j], e[i]
                out.append((i, j, R.deal_str(e)))
    return out


def play_many(deals, rule="empty"):
    """(outcome, steps, captures) for each deal string: with ./cvc_check if it is built (make;
    checked against reference.py by make test), else with reference.py. Loops: steps = captures = -1."""
    exe = os.path.join(HERE, "cvc_check")
    out = []
    if os.path.exists(exe):
        import subprocess
        lines = subprocess.run([exe, f"--rule={rule}"], input="\n".join(deals) + "\n", capture_output=True,
                               text=True, check=True).stdout.splitlines()
        assert len(lines) == len(deals)
        for d, line in zip(deals, lines):
            p = line.split()
            assert p[0] == d
            out.append(("loop", -1, -1) if p[1] == "loop" else
                       (p[1], int(p[2].split("=")[1]), int(p[3].split("=")[1])))
    else:
        for d in deals:
            r = R.play(R.parse_deal(d), rule)
            out.append(("loop", -1, -1) if r["outcome"] == "loop" else (r["outcome"], r["steps"], r["captures"]))
    return out


def first_played(deal, rule="empty", max_steps=10**6):
    """For each of the 40 cards of a deal (by position), the step at which it is first played
    (the first card played is step 1), or 0 if it never is (the game ends first). The game after
    swapping cards i and j plays exactly the same cards until step min(first[i], first[j])."""
    from collections import deque
    d = R.parse_deal(deal)
    hands = [deque((d[i], i) for i in range(20)), deque((d[i], i) for i in range(20, 40))]
    first, left = [0] * 40, 40
    pile, cur, penalty, steps = [], 0, 0, 0
    while left and steps < max_steps:
        if not hands[cur]:  # only reachable with rule 'must'
            break
        card, pos = hands[cur].popleft()
        pile.append((card, pos))
        steps += 1
        if not first[pos]:
            first[pos], left = steps, left - 1
        if penalty and card == 0:
            penalty -= 1
            if penalty == 0:
                cur = 1 - cur
                hands[cur].extend(pile)
                pile = []
        else:
            penalty = card
            cur = 1 - cur
        if rule == "empty" and (not hands[0] or not hands[1]):
            break
    return first


def matched_deals(deal, n, rng):
    """n random deals with the same cards in each hand as `deal` (each hand shuffled): controls
    for its neighbours. rng: a random.Random."""
    d = R.parse_deal(deal)
    out = []
    for _ in range(n):
        a, b = d[:20], d[20:]
        rng.shuffle(a)
        rng.shuffle(b)
        out.append(R.deal_str(a + b))
    return out


def near_misses(deals, rule="empty", cycle_of=None):
    """The neighbours of each deal in `deals`, played. Returns a dict of numpy arrays, one entry
    per (deal, swap): src (index in deals), i, j, deal, outcome ('A', 'B' or 'loop'), steps,
    captures (-1 for loops), cycle (for loops: cycle_of[deal], a dict deal -> cycle number,
    or -1 if not in it: a cycle not in cycle_of), diverge (the step at which the game first
    differs from the original's: min(first_played[i], first_played[j]), 0 if never)."""
    rows = []
    for k, deal in enumerate(deals):
        first = first_played(deal, rule)
        for i, j, e in swaps(deal):
            fi, fj = first[i], first[j]
            rows.append((k, i, j, e, min(fi, fj) if fi and fj else max(fi, fj)))
    results = play_many([r[3] for r in rows], rule)
    cycle_of = cycle_of or {}
    out = dict(src=np.array([r[0] for r in rows]), i=np.array([r[1] for r in rows]), j=np.array([r[2] for r in rows]),
               deal=np.array([r[3] for r in rows]), outcome=np.array([r[0] for r in results]),
               steps=np.array([r[1] for r in results]), captures=np.array([r[2] for r in results]),
               diverge=np.array([r[4] for r in rows]))
    out["cycle"] = np.array([cycle_of.get(e, -1) if o == "loop" else 0 for e, o in zip(out["deal"], out["outcome"])])
    return out


def swap_search(cycle_list, rule="empty"):
    """Looks for more cycles near the known infinite deals: plays every swap of every infinite
    deal of `cycle_list` (from all_cycles); an infinite swap whose cycle is not in the list
    brings in that cycle with its whole basin (cycles.basin), whose deals are searched in turn,
    until nothing new turns up. Finds only cycles one swap away from a known infinite deal.

    Returns the list extended with the new cycles, as all_cycles' dicts (known False, plus
    found="swaps"), numbered after the others by period then id."""
    out = list(cycle_list)
    cycle_of = {d: c["id"] for c in out for d in c["deals"]}
    todo, done = list(cycle_of), set()
    new = []
    while todo:
        batch = [d for d in todo if d not in done]
        done.update(batch)
        nm = near_misses(batch, rule)
        todo = []
        for e in sorted(set(nm["deal"][nm["outcome"] == "loop"].tolist())):
            if e in cycle_of:
                continue
            states, r = cycles.cycle_states(R.parse_deal(e), rule)
            cid = cycles.cycle_id(states)
            b = cycles.basin(states, rule)
            deals = sorted((R.deal_str(L + F) for L, F in b if len(L) == 20), key=O.deal_key)
            k = states.index(min(states))
            new.append(dict(id=cid, period_steps=r["period_steps"], period_tricks=r["period_tricks"],
                            swapped=r["swapped"], states=len(b), deals=deals, cycle=states[k:] + states[:k],
                            basin=b, rule=rule, known=False, found="swaps"))
            cycle_of.update((d, cid) for d in deals)
            todo += deals
    first = max((c["n"] for c in out), default=0) + 1
    for k, c in enumerate(sorted(new, key=lambda c: (c["period_steps"], c["id"])), first):
        c["n"] = k
        out.append(c)
    return out


SWAP_TYPES = [(0, 1), (0, 2), (0, 3), (1, 2), (1, 3), (2, 3)]


def near_miss_study(cycle_list, controls=10, seed=1, rule="empty"):
    """The neighbours of every infinite deal of cycle_list (from all_cycles or swap_search), and
    of `controls` random deals per infinite deal with the same cards in each hand (matched_deals,
    random.Random(seed)): the baseline for them.

    Returns dict: deals (the infinite deals), cycle (their cycle numbers), nb (near_misses of the
    deals, with cycle numbers for the infinite ones), ctrl (near_misses of the controls: control
    src // controls is the index of the deal it matches), controls, and for nb a swap type index
    into SWAP_TYPES (nb["type"])."""
    import random
    deals = [d for c in cycle_list for d in c["deals"]]
    cycle = np.array([c["n"] for c in cycle_list for _ in c["deals"]])
    nb = near_misses(deals, rule, {d: c["n"] for c in cycle_list for d in c["deals"]})
    rng = random.Random(seed)
    ctrl = near_misses([m for d in deals for m in matched_deals(d, controls, rng)], rule)
    vals = [R.parse_deal(d) for d in deals]
    nb["type"] = np.array([SWAP_TYPES.index(tuple(sorted((vals[s][i], vals[s][j]))))
                           for s, i, j in zip(nb["src"], nb["i"], nb["j"])])
    return dict(deals=deals, cycle=cycle, nb=nb, ctrl=ctrl, controls=controls)
