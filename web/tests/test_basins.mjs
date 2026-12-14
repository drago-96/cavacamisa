// Checks the basin data of the pages (data/basins.js, written by python3 -m cavacamisa.viz site from cycles.py)
// with web/cvc.js, independently of the Python that wrote it, and the layout of basin.js.
//   node web/tests/test_basins.mjs SITE_DIR
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const CVC = require("../cvc.js");
const BasinModel = require("../basin.js");
const here = path.dirname(new URL(import.meta.url).pathname);
const site = process.argv[2];
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ["data/summary.js", "data/basins.js"]) vm.runInContext(readFileSync(path.join(site, f), "utf8"), ctx);
const DATA = ctx.window.CVC_DATA, BASINS = ctx.window.CVC_BASINS;

let bad = 0;
const fail = (msg) => { if (++bad <= 20) console.log("MISMATCH " + msg); };
const cards = (s) => [...s].map(Number);
const d3path = path.join(here, "..", "vendor", "d3.min.js");
const d3 = existsSync(d3path) ? require(d3path) : null;

const allDeals = new Map();  // deal -> cycle number
let states = 0, reachedTotal = 0;
for (const b of BASINS) {
  const name = `cycle ${b.n}`;
  const P = b.period_tricks, S = b.states;
  states += S.length;
  const c = DATA.cycles.find((x) => x.n === b.n);
  if (!c || c.id !== b.id || c.states !== S.length) fail(`${name}: summary.js and basins.js disagree`);
  if (new Set(S.map(([L, F]) => L + "|" + F)).size !== S.length) fail(`${name}: repeated states`);

  // The cycle: P states in playing order, named by its first (smallest) state, P tricks = period_steps cards.
  const cyc = S.slice(0, P).map(([L, F]) => [cards(L), cards(F)]);
  if (CVC.cycleId(cyc) !== b.id || `${S[0][0]}|${S[0][1]}` !== b.id) fail(`${name}: cycle id`);
  let lap = 0;

  // Every state: one trick with cvc.js gives exactly the state `next`; dist is 0 on the cycle,
  // else one more than the next state's.
  S.forEach(([L, F, next, dist], i) => {
    const t = CVC.playTrick(cards(L), cards(F), b.rule);
    const n = S[next];
    if (!t || !n || CVC.dealStr(t.leader) !== n[0] || CVC.dealStr(t.follower) !== n[1]) return fail(`${name}: state ${i} does not lead to state ${next}`);
    if (i < P) {
      lap += t.cards;
      if (next !== (i + 1) % P || dist !== 0) fail(`${name}: cycle state ${i}`);
    } else if (dist !== n[3] + 1) {
      fail(`${name}: state ${i} has dist ${dist}, its next state ${n[3]}`);
    }
  });
  if (lap !== b.period_steps) fail(`${name}: a lap is ${lap} cards, not ${b.period_steps}`);

  // Every deal: an infinite game that enters this cycle after exactly dist tricks.
  const deals = S.filter(([L]) => L.length === 20);
  if (deals.length !== c.deals) fail(`${name}: ${deals.length} deals, summary says ${c.deals}`);
  if (b.n === 1) {
    // Reconstruct the home illustration by following each deal forward.
    const seen = new Set();
    S.forEach(([L], i) => {
      if (L.length !== 20) return;
      while (!seen.has(i)) { seen.add(i); i = S[i][2]; }
    });
    const ids = [...seen].sort((a, b) => a - b);
    const edges = ids.map(i => [ids.indexOf(S[i][2]), Number(S[i][0].length === 20)]);
    if (JSON.stringify(edges) !== JSON.stringify(DATA.orbit1)) fail("home: incorrect Orbit 1 paths");
  }
  for (const [L, F, , dist] of deals) {
    const r = CVC.play(cards(L + F), { rule: b.rule });
    if (r.outcome !== "loop" || r.muTricks !== dist || CVC.cycleId(CVC.cycleStates(r)) !== b.id) fail(`${name}: deal ${L}|${F}`);
    if (allDeals.has(L + F)) fail(`deal ${L + F} in two basins`);
    allDeals.set(L + F, b.n);
  }

  // The layout: one node per state, on the ring of its distance, linked to its next state;
  // the cycle in playing order (clockwise); deal counts add up.
  if (d3) {
    let M;
    try { M = BasinModel.build(b, d3); } catch (e) { fail(`${name}: layout failed: ${e.message}`); continue; }
    if (M.nodes.length !== S.length || M.maxDist !== Math.max(...S.map((s) => s[3]))) fail(`${name}: layout size`);
    for (const s of M.S) {
      const n = s.node;
      if (!n || n.depth !== s.dist + 1) { fail(`${name}: layout depth of state ${s.i}`); continue; }
      if (!s.onCycle && n.parent.data.i !== s.next) fail(`${name}: layout parent of state ${s.i}`);
      if (!(n.angle >= 0 && n.angle < 2 * Math.PI)) fail(`${name}: angle of state ${s.i}`);
    }
    for (let i = 1; i < P; i++) if (!(M.S[i].node.angle > M.S[i - 1].node.angle)) fail(`${name}: cycle not clockwise at ${i}`);
    // reached = the positions some game passes through: walk forward from every deal to the cycle
    const walk = new Set(deals.length ? [...Array(P).keys()] : []);
    S.forEach(([L], i) => { if (L.length === 20) for (let j = i; !walk.has(j); j = S[j][2]) walk.add(j); });
    for (const s of M.S) if (s.reached !== walk.has(s.i)) fail(`${name}: reached of state ${s.i}`);
    reachedTotal += walk.size;
    if (M.S.slice(0, P).reduce((v, s) => v + s.node.value, 0) !== deals.length) fail(`${name}: deal counts in the layout`);
  }
}

// The known cycles file: every deal listed there is in the basin of the cycle with its number.
const known = readFileSync(path.join(here, "..", "..", "results", "known_cycles.txt"), "utf8").split("\n")
  .filter((l) => l && !l.startsWith("#")).map((l) => l.split(/\s+/));
for (const [deal, n] of known) if (allDeals.get(deal) !== +n) fail(`known deal ${deal} (cycle ${n}) is not in basin ${n}`);

console.log(`${BASINS.length} basins, ${states} states (${reachedTotal} reached by games), ${allDeals.size} infinite deals (${known.length} from known_cycles.txt)`
  + `${d3 ? ", layout checked" : " (layout not checked: web/vendor/d3.min.js missing)"}: `
  + (bad ? `${bad} problems` : "basin data matches cvc.js"));
process.exit(bad ? 1 : 0);
