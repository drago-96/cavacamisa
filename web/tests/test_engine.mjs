// Compares web/cvc.js with reference.py results written by make_fixture.py.
//   node web/tests/test_engine.mjs FIXTURE
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const CVC = createRequire(import.meta.url)("../cvc.js");
const lines = readFileSync(process.argv[2], "utf8").split("\n").filter(Boolean);

let bad = 0, loops = 0, stepped = 0;
const fail = (msg) => { if (++bad <= 20) console.log("MISMATCH " + msg); };

// Card by card from the start must agree with play() and with stateAt() at every card,
// and for infinite games keep going for two more laps past the end of the cycle.
function checkStepping(r) {
  stepped++;
  const name = `${CVC.dealStr(r.deal)} rule=${r.rule}`;
  const end = r.outcome === "loop" ? r.steps + 2 * r.periodSteps : r.steps;
  let s = CVC.initialState(r.deal);
  const same = (a, b) => CVC.dealStr(a.hands[0]) === CVC.dealStr(b.hands[0]) && CVC.dealStr(a.hands[1]) === CVC.dealStr(b.hands[1])
    && CVC.dealStr(a.pile) === CVC.dealStr(b.pile) && a.cur === b.cur && a.penalty === b.penalty
    && a.steps === b.steps && a.captures === b.captures && a.over === b.over;
  for (;;) {
    if (!same(s, CVC.stateAt(r, s.steps))) return fail(`${name}: stateAt(${s.steps}) differs from stepping`);
    if (s.steps >= end || s.over) break;
    s = CVC.step(s, r.rule);
  }
  if (r.outcome !== "loop" && (s.over !== r.outcome || s.steps !== r.steps || s.captures !== r.captures)) {
    fail(`${name}: stepping ends ${s.over} ${s.steps} ${s.captures}`);
  }
  // Trick boundaries: empty pile, nothing owed, and the trick count matches.
  const tricks = r.outcome === "loop" ? r.captures + 2 * r.periodTricks : r.boundary.length;
  for (let i = 0; i < tricks; i++) {
    const b = CVC.stateAt(r, CVC.boundaryStep(r, i));
    if (b.pile.length || b.penalty || b.captures !== i) return fail(`${name}: boundary ${i} is not a trick start`);
  }
}

for (const [n, line] of lines.entries()) {
  const want = JSON.parse(line);
  const deal = CVC.parseDeal(want.deal);
  if (CVC.dealStr(deal) !== want.deal) fail(`${want.deal}: parseDeal/dealStr round trip`);
  const r = CVC.play(deal, { rule: want.rule });
  const got = { outcome: r.outcome, steps: r.steps, captures: r.captures };
  if (r.outcome === "loop") {
    loops++;
    Object.assign(got, {
      mu_steps: r.muSteps, mu_tricks: r.muTricks, period_steps: r.periodSteps,
      period_tricks: r.periodTricks, swapped: r.swapped, cycle_id: CVC.cycleId(CVC.cycleStates(r)),
    });
  }
  for (const k of Object.keys(want)) {
    if (k !== "deal" && k !== "rule" && got[k] !== want[k]) {
      fail(`${want.deal} rule=${want.rule}: ${k} is ${got[k]}, reference.py says ${want[k]}`);
    }
  }
  for (const k of Object.keys(got)) if (!(k in want)) fail(`${want.deal} rule=${want.rule}: extra ${k}`);
  if (r.outcome === "loop" || r.steps > 1000 || n % 10 === 0) checkStepping(r);
}

// The string order of "L|F" differs from tuple order when one hand is a prefix of the other.
if (CVC.compareCards([0, 1], [0, 1, 0]) >= 0 || CVC.compareCards([2], [1, 3]) <= 0) fail("compareCards order");

// randomDeal always gives a valid deal.
for (let i = 0; i < 1000; i++) CVC.parseDeal(CVC.dealStr(CVC.randomDeal()));

console.log(`${lines.length} games (${loops} infinite), ${stepped} also card by card: `
  + (bad ? bad + " mismatches" : "cvc.js matches reference.py"));
process.exit(bad ? 1 : 0);
