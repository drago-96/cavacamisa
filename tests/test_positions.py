#!/usr/bin/env python3
"""Checks the position tools of position.py (make test-positions):

- position.walk plays like reference.play (outcome, steps, captures; both rules), and its trick
  boundaries are those of reference.play_trick, one trick after the other;
- the pile collected at each boundary ends with a court card of value k followed by k plain cards;
- ./cvc_check on LEADER|FOLLOWER positions (any sizes) gives the outcome, steps and captures of
  walk from the same position, and a 20|20 split gives the same line as the plain deal;
- reshuffle_positions keeps each hand's size and cards, and the kept pile;
- sample_positions does not depend on the number of processes;
- position.trace plays like walk, its hands behave as queues and its piles answer each challenge
  within its rank; close_counts, cluster_sizes and close_expected agree with slow versions and with
  random hands; the card lives of density_experiment are consistent;
- pair_features (who challenges first, its rank, answered, answered back, cards netted) match the
  first challenge of real tricks, next_trick matches trace, and the formula's hand terms change
  sign when the hands are swapped.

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


def check_rearrange():
    rng = np.random.default_rng(4)
    S = P.sample_positions(3000, seed=10, block=1000, jobs=1)
    L, F = P.split_hands(S["pos"], S["split"])
    assert (P.join_hands(L, F, S["split"]) == S["pos"]).all()
    for H in (L, F):
        m, k, Pc, V, gaps = P.court_layout(H)
        assert (P.build_hands(m, k, gaps, V) == H).all()
        assert (gaps.sum(1) == m - k).all()
        comp = lambda A: np.stack([(A == v).sum(1) for v in (-1, 0, 1, 2, 3)], 1)  # noqa: E731
        for kind in P.VARIANTS:
            E = P.rearrange_hand(H, kind, rng)
            assert (comp(E) == comp(H)).all(), kind
            assert ((E >= 0).sum(1) == m).all() and (E[:, :][H < 0] == -1).all(), kind
            m2, k2, P2, V2, g2 = P.court_layout(E)
            if kind == "G":
                assert (np.sort(g2, 1) == np.sort(gaps, 1)).all()
            if kind == "R":
                assert (P2 == Pc).all()
            if kind == "S":
                assert (V2 == V).all()
            if kind == "T":
                top = np.arange(40) < np.minimum(4, m)[:, None]
                assert (E[top] == H[top]).all()
        assert (P.rearrange_hand(H, "U", rng) != H).any(1).mean() > 0.5
    H = np.full((1, 40), -1, np.int8)
    H[0, :7] = [0, 1, 0, 0, 2, 3, 0]
    f = {k: int(v[0]) for k, v in P.hand_features(H).items()}
    assert f == dict(c1=1, c2=1, c3=1, m=7, d1=1, r1=1, g2=2, r2=2, close0=1, close1=1, close2=2,
                     win4=2, win8=3, top8=3), f
    print("rearrange_hand keeps what each variant claims; court_layout/build_hands and split/join round-trip; features")


def check_trace(games, rng):
    for rule in R.RULES:
        for _ in range(games):
            d = R.random_deal(rng)
            o, b, tr = P.trace(d, rule)
            wo, ws, wc, wb = P.walk(d[:20], d[20:], 0, rule)
            assert o == wo and len(tr) == wc and len(b) == len(wb), (rule, d)
            if o < 0:
                continue
            for (A, B, lead, pa, pb), (L, F, lab, _) in zip(b, wb):
                hs = (A, B)
                assert lab == lead and tuple(d[c] for c in hs[lead]) == L and tuple(d[c] for c in hs[1 - lead]) == F
            for k, (pile, who, w) in enumerate(tr):
                vals = [d[c] for c in pile]
                courts = [i for i, v in enumerate(vals) if v]
                for i, j in zip(courts, courts[1:]):  # an answer comes within the challenge's rank
                    assert j - i - 1 < vals[i] and who[i] != who[j], (d, vals)
                assert len(vals) - 1 - courts[-1] == vals[courts[-1]], (d, vals)
                assert all(who[i] != who[i + 1] for i in range(courts[0])), (d, who)
                assert who[0] == b[k][2]
                if k + 1 < len(b):  # hands are queues: played from the top, piles added at the bottom
                    for s in (0, 1):
                        n = sum(1 for x in who if x == s)
                        assert b[k + 1][3 + s] - b[k][3 + s] == n
                        assert tuple(c for c, x in zip(pile, who) if x == s) == b[k][s][:n]
                        assert b[k + 1][s] == b[k][s][n:] + (pile if w == s else ())
    rng2 = np.random.default_rng(6)
    H = np.full((4000, 40), -1, np.int8)
    for i in range(len(H)):
        n = rng2.integers(1, 41)
        H[i, :n] = rng2.choice(P.DECK, n, replace=False)
    f = P.hand_features(H)
    cc = P.close_counts(H)
    assert all((cc[g] == f[f"close{g}"]).all() for g in (0, 1, 2))
    for g in (0, 1, 2):
        S = P.cluster_sizes(H, g)
        for h, srow in zip(H[:500], S[:500]):
            pos = [j for j, v in enumerate(h) if v > 0]
            want, run = [0] * 40, []
            for j in pos + [None]:
                if run and (j is None or j - run[-1] - 1 > g):
                    for q in run:
                        want[q] = len(run)
                    run = []
                if j is not None:
                    run.append(j)
            assert list(srow) == want, (h, srow, g)
    for n, c in ((20, 6), (12, 5), (39, 11), (8, 8), (5, 2)):  # random order: mean close_g vs the formula
        Hs = np.full((40000, 40), -1, np.int8)
        Hs[:, :n] = 0
        Hs[:, :c] = 1
        Hs[:, :n] = rng2.permuted(Hs[:, :n], axis=1)
        cc = P.close_counts(Hs)
        for g in (0, 1, 2):
            m, e = cc[g].mean(), P.close_expected(n, c, g)
            assert abs(m - e) < 4 * cc[g].std() / 200 + 1e-9, (n, c, g, m, e)
    D = P.density_experiment(400, seed=3, block=150, jobs=1)
    nl = len(D["l_card"])
    assert (D["l_deal"] == 1).sum() == 12 * len(np.unique(D["b_game"]))
    nx = D["l_next"]
    has = nx >= 0
    assert (D["l_card"][nx[has]] == D["l_card"][has]).all() and (D["l_trick"][has] >= 0).all()
    assert (D["l_t"][nx[has]] > D["l_t"][has]).all() and (D["l_deal"][nx[has]] == 0).all()
    assert np.bincount(nx[has], minlength=nl).max() <= 1
    tid = D["t_game"].astype(np.int64) * 100000 + D["t_k"]
    done = D["l_trick"] >= 0
    pos_t = np.searchsorted(tid, D["l_trick"][done])
    assert (tid[pos_t] == D["l_trick"][done]).all() and (D["t_c"][pos_t] == D["l_cpile"][done]).all()
    assert (np.bincount(pos_t, minlength=len(tid)) == D["t_c"]).all()  # each pile's court cards, once
    assert ((D["l_answered"][done] == 1).sum() == (D["t_c"] - 1).sum())
    assert (D["q_y"] > D["q_x"]).all() and (D["q_gap"] >= 0).all()
    assert (D["l_game"][D["q_x"]] == D["l_game"][D["q_y"]]).all()
    assert (D["l_owner"][D["q_x"]] == D["l_owner"][D["q_y"]]).all()
    deals = P.random_deals(150, np.random.default_rng([3, 0]))  # block 0: games 0-149
    S = P.cluster_sizes(np.r_[deals[:, :20], deals[:, 20:]].astype(np.int8), P.CLUSTER_GAP)
    at_deal = np.flatnonzero((D["l_deal"] == 1) & (D["l_game"] < 150))
    g, c = D["l_game"][at_deal], D["l_card"][at_deal]
    assert (D["l_s"][at_deal] == S[g + 150 * (c >= 20), c % 20]).all()
    assert (D["l_owner"][at_deal] == (c >= 20)).all()
    q = (D["l_deal"][D["q_y"]] == 1) & (D["l_game"][D["q_y"]] < 150)
    cx, cy = D["l_card"][D["q_x"][q]], D["l_card"][D["q_y"][q]]
    gq = D["l_game"][D["q_y"][q]]
    assert (D["q_gap"][q] == cy - cx - 1).all()
    assert all(not deals[a, x + 1:y].any() for a, x, y in zip(gq, cx, cy))
    print("trace == walk, hands are queues, piles answer within the rank; close_counts/cluster_sizes/close_expected; "
          "card lives consistent")


def check_pairs(games, rng):
    """pair_features against the tricks of real games (trace), next_trick against trace, and the
    formula's hand terms change sign when the hands are swapped."""
    Ls, Fs, piles, nexts = [], [], [], []
    for _ in range(games):
        d = R.random_deal(rng)
        o, b, tr = P.trace(d)
        if o < 0:
            continue
        for k, (pile, who, w) in enumerate(tr):
            A, B, lead = b[k][:3]
            hs = (A, B)
            L, F = [d[c] for c in hs[lead]], [d[c] for c in hs[1 - lead]]
            won, L2, F2 = P.next_trick(L, F)
            if k + 1 < len(b):
                nb = b[k + 1]
                assert won == (w == lead) and L2 == tuple(d[c] for c in nb[w]) and F2 == tuple(d[c] for c in nb[1 - w])
            else:
                assert L2 is None and won == (o == lead)
            Ls.append(L)
            Fs.append(F)
            piles.append(([(x == lead, d[c]) for c, x in zip(pile, who) if d[c]],
                          sum(x == lead for x in who), sum(x != lead for x in who)))
    fL, fF = P.hand_features(P.pad_hands(Ls)), P.hand_features(P.pad_hands(Fs))
    pf = P.pair_features(fL, fF)
    for i, (courts, nl, nf) in enumerate(piles):  # court cards of the trick in order: (the leader's?, value)
        assert pf["lead_first"][i] == courts[0][0] and pf["rank"][i] == courts[0][1]
        assert pf["answered"][i] == (len(courts) >= 2) and pf["back"][i] == (len(courts) >= 3), (Ls[i], Fs[i], courts)
        if not pf["answered"][i]:  # the challenger nets the loser's cards in the pile
            assert pf["swing"][i] == (nf if courts[0][0] else -nl), (Ls[i], Fs[i], pf["swing"][i], nl, nf)
        else:
            assert pf["swing"][i] == 0
    T, Ts = P.formula_terms(fL, fF), P.formula_terms(fF, fL, challenge=False)
    for k in Ts:
        assert np.allclose(T[k], -Ts[k]), k
    S = P.sample_positions(3000, seed=12, block=1000, jobs=1)
    L, F = P.split_hands(S["pos"], S["split"])
    T = P.formula_terms(P.hand_features(L), P.hand_features(F))
    y = (S["winner"] == S["lead"]).astype(float)
    m = S["game"] % 2 == 0
    b, c, z, p = P.fit_formula(T, y, m)
    b2, c2 = P.fit_terms(T, tuple(P.FORMULA_NAMES), y, m, True)
    assert list(T) == list(P.FORMULA_NAMES) and np.allclose(b, b2) and np.allclose(c, c2)
    assert np.allclose(P.predict_terms(T, tuple(P.FORMULA_NAMES), b2, c2), p)
    print(f"pair_features == the first challenge of {len(piles):,} real tricks; next_trick == trace; formula terms "
          "antisymmetric; fit_terms == fit_formula")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--games", type=int, default=3000)
    a = ap.parse_args()
    rng = random.Random(11)
    check_walk(a.games, rng)
    check_cvc_positions(a.games, rng)
    check_reshuffle()
    check_rearrange()
    check_trace(a.games // 3, rng)
    check_pairs(a.games // 3, rng)


if __name__ == "__main__":
    main()
