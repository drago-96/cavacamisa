// Checks the two languages of the site (web/strings.js, web/i18n.js):
// - every key has an English and an Italian text of the same kind, and the functions give text;
// - every key the pages use (data-t, data-t-attr, data-t-title, t("...")) exists, and every key is used;
// - the Italian has no English words left;
// - the translated pages have no text in their HTML outside data-t, and drawn in Italian (on a tiny
//   DOM, with the site's data) show no English words;
// - which language a page picks (link, saved choice, browser), what links carry, number formats.
//   node web/tests/test_i18n.mjs SITE_DIR
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const { makeDocument } = require("./minidom.cjs");
const web = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
const site = process.argv[2];
const STR = require("../strings.js");
const TRANSLATED = ["index.html", "game.html", "basin.html", "nearmiss.html", "stats.html"];  // pages whose text is all in strings.js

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
    for (const v of typeof e[lang] === "function" ? [0, 1, 2] : [0]) {  // none, one and many (some take a count of a kind: 0-4)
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

// 4b. Their scripts: no English phrase in a string outside strings.js. A phrase: words with spaces between them and
// an English one; tags, ${...} parts, URLs, selectors and console messages are not text.
function literals(src) {  // the strings of a script: "..", '..', and each template's text parts joined (a small lexer)
  const out = [], tpl = [];  // tpl: the open templates, {parts, depth} (depth: braces open in the current ${...})
  let i = 0, prev = "";      // prev: the last code character, to tell a regex from a division
  const str = (q) => { let s = ""; for (i++; i < src.length && src[i] !== q; i++) s += src[i] === "\\" ? src[++i] : src[i]; i++; return s; };
  const quasi = (t) => {     // reads template text up to ` or ${
    let s = "";
    for (; i < src.length; i++) {
      if (src[i] === "\\") { s += src[++i]; continue; }
      if (src[i] === "`") { i++; t.parts.push(s); out.push(t.parts.join(" ")); tpl.pop(); prev = ")"; return; }
      if (src[i] === "$" && src[i + 1] === "{") { i += 2; t.parts.push(s); t.depth = 0; prev = "("; return; }
      s += src[i];
    }
  };
  while (i < src.length) {
    const c = src[i];
    if (c === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); if (i < 0) break; continue; }
    if (c === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i) + 2; continue; }
    if (c === "/" && (!prev || "(,=:[!&|?{};+-*%<>~^".includes(prev) || /\b(return|typeof)\s*$/.test(src.slice(Math.max(0, i - 8), i)))) {
      let cls = false;  // a regex literal: skip it
      for (i++; i < src.length && (cls || src[i] !== "/"); i++) { if (src[i] === "\\") i++; else if (src[i] === "[") cls = true; else if (src[i] === "]") cls = false; }
      i++; prev = ")"; continue;
    }
    if (c === '"' || c === "'") { out.push(str(c)); prev = ")"; continue; }
    if (c === "`") { const t = { parts: [], depth: 0 }; tpl.push(t); i++; quasi(t); continue; }
    if (tpl.length && c === "{") tpl[tpl.length - 1].depth++;
    if (tpl.length && c === "}" && tpl[tpl.length - 1].depth-- === 0) { i++; quasi(tpl[tpl.length - 1]); continue; }
    if (!/\s/.test(c)) prev = /[\w$]/.test(c) ? "a" : c;
    i++;
  }
  return out;
}
const scripts = {};
for (const f of TRANSLATED) {
  const js = f.replace(".html", ".js");
  if (existsSync(path.join(web, js))) scripts[js] = readFileSync(path.join(web, js), "utf8");
  scripts[f] = [...readFileSync(path.join(web, f), "utf8").matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("\n");
}
for (const f of ["i18n.js", "nav.js"]) scripts[f] = readFileSync(path.join(web, f), "utf8");
for (const [f, src] of Object.entries(scripts)) {
  for (const lit of literals(src.replace(/console\.(warn|log|error)\((?:[^()]|\([^()]*\))*\)/g, ""))) {
    const text = lit.replace(/<[^>]*>/g, " ").replace(/\S*(\.html|[?&=#]|\.[\w-]+\s*\{)\S*/g, " ").replace(/^[\s.#\w-]*\s[.#][\w-]+.*$/, " ");
    const m = /\w\s+\w/.test(text) && text.match(ENGLISH);
    check(!m, `${f}: English word "${m && m[0]}" in a string: ${text.trim().replace(/\s+/g, " ").slice(0, 100)}`);
  }
}
// The lexer itself, on a few cases.
const lx = literals("a = `x ${b ? `in ${c}` : {d: 1}.d} y` / 2; r = /\"[`]/g; s = 'p\\'q'; // \"not\"\n t = \"u v\"");
check(JSON.stringify(lx) === JSON.stringify(["in  ", "x   y", "p'q", "u v"]), `literals(): ${JSON.stringify(lx)}`);

// 5. The home page and the orbit catalog (basin.html, drawn without D3) in Italian, with the site's data.
function page(file, { hash = "", search = "" } = {}) {
  const document = makeDocument();
  const ctx = {
    document, console, URLSearchParams, URL, Math, JSON, Date, Number, String, Array, Object, Map, Set, setTimeout, clearTimeout,
    location: { hash, search, href: `file:///site/${file}${search}${hash}` }, history: { replaceState() {} },
    navigator: { languages: ["en-US"] }, name: "", matchMedia: () => ({ matches: false, addEventListener() {} }),
  };
  ctx.window = ctx;
  ctx.parent = ctx;
  vm.createContext(ctx);
  const run = (code, filename) => vm.runInContext(code, ctx, { filename });
  const html = readFileSync(path.join(site, file), "utf8");
  for (const [, src] of html.matchAll(/<script src="([^"]+)"/g)) {
    if (!/^(vendor\/|https?:)/.test(src)) run(readFileSync(path.join(site, src), "utf8"), src);  // no D3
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
  const run = ctx.window.CVC_DATA && ctx.window.CVC_DATA.run, done = !!run && run.fraction === 1;
  check(/ott 2016/.test(text) && (!done || /mila miliardi/.test(text) && /dic 2026/.test(text)), "index.html in Italian: no timeline or results");
  const en = page("index.html").text;
  check(/Oct 2016/.test(en) && (!done || /trillion/.test(en) && /Dec 2026/.test(en)), "index.html in English: no timeline or results");
}
{
  const { ctx, text } = page("basin.html", { hash: "#basin-1-it" });
  check(ctx.I.lang === "it", `basin.html#basin-1-it: language ${ctx.I.lang}`);
  const m = visible(text).match(ENGLISH);
  check(!m, `basin.html catalog in Italian: English word "${m && m[0]}"`);
  check(/Orbita 1/.test(text) && /\d+ configurazioni( infinite)?\s+in \d+ orbite/.test(text), "basin.html in Italian: no orbit table or note");
  const en = page("basin.html").text;
  check(/Orbit 1/.test(en) && /\d+ (infinite )?deals\s+in \d+ orbits/.test(en), "basin.html in English: no orbit table or note");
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
  const art = [["al", "80,1", "all'80,1"], ["al", "40,3", "al 40,3"], ["il", "0,33", "lo 0,33"], ["il", "1", "l'1"], ["il", "11,5", "l'11,5"],
    ["il", "110", "il 110"], ["il", "1.104", "il 1.104"], ["il", "8.000", "l'8.000"], ["il", "8 dicembre 2026", "l'8 dicembre 2026"],
    ["della", "8ª", "dell'8ª"], ["della", "1ª", "della 1ª"], ["la", "11ª", "l'11ª"], ["Il", "<b>8", "L'<b>8"], ["Il", "<b>64", "Il <b>64"]];
  for (const [w, x, want] of art) check(it.I.formats.art(w, x) === want, `art("${w}", "${x}") = ${it.I.formats.art(w, x)}, not ${want}`);
  check(it.I.pl(1, "carta", "carte") === "1 carta" && it.I.pl(1000, "carta", "carte") === "1.000 carte", "plurals");
}

console.log(`${Object.keys(STR).length} keys, ${n} checks: ` + (bad ? `${bad} problems` : "both languages complete"));
process.exit(bad ? 1 : 0);
