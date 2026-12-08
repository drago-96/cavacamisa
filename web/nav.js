// nav.js - links between the pages and where each page keeps its state.
//
// Normally a page keeps its state in the query string (game.html?deal=...). When the site is
// published as a claude.ai artifact (./viz.py site --artifact), the address can only keep a plain
// #name, so index.html becomes a router: it shows the watcher and the basin pages in a frame and
// keeps their state in its own hash. Hash names:
//   #game  #game-<40 digits>  #game-random  (+ -must for the other end rule)
//   #basin-<n>  #basin-<n>-<40 digits>  #basin-<n>-s<state>  (+ -reached)
// A framed page reports its state to the router, and links between the pages go through it.
const CVCNav = (() => {
  "use strict";
  const W = typeof window !== "undefined" ? window : null;
  const framed = !!W && W.name === "cvc-view" && W.parent !== W;

  // Query parameters of a page -> hash name, and back.
  function toHash(page, q) {
    if (page === "game") {
      const d = q.get("deal") || "";
      return "game" + (/^[0-3]{40}$/.test(d) || d === "random" ? "-" + d : "") + (q.get("rule") === "must" ? "-must" : "");
    }
    if (page === "basin") {
      let h = "basin-" + (/^\d+$/.test(q.get("cycle") || "") ? q.get("cycle") : "1");
      const d = q.get("deal") || "";
      if (/^[0-3]{40}$/.test(d)) h += "-" + d;
      else if (/^\d+$/.test(q.get("state") || "")) h += "-s" + q.get("state");
      if (q.get("reached") === "1") h += "-reached";
      return h;
    }
    return "";
  }

  function fromHash(hash) {
    const parts = String(hash || "").replace(/^#/, "").split("-");
    const page = parts.shift();
    if (page !== "game" && page !== "basin") return null;
    const q = new URLSearchParams();
    if (page === "basin") q.set("cycle", /^\d+$/.test(parts[0] || "") ? parts.shift() : "1");
    for (const p of parts) {
      if (/^[0-3]{40}$/.test(p) || (page === "game" && p === "random")) q.set("deal", p);
      else if (p === "must" && page === "game") q.set("rule", "must");
      else if (p === "reached" && page === "basin") q.set("reached", "1");
      else if (/^s\d+$/.test(p) && page === "basin") q.set("state", p.slice(1));
    }
    return { page, q };
  }

  // The hash a link to one of the pages stands for ("" = the home page), or null for other links.
  function hashOfHref(href) {
    if (!href || href.startsWith("#") || /^[a-z][a-z0-9+.-]*:/i.test(href)) return null;
    const [path, query = ""] = href.split("#")[0].split("?");
    const m = path.match(/(?:^|\/)(index|game|basin)\.html$/);
    if (!m) return path === "" || path === "./" ? "" : null;
    return m[1] === "index" ? "" : toHash(m[1], new URLSearchParams(query));
  }

  // The page's state at load: from the hash if it names one, else from the query string.
  function params() {
    const h = fromHash(W.location.hash);
    return h ? h.q : new URLSearchParams(W.location.search);
  }

  // Record the page's current state: in the router's hash when framed, else in the query string.
  function report(page, q) {
    if (framed) {
      W.parent.postMessage({ cvc: "state", hash: toHash(page, q), title: W.document.title }, "*");
    } else {
      try { W.history.replaceState(null, "", "?" + q); } catch (e) { /* some browsers refuse on file:// */ }
    }
  }

  // A link to share the page's current state.
  function shareLink(page, q) {
    const url = W.CVC_DATA && W.CVC_DATA.site_url;
    return framed && url ? url + "#" + toHash(page, q) : W.location.href;
  }

  // Calls go(hash) instead of following plain clicks on links to the pages.
  function onLinks(go) {
    W.document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a || a.target) return;
      const h = hashOfHref(a.getAttribute("href"));
      if (h === null) return;
      e.preventDefault();
      go(h);
    });
  }

  if (framed) onLinks((hash) => W.parent.postMessage({ cvc: "go", hash }, "*"));
  return { framed, toHash, fromHash, hashOfHref, params, report, shareLink, onLinks };
})();

if (typeof module !== "undefined" && module.exports) module.exports = CVCNav;
