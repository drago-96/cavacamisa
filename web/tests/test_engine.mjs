// Compares web/cvc.js with reference.py results written by make_fixture.py.
//   node web/tests/test_engine.mjs FIXTURE
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const CVC = createRequire(import.meta.url)("../cvc.js");
const lines = readFileSync(process.argv[2], "utf8").split("\n").filter(Boolean);

let bad = 0, loops = 0;
const fail = (msg) => { if (++bad <= 20) console.log("MISMATCH " + msg); };

for (const line of lines) {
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
}

// The string order of "L|F" differs from tuple order when one hand is a prefix of the other.
if (CVC.compareCards([0, 1], [0, 1, 0]) >= 0 || CVC.compareCards([2], [1, 3]) <= 0) fail("compareCards order");

// randomDeal always gives a valid deal.
for (let i = 0; i < 1000; i++) CVC.parseDeal(CVC.dealStr(CVC.randomDeal()));

console.log(`${lines.length} games (${loops} infinite): ${bad ? bad + " mismatches" : "cvc.js matches reference.py"}`);
process.exit(bad ? 1 : 0);
