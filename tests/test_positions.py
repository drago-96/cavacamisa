#!/usr/bin/env python3
"""Checks the position tools of position.py (make test-positions):

- position.walk plays like reference.play (outcome, steps, captures; both rules), and its trick
  boundaries are those of reference.play_trick, one trick after the other;
- the pile collected at each boundary ends with a court card of value k followed by k plain cards;
- ./cvc_check on LEADER|FOLLOWER positions (any sizes) gives the outcome, steps and captures of
  walk from the same position, and a 20|20 split gives the same line as the plain deal;
- reshuffle_positions keeps each hand's size and cards, and the kept pile;
- sample_positions does not depend on the number of processes.

  python3 tests/test_positions.py [--games N]
"""
import argparse
import os
import random
import subprocess
import sys

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import position as P  # noqa: E402
import reference as R  # noqa: E402

DEAL_2017 = "0030202030310000031000100200002000000010"


def check_walk(games, rng):
    for rule in R.RULES:
        deals = [R.random_deal(rng) for _ in range(games)] + [R.parse_deal(DEAL_2017)]
        for d in deals:
            o, s, c, b = P.walk(d[:20], d[20:], 0, rule)
            r = R.play(d, rule)
            if r["outcome"] == "loop":
                assert o == -1, d
                continue
            assert ("AB"[o], s, c) == (r["outcome"], r["steps"], r["captures"]), (rule, d)
            if rule != "empty":
                continue
            for i, (L, F, lab, pile) in enumerate(b):
                nxt = R.play_trick(L, F, rule)
                if nxt is None:
                    assert i == len(b) - 1, d
                    continue
                win_leader, L2, F2 = nxt
                assert b[i + 1][:3] == (L2, F2, lab if win_leader else 1 - lab), d
                assert sorted(L + F) == sorted(R.FULL_DECK)
            for L, F, lab, pile in b[1:]:
                tail = L[-pile:]
                q = max(i for i, v in enumerate(tail) if v)
                assert pile >= 2 and len(tail) - 1 - q == tail[q], (d, tail)
            assert b[0] == (tuple(d[:20]), tuple(d[20:]), 0, 0)
    print(f"walk == reference.play on {games} deals per rule; boundaries == play_trick; piles end in k + k plain")


def check_cvc_positions(games, rng):
    lines, expect = [], []
    for _ in range(games):
        d = R.random_deal(rng)
        _, _, _, b = P.walk(d[:20], d[20:], 0, "empty")
        L, F, _, _ = b[rng.randrange(len(b))]
        for rule in R.RULES:
            o, s, c, _ = P.walk(L, F, 0, rule, max_steps=10 ** 6)
            lines.append(R.deal_str(L) + "|" + R.deal_str(F))
            expect.append((rule, f"{lines[-1]} {'AB'[o]} steps={s} captures={c}"))
    for rule in R.RULES:
        inp = [ln for ln, (r, _) in zip(lines, expect) if r == rule]
        out = subprocess.run([os.path.join(ROOT, "cvc_check"), f"--rule={rule}"], input="\n".join(inp) + "\n",
                             capture_output=True, text=True, check=True).stdout.splitlines()
        assert out == [e for r, e in expect if r == rule], rule
    deals = [R.deal_str(R.random_deal(rng)) for _ in range(500)] + [DEAL_2017]
    plain = subprocess.run([os.path.join(ROOT, "cvc_check")], input="\n".join(deals) + "\n",
                           capture_output=True, text=True, check=True).stdout.splitlines()
    split = subprocess.run([os.path.join(ROOT, "cvc_check")], input="\n".join(d[:20] + "|" + d[20:] for d in deals) + "\n",
                           capture_output=True, text=True, check=True).stdout.splitlines()
    assert [ln.replace("|", "", 1) for ln in split] == plain
    print(f"cvc_check LEADER|FOLLOWER == walk on {games} positions per rule; 20|20 == plain deal")


def check_reshuffle():
    rng = np.random.default_rng(3)
    S = P.sample_positions(3000, seed=9, block=1000, jobs=2)
    pos, split, pile = S["pos"], S["split"], S["pile"]
    j = np.arange(40)
    lead_part = j < split[:, None]
    for keep in (0, pile):
        e = P.reshuffle_positions(pos, split, keep, rng)
        for v in range(4):
            assert (((e == v) & lead_part).sum(1) == ((pos == v) & lead_part).sum(1)).all()
            assert (((e == v) & ~lead_part).sum(1) == ((pos == v) & ~lead_part).sum(1)).all()
        k = np.broadcast_to(keep, (len(pos),))
        kept = (j >= (split - k)[:, None]) & lead_part
        assert (e[kept] == pos[kept]).all()
    assert (P.reshuffle_positions(pos, split, 0, rng) != pos).any(1).mean() > 0.95
    T = P.sample_positions(3000, seed=9, block=1000, jobs=1)
    assert all((S[k] == T[k]).all() for k in P.POSITION_FIELDS)
    assert (S["t"] < S["nb"]).all() and (S["pile"][S["t"] == 0] == 0).all() and (S["pile"][S["t"] > 0] >= 2).all()
    print("reshuffle_positions keeps sizes, cards and the kept pile; sample_positions independent of processes")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--games", type=int, default=3000)
    a = ap.parse_args()
    rng = random.Random(11)
    check_walk(a.games, rng)
    check_cvc_positions(a.games, rng)
    check_reshuffle()


if __name__ == "__main__":
    main()
