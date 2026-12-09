// i18n.js - the site in English and Italian (the texts are in strings.js, loaded before this).
//
// The language of a page: the one its link asks for (?lang=it, or an "it"/"en" part of the #hash
// name: #it, #game-<deal>-it), else the one chosen before with the EN/IT switch (localStorage),
// else the browser's (Italian browsers get Italian), else English. Links between the pages carry
// it (nav.js) when a link asked for it, the switch chose it, or it is Italian.
// In the HTML: data-t="key" fills an element (the text may hold HTML), data-t-attr="title=key;..."
// sets attributes, <body data-t-title="key"> names the page. In code: CVCI18n.t("key", args).
const CVCI18n = (() => {
  "use strict";
  const W = typeof window !== "undefined" ? window : null;
  const LANGS = ["en", "it"], LOCALE = { en: "en-US", it: "it-IT" }, NAME = { en: "English", it: "Italiano" };
  const STORE = "cvc-lang";
  /* global CVC_STRINGS */
  const STR = typeof CVC_STRINGS !== "undefined" ? CVC_STRINGS : typeof require === "function" ? require("./strings.js") : {};
  const isLang = (l) => LANGS.includes(l);
  const framed = !!W && W.name === "cvc-view" && W.parent !== W;

  // The language a #hash name asks for ("it" in #game-<deal>-it), or null.
  const ofHash = (h) => String(h || "").replace(/^#/, "").split("-").find(isLang) || null;
  function asked() {
    if (!W || !W.location) return null;
    const q = new URLSearchParams(W.location.search || "").get("lang");
    return isLang(q) ? q : ofHash(W.location.hash);
  }
  function saved() {
    try { const l = W.localStorage.getItem(STORE); return isLang(l) ? l : null; } catch (e) { return null; }
  }
  function browser() {
    const n = W && W.navigator;
    for (const l of (n && (n.languages || [n.language])) || []) {
      const b = String(l || "").slice(0, 2).toLowerCase();
      if (isLang(b)) return b;
    }
    return null;
  }
  let chosen = asked();  // asked for by the link or chosen with the switch: links keep it
  let lang = chosen || (W && (saved() || browser())) || "en";

  // Numbers, plurals and dates in the language of the page.
  const F = {
    num: (x, d = 0) => Number(x).toLocaleString(LOCALE[lang], { useGrouping: "always", minimumFractionDigits: d, maximumFractionDigits: d }),
    dec: (x, max) => Number(x).toLocaleString(LOCALE[lang], { useGrouping: "always", maximumFractionDigits: max }),  // at most max decimals
    sig: (x, n) => Number(x).toLocaleString(LOCALE[lang], { useGrouping: "always", maximumSignificantDigits: n }),
    pl: (n, one, many) => `${F.num(n)} ${n === 1 ? one : many}`,
    // 3rd / 3ª (feminine: carta, posizione)
    ord: (k) => (lang === "it" ? `${k}ª` : k + ((k % 100 >= 11 && k % 100 <= 13) ? "th" : ["th", "st", "nd", "rd"][k % 10] || "th")),
    // "a, b and c" / "a, b e c"
    and: (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${lang === "it" ? "e" : "and"} ${xs[xs.length - 1]}`),
    date: (iso) => {
      const [y, m, d] = String(iso).split("-").map(Number);
      return new Date(y, m - 1, d).toLocaleDateString(LOCALE[lang], { day: "numeric", month: "long", year: "numeric" });
    },
    // An Italian article before a number as it is written (s, tags allowed), chosen by how the number is read:
    // art("al", "80,1") = "all'80,1", art("il", "0,33") = "lo 0,33", art("della", "8ª") = "dell'8ª", art("Il", "64") = "Il 64".
    art: (w, s) => {
      const lead = (String(s).replace(/<[^>]*>/g, "").match(/^[\d.]+/) || ["1"])[0].replace(/\./g, "");
      let g = +lead, big = 0;
      while (g >= 1000) { g = Math.floor(g / 1000); big++; }
      // 0 = consonant (il), 1 = vowel (l'): uno, otto, undici, ottanta-, ottocento- (not prima, mille), 2 = zero (lo)
      const k = g === 0 ? 2 : g === 1 ? +(big !== 1 && !/ª/.test(s)) : +(g === 8 || g === 11 || (g >= 80 && g < 90) || (g >= 800 && g < 900));
      const lower = w.toLowerCase(), m = ARTICLE[lower] ? ARTICLE[lower][k] : w + " ";
      return (w[0] !== lower[0] ? m[0].toUpperCase() + m.slice(1) : m) + s;
    },
  };
  const ARTICLE = {  // [before a consonant, a vowel, z]
    il: ["il ", "l'", "lo "], al: ["al ", "all'", "allo "], del: ["del ", "dell'", "dello "], dal: ["dal ", "dall'", "dallo "],
    nel: ["nel ", "nell'", "nello "], sul: ["sul ", "sull'", "sullo "],
    la: ["la ", "l'", "la "], della: ["della ", "dell'", "della "], alla: ["alla ", "all'", "alla "], dalla: ["dalla ", "dall'", "dalla "],
  };

  // The text of a key in the language of the page (English if the language lacks it).
  function t(key, a) {
    const e = STR[key];
    if (!e) return key;
    const v = e[lang] !== undefined ? e[lang] : e.en;
    return typeof v === "function" ? v(a || {}, F) : v;
  }

  // Fills the data-t elements and attributes, the page title and the EN/IT switch.
  function apply(root) {
    const doc = W.document;
    root = root || doc;
    doc.documentElement.setAttribute("lang", lang);
    for (const el of root.querySelectorAll("[data-t]")) el.innerHTML = t(el.getAttribute("data-t"));
    for (const el of root.querySelectorAll("[data-t-attr]")) {
      for (const pair of el.getAttribute("data-t-attr").split(";")) {
        const [attr, key] = pair.split("=").map((s) => s.trim());
        if (attr && key) el.setAttribute(attr, t(key));
      }
    }
    const title = doc.body && doc.body.getAttribute("data-t-title");
    if (title) doc.title = `${t(title)} · cavacamisa`;
    mountSwitch(doc);
  }

  function mountSwitch(doc) {
    const bar = doc.querySelector(".topbar");
    if (!bar) return;
    let box = bar.querySelector(".lang-switch");
    if (!box) {
      box = doc.createElement("div");
      box.className = "lang-switch";
      box.setAttribute("role", "group");
      box.innerHTML = LANGS.map((l) => `<button type="button" data-lang="${l}" lang="${l}" title="${NAME[l]}">${l.toUpperCase()}</button>`).join("");
      box.addEventListener("click", (e) => {
        const b = e.target.closest && e.target.closest("button[data-lang]");
        if (b) setLang(b.getAttribute("data-lang"));
      });
      bar.appendChild(box);
    }
    box.setAttribute("aria-label", t("lang.switch"));
    for (const b of box.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
  }

  // Switches the language in place, without reloading: the page redraws its own texts (the home page
  // does, see onSwitch; the router also follows the language of its #hash).
  function use(l) {
    if (!isLang(l)) return;
    lang = l;
    chosen = l;
  }
  let redraw = null;
  const onSwitch = (f) => { redraw = f; };

  // The EN/IT switch: remembered, then the page shows the language (reloaded with it in its address).
  function setLang(l) {
    if (!isLang(l) || l === lang) return;
    try { W.localStorage.setItem(STORE, l); } catch (e) { /* not kept: the links still carry it */ }
    if (redraw) { use(l); apply(); redraw(l); return; }
    if (framed) { W.parent.postMessage({ cvc: "lang", lang: l }, "*"); return; }  // the router reloads us
    const u = new URL(W.location.href);
    u.searchParams.set("lang", l);
    const h = u.hash.replace(/^#/, "").split("-").filter((p) => !isLang(p)).join("-");
    u.hash = h ? "#" + h : "";
    W.location.replace(u.href);
  }

  // The language links between the pages carry: the one asked for or chosen, else Italian if shown.
  const inLinks = () => chosen || (lang === "it" ? "it" : null);

  if (W && W.document && W.document.body) apply();
  return {
    LANGS, get lang() { return lang; }, t, apply, use, onSwitch, setLang, inLinks, ofHash,
    num: F.num, dec: F.dec, sig: F.sig, pl: F.pl, date: F.date, and: F.and, art: F.art, formats: F,
  };
})();

if (typeof module !== "undefined" && module.exports) module.exports = CVCI18n;
