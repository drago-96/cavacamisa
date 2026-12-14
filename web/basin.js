// basin.js - the basin explorer (basin.html; on the site a basin is a constellation, a cycle an orbit;
// texts in strings.js, "basin." keys). Data: data/basins.js (python3 -m cavacamisa.viz site): for each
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

    // Show the full basin faintly under the paths from starting deals, as in the explorer.
    const previews = new Map();
    function preview(n) {
      if (!d3 || !BASINS) return "";
      if (previews.has(n)) return previews.get(n);
      const model = BasinModel.build(BASINS.find(b => b.n === n), d3);
      const depth = Math.max(1, model.maxDist);
      const points = model.S.map(s => d3.pointRadial(s.node.angle, 18 + 27 * s.dist / depth).map(Math.round));
      let links = "", background = "", dots = "";
      for (const s of model.S) {
        const [x, y] = points[s.i];
        if (s.deal) dots += `<circle cx="${x}" cy="${y}" r="2.7"/>`;
        if (s.onCycle) continue;
        const segment = `M${x},${y}L${points[s.next]}`;
        if (s.reached) links += segment;
        else background += segment;
      }
      const icon = `<svg viewBox="-50 -50 100 100" aria-hidden="true" fill="currentColor">
        <circle r="18" stroke="currentColor" stroke-width="3" fill="none"/>
        <path stroke="currentColor" opacity=".22" d="${background}"/>
        <path stroke="currentColor" stroke-width="1.7" opacity=".65" d="${links}"/>${dots}</svg>`;
      previews.set(n, icon);
      return icon;
    }

    // What needs only data/summary.js (drawn even without D3): the headline, the orbit picker
    // and the catalog of every orbit (folded at the bottom); cur = the orbit drawn.
    function renderCatalog(cur) {
      const D = window.CVC_DATA, C = D && D.cycles;
      $("catalog-card").hidden = !C;
      if (!C) return;
      const run = D.run, done = !!run && run.fraction === 1, inf = C.reduce((s, c) => s + c.deals, 0);
      $("intro").innerHTML = done ? t("basin.intro", { inf, k: C.length }) : t("nav.basin");
      $("pick").innerHTML = C.map((c) => `<button type="button" data-n="${c.n}" aria-pressed="${c.n === cur}">
        ${preview(c.n)}<b>${t("basin.orbit", { n: c.n })}</b><span>${t("basin.tricks", { n: c.period_tricks })}${
          c.known ? "" : ` <span class="new">${t("basin.cat.new")}</span>`}</span></button>`).join("");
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
      let note = t("basin.cat.note", { deals: inf, cycles: C.length, done });
      if (run && !done) note += t("basin.cat.noterun", { pct: 100 * run.fraction });
      $("catalog-note").textContent = note;
    }
    renderCatalog(+(CVCNav.params().get("cycle") || 1));
    $("catalog-card").open = !window.matchMedia("(max-width: 640px)").matches;

    if (!d3 || !BASINS) {
      $("orbit-note").innerHTML = !d3 ? t("basin.nod3") : t("basin.nodata");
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
    zoom.filter((e) => !e.type.startsWith("touch") && (!e.ctrlKey || e.type === "wheel") && !e.button);
    svg.call(zoom).on("dblclick.zoom", null);
    // Two fingers: the drawing follows them, the point under their middle stays under it, the scale follows their
    // distance. One finger is left to the page (it scrolls), and a tap still selects (click).
    let pinch = null;
    const two = (e) => {
      const [a, b] = [e.touches[0], e.touches[1]].map((p) => d3.pointer(p, svg.node()));
      return { m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 };
    };
    svg.on("touchstart.pinch", (e) => {
      if (e.touches.length !== 2) { pinch = null; return; }
      e.preventDefault();
      const p = two(e), t0 = d3.zoomTransform(svg.node());
      pinch = { c: t0.invert(p.m), d: p.d, k: t0.k };
      hideTip();
    }, { passive: false });
    svg.on("touchmove.pinch", (e) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const p = two(e), [lo, hi] = zoom.scaleExtent(), kk = Math.max(lo, Math.min(hi, (pinch.k * p.d) / pinch.d));
      svg.call(zoom.transform, d3.zoomIdentity.translate(p.m[0] - pinch.c[0] * kk, p.m[1] - pinch.c[1] * kk).scale(kk));
    }, { passive: false });
    svg.on("touchend.pinch touchcancel.pinch", (e) => { if (e.touches.length < 2) pinch = null; });
    const zoomBy = (f) => svg.transition().duration(reduced.matches ? 0 : 250).call(zoom.scaleBy, f);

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

    // The picked orbit: its heading, four numbers, one line; the basin card: how many of its positions games reach.
    function renderAbout() {
      const c = (window.CVC_DATA && window.CVC_DATA.cycles || []).find((x) => x.n === B.n);
      const deals = M.S.filter((s) => s.deal).length;
      const reached = M.S.filter((s) => s.reached).length, total = M.S.length;
      document.title = t("basin.doctitle", { n: B.n });
      $("orbit-h").innerHTML = t("basin.orbit", { n: B.n }) + (B.known ? "" : `<span class="new">${t("basin.cat.new")}</span>`);
      $("stats").innerHTML = [[B.period_tricks, t("basin.s.tricks")], [B.period_steps, t("basin.s.cards")], [deals, t("basin.s.deals")]]
        .map(([v, k]) => `<div class="stat"><div class="v">${fmt(v)}</div><div class="k">${k}</div></div>`).join("");
      $("orbit-note").innerHTML = (B.swapped ? t("basin.o.swap") : t("basin.o.same"))
        + (B.known ? "" : " " + t("basin.about.new", { swaps: B.found === "swaps" }))
        + (c && c.deals !== deals ? " " + t("basin.about.warn", { n: c.deals }) : "");
      const pct = (100 * reached) / total;
      $("basin-num").innerHTML = `<div class="bnum"><div><div class="v">${fmt(reached)}</div><div class="k">${t("basin.s.reached")}</div></div>
          <span class="pct">${CVCI18n.num(pct, 1)}%</span></div>
        <div class="bbar"><i style="width:${pct.toFixed(2)}%"></i></div>
        <div class="bkey"><span><i class="on"></i>${t("basin.b.on", { n: reached })}</span><span><i></i>${t("basin.b.off", { n: total - reached })}</span></div>
        <p>${t("basin.b.text", { total, P: M.P, reached })}</p>`;
    }

    // Fade the positions that no game reaches.
    function setOnly(on) {
      $("only").checked = on;
      $("chart").classList.toggle("only-reached", on);
      if (B) updateURL();
    }

    // How the starting deals reach the orbit (a sentence and one bar per distance), then the deals: a chip per
    // distance, the search text (its digits filter the list), the first SHOWN as tiles until "show all".
    const SHOWN = 5;
    const list = { d: null, q: "", all: false };  // the chip (a distance or null), the digits searched, all shown
    const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2.6v10.8L13.4 8z"/></svg>';
    function renderDeals() {
      const deals = M.S.filter((s) => s.deal).sort((a, b) => a.dist - b.dist || (a.L + a.F < b.L + b.F ? -1 : 1));
      const far = Math.max(0, ...deals.map((s) => s.dist));
      const by = Array(far + 1).fill(0);
      for (const s of deals) by[s.dist]++;
      const top = Math.max(1, ...by);
      $("reach-note").textContent = t("basin.reach.note", { n: deals.length, far });
      $("bars").innerHTML = by.map((n, d) => `<span class="lbl">${d === 0 ? cap(t("basin.bars.on")) : cap(t("basin.bars.away", { d }))}</span>
        ${n ? `<div class="bar" style="width:${(100 * n) / top}%"></div>` : '<div class="zero"></div>'}<span>${fmt(n)}</span>`).join("");
      $("chips").innerHTML = [`<button type="button" data-d="" aria-pressed="${list.d === null}">${t("basin.chip.all", { n: deals.length })}</button>`]
        .concat(by.map((n, d) => (n ? `<button type="button" data-d="${d}" aria-pressed="${list.d === d}">${
          d === 0 ? t("basin.chip.on", { n }) : t("basin.chip.away", { d, n })}</button>` : ""))).join("");
      const hits = deals.filter((s) => (list.d === null || s.dist === list.d) && (!list.q || (s.L + s.F).includes(list.q)));
      const shown = list.all ? hits : hits.slice(0, SHOWN);
      const row = (who, h) => `<span class="row"><b>${who}</b>${[...h].map((v) => `<i class="v${v}">${v === "0" ? "" : v}</i>`).join("")}</span>`;
      $("deals").innerHTML = shown.map((s) => {
        const where = cap(s.dist === 0 ? t("basin.deal.on") : t("basin.deal.away", { d: s.dist }));
        return `<li${sel && sel.i === s.i ? ' class="on"' : ""}><button type="button" class="pick-deal" data-i="${s.i}" title="${s.L}|${s.F}"
            aria-label="${t("basin.deal.title")}: ${where}">${row("A", s.L)}${row("B", s.F)}<span class="where">${where}</span></button>
          <a class="play" href="game.html?deal=${s.L + s.F}" title="${t("basin.play")}" aria-label="${t("basin.play")}">${PLAY}</a></li>`;
      }).join("") || `<li class="empty">${t("basin.none")}</li>`;
      $("deals-more").hidden = shown.length === hits.length;
      $("deals-more").textContent = t("basin.more", { n: hits.length });
    }

    function renderSel() {
      const box = $("sel");
      document.querySelectorAll("#deals li").forEach((li) => {
        const b = li.querySelector("button[data-i]");
        li.classList.toggle("on", !!(sel && b && +b.dataset.i === sel.i));
      });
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
      list.d = null;
      list.all = false;
      hoverI = -1;
      layout();
      draw();
      renderAbout();
      renderDeals();
      renderSel();
      renderCatalog(B.n);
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
      const pick = (n) => {
        if (n === B.n) return;
        message(null);
        $("deal").value = list.q = "";
        show(n);
        updateURL();
      };
      $("pick").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-n]");
        if (!b) return;
        pick(+b.dataset.n);
        $("pick").querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
        if (window.matchMedia("(max-width: 760px)").matches && e.detail > 0) {
          $("explore").scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth" });
        }
      });
      // a row of the catalog (at the bottom) draws its orbit above, and brings it into view
      $("catalog").addEventListener("click", (e) => {
        const row = !e.target.closest("a") && e.target.closest("tr[data-n]");
        if (row) { pick(+row.dataset.n); $("explore").scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth" }); }
      });
      // Enter: a whole deal is looked up (as when it is typed or pasted); a few digits only filter, so just close the keyboard
      $("find").addEventListener("submit", (e) => {
        e.preventDefault();
        if (list.q.length >= 40) find($("deal").value);
        $("deal").blur();
      });
      $("only").addEventListener("change", () => setOnly($("only").checked));
      $("reset").addEventListener("click", () => svg.transition().duration(reduced.matches ? 0 : 500).call(zoom.transform, d3.zoomIdentity));
      $("zoom-in").addEventListener("click", () => zoomBy(1.6));
      $("zoom-out").addEventListener("click", () => zoomBy(1 / 1.6));
      const coarse = window.matchMedia("(pointer: coarse)");
      const hint = () => { $("hint").textContent = coarse.matches ? t("basin.zoom.touch") : t("basin.zoom.mouse"); };
      hint();
      coarse.addEventListener("change", hint);
      // one column (up to 1100px): the selected position right under the drawing; else at the top of the side column
      const narrow = window.matchMedia("(max-width: 1100px)");
      const placeSel = () => {
        if (narrow.matches) $("sel-slot").appendChild($("sel"));
        else $("side").insertBefore($("sel"), $("side").firstChild);
      };
      placeSel();
      narrow.addEventListener("change", placeSel);
      // a deal of the list: selected and traced in the drawing, which comes into view if it is not
      $("deals").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-i]");
        if (!b) return;
        select(+b.dataset.i, true);
        $("chart").scrollIntoView({ block: "nearest", behavior: reduced.matches ? "auto" : "smooth" });
      });
      $("chips").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-d]");
        if (!b) return;
        list.d = b.dataset.d === "" ? null : +b.dataset.d;
        list.all = false;
        renderDeals();
      });
      $("deals-more").addEventListener("click", () => { list.all = true; renderDeals(); });
      // typing filters the list by its digits; a whole deal (40 of them) is looked up in every orbit
      $("deal").addEventListener("input", () => {
        list.q = $("deal").value.replace(/[^0-3]/g, "");
        message(null);
        renderDeals();
        if (list.q.length >= 40) find($("deal").value);
      });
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
