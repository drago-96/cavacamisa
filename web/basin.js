// basin.js - the basin explorer (basin.html; on the site a basin is a constellation, a cycle an orbit;
// texts in strings.js, "basin." keys). Data: data/basins.js (./viz.py site): for each
// cycle, every boundary state (two hands, empty pile) whose game ends in it, as
// [leader's hand, follower's hand, next, dist]; the cycle's own states come first, in order.
//
// BasinModel.build is the layout, a pure function (tested in node by web/tests/test_basins.mjs);
// the rest draws it with D3.

const BasinModel = (() => {
  "use strict";
  // A radial tree: the cycle's states on the inner ring in playing order (clockwise from the
  // top), every other state on the ring of its distance, as a child of the state it leads to.
  // Returns {P, S, nodes, maxDist}: S[i] = {i, L, F, next, dist, deal, onCycle, reached, node},
  // node.angle in [0, 2 pi), node.value = deals in its subtree (itself included). A position is
  // reached if some game passes through it: it is on the cycle, a deal, or downstream of a deal
  // (a position with no predecessor that is not a deal can never occur in a game).
  function build(b, d3) {
    const P = b.period_tricks;
    const S = b.states.map(([L, F, next, dist], i) =>
      ({ i, L, F, next, dist, deal: L.length === 20, onCycle: i < P, kids: [] }));
    for (const s of S) if (!s.onCycle) S[s.next].kids.push(s);
    const h = d3.hierarchy({ i: -1, kids: S.slice(0, P) }, (d) => d.kids);
    h.sum((d) => (d.deal ? 1 : 0));
    d3.tree().nodeSize([1, 1]).separation((a, c) => (a.parent === c.parent ? 1 : 1.7) / Math.max(1, a.depth))(h);
    const nodes = h.descendants().slice(1);  // without the virtual root
    let x0 = Infinity, x1 = -Infinity;
    for (const n of nodes) { x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); }
    const span = x1 - x0 + 1.2;  // + a gap where the circle closes
    const anyDeal = h.value > 0;
    for (const n of nodes) {
      n.angle = ((n.x - x0) / span) * 2 * Math.PI;
      const s = S[n.data.i];
      s.node = n;
      s.reached = s.onCycle ? anyDeal : n.value > 0;
    }
    return { P, S, nodes, maxDist: Math.max(...S.map((s) => s.dist)) };
  }
  return { build };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = BasinModel;
} else {
  (() => {
    "use strict";
    const $ = (id) => document.getElementById(id);
    const { t, num: fmt } = CVCI18n;
    const d3 = window.d3, BASINS = window.CVC_BASINS;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const VB = 1000;            // chart coordinates: the viewBox is -VB/2 .. VB/2, centre at 0
    const RMAX = VB / 2 - 16;

    // The catalog of every orbit, above the drawing (it needs only data/summary.js); cur = the orbit drawn.
    function renderCatalog(cur) {
      const D = window.CVC_DATA, C = D && D.cycles;
      $("catalog-card").hidden = !C;
      if (!C) return;
      const run = D.run, done = !!run && run.fraction === 1;
      const rows = C.map((c) => {
        const p = D.presets.find((x) => x.kind === "cycle" && x.n === c.n);
        return `<tr data-n="${c.n}"${c.n === cur ? ' class="on" aria-current="true"' : ""}>
          <td><button type="button" class="pick" data-n="${c.n}" title="${t("basin.cat.pick")}">${t("basin.orbit", { n: c.n })}</button>${
            c.known ? "" : `<span class="new">${t("basin.cat.new")}</span>`}</td>
          <td class="num">${fmt(c.period_steps)}</td><td class="num">${fmt(c.period_tricks)}</td>
          <td>${c.swapped ? t("basin.cat.yes") : t("basin.cat.no")}</td><td class="num">${fmt(c.deals)}</td><td class="num">${fmt(c.states)}</td>
          <td class="num">${c.max_dist === undefined ? "" : fmt(c.max_dist)}</td>
          <td>${p ? `<a href="game.html?deal=${p.deal}">${t("basin.cat.watch")}</a>` : ""}</td></tr>`;
      }).join("");
      $("catalog-h").textContent = t("basin.cat.h", { k: C.length });
      $("catalog").innerHTML = `<table>
        <thead><tr><th>${t("basin.cat.th.orbit")}</th><th class="num">${t("basin.cat.th.pcards")}</th><th class="num">${t("basin.cat.th.ptricks")}</th>
          <th>${t("basin.cat.th.swap")}</th><th class="num">${t("basin.cat.th.deals")}</th><th class="num">${t("basin.cat.th.states")}</th>
          <th class="num">${t("basin.cat.th.far")}</th><th></th></tr></thead>
        <tbody>${rows}</tbody></table>`;
      let note = t("basin.cat.note", { deals: C.reduce((s, c) => s + c.deals, 0), cycles: C.length, done });
      if (run && !done) note += t("basin.cat.noterun", { pct: 100 * run.fraction });
      $("catalog-note").textContent = note;
    }
    renderCatalog(+(CVCNav.params().get("cycle") || 1));

    if (!d3 || !BASINS) {
      $("about").innerHTML = !d3 ? t("basin.nod3") : t("basin.nodata");
      return;
    }

    let B = null, M = null, sel = null, k = 1, color = null, hoverI = -1;
    let R0 = 0, DR = 0;
    const pos = [];
    let delaunay = null;

    const svg = d3.select("#svg").attr("viewBox", [-VB / 2, -VB / 2, VB, VB]);
    const g = svg.append("g");
    const gRing = g.append("g"), gLinks = g.append("g"), gNodes = g.append("g"), gPath = g.append("g"), gTop = g.append("g");
    const zoom = d3.zoom().scaleExtent([0.7, 24]).on("zoom", (e) => {
      g.attr("transform", e.transform);
      if (e.transform.k !== k) { k = e.transform.k; resizeMarks(); }
      hideTip();
    });
    svg.call(zoom).on("dblclick.zoom", null);

    // ------------------------------------------------------------ layout and drawing

    const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const nodeR = (s) => (s.deal ? 7 : s.onCycle ? 4.8 : 3.4) / Math.sqrt(k);
    const link = d3.linkRadial().angle((n) => n.angle).radius((n) => n.radius);
    const linkPath = (s) => link({ source: M.S[s.next].node, target: s.node });

    function layout() {
      R0 = RMAX * (M.maxDist >= 6 ? 0.26 : 0.34);
      DR = (RMAX - R0) / Math.max(1, M.maxDist);
      for (const s of M.S) {
        const n = s.node;
        n.radius = R0 + s.dist * DR;
        pos[s.i] = [n.radius * Math.sin(n.angle), -n.radius * Math.cos(n.angle)];
      }
      delaunay = d3.Delaunay.from(M.S, (s) => pos[s.i][0], (s) => pos[s.i][1]);
    }

    function draw() {
      color = d3.scaleSequential(d3.interpolateLab(css("--seq-lo"), css("--seq-hi"))).domain([1, 39]);
      gRing.selectAll("*").remove();
      gRing.append("circle").attr("class", "ring").attr("r", R0);
      const chev = [];
      for (let j = 0; j < 16; j++) {
        const a = ((j + 0.5) / 16) * 2 * Math.PI, cx = R0 * Math.sin(a), cy = -R0 * Math.cos(a);
        const tx = Math.cos(a), ty = Math.sin(a);  // clockwise tangent
        chev.push(`M${cx + 7 * tx},${cy + 7 * ty}L${cx - 5 * tx + 5 * ty},${cy - 5 * ty - 5 * tx}L${cx - 5 * tx - 5 * ty},${cy - 5 * ty + 5 * tx}Z`);
      }
      gRing.append("path").attr("class", "chev").attr("d", chev.join(""));
      gRing.append("text").attr("class", "center-n").attr("y", -8).text(t("basin.orbit", { n: B.n }));
      gRing.append("text").attr("class", "center-t").attr("y", 18).text(t("basin.center.len", { tricks: B.period_tricks, cards: B.period_steps }));
      gRing.append("text").attr("class", "center-t").attr("y", 40).text(B.swapped ? t("basin.center.swap") : t("basin.center.forever"));

      gLinks.selectAll("path").data(M.S.filter((s) => !s.onCycle)).join("path")
        .attr("class", (s) => "link" + (s.reached ? "" : " unreached")).attr("d", linkPath);
      const order = M.S.slice().sort((a, b) => a.deal - b.deal);  // deals on top
      gNodes.selectAll("circle").data(order, (s) => s.i).join("circle").order()
        .attr("class", (s) => "node" + (s.deal ? " deal" : "") + (s.reached ? "" : " unreached"))
        .attr("cx", (s) => pos[s.i][0]).attr("cy", (s) => pos[s.i][1])
        .attr("fill", (s) => color(s.L.length));
      resizeMarks();
      drawPath();
    }

    function resizeMarks() {
      gNodes.selectAll("circle").attr("r", nodeR);
      gPath.selectAll("circle").attr("r", (s) => nodeR(s) * 1.15);
      gTop.selectAll("circle").attr("r", (s) => nodeR(s) + 4 / Math.sqrt(k));
    }

    // The selected state, its way to the cycle (thick), and dimmed everything else.
    function drawPath() {
      gPath.selectAll("*").remove();
      $("chart").classList.toggle("has-sel", !!sel);
      if (!sel) return;
      const chain = [sel];
      while (!chain[chain.length - 1].onCycle) chain.push(M.S[chain[chain.length - 1].next]);
      gPath.selectAll("path").data(chain.slice(0, -1)).join("path").attr("class", "path-link").attr("d", linkPath);
      gPath.selectAll("circle").data(chain).join("circle")
        .attr("class", (s) => "path-node" + (s.deal ? " deal" : ""))
        .attr("cx", (s) => pos[s.i][0]).attr("cy", (s) => pos[s.i][1])
        .attr("fill", (s) => color(s.L.length)).attr("r", (s) => nodeR(s) * 1.15);
    }

    // ------------------------------------------------------------ text

    const where = (s) => t("basin.where", { on: s.onCycle, i: s.i + 1, P: M.P, dist: s.dist });
    const upstream = (s) => t("basin.up", { kind: s.onCycle ? "orbit" : s.deal ? "deal" : "other", v: s.node.value - (s.deal ? 1 : 0) });
    const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);

    function handsHTML(s) {
      const row = (who, h) => `<div class="hand-row"><span class="who">${who}</span><span class="cards">${
        [...h].map((v) => `<i class="mini v${v}"></i>`).join("")}</span></div>`;
      return s.deal ? row(t("basin.hand", { deal: true, p: "A" }), s.L) + row(t("basin.hand", { deal: true, p: "B" }), s.F)
        : row(t("basin.hand", { lead: true, n: s.L.length }), s.L) + row(t("basin.hand", { lead: false, n: s.F.length }), s.F);
    }

    // Cards played from state s until the game reaches the cycle, checked against the data.
    function cardsToCycle(s) {
      let cards = 0;
      while (!s.onCycle) {
        const tr = CVC.playTrick([...s.L].map(Number), [...s.F].map(Number), B.rule);
        const n = M.S[s.next];
        if (!tr || CVC.dealStr(tr.leader) !== n.L || CVC.dealStr(tr.follower) !== n.F) console.warn("basin data and cvc.js disagree at state", s.i);
        cards += tr ? tr.cards : 0;
        s = n;
      }
      return cards;
    }

    function renderAbout() {
      const c = (window.CVC_DATA && window.CVC_DATA.cycles || []).find((x) => x.n === B.n);
      const deals = M.S.filter((s) => s.deal).length;
      const reached = M.S.filter((s) => s.reached).length;
      $("title").innerHTML = t("basin.title", { n: B.n, known: B.known });
      document.title = t("basin.doctitle", { n: B.n });
      $("about").innerHTML = `
        <h2>${t("basin.orbit", { n: B.n })}</h2>
        <p>${t("basin.about.p1", { tricks: B.period_tricks, cards: B.period_steps, swapped: B.swapped })}</p>
        <div class="stats">
          <div class="stat"><div class="v">${fmt(M.S.length)}</div><div class="k">${t("basin.st.states")}</div></div>
          <div class="stat"><div class="v">${fmt(deals)}</div><div class="k">${t("basin.st.deals")}</div></div>
          <div class="stat"><div class="v">${fmt(M.P)}</div><div class="k">${t("basin.st.onorbit")}</div></div>
          <div class="stat"><div class="v">${t("basin.tricks", { n: M.maxDist })}</div><div class="k">${t("basin.st.far")}</div></div>
        </div>
        <p>${t("basin.about.p2")}</p>
        <p>${t("basin.about.p3")}</p>
        <p>${t("basin.about.p4", { reached, total: M.S.length, pct: Math.round((100 * reached) / M.S.length) })}
          <a href="#" id="only-link">${$("only").checked ? t("basin.showall") : t("basin.showonly")}</a>.</p>
        ${B.known ? "" : `<p>${t("basin.about.new", { swaps: B.found === "swaps" })}</p>`}
        ${c && c.deals !== deals ? `<p>${t("basin.about.warn", { n: c.deals })}</p>` : ""}`;
      $("only-link").addEventListener("click", (e) => { e.preventDefault(); setOnly(!$("only").checked); });
    }

    // Fade the positions that no game reaches.
    function setOnly(on) {
      $("only").checked = on;
      $("chart").classList.toggle("only-reached", on);
      const a = $("only-link");
      if (a) a.textContent = on ? t("basin.showall") : t("basin.showonly");
      if (B) updateURL();
    }

    function renderDeals() {
      const deals = M.S.filter((s) => s.deal).sort((a, b) => a.dist - b.dist || (a.L + a.F < b.L + b.F ? -1 : 1));
      const by = Array(M.maxDist + 1).fill(0);
      for (const s of deals) by[s.dist]++;
      const top = Math.max(1, ...by);
      $("bars").innerHTML = by.map((n, d) => `<span class="lbl">${d === 0 ? t("basin.bars.on") : t("basin.bars.away", { d })}</span>
        ${n ? `<div class="bar" style="width:${(100 * n) / top}%"></div>` : '<div class="zero"></div>'}<span>${fmt(n)}</span>`).join("");
      $("deals").innerHTML = deals.map((s) => `<button type="button" data-i="${s.i}" title="${t("basin.deal.title")}">
        <span>${s.L}|${s.F}</span><span>${s.dist === 0 ? t("basin.deal.on") : t("basin.deal.away", { d: s.dist })}</span></button>`).join("");
    }

    function renderSel() {
      const box = $("sel");
      document.querySelectorAll("#deals button").forEach((b) => b.classList.toggle("on", sel && +b.dataset.i === sel.i));
      if (!sel) { box.hidden = true; return; }
      const s = sel;
      const deal = s.L + s.F;
      let text;
      if (s.onCycle) {
        text = t("basin.sel.orbit", { where: where(s), up: cap(upstream(s)) });
      } else {
        text = t("basin.sel.path", { deal: s.deal, dist: s.dist, cards: cardsToCycle(s), entry: s.node.ancestors().slice(-2)[0].data.i + 1, P: M.P,
                                     up: cap(upstream(s)) });
      }
      const actions = s.deal ? `<div class="actions">
          <a class="btn primary" href="game.html?deal=${deal}">${t("basin.watch")}</a>
          <a class="btn" href="nearmiss.html?deal=${deal}">${t("basin.swap")}</a></div>` : "";
      box.innerHTML = `<div class="sel-head"><h2>${s.deal ? t("basin.sel.deal") : t("basin.sel.pos")}</h2>
        <button type="button" id="clear" title="${t("basin.clear.title")}">${t("basin.clear")}</button></div>
        ${handsHTML(s)}${text}${actions}`;
      $("clear").addEventListener("click", () => select(null));
      box.hidden = false;
    }

    // ------------------------------------------------------------ interaction

    function show(n) {
      B = BASINS.find((b) => b.n === n) || BASINS[0];
      M = BasinModel.build(B, d3);
      sel = null;
      hoverI = -1;
      layout();
      draw();
      renderAbout();
      renderDeals();
      renderSel();
      renderCatalog(B.n);
      $("cycle").value = String(B.n);
      svg.call(zoom.transform, d3.zoomIdentity);
    }

    function select(i, zoomTo = false) {
      sel = i === null || i === undefined ? null : M.S[i];
      drawPath();
      renderSel();
      updateURL();
      if (sel && zoomTo) {
        const [x, y] = pos[sel.i], kk = Math.max(k, 2.6);
        svg.transition().duration(reduced.matches ? 0 : 650).call(zoom.transform, d3.zoomIdentity.scale(kk).translate(-x, -y));
      }
    }

    function updateURL() {
      const p = new URLSearchParams({ cycle: B.n });
      if (!$("only").checked) p.set("reached", "0");  // only the reached positions by default
      if (sel && sel.deal) p.set("deal", sel.L + sel.F);
      else if (sel) p.set("state", sel.i);
      CVCNav.report("basin", p);
    }

    function nearest(e) {
      const [x, y] = d3.pointer(e, g.node());
      const i = delaunay.find(x, y);
      const r = svg.node().getBoundingClientRect();
      const pxPerUnit = (Math.min(r.width, r.height) / VB) * k;  // the viewBox is fitted inside (letterboxed)
      return Math.hypot(pos[i][0] - x, pos[i][1] - y) * pxPerUnit <= 14 ? i : -1;
    }

    function hideTip() {
      $("tip").style.display = "none";
      if (hoverI >= 0) { hoverI = -1; gTop.selectAll("*").remove(); }
    }

    function showTip(e, i) {
      const s = M.S[i];
      if (i !== hoverI) {
        hoverI = i;
        gTop.selectAll("circle").data([s]).join("circle").attr("class", "halo")
          .attr("cx", pos[i][0]).attr("cy", pos[i][1]).attr("r", nodeR(s) + 4 / Math.sqrt(k));
        $("tip").innerHTML = `<div class="t">${t("basin.tip", { deal: s.deal, where: where(s) })}</div>${handsHTML(s)}
          <div class="f">${t("basin.tip.f", { up: upstream(s) })}</div>`;
      }
      const tip = $("tip"), box = $("chart").getBoundingClientRect();
      tip.style.display = "block";
      let left = e.clientX - box.left + 14, top = e.clientY - box.top + 14;
      if (left + tip.offsetWidth > box.width) left = e.clientX - box.left - tip.offsetWidth - 14;
      if (top + tip.offsetHeight > box.height) top = e.clientY - box.top - tip.offsetHeight - 14;
      tip.style.left = Math.max(0, left) + "px";
      tip.style.top = Math.max(0, top) + "px";
    }

    function message(html) {
      $("msg").innerHTML = html || "";
      $("msg").hidden = !html;
    }

    function find(text) {
      let deal;
      try {
        deal = CVC.parseDeal(text);
      } catch (e) {
        message(t("deal.invalid"));
        return;
      }
      const str = CVC.dealStr(deal);
      const inBasin = (m) => m.S.find((s) => s.deal && s.L + s.F === str);
      let s = inBasin(M);
      if (s) { message(null); select(s.i, true); return; }
      const r = CVC.play(deal, { rule: B.rule });
      if (r.outcome !== "loop") {
        message(t("basin.finite", { p: r.outcome, steps: r.steps, href: `game.html?deal=${str}` }));
        return;
      }
      const other = BASINS.find((b) => b.id === CVC.cycleId(CVC.cycleStates(r)));
      if (!other) { message(t("basin.notdata")); return; }
      show(other.n);
      s = inBasin(M);
      message(t("basin.found", { n: other.n }));
      if (s) select(s.i, true);
    }

    function init() {
      $("cycle").innerHTML = BASINS.map((b) => `<option value="${b.n}">${t("basin.option",
        { n: b.n, known: b.known, tricks: b.period_tricks, deals: b.states.filter((s) => s[0].length === 20).length })}</option>`).join("");
      $("cycle").addEventListener("change", () => { message(null); show(+$("cycle").value); updateURL(); });
      $("catalog").addEventListener("click", (e) => {
        const row = !e.target.closest("a") && e.target.closest("tr[data-n]");
        if (row && +row.dataset.n !== B.n) { message(null); show(+row.dataset.n); updateURL(); }
      });
      $("find").addEventListener("submit", (e) => { e.preventDefault(); find($("deal").value); });
      $("only").addEventListener("change", () => setOnly($("only").checked));
      $("reset").addEventListener("click", () => svg.transition().duration(reduced.matches ? 0 : 500).call(zoom.transform, d3.zoomIdentity));
      $("deals").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) select(+b.dataset.i, true); });
      svg.on("pointermove", (e) => {
        if (e.buttons) return;
        const i = nearest(e);
        if (i < 0) hideTip(); else showTip(e, i);
      });
      svg.on("pointerleave", hideTip);
      svg.on("click", (e) => {
        const i = nearest(e);
        if (i >= 0) select(i);
        else if (sel) select(null);
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !e.target.closest("input, select, textarea")) select(null);
      });
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);

      const q = CVCNav.params();
      setOnly(q.get("reached") !== "0");
      show(+(q.get("cycle") || BASINS[0].n));
      if (q.get("deal")) find(q.get("deal"));
      else if (q.get("state") && M.S[+q.get("state")]) select(+q.get("state"), true);
    }

    init();
  })();
}
