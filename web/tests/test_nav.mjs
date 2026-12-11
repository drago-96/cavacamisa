// Checks web/nav.js: query parameters <-> #hash names (used when the site is a claude.ai
// artifact), for every deal of the basin data, and the links the pages contain.
//   node web/tests/test_nav.mjs SITE_DIR
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const Nav = require("../nav.js");
const site = process.argv[2];
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(path.join(site, "data/basins.js"), "utf8"), ctx);

let bad = 0, n = 0;
const fail = (msg) => { if (++bad <= 20) console.log("MISMATCH " + msg); };
const same = (a, b) => [...a.entries()].sort().join("&") === [...b.entries()].sort().join("&");
function roundTrip(page, query) {
  n++;
  const q = new URLSearchParams(query);
  const h = Nav.toHash(page, q);
  if (!/^[A-Za-z0-9-]+$/.test(h)) fail(`${page}?${query}: hash ${h} is not a plain name`);
  const back = Nav.fromHash("#" + h);
  if (!back || back.page !== page || !same(back.q, q)) fail(`${page}?${query} -> #${h} -> ${back && back.page}?${back && back.q}`);
  if (Nav.hashOfHref(`${page}.html?${query}`) !== h) fail(`link ${page}.html?${query}`);
}

roundTrip("game", "");
roundTrip("game", "deal=random");
roundTrip("nearmiss", "");
roundTrip("stats", "");
// the language, at the end of any hash name (i18n.js)
for (const lang of ["it", "en"]) {
  roundTrip("game", `lang=${lang}`);
  roundTrip("game", `deal=random&lang=${lang}`);
  roundTrip("stats", `lang=${lang}`);
  roundTrip("nearmiss", `lang=${lang}`);
  roundTrip("basin", `cycle=2&reached=0&lang=${lang}`);
}
for (const b of ctx.window.CVC_BASINS) {
  roundTrip("basin", `cycle=${b.n}`);
  roundTrip("basin", `cycle=${b.n}&reached=0`);
  roundTrip("basin", `cycle=${b.n}&state=${b.states.length - 1}&reached=0`);
  for (const [L, F] of b.states) {
    if (L.length !== 20) continue;
    roundTrip("game", `deal=${L}${F}`);
    roundTrip("game", `deal=${L}${F}&rule=must`);
    roundTrip("basin", `cycle=${b.n}&deal=${L}${F}`);
    roundTrip("nearmiss", `deal=${L}${F}`);
    const sw = `${F}${L}`;  // any other deal will do for vs
    roundTrip("game", `deal=${L}${F}&vs=${sw}`);
    roundTrip("game", `deal=${L}${F}&vs=${sw}&rule=must`);
    roundTrip("game", `deal=${L}${F}&vs=${sw}&rule=must&lang=it`);
    roundTrip("basin", `cycle=${b.n}&deal=${L}${F}&lang=it`);
    roundTrip("nearmiss", `deal=${L}${F}&lang=en`);
  }
}
// Links in the pages: every href to one of the pages maps to a hash; others are left alone.
for (const f of ["index.html", "game.html", "basin.html", "nearmiss.html", "stats.html", "game.js", "basin.js", "nearmiss.js", "stats.js"]) {
  for (const [, href] of readFileSync(path.join(site, f), "utf8").matchAll(/href="([^"$]+)"/g)) {
    const h = Nav.hashOfHref(href);
    const ours = /^(index|game|basin|nearmiss|stats)\.html/.test(href);
    if (ours !== (h !== null)) fail(`${f}: link ${href} -> ${h}`);
    if (h) { const r = Nav.fromHash("#" + h); if (!r || Nav.toHash(r.page, r.q) !== h) fail(`${f}: link ${href} -> #${h} does not round-trip`); }
  }
}
if (Nav.hashOfHref("https://example.org/game.html") !== null || Nav.hashOfHref("#cycles-card") !== null) fail("outside links");
if (Nav.fromHash("#cycles-card") !== null || Nav.fromHash("") !== null || Nav.fromHash("#it") !== null) fail("other hashes are not pages");
if (Nav.withLang("", "it") !== "it" || Nav.withLang("#game-random-en", "it") !== "game-random-it" || Nav.withLang("stats-it", null) !== "stats") fail("withLang");
console.log(`${n} states of the pages: ` + (bad ? `${bad} problems` : "hash names round-trip"));
process.exit(bad ? 1 : 0);
