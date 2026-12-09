// basin.js - the basin explorer (basin.html). Data: data/basins.js (./viz.py site): for each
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
    const fmt = (n) => n.toLocaleString("en-US");
    const plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? "" : "s"}`;
    const d3 = window.d3, BASINS = window.CVC_BASINS;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const VB = 1000;            // chart coordinates: the viewBox is -VB/2 .. VB/2, centre at 0
    const RMAX = VB / 2 - 16;

    if (!d3 || !BASINS) {
      $("about").innerHTML = !d3
        ? "<p>D3 is missing: run <code>make vendor</code>, then <code>./viz.py site</code>.</p>"
        : "<p>No data: run <code>./viz.py site</code> and open the generated <code>site/basin.html</code>.</p>";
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
      gRing.append("text").attr("class", "center-n").attr("y", -8).text(`Cycle ${B.n}`);
      gRing.append("text").attr("class", "center-t").attr("y", 18).text(`${plural(B.period_tricks, "trick")} · ${plural(B.period_steps, "card")}`);
      gRing.append("text").attr("class", "center-t").attr("y", 40).text(B.swapped ? "A and B swap each lap" : "↻ forever");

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

    const where = (s) => (s.onCycle ? `on the cycle (position ${s.i + 1} of ${M.P})` : `${plural(s.dist, "trick")} from the cycle`);

    function upstream(s) {
      const v = s.node.value - (s.deal ? 1 : 0);
      if (s.onCycle) return v ? `${plural(v, "deal")} join${v === 1 ? "s" : ""} the cycle here` : "no deal joins the cycle here";
      if (s.deal) return v ? `${plural(v, "other deal")} pass${v === 1 ? "es" : ""} through here` : "no other deal passes through here";
      return v ? `${plural(v, "deal")} pass${v === 1 ? "es" : ""} through here` : "no game ever reaches this position";
    }

    function handsHTML(s) {
      const row = (who, h) => `<div class="hand-row"><span class="who">${who}</span><span class="cards">${
        [...h].map((v) => `<i class="mini v${v}"></i>`).join("")}</span></div>`;
      return s.deal ? row("A · 20 cards", s.L) + row("B · 20 cards", s.F)
        : row(`leads · ${s.L.length}`, s.L) + row(`follows · ${s.F.length}`, s.F);
    }

    // Cards played from state s until the game reaches the cycle, checked against the data.
    function cardsToCycle(s) {
      let cards = 0;
      while (!s.onCycle) {
        const t = CVC.playTrick([...s.L].map(Number), [...s.F].map(Number), B.rule);
        const n = M.S[s.next];
        if (!t || CVC.dealStr(t.leader) !== n.L || CVC.dealStr(t.follower) !== n.F) console.warn("basin data and cvc.js disagree at state", s.i);
        cards += t ? t.cards : 0;
        s = n;
      }
      return cards;
    }

    function renderAbout() {
      const c = (window.CVC_DATA && window.CVC_DATA.cycles || []).find((x) => x.n === B.n);
      const deals = M.S.filter((s) => s.deal).length;
      const reached = M.S.filter((s) => s.reached).length;
      $("title").innerHTML = `Basin of cycle ${B.n}${B.known ? "" : '<span class="new">new</span>'}`;
      document.title = `Basin of cycle ${B.n} · cavacamisa`;
      $("about").innerHTML = `
        <h2>Cycle ${B.n}</h2>
        <p>Every game in this basin ends up repeating the same <b>${plural(B.period_tricks, "trick")}
          (${plural(B.period_steps, "card")})</b> forever${B.swapped ? ", with A and B swapping places each lap" : ""}.</p>
        <div class="stats">
          <div class="stat"><div class="v">${fmt(M.S.length)}</div><div class="k">positions in the basin</div></div>
          <div class="stat"><div class="v">${fmt(deals)}</div><div class="k">infinite deals</div></div>
          <div class="stat"><div class="v">${fmt(M.P)}</div><div class="k">positions on the cycle</div></div>
          <div class="stat"><div class="v">${plural(M.maxDist, "trick")}</div><div class="k">farthest from the cycle</div></div>
        </div>
        <p>Each dot is a position between two tricks: two hands and an empty pile. Every position leads to exactly
          one next position, so the lines run inward, from each dot to where its game goes next, until they reach
          the ring. There the game goes round clockwise forever.</p>
        <p>The outlined dots are <b>deals</b> (20 cards each): this basin holds every deal that ends in this cycle.
          The colour is how many cards the player about to lead holds.</p>
        <p>Only <b>${fmt(reached)} of the ${fmt(M.S.length)} positions</b> (${Math.round((100 * reached) / M.S.length)}%) ever
          occur in a game: the deals, the positions their games pass through, and the cycle. The others lead into the
          cycle too, but no deal leads to them: most positions cannot be produced by any trick.
          <a href="#" id="only-link">${$("only").checked ? "Show all positions" : "Show only these"}</a>.</p>
        ${B.known ? "" : `<p><b>New cycle</b>: found ${B.found === "swaps" ? "by swapping two cards of an infinite deal (outside the part of the full search done so far)"
          : "by the current search"}, not yet in <code>known_cycles.txt</code>, so its number may still change.</p>`}
        ${c && c.deals !== deals ? `<p><b>Warning</b>: the summary lists ${c.deals} deals for this cycle.</p>` : ""}`;
      $("only-link").addEventListener("click", (e) => { e.preventDefault(); setOnly(!$("only").checked); });
    }

    // Fade the positions that no game reaches.
    function setOnly(on) {
      $("only").checked = on;
      $("chart").classList.toggle("only-reached", on);
      const a = $("only-link");
      if (a) a.textContent = on ? "Show all positions" : "Show only these";
      if (B) updateURL();
    }

    function renderDeals() {
      const deals = M.S.filter((s) => s.deal).sort((a, b) => a.dist - b.dist || (a.L + a.F < b.L + b.F ? -1 : 1));
      const by = Array(M.maxDist + 1).fill(0);
      for (const s of deals) by[s.dist]++;
      const top = Math.max(1, ...by);
      $("bars").innerHTML = by.map((n, d) => `<span class="lbl">${d === 0 ? "on the cycle" : `${plural(d, "trick")} away`}</span>
        ${n ? `<div class="bar" style="width:${(100 * n) / top}%"></div>` : '<div class="zero"></div>'}<span>${fmt(n)}</span>`).join("");
      $("deals").innerHTML = deals.map((s) => `<button type="button" data-i="${s.i}" title="Select this deal">
        <span>${s.L}|${s.F}</span><span>${s.dist === 0 ? "on cycle" : `${s.dist} away`}</span></button>`).join("");
    }

    function renderSel() {
      const box = $("sel");
      document.querySelectorAll("#deals button").forEach((b) => b.classList.toggle("on", sel && +b.dataset.i === sel.i));
      if (!sel) { box.hidden = true; return; }
      const s = sel;
      const deal = s.L + s.F;
      let text;
      if (s.onCycle) {
        text = `<p>This position is <b>${where(s)}</b>. ${upstream(s)[0].toUpperCase() + upstream(s).slice(1)}.</p>`;
      } else {
        const cards = cardsToCycle(s);
        text = `<p>${s.deal ? "This game" : "From here, the game"} reaches the cycle after <b>${plural(s.dist, "trick")}</b>
          (${plural(cards, "card")}), entering it at position ${s.node.ancestors().slice(-2)[0].data.i + 1} of ${M.P}.</p>
          <p>${upstream(s)[0].toUpperCase() + upstream(s).slice(1)}.</p>`;
      }
      const actions = s.deal ? `<div class="actions">
          <a class="btn primary" href="game.html?deal=${deal}">Watch this game →</a>
          <a class="btn" href="nearmiss.html?deal=${deal}">Swap two cards →</a></div>` : "";
      box.innerHTML = `<div class="sel-head"><h2>${s.deal ? "Infinite deal" : "Position"}</h2>
        <button type="button" id="clear" title="Clear the selection (Esc)">clear ✕</button></div>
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
      if ($("only").checked) p.set("reached", "1");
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
        $("tip").innerHTML = `<div class="t">${s.deal ? "Deal · " : ""}${where(s)}</div>${handsHTML(s)}
          <div class="f">${upstream(s)} · click to select</div>`;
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
        message("Not a valid deal: it needs 40 cards (digits 0-3): 28 zeros and four each of 1, 2 and 3.");
        return;
      }
      const str = CVC.dealStr(deal);
      const inBasin = (m) => m.S.find((s) => s.deal && s.L + s.F === str);
      let s = inBasin(M);
      if (s) { message(null); select(s.i, true); return; }
      const r = CVC.play(deal, { rule: B.rule });
      if (r.outcome !== "loop") {
        message(`That deal is finite: ${r.outcome} wins after ${plural(r.steps, "card")}.
          <a href="game.html?deal=${str}">Watch it →</a>`);
        return;
      }
      const other = BASINS.find((b) => b.id === CVC.cycleId(CVC.cycleStates(r)));
      if (!other) { message("That deal is infinite, but its cycle is not in the data (rerun <code>./viz.py site</code>)."); return; }
      show(other.n);
      s = inBasin(M);
      message(`That deal is in the basin of cycle ${other.n}.`);
      if (s) select(s.i, true);
    }

    function init() {
      $("cycle").innerHTML = BASINS.map((b) => `<option value="${b.n}">Cycle ${b.n}${b.known ? "" : " (new)"} · `
        + `${plural(b.period_tricks, "trick")}, ${plural(b.states.filter((s) => s[0].length === 20).length, "deal")}</option>`).join("");
      $("cycle").addEventListener("change", () => { message(null); show(+$("cycle").value); updateURL(); });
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
      setOnly(q.get("reached") === "1");
      show(+(q.get("cycle") || BASINS[0].n));
      if (q.get("deal")) find(q.get("deal"));
      else if (q.get("state") && M.S[+q.get("state")]) select(+q.get("state"), true);
    }

    init();
  })();
}
