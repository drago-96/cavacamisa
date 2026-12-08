// game.js - the game watcher (game.html). Game logic is in cvc.js; data/summary.js
// (written by `./viz.py site`) adds presets and the list of known cycles.
//
// The table tracks every physical card (id = its position in the deal), so any change
// of position - one card, a trick, a jump - is animated by moving each card from where
// it was to where it is now (FLIP).
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const DEAL_2017 = "0030202030310000031000100200002000000010";
  const DATA = window.CVC_DATA || {
    cycles: [], presets: [{ label: "The first infinite game found (2017)", deal: DEAL_2017 }],
  };
  const LAPS = 2;          // laps of a cycle drawn in the strip
  const CP = 200;          // replay checkpoint every CP cards
  const NAME = ["A", "B"];
  const fmt = (n) => n.toLocaleString("en-US");
  const plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? "" : "s"}`;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  let game = null;         // CVC.play result
  let cur = null;          // {state, ids}: the position shown, ids = card ids where the state has values
  let prev = null;         // the state one card earlier (for the narration)
  let cps = [];            // replay checkpoints, cps[k] = position after k * CP cards
  let rows = [];           // strip rows
  let geo = null;          // strip geometry
  let hoverRow = -1;
  const SPEEDS = [1, 2, 3, 5, 8, 12, 20, 30, 50, 100, 200, 400];  // cards per second, one per slider step
  let playing = false, speed = 5, acc = 0, lastTs = 0, rafId = 0;
  let scrubbing = false;   // the position slider is held: don't move it from the code
  const tileEls = new Map();  // card id -> element on the table
  let movingTimer = 0;

  // ---------------------------------------------------------------- loading

  const currentRule = () => document.querySelector('input[name="rule"]:checked').value;
  const setRule = (r) => { const el = document.querySelector(`input[name="rule"][value="${r}"]`); if (el) el.checked = true; };

  function load(text, t = 0) {
    let deal;
    try {
      deal = CVC.parseDeal(text);
    } catch (e) {
      $("error").textContent = "Not a valid deal: it needs 40 cards (digits 0-3): 28 zeros and four each of 1, 2 and 3.";
      $("error").hidden = false;
      return false;
    }
    $("error").hidden = true;
    pause();
    game = CVC.play(deal, { rule: currentRule() });
    $("deal").value = CVC.dealStr(deal.slice(0, 20)) + " | " + CVC.dealStr(deal.slice(20));
    const i = DATA.presets.findIndex((p) => p.deal === CVC.dealStr(deal));
    $("presets").selectedIndex = i + 1;
    updateURL();
    const ids = { hands: [[...Array(20).keys()], [...Array(20).keys()].map((k) => k + 20)], pile: [] };
    cps = [{ state: CVC.initialState(game.deal), ids }];
    cur = null;
    tileEls.clear();
    for (const box of ["cards-a", "cards-p", "cards-b"]) $(box).replaceChildren();
    buildRows();
    renderSummary();
    $("scrub").max = scrubMax();
    $("b-end").title = game.outcome === "loop" ? "Start of the cycle (End)" : "End (End)";
    drawStrip();
    goto(t, 0);
    return true;
  }

  function gameParams() {
    const p = new URLSearchParams({ deal: CVC.dealStr(game.deal) });
    if (game.rule !== "empty") p.set("rule", game.rule);
    return p;
  }
  const updateURL = () => CVCNav.report("game", gameParams());

  // One row per trick start; infinite games get LAPS laps of the cycle,
  // finite games a last row with the hands at the end.
  function buildRows() {
    const n = game.outcome === "loop" ? game.muTricks + LAPS * game.periodTricks : game.boundary.length;
    rows = [];
    for (let i = 0; i < n; i++) {
      const t = CVC.boundaryStep(game, i);
      const s = CVC.stateAt(game, t);
      rows.push({ a: s.hands[0], b: s.hands[1], lead: s.cur, steps: t, lap: s.lap, end: false });
    }
    if (game.outcome !== "loop") {
      const s = CVC.stateAt(game, game.steps);
      rows.push({ a: s.hands[0], b: s.hands[1], lead: s.cur, steps: game.steps, lap: -1, end: true });
    }
  }

  // ---------------------------------------------------------------- replay with card ids

  function stepIds(c) {
    const s = CVC.step(c.state, game.rule);
    const ev = s.last;
    const hands = [c.ids.hands[0].slice(), c.ids.hands[1].slice()];
    let pile = c.ids.pile.slice();
    pile.push(hands[ev.by].shift());
    if (ev.capturedBy >= 0) {
      hands[ev.capturedBy].push(...pile);
      pile = [];
    }
    return { state: s, ids: { hands, pile } };
  }

  // The position after t cards, with card ids (replayed from the nearest checkpoint).
  function at(t) {
    t = Math.max(0, game.outcome === "loop" ? t : Math.min(t, game.steps));
    const k = Math.floor(t / CP);
    while (cps.length <= k) {
      let c = cps[cps.length - 1];
      for (let i = 0; i < CP && !c.state.over; i++) c = stepIds(c);
      if (c.state.steps !== cps.length * CP) break;  // the game ends before the next checkpoint
      cps.push(c);
    }
    let c = cps[Math.min(k, cps.length - 1)];
    while (c.state.steps < t && !c.state.over) c = stepIds(c);
    return c;
  }

  // ---------------------------------------------------------------- summary

  function renderSummary() {
    const g = game;
    const stats = [];
    let explain;
    if (g.outcome === "loop") {
      $("badge").textContent = "∞";
      $("badge").className = "badge loop";
      $("outcome").textContent = "Infinite game";
      stats.push([fmt(g.muTricks), "tricks before the cycle"], [fmt(g.periodTricks), "tricks per lap"],
                 [fmt(g.periodSteps), "cards per lap"]);
      explain = `After <b>${plural(g.muTricks, "trick")}</b> (${plural(g.muSteps, "card")}) the game enters a cycle and repeats
        every <b>${plural(g.periodTricks, "trick")}</b> (${plural(g.periodSteps, "card")}) forever`
        + (g.swapped ? ", with A and B swapping places each lap." : ".");
      const id = CVC.cycleId(CVC.cycleStates(g));
      const c = DATA.cycles.find((x) => x.id === id);
      if (c) {
        explain += ` This is <b>cycle ${c.n}</b>${c.known ? "" : " (new: not yet in known_cycles.txt)"}:
          ${plural(c.deals, "deal")} end in it.
          <a href="basin.html?cycle=${c.n}&deal=${CVC.dealStr(g.deal)}">See this deal in the basin →</a>`;
      } else if (DATA.cycles.length) {
        explain += " <b>This cycle is not in the list of known cycles.</b>";
      }
    } else {
      const loser = g.outcome === "A" ? "B" : "A";
      $("badge").textContent = g.outcome;
      $("badge").className = "badge";
      $("outcome").textContent = `${g.outcome} wins`;
      let longest = g.steps - g.boundary[g.boundary.length - 1].steps;
      for (let i = 1; i < g.boundary.length; i++) longest = Math.max(longest, g.boundary[i].steps - g.boundary[i - 1].steps);
      stats.push([fmt(g.steps), "cards played"], [fmt(g.captures), "tricks"], [fmt(longest), "cards in the longest trick"]);
      explain = `${loser} runs out of cards after <b>${plural(g.steps, "card")}</b> and ${plural(g.captures, "trick")}.
        A random deal lasts about 190 cards.`;
    }
    $("stats").innerHTML = stats.map(([v, k]) => `<div class="stat"><div class="v">${v}</div><div class="k">${k}</div></div>`).join("");
    $("explain").innerHTML = explain;
  }

  // ---------------------------------------------------------------- the table

  const scrubMax = () => (game.outcome === "loop" ? game.muSteps + LAPS * game.periodSteps : game.steps);
  const lapOf = (t) => (game.outcome === "loop" && t >= game.muSteps ? Math.floor((t - game.muSteps) / game.periodSteps) : -1);
  const tilt = (id) => ((id * 37) % 13) - 6;  // a fixed small rotation per card, for the pile

  // Animation length for a jump of dt cards, and while playing.
  const jumpDur = (dt) => (reduced.matches || dt === 0 ? 0 : Math.abs(dt) === 1 ? 300 : Math.abs(dt) <= 80 ? 520 : 750);
  const playDur = () => (reduced.matches || speed > 30 ? 0 : Math.min(320, Math.round(900 / speed)));

  function goto(t, dur) {
    const from = cur ? cur.state.steps : 0;
    cur = at(t);
    prev = cur.state.steps > 0 ? at(cur.state.steps - 1).state : null;
    render(dur === undefined ? jumpDur(cur.state.steps - from) : dur);
  }

  function advance() {
    if (cur.state.over) return false;
    prev = cur.state;
    cur = stepIds(cur);
    return true;
  }

  function sizeTiles() {
    const w = $("cards-a").clientWidth;
    const tw = Math.max(11, Math.min(28, Math.floor((w + 2) / 40) - 2));
    $("table").style.setProperty("--tw", tw + "px");
    $("table").style.setProperty("--th", Math.round(tw * 1.42) + "px");
  }

  function tileFor(id) {
    let el = tileEls.get(id);
    if (!el) {
      el = document.createElement("span");
      el.textContent = game.deal[id] || "";
      tileEls.set(id, el);
    }
    el.className = "tile v" + game.deal[id];
    return el;
  }

  // Puts every card in its place; with dur > 0, cards glide there from where they were.
  function placeCards(dur) {
    const s = cur.state, ids = cur.ids, ev = s.last;
    const first = new Map();
    if (dur > 0) for (const [id, el] of tileEls) if (el.isConnected) first.set(id, el.getBoundingClientRect());

    const won = ev && ev.capturedBy >= 0 ? ids.hands[ev.capturedBy].length - ev.taken : Infinity;
    [[0, "cards-a"], [1, "cards-b"]].forEach(([p, box]) => {
      $(box).replaceChildren(...ids.hands[p].map((id, k) => {
        const el = tileFor(id);
        el.style.rotate = "";
        if (k === 0 && !s.over && s.cur === p) el.classList.add("next");
        if (ev && ev.capturedBy === p && k >= won) el.classList.add("won");
        return el;
      }));
    });
    $("cards-p").replaceChildren(...ids.pile.map((id, k) => {
      const el = tileFor(id);
      el.style.rotate = `${tilt(id)}deg`;
      if (k === ids.pile.length - 1) el.classList.add("fresh");
      return el;
    }));

    for (const el of tileEls.values()) el.classList.remove("moving");  // left over from an interrupted move
    const moved = [];
    for (const [id, r0] of first) {
      const el = tileEls.get(id);
      if (!el.isConnected) continue;
      const r1 = el.getBoundingClientRect();
      const dx = r0.left - r1.left, dy = r0.top - r1.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        el.style.transition = "none";
        el.style.transform = `translate(${dx}px, ${dy}px)`;
        el.classList.add("moving");
        moved.push(el);
      }
    }
    if (moved.length) {
      void document.body.offsetWidth;  // apply the start positions before animating
      for (const el of moved) {
        el.style.transition = `transform ${dur}ms cubic-bezier(0.2, 0.75, 0.25, 1)`;
        el.style.transform = "";
      }
      clearTimeout(movingTimer);
      movingTimer = setTimeout(() => moved.forEach((el) => el.classList.remove("moving")), dur + 40);
    } else if (dur === 0) {
      for (const el of tileEls.values()) { el.style.transition = "none"; el.style.transform = ""; }
    }
  }

  function narrate(ev) {
    const s = cur.state;
    if (!ev) return `${NAME[s.cur]} leads the first trick.`;
    const P = NAME[ev.by], O = NAME[1 - ev.by];
    const paying = prev && prev.penalty > 0;
    let text;
    if (ev.capturedBy >= 0) {
      text = `${P} pays a 0 and has paid in full: <b>${NAME[ev.capturedBy]} takes the pile</b>
        (${plural(ev.taken, "card")}) and leads the next trick.`;
    } else if (ev.card > 0) {
      text = `${P} ${paying ? "answers with" : "plays"} a <b>${ev.card}</b>: ${paying ? "now " : ""}${O} must pay ${plural(ev.card, "card")}.`;
    } else if (paying) {
      text = `${P} pays a 0 (${s.penalty} more to go).`;
    } else {
      text = `${P} plays a 0.`;
    }
    if (s.over) text += ` <b>${s.over} wins</b>: ${s.over === "A" ? "B" : "A"} has no cards left.`;
    return text;
  }

  function render(dur = 0) {
    const s = cur.state;
    placeCards(dur);
    $("count-a").textContent = plural(s.hands[0].length, "card");
    $("count-b").textContent = plural(s.hands[1].length, "card");
    $("player-a").classList.toggle("to-play", !s.over && s.cur === 0);
    $("player-b").classList.toggle("to-play", !s.over && s.cur === 1);
    $("pile-empty").hidden = s.pile.length > 0;
    $("owed").innerHTML = s.penalty ? `${NAME[s.cur]} owes <b>${s.penalty}</b>` : "";
    $("narration").innerHTML = narrate(s.last);

    const lap = lapOf(s.steps);
    $("status").textContent = game.outcome === "loop"
      ? `Card ${fmt(s.steps)} · trick ${fmt(s.captures + 1)} · `
        + (lap >= 0 ? `in the cycle, lap ${fmt(lap + 1)}` : `the cycle starts at trick ${fmt(game.muTricks + 1)}`)
      : `Card ${fmt(s.steps)} of ${fmt(game.steps)} · trick ${fmt(Math.min(s.captures + 1, game.captures + (s.over ? 0 : 1)))}`;
    const pos = String(Math.min(s.steps, scrubMax()));
    if (!scrubbing && $("scrub").value !== pos) $("scrub").value = pos;
    drawOverlay();
    keepRowVisible();
  }

  function currentRow() {
    const s = cur.state;
    if (game.outcome !== "loop") return s.over ? rows.length - 1 : Math.min(s.captures, rows.length - 1);
    const c = s.captures, mu = game.muTricks, P = game.periodTricks;
    return c < rows.length ? c : mu + (LAPS - 1) * P + ((c - mu) % P);
  }

  // ---------------------------------------------------------------- playback

  function play() {
    if (cur.state.over) goto(0, 0);
    playing = true;
    lastTs = 0;
    acc = 1;  // the first card goes at once
    $("play-icon").innerHTML = '<path d="M3 2h4v12H3zM9 2h4v12H9z"/>';
    cancelAnimationFrame(rafId);  // never two playback loops at once
    rafId = requestAnimationFrame(frame);
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(rafId);
    $("play-icon").innerHTML = '<path d="M4 2v12l10-6z"/>';
  }

  function frame(ts) {
    rafId = 0;
    if (!playing) return;
    const dt = lastTs ? Math.min(0.25, (ts - lastTs) / 1000) : 0;
    lastTs = ts;
    acc += dt * speed;
    let moved = false;
    while (acc >= 1 && !cur.state.over) {
      acc -= 1;
      moved = advance() || moved;
    }
    if (moved) render(playDur());
    if (cur.state.over) pause();
    else rafId = requestAnimationFrame(frame);
  }

  function prevTrick() {
    const i = cur.state.captures;
    const b = CVC.boundaryStep(game, i);
    goto(b < cur.state.steps ? b : i > 0 ? CVC.boundaryStep(game, i - 1) : 0);
  }
  const nextTrick = () => goto(CVC.boundaryStep(game, cur.state.captures + 1));
  const toEnd = () => goto(game.outcome === "loop" ? game.muSteps : game.steps);

  // ---------------------------------------------------------------- strip

  function colors() {
    const css = getComputedStyle(document.documentElement);
    const v = (name) => css.getPropertyValue(name).trim();
    return { ink: v("--ink"), ink2: v("--ink-2"), hair: v("--hairline"), loop: v("--loop"),
             cards: [v("--v0"), v("--v1"), v("--v2"), v("--v3")] };
  }

  function sizeCanvas(c, W, H) {
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
    c.style.width = W + "px";
    c.style.height = H + "px";
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function drawStrip() {
    const LEFT = 30, GUT = 10, RIGHT = 66, TOP = 22;
    const n = rows.length;
    const avail = $("strip-wrap").clientWidth;
    const px = Math.max(3, Math.min(8, Math.floor((avail - LEFT - GUT - RIGHT) / 80)));
    const py = n <= 60 ? Math.max(px, 8) : n <= 150 ? 6 : n <= 300 ? 4 : 3;
    const half = 40 * px;
    const cx = LEFT + half;
    const BOTTOM = game.outcome === "loop" ? 24 : 10;
    const W = LEFT + 2 * half + GUT + RIGHT, H = TOP + n * py + BOTTOM;
    geo = { LEFT, GUT, TOP, px, py, half, cx, W, H };
    const ctx = sizeCanvas($("strip"), W, H);
    sizeCanvas($("overlay"), W, H);
    const C = colors();
    const cw = px - 1, ch = Math.max(1, py - 1);

    ctx.font = "600 10px system-ui, sans-serif";
    ctx.fillStyle = C.ink2;
    ctx.textAlign = "right";
    ctx.fillText("A  ←", cx - 2, 13);
    ctx.textAlign = "left";
    ctx.fillText("→  B", cx + GUT + 2, 13);
    ctx.fillStyle = C.hair;
    ctx.fillRect(cx + GUT / 2 - 0.5, TOP - 4, 1, n * py + 4);

    const every = py >= 6 ? 5 : py >= 4 ? 10 : 25;
    ctx.font = "9px system-ui, sans-serif";
    ctx.textAlign = "right";
    for (let i = 0; i < n; i++) {
      const r = rows[i], y = TOP + i * py;
      for (let j = 0; j < r.a.length; j++) { ctx.fillStyle = C.cards[r.a[j]]; ctx.fillRect(cx - (j + 1) * px, y, cw, ch); }
      for (let j = 0; j < r.b.length; j++) { ctx.fillStyle = C.cards[r.b[j]]; ctx.fillRect(cx + GUT + j * px + 1, y, cw, ch); }
      if (!r.end) {
        ctx.fillStyle = C.ink;
        ctx.beginPath();
        ctx.arc(r.lead === 0 ? cx + 2.5 : cx + GUT - 2.5, y + ch / 2, Math.min(1.5, Math.max(0.8, ch / 2)), 0, 2 * Math.PI);
        ctx.fill();
      }
      if (r.end || i === 0 || (i + 1) % every === 0) {
        ctx.fillStyle = C.ink2;
        ctx.fillText(r.end ? "end" : fmt(i + 1), LEFT - 7, y + ch / 2 + 3);
      }
    }

    const bx = cx + GUT + half + 10;
    ctx.textAlign = "left";
    if (game.outcome === "loop") {
      const mu = game.muTricks, P = game.periodTricks;
      ctx.strokeStyle = C.loop;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(LEFT - 4, TOP + mu * py - 0.5);
      ctx.lineTo(bx - 6, TOP + mu * py - 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 2;
      ctx.font = "600 10px system-ui, sans-serif";
      for (let L = 0; L < LAPS; L++) {
        const yA = TOP + (mu + L * P) * py + 1, yB = TOP + (mu + (L + 1) * P) * py - 2;
        ctx.beginPath();
        ctx.moveTo(bx - 4, yA); ctx.lineTo(bx, yA); ctx.lineTo(bx, yB); ctx.lineTo(bx - 4, yB);
        ctx.stroke();
        ctx.fillStyle = C.loop;
        ctx.fillText(L === 0 ? "cycle" : `lap ${L + 1}`, bx + 6, yA + 9);
      }
      ctx.fillText("↻ forever", bx - 4, TOP + n * py + 16);
    } else {
      ctx.fillStyle = C.ink;
      ctx.font = "600 10px system-ui, sans-serif";
      ctx.fillText(`${game.outcome} wins`, bx - 4, TOP + (n - 1) * py + ch / 2 + 3.5);
    }
  }

  function drawOverlay() {
    if (!geo) return;
    const { LEFT, GUT, TOP, py, half, W } = geo;
    const ctx = $("overlay").getContext("2d");
    ctx.clearRect(0, 0, W, geo.H);
    const C = colors();
    if (hoverRow >= 0) {
      ctx.fillStyle = "rgba(128, 128, 128, 0.16)";
      ctx.fillRect(0, TOP + hoverRow * py - 1, W, py + 1);
    }
    const i = currentRow();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(LEFT - 3.5, TOP + i * py - 2, 2 * half + GUT + 7, py + 2.5);
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    const ym = TOP + i * py + py / 2 - 0.5;
    ctx.moveTo(LEFT - 5, ym); ctx.lineTo(LEFT - 9, ym - 3.5); ctx.lineTo(LEFT - 9, ym + 3.5);
    ctx.fill();
  }

  function keepRowVisible() {
    if (!geo) return;
    const wrap = $("strip-wrap");
    const y = geo.TOP + currentRow() * geo.py;
    if (y < wrap.scrollTop + 30 || y > wrap.scrollTop + wrap.clientHeight - 30) {
      wrap.scrollTo({ top: y - wrap.clientHeight / 2, behavior: playing ? "auto" : "smooth" });
    }
  }

  function rowAt(e) {
    const rect = $("overlay").getBoundingClientRect();
    const i = Math.floor((e.clientY - rect.top - geo.TOP) / geo.py);
    return i >= 0 && i < rows.length ? i : -1;
  }

  function showTip(e, i) {
    const tip = $("tip"), wrap = $("strip-wrap");
    if (i < 0) { tip.style.display = "none"; return; }
    const r = rows[i];
    const parts = [r.end ? "End of the game" : `Trick ${fmt(i + 1)}`, `after ${plural(r.steps, "card")}`,
                   `A ${r.a.length} · B ${r.b.length}`];
    if (!r.end) parts.push(`${NAME[r.lead]} leads`);
    if (r.lap >= 0) parts.push(`cycle, lap ${r.lap + 1}`);
    tip.textContent = parts.join("  ·  ");
    tip.style.display = "block";
    const box = wrap.getBoundingClientRect();
    let left = e.clientX - box.left + wrap.scrollLeft + 12;
    if (left + tip.offsetWidth > wrap.scrollLeft + wrap.clientWidth) left -= tip.offsetWidth + 24;
    tip.style.left = Math.max(wrap.scrollLeft, left) + "px";
    tip.style.top = e.clientY - box.top + wrap.scrollTop - tip.offsetHeight - 8 + "px";
  }

  // ---------------------------------------------------------------- wiring

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 1600);
  }

  function copyLink() {
    const url = CVCNav.shareLink("game", gameParams());
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { /* refused */ }
      ta.remove();
      toast(ok ? "Link copied" : "Couldn't copy the link: copy the address instead");
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(() => toast("Link copied"), fallback);
    } else {
      fallback();
    }
  }

  function setSpeed() {
    const v = Math.round(+$("speed").value);
    speed = SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, v))] || 5;
    $("speed-v").textContent = `${speed}/s`;
    $("speed").setAttribute("aria-valuetext", `${speed} cards per second`);
  }

  function init() {
    const sel = $("presets");
    sel.innerHTML = '<option value="" disabled>Interesting deals…</option>'
      + DATA.presets.map((p, i) => `<option value="${i}">${p.label}</option>`).join("");
    sel.selectedIndex = 0;
    sel.addEventListener("change", () => load(DATA.presets[+sel.value].deal));

    $("form").addEventListener("submit", (e) => { e.preventDefault(); load($("deal").value); });
    $("random").addEventListener("click", () => load(CVC.dealStr(CVC.randomDeal())));
    $("copy").addEventListener("click", copyLink);
    document.querySelectorAll('input[name="rule"]').forEach((el) =>
      el.addEventListener("change", () => load(CVC.dealStr(game.deal))));

    $("b-start").addEventListener("click", () => { pause(); goto(0); });
    $("b-pcard").addEventListener("click", () => { pause(); goto(cur.state.steps - 1); });
    $("b-ncard").addEventListener("click", () => { pause(); goto(cur.state.steps + 1); });
    $("b-ptrick").addEventListener("click", () => { pause(); prevTrick(); });
    $("b-ntrick").addEventListener("click", () => { pause(); nextTrick(); });
    $("b-end").addEventListener("click", () => { pause(); toEnd(); });
    $("b-play").addEventListener("click", () => (playing ? pause() : play()));
    const scrub = $("scrub");
    scrub.addEventListener("pointerdown", () => { scrubbing = true; pause(); });
    const release = () => {
      if (!scrubbing) return;
      scrubbing = false;
      render(0);  // puts the slider exactly on the card shown
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    scrub.addEventListener("change", release);
    scrub.addEventListener("input", () => { pause(); goto(+scrub.value, 0); });
    $("speed").addEventListener("input", setSpeed);
    $("speed").addEventListener("change", setSpeed);
    setSpeed();

    const ov = $("overlay");
    ov.addEventListener("mousemove", (e) => {
      const i = rowAt(e);
      if (i !== hoverRow) { hoverRow = i; drawOverlay(); }
      showTip(e, i);
    });
    ov.addEventListener("mouseleave", () => { hoverRow = -1; drawOverlay(); $("tip").style.display = "none"; });
    ov.addEventListener("click", (e) => { const i = rowAt(e); if (i >= 0) { pause(); goto(rows[i].steps); } });

    document.addEventListener("keydown", (e) => {
      const t = e.target;
      if (e.metaKey || e.ctrlKey || e.altKey || !t.closest) return;
      if (t.closest('select, textarea, input:not([type="range"])')) return;   // typing
      const byTrick = e.key === "ArrowUp" || e.key === "ArrowDown";
      if (t.type === "range" && e.key !== " " && !(t.id === "scrub" && byTrick)) return;  // other keys move the slider itself
      if (t.closest("button") && (e.key === " " || e.key === "Enter")) return;  // the button handles it
      const keys = {
        " ": () => (playing ? pause() : play()),
        ArrowLeft: () => { pause(); e.shiftKey ? prevTrick() : goto(cur.state.steps - 1); },
        ArrowRight: () => { pause(); e.shiftKey ? nextTrick() : goto(cur.state.steps + 1); },
        ArrowUp: () => { pause(); prevTrick(); },    // up/down move by trick, like the rows of the overview
        ArrowDown: () => { pause(); nextTrick(); },
        Home: () => { pause(); goto(0); },
        End: () => { pause(); toEnd(); },
      };
      if (keys[e.key]) { e.preventDefault(); keys[e.key](); }
    });

    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { sizeTiles(); drawStrip(); render(0); }, 120);
    });
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { drawStrip(); drawOverlay(); });

    sizeTiles();
    const q = CVCNav.params();
    if (q.get("rule")) setRule(q.get("rule"));
    const want = q.get("deal") === "random" ? CVC.dealStr(CVC.randomDeal()) : q.get("deal") || DATA.presets[0].deal;
    if (!load(want, +(q.get("t") || 0))) load(DEAL_2017);
  }

  init();
})();
