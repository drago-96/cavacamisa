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


def run_records(run_dir, shards=None):
    """Every line of records.txt in the checkpointed shards of a run (or only in the
    shard indices `shards`), as (deal number, deal, outcome, steps, captures): all
    infinite deals and the finite games with at least 4096 steps or 1024 captures."""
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
    colex order, so a partial run is a biased sample.
    """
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
    return dict(plan=plan, shards=nshards, masks=masks, fraction=masks / all_masks, space=all_masks * O.NPAT,
                counts=counts, steps=_to_array(steps), captures=_to_array(caps),
                records=run_records(run_dir, shards))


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
