"""Writes reference.py results as JSON lines, for test_engine.mjs.

  python3 -m web.tests.make_fixture [--random N] [--seed S] [--runs results/full] > fixture.txt

Deals: N random deals, every deal of results/known_cycles.txt and, if a run
folder (orchestrate.py's, or its merged results) is given and exists, its infinite deals and
long games (records.txt).
Each deal is played under both rules.
"""
import argparse
import glob
import json
import os
import random

from cavacamisa import KNOWN_CYCLES
from cavacamisa import cycles
from cavacamisa import reference as R


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--random", type=int, default=10000)
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--runs", help="a run folder of orchestrate.py; skipped if missing")
    a = ap.parse_args()

    rng = random.Random(a.seed)
    deals = [R.deal_str(R.random_deal(rng)) for _ in range(a.random)]
    for line in open(KNOWN_CYCLES):
        if line.strip() and not line.startswith("#"):
            deals.append(line.split()[0])
    if a.runs and os.path.isdir(a.runs):
        paths = sorted(glob.glob(os.path.join(a.runs, "shard_*", "records.txt"))) or glob.glob(os.path.join(a.runs, "records.txt"))
        for path in paths:
            deals += [line.split()[1] for line in open(path)]

    for deal in dict.fromkeys(deals):  # unique, in order
        for rule in R.RULES:
            r = R.play(R.parse_deal(deal), rule)
            out = {"deal": deal, "rule": rule, "outcome": r["outcome"], "steps": r["steps"], "captures": r["captures"]}
            if r["outcome"] == "loop":
                states, _ = cycles.cycle_states(R.parse_deal(deal), rule)
                out.update(mu_steps=r["mu_steps"], mu_tricks=r["mu_tricks"], period_steps=r["period_steps"],
                           period_tricks=r["period_tricks"], swapped=r["swapped"], cycle_id=cycles.cycle_id(states))
            print(json.dumps(out))


if __name__ == "__main__":
    main()
