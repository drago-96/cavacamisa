// Checks the density alternative of the watcher's evaluation (CVC.evaluateDensity, web/cvc.js) against
// position.py: the coefficients in data/summary.js (`evalDensity`, written by python3 -m cavacamisa.viz site) are those
// of runs/position/formula_density.json (python3 -m cavacamisa.position formula), the page gives the probabilities that
// position.density_eval gave for the positions in its `check`, and B leading mirrors A leading.
//   node web/tests/test_eval.mjs SITE_DIR FORMULA_JSON
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const CVC = require("../cvc.js");
const [site, formula] = process.argv.slice(2);
const summary = path.join(site, "data/summary.js");
if (!existsSync(summary) || !existsSync(formula)) {
  console.log("no data/summary.js or no formula_density.json (python3 -m cavacamisa.position formula): density evaluation not checked");
  process.exit(0);
}
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(summary, "utf8"), ctx);
const E = ctx.window.CVC_DATA.evalDensity;
if (!E) {
  console.log("no evalDensity in data/summary.js (--known-only, or no runs/random): density evaluation not checked");
  process.exit(0);
}
const F = JSON.parse(readFileSync(formula, "utf8"));

let bad = 0, n = 0;
const fail = (msg) => { if (++bad <= 20) console.log("MISMATCH " + msg); };
const close = (name, got, want, tol = 1e-12) => {
  n++;
  if (!(Math.abs(got - want) <= tol * Math.max(1, Math.abs(want)))) fail(`${name}: page ${got}, position.py ${want}`);
};
for (const k of ["c", "cards", "adjacent", "close1"]) close(k, E[k], F[k], 0);
E.w.forEach((w, i) => close(`w${i + 1}`, w, F.w[i], 0));
E.link.forEach((c, i) => close(`link ${i}`, c, F.link[i], 0));

const digits = (s) => [...s].map(Number);
let worst = 0;
for (const [a, b, aLeads, p] of F.check) worst = Math.max(worst, Math.abs(CVC.evaluateDensity(E, digits(a), digits(b), aLeads ? 0 : 1) - p));
close(`P(A wins) on ${F.check.length} positions of position.py`, worst, 0, 1e-12);

let seed = 11, sym = 0, anti = 0, range = 0;
const rng = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
for (let i = 0; i < 2000; i++) {
  const d = CVC.randomDeal(rng), cut = 1 + Math.floor(rng() * 38);
  const a = d.slice(0, cut), b = d.slice(cut);
  sym = Math.max(sym, Math.abs(CVC.evaluateDensity(E, a, b, 1) - (1 - CVC.evaluateDensity(E, b, a, 0))));
  const x = CVC.densityParts(E, a, b), y = CVC.densityParts(E, b, a);
  anti = Math.max(anti, Math.abs(x.courts + y.courts), Math.abs(x.cards + y.cards), Math.abs(x.close + y.close));
  const p = CVC.evaluateDensity(E, a, b, i % 2);
  if (!(p > 0 && p < 1)) range++;
}
close("B leading = 1 - P(B wins as the leader)", sym, 0, 1e-12);
close("parts change sign with the hands swapped", anti, 0, 1e-12);
close("probabilities strictly between 0 and 1", range, 0, 0);

console.log(`density evaluation: ${n} checks: ` + (bad ? `${bad} problems` : "the page matches position.py"));
process.exit(bad ? 1 : 0);
