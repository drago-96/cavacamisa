#!/usr/bin/env python3
"""Checks cvc_sample (make test-sample), for both end rules:

- every dumped deal is a shuffle of the 40 cards, none is drawn twice, and reference.py gives the same
  outcome, steps and captures;
- wins.csv, steps_hist.csv, captures_hist.csv and the totals in summary.txt are
  exactly the tallies of the dumped games;
- the results do not depend on the number of threads;
- each position holds a court card about 30% of the time (a coarse check that the
  deals are uniform; the notebook checks the hands of the big run).

  python3 tests/test_sample.py [--games N]
"""
import argparse
import os
import subprocess
import sys
import tempfile
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import reference as R  # noqa: E402

FILES = ("wins.csv", "steps_hist.csv", "captures_hist.csv")


def sample(tmp, name, games, seed, rule, threads, dump):
    out = os.path.join(tmp, name)
    cmd = [os.path.join(ROOT, "cvc_sample"), f"--games={games}", f"--out={out}", f"--seed={seed}",
           f"--rule={rule}", f"--threads={threads}"] + ([f"--dump={out}.dump"] if dump else [])
    subprocess.run(cmd, check=True, stderr=subprocess.DEVNULL)
    files = {f: open(os.path.join(out, f)).read() for f in FILES}
    summary = {}
    for line in open(os.path.join(out, "summary.txt")):
        k, v = line.split()
        if k not in ("threads", "seconds"):
            summary.setdefault(k, []).append(v)
    return out, files, summary


def expected(dump, rule, problems):
    """The files cvc_sample should write, from reference.py on the dumped deals."""
    hands = {(a, b, c): [0] * 6 for a in range(5) for b in range(5) for c in range(5)}  # games A B loop steps caps
    hs, hc, tot = Counter(), Counter(), Counter()
    deck = sorted(R.FULL_DECK)
    court = [Counter() for _ in range(40)]
    seen = set()
    n = 0
    for line in open(dump):
        deal, outcome, steps, caps = line.split()
        d = R.parse_deal(deal)
        n += 1
        if sorted(d) != deck:
            problems.append(f"not a shuffle of the deck: {deal}")
        if deal in seen:  # ~1e-6 by chance for 20,000 deals: a repeat means the random streams overlap
            problems.append(f"deal drawn twice: {deal}")
        seen.add(deal)
        for i, c in enumerate(d):
            court[i][c] += 1
        r = R.play(d, rule)
        got = (outcome, int(steps), int(caps))
        want = (r["outcome"], r["steps"], r["captures"])
        if got[0] != want[0] or (want[0] != "loop" and got != want):
            problems.append(f"{deal} {rule}: cvc_sample {got}, reference.py {want}")
        h = hands[tuple(d[:20].count(v) for v in (1, 2, 3))]
        h[0] += 1
        h[1 + ("A", "B", "loop").index(r["outcome"])] += 1
        tot[r["outcome"]] += 1
        if r["outcome"] != "loop":
            h[4] += r["steps"]
            h[5] += r["captures"]
            hs[r["steps"]] += 1
            hc[r["captures"]] += 1
    files = {"wins.csv": "n1,n2,n3,games,A,B,loop,steps,captures\n" +
             "".join(",".join(map(str, k + tuple(v))) + "\n" for k, v in sorted(hands.items())),
             "steps_hist.csv": "steps,count\n" + "".join(f"{k},{v}\n" for k, v in sorted(hs.items())),
             "captures_hist.csv": "captures,count\n" + "".join(f"{k},{v}\n" for k, v in sorted(hc.items()))}
    for i in range(40):  # P(court card) = 12/40, P(value v) = 4/40 for v = 1, 2, 3
        for v, p in ((0, 28 / 40), (1, 0.1), (2, 0.1), (3, 0.1)):
            if abs(court[i][v] - n * p) > 5 * (n * p * (1 - p)) ** 0.5:
                problems.append(f"position {i}: value {v} {court[i][v]} times in {n} deals (expected {n * p:.0f})")
    return n, files, tot


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--games", type=int, default=20000, help="per rule; not a multiple of the 4096-game blocks")
    a = ap.parse_args()
    problems = []
    with tempfile.TemporaryDirectory() as tmp:
        for rule, seed in (("empty", 11), ("must", 12)):
            out, files, summary = sample(tmp, rule + "1", a.games, seed, rule, 1, True)
            _, files4, summary4 = sample(tmp, rule + "4", a.games, seed, rule, 4, False)
            if files4 != files or summary4 != summary:
                problems.append(f"{rule}: 1 and 4 threads give different results")
            n, want, tot = expected(out + ".dump", rule, problems)
            if n != a.games:
                problems.append(f"{rule}: {n} games dumped, expected {a.games}")
            for f in FILES:
                if files[f] != want[f]:
                    problems.append(f"{rule}: {f} differs from the tallies of reference.py")
            got = {k: int(summary[k][0]) for k in ("games", "A", "B", "loop", "over")}
            if got != dict(games=n, A=tot["A"], B=tot["B"], loop=tot["loop"], over=0):
                problems.append(f"{rule}: summary.txt {got}")
            print(f"{rule}: {n} games, A {tot['A']}, B {tot['B']}, loops {tot['loop']}")
    for p in problems[:20]:
        print("PROBLEM", p)
    print(f"{len(problems)} problems" if problems else "cvc_sample matches reference.py (both rules, 1 and 4 threads)")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
