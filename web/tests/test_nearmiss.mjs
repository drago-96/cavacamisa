// Checks the near-miss page (web/nearmiss.js) with web/cvc.js, independently of the Python
// (analysis.swap_search) that chose the cycles of the data:
//   - the swap graph of the page is complete: every swap of every infinite deal of the data is
//     played, and the infinite ones are exactly its edges (so no cycle one swap away is missing);
//   - the shapes of its components;
//   - the card at which a swapped game parts (swapsOf, from cvc.firstPlayed) is the first card
//     whose value differs when both games are played card by card side by side.
//   node web/tests/test_nearmiss.mjs SITE_DIR
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const Eng = require("../cvc.js");
const Model = require("../nearmiss.js");
const site = process.argv[2];
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ["data/summary.js", "data/basins.js"]) vm.runInContext(readFileSync(path.join(site, f), "utf8"), ctx);
const DATA = ctx.window.CVC_DATA, BASINS = ctx.window.CVC_BASINS;

let bad = 0;
const fail = (msg) => { if (++bad <= 20) console.log("MISMATCH " + msg); };
const cards = (s) => [...s].map(Number);

// ---- the graph against every swap, played
const G = Model.graph(BASINS);
const cycleOfId = new Map(DATA.cycles.map((c) => [c.id, c.n]));
let played = 0, infinite = 0;
for (const [deal, node] of G.nodes) {
  const want = new Set(node.edges.map((e) => `${e.i},${e.j}`));
  const sw = Model.swapsOf(cards(deal));
  if (sw.length !== 384) fail(`${deal}: ${sw.length} swaps`);
  for (const s of sw) {
    played++;
    const key = `${s.i},${s.j}`;
    if (s.outcome !== "loop") { if (want.has(key)) fail(`${deal}: swap ${key} is an edge but finite`); continue; }
    infinite++;
    const n = cycleOfId.get(s.cycleId);
    if (!want.has(key)) { fail(`${deal}: swap ${key} is infinite (${n ? "cycle " + n : "a cycle not in the data"}) but not an edge`); continue; }
    const to = G.nodes.get(s.str);
    if (!to || to.n !== n) fail(`${deal}: swap ${key} goes to cycle ${n}, the graph says ${to && to.n}`);
    if (!to.edges.some((e) => e.i === s.i && e.j === s.j && e.to === deal)) fail(`${deal}: edge ${key} is not symmetric`);
  }
}

if (DATA.run?.fraction === 1 &&
    (DATA.run.swaps.total !== played || DATA.run.swaps.breaks !== played - infinite)) {
  fail("home: incorrect swap totals");
}

// ---- the components
const shapes = {};
let inComps = 0;
for (const g of G.groups) {
  for (const c of g.comps) {
    shapes[c.shape] = (shapes[c.shape] || 0) + 1;
    inComps += c.deals.length;
    const deg = c.deals.map((d) => G.nodes.get(d).edges.length);
    if (c.shape === "triangle" && !(c.deals.length === 3 && deg.every((x) => x === 2))) fail(`triangle ${c.deals}`);
    if (c.shape === "chain") {
      for (let k = 0; k + 1 < c.deals.length; k++) {
        if (!G.nodes.get(c.deals[k]).edges.some((e) => e.to === c.deals[k + 1])) fail(`chain not in order: ${c.deals}`);
      }
    }
    if (c.shape === "single" && deg[0] !== 0) fail(`single ${c.deals[0]} has edges`);
    // every deal of the component differs from the others only at its positions
    for (const d of c.deals) for (let p = 0; p < 40; p++) if (!c.positions.includes(p) && d[p] !== c.deals[0][p]) fail(`positions of ${c.deals}`);
  }
}
if (inComps !== G.nodes.size) fail(`${inComps} deals in components, ${G.nodes.size} in the graph`);

// The page says how many of the ways to place a linked component's cards at its positions are
// infinite: play them all; the infinite ones must be exactly its deals.
function arrangements(values) {
  if (values.length <= 1) return [values];
  const out = [];
  for (const v of new Set(values)) {
    const rest = values.slice();
    rest.splice(rest.indexOf(v), 1);
    for (const r of arrangements(rest)) out.push([v, ...r]);
  }
  return out;
}
let arranged = 0;
for (const g of G.groups) {
  for (const c of g.comps) {
    if (c.shape === "single" || c.positions.length > 6) continue;
    const base = cards(c.deals[0]);
    for (const vals of arrangements(c.values)) {
      const d = base.slice();
      c.positions.forEach((p, k) => { d[p] = vals[k]; });
      const str = Eng.dealStr(d);
      arranged++;
      if ((Eng.play(d).outcome === "loop") !== c.deals.includes(str)) fail(`arrangement ${str} of ${c.deals[0]}`);
    }
  }
}

// ---- parting: firstPlayed against both games played side by side
function partLockstep(a, b) {
  let s = Eng.initialState(a), t = Eng.initialState(b);
  while (!s.over && !t.over) {
    s = Eng.step(s);
    t = Eng.step(t);
    if (s.last.card !== t.last.card) return s.steps;
  }
  if (s.over !== t.over || s.steps !== t.steps) return -1;  // cannot happen while the cards played agree
  return 0;
}
let rng = 12345;
const rand = () => ((rng = (rng * 1103515245 + 12345) % 2147483648) / 2147483648);
const sample = [...G.nodes.keys()].filter((_, k) => k % 8 === 0).map(cards);
for (let k = 0; k < 40; k++) sample.push(Eng.randomDeal(rand));
let parts = 0;
for (const deal of sample) {
  for (const s of Model.swapsOf(deal)) {
    parts++;
    const want = partLockstep(deal, s.deal);
    if (s.part !== want || Eng.partingStep(deal, s.deal) !== want) fail(`parting of ${Eng.dealStr(deal)} swap ${s.i},${s.j}: ${s.part}, side by side ${want}`);
  }
}

const SHAPE = { triangle: "triangles", chain: "chains", single: "alone", other: "other groups" };
console.log(`${G.nodes.size} infinite deals, ${played} swaps played (${infinite} infinite); `
  + `${Object.entries(shapes).map(([k, v]) => `${v} ${SHAPE[k]}`).join(", ")} (${arranged} arrangements played); parting checked on ${parts} swaps: `
  + (bad ? `${bad} problems` : "near-miss data matches cvc.js"));
process.exit(bad ? 1 : 0);
