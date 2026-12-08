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

  // A uniformly random deal; rng() returns a float in [0, 1).
  function randomDeal(rng = Math.random) {
    const d = Array(28).fill(0).concat([1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
    for (let i = d.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
  }

  return { RULES, parseDeal, dealStr, play, compareCards, cycleStates, cycleId, randomDeal };
})();

if (typeof module !== "undefined" && module.exports) module.exports = CVC;
