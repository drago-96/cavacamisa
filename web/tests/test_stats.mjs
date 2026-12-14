// Checks the statistics page (web/stats.js): what StatsModel derives from data/stats.js must match
// the numbers analysis.py computed (data/stats.js `check`, written by python3 -m cavacamisa.viz site), and the data
// must add up.
//   node web/tests/test_stats.mjs SITE_DIR
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const M = require("../stats.js");
const site = process.argv[2];
if (!existsSync(path.join(site, "data/stats.js"))) {
  console.log("no data/stats.js (no runs/random sample, or --known-only): statistics page not checked");
  process.exit(0);
}
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(path.join(site, "data/stats.js"), "utf8"), ctx);
const D = ctx.window.CVC_STATS, C = D.check;

let bad = 0, n = 0;
const fail = (msg) => { if (++bad <= 20) console.log("MISMATCH " + msg); };
const close = (name, got, want, tol = 1e-9) => {
  n++;
  if (!(Math.abs(got - want) <= tol * Math.max(1, Math.abs(want)))) fail(`${name}: page ${got}, analysis.py ${want}`);
};

// the data adds up
const H = M.hands(D);
const sum = (f) => H.reduce((s, h) => s + f(h), 0);
close("hands", H.length, 125);
close("games", sum((h) => h.games), D.sample.games);
close("A wins", sum((h) => h.A), D.sample.A);
close("loops", sum((h) => h.loop), D.sample.loop);
close("share of all deals", sum((h) => h.share), 1, 1e-12);
for (const unit of ["cards", "tricks"]) {
  close(`${unit} histogram`, D.lengths[unit].reduce((a, b) => a + b, 0), D.sample.games - D.sample.loop);
}
close("total cards", sum((h) => h.cards * (h.games - h.loop)), D.lengths.cards.reduce((s, c, k) => s + k * c, 0), 1e-12);

// what the page shows
close("A wins overall", D.sample.A / D.sample.games, C.A);
for (const key of ["value", "count"]) {
  const [mx, mean] = M.misses(H, D.fit[key]);
  close(`largest miss (${key})`, mx, C[`miss_${key}`][0], 1e-9);
  close(`average miss (${key})`, mean, C[`miss_${key}`][1], 1e-9);
}
const [lead, at] = M.lead(H);
close("leading effect", lead, C.lead[0]);
close("leading effect at", at, C.lead[1]);
for (const unit of ["cards", "tricks"]) {
  const s = M.summary(D.lengths[unit]);
  close(`median ${unit}`, s.median, C[`length_${unit}`][0]);
  close(`mean ${unit}`, s.mean, C[`length_${unit}`][1]);
  close(`longest ${unit}`, s.max, C[`length_${unit}`][2]);
  close(`extrapolated longest ${unit}`, M.longest(D.tail[unit], D.all_deals), C[`longest_${unit}`]);
  const surv = M.survival(D.lengths[unit]);
  close(`survival at 0 (${unit})`, surv[0], 1);
}
// the full search's lengths (the length charts use them when present)
const R = D.run;
if (R) {
  close("search outcomes", R.A + R.B + R.loop, R.games);
  close("search fraction", R.fraction > 0 && R.fraction <= 1 ? 1 : 0, 1);
  for (const unit of ["cards", "tricks"]) {
    const s = M.summary(R.lengths[unit]);
    close(`search ${unit} histogram`, s.games, R.games - R.loop);
    close(`search median ${unit}`, s.median, C[`run_length_${unit}`][0]);
    close(`search mean ${unit}`, s.mean, C[`run_length_${unit}`][1]);
    close(`search longest ${unit}`, s.max, C[`run_length_${unit}`][2]);
    // records.txt has every game of 4096 cards or more (but not every game of many tricks)
    if (unit === "cards") close("search longest cards = its record", s.max, R.longest.cards.n);
    close(`search extrapolated longest ${unit}`, M.longest(R.tail[unit], D.all_deals), C[`run_longest_${unit}`]);
  }
  const remaining = M.stillPlaying(R);
  const hist = R.lengths.cards;
  const { min, median, p99, max } = M.summary(hist);
  for (const n of [0, min, median, p99, max]) {
    const count = hist.slice(n + 1).reduce((a, b) => a + b, R.loop);
    close(`still playing after ${n} cards`, Math.round(remaining[n] * R.games), count, 0);
  }
  // the longest games, replayed in cvc.js; where they reach the deal they merge into (trick boundaries, 20 cards each)
  if (R.top) {
    const CVC = require("../cvc.js");
    const str = (h) => (Array.isArray(h) ? h.join("") : String(h));
    close("longest games sorted", R.top.every((r, i) => !i || r[2] <= R.top[i - 1][2]) ? 1 : 0, 1);
    close("longest game first", R.top[0][2], R.longest.cards.n);
    for (const [deal, winner, cards, tricks, before] of R.top) {
      const g = CVC.play(CVC.parseDeal(deal));
      close(`${deal} winner`, g.outcome === winner ? 1 : 0, 1);
      close(`${deal} cards`, g.steps, cards);
      close(`${deal} tricks`, g.captures, tricks);
      if (R.merge) {
        const b = g.boundary.slice(1).find((s) => str(s.leader).length === 20 && str(s.leader) + str(s.follower) === R.merge.deal);
        close(`${deal} reaches the merge deal after`, b ? b.steps : -1, before === null ? -1 : before);
      }
    }
    if (R.endings) {
      // the endings, recomputed: every game of 4096+ cards replayed, linked by the trick starts they share
      // (leader's hand | follower's), and the tree of each ending
      const all = R.endings.flat(), par = new Map(), paths = new Map();
      const find = (x) => { let r = x; while (par.has(r) && par.get(r) !== r) r = par.get(r); par.set(x, r); return r; };
      close("ending games = finite records of 4096+ cards", all.length, C.run_long_games);
      for (const [deal, winner, cards] of all) {
        const g = CVC.play(CVC.parseDeal(deal));
        if (g.outcome !== winner || g.steps !== cards) close(`${deal} winner and cards`, 0, 1);
        const p = g.boundary.map((s) => [str(s.leader) + "|" + str(s.follower), cards - s.steps]);
        paths.set(deal, p);
        for (const [k] of p) par.set(find(k), find(p[0][0]));
      }
      const fam = R.endings.map((f) => new Set(f.map((g) => find(paths.get(g[0])[0][0]))));
      close("one root per ending", fam.every((s) => s.size === 1) ? 1 : 0, 1);
      close("endings distinct", new Set(fam.map((s) => [...s][0])).size, R.endings.length);
      close("endings sorted, games sorted", R.endings.every((f, i) => (!i || f[0][2] <= R.endings[i - 1][0][2])
        && f.every((g, j) => !j || g[2] <= f[j - 1][2])) ? 1 : 0, 1);
      // the tree: each trick start belongs to the first game (in the ending's order) reaching it; a game
      // meets the owner of its first trick start that already has one
      let bad = 0;
      for (const f of R.endings) {
        const owner = new Map();
        f.forEach(([deal, , , meet, into], i) => {
          let m = 0, o = null;
          for (const [k, left] of paths.get(deal)) {
            if (owner.has(k)) { m = left; o = owner.get(k); break; }
            owner.set(k, i);
          }
          if (m !== meet || o !== into) bad++;
        });
      }
      close("where each game meets an earlier one", bad, 0);
    }
    if (R.merge) {
      close("merge deal cards", CVC.play(CVC.parseDeal(R.merge.deal)).steps, R.merge.steps);
      close("merge games", R.top.filter((r) => r[4] !== null).length, R.merge.games);
      close("merge within", Math.max(...R.top.map((r) => r[4] || 0)), R.merge.within);
    }
  }
} else {
  console.log("no full search in the data: its length charts not checked");
}

// the value scale: all twelve court cards = 4 (1 + rel2 + rel3); a hand's value is the fit's linear term
const f = D.fit.value;
close("total value", M.value(f, [4, 4, 4]), f.total);
close("model at equal value", M.curve(f, f.total / 2), 1 / (1 + Math.exp(-f.c)));
close("model by hand vs curve", M.model(f, [2, 1, 3]), M.curve(f, M.value(f, [2, 1, 3])), 1e-12);

// the game watcher's evaluation (CVC.evaluate, coefficients in data/summary.js): the same model
if (existsSync(path.join(site, "data/summary.js"))) {
  const CVC = require("../cvc.js");
  vm.runInContext(readFileSync(path.join(site, "data/summary.js"), "utf8"), ctx);
  const E = ctx.window.CVC_DATA.eval;
  if (E) {
    close("eval c", E.c, f.c, 1e-12);
    E.w.forEach((w, k) => close(`eval w${k + 1}`, w, f.w[k], 1e-12));
    let worst = 0, sym = 0;
    for (const h of H) {  // a starting hand with these court cards: the model of the statistics page
      const a = [1, 2, 3].flatMap((v, k) => Array(h.n[k]).fill(v));
      worst = Math.max(worst, Math.abs(CVC.evaluate(E, a.concat(Array(20 - a.length).fill(0)), 0) - M.model(f, h.n)));
    }
    close("eval = model on the 125 hands", worst, 0, 1e-12);
    let seed = 7;
    const rng = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let i = 0; i < 1000; i++) {  // any split of the 40 cards: B leading = 1 - P(B wins as the leader)
      const d = CVC.randomDeal(rng), cut = 1 + Math.floor(rng() * 38);
      const a = d.slice(0, cut), b = d.slice(cut);
      sym = Math.max(sym, Math.abs(CVC.evaluate(E, a, 1) - (1 - CVC.evaluate(E, b, 0))));
    }
    close("eval symmetry (B leads)", sym, 0, 1e-12);
  } else {
    console.log("no eval in data/summary.js: the watcher's evaluation not checked");
  }
}

console.log(`statistics page: ${n} numbers checked: ` + (bad ? `${bad} problems` : "the page's numbers match analysis.py"));
process.exit(bad ? 1 : 0);
