"""Shared analysis code for viz.py, the notebooks and the data of the web pages.

  import analysis as A
  run = A.load_run("runs/full")     # totals, histograms, records of a (partial) run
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


def run_records(run_dir):
    """Every line of records.txt in the checkpointed shards of a run, as
    (deal number, deal, outcome, steps, captures): all infinite deals and the
    finite games with at least 4096 steps or 1024 captures."""
    plan = O.load_plan(run_dir)
    out = []
    for i, sh in enumerate(plan["shards"]):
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
    period_steps, period_tricks, swapped, states (boundary states in the basin) and
    deals (the infinite deals, lowest first in the --stop-lower order). Known cycles
    keep their number; new ones follow, ordered by period then id."""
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
        found[cid] = dict(id=cid, period_steps=r["period_steps"], period_tricks=r["period_tricks"],
                          swapped=r["swapped"], states=len(b), deals=deals)
        member.update(deals)
    numbers = {c["id"]: n for n, c in known.items()}
    new = sorted((c for c in found.values() if c["id"] not in numbers), key=lambda c: (c["period_steps"], c["id"]))
    for k, c in enumerate(new, max(numbers.values(), default=0) + 1):
        numbers[c["id"]] = k
    for c in found.values():
        c["n"], c["known"] = numbers[c["id"]], c["id"] in {k["id"] for k in known.values()}
    return sorted(found.values(), key=lambda c: c["n"])


def load_run(run_dir):
    """Sums every checkpointed shard of an orchestrate.py run.

    Returns a dict with: plan, shards (checkpointed), masks, fraction (of the
    plan's masks), counts {A, B, loop, limit, stopped, games}, steps and captures
    (numpy arrays: index = steps or captures, value = number of finished games)
    and records (every line of records.txt as (deal number, deal, outcome, steps,
    captures)). The masks are in colex order, so a partial run is a biased sample.
    """
    plan = O.load_plan(run_dir)
    counts = dict.fromkeys(("A", "B", "loop", "limit", "stopped", "games"), 0)
    steps, caps = {}, {}
    shards = masks = 0
    for i, sh in enumerate(plan["shards"]):
        s, done, _ = O.shard_state(run_dir, i, sh)
        if s is None:
            continue
        shards += 1
        masks += done
        for k in counts:
            counts[k] += s[k]
        d = O.shard_dir(run_dir, i)
        _read_hist(os.path.join(d, "steps_hist.csv"), steps)
        _read_hist(os.path.join(d, "captures_hist.csv"), caps)
    return dict(plan=plan, shards=shards, masks=masks,
                fraction=masks / sum(sh["count"] for sh in plan["shards"]),
                counts=counts, steps=_to_array(steps), captures=_to_array(caps), records=run_records(run_dir))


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
