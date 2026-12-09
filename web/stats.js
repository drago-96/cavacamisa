// stats.js - statistics of random deals (stats.html). Data: data/stats.js (./viz.py site, from the
// output of cvc_sample in runs/random): per starting hand of A (n1, n2, n3 court cards of each
// kind) the games and A's wins, the length histograms, and the fits of analysis.py (card worth,
// exponential tail).
//
// StatsModel is pure: it derives what the page shows from the data (tested in node by
// web/tests/test_stats.mjs against the numbers of analysis.py); the rest draws it with D3.

const StatsModel = (() => {
  "use strict";
  const comb = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };

  // Share of all deals in which A starts with n1 1s, n2 2s, n3 3s (exact).
  const share = (n1, n2, n3) => (comb(4, n1) * comb(4, n2) * comb(4, n3) * comb(28, 20 - n1 - n2 - n3)) / comb(40, 20);

  // Wilson 95% interval of k successes in n.
  function wilson(k, n, z = 1.96) {
    const p = k / n, d = 1 + (z * z) / n;
    const c = (p + (z * z) / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
    return [c - h, c + h];
  }

  // The 125 starting hands: {n: [n1, n2, n3], games, A, p, ci, cards, tricks (means of the finished
  // games), share}.
  const hands = (D) => D.hands.map(([n1, n2, n3, games, A, loop, steps, caps]) => ({
    n: [n1, n2, n3], games, A, loop, p: A / games, ci: wilson(A, games),
    cards: steps / (games - loop), tricks: caps / (games - loop), share: share(n1, n2, n3) }));

  // A logistic fit of analysis.card_weights: logit P(A wins) = c + sum w_k (n_k - 2).
  const value = (f, n) => n[0] * f.rel[0] + n[1] * f.rel[1] + n[2] * f.rel[2];
  const model = (f, n) => 1 / (1 + Math.exp(-(f.c + f.w[0] * (n[0] - 2) + f.w[1] * (n[1] - 2) + f.w[2] * (n[2] - 2))));
  const curve = (f, v) => 1 / (1 + Math.exp(-(f.c + f.w[0] * (v - f.total / 2))));

  // How far the model is from the observed shares, in points: [largest, average over games].
  function misses(H, f) {
    let max = 0, sum = 0, games = 0;
    for (const h of H) {
      const d = 100 * Math.abs(model(f, h.n) - h.p);
      max = Math.max(max, d);
      sum += d * h.games;
      games += h.games;
    }
    return [max, sum / games];
  }

  // P(A wins) by how many court cards A holds (0-12).
  function byCount(H) {
    const g = Array(13).fill(0), a = Array(13).fill(0);
    for (const h of H) { const x = h.n[0] + h.n[1] + h.n[2]; g[x] += h.games; a[x] += h.A; }
    return a.map((x, i) => x / g[i]);
  }

  // What leading is worth, in points, with x court cards against 12 - x: half of
  // P(A wins | A leads with x) - P(B wins | B follows with x). Returns [largest |effect|, its x].
  function lead(H) {
    const p = byCount(H);
    let best = [0, 0];
    p.forEach((q, x) => { const e = 50 * (q + p[12 - x] - 1); if (Math.abs(e) > Math.abs(best[0])) best = [e, x]; });
    return [Math.abs(best[0]), best[1]];
  }

  // games, mean, median, p99, p999 (smallest n with at least that share of games <= n), min, max.
  function summary(hist) {
    let N = 0, s = 0;
    hist.forEach((c, n) => { N += c; s += n * c; });
    const q = (x) => { let c = 0; for (let n = 0; n < hist.length; n++) { c += hist[n]; if (c >= x * N) return n; } return hist.length - 1; };
    const nz = hist.map((c, n) => (c ? n : -1)).filter((n) => n >= 0);
    return { games: N, mean: s / N, median: q(0.5), p99: q(0.99), p999: q(0.999), min: nz[0], max: nz[nz.length - 1] };
  }

  // P(length >= n), n = 0 .. len - 1.
  function survival(hist) {
    const S = Array(hist.length);
    let c = 0;
    for (let n = hist.length - 1; n >= 0; n--) { c += hist[n]; S[n] = c; }
    return S.map((x) => x / c);
  }

  // Where the exponential tail fit expects one game of length n or more among `games` games.
  const longest = (t, games) => (t.a + Math.log(games)) / t.decay;
  const fitAt = (t, n) => Math.exp(t.a - t.decay * n);

  return { share, wilson, hands, value, model, curve, misses, byCount, lead, summary, survival, longest, fitAt };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = StatsModel;
} else {
  (() => {
    "use strict";
    const $ = (id) => document.getElementById(id);
    const d3 = window.d3, D = window.CVC_STATS, DATA = window.CVC_DATA;
    const M = StatsModel;
    const fmt = (n) => Math.round(n).toLocaleString("en-US");
    const fix = (x, d = 1) => x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
    const pct = (p) => (p === 0 ? "0" : p === 1 ? "100" : (100 * p).toFixed(1));  // as viz.pct
    const NUM = ["no", "one", "two", "three", "all four"];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const list = (name) => css(name).split(",").map((s) => s.trim());
    const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
    const pow10 = (k) => (k === 0 ? "1" : "10" + [...String(k)].map((c) => SUP[c]).join(""));
    const oneIn = (p) => (p >= 0.5 ? `${fix(100 * p)}%` : `one in ${p > 1e-6 ? fmt(1 / p) : (1 / p).toExponential(1).replace("e+", " × 10^")}`);

    if (!d3 || !D) {
      $("intro").innerHTML = !d3
        ? "D3 is missing: run <code>make vendor</code>, then <code>./viz.py site</code>."
        : "No data: this page needs the random-deal sample (<code>./cvc_sample … --out=runs/random</code>), then "
          + "<code>./viz.py site</code> (not with <code>--known-only</code>).";
      return;
    }

    const H = M.hands(D);
    const hand = (n) => H[n[0] * 25 + n[1] * 5 + n[2]];
    const S = D.sample;
    const fitV = D.fit.value, fitC = D.fit.count;
    const state = { by: 1, metric: "p", measure: "value", unit: "cards" };
    // Game lengths: from the full search when there is one (exhaustive; while unfinished, the deals it has
    // played so far are a biased sample, so the random sample's distribution is drawn beside it).
    const R = D.run || null, partial = !!R && R.fraction < 1;
    const LEN = R ? R : D;  // .lengths[unit], .tail[unit]
    const roundTo10 = (x) => fmt(Math.round(x / 10) * 10);

    function tip(el, box, x, y, html) {
      el.innerHTML = html;
      el.style.display = "block";
      let left = x + 14, top = y + 14;
      if (left + el.offsetWidth > box.width) left = x - el.offsetWidth - 14;
      if (top + el.offsetHeight > box.height) top = Math.max(0, y - el.offsetHeight - 14);
      el.style.left = Math.max(0, left) + "px";
      el.style.top = top + "px";
    }
    const hide = (el) => { el.style.display = "none"; };

    // "A: two 1s, one 2, no 3s · B: two 1s, three 2s, all four 3s"
    const handText = (n) => {
      const one = (k, v) => `${NUM[k]} ${v}${k === 1 ? "" : "s"}`;
      return `A: ${n.map((k, i) => one(k, i + 1)).join(", ")} · B: ${n.map((k, i) => one(4 - k, i + 1)).join(", ")}`;
    };
    const handTip = (h) => `<div class="t">${handText(h.n)}</div>
      <div>A wins <b>${pct(h.p)}%</b> (95%: ${pct(h.ci[0])}–${pct(h.ci[1])}) · model ${pct(M.model(fitV, h.n))}%</div>
      <div>Mean length ${fmt(h.cards)} cards, ${fix(h.tricks)} tricks</div>
      <div class="f">${h.games.toLocaleString("en-US")} games · ${(100 * h.share).toPrecision(2)}% of all deals</div>`;

    // ------------------------------------------------------------ key numbers

    function renderTop() {
      const sumC = M.summary(LEN.lengths.cards), sumT = M.summary(LEN.lengths.tricks);
      const ci = M.wilson(S.A, S.games), [leadMax, leadAt] = M.lead(H);
      const inf = DATA && DATA.cycles ? DATA.cycles.reduce((s, c) => s + c.deals, 0) : null;
      const sample = `<b>${S.games.toLocaleString("en-US")} random deals</b> (<code>cvc_sample</code>, seed ${S.seed}; you lose
        when your hand is empty), a uniform sample of all ${D.all_deals.toLocaleString("en-US")} deals. So they are estimates,
        close ones: a share is known to about ±${fix(50 * (ci[1] - ci[0]), 3)} points overall,
        ±${fix(100 * Math.max(...H.map((h) => (h.ci[1] - h.ci[0]) / 2)), 2)} points at most for one starting hand.`;
      $("intro").innerHTML = R
        ? `Who wins and what a card is worth come from ${sample} How long games last comes from the <b>full search</b>,
           which plays every deal to the end: ${partial ? `${fix(100 * R.fraction)}% done, ${fmt(R.games)} deals so far` : `all ${fmt(R.games)} deals`}.`
        : `Every number on this page comes from ${sample}`;
      const far = roundTo10(M.longest(LEN.tail.cards, D.all_deals));
      const watch = (g) => `<a href="game.html?deal=${g.deal}">watch it</a>`;
      const tiles = [
        [`${fix(100 * S.A / S.games, 2)}%`, "of deals won by A, who plays first",
         `95%: ${fix(100 * ci[0], 3)}–${fix(100 * ci[1], 3)}%. Leading costs up to ${fix(leadMax, 2)} points (${leadAt} vs ${12 - leadAt} court cards).`],
        [`${fmt(sumC.median)} cards`, partial ? "median length in the deals searched so far" : "median length of a game",
         `${fmt(sumT.median)} tricks; mean ${fmt(sumC.mean)} cards, ${fix(sumT.mean)} tricks.`
         + (partial ? ` The random sample, which is unbiased, gives ${fmt(M.summary(D.lengths.cards).median)}: see below.` : "")],
        R
          ? [`${fmt(R.longest.cards.n)} cards`, partial ? "longest game found so far" : "longest game of all", partial
            ? `${R.longest.cards.outcome} wins (${watch(R.longest.cards)}). The exponential tail expects about ${far} for the longest of all deals.`
            : `${R.longest.cards.outcome} wins: ${watch(R.longest.cards)}.`]
          : [`${fmt(sumC.max)} cards`, `longest of the ${pow10(Math.round(Math.log10(S.games)))} games`,
             `The exponential tail expects about ${far} for the longest of all deals.`],
        [`1 : ${fix(fitV.rel[1], 2)} : ${fix(fitV.rel[2], 2)}`, "what a 1, a 2 and a 3 are worth", "From a logistic fit to the 125 starting hands: see below."],
        [`${fmt(S.loop)}`, "infinite games among them", inf ? `At least ${fmt(inf)} of all deals never end (${DATA.cycles.length} cycles): about one in a trillion.` : ""],
      ];
      $("tiles").innerHTML = tiles.map(([v, k, s]) => `<div class="tile-stat"><div class="v">${v}</div><div class="k">${k}</div><div class="s">${s}</div></div>`).join("");
      $("footer").textContent = `Sample: ${S.games.toLocaleString("en-US")} deals, seed ${S.seed}, rule ${S.rule}.`
        + (R ? ` Full search: ${R.shards} of ${R.of} shards, ${fix(100 * R.fraction, 2)}% of all deals.` : "")
        + (DATA && DATA.generated ? ` Data generated ${DATA.generated}.` : "");
    }

    // ------------------------------------------------------------ heatmaps

    const CS = 40, ML = 40, MT = 24, MB = 36;
    const textOn = (fill) => {
      const c = d3.color(fill).rgb(), lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const L = 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
      return 1.05 / (L + 0.05) >= (L + 0.05) / 0.05 ? "#ffffff" : "#000000";  // white or black, whichever contrasts more: >= 4.5:1 on every cell
    };

    function renderHeat() {
      const k = state.by - 1, [r, c] = [0, 1, 2].filter((i) => i !== k);  // panels by k; rows r, columns c
      const lens = H.map((h) => h.cards);
      const color = state.metric === "p"
        ? d3.scaleLinear().domain(d3.range(11).map((i) => i / 10)).range(list("--div")).interpolate(d3.interpolateLab)
        : d3.scaleLinear().domain([d3.min(lens), d3.max(lens)]).range([css("--len-lo"), css("--len-hi")]).interpolate(d3.interpolateLab);
      const W = ML + 5 * CS + 4, Ht = MT + 5 * CS + MB;
      $("heat").innerHTML = [0, 1, 2, 3, 4].map((v) => {
        const cells = [];
        for (let i = 0; i < 5; i++) {
          for (let j = 0; j < 5; j++) {
            const n = [0, 0, 0];
            n[k] = v; n[r] = i; n[c] = j;
            const h = hand(n), val = state.metric === "p" ? h.p : h.cards, fill = color(val);
            const x = ML + j * CS, y = MT + (4 - i) * CS;
            cells.push(`<rect class="cell" data-n="${n.join("")}" x="${x + 1}" y="${y + 1}" width="${CS - 2}" height="${CS - 2}" rx="3" fill="${fill}"/>`
              + `<text class="val" x="${x + CS / 2}" y="${y + CS / 2 + 4}" style="fill:${textOn(fill)}">${state.metric === "p" ? pct(val) : fmt(val)}</text>`);
          }
        }
        const ticks = [0, 1, 2, 3, 4].map((t) => `<text x="${ML + t * CS + CS / 2}" y="${MT + 5 * CS + 13}" text-anchor="middle">${t}</text>`
          + `<text x="${ML - 6}" y="${MT + (4 - t) * CS + CS / 2 + 4}" text-anchor="end">${t}</text>`).join("");
        return `<svg viewBox="0 0 ${W} ${Ht}" role="img" aria-label="A holds ${NUM[v]} ${state.by}s">
          <text class="panel-title" x="${ML}" y="14">A holds ${NUM[v]} ${state.by}${v === 1 ? "" : "s"}</text>
          ${cells.join("")}${ticks}
          <text class="axis-title" x="${ML + 2.5 * CS}" y="${MT + 5 * CS + 30}" text-anchor="middle">${c + 1}s in A's hand →</text>
          <text class="axis-title" transform="translate(${ML - 24},${MT + 2.5 * CS}) rotate(-90)" text-anchor="middle">${r + 1}s in A's hand →</text>
        </svg>`;
      }).join("");

      const half = Math.max(...H.map((h) => (h.ci[1] - h.ci[0]) / 2));
      $("heat-note").innerHTML = state.metric === "p"
        ? `Each cell: <b>% of games A wins</b> when A starts with that many ${state.by}s (panel), ${r + 1}s (row) and
           ${c + 1}s (column); B holds the rest. A plays first. Every cell is known to ±${fix(100 * half, 2)} points or better.`
        : `Each cell: <b>mean length of the game</b>, in cards played, for that starting hand of A. Uneven hands end quickly;
           balanced ones last longest.`;
      const legend = state.metric === "p"
        ? rampSVG(color, [0, 0.25, 0.5, 0.75, 1], (t) => `${Math.round(100 * t)}%`, 0, 1) + '<span>← B wins more · A wins more →</span>'
        : rampSVG(color, [50, 100, 150, 200].filter((t) => t >= d3.min(lens) && t <= d3.max(lens)), fmt, d3.min(lens), d3.max(lens))
          + `<span>mean cards per game (${fmt(d3.min(lens))} to ${fmt(d3.max(lens))})</span>`;
      $("heat-legend").innerHTML = legend;
    }

    function rampSVG(color, ticks, label, lo, hi) {
      const w = 220, x = (t) => 14 + ((t - lo) / (hi - lo)) * w;
      const stops = d3.range(11).map((i) => `<stop offset="${i / 10}" stop-color="${color(lo + (i / 10) * (hi - lo))}"/>`).join("");
      const id = "g" + Math.random().toString(36).slice(2, 8);
      return `<svg width="${w + 28}" height="30" aria-hidden="true"><defs><linearGradient id="${id}">${stops}</linearGradient></defs>
        <rect x="14" y="2" width="${w}" height="10" rx="2" fill="url(#${id})"/>
        ${ticks.map((t) => `<line x1="${x(t)}" x2="${x(t)}" y1="12" y2="16" stroke="currentColor" opacity="0.5"/><text x="${x(t)}" y="27" text-anchor="middle">${label(t)}</text>`).join("")}</svg>`;
    }

    function wireHeat() {
      const box = $("heat").parentElement, t = $("heat-tip");
      $("heat").addEventListener("pointerover", (e) => {
        const cell = e.target.closest && e.target.closest("rect.cell");
        document.querySelectorAll("#heat rect.on").forEach((x) => x.classList.remove("on"));
        if (!cell) return hide(t);
        cell.classList.add("on");
        const h = hand([...cell.dataset.n].map(Number)), b = box.getBoundingClientRect(), r = cell.getBoundingClientRect();
        tip(t, b, r.right - b.left - 6, r.top - b.top + r.height / 2, handTip(h));
      });
      $("heat").addEventListener("pointerleave", () => {
        hide(t);
        document.querySelectorAll("#heat rect.on").forEach((x) => x.classList.remove("on"));
      });
    }

    // ------------------------------------------------------------ card worth

    const WW = 640, WH = 380, wm = { l: 52, r: 16, t: 14, b: 46 };
    const wy = d3.scaleLinear([0, 1], [WH - wm.b, wm.t]);
    let wx = null, delaunay = null;
    const wsvg = d3.select("#worth-svg").attr("viewBox", [0, 0, WW, WH]);
    const xOf = (h) => (state.measure === "value" ? M.value(fitV, h.n) : h.n[0] + h.n[1] + h.n[2]);
    const moving = (sel, dur) => (dur ? sel.transition().duration(dur) : sel);

    function renderWorth(animate = false) {
      const f = state.measure === "value" ? fitV : fitC;
      const total = state.measure === "value" ? fitV.total : 12;
      wx = d3.scaleLinear([0, total], [wm.l, WW - wm.r]);
      const ones = list("--ones");
      const dur = animate && !reduced.matches ? 650 : 0;

      wsvg.selectAll("g.static").remove();
      const g = wsvg.insert("g", ":first-child").attr("class", "static");
      g.append("g").attr("class", "grid").attr("transform", `translate(${wm.l},0)`)
        .call(d3.axisLeft(wy).tickValues([0, 0.25, 0.5, 0.75, 1]).tickSize(-(WW - wm.l - wm.r)).tickFormat(""));
      g.append("g").attr("class", "axis").attr("transform", `translate(${wm.l},0)`)
        .call(d3.axisLeft(wy).tickValues([0, 0.25, 0.5, 0.75, 1]).tickFormat((t) => `${100 * t}%`));
      g.append("g").attr("class", "axis").attr("transform", `translate(0,${WH - wm.b})`)
        .call(d3.axisBottom(wx).ticks(state.measure === "value" ? 8 : 12).tickFormat(d3.format("d")));
      g.append("text").attr("class", "axis-title").attr("x", wm.l + (WW - wm.l - wm.r) / 2).attr("y", WH - 8).attr("text-anchor", "middle")
        .text(state.measure === "value"
          ? `A's inferred value, in 1s: n1 + ${fix(fitV.rel[1], 2)} n2 + ${fix(fitV.rel[2], 2)} n3 (all twelve: ${fix(fitV.total, 2)})`
          : "court cards in A's hand, n1 + n2 + n3 (of 12)");
      g.append("text").attr("class", "axis-title").attr("transform", `translate(14,${(WH - wm.b + wm.t) / 2}) rotate(-90)`)
        .attr("text-anchor", "middle").text("P(A wins)");
      g.append("line").attr("class", "ref").attr("x1", wm.l).attr("x2", WW - wm.r).attr("y1", wy(0.5)).attr("y2", wy(0.5));
      g.append("line").attr("class", "ref").attr("x1", wx(total / 2)).attr("x2", wx(total / 2)).attr("y1", wm.t).attr("y2", WH - wm.b);
      g.append("text").attr("x", wx(total / 2) + 4).attr("y", wm.t + 11).text("equal hands");
      g.append("path").attr("class", "model")
        .attr("d", d3.line().x((v) => wx(v)).y((v) => wy(M.curve(f, v)))(d3.range(0, total + 1e-9, total / 200)));

      const dots = wsvg.selectAll("circle.dot").data(H).join("circle").attr("class", "dot").attr("r", 5)
        .attr("fill", (h) => ones[h.n[0]]);
      dots.order().sort((a, b) => a.n[0] - b.n[0]);
      moving(dots, dur).attr("cx", (h) => wx(xOf(h))).attr("cy", (h) => wy(h.p));
      delaunay = d3.Delaunay.from(H, (h) => wx(xOf(h)), (h) => wy(h.p));

      // the two hands with four court cards of one kind and nothing else, labelled in the empty
      // corners (above-left and below-right of the cloud), with a leader line
      const place = state.measure === "value"
        ? { 1: [40, 80, "start"], 3: [0, -100, "middle"] } : { 1: [-24, -64, "end"], 3: [40, 30, "start"] };
      const notes = [[[4, 0, 0], "four 1s, nothing else", place[1]], [[0, 0, 4], "four 3s, nothing else", place[3]]];
      moving(wsvg.selectAll("line.leader").data(notes).join("line").attr("class", "leader").attr("stroke", "currentColor")
        .style("color", "var(--ink-2)"), dur)
        .attr("x1", ([n]) => wx(xOf(hand(n)))).attr("y1", ([n]) => wy(hand(n).p))
        .attr("x2", ([n, , [dx]]) => wx(xOf(hand(n))) + dx * 0.9).attr("y2", ([n, , [, dy]]) => wy(hand(n).p) + dy * 0.9 - (dy > 0 ? 10 : -3));
      moving(wsvg.selectAll("text.note-label").data(notes).join("text").attr("class", "label note-label"), dur)
        .attr("x", ([n, , [dx]]) => wx(xOf(hand(n))) + dx).attr("y", ([n, , [, dy]]) => wy(hand(n).p) + dy)
        .attr("text-anchor", ([, , [, , a]]) => a)
        .text(([n, t]) => `${t}: ${pct(hand(n).p)}%`);
      wsvg.selectAll("line.leader").lower();
      wsvg.selectAll("circle.hit").raise();

      const [mx, ma] = M.misses(H, f), [cx, ca] = M.misses(H, fitC), [vx, va] = M.misses(H, fitV);
      $("worth-note").innerHTML = `Each dot is one of the <b>125 starting hands</b> of A, coloured by how many 1s it holds; the dashed
        curve is a logistic model fitted to them. ${state.measure === "value"
          ? `Weighing the cards, it misses by up to <b>${fix(mx)} points</b> (${fix(ma, 2)} on average); simply counting them misses by up to ${fix(cx)}.`
          : `Counting the court cards misses by up to <b>${fix(mx)} points</b> (${fix(ma, 2)} on average): at each count, hands with more 1s win more.
             Weighing them misses by up to ${fix(vx)} (${fix(va, 2)}).`}`;
      $("worth-legend").innerHTML = `<span class="key">A's 1s:</span>${ones.map((col, i) =>
        `<span class="key"><svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="${col}" stroke="var(--dot-edge)"/></svg>${i}</span>`).join("")}
        <span class="key"><svg width="26" height="10" aria-hidden="true"><line x1="1" y1="5" x2="25" y2="5" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4"/></svg>model</span>`;
    }

    function renderValues() {
      const rows = [1, 2, 3].map((v) => `<div class="row"><span class="tile v${v}">${v}</span>
        <span class="num">${v === 1 ? "1" : fix(fitV.rel[v - 1], 2)}</span>
        <span class="bar" style="width:${(9 * fitV.rel[v - 1]).toFixed(2)}rem"></span></div>`).join("");
      $("values").innerHTML = `${rows}<p>A 1 is worth about <b>${fix(1 / fitV.rel[1])} 2s</b> or <b>${fix(1 / fitV.rel[2])} 3s</b>:
        the card that asks for the smallest payment is worth the most. All twelve court cards add up to ${fix(fitV.total, 2)}.</p>
        <p>The weights are the slopes of the model, logit P(A wins) = c + w₁(n₁−2) + w₂(n₂−2) + w₃(n₃−2), relative to a 1's.</p>`;
    }

    function wireWorth() {
      const t = $("worth-tip"), box = $("worth-chart");
      const hit = wsvg.append("circle").attr("class", "hit").attr("r", 7).style("display", "none");
      wsvg.on("pointermove", (e) => {
        const [x, y] = d3.pointer(e, wsvg.node());
        const i = delaunay.find(x, y), h = H[i];
        const hx = wx(xOf(h)), hy = wy(h.p);
        const scale = wsvg.node().getBoundingClientRect().width / WW;
        if (Math.hypot(hx - x, hy - y) * scale > 24) { hit.style("display", "none"); return hide(t); }
        hit.style("display", null).attr("cx", hx).attr("cy", hy).style("fill", list("--ones")[h.n[0]]).raise();
        const b = box.getBoundingClientRect();
        tip(t, b, e.clientX - b.left, e.clientY - b.top, handTip(h) + `<div class="f">${state.measure === "value"
          ? `inferred value ${fix(M.value(fitV, h.n), 2)}` : `${h.n[0] + h.n[1] + h.n[2]} court cards`}</div>`);
      });
      wsvg.on("pointerleave", () => { hit.style("display", "none"); hide(t); });
    }

    // ------------------------------------------------------------ lengths

    const LW = 600, LH = 330, lm = { l: 60, r: 18, t: 16, b: 42 };

    function renderDist() {
      const unit = state.unit, hist = LEN.lengths[unit], s = M.summary(hist), N = s.games;
      // while the search is unfinished, the random sample (unbiased) beside it
      const cmp = partial ? D.lengths[unit] : null, cN = cmp ? M.summary(cmp).games : 0;
      const cshare = (n) => (n < cmp.length ? cmp[n] / cN : 0);
      const from = s.min, to = s.p999;
      const pts = d3.range(from, to + 1).map((n) => [n, hist[n] / N]);
      const cpts = cmp ? d3.range(from, to + 1).map((n) => [n, cshare(n)]) : [];
      const peak = pts.reduce((a, b) => (b[1] > a[1] ? b : a));
      const x = d3.scaleLinear([from, to], [lm.l, LW - lm.r]);
      const y = d3.scaleLinear([0, Math.max(peak[1], ...cpts.map((p) => p[1])) * 1.12], [LH - lm.b, lm.t]);
      const svg = d3.select("#dist-svg").attr("viewBox", [0, 0, LW, LH]);
      svg.selectAll("*").remove();
      svg.append("g").attr("class", "grid").attr("transform", `translate(${lm.l},0)`)
        .call(d3.axisLeft(y).ticks(5).tickSize(-(LW - lm.l - lm.r)).tickFormat(""));
      svg.append("g").attr("class", "axis").attr("transform", `translate(${lm.l},0)`)
        .call(d3.axisLeft(y).ticks(5).tickFormat((v) => `${+(100 * v).toFixed(2)}%`));
      svg.append("g").attr("class", "axis").attr("transform", `translate(0,${LH - lm.b})`).call(d3.axisBottom(x).ticks(8).tickFormat(d3.format(",")));
      svg.append("text").attr("class", "axis-title").attr("x", lm.l + (LW - lm.l - lm.r) / 2).attr("y", LH - 6).attr("text-anchor", "middle")
        .text(`${unit} in the game (up to the 99.9th percentile, ${fmt(to)})`);
      const line = d3.line().x((p) => x(p[0])).y((p) => y(p[1]));
      svg.append("path").attr("class", "area").attr("d", d3.area().x((p) => x(p[0])).y0(y(0)).y1((p) => y(p[1]))(pts));
      svg.append("path").attr("class", "line").attr("d", line(pts));
      if (cmp) {
        svg.append("path").attr("class", "line cmp").attr("d", line(cpts));
        const lx = LW - lm.r - 196, ly = lm.t + 10;
        [["line", `full search so far (${fix(100 * R.fraction)}% of deals)`], ["line cmp", `random sample (${pow10(Math.round(Math.log10(S.games)))} deals)`]]
          .forEach(([cls, label], k) => {
            svg.append("line").attr("class", cls).attr("x1", lx).attr("x2", lx + 22).attr("y1", ly + 17 * k).attr("y2", ly + 17 * k);
            svg.append("text").attr("class", "label").attr("x", lx + 28).attr("y", ly + 17 * k + 4).text(label);
          });
      }
      const marks = [[s.median, `median ${fmt(s.median)}`, "start"], [s.mean, `mean ${fix(s.mean, unit === "cards" ? 0 : 1)}`, "start"]];
      marks.forEach(([v, label], k) => {
        const ly = y(peak[1] * (0.74 - 0.12 * k));
        svg.append("line").attr("class", "mark").attr("x1", x(v)).attr("x2", x(v)).attr("y1", ly - 10).attr("y2", LH - lm.b);
        svg.append("text").attr("class", "label").attr("x", x(v) + 5).attr("y", ly).text(label);
      });
      svg.append("text").attr("class", "label").attr("x", x(peak[0]) + 7).attr("y", y(peak[1]) + 4)
        .text(`peak: ${fmt(peak[0])} ${unit} (${fix(100 * peak[1], 2)}% of games)`);
      const cross = svg.append("line").attr("class", "cross").style("display", "none");
      const dot = svg.append("circle").attr("class", "hit").attr("r", 4).style("display", "none");
      const surv = M.survival(hist);
      svg.on("pointermove", (e) => {
        const [px] = d3.pointer(e, svg.node());
        const n = Math.round(x.invert(px));
        if (n < from || n > to) { cross.style("display", "none"); dot.style("display", "none"); return hide($("dist-tip")); }
        cross.style("display", null).attr("x1", x(n)).attr("x2", x(n)).attr("y1", lm.t).attr("y2", LH - lm.b);
        dot.style("display", null).attr("cx", x(n)).attr("cy", y(hist[n] / N));
        const b = $("dist-chart").getBoundingClientRect();
        tip($("dist-tip"), b, e.clientX - b.left, e.clientY - b.top, `<div class="t">${fmt(n)} ${unit}</div>
          <div>exactly ${fmt(n)}: ${fix(100 * hist[n] / N, 3)}% of games</div><div>${fmt(n)} or more: ${fix(100 * surv[n], 2)}%</div>`
          + (cmp ? `<div class="f">random sample: ${fix(100 * cshare(n), 3)}% exactly ${fmt(n)}</div>` : ""));
      });
      svg.on("pointerleave", () => { cross.style("display", "none"); dot.style("display", "none"); hide($("dist-tip")); });
    }

    function renderTail() {
      const unit = state.unit, hist = LEN.lengths[unit], t = LEN.tail[unit], s = M.summary(hist), N = s.games;
      const surv = M.survival(hist);
      const far = M.longest(t, D.all_deals), done = !!R && !partial;
      const xmax = Math.max(far, s.max) * 1.06;
      const yminExp = Math.floor(Math.log10(1 / D.all_deals)) - 1;  // a decade of room below one deal in all
      const x = d3.scaleLinear([0, xmax], [lm.l, LW - lm.r]);
      const y = d3.scaleLog([10 ** yminExp, 1], [LH - lm.b, lm.t]);
      const svg = d3.select("#tail-svg").attr("viewBox", [0, 0, LW, LH]);
      svg.selectAll("*").remove();
      const yt = d3.range(0, yminExp - 1, -3).map((k) => 10 ** k);
      svg.append("g").attr("class", "grid").attr("transform", `translate(${lm.l},0)`).call(d3.axisLeft(y).tickValues(yt).tickSize(-(LW - lm.l - lm.r)).tickFormat(""));
      svg.append("g").attr("class", "axis").attr("transform", `translate(${lm.l},0)`)
        .call(d3.axisLeft(y).tickValues(yt).tickFormat((v) => pow10(Math.round(Math.log10(v)))));
      svg.append("g").attr("class", "axis").attr("transform", `translate(0,${LH - lm.b})`).call(d3.axisBottom(x).ticks(7).tickFormat(d3.format(",")));
      svg.append("text").attr("class", "axis-title").attr("x", lm.l + (LW - lm.l - lm.r) / 2).attr("y", LH - 6).attr("text-anchor", "middle").text(`${unit} in the game`);
      // one deal in all deals (and one game in the sample, when the lengths are the sample's)
      const refs = [[1 / D.all_deals, `one deal in ${fix(D.all_deals / 1e12)} trillion (all deals)`]];
      if (!R) refs.unshift([1 / N, `one game in ${pow10(Math.round(Math.log10(N)))} (the sample)`]);
      for (const [p, label] of refs) {
        svg.append("line").attr("class", "ref").attr("x1", lm.l).attr("x2", LW - lm.r).attr("y1", y(p)).attr("y2", y(p));
        svg.append("text").attr("x", lm.l + 6).attr("y", y(p) - 5).text(label);
      }
      const obs = d3.range(0, s.max + 1).map((n) => [n, surv[n]]);
      svg.append("path").attr("class", "line").attr("d", d3.line().x((p) => x(p[0])).y((p) => y(p[1]))(obs));
      svg.append("path").attr("class", "fit")
        .attr("d", d3.line().x((n) => x(n)).y((n) => y(M.fitAt(t, n)))([t.lo, done ? s.max : far]));
      svg.append("text").attr("class", "label loop").attr("x", x(t.hi) + 8).attr("y", y(M.fitAt(t, t.hi)) - 8)
        .text(`exponential fit: halves every ${fix(t.halving)} ${unit}`);
      const pts = [R ? [s.max, 1 / N, `longest ${partial ? "so far" : "of all deals"}: ${fmt(s.max)}`, "end", -12, 4]
                     : [s.max, 1 / N, `longest of the sample: ${fmt(s.max)}`, "start", 8, -7]];
      if (!done) pts.push([far, 1 / D.all_deals, `expected longest of all deals: ≈ ${roundTo10(far)}`, "end", -6, 17]);
      for (const [n, p, label, anchor, dx, dy] of pts) {
        svg.append("circle").attr("class", "hit").attr("r", 4).attr("cx", x(n)).attr("cy", y(p));
        svg.append("text").attr("class", "label").attr("x", x(n) + dx).attr("y", y(p) + dy).attr("text-anchor", anchor).text(label);
      }
      const share = (p) => (p >= 1e-4 ? `${+(100 * p).toPrecision(3)}% of games` : `${p.toExponential(2)} of games`);
      const cross = svg.append("line").attr("class", "cross").style("display", "none");
      svg.on("pointermove", (e) => {
        const [px] = d3.pointer(e, svg.node());
        const n = Math.round(x.invert(px));
        if (n < 0 || n > xmax) { cross.style("display", "none"); return hide($("tail-tip")); }
        cross.style("display", null).attr("x1", x(n)).attr("x2", x(n)).attr("y1", lm.t).attr("y2", LH - lm.b);
        const seen = n <= s.max, p = seen ? surv[n] : M.fitAt(t, n);
        const b = $("tail-chart").getBoundingClientRect();
        tip($("tail-tip"), b, e.clientX - b.left, e.clientY - b.top, `<div class="t">${fmt(n)} ${unit} or more</div>
          <div>${seen ? `${share(p)} (${fmt(p * N)} games)` : `fit: ${share(p)}`}</div>
          <div class="f">${oneIn(p)}${seen ? (n >= t.lo ? `; the fit says ${share(M.fitAt(t, n))}` : "") : " (extrapolated)"}</div>`);
      });
      svg.on("pointerleave", () => { cross.style("display", "none"); hide($("tail-tip")); });
      let note = `Half of the games end within <b>${fmt(s.median)} ${unit}</b>; 99% within ${fmt(s.p99)}. Past
        ${fmt(t.lo)} ${unit} the share of games still going <b>halves every ${fix(t.halving)} ${unit}</b> (fitted over
        ${fmt(t.lo)}–${fmt(t.hi)}). `;
      note += done ? `The longest of all deals lasts ${fmt(s.max)} ${unit}.`
        : `If the tail stays exponential, the longest of all deals lasts about ${roundTo10(far)} ${unit}${R ? `; the search has found one of ${fmt(s.max)} so far` : ""}.`;
      // the longest games against the line: under an exponential tail, 5 or more expected for each one seen has odds below 1%
      const expAt = N * M.fitAt(t, s.max), obsAt = Math.round(surv[s.max] * N);
      if (!done && expAt >= 5 * obsAt) {
        note += ` But the longest games fall below the line: it expects about ${fmt(expAt)} games of ${fmt(s.max)} ${unit} or more
          among these ${fmt(N)}, and there ${obsAt === 1 ? "is one" : `are ${fmt(obsAt)}`}. So the longest of all deals is probably shorter than ${roundTo10(far)}.`;
      }
      if (partial) {
        note += `<br>These are the ${fmt(N)} finished games of the full search so far, ${fix(100 * R.fraction)}% of all deals. It
          goes through the deals in a fixed order that leaves those with court cards at the bottom of B's hand for last, so for
          now A is a little stronger (wins ${fix(100 * R.A / R.games)}%, against ${fix(100 * S.A / S.games)}% of random deals) and
          games are a little shorter: median ${fmt(s.median)} ${unit}, against ${fmt(M.summary(D.lengths[unit]).median)} in the
          random sample (dashed). The tail is the same: it halves every ${fix(D.tail[unit].halving)} ${unit} in the sample.`;
      }
      $("len-note").innerHTML = note;
    }

    // ------------------------------------------------------------ wiring

    function renderAll() {
      renderHeat();
      renderWorth();
      renderDist();
      renderTail();
    }

    function init() {
      renderTop();
      renderValues();
      renderAll();
      wireHeat();
      wireWorth();
      const on = (name, fn) => document.querySelectorAll(`input[name="${name}"]`).forEach((el) =>
        el.addEventListener("change", () => { state[name] = name === "by" ? +el.value : el.value; fn(); }));
      on("by", renderHeat);
      on("metric", renderHeat);
      on("measure", () => renderWorth(true));
      on("unit", () => { renderDist(); renderTail(); });
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", renderAll);
      CVCNav.report("stats", new URLSearchParams());
    }

    init();
  })();
}
