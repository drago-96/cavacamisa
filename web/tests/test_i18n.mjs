// Checks the two languages of the site (web/strings.js, web/i18n.js):
// - every key has an English and an Italian text of the same kind, and the functions give text;
// - every key the pages use (data-t, data-t-attr, data-t-title, t("...")) exists, and every key is used;
// - the Italian has no English words left;
// - the translated pages have no text in their HTML outside data-t, and drawn in Italian (on a tiny
//   DOM, with the site's data) show no English words;
// - which language a page picks (link, saved choice, browser), what links carry, number formats.
//   node web/tests/test_i18n.mjs SITE_DIR
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const { makeDocument } = require("./minidom.cjs");
const web = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
const site = process.argv[2];
const STR = require("../strings.js");
const TRANSLATED = ["index.html"];  // pages whose text is all in strings.js

let bad = 0, n = 0;
const fail = (msg) => { if (++bad <= 30) console.log("PROBLEM " + msg); };
const check = (ok, msg) => { n++; if (!ok) fail(msg); };

// English words that are not Italian ("infinite", "data" are, so they are not here).
const ENGLISH = /\b(the|of|and|with|from|this|that|which|every|each|games?|cards?|tricks?|deals?|cycles?|basins?|orbits?|constellations?|wins?|found|longest|watch|swaps?|positions?|search|period|random|other|hand|pile|lap)\b/i;
const visible = (html) => String(html).replace(/<code>[\s\S]*?<\/code>/g, " ").replace(/<[^>]+>/g, " ").replace(/&\w+;/g, " ");

// 1. Both languages, same kind; functions give text for any numbers.
function sample(v) {
  return new Proxy({}, { get: (_, k) => (k === "date" ? "2026-12-09" : v) });
}
const T = {};
for (const lang of ["en", "it"]) {
  const ctx = { console, URLSearchParams, URL, Date, Number, String, navigator: { languages: [lang] }, location: { search: "", hash: "" }, name: "" };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(readFileSync(path.join(web, "strings.js"), "utf8") + "\n" + readFileSync(path.join(web, "i18n.js"), "utf8")
    + "\nthis.I = CVCI18n;", ctx);
  T[lang] = ctx.I.t;
}
const render = (lang, key, a) => T[lang](key, a);
for (const [key, e] of Object.entries(STR)) {
  check(e.en !== undefined && e.it !== undefined, `${key}: missing ${e.en === undefined ? "en" : "it"}`);
  check(typeof e.en === typeof e.it, `${key}: en is a ${typeof e.en}, it a ${typeof e.it}`);
  check(Object.keys(e).every((l) => l === "en" || l === "it"), `${key}: other keys ${Object.keys(e)}`);
}
const I = {};
for (const lang of ["en", "it"]) {
  for (const [key, e] of Object.entries(STR)) {
    for (const v of typeof e[lang] === "function" ? [1, 7] : [0]) {
      let s;
      try { s = render(lang, key, sample(v)); } catch (err) { fail(`${lang} ${key}: ${err.message}`); continue; }
      check(typeof s === "string" && !/undefined|NaN|Invalid|\[object/.test(s), `${lang} ${key}: ${s}`);
      if (lang === "it") I[key] = (I[key] || "") + " " + s;
    }
  }
}
// 2. The Italian has no English words.
for (const [key, s] of Object.entries(I)) {
  const m = visible(s).match(ENGLISH);
  check(!m, `it ${key}: English word "${m && m[0]}" in ${visible(s).trim().slice(0, 120)}`);
}

// 3. Keys used by the pages <-> keys in strings.js.
const used = new Set();
for (const f of readdirSync(web).filter((f) => /\.(html|js)$/.test(f) && f !== "strings.js")) {
  const src = readFileSync(path.join(web, f), "utf8").replace(/^\s*\/\/.*$/gm, "");  // not in comments
  for (const [, k] of src.matchAll(/data-t(?:-title)?="([^"]+)"/g)) used.add(k);
  for (const [, v] of src.matchAll(/data-t-attr="([^"]+)"/g)) for (const [, k] of v.matchAll(/=\s*([\w.-]+)/g)) used.add(k);
  for (const [, k] of src.matchAll(/\bt\(\s*"([^"]+)"/g)) used.add(k);
}
for (const k of used) check(k in STR, `key ${k} is used but not in strings.js`);
for (const k of Object.keys(STR)) check(used.has(k), `key ${k} is in strings.js but not used`);

// 4. Translated pages: no text in the HTML outside data-t (their elements are empty there).
for (const f of TRANSLATED) {
  const html = readFileSync(path.join(web, f), "utf8").replace(/<head>[\s\S]*?<\/head>/, "")
    .replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
  for (const m of html.matchAll(/<(\w+)[^>]*\sdata-t="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)) check(!m[3].trim(), `${f}: data-t="${m[2]}" is not empty`);
  const words = (visible(html).match(/[A-Za-zÀ-ÿ]{2,}/g) || []).filter((w) => w.toLowerCase() !== "cavacamisa");
  check(!words.length, `${f}: text outside data-t: ${words.slice(0, 10).join(" ")}`);
}

// 5. The home page drawn in Italian, with the site's data.
function page(file, { hash = "", search = "" } = {}) {
  const document = makeDocument();
  const ctx = {
    document, console, URLSearchParams, URL, Math, JSON, Date, Number, String, Array, Object, Map, Set, setTimeout, clearTimeout,
    location: { hash, search, href: `file:///site/${file}${search}${hash}` }, history: { replaceState() {} },
    navigator: { languages: ["en-US"] }, name: "",
  };
  ctx.window = ctx;
  ctx.parent = ctx;
  vm.createContext(ctx);
  const run = (code, filename) => vm.runInContext(code, ctx, { filename });
  const html = readFileSync(path.join(site, file), "utf8");
  for (const [, src] of html.matchAll(/<script src="([^"]+)"/g)) {
    if (!src.startsWith("vendor/")) run(readFileSync(path.join(site, src), "utf8"), src);
  }
  for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) run(code, file);
  run("this.I = CVCI18n; this.N = CVCNav;", "x");
  const text = [...document.byId.values()].map((el) => (el.innerHTML || el.textContent)).join("\n");
  return { ctx, text, document };
}
{
  const { ctx, text } = page("index.html", { hash: "#it" });
  check(ctx.I.lang === "it", `index.html#it: language ${ctx.I.lang}`);
  check(ctx.document.documentElement.getAttribute("lang") === "it", "index.html#it: <html lang> not it");
  const m = visible(text).match(ENGLISH);
  check(!m, `index.html in Italian: English word "${m && m[0]}"`);
  check(/Orbita 1/.test(text) && /mescolate infinite in \d+ orbite/.test(text), "index.html in Italian: no orbit table or note");
  const en = page("index.html").text;
  check(/Orbit 1/.test(en) && /infinite deals in \d+ orbits/.test(en), "index.html in English: no orbit table or note");
}

// 6. Which language a page picks, and what links carry.
function langFor({ search = "", hash = "", langs = ["en-US"], saved = null }) {
  const ctx = {
    console, URLSearchParams, URL, Date, Number, String, name: "",
    location: { search, hash, href: `file:///site/game.html${search}${hash}` }, navigator: { languages: langs },
    localStorage: { getItem: () => saved, setItem() {} },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ["strings.js", "i18n.js", "nav.js"]) vm.runInContext(readFileSync(path.join(web, f), "utf8"), ctx);
  vm.runInContext("this.I = CVCI18n; this.N = CVCNav;", ctx);
  return ctx;
}
const D = "0030202030310000031000100200002000000010";
const cases = [
  [{}, "en", null], [{ langs: ["it-IT", "en"] }, "it", "it"], [{ langs: ["de-DE", "en-GB"] }, "en", null],
  [{ langs: ["fr", "it"] }, "it", "it"], [{ saved: "it" }, "it", "it"], [{ saved: "en", langs: ["it"] }, "en", null],
  [{ search: "?deal=" + D + "&lang=it" }, "it", "it"], [{ search: "?lang=en", langs: ["it"], saved: "it" }, "en", "en"],
  [{ hash: "#game-" + D + "-it" }, "it", "it"], [{ hash: "#it" }, "it", "it"], [{ hash: "#stats-en", saved: "it" }, "en", "en"],
  [{ search: "?lang=xx" }, "en", null],
];
for (const [opts, want, carry] of cases) {
  const c = langFor(opts);
  check(c.I.lang === want && c.I.inLinks() === carry, `${JSON.stringify(opts)}: ${c.I.lang}, links carry ${c.I.inLinks()} (want ${want}, ${carry})`);
}
{
  const it = langFor({ langs: ["it"] }), en = langFor({});
  check(it.N.hrefWithLang(`game.html?deal=${D}`) === `game.html?deal=${D}&lang=it`, `link with lang: ${it.N.hrefWithLang(`game.html?deal=${D}`)}`);
  check(it.N.hrefWithLang("index.html#cycles-card") === "index.html?lang=it#cycles-card", "home link with lang");
  check(it.N.hrefWithLang("https://example.org/game.html") === "https://example.org/game.html" && it.N.hrefWithLang("#cycles-card") === "#cycles-card", "other links keep");
  check(en.N.hrefWithLang(`game.html?deal=${D}`) === `game.html?deal=${D}`, "English links stay plain");
  check(it.N.withLang("") === "it" && it.N.withLang("game-" + D + "-en") === "game-" + D + "-it" && en.N.withLang("stats") === "stats", "hash names with lang");
  check(it.I.num(4662) === "4.662" && it.I.num(49.687, 2) === "49,69" && en.I.num(4662) === "4,662" && en.I.num(0.5, 1) === "0.5", "numbers");
  check(it.I.date("2026-12-09") === "9 dicembre 2026" && en.I.date("2026-12-09") === "December 9, 2026", `dates: ${it.I.date("2026-12-09")}, ${en.I.date("2026-12-09")}`);
  check(it.I.pl(1, "carta", "carte") === "1 carta" && it.I.pl(1000, "carta", "carte") === "1.000 carte", "plurals");
}

console.log(`${Object.keys(STR).length} keys, ${n} checks: ` + (bad ? `${bad} problems` : "both languages complete"));
process.exit(bad ? 1 : 0);
