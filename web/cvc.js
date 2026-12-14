// cvc.js - the cavacamisa game engine for the web pages: a port of reference.py.
//
// A deal is an array of 40 values: the first 20 are A's hand, the last 20 B's,
// top card first. 1, 2, 3 are court cards (4 of each), 0 the other 28 cards.
// Tested against reference.py by `make test-web` (web/tests/).
//
// Works as a classic <script> (defines the global CVC) and in node (require).

const CVC = (() => {
  const RULES = ["empty", "must"];

  // Accepts '0030...' (40 digits), 'A digits | B digits' or space separated.
  function parseDeal(s) {
    const deal = [...String(s)].filter((ch) => "0123".includes(ch)).map(Number);
    const counts = [0, 0, 0, 0];
    for (const v of deal) counts[v]++;
    if (deal.length !== 40 || counts[0] !== 28 || counts[1] !== 4 || counts[2] !== 4 || counts[3] !== 4) {
      throw new Error(`not a valid 40 card deal: ${s}`);
    }
    return deal;
  }

  const dealStr = (cards) => cards.join("");

  // Plays a whole game, like reference.play. Returns
  //   outcome    'A', 'B' (winner), 'loop', or 'limit' if maxSteps is reached
  //   steps      cards played
  //   captures   tricks won (piles collected)
  //   boundary   every trick boundary until the loop closes: {leader, follower,
  //              leaderLabel (0 = A, 1 = B), steps, tricks}
  // and for loops: muSteps, muTricks (when the cycle is entered), periodSteps,
  // periodTricks, swapped (the repeated state has the other player leading).
  function play(deal, { rule = "empty", maxSteps = null } = {}) {
    if (!RULES.includes(rule)) throw new Error(`unknown rule ${rule}`);
    const r = playRaw(deal, rule, maxSteps);
    r.deal = deal.slice();
    r.rule = rule;
    return r;
  }

  function playRaw(deal, rule, maxSteps) {
    const hands = [deal.slice(0, 20), deal.slice(20)];
    let pile = [];
    let cur = 0, penalty = 0, steps = 0, captures = 0;
    const seen = new Map();
    const boundary = [];

    for (;;) {
      if (penalty === 0 && pile.length === 0) {
        const key = dealStr(hands[cur]) + "|" + dealStr(hands[1 - cur]);
        const prev = seen.get(key);
        if (prev !== undefined) {
          return {
            outcome: "loop", steps, captures, boundary,
            muSteps: prev.steps, muTricks: prev.tricks,
            periodSteps: steps - prev.steps, periodTricks: captures - prev.tricks,
            swapped: prev.leaderLabel !== cur,
          };
        }
        seen.set(key, { steps, tricks: captures, leaderLabel: cur });
        boundary.push({
          leader: hands[cur].slice(), follower: hands[1 - cur].slice(),
          leaderLabel: cur, steps, tricks: captures,
        });
      }

      if (maxSteps !== null && steps >= maxSteps) return { outcome: "limit", steps, captures, boundary };

      const hand = hands[cur];
      if (hand.length === 0) return { outcome: "AB"[1 - cur], steps, captures, boundary }; // only with 'must'

      const card = hand.shift();
      pile.push(card);
      steps++;

      if (penalty && card === 0) {
        penalty--;
        if (penalty === 0) {
          cur = 1 - cur;
          hands[cur].push(...pile);
          pile = [];
          captures++;
        }
      } else {
        penalty = card;
        cur = 1 - cur;
      }

      if (rule === "empty") {
        if (hands[0].length === 0) return { outcome: "B", steps, captures, boundary };
        if (hands[1].length === 0) return { outcome: "A", steps, captures, boundary };
      }
    }
  }

  // ---- Card by card, for the player. A state is
  //   {hands: [A, B], pile, cur (0 = A to play), penalty (cards still owed),
  //    steps, captures, over ('A' / 'B' winner, or null), last (event or null)}
  // where last = {card, by (0/1), capturedBy (0/1, or -1), taken (pile size captured)}
  // describes the card just played.

  function initialState(deal) {
    return { hands: [deal.slice(0, 20), deal.slice(20)], pile: [], cur: 0, penalty: 0,
             steps: 0, captures: 0, over: null, last: null };
  }

  function isOver(hands, cur, rule) {
    if (rule === "empty") return hands[0].length === 0 ? "B" : hands[1].length === 0 ? "A" : null;
    return hands[cur].length === 0 ? "AB"[1 - cur] : null;
  }

  // The state after the next card (same rules as play).
  function step(s, rule = "empty") {
    if (s.over) return s;
    const hands = [s.hands[0].slice(), s.hands[1].slice()];
    let pile = s.pile.slice(), cur = s.cur, penalty = s.penalty, captures = s.captures;
    const by = cur;
    let capturedBy = -1, taken = 0;
    const card = hands[cur].shift();
    pile.push(card);
    if (penalty && card === 0) {
      penalty--;
      if (penalty === 0) {
        cur = 1 - cur;
        capturedBy = cur;
        taken = pile.length;
        hands[cur].push(...pile);
        pile = [];
        captures++;
      }
    } else {
      penalty = card;
      cur = 1 - cur;
    }
    return { hands, pile, cur, penalty, steps: s.steps + 1, captures,
             over: isOver(hands, cur, rule), last: { card, by, capturedBy, taken } };
  }

  // Cards played before trick i starts (the i-th trick boundary). Infinite games go on
  // forever: past the end of r.boundary the cycle repeats.
  // One trick from a boundary state (leader's hand L, follower's hand F, pile empty), as
  // reference.play_trick: {leaderWon, leader, follower, cards} with the next state's
  // hands (the winner leads), or null if the game ends during the trick.
  function playTrick(L, F, rule = "empty") {
    let s = { hands: [L.slice(), F.slice()], pile: [], cur: 0, penalty: 0, steps: 0, captures: 0, over: null, last: null };
    while (true) {
      if (s.hands[s.cur].length === 0) return null;
      s = step(s, rule);
      if (s.last.capturedBy >= 0) {
        if (s.over) return null;
        const w = s.last.capturedBy;
        return { leaderWon: w === 0, leader: s.hands[w], follower: s.hands[1 - w], cards: s.steps };
      }
      if (s.over) return null;
    }
  }

  function boundaryStep(r, i) {
    const n = r.boundary.length;
    if (i < n) return r.boundary[i].steps;
    if (r.outcome !== "loop") return r.steps;
    const k = i - r.muTricks;
    return r.boundary[r.muTricks + (k % r.periodTricks)].steps + Math.floor(k / r.periodTricks) * r.periodSteps;
  }

  // The state after t cards of the game r = play(...). For infinite games t can be
  // any number; lap = how many times the cycle has been completed (-1 before it starts).
  function stateAt(r, t) {
    let lap = -1, tt = t;
    if (r.outcome === "loop") {
      if (t >= r.muSteps) {
        lap = Math.floor((t - r.muSteps) / r.periodSteps);
        tt = r.muSteps + ((t - r.muSteps) % r.periodSteps);
      }
    } else {
      tt = t = Math.max(0, Math.min(t, r.steps));
    }
    let lo = 0, hi = r.boundary.length - 1;  // last boundary with steps <= tt
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (r.boundary[mid].steps <= tt) lo = mid; else hi = mid - 1;
    }
    const b = r.boundary[lo];
    const hands = b.leaderLabel === 0 ? [b.leader.slice(), b.follower.slice()] : [b.follower.slice(), b.leader.slice()];
    let s = { hands, pile: [], cur: b.leaderLabel, penalty: 0, steps: b.steps, captures: b.tricks,
              over: isOver(hands, b.leaderLabel, r.rule), last: null };
    while (s.steps < tt && !s.over) s = step(s, r.rule);
    if (lap > 0) {
      const flip = r.swapped && lap % 2 === 1;
      s = { ...s, steps: t, captures: s.captures + lap * r.periodTricks };
      if (flip) {
        s.hands = [s.hands[1], s.hands[0]];
        s.cur = 1 - s.cur;
        if (s.last) s.last = { ...s.last, by: 1 - s.last.by, capturedBy: s.last.capturedBy < 0 ? -1 : 1 - s.last.capturedBy };
      }
    }
    s.lap = lap;
    return s;
  }

  // Lexicographic order on arrays of values, a prefix first: Python's tuple order.
  function compareCards(a, b) {
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return a.length - b.length;
  }

  // The boundary states (leader, follower) on the cycle of a loop result.
  const cycleStates = (r) => r.boundary.slice(r.muTricks).map((b) => [b.leader, b.follower]);

  // Name of a cycle, as cycles.cycle_id: its smallest state in tuple order.
  // (Comparing the strings "L|F" would give a different order.)
  function cycleId(states) {
    let best = states[0];
    for (const s of states) {
      const c = compareCards(s[0], best[0]) || compareCards(s[1], best[1]);
      if (c < 0) best = s;
    }
    return dealStr(best[0]) + "|" + dealStr(best[1]);
  }

  // ---- Near-misses: the deals one swap of two different cards away.

  // Every swap of two different cards of a deal, as [{i, j, deal}] with i < j: 384 of them
  // (28 x 12 swaps of a 0 with a court card, 3 x 16 of two different court cards).
  function swaps(deal) {
    const out = [];
    for (let i = 0; i < 40; i++) {
      for (let j = i + 1; j < 40; j++) {
        if (deal[i] === deal[j]) continue;
        const e = deal.slice();
        e[i] = deal[j];
        e[j] = deal[i];
        out.push({ i, j, deal: e });
      }
    }
    return out;
  }

  // For each of the 40 cards (by position in the deal), the number of the card play at
  // which it is first played (1 = the first card of the game), or 0 if it never is (the
  // game ends first): as analysis.first_played.
  function firstPlayed(deal, rule = "empty", maxSteps = 1e6) {
    const hands = [[...Array(20).keys()], [...Array(20).keys()].map((k) => k + 20)];
    const first = Array(40).fill(0);
    let pile = [], cur = 0, penalty = 0, steps = 0, left = 40;
    while (left && steps < maxSteps) {
      if (hands[cur].length === 0) break;  // only with rule 'must'
      const id = hands[cur].shift(), card = deal[id];
      pile.push(id);
      steps++;
      if (!first[id]) { first[id] = steps; left--; }
      if (penalty && card === 0) {
        penalty--;
        if (penalty === 0) {
          cur = 1 - cur;
          hands[cur].push(...pile);
          pile = [];
        }
      } else {
        penalty = card;
        cur = 1 - cur;
      }
      if (rule === "empty" && (hands[0].length === 0 || hands[1].length === 0)) break;
    }
    return first;
  }

  // The card at which the games of deals a and b part: the first card play whose value
  // differs, or 0 if they never do. Until a card at a position where the deals differ is
  // played, both games play the same values, so this is the smallest first-played number
  // among those positions. `first` = firstPlayed(a, rule), if already known.
  function partingStep(a, b, rule = "empty", first = null) {
    first = first || firstPlayed(a, rule);
    let best = 0;
    for (let p = 0; p < 40; p++) if (a[p] !== b[p] && first[p] && (!best || first[p] < best)) best = first[p];
    return best;
  }

  // A rough evaluation of a position at the start of a trick (all cards in the hands): P(A wins)
  // by the logistic model of the statistics page (analysis.card_weights, fitted on starting hands of
  // random deals): logit = c + w1 (n1 - 2) + w2 (n2 - 2) + w3 (n3 - 2), n = the court cards in A's
  // hand. The model is fitted on deals, where A leads; when B leads, -c instead of c (by symmetry:
  // 1 - P(B wins)). It only counts court cards: not hand sizes, nor the order of the cards.
  function evaluate(fit, aHand, lead = 0) {
    const n = [0, 0, 0, 0];
    for (const v of aHand) n[v]++;
    const z = (lead === 0 ? fit.c : -fit.c) + fit.w[0] * (n[1] - 2) + fit.w[1] * (n[2] - 2) + fit.w[2] * (n[3] - 2);
    return 1 / (1 + Math.exp(-z));
  }

  // Close pairs in a hand (values, top first): consecutive court cards with at most g plain cards
  // between them; and how many a uniformly random order of the same n cards, k of them court cards,
  // has on average: each of the k - 1 gaps is at most g with probability 1 - C(n-g-1, k) / C(n, k)
  // (position.py close_counts, close_expected).
  function closePairs(hand, g) {
    let n = 0, last = -1;
    hand.forEach((v, i) => {
      if (v > 0) {
        if (last >= 0 && i - last - 1 <= g) n++;
        last = i;
      }
    });
    return n;
  }
  function binom(n, k) {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;  // C(n-k+i, i): exact integers
    return r;
  }
  function closeExpected(n, k, g) {
    return k < 2 ? 0 : (k - 1) * (1 - binom(Math.max(n - g - 1, 0), k) / binom(n, k));
  }

  // The density alternative to evaluate (position.py density_eval, fitted by python3 -m cavacamisa.position formula):
  // the parts of A's score minus B's, in logits - court cards (weights w for 1s, 2s, 3s), cards held
  // (a cost per card), close pairs beyond what a random order of the hand would give (adjacent, and
  // at most one plain card apart).
  function densityParts(fit, aHand, bHand) {
    const one = (h) => {
      const c = [0, 0, 0, 0];
      for (const v of h) c[v]++;
      const k = c[1] + c[2] + c[3];
      return { c, n: h.length, ex0: closePairs(h, 0) - closeExpected(h.length, k, 0),
               ex1: closePairs(h, 1) - closeExpected(h.length, k, 1) };
    };
    const A = one(aHand), B = one(bHand);
    return { courts: fit.w[0] * (A.c[1] - B.c[1]) + fit.w[1] * (A.c[2] - B.c[2]) + fit.w[2] * (A.c[3] - B.c[3]),
             cards: fit.cards * (A.n - B.n),
             close: fit.adjacent * (A.ex0 - B.ex0) + fit.close1 * (A.ex1 - B.ex1) };
  }

  // P(A wins) at the start of a trick: the score from the leader's side, z = c (the leader's edge) +
  // its parts, through the link P = 1 / (1 + exp(-(c0 + c1 z + c3 z^3))); the parts are A's minus
  // B's, so with B leading, z = c - parts and P(A wins) = 1 - P(B wins).
  function evaluateDensity(fit, aHand, bHand, lead = 0) {
    const d = densityParts(fit, aHand, bHand), x = d.courts + d.cards + d.close;
    const z = fit.c + (lead === 0 ? x : -x);
    const [c0, c1, c3] = fit.link;
    const p = 1 / (1 + Math.exp(-(c0 + c1 * z + c3 * z * z * z)));
    return lead === 0 ? p : 1 - p;
  }

  // A uniformly random deal; rng() returns a float in [0, 1).
  function randomDeal(rng = Math.random) {
    const d = Array(28).fill(0).concat([1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
    for (let i = d.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
  }

  return { RULES, parseDeal, dealStr, play, initialState, step, playTrick, boundaryStep, stateAt,
           compareCards, cycleStates, cycleId, swaps, firstPlayed, partingStep, evaluate, randomDeal,
           closePairs, closeExpected, densityParts, evaluateDensity };
})();

if (typeof module !== "undefined" && module.exports) module.exports = CVC;
