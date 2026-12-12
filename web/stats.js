// stats.js - statistics of random deals (stats.html). Data: data/stats.js (./viz.py site, from the
// output of cvc_sample in runs/random): per starting hand of A (n1, n2, n3 court cards of each
// kind) the games and A's wins, the length histograms, and the fits of analysis.py (card worth,
// exponential tail).
//
// StatsModel is pure: it derives what the page shows from the data (tested in node by
// web/tests/test_stats.mjs against the numbers of analysis.py); the rest draws it with D3.
// Texts: strings.js, "st." keys.

const StatsModel = (() => {
  "use strict";
  const comb = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };

  // Share of all deals in which A starts with n1 1s, n2 2s, n3 3s (exact).
  const share = (n1, n2, n3) => (comb(4, n1) * comb(4, n2) * comb(4, n3) * comb(28, 20 - n1 - n2 - n3)) / comb(40, 20);

  // The 125 starting hands: {n: [n1, n2, n3], games, A, p, cards, tricks (means of the finished
  // games), share}.
  const hands = (D) => D.hands.map(([n1, n2, n3, games, A, loop, steps, caps]) => ({
    n: [n1, n2, n3], games, A, loop, p: A / games,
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

  // Share still playing *after* n cards. The histogram excludes infinite deals.
  function stillPlaying(run) {
    let remaining = run.games;
    return run.lengths.cards.map(count => (remaining -= count) / run.games);
  }

  // Where the exponential tail fit expects one game of length n or more among `games` games.
  const longest = (t, games) => (t.a + Math.log(games)) / t.decay;
  const fitAt = (t, n) => Math.exp(t.a - t.decay * n);

  return { share, hands, value, model, curve, misses, byCount, lead, summary, survival, stillPlaying, longest, fitAt };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = StatsModel;
} else {
  (() => {
    "use strict";
    const $ = (id) => document.getElementById(id);
    const d3 = window.d3, D = window.CVC_STATS, DATA = window.CVC_DATA;
    const M = StatsModel;
    const { t } = CVCI18n;
    const fmt = (n) => CVCI18n.num(n);  // rounded
    const fix = (x, d = 1) => CVCI18n.num(x, d);
    const pct = (p) => (p === 0 ? "0" : p === 1 ? "100" : fix(100 * p, 1));  // as viz.pct
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    // phones: the drawings shrink to about half and their labels grow (stats.html), so wider margins and fewer ticks
    const PHONE = window.matchMedia("(max-width: 640px)").matches;
    const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const list = (name) => css(name).split(",").map((s) => s.trim());
    const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
    const pow10 = (k) => (k === 0 ? "1" : "10" + [...String(k)].map((c) => SUP[c]).join(""));
    const sci = (x, d) => { const e = Math.floor(Math.log10(x)); return `${fix(x / 10 ** e, d)} × ${pow10(e)}`; };  // 5,2 × 10¹³
    // A label's width, to keep it inside the chart in either language (an estimate while the page is hidden).
    const textWidth = (sel) => (sel.node().getComputedTextLength && sel.node().getComputedTextLength()) || 6 * sel.text().length;
    const oneIn = (p) => (p >= 0.5 ? `${fix(100 * p)}%` : t("st.onein", { x: p > 1e-6 ? fmt(1 / p) : sci(1 / p, 1) }));

    if (!d3 || !D) {
      $("intro").innerHTML = !d3 ? t("st.nod3") : t("st.nodata");
      return;
    }

    const H = M.hands(D);
    const hand = (n) => H[n[0] * 25 + n[1] * 5 + n[2]];
    const S = D.sample;
    const fitV = D.fit.value, fitC = D.fit.count;
    // panel: the one shown on phones (A holds that many of the `by` card); sel: the square tapped there ("n1n2n3")
    const state = { by: 1, metric: "p", measure: "value", unit: "cards", panel: 2, sel: null };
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
    const handText = (n) => t("st.hand", { a1: n[0], a2: n[1], a3: n[2] });
    const handTip = (h) => `<div class="t">${handText(h.n)}</div>
      <div>${t("st.tip.wins", { p: pct(h.p), m: pct(M.model(fitV, h.n)) })}</div>
      <div>${t("st.tip.len", { cards: h.cards, tricks: h.tricks })}</div>
      <div class="f">${t("st.tip.games", { games: h.games, share: 100 * h.share })}</div>`;

    // ------------------------------------------------------------ key numbers

    // The histogram counts finite games. Infinite games survive every threshold.
    function survivalPreview(summary) {
      const remaining = M.stillPlaying(R);
      const limit = summary.p99, slider = $("threshold");
      const x = n => 500 * n / limit, y = n => 161 - 156 * remaining[n];
      const line = d3.line().x(x).y(y)(d3.range(limit + 1));
      $("curve").setAttribute("d", line);
      $("area").setAttribute("d", line + "L500 161H0Z");
      slider.max = limit;
      slider.value = summary.median;
      $("limit").textContent = fmt(limit);
      function update() {
        const n = +slider.value;
        $("cursor").setAttribute("transform", `translate(${x(n)} 0)`);
        $("cursor").querySelector("circle").setAttribute("cy", y(n));
        $("share").innerHTML = t("st.running", { n, pct: remaining[n] * 100 });
        slider.setAttribute("aria-valuetext", $("share").textContent);
      }
      slider.addEventListener("input", update);
      update();
      $("survival").hidden = false;
      $("record-link").hidden = false;
    }

    function renderTop() {
      const sumC = M.summary(LEN.lengths.cards);
      const inf = DATA && DATA.cycles ? DATA.cycles.reduce((s, c) => s + c.deals, 0) : null;
      const sample = t("st.intro.sample", { games: S.games, all: D.all_deals });
      // once the search is complete, who wins, the lengths and the infinite deals are exact; the sample gives
      // the starting hands and card worth (marked *, with a footnote that checks it against the search)
      const exact = !!R && !partial;
      if (exact) survivalPreview(sumC);
      $("intro").innerHTML = exact ? t("st.intro.done", { games: R.games, median: sumC.median, max: sumC.max, inf: R.loop })
        : R ? t("st.intro.run", { sample, partial, pct: 100 * R.fraction, games: R.games })
          : t("st.intro.all", { sample });
      $("sample-note").hidden = !exact;
      document.querySelectorAll(".fn").forEach((a) => { a.hidden = !exact; });
      if (exact) $("sample-note").innerHTML = t("st.fn", { games: S.games, pS: (100 * S.A) / S.games, pR: (100 * R.A) / R.games });
      const far = roundTo10(M.longest(LEN.tail.cards, D.all_deals));
      const top = R && R.top && R.top[0];
      // four key numbers, each a link to where the page (or the site) says more: [number, label, detail, link, class]
      const cardsPlayed = n => t("st.f.v", { n, d: 0, unit: "cards" });
      const tiles = [
        exact
          ? [`${fix(100 * R.A / R.games, 2)}%`, t("st.t.won.k"), t("st.t.won.exact"), "#hands"]
          : [`${fix(100 * S.A / S.games, 2)}%`, t("st.t.won.k"), t("st.t.won.s"), "#hands"],
        [cardsPlayed(sumC.median), t("st.t.median.k", { partial }),
         t("st.t.median.s", { meanC: sumC.mean, partial, sample: M.summary(D.lengths.cards).median }), "#len"],
        R
          ? [cardsPlayed(R.longest.cards.n), t("st.t.longest.k", { partial }),
             t("st.t.longest.s", { p: R.longest.cards.outcome, tricks: top ? top[3] : 0 }), `game.html?deal=${R.longest.cards.deal}`]
          : [cardsPlayed(sumC.max), t("st.t.sample.k", { pow: pow10(Math.round(Math.log10(S.games))) }), t("st.t.sample.s", { far }), "#len"],
        exact
          ? [fmt(R.loop), t("st.t.inf.all"), t("st.t.inf.alls", { k: DATA && DATA.cycles ? DATA.cycles.length : 0 }), "basin.html", "loop"]
          : [fmt(S.loop), t("st.t.inf.k"), inf ? t("st.t.inf.s", { inf, k: DATA.cycles.length }) : "", "basin.html", "loop"],
      ];
      $("tiles").innerHTML = tiles.map(([v, k, s, href, cls]) => `<a class="tile-stat${cls ? ` ${cls}` : ""}" href="${href}">`
        + `<div class="v">${v}</div><div class="k">${k}</div>${s ? `<div class="s">${s}</div>` : ""}</a>`).join("");
      renderLongest();
      renderEndings();
      $("footer").textContent = t("st.footer", { games: S.games, seed: S.seed, rule: S.rule })
        + (R ? t("st.footer.run", { shards: R.shards, of: R.of, pct: 100 * R.fraction }) : "")
        + (DATA && DATA.generated ? " " + t("home.footer", { date: DATA.generated }) : "");
    }

    // ------------------------------------------------------------ the longest games (full search)

    const mini = (deal) => `<span class="minideal" role="img" aria-label="${deal}">${[...deal].map((v, i) =>
      (i === 20 ? '<i class="gap"></i>' : "") + `<i class="v${v}"></i>`).join("")}</span>`;

    // R.top: [deal, winner, cards, tricks, cards before it reaches R.merge.deal (or null)]. The record first (a link to
    // its replay), where the longest games merge, then their table: folded on phones, where the rank and deal columns
    // are hidden and "watch" becomes a play button (stats.html).
    const PLAY = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2.6v10.8L13.4 8z"/></svg>';
    function renderLongest() {
      const T = R && R.top, J = R && R.merge;
      $("longest").hidden = $("jump-longest").hidden = !(T && T.length);
      if (!(T && T.length)) return;
      const [deal0, p0, cards0, tricks0] = T[0];
      $("record").setAttribute("href", `game.html?deal=${deal0}`);
      $("record").innerHTML = `<div class="v">${t("st.f.v", { n: cards0, d: 0, unit: "cards" })}</div><div class="k">${t("st.rec.k", { partial })}</div>`
        + `<div class="s">${t("st.t.longest.s", { p: p0, tricks: tricks0 })}</div><span class="play">${PLAY}<span>${t("st.top.watch")}</span></span>`;
      const rows = T.map(([deal, p, cards, tricks, before], i) => `<tr>
        <td class="num muted rank">${i + 1}</td><td class="num">${fmt(cards)}</td><td class="num">${fmt(tricks)}</td><td>${p}</td>
        <td class="deal">${mini(deal)}</td>${J ? `<td class="num">${before === null ? "" : t("st.top.after", { n: before })}</td>` : ""}
        <td><a class="watch" href="game.html?deal=${deal}">${PLAY}<span>${t("st.top.watch")}</span></a></td></tr>`).join("");
      $("top").innerHTML = `<table class="top"><thead><tr><th class="num rank">#</th><th class="num">${t("st.top.cards")}</th>
        <th class="num">${t("st.top.tricks")}</th><th>${t("st.top.winner")}</th><th class="deal">${t("st.top.deal")}</th>
        ${J ? `<th class="num">${t("st.top.joins")}</th>` : ""}<th></th></tr></thead><tbody>${rows}</tbody></table>`;
      $("top-note").innerHTML = J
        ? `<p class="note">${t("st.top.merge", { games: J.games, k: T.length, partial, within: J.within, steps: J.steps })}</p>`
          + `<p class="note"><a href="game.html?deal=${J.deal}">${t("st.top.common")}</a></p>`
        : `<p class="note">${t("st.top.note", { k: T.length, partial })}</p>`;
      $("top-sum").textContent = t("st.top.list", { k: T.length, partial });
      $("top-list").open = !PHONE;
    }

    // ------------------------------------------------------------ endings (full search, complete)

    // R.endings: every game of 4096+ cards, grouped by the ending it shares (games that reach the same
    // trick start play the same cards from there on), the group of the longest game first. Each group is
    // a tree: [deal, winner, cards, cards still to play where it meets an earlier (longer) game, the
    // index of that game]; its first game, the longest, has [.., 0, null]. x: cards still to play
    // (games aligned at their end). Each deal is a branch from its first card to where it meets a longer
    // one; under the longest game, a band as wide as the deals already on it. Only the groups with the
    // longest games are drawn.
    const ENDINGS_SHOWN = 14;
    function renderEndings() {
      const ALL = R && !partial && R.endings;
      $("ends-card").hidden = !(ALL && ALL.length);
      if (!(ALL && ALL.length)) return;
      // where each game reaches its group's longest game: where it meets it, or where the game it meets does
      const reach = ALL.map((f) => f.reduce((j, [, , cards, meet, into], k) => { j[k] = into === null ? cards : into === 0 ? meet : j[into]; return j; }, []));
      const RV = ALL.slice(0, ENDINGS_SHOWN), all = ALL.flat(), games = RV.flat(), maxN = d3.max(RV, (f) => f.length);
      const within = d3.max(ALL.flatMap((f, i) => f.map((g, k) => g[2] - reach[i][k]))), shortest = d3.min(all, (g) => g[2]);
      // as wide as its card (at least 640), so the text keeps its size and the branches get the room
      const P = 38, m = PHONE ? { l: 66, r: 72, t: 26, b: 54 } : { l: 50, r: 62, t: 24, b: 44 }, W = Math.max(640, $("ends-chart").clientWidth || 820), Hh = m.t + RV.length * P + m.b;
      const hi = Math.ceil((d3.max(games, (g) => g[2]) + 20) / 100) * 100;
      const lo = Math.floor((d3.min(RV.flatMap((f, i) => reach[i])) - 1) / 50) * 50;
      const x = d3.scaleLinear([hi, lo], [m.l, W - m.r]);
      const half = (n) => 0.8 + (5.2 * n) / maxN;        // half the band's width, by the deals on the longest game
      const rise = (k) => 2 + 0.32 * k;                   // a branch starts farther out the more cards it plays first
      const smooth = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
      const yc = (i) => m.t + P * (i + 0.5);
      // each game's branch: from (xs, y0) to where it meets a longer game at xe, on that game's curve;
      // the branches off the longest game alternate sides, and their own branches follow them
      const geo = RV.map((f, i) => {
        const G = [];
        let n = 0;
        f.forEach(([, , cards, meet, into], k) => {
          if (into === null) { G[k] = { xs: x(cards), xe: x(lo), y0: yc(i), into, y: () => yc(i) }; return; }
          const side = into === 0 ? (n++ % 2 ? 1 : -1) : G[into].side, xs = x(cards), xe = x(meet), yA = G[into].y(xe);
          const y0 = cards === meet ? yA : yA + side * rise(cards - meet);
          G[k] = { xs, xe, y0, into, side, y: (v) => (xs === xe ? yA : y0 + (yA - y0) * smooth((v - xs) / (xe - xs))) };
        });
        return G;
      });
      const curve = (g, from, to) => d3.range(13).map((s) => { const v = from + ((to - from) * s) / 12; return [v, g.y(v)]; });
      const line = d3.line();

      const box = (v, k, cls) => `<div class="box${cls ? ` ${cls}` : ""}"><div class="v">${fmt(v)}</div><div class="k">${k}</div></div>`;
      $("ends-duo").innerHTML = box(all.length, t("st.ends.n.k", { min: shortest })) + box(ALL.length, t("st.ends.k.k"), "loop");
      const svg = d3.select("#ends-svg").attr("viewBox", [0, 0, W, Hh])
        .attr("aria-label", t("st.ends.aria", { games: all.length, k: ALL.length, shown: RV.length }));
      svg.selectAll("*").remove();
      const ticks = [lo, ...d3.range(Math.ceil((lo + 1) / 100) * 100, hi + 1, 100)];
      svg.append("g").attr("class", "grid").attr("transform", `translate(0,${Hh - m.b})`)
        .call(d3.axisBottom(x).tickValues(ticks).tickSize(-(Hh - m.t - m.b)).tickFormat(""));
      svg.append("g").attr("class", "axis").attr("transform", `translate(0,${Hh - m.b})`).call(d3.axisBottom(x).tickValues(ticks).tickFormat((v) => (PHONE && v % 100 ? "" : fmt(v))));
      svg.append("text").attr("class", "axis-title").attr("x", (m.l + W - m.r) / 2).attr("y", Hh - 8).attr("text-anchor", "middle")
        .text(t("st.ends.x", { lo }));
      // the column of deal counts, right-aligned, so a long header ("configurazioni") grows into the empty top margin
      svg.append("text").attr("class", "label rl").attr("x", W - 4).attr("y", m.t - 8).attr("text-anchor", "end").text(t("st.ends.deals"));
      RV.forEach((f, i) => {
        const y = yc(i), G = geo[i], g = svg.append("g");
        // after the k-th deal reaches the longest game, k of them play the same cards
        const pts = reach[i].slice().sort((a, b) => b - a).map((c, k) => [x(c), k + 1]).concat([[x(lo), f.length]]);
        g.append("path").attr("class", "band")
          .attr("d", d3.area().curve(d3.curveStepAfter).x((p) => p[0]).y0((p) => y + half(p[1])).y1((p) => y - half(p[1]))(pts));
        g.append("path").attr("class", "trunk").attr("d", `M${G[0].xs},${y}H${x(lo)}`);
        G.forEach((b, k) => { if (k && b.xs !== b.xe) g.append("path").attr("class", "branch").attr("d", line(curve(b, b.xs, b.xe))); });
        G.forEach((b, k) => { if (k) g.append("circle").attr("class", "start").attr("cx", b.xs).attr("cy", b.y0).attr("r", 1.7); });
        g.append("circle").attr("class", "src").attr("cx", G[0].xs).attr("cy", y).attr("r", 3.2);
        g.append("text").attr("class", "label rl").attr("x", G[0].xs - 7).attr("y", y).attr("dy", "0.35em").attr("text-anchor", "end").text(fmt(f[0][2]));
        g.append("text").attr("class", "label").attr("x", W - 4).attr("y", y).attr("dy", "0.35em").attr("text-anchor", "end").text(fmt(f.length));
      });

      $("ends-note").innerHTML = t("st.ends.within", { within });
      $("ends-how").innerHTML = t("st.ends.how", { k: ALL.length, shown: RV.length });
      const key = (n) => `<svg width="30" height="14" aria-hidden="true"><rect class="band" x="0" y="${7 - half(n)}" width="30" height="${2 * half(n)}"/>
        <line class="trunk" x1="0" x2="30" y1="7" y2="7"/></svg>`;
      $("ends-legend").innerHTML = `<span class="key">${[1, 50, 100].filter((n) => n <= maxN).map((n) => `${key(n)}<span>${fmt(n)}</span>`).join(" ")}
        <span>${t("st.ends.leg.w")}</span></span><span class="key"><svg width="30" height="12" aria-hidden="true"><path class="branch" d="M2,3C14,3 18,10 30,10"/>
        <circle class="start" cx="2" cy="3" r="2"/></svg><span>${t("st.ends.leg.dot")}</span></span>`;

      // hover: the nearest deal in the row (its first card) and its way to the end, else the group;
      // click a deal to watch it
      const route = svg.append("path").attr("class", "route").style("display", "none");
      const ring = svg.append("circle").attr("class", "hit").attr("r", 4.5).style("display", "none");
      let cur = null, armed;  // on touch, the first tap shows the deal and a second one opens it
      const off = () => { cur = null; ring.style("display", "none"); route.style("display", "none"); svg.classed("over", false); hide($("ends-tip")); };
      const move = (e) => {
        const [px, py] = d3.pointer(e, svg.node()), i = Math.floor((py - m.t) / P), f = RV[i], G = geo[i];
        if (!f || px < G[0].xs - 10 || px > x(lo)) return off();
        const near = d3.least(G.map((b, k) => [k, Math.hypot(b.xs - px, b.y0 - py)]), (d) => d[1]);
        const box = $("ends-chart").getBoundingClientRect();
        let html;
        if (near[1] <= (e.pointerType === "touch" ? 24 : 10)) {
          const k = near[0], [deal, p, cards, meet, into] = f[k], after = cards - reach[i][k];
          const pts = [];
          for (let a = k, from = G[k].xs; ; from = G[a].xe, a = G[a].into) {
            pts.push(...curve(G[a], from, G[a].into === null ? x(lo) : G[a].xe));
            if (G[a].into === null) break;
          }
          cur = deal;
          ring.style("display", null).attr("cx", G[k].xs).attr("cy", G[k].y0);
          route.style("display", null).attr("d", line(pts));
          const how = into === null ? t("st.ends.tip.src", { i: i + 1 })
            : into === 0 ? (cards === meet ? t("st.ends.tip.on", { i: i + 1 }) : t("st.ends.tip.join", { after, left: meet }))
              : cards === meet ? t("st.ends.tip.onbranch", { after }) : t("st.ends.tip.meet", { meet: cards - meet, after });
          html = `<div class="t">${t("st.ends.tip.game", { cards, p })}</div><div>${how}</div>
            <div>${mini(deal)}</div><div class="f">${t("st.ends.tip.click")}</div>`;
        } else {
          cur = null;
          ring.style("display", "none");
          route.style("display", "none");
          const c = Math.round(x.invert(px));
          html = t("st.ends.tip.group", { i: i + 1, n: f.length, max: f[0][2], min: f[f.length - 1][2], c, on: reach[i].filter((j) => j >= c).length });
        }
        svg.classed("over", !!cur);
        tip($("ends-tip"), box, e.clientX - box.left, e.clientY - box.top, html);
      };
      svg.on("pointermove", move).on("pointerleave", off)
        .on("pointerdown", (e) => { armed = e.pointerType === "touch" ? cur : undefined; move(e); })
        .on("click", () => { if (cur && (armed === undefined || armed === cur)) location.href = `game.html?deal=${cur}`; });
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
            cells.push(`<rect class="cell${n.join("") === state.sel ? " sel" : ""}" data-n="${n.join("")}" x="${x + 1}" y="${y + 1}" width="${CS - 2}" height="${CS - 2}" rx="3" fill="${fill}"/>`
              + `<text class="val" x="${x + CS / 2}" y="${y + CS / 2 + 4}" style="fill:${textOn(fill)}">${state.metric === "p" ? pct(val) : fmt(val)}</text>`);
          }
        }
        const ticks = [0, 1, 2, 3, 4].map((u) => `<text x="${ML + u * CS + CS / 2}" y="${MT + 5 * CS + 13}" text-anchor="middle">${u}</text>`
          + `<text x="${ML - 6}" y="${MT + (4 - u) * CS + CS / 2 + 4}" text-anchor="end">${u}</text>`).join("");
        const title = t("st.panel", { v, by: state.by });
        return `<svg${v === state.panel ? ' class="on"' : ""} viewBox="0 0 ${W} ${Ht}" role="img" aria-label="${title}">
          <text class="panel-title" x="${ML}" y="14">${title}</text>
          ${cells.join("")}${ticks}
          <text class="axis-title" x="${ML + 2.5 * CS}" y="${MT + 5 * CS + 30}" text-anchor="middle">${t("st.panel.axis", { c: c + 1 })}</text>
          <text class="axis-title" transform="translate(${ML - 24},${MT + 2.5 * CS}) rotate(-90)" text-anchor="middle">${t("st.panel.axis", { c: r + 1 })}</text>
        </svg>`;
      }).join("");

      $("heat-note").innerHTML = state.metric === "p"
        ? t("st.heat.p", { by: state.by, r: r + 1, c: c + 1 })
        : t("st.heat.len");
      const legend = state.metric === "p"
        ? rampSVG(color, [0, 0.25, 0.5, 0.75, 1], (u) => `${Math.round(100 * u)}%`, 0, 1) + `<span>${t("st.heat.leg.p")}</span>`
        : rampSVG(color, [50, 100, 150, 200].filter((u) => u >= d3.min(lens) && u <= d3.max(lens)), fmt, d3.min(lens), d3.max(lens))
          + `<span>${t("st.heat.leg.len", { lo: d3.min(lens), hi: d3.max(lens) })}</span>`;
      $("heat-legend").innerHTML = legend;
      $("heat-pick-k").textContent = t("st.pick", { by: state.by });
      $("heat-pick").setAttribute("aria-label", t("st.pick", { by: state.by }));
      renderRead();
    }

    // phones: the tapped square of the panel shown, in words (else how to get it)
    function renderRead() {
      const n = state.sel && [...state.sel].map(Number);
      $("heat-read").innerHTML = n && n[state.by - 1] === state.panel ? handTip(hand(n)) : `<span class="hint">${t("st.read.hint")}</span>`;
    }

    function rampSVG(color, ticks, label, lo, hi) {
      const w = 220, x = (u) => 14 + ((u - lo) / (hi - lo)) * w;
      const stops = d3.range(11).map((i) => `<stop offset="${i / 10}" stop-color="${color(lo + (i / 10) * (hi - lo))}"/>`).join("");
      const id = "g" + Math.random().toString(36).slice(2, 8);
      return `<svg width="${w + 28}" height="30" aria-hidden="true"><defs><linearGradient id="${id}">${stops}</linearGradient></defs>
        <rect x="14" y="2" width="${w}" height="10" rx="2" fill="url(#${id})"/>
        ${ticks.map((u) => `<line x1="${x(u)}" x2="${x(u)}" y1="12" y2="16" stroke="currentColor" opacity="0.5"/><text x="${x(u)}" y="27" text-anchor="middle">${label(u)}</text>`).join("")}</svg>`;
    }

    function wireHeat() {
      const box = $("heat").parentElement, el = $("heat-tip");
      $("heat").addEventListener("pointerover", (e) => {
        const cell = e.target.closest && e.target.closest("rect.cell");
        document.querySelectorAll("#heat rect.on").forEach((x) => x.classList.remove("on"));
        if (!cell) return hide(el);
        cell.classList.add("on");
        const h = hand([...cell.dataset.n].map(Number)), b = box.getBoundingClientRect(), r = cell.getBoundingClientRect();
        tip(el, b, r.right - b.left - 6, r.top - b.top + r.height / 2, handTip(h));
      });
      $("heat").addEventListener("click", (e) => {
        const cell = e.target.closest && e.target.closest("rect.cell");
        if (!cell) return;
        state.sel = cell.dataset.n;
        document.querySelectorAll("#heat rect.sel").forEach((x) => x.classList.remove("sel"));
        cell.classList.add("sel");
        renderRead();
      });
      $("heat").addEventListener("pointerleave", () => {
        hide(el);
        document.querySelectorAll("#heat rect.on").forEach((x) => x.classList.remove("on"));
      });
    }

    // ------------------------------------------------------------ card worth

    const WW = 640, WH = 380, wm = { l: PHONE ? 70 : 52, r: 16, t: 14, b: PHONE ? 54 : 46 };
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
        .call(d3.axisLeft(wy).tickValues([0, 0.25, 0.5, 0.75, 1]).tickFormat((u) => `${100 * u}%`));
      g.append("g").attr("class", "axis").attr("transform", `translate(0,${WH - wm.b})`)
        .call(d3.axisBottom(wx).ticks(state.measure === "value" ? 8 : 12).tickFormat(d3.format("d")));
      g.append("text").attr("class", "axis-title").attr("x", wm.l + (WW - wm.l - wm.r) / 2).attr("y", WH - 8).attr("text-anchor", "middle")
        .text(state.measure === "value"
          ? t("st.worth.x.value", { r2: fitV.rel[1], r3: fitV.rel[2] })
          : t("st.worth.x.count"));
      g.append("text").attr("class", "axis-title").attr("transform", `translate(14,${(WH - wm.b + wm.t) / 2}) rotate(-90)`)
        .attr("text-anchor", "middle").text(t("st.pA"));
      g.append("line").attr("class", "ref").attr("x1", wm.l).attr("x2", WW - wm.r).attr("y1", wy(0.5)).attr("y2", wy(0.5));
      g.append("line").attr("class", "ref").attr("x1", wx(total / 2)).attr("x2", wx(total / 2)).attr("y1", wm.t).attr("y2", WH - wm.b);
      g.append("text").attr("x", wx(total / 2) + 4).attr("y", wm.t + 11).text(t("st.equal"));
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
      const notes = [[[4, 0, 0], t("st.four1"), place[1]], [[0, 0, 4], t("st.four3"), place[3]]];
      moving(wsvg.selectAll("line.leader").data(notes).join("line").attr("class", "leader").attr("stroke", "currentColor")
        .style("color", "var(--ink-2)"), dur)
        .attr("x1", ([n]) => wx(xOf(hand(n)))).attr("y1", ([n]) => wy(hand(n).p))
        .attr("x2", ([n, , [dx]]) => wx(xOf(hand(n))) + dx * 0.9).attr("y2", ([n, , [, dy]]) => wy(hand(n).p) + dy * 0.9 - (dy > 0 ? 10 : -3));
      moving(wsvg.selectAll("text.note-label").data(notes).join("text").attr("class", "label note-label"), dur)
        .attr("x", ([n, , [dx]]) => wx(xOf(hand(n))) + dx).attr("y", ([n, , [, dy]]) => wy(hand(n).p) + dy)
        .attr("text-anchor", ([, , [, , a]]) => a)
        .text(([n, label]) => `${label}: ${pct(hand(n).p)}%`);
      wsvg.selectAll("line.leader").lower();
      wsvg.selectAll("circle.hit").raise();

      const [mx, ma] = M.misses(H, f), [cx, ca] = M.misses(H, fitC), [vx, va] = M.misses(H, fitV);
      $("worth-note").innerHTML = t("st.worth.note", { value: state.measure === "value", mx, ma, cx, vx, va });
      $("worth-legend").innerHTML = `<span class="key">${t("st.worth.ones")}</span>${ones.map((col, i) =>
        `<span class="key"><svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="${col}" stroke="var(--dot-edge)"/></svg>${i}</span>`).join("")}
        <span class="key"><svg width="26" height="10" aria-hidden="true"><line x1="1" y1="5" x2="25" y2="5" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4"/></svg>${t("st.model")}</span>`;
    }

    // the estimated weights (ace = 1) as bars, before the chart they come from
    function renderValues() {
      const names = [t("st.name.1"), t("st.name.2"), t("st.name.3")];
      const rows = [1, 2, 3].map((v) => `<div class="row"><span class="tile v${v}">${v}</span><span class="name">${names[v - 1]}</span>
        <span class="num">${v === 1 ? "1" : fix(fitV.rel[v - 1], 2)}</span>
        <span class="bar" style="width:${(9 * fitV.rel[v - 1]).toFixed(2)}rem"></span></div>`).join("");
      $("values").innerHTML = `<p class="lead">${t("st.values.lead")}</p><div class="rows">${rows}</div>`
        + `<p>${t("st.values", { v2: 1 / fitV.rel[1], v3: 1 / fitV.rel[2] })}</p>`;
    }

    function wireWorth() {
      const el = $("worth-tip"), box = $("worth-chart");
      const hit = wsvg.append("circle").attr("class", "hit").attr("r", 7).style("display", "none");
      wsvg.on("pointermove", (e) => {
        const [x, y] = d3.pointer(e, wsvg.node());
        const i = delaunay.find(x, y), h = H[i];
        const hx = wx(xOf(h)), hy = wy(h.p);
        const scale = wsvg.node().getBoundingClientRect().width / WW;
        if (Math.hypot(hx - x, hy - y) * scale > 24) { hit.style("display", "none"); return hide(el); }
        hit.style("display", null).attr("cx", hx).attr("cy", hy).style("fill", list("--ones")[h.n[0]]).raise();
        const b = box.getBoundingClientRect();
        tip(el, b, e.clientX - b.left, e.clientY - b.top, handTip(h) + `<div class="f">${state.measure === "value"
          ? t("st.tip.value", { v: M.value(fitV, h.n) }) : t("st.tip.count", { n: h.n[0] + h.n[1] + h.n[2] })}</div>`);
      });
      wsvg.on("pointerleave", () => { hit.style("display", "none"); hide(el); });
    }

    // ------------------------------------------------------------ lengths

    const LW = 600, LH = 330, lm = { l: 60, r: 18, t: 16, b: PHONE ? 52 : 42 };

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
        .call(d3.axisLeft(y).ticks(5).tickFormat((v) => `${CVCI18n.dec(100 * v, 2)}%`));
      svg.append("g").attr("class", "axis").attr("transform", `translate(0,${LH - lm.b})`).call(d3.axisBottom(x).ticks(PHONE ? 5 : 8).tickFormat(fmt));
      svg.append("text").attr("class", "axis-title").attr("x", lm.l + (LW - lm.l - lm.r) / 2).attr("y", LH - 6).attr("text-anchor", "middle")
        .text(t("st.dist.x", { unit, to }));
      const line = d3.line().x((p) => x(p[0])).y((p) => y(p[1]));
      svg.append("path").attr("class", "area").attr("d", d3.area().x((p) => x(p[0])).y0(y(0)).y1((p) => y(p[1]))(pts));
      svg.append("path").attr("class", "line").attr("d", line(pts));
      if (cmp) {
        svg.append("path").attr("class", "line cmp").attr("d", line(cpts));
        const ly = lm.t + 10, key = svg.append("g");
        const w = d3.max([["line", t("st.dist.run", { pct: 100 * R.fraction })], ["line cmp", t("st.dist.sample", { pow: pow10(Math.round(Math.log10(S.games))) })]]
          .map(([cls, label], k) => {
            key.append("line").attr("class", cls).attr("x1", 0).attr("x2", 22).attr("y1", ly + 17 * k).attr("y2", ly + 17 * k);
            return textWidth(key.append("text").attr("class", "label").attr("x", 28).attr("y", ly + 17 * k + 4).text(label));
          }));
        key.attr("transform", `translate(${LW - lm.r - Math.max(196, 28 + w)},0)`);
      }
      $("dist-sub").textContent = t("st.dist.sub")
        + (R && !partial ? " " + t("st.dist.short", { min: M.summary(LEN.lengths.cards).min, zero: LEN.lengths.tricks[0] }) : "");
      const marks = [[s.median, t("st.median", { n: s.median }), "start"], [s.mean, t("st.mean", { n: s.mean, d: unit === "cards" ? 0 : 1 }), "start"]];
      marks.forEach(([v, label], k) => {
        const ly = y(peak[1] * (0.74 - 0.12 * k));
        svg.append("line").attr("class", "mark").attr("x1", x(v)).attr("x2", x(v)).attr("y1", ly - 10).attr("y2", LH - lm.b);
        svg.append("text").attr("class", "label").attr("x", x(v) + 5).attr("y", ly).text(label);
      });
      svg.append("text").attr("class", "label").attr("x", x(peak[0]) + 7).attr("y", y(peak[1]) + 4)
        .text(t("st.peak", { n: peak[0], unit, pct: 100 * peak[1] }));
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
        tip($("dist-tip"), b, e.clientX - b.left, e.clientY - b.top,
          t("st.dist.tip", { n, unit, exact: (100 * hist[n]) / N, more: 100 * surv[n], cmp: !!cmp, c: cmp ? 100 * cshare(n) : 0 }));
      });
      svg.on("pointerleave", () => { cross.style("display", "none"); dot.style("display", "none"); hide($("dist-tip")); });
    }

    function renderTail() {
      const unit = state.unit, hist = LEN.lengths[unit], tl = LEN.tail[unit], s = M.summary(hist), N = s.games;
      const surv = M.survival(hist);
      const far = M.longest(tl, D.all_deals), done = !!R && !partial;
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
      svg.append("g").attr("class", "axis").attr("transform", `translate(0,${LH - lm.b})`).call(d3.axisBottom(x).ticks(7).tickFormat(fmt));
      svg.append("text").attr("class", "axis-title").attr("x", lm.l + (LW - lm.l - lm.r) / 2).attr("y", LH - 6).attr("text-anchor", "middle")
        .text(t("st.tail.x", { unit }));
      // one deal in all deals (and one game in the sample, when the lengths are the sample's)
      const refs = [[1 / D.all_deals, t("st.ref.all", { tr: D.all_deals / 1e12 })]];
      if (!R) refs.unshift([1 / N, t("st.ref.sample", { pow: pow10(Math.round(Math.log10(N))) })]);
      for (const [p, label] of refs) {
        svg.append("line").attr("class", "ref").attr("x1", lm.l).attr("x2", LW - lm.r).attr("y1", y(p)).attr("y2", y(p));
        svg.append("text").attr("x", lm.l + 6).attr("y", y(p) - 5).text(label);
      }
      const obs = d3.range(0, s.max + 1).map((n) => [n, surv[n]]);
      svg.append("path").attr("class", "line").attr("d", d3.line().x((p) => x(p[0])).y((p) => y(p[1]))(obs));
      svg.append("path").attr("class", "fit")
        .attr("d", d3.line().x((n) => x(n)).y((n) => y(M.fitAt(tl, n)))([tl.lo, done ? s.max : far]));
      const fitLabel = svg.append("text").attr("class", "label loop").text(t("st.fit", { h: tl.halving, unit }));
      const at = Math.max(tl.lo, Math.min(tl.hi, x.invert(LW - lm.r - 8 - textWidth(fitLabel))));  // along the line, to fit
      fitLabel.attr("x", x(at) + 8).attr("y", y(M.fitAt(tl, at)) - 8);
      const pts = [R ? [s.max, 1 / N, t("st.pt.longest", { partial, n: s.max }), "end", -12, 4]
                     : [s.max, 1 / N, t("st.pt.sample", { n: s.max }), "start", 8, -7]];
      if (!done) pts.push([far, 1 / D.all_deals, t("st.pt.expected", { far: roundTo10(far) }), "end", -6, 17]);
      for (const [n, p, label, anchor, dx, dy] of pts) {
        svg.append("circle").attr("class", "hit").attr("r", 4).attr("cx", x(n)).attr("cy", y(p));
        svg.append("text").attr("class", "label").attr("x", x(n) + dx).attr("y", y(p) + dy).attr("text-anchor", anchor).text(label);
      }
      const share = (p) => t("st.share", { x: p >= 1e-4 ? `${CVCI18n.sig(100 * p, 3)}%` : sci(p, 2) });
      const cross = svg.append("line").attr("class", "cross").style("display", "none");
      svg.on("pointermove", (e) => {
        const [px] = d3.pointer(e, svg.node());
        const n = Math.round(x.invert(px));
        if (n < 0 || n > xmax) { cross.style("display", "none"); return hide($("tail-tip")); }
        cross.style("display", null).attr("x1", x(n)).attr("x2", x(n)).attr("y1", lm.t).attr("y2", LH - lm.b);
        const seen = n <= s.max, p = seen ? surv[n] : M.fitAt(tl, n);
        const b = $("tail-chart").getBoundingClientRect();
        tip($("tail-tip"), b, e.clientX - b.left, e.clientY - b.top,
          t("st.tail.tip", { n, unit, seen, share: share(p), games: p * N, onein: oneIn(p), fit: seen && n >= tl.lo ? share(M.fitAt(tl, n)) : "" }));
      });
      svg.on("pointerleave", () => { cross.style("display", "none"); hide($("tail-tip")); });
      // three facts above the charts, a caption for the tail, and what
      // the line says about the longest game folded away under it
      const fact = (k, n, d) => `<div class="fact"><div class="k">${k}</div><div class="v">${t("st.f.v", { n, d, unit })}</div></div>`;
      $("len-facts").innerHTML = fact(t("st.f.median"), s.median, 0) + fact(t("st.f.p99"), s.p99, 0) + fact(t("st.f.half"), tl.halving, 1);
      $("tail-sub").textContent = t("st.tail.sub", { lo: tl.lo, unit });
      let beyond = done ? t("st.len.done", { max: s.max, unit, far: roundTo10(far) }) : t("st.len.far", { far: roundTo10(far), unit, run: !!R, max: s.max });
      // the longest games against the line: under an exponential tail, 5 or more expected for each one seen has odds below 1%
      const expAt = N * M.fitAt(tl, s.max), obsAt = Math.round(surv[s.max] * N);
      if (!done && expAt >= 5 * obsAt) {
        beyond += t("st.len.below", { exp: expAt, max: s.max, unit, N, obs: obsAt });
      }
      $("far-note").innerHTML = beyond;
      $("len-note").hidden = !partial;
      if (partial) {
        $("len-note").innerHTML = t("st.len.partial", { winR: (100 * R.A) / R.games, winS: (100 * S.A) / S.games,
                                                        median: s.median, unit, smedian: M.summary(D.lengths[unit]).median, h: D.tail[unit].halving });
      }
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
        el.addEventListener("change", () => { state[name] = name === "by" || name === "panel" ? +el.value : el.value; fn(); }));
      on("by", () => {
        if (state.sel) {
          state.panel = +state.sel[state.by - 1];
          document.querySelectorAll('input[name="panel"]').forEach((el) => { el.checked = +el.value === state.panel; });
        }
        renderHeat();
      });
      on("panel", renderHeat);
      // the grouping: top right beside the colour switch on wide screens, under the legend on phones
      const narrow = window.matchMedia("(max-width: 640px)");
      const placeBy = () => {
        if (narrow.matches) $("heat-by-slot").appendChild($("heat-by"));
        else $("heat-controls").insertBefore($("heat-by"), $("heat-controls").firstChild);
      };
      placeBy();
      narrow.addEventListener("change", placeBy);
      on("metric", renderHeat);
      on("measure", () => renderWorth(true));
      on("unit", () => { renderDist(); renderTail(); });
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", renderAll);
      // the endings chart is drawn at its card's width: again when that changes
      let width = $("ends-chart").clientWidth, timer = 0;
      window.addEventListener("resize", () => {
        clearTimeout(timer);
        timer = setTimeout(() => { if ($("ends-chart").clientWidth !== width) { width = $("ends-chart").clientWidth; renderEndings(); } }, 150);
      });
      CVCNav.report("stats", new URLSearchParams());
    }

    init();
  })();
}
