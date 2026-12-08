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
    steps, caps, records = {}, {}, []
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
        for line in open(os.path.join(d, "records.txt")):
            idx, deal, outcome, st, cp = line.split()
            if int(idx) < s["next_rank"] * O.NPAT:  # skip records past the checkpoint
                records.append((int(idx), deal, outcome, int(st), int(cp)))
    return dict(plan=plan, shards=shards, masks=masks,
                fraction=masks / sum(sh["count"] for sh in plan["shards"]),
                counts=counts, steps=_to_array(steps), captures=_to_array(caps), records=records)


def game(deal, rule="empty"):
    """reference.play on a deal string, plus the deal itself and, for loops, the cycle id."""
    d = R.parse_deal(deal)
    r = R.play(d, rule)
    r["deal"] = R.deal_str(d)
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
