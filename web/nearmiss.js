// nearmiss.js - near-misses (nearmiss.html): what swapping two cards of a deal does to its game.
// Without ?deal: the swap map of every infinite deal of data/basins.js (python3 -m cavacamisa.viz site), two
// deals linked when one swap of two cards turns one into the other. With ?deal=X: the 40 x 40
// matrix of X's 384 swaps, each game played here with cvc.js. Texts: strings.js, "nm." keys (a cycle
// is an orbit on the site, a basin a constellation).
//
// NearMissModel is pure (tested in node by web/tests/test_nearmiss.mjs); the rest draws it.

const NearMissModel = (() => {
  "use strict";
  const E = typeof CVC !== "undefined" ? CVC : require("./cvc.js");
  const cards = (s) => [...s].map(Number);

  // Where some positions are: all in A's hand, all in B's, or in both.
  const where = (ps) => (ps.every((p) => p < 20) ? "A" : ps.every((p) => p >= 20) ? "B" : "AB");

  // The swap graph of the infinite deals in the basin data. Returns {nodes, groups}:
  //   nodes: Map deal -> {deal, n (its cycle), edges: [{i, j, to}]} (to = the deal after swapping i, j)
  //   groups: the connected components, grouped by shape and cycles: [{shape ('single',
  //     'triangle', 'chain' or 'other'), cycles (distinct, sorted), comps}], linked groups first,
  //     then by smallest cycle. A comp is {deals (a chain in order), n (their cycles), edges:
  //     [[a, b, i, j]] (a, b index deals), positions (where its deals differ), values (the
  //     values there, sorted), where ('A', 'B' or 'AB')}; comps in a group by where, positions.
  function graph(basins) {
    const cycleOf = new Map();
    for (const b of basins) for (const [L, F] of b.states) if (L.length === 20) cycleOf.set(L + F, b.n);
    const nodes = new Map();
    for (const [deal, n] of cycleOf) {
      const edges = [];
      for (const s of E.swaps(cards(deal))) {
        const to = E.dealStr(s.deal);
        if (cycleOf.has(to)) edges.push({ i: s.i, j: s.j, to });
      }
      nodes.set(deal, { deal, n, edges });
    }
    const seen = new Set(), comps = [];
    for (const d of [...nodes.keys()].sort()) {
      if (seen.has(d)) continue;
      const list = [d];
      seen.add(d);
      for (let k = 0; k < list.length; k++) {
        for (const e of nodes.get(list[k]).edges) if (!seen.has(e.to)) { seen.add(e.to); list.push(e.to); }
      }
      comps.push(component(list.sort(), nodes));
    }
    const groups = new Map();
    for (const c of comps) {
      const key = c.shape + ":" + c.cycles.join(",");
      if (!groups.has(key)) groups.set(key, { shape: c.shape, cycles: c.cycles, comps: [] });
      groups.get(key).comps.push(c);
    }
    const W = { A: 0, B: 1, AB: 2 };
    for (const g of groups.values()) {
      g.comps.sort((a, b) => W[a.where] - W[b.where] || E.compareCards(a.positions, b.positions));
    }
    const linked = (g) => (g.shape === "single" ? 1 : 0);
    return { nodes, groups: [...groups.values()].sort((a, b) => linked(a) - linked(b) || a.cycles[0] - b.cycles[0]
      || a.cycles.length - b.cycles.length) };
  }

  function component(list, nodes) {
    const deg = new Map(list.map((d) => [d, nodes.get(d).edges.length]));
    const nEdges = list.reduce((s, d) => s + deg.get(d), 0) / 2;
    let shape = "other";
    if (list.length === 1) shape = "single";
    else if (list.length === 3 && nEdges === 3) shape = "triangle";
    else if (nEdges === list.length - 1 && list.every((d) => deg.get(d) <= 2)) shape = "chain";
    let deals = list;
    if (shape === "chain") {  // walk it from the end with the lower cycle (then the lower deal)
      const ends = list.filter((d) => deg.get(d) === 1)
        .sort((a, b) => nodes.get(a).n - nodes.get(b).n || (a < b ? -1 : 1));
      deals = [ends[0]];
      while (deals.length < list.length) {
        const last = deals[deals.length - 1], prev = deals[deals.length - 2];
        deals.push(nodes.get(last).edges.find((e) => e.to !== prev).to);
      }
    }
    const index = new Map(deals.map((d, k) => [d, k]));
    const edges = [];
    for (const d of deals) for (const e of nodes.get(d).edges) if (index.get(d) < index.get(e.to)) edges.push([index.get(d), index.get(e.to), e.i, e.j]);
    const positions = [];
    for (let p = 0; p < 40; p++) if (deals.some((d) => d[p] !== deals[0][p])) positions.push(p);
    const n = deals.map((d) => nodes.get(d).n);
    return { deals, n, edges, shape, cycles: [...new Set(n)].sort((a, b) => a - b), positions,
             values: positions.map((p) => +deals[0][p]).sort(), where: where(positions.length ? positions : [0]) };
  }

  // Every swap of a deal (array of 40 values) with the game after it: [{i, j, deal, str,
  // outcome, steps, captures, part, cycleId (loops only)}]. part: the card at which that game
  // first differs from the deal's own (0: never, as neither swapped card is ever played).
  function swapsOf(deal, rule = "empty") {
    const first = E.firstPlayed(deal, rule);
    return E.swaps(deal).map(({ i, j, deal: e }) => {
      const r = E.play(e, { rule });
      const fi = first[i], fj = first[j];
      const s = { i, j, deal: e, str: E.dealStr(e), outcome: r.outcome, steps: r.steps, captures: r.captures,
                  part: fi && fj ? Math.min(fi, fj) : Math.max(fi, fj) };
      if (r.outcome === "loop") s.cycleId = E.cycleId(E.cycleStates(r));
      return s;
    });
  }

  return { graph, swapsOf, where };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = NearMissModel;
} else {
  (() => {
    "use strict";
    const $ = (id) => document.getElementById(id);
    const { t, num: fmt, and } = CVCI18n;
    const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
    const DATA = window.CVC_DATA || { cycles: [], presets: [] };
    const BASINS = window.CVC_BASINS || [];
    const RULE = "empty";
    const NAME = ["A", "B"];
    const posName = (p) => t("nm.pos", { p: NAME[p < 20 ? 0 : 1], k: (p % 20) + 1 });
    const cycleById = (id) => DATA.cycles.find((c) => c.id === id);
    const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

    function message(html) {
      $("msg").innerHTML = html || "";
      $("msg").hidden = !html;
    }

    function miniHTML(deal, hits = []) {
      const row = (who, from) => `<div class="hand-row"><span class="who">${who}</span><span class="cards">${
        [...deal.slice(from, from + 20)].map((v, k) => `<i class="mini v${v}${hits.includes(from + k) ? " hit" : ""}"></i>`).join("")}</span></div>`;
      return row("A", 0) + row("B", 20);
    }

    function placeTip(tip, box, x, y) {
      tip.style.display = "block";
      let left = x + 14, top = y + 14;
      if (left + tip.offsetWidth > box.width) left = x - tip.offsetWidth - 14;
      if (top + tip.offsetHeight > box.height && y - tip.offsetHeight - 14 >= 0) top = y - tip.offsetHeight - 14;
      tip.style.left = Math.max(0, left) + "px";
      tip.style.top = Math.max(0, top) + "px";
    }

    // ------------------------------------------------------------ the map

    // "a 2 and two 3s"
    function valuesText(values) {
      const k = {};
      for (let v = 0; v <= 3; v++) k["k" + v] = values.filter((x) => x === v).length;
      return t("nm.values", k);
    }
    const factorial = (n) => (n <= 1 ? 1 : n * factorial(n - 1));
    function arrangements(values) {
      let w = factorial(values.length);
      for (let v = 0; v <= 3; v++) w /= factorial(values.filter((x) => x === v).length);
      return w;
    }
    const WHERE = { A: t("nm.where.A"), B: t("nm.where.B"), AB: t("nm.where.AB") };

    function groupText(g) {
      const deals = g.comps.reduce((s, c) => s + c.deals.length, 0);
      const orbits = t("nm.orbits", { k: g.cycles.length, list: and(g.cycles.map(String)) });
      const title = t("nm.group.title", { orbits, deals, comps: g.comps.length, shape: g.shape });
      if (g.shape === "single") return { title, sub: t("nm.group.single") };
      const size = g.comps[0].deals.length;
      const same = g.comps.every((c) => c.values.join() === g.comps[0].values.join() && c.deals.length === size);
      let sub = "";
      if (same) {
        const v = g.comps[0].values;
        sub = t("nm.group.same", { shape: g.shape, size, npos: v.length, values: valuesText(v), ways: arrangements(v) });
        if (g.shape === "chain") sub += t("nm.group.chain");
      }
      return { title, sub };
    }

    // One SVG per group: glyphs in rows (by where the positions are, for linked groups).
    function groupSVG(g, maxW) {
      const R = 6.5;
      const glyph = {
        triangle: { w: 50, h: 46, at: [[25, 9], [9, 37], [41, 37]] },
        chain: { w: 154, h: 50, at: [[16, 20], [77, 20], [138, 20]] },
        single: { w: 22, h: 22, at: [[11, 11]] },
      }[g.shape];
      const geo = (c) => {
        if (glyph && c.deals.length === glyph.at.length) return glyph;
        const n = c.deals.length, rad = Math.max(14, (n * 18) / (2 * Math.PI)), w = 2 * rad + 28;  // 'other'
        return { w, h: w, at: c.deals.map((_, k) => [w / 2 + rad * Math.sin((2 * Math.PI * k) / n), w / 2 - rad * Math.cos((2 * Math.PI * k) / n)]) };
      };
      const labelW = g.shape === "single" ? 0 : 92;
      const rows = [];
      for (const c of g.comps) {
        const key = g.shape === "single" ? "" : c.where;
        if (!rows.length || rows[rows.length - 1].key !== key) rows.push({ key, comps: [] });
        rows[rows.length - 1].comps.push(c);
      }
      // singles: in rows of even length
      const perRow = (n) => Math.ceil(n / Math.ceil(n / Math.max(1, Math.floor((maxW - labelW) / glyph.w))));
      const rowW = g.shape === "single" ? labelW + perRow(g.comps.length) * glyph.w : maxW;
      let y = 0, width = 0;
      const out = [];
      for (const row of rows) {
        let x = labelW, rowH = 0;
        out.push(row.key ? `<text class="row-label" x="0" y="${y + 24}">${WHERE[row.key]}</text>` : "");
        for (const c of row.comps) {
          const gl = geo(c);
          if (x + gl.w > rowW + 0.5 && x > labelW) { x = labelW; y += rowH; rowH = 0; }
          const at = gl.at.map(([px, py]) => [x + px, y + py]);
          for (const [a, b, i, j] of c.edges) {
            const [x1, y1] = at[a], [x2, y2] = at[b];
            out.push(`<line class="edge" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);
            if (g.shape !== "triangle") {
              const v = [+c.deals[a][i], +c.deals[a][j]].sort();
              out.push(`<text class="edge-label" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 6}">${v[0]}↔${v[1]}</text>`);
            }
          }
          c.deals.forEach((d, k) => {
            const [cx, cy] = at[k];
            out.push(`<a href="nearmiss.html?deal=${d}" data-deal="${d}" aria-label="${t("nm.dot.aria", { n: c.n[k], deal: d })}">`
              + `<circle class="dot" cx="${cx}" cy="${cy}" r="${R}"/></a>`);
            if (g.cycles.length > 1) out.push(`<text class="dot-label" x="${cx}" y="${cy + 19}">${c.n[k]}</text>`);
          });
          x += gl.w;
          rowH = Math.max(rowH, gl.h);
          width = Math.max(width, x);
        }
        y += rowH + (g.shape === "single" ? 0 : 6);
      }
      return `<svg width="${width}" height="${y + 4}" viewBox="0 -2 ${width} ${y + 4}">${out.join("")}</svg>`;
    }

    function showMap() {
      $("map-view").hidden = false;
      $("swap-feature").hidden = $("map-intro").hidden = false;
      if (!BASINS.length) {
        $("groups").innerHTML = t("nm.nodata");
        return;
      }
      const G = NearMissModel.graph(BASINS);
      const deals = G.nodes.size, nodes = [...G.nodes.values()];
      const inf = nodes.reduce((s, x) => s + x.edges.length, 0);
      const other = nodes.reduce((s, x) => s + x.edges.filter((e) => G.nodes.get(e.to).n !== x.n).length, 0);
      const swaps = nodes.reduce((s, x) => s + CVC.swaps([...x.deal].map(Number)).length, 0);
      $("answer").innerHTML = t("nm.answer", { pct: 100 * (swaps - inf) / swaps });
      const first = DATA.presets.find(p => p.kind === "start");
      if (first) {
        const cards = CVC.parseDeal(first.deal);
        const row = () => '<span class="sample">' + cards.slice(0, 7).map(v =>
          `<span class="tile v${v}">${v || ""}</span>`).join("") + "</span>";
        const before = row();
        [cards[0], cards[6]] = [cards[6], cards[0]];
        const diagram = $("diagram");
        diagram.href = `game.html?deal=${first.deal}&vs=${CVC.dealStr(cards)}`;
        diagram.innerHTML = `<b>${t("nm.before")}</b>${before}
          <svg viewBox="0 0 500 84" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <path d="M31 2C31 66 469 18 469 82M31 82C31 18 469 66 469 2" stroke-dasharray="6 4"/>
            <path d="M26 70L31 81L42 75M458 75L469 81L474 70"/>
          </svg>${row()}<b>${t("nm.after", { n: CVC.play(cards).steps })}</b>
          <span class="compare-link">${t("nm.example")}</span>`;
        diagram.hidden = false;
      }
      $("map-stats").innerHTML = `
        <div class="stats">
          <div class="stat"><div class="v">${fmt(deals)}</div><div class="k">${t("nm.stats.deals", { k: new Set(nodes.map((x) => x.n)).size })}</div></div>
          <div class="stat"><div class="v">${fmt(swaps)}</div><div class="k">${t("nm.stats.swaps")}</div></div>
          <div class="stat"><div class="v">${fmt(inf)}</div><div class="k">${t("nm.stats.inf")}</div></div>
          <div class="stat"><div class="v">${fmt(other)}</div><div class="k">${t("nm.stats.other")}</div></div>
        </div>
        <p class="note">${t("nm.stats.note", { inf, swaps, pct: (100 * inf) / swaps })}</p>`;
      const maxW = 600;
      $("groups").innerHTML = G.groups.map((g) => {
        const gt = groupText(g);
        return `<section class="card group"><h2>${gt.title}</h2><p class="sub">${gt.sub}</p>${groupSVG(g, maxW)}</section>`;
      }).join("");

      const tip = $("map-tip"), view = $("map-view");
      const hide = () => { tip.style.display = "none"; };
      view.addEventListener("pointerover", (e) => {
        const a = e.target.closest && e.target.closest("a[data-deal]");
        if (!a) return hide();
        const x = G.nodes.get(a.dataset.deal);
        const hits = [...new Set(x.edges.flatMap((e) => [e.i, e.j]))];
        tip.innerHTML = `<div class="t">${t("nm.tip.map.t", { n: x.n })}</div>${miniHTML(x.deal, hits)}
          <div class="f">${t("nm.tip.map.f", { k: x.edges.length, list: and(x.edges.map((e) => t("nm.orbit", { n: G.nodes.get(e.to).n }))) })}</div>`;
        const box = view.getBoundingClientRect(), r = a.getBoundingClientRect();
        placeTip(tip, box, r.left - box.left + r.width / 2, r.top - box.top + r.height / 2);
      });
      view.addEventListener("pointerout", (e) => {
        const to = e.relatedTarget;
        if (!to || !to.closest || !to.closest("a[data-deal]")) hide();
      });
      view.addEventListener("focusin", (e) => { if (e.target.matches("a[data-deal]")) e.target.dispatchEvent(new Event("pointerover", { bubbles: true })); });
      view.addEventListener("focusout", hide);
    }

    // ------------------------------------------------------------ one deal

    const MIN_LEN = 20, MAX_LEN = 2000;  // the length scale (log), clamped
    let D = null;  // the deal shown: {deal, str, own, sw, at (Map "i,j" -> swap), maxPart, colors}
    let mode = "length";
    let hover = null;
    const C = 14, GAP = 6, LEFT = 60, TOP = 60;
    const X = (i) => LEFT + i * C + (i >= 20 ? GAP : 0);
    const SIZE = X(39) + C + 4;
    const indexAt = (v) => {
      const k = v < X(20) ? Math.floor((v - LEFT) / C) : 20 + Math.floor((v - X(20)) / C);
      return k >= 0 && k < 40 && v >= X(k) && v < X(k) + C ? k : -1;
    };

    function hex2rgb(h) {
      h = h.replace("#", "");
      if (h.length === 3) h = [...h].map((c) => c + c).join("");
      return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
    }
    const lerp = (a, b, t) => "rgb(" + a.map((x, k) => Math.round(x + (b[k] - x) * t)).join(",") + ")";

    function palette() {
      return { lo: hex2rgb(css("--len-lo")), hi: hex2rgb(css("--len-hi")), loop: css("--loop"), A: css("--win-a"),
               B: css("--win-b"), hair: css("--hairline"), cards: [css("--v0"), css("--v1"), css("--v2"), css("--v3")] };
    }
    const lenT = (steps) => Math.max(0, Math.min(1, Math.log(steps / MIN_LEN) / Math.log(MAX_LEN / MIN_LEN)));

    function fill(s, P) {
      if (s.outcome === "loop") return P.loop;
      if (mode === "winner") return s.outcome === "A" ? P.A : P.B;
      if (mode === "part") return s.part ? lerp(P.lo, P.hi, D.maxPart > 1 ? (s.part - 1) / (D.maxPart - 1) : 1) : P.hair;
      return lerp(P.lo, P.hi, lenT(s.steps));
    }

    function drawMatrix() {
      const P = palette();
      const out = [];
      // the four blocks (A x A, A x B, ...): blank cells are pairs of equal cards
      for (const a of [0, 20]) for (const b of [0, 20]) out.push(`<rect class="bg" x="${X(b)}" y="${X(a)}" width="${20 * C}" height="${20 * C}"/>`);
      for (const s of D.sw) {
        const f = fill(s, P);
        for (const [r, c] of [[s.i, s.j], [s.j, s.i]]) {
          out.push(`<rect x="${X(c) + 0.5}" y="${X(r) + 0.5}" width="${C - 1}" height="${C - 1}" rx="1.5" fill="${f}"/>`);
          if (s.outcome === "loop") out.push(`<text class="inf" x="${X(c) + C / 2}" y="${X(r) + C / 2 + 3.5}">∞</text>`);
        }
      }
      // the deal along both axes, hand positions, hand names
      for (let p = 0; p < 40; p++) {
        const v = D.deal[p];
        out.push(`<rect x="${X(p) + 1}" y="${TOP - 19}" width="${C - 2}" height="16" rx="2" fill="${P.cards[v]}"/>`);
        out.push(`<rect x="${LEFT - 19}" y="${X(p) + 1}" width="16" height="${C - 2}" rx="2" fill="${P.cards[v]}"/>`);
        const k = (p % 20) + 1;
        if (k === 1 || k % 5 === 0) {
          out.push(`<text class="tick" x="${X(p) + C / 2}" y="${TOP - 23}" text-anchor="middle">${k}</text>`);
          out.push(`<text class="tick" x="${LEFT - 23}" y="${X(p) + C / 2 + 3}" text-anchor="end">${k}</text>`);
        }
      }
      for (const [h, p] of [["A", 0], ["B", 20]]) {
        out.push(`<text class="axis-label" x="${X(p) + 10 * C}" y="${TOP - 38}" text-anchor="middle">${t("nm.axis.top", { p: h })}</text>`);
        out.push(`<text class="axis-label" transform="translate(${LEFT - 44},${X(p) + 10 * C}) rotate(-90)" text-anchor="middle">${t("nm.axis.left", { p: h })}</text>`);
      }
      out.push('<g id="hover"></g>');
      $("msvg").setAttribute("viewBox", `0 0 ${SIZE} ${SIZE}`);
      $("msvg").innerHTML = out.join("");
      drawFoot(P);
    }

    function drawHover() {
      const g = $("hover");
      if (!g) return;
      if (!hover) { g.innerHTML = ""; return; }
      const { i, j } = hover;
      const band = (r) => `<rect class="cross" x="${LEFT - 1}" y="${X(r) - 0.5}" width="${SIZE - LEFT - 3}" height="${C + 1}"/>`;
      const col = (c) => `<rect class="cross" x="${X(c) - 0.5}" y="${TOP - 1}" width="${C + 1}" height="${SIZE - TOP - 3}"/>`;
      const cell = (r, c) => `<rect class="hl" x="${X(c)}" y="${X(r)}" width="${C}" height="${C}" rx="2"/>`;
      const chips = [i, j].map((p) => `<rect class="chip-hl" x="${X(p)}" y="${TOP - 20}" width="${C}" height="18" rx="2.5"/>`
        + `<rect class="chip-hl" x="${LEFT - 20}" y="${X(p)}" width="18" height="${C}" rx="2.5"/>`).join("");
      g.innerHTML = band(i) + col(j) + cell(i, j) + cell(j, i) + chips;
    }

    function outcomeText(s, long = false) {
      if (s.outcome === "loop") {
        const c = cycleById(s.cycleId);
        const own = D.own.outcome === "loop" && s.cycleId === D.ownId;
        return t("nm.out.loop", { n: c ? c.n : 0, own });
      }
      return t("nm.out.fin", { p: s.outcome, steps: s.steps, tricks: s.captures, long });
    }
    const swapText = (s) => `${posName(s.i)} (${D.deal[s.i]}) ↔ ${posName(s.j)} (${D.deal[s.j]})`;
    const compareHref = (s) => `game.html?deal=${D.str}&vs=${s.str}`;

    function partText(s) {
      if (!s.part) return t("nm.part.never");
      return t("nm.part", { card: s.part });
    }

    function showTip(e, s) {
      const tip = $("tip");
      const P = (p) => NAME[p < 20 ? 0 : 1], K = (p) => (p % 20) + 1;
      tip.innerHTML = `<div class="t">${t("nm.tip.swap", { p0: P(s.i), k0: K(s.i), v0: D.deal[s.i], p1: P(s.j), k1: K(s.j), v1: D.deal[s.j] })}</div>
        <div>${cap(outcomeText(s, true))}</div><div class="f">${partText(s)}</div>
        ${miniHTML(s.str, [s.i, s.j])}<div class="f">${t("nm.tip.click")}</div>`;
      const box = $("matrix").getBoundingClientRect();
      placeTip(tip, box, e.clientX - box.left, e.clientY - box.top);
    }

    function cellAt(e) {
      const svg = $("msvg"), pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const m = svg.getScreenCTM();
      if (!m) return null;
      const q = pt.matrixTransform(m.inverse());
      const r = indexAt(q.y), c = indexAt(q.x);
      if (r < 0 || c < 0) return null;
      return D.at.get(Math.min(r, c) + "," + Math.max(r, c)) ? { i: r, j: c, s: D.at.get(Math.min(r, c) + "," + Math.max(r, c)) } : null;
    }

    function rampSVG(P, ticks, pos, marks = []) {
      const w = 200, stops = [0, 0.25, 0.5, 0.75, 1].map((t) => `<stop offset="${t}" stop-color="${lerp(P.lo, P.hi, t)}"/>`).join("");
      return `<svg width="${w + 16}" height="34" aria-hidden="true"><defs><linearGradient id="lg">${stops}</linearGradient></defs>
        <rect x="8" y="4" width="${w}" height="10" rx="2" fill="url(#lg)"/>
        ${ticks.map((v) => `<line x1="${8 + pos(v) * w}" x2="${8 + pos(v) * w}" y1="14" y2="18" stroke="currentColor" opacity="0.5"/>
          <text x="${8 + pos(v) * w}" y="28" text-anchor="middle">${fmt(v)}</text>`).join("")}
        ${marks.map(([v]) => `<path d="M${8 + pos(v) * w - 4},0 L${8 + pos(v) * w + 4},0 L${8 + pos(v) * w},5 Z" fill="currentColor"/>`).join("")}
      </svg>`;
    }

    function drawFoot(P) {
      const n = { A: 0, B: 0, loop: 0 };
      for (const s of D.sw) n[s.outcome === "loop" ? "loop" : s.outcome]++;
      const loopKey = `<span class="key"><span class="sw" style="background:${P.loop}"></span>${t("nm.foot.inf", { n: n.loop })}</span>`;
      const blank = `<span class="key"><span class="sw" style="background:var(--page);box-shadow:inset 0 0 0 1px var(--hairline)"></span>${t("nm.foot.blank")}</span>`;
      let html;
      if (mode === "winner") {
        html = `<span class="key"><span class="sw" style="background:${P.A}"></span>${t("nm.foot.wins", { p: "A", n: n.A })}</span>
          <span class="key"><span class="sw" style="background:${P.B}"></span>${t("nm.foot.wins", { p: "B", n: n.B })}</span>${loopKey}${blank}`;
      } else if (mode === "part") {
        const ticks = [1, ...[10, 20, 30, 40, 50, 60, 80, 100].filter((v) => v < D.maxPart), D.maxPart].filter((v, k, a) => a.indexOf(v) === k);
        html = `<span class="ramp">${t("nm.foot.part")} ${rampSVG(P, ticks, (v) => (D.maxPart > 1 ? (v - 1) / (D.maxPart - 1) : 0))}</span>${loopKey}${blank}`;
      } else {
        const R = DATA.random;
        html = `<span class="ramp">${t("nm.foot.len")} ${rampSVG(P, [20, 50, 100, 200, 500, 1000, 2000], lenT, R ? [[R.median]] : [])}</span>
          ${R ? `<span class="key">${t("nm.foot.median", { m: R.median })}</span>` : ""}${loopKey}${blank}`;
      }
      $("mfoot").innerHTML = html;
    }

    function renderSide() {
      const own = D.own, c = own.outcome === "loop" ? cycleById(D.ownId) : null;
      const tiles = (from) => [...D.str.slice(from, from + 20)].map((v) => `<span class="tile v${v}">${v === "0" ? "" : v}</span>`).join("");
      let head, text;
      if (own.outcome === "loop") {
        head = t("nm.side.inf.h", { n: c ? c.n : 0 });
        text = t("nm.side.inf", { mu: own.muTricks, period: own.periodSteps, n: c ? c.n : 0 });
      } else {
        head = t("nm.side.fin.h");
        text = t("nm.side.fin", { p: own.outcome, steps: own.steps, tricks: own.captures });
      }
      $("about").innerHTML = `<h2>${head}</h2>
        <div class="deal-tiles"><div class="row"><span class="who">A</span>${tiles(0)}</div><div class="row"><span class="who">B</span>${tiles(20)}</div></div>
        <p class="note">${text}</p>
        <div class="actions"><a class="btn primary" href="game.html?deal=${D.str}">${t("basin.watch")}</a>
          ${c ? `<a class="btn" href="basin.html?cycle=${c.n}&deal=${D.str}">${t("nm.side.basin")}</a>` : ""}
          <a class="btn" href="nearmiss.html">${t("nm.stats.h")}</a></div>`;

      const fin = D.sw.filter((s) => s.outcome !== "loop"), inf = D.sw.filter((s) => s.outcome === "loop");
      const nA = fin.filter((s) => s.outcome === "A").length;
      const lens = fin.map((s) => s.steps).sort((a, b) => a - b);
      const median = lens.length ? (lens.length % 2 ? lens[(lens.length - 1) / 2] : (lens[lens.length / 2 - 1] + lens[lens.length / 2]) / 2) : 0;
      const R = DATA.random;
      const parts = D.sw.map((s) => s.part).filter((p) => p > 0);
      const same = inf.filter((s) => own.outcome === "loop" && s.cycleId === D.ownId).length;
      $("summary").innerHTML = `<h2>${t("nm.sum.h", { n: D.sw.length })}</h2>
        <div class="stats">
          <div class="stat"><div class="v">${fmt(inf.length)}</div><div class="k">${t("nm.sum.inf", { show: own.outcome === "loop" && inf.length > 0, same })}</div></div>
          <div class="stat"><div class="v">${fmt(fin.length)}</div><div class="k">${t("nm.sum.end", { a: nA, b: fin.length - nA })}</div></div>
          <div class="stat"><div class="v">${fmt(median)}</div><div class="k">${t("nm.sum.median")}</div></div>
          <div class="stat"><div class="v">${R ? fmt(R.median) : "–"}</div><div class="k">${t("nm.sum.random")}</div></div>
        </div>
        ${R && lens.length ? `<p class="note">${t("nm.sum.longer", { pct: Math.round((100 * lens.filter((v) => v > R.median).length) / lens.length), longest: lens[lens.length - 1] })}</p>` : ""}
        ${parts.length ? `<p class="note">${t("nm.sum.parts", { max: Math.max(...parts) })}</p>` : ""}`;

      const item = (s, res) => `<div class="item"><a class="what" href="${compareHref(s)}" title="${t("nm.item.title")}">${swapText(s)}</a><span class="res">${res}</span></div>`;
      $("inf-list").innerHTML = inf.length ? inf.map((s) => {
        const cc = cycleById(s.cycleId);
        return item(s, t("nm.inf.item", { n: cc ? cc.n : 0, href: `nearmiss.html?deal=${s.str}` }));
      }).join("") : `<div class="empty">${t("nm.inf.none")}</div>`;
      const longest = fin.slice().sort((a, b) => b.steps - a.steps).slice(0, 6);
      $("long-list").innerHTML = longest.length ? longest.map((s) => item(s, t("nm.long.item", { p: s.outcome, steps: s.steps }))).join("")
        : `<div class="empty">${t("nm.long.none")}</div>`;
    }

    function renderTable() {
      const rows = D.sw.slice().sort((a, b) => (b.outcome === "loop") - (a.outcome === "loop") || b.steps - a.steps || a.i - b.i || a.j - b.j);
      $("tbl").innerHTML = `<table><thead><tr><th>${t("nm.th.swapped")}</th><th>${t("nm.th.game")}</th><th class="num">${t("nm.th.cards")}</th>
        <th class="num">${t("nm.th.part")}</th><th></th></tr></thead><tbody>${rows.map((s) => `<tr><td>${swapText(s)}</td>
        <td>${s.outcome === "loop" ? outcomeText(s) : t("game.wins", { p: s.outcome })}</td><td class="num">${s.outcome === "loop" ? "∞" : fmt(s.steps)}</td>
        <td class="num">${s.part ? fmt(s.part) : t("nm.never")}</td><td><a href="${compareHref(s)}">${t("nm.compare")}</a></td></tr>`).join("")}</tbody></table>`;
    }

    function showDeal(deal) {
      $("deal-view").hidden = false;
      const str = CVC.dealStr(deal);
      const own = CVC.play(deal, { rule: RULE });
      const sw = NearMissModel.swapsOf(deal, RULE);
      D = { deal, str, own, sw, at: new Map(sw.map((s) => [s.i + "," + s.j, s])),
            maxPart: Math.max(1, ...sw.map((s) => s.part)), ownId: own.outcome === "loop" ? CVC.cycleId(CVC.cycleStates(own)) : null };
      $("title").hidden = false;
      $("title").textContent = t("nm.title.deal");
      document.title = `${t("nav.nearmiss")} · cavacamisa`;
      $("deal").value = str.slice(0, 20) + " | " + str.slice(20);
      drawMatrix();
      renderSide();
      if ($("table-view").open) renderTable();
      CVCNav.report("nearmiss", new URLSearchParams({ deal: str }));
    }

    function init() {
      $("find").addEventListener("submit", (e) => {
        e.preventDefault();
        try {
          CVCNav.open(`nearmiss.html?deal=${CVC.dealStr(CVC.parseDeal($("deal").value))}`);
        } catch (err) {
          message(t("deal.invalid"));
        }
      });
      document.querySelectorAll('input[name="mode"]').forEach((el) => el.addEventListener("change", () => {
        mode = el.value;
        if (D) { drawMatrix(); drawHover(); }
      }));
      $("table-view").addEventListener("toggle", () => { if ($("table-view").open && D) renderTable(); });
      const svg = $("msvg");
      svg.addEventListener("pointermove", (e) => {
        const h = D && cellAt(e);
        if (!h) { if (hover) { hover = null; drawHover(); } $("tip").style.display = "none"; return; }
        if (!hover || hover.i !== h.i || hover.j !== h.j) { hover = h; drawHover(); }
        showTip(e, h.s);
      });
      svg.addEventListener("pointerleave", () => { hover = null; drawHover(); $("tip").style.display = "none"; });
      svg.addEventListener("click", (e) => {
        const h = D && cellAt(e);
        if (h) CVCNav.open(compareHref(h.s));
      });
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (D) { drawMatrix(); drawHover(); } });

      const q = CVCNav.params();
      const d = q.get("deal");
      if (d) {
        let deal = null;
        try { deal = CVC.parseDeal(d); } catch (err) { message(t("nm.badaddr")); }
        if (deal) { showDeal(deal); return; }
      }
      showMap();
      CVCNav.report("nearmiss", new URLSearchParams());
    }

    init();
  })();
}
