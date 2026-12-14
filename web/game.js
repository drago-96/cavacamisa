// game.js - the game watcher (game.html). Game logic is in cvc.js; data/summary.js
// (written by `python3 -m cavacamisa.viz site`) adds presets and the list of known cycles (orbits, on the site).
// The texts are in strings.js ("game." keys).
//
// The table tracks every physical card (id = its position in the deal), so any change
// of position - one card, a trick, a jump - is animated by moving each card from where
// it was to where it is now (FLIP).
//
// Compare mode (?deal=X&vs=Y, from the near-miss page): two games, played card by card in
// step; the table shows one of them, the overview both. Card ids are those of deal X, so
// switching games moves each card to where it is in the other game.
//
// Evaluation (when data/summary.js has `eval`, local builds only): the rough chance that A wins at
// the start of each trick, by the card-worth model of the statistics page (CVC.evaluate). When it
// also has `evalDensity` (python3 -m cavacamisa.position formula), a switch under the table changes it to the density
// model (CVC.evaluateDensity: court cards, cards held, close pairs); the choice is remembered.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const DEAL_2017 = "0030202030310000031000100200002000000010";
  const DATA = window.CVC_DATA || { cycles: [], presets: [{ kind: "start", deal: DEAL_2017 }] };
  const LAPS = 2;          // laps of a cycle drawn in the strip
  const EVAL = DATA.eval || null;  // the model's coefficients {c, w, games}, if any
  const EVALD = (EVAL && DATA.evalDensity) || null;  // the density model's, if any
  const EVAL_STORE = "cvc-eval-model";
  let evalModel = 0;       // 0: card worth (EVAL), 1: density (EVALD)
  const pOf = (r) => (evalModel && EVALD ? r.pd : r.pc);  // a strip row's evaluation by the model shown
  const CP = 200;          // replay checkpoint every CP cards
  const NAME = ["A", "B"];
  const { t, num: fmt } = CVCI18n;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const evalText = (p) => (p >= 0.5 ? `A ${Math.round(100 * p)}%` : `B ${Math.round(100 * (1 - p))}%`);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  let games = [];          // one game, two in compare mode: {g (CVC.play result), cps (replay checkpoints,
                           // cps[k] = position after k * CP cards), rows (strip rows), moved (card ids)}
  let shown = 0;           // the game on the table
  let game = null;         // games[shown].g
  let phys = null;         // the value of each card id (its value in the first deal)
  let T = 0;               // cards played (in both games)
  let curs = [];           // per game {state, ids}: the position after T cards (or at its end),
                           // ids = card ids where the state has values
  let cur = null;          // curs[shown]
  let prev = null;         // the state one card earlier (for the narration)
  let part = 0, partRow = -1;  // compare mode: the card at which the games part, and its trick
  let geo = null;          // strip geometry
  let hoverRow = -1, hoverStrip = 0;
  const SPEEDS = [1, 2, 3, 5, 8, 12, 20, 30, 50, 100, 200, 400];  // cards per second, one per slider step
  let playing = false, speed = 5, acc = 0, lastTs = 0, rafId = 0;
  let scrubbing = false;   // the position slider is held: don't move it from the code
  const tileEls = new Map();  // card id -> element on the table
  let movingTimer = 0;

  // ---------------------------------------------------------------- loading

  const currentRule = () => document.querySelector('input[name="rule"]:checked').value;
  const setRule = (r) => { const el = document.querySelector(`input[name="rule"][value="${r}"]`); if (el) el.checked = true; };

  function load(text, t0 = 0, vsText = null) {
    let deal, vs = null;
    try {
      deal = CVC.parseDeal(text);
      if (vsText) vs = CVC.parseDeal(vsText);
    } catch (e) {
      $("error").textContent = t("deal.invalid");
      $("error").hidden = false;
      return false;
    }
    if (vs && CVC.dealStr(vs) === CVC.dealStr(deal)) vs = null;
    $("error").hidden = true;
    pause();
    const rule = currentRule();
    games = [setup(deal, rule, null)];
    if (vs) games.push(setup(vs, rule, deal));
    phys = deal.slice();
    part = vs ? CVC.partingStep(deal, vs, rule) : 0;
    partRow = part ? CVC.stateAt(games[0].g, part - 1).captures : -1;
    shown = vs ? 1 : 0;  // compare mode opens on the other game
    game = games[shown].g;
    document.body.classList.toggle("compare", !!vs);
    $("deal-a").value = CVC.dealStr(deal.slice(0, 20));
    $("deal-b").value = CVC.dealStr(deal.slice(20));
    updateURL();
    curs = [];
    cur = null;
    T = 0;
    tileEls.clear();
    for (const box of ["cards-a", "cards-p", "cards-b"]) $(box).replaceChildren();
    renderSummary();
    renderCompare();
    sizeTiles();
    $("scrub").max = maxT();
    $("b-end").title = endTitle();
    drawStrip();
    goto(t0, 0);
    return true;
  }

  // A game with card ids: those of `base` (the first deal) if given. Cards at positions where
  // the two deals agree keep their id; the others are matched by value, in order (for a swap of
  // two cards: the two ids trade places). moved = the ids not at their own position.
  function setup(deal, rule, base) {
    const g = CVC.play(deal, { rule });
    const id = [...Array(40).keys()];
    if (base) {
      const diff = id.filter((p) => base[p] !== deal[p]);
      for (let v = 0; v <= 3; v++) {
        const from = diff.filter((p) => base[p] === v), to = diff.filter((p) => deal[p] === v);
        to.forEach((p, k) => { id[p] = from[k]; });
      }
    }
    const ids = { hands: [id.slice(0, 20), id.slice(20)], pile: [] };
    return { g, cps: [{ state: CVC.initialState(deal), ids }], rows: buildRows(g), moved: id.filter((x, p) => x !== p) };
  }

  function gameParams() {
    const p = new URLSearchParams({ deal: CVC.dealStr(games[0].g.deal) });
    if (games.length > 1) p.set("vs", CVC.dealStr(games[1].g.deal));
    if (game.rule !== "empty") p.set("rule", game.rule);
    return p;
  }
  const updateURL = () => CVCNav.report("game", gameParams());

  // One row per trick start; infinite games get LAPS laps of the cycle,
  // finite games a last row with the hands at the end. p = the evaluation (the result, at the end).
  function buildRows(g) {
    const n = g.outcome === "loop" ? g.muTricks + LAPS * g.periodTricks : g.boundary.length;
    const rows = [];
    for (let i = 0; i < n; i++) {
      const step = CVC.boundaryStep(g, i);
      const s = CVC.stateAt(g, step);
      rows.push({ a: s.hands[0], b: s.hands[1], lead: s.cur, steps: step, lap: s.lap, end: false,
                  pc: EVAL ? CVC.evaluate(EVAL, s.hands[0], s.cur) : null,
                  pd: EVALD ? CVC.evaluateDensity(EVALD, s.hands[0], s.hands[1], s.cur) : null });
    }
    if (g.outcome !== "loop") {
      const s = CVC.stateAt(g, g.steps);
      const won = EVAL ? (g.outcome === "A" ? 1 : 0) : null;
      rows.push({ a: s.hands[0], b: s.hands[1], lead: s.cur, steps: g.steps, lap: -1, end: true, pc: won, pd: won });
    }
    return rows;
  }

  // ---------------------------------------------------------------- replay with card ids

  function stepIds(c, rule) {
    const s = CVC.step(c.state, rule);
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

  // The position of game G after t cards, with card ids (replayed from the nearest checkpoint).
  function at(t, G = games[shown]) {
    const g = G.g, cps = G.cps;
    t = Math.max(0, g.outcome === "loop" ? t : Math.min(t, g.steps));
    const k = Math.floor(t / CP);
    while (cps.length <= k) {
      let c = cps[cps.length - 1];
      for (let i = 0; i < CP && !c.state.over; i++) c = stepIds(c, g.rule);
      if (c.state.steps !== cps.length * CP) break;  // the game ends before the next checkpoint
      cps.push(c);
    }
    let c = cps[Math.min(k, cps.length - 1)];
    while (c.state.steps < t && !c.state.over) c = stepIds(c, g.rule);
    return c;
  }

  // ---------------------------------------------------------------- summary

  // The line under the presets (what the game on the table does) and the summary card: its outcome,
  // the numbers as boxes, a line of text, links.
  function renderSummary() {
    const g = game;
    const stats = [], links = [];
    // A comparison or an alternate end rule can change the result of a preset.
    const preset = games.length === 1 && g.rule === "empty"
      ? DATA.presets.findIndex(p => p.deal === CVC.dealStr(g.deal)) : -1;
    const sel = $("presets");
    sel.options[0].hidden = preset >= 0;
    sel.selectedIndex = preset + 1;
    let explain, detail;
    if (g.outcome === "loop") {
      $("badge").textContent = "∞";
      $("badge").className = "badge loop";
      $("outcome").textContent = who() + t("game.infinite");
      const id = CVC.cycleId(CVC.cycleStates(g));
      const c = DATA.cycles.find((x) => x.id === id);
      stats.push([fmt(g.periodTricks), t("game.st.ptricks")], [fmt(g.periodSteps), t("game.st.pcards")],
                 [fmt(g.muTricks), t("game.st.before")]);
      explain = t("game.ex.loop", { mu: g.muTricks, swapped: g.swapped });
      if (preset < 0) sel.options[0].textContent = c ? t("game.ident.orbit", { n: c.n, known: c.known }) : t("game.infinite");
      detail = t("game.loop.detail", { cards: g.periodSteps, tricks: g.periodTricks });
      if (c) {
        stats.push([fmt(c.deals), t("game.st.basin")]);
        links.push(`<a href="basin.html?cycle=${c.n}&deal=${CVC.dealStr(g.deal)}">${t("game.link.basin", { n: c.n })}</a>`);
      } else if (DATA.cycles.length) {
        explain += t("game.ex.unknown");
      }
    } else {
      const loser = g.outcome === "A" ? "B" : "A";
      $("badge").textContent = g.outcome;
      $("badge").className = "badge";
      $("outcome").textContent = who() ? who() + t("game.wins", { p: g.outcome }) : cap(t("game.wins", { p: g.outcome }));
      let longest = g.steps - g.boundary[g.boundary.length - 1].steps;
      for (let i = 1; i < g.boundary.length; i++) longest = Math.max(longest, g.boundary[i].steps - g.boundary[i - 1].steps);
      stats.push([fmt(g.steps), t("game.st.cards")], [fmt(g.captures), t("game.st.tricks")], [fmt(longest), t("game.st.longest")]);
      // the model's estimate at the deal, beside the real winner (not for infinite games, where it would read as a fact)
      if (EVAL) stats.push([evalText(pOf(games[shown].rows[0])), t("game.st.eval")]);
      explain = t("game.ex.finite", { loser });
      if (preset < 0) sel.options[0].textContent = t("game.preset", { kind: "long", steps: g.steps });
      detail = t("game.finite.detail", { tricks: g.captures, p: g.outcome });
    }
    if (g.rule !== "empty") detail += ` · ${t("game.ident.must")}`;
    if (g.rule === "empty") links.push(`<a href="nearmiss.html?deal=${CVC.dealStr(g.deal)}">${t("game.link.nearmiss")}</a>`);
    $("stats").innerHTML = stats.map(([v, k]) => `<div class="stat"><div class="v">${v}</div><div class="k">${k}</div></div>`).join("");
    $("explain").innerHTML = explain;
    $("links").innerHTML = links.join("");
    $("links").hidden = !links.length;
    $("detail").textContent = detail;
    $("dial").classList.toggle("loop", g.outcome === "loop");
    $("estimate").textContent = g.outcome === "loop" ? t("game.info.loop") : t("game.info.eval");
    $("lap").hidden = g.outcome !== "loop" || games.length > 1;
  }

  // ---------------------------------------------------------------- compare mode

  const LABEL = [t("game.lbl.this"), t("game.lbl.swap")];
  const who = () => (games.length > 1 ? LABEL[shown] + ": " : "");
  const shortOutcome = (g) => (g.outcome === "loop" ? "∞" : t("game.wins", { p: g.outcome }));

  function outcomeLong(g) {
    if (g.outcome !== "loop") return t("game.out.ends", { steps: g.steps, p: g.outcome });
    const c = DATA.cycles.find((x) => x.id === CVC.cycleId(CVC.cycleStates(g)));
    return t("game.out.forever", { n: c ? c.n : 0 });
  }

  function renderCompare() {
    const box = $("compare");
    box.hidden = games.length < 2;
    $("keys-switch").hidden = games.length < 2;
    if (games.length < 2) return;
    const [a, b] = games.map((G) => G.g.deal);
    const diff = [...Array(40).keys()].filter((p) => a[p] !== b[p]);
    const swap = diff.length === 2 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]];
    LABEL[1] = swap ? t("game.lbl.swap") : t("game.lbl.other");
    document.querySelectorAll('input[name="show"]').forEach((el) => { el.checked = +el.value === shown; });
    $("show-0").textContent = `${LABEL[0]} · ${shortOutcome(games[0].g)}`;
    $("show-1").textContent = `${LABEL[1]} · ${shortOutcome(games[1].g)}`;
    const [p0, p1] = diff;
    const what = swap ? t("game.cmp.swap", { p0: NAME[p0 < 20 ? 0 : 1], k0: (p0 % 20) + 1, v0: a[p0], p1: NAME[p1 < 20 ? 0 : 1], k1: (p1 % 20) + 1, v1: a[p1] })
      : t("game.cmp.diff", { n: diff.length });
    $("compare-text").innerHTML = t("game.cmp.intro", { what })
      + (part ? t("game.cmp.part", { card: part, trick: partRow + 1, o0: outcomeLong(games[0].g), o1: outcomeLong(games[1].g) })
        : t("game.cmp.same"));
  }

  function showGame(k) {
    if (games.length < 2 || k === shown) return;
    shown = k;
    game = games[k].g;
    cur = curs[k];
    prev = cur.state.steps > 0 ? at(cur.state.steps - 1).state : null;
    renderSummary();
    renderCompare();
    $("b-end").title = endTitle();
    drawStrip();
    render(jumpDur(2));
  }

  // ---------------------------------------------------------------- the table

  const scrubMax = (g = game) => (g.outcome === "loop" ? g.muSteps + LAPS * g.periodSteps : g.steps);
  const maxT = () => Math.max(...games.map((G) => scrubMax(G.g)));
  // Infinite games go on as long as you like; finite ones stop at the end of the longest.
  const clampT = (t) => (games.some((G) => G.g.outcome === "loop") ? Math.max(0, t) : Math.max(0, Math.min(t, maxT())));
  const lapOf = (t) => (game.outcome === "loop" && t >= game.muSteps ? Math.floor((t - game.muSteps) / game.periodSteps) : -1);
  const tilt = (id) => ((id * 37) % 13) - 6;  // a fixed small rotation per card, for the pile

  // Animation length for a jump of dt cards, and while playing.
  const jumpDur = (dt) => (reduced.matches || dt === 0 ? 0 : Math.abs(dt) === 1 ? 300 : Math.abs(dt) <= 80 ? 520 : 750);
  const playDur = () => (reduced.matches || speed > 30 ? 0 : Math.min(320, Math.round(900 / speed)));

  function goto(t, dur) {
    const from = T;
    T = clampT(t);
    curs = games.map((G) => at(T, G));
    cur = curs[shown];
    prev = cur.state.steps > 0 ? at(cur.state.steps - 1).state : null;
    render(dur === undefined ? jumpDur(T - from) : dur);
  }

  function advance() {
    if (cur.state.over) return false;
    prev = cur.state;
    T++;
    curs = curs.map((c, k) => (c.state.over ? c : stepIds(c, games[k].g.rule)));
    cur = curs[shown];
    return true;
  }

  // 40 tiles to a row while they are 12 px or wider; narrower hands (phones) wrap onto rows of 18 px tiles,
  // and each hand keeps room for the largest hand of the game(s), so the table keeps its height.
  // (A hand is largest at the start of a trick: the trick rows hold every one, and the end.)
  function sizeTiles() {
    const w = $("cards-a").clientWidth;
    const perRow = Math.floor((w + 2) / 40) - 2 >= 12 ? 40 : Math.max(10, Math.floor((w + 2) / 20));
    const tw = Math.max(11, Math.min(28, Math.floor((w + 2) / perRow) - 2));
    let most = 0;
    for (const G of games) for (const r of G.rows) most = Math.max(most, r.a.length, r.b.length);
    $("table").style.setProperty("--tw", tw + "px");
    $("table").style.setProperty("--th", Math.round(tw * 1.42) + "px");
    $("table").style.setProperty("--rows", Math.ceil((most || 40) / perRow));
  }

  function tileFor(id) {
    let el = tileEls.get(id);
    if (!el) {
      el = document.createElement("span");
      el.textContent = phys[id] || "";
      tileEls.set(id, el);
    }
    el.className = "tile v" + phys[id] + (games.length > 1 && games[1].moved.includes(id) ? " moved" : "");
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
    if (!ev) return t("game.nar.first", { p: NAME[s.cur] });
    const P = NAME[ev.by], O = NAME[1 - ev.by];
    const paying = prev && prev.penalty > 0;
    let text;
    if (ev.capturedBy >= 0) {
      text = t("game.nar.take", { p: P, x: NAME[ev.capturedBy], n: ev.taken });
    } else if (ev.card > 0) {
      text = t("game.nar.court", { p: P, o: O, card: ev.card, paying });
    } else if (paying) {
      text = t("game.nar.pay0", { p: P, left: s.penalty });
    } else {
      text = t("game.nar.play0", { p: P });
    }
    if (s.over) text += t("game.nar.over", { w: s.over, l: s.over === "A" ? "B" : "A" });
    if (part && s.steps === part) text += t("game.nar.part");
    return text;
  }

  function render(dur = 0) {
    const s = cur.state;
    placeCards(dur);
    $("count-a").textContent = t("game.count", { n: s.hands[0].length });
    $("count-b").textContent = t("game.count", { n: s.hands[1].length });
    $("player-a").classList.toggle("to-play", !s.over && s.cur === 0);
    $("player-b").classList.toggle("to-play", !s.over && s.cur === 1);
    $("pile-empty").hidden = s.pile.length > 0;
    $("owed").innerHTML = s.penalty ? t("game.owes", { p: NAME[s.cur], n: s.penalty }) : "";
    $("narration").innerHTML = narrate(s.last);
    renderEval();

    const lap = lapOf(s.steps);
    const fraction = lap >= 0 ? (s.steps - game.muSteps) % game.periodSteps / game.periodSteps
      : s.steps / (game.outcome === "loop" ? game.muSteps : game.steps);
    $("progress").setAttribute("stroke-dashoffset", 1 - fraction);
    $("counter").textContent = lap >= 0 ? t("game.dial", { n: lap + 1 }) : fmt(s.steps);
    if (!$("lap").hidden) {
      $("lap").textContent = lap < 0 ? t("game.lap.start") : t("game.lap.jump");
      if (lap > 0 && (s.steps - game.muSteps) % game.periodSteps === 0) {
        $("narration").textContent = game.swapped && lap % 2 ? t("game.lap.flip") : t("game.lap.same");
      }
    }
    $("status").textContent = (game.outcome === "loop"
      ? t("game.status.loop", { card: s.steps, trick: s.captures + 1, lap: lap + 1, start: game.muTricks + 1 })
      : t("game.status.finite", { card: s.steps, total: game.steps, trick: Math.min(s.captures + 1, game.captures + (s.over ? 0 : 1)) }))
      + (T > s.steps ? t("game.status.other", { t: T }) : "");
    const pos = String(Math.min(T, maxT()));
    if (!scrubbing && $("scrub").value !== pos) $("scrub").value = pos;
    drawOverlay();
    keepRowVisible();
  }

  // The bar beside the table: the evaluation at the start of the current trick (the result once the
  // game is over), A's share from the top (A's side of the table), B's from the bottom, both numbers
  // at their ends (on phones the bar lies under the table: A's share from the left, "A 57%" ... "43% B").
  function renderEval() {
    const bar = $("evalbar");
    bar.hidden = !EVAL;
    if (!EVAL) return;
    const p = pOf(games[shown].rows[currentRow()]), over = cur.state.over;
    bar.style.setProperty("--ev", p.toFixed(4));
    const pa = Math.round(100 * p);
    $("ev-na").innerHTML = `<i>A </i>${pa}<i>%</i>`;
    $("ev-nb").innerHTML = `${100 - pa}<i>% B</i>`;
    const text = over ? t("game.eval.won", { p: cur.state.over }) : t("game.eval.at", { e: evalText(p) });
    bar.title = text + (over ? "" : evalModel && EVALD ? t("game.eval.model.density") : t("game.eval.model"));
    bar.setAttribute("aria-label", text);
  }

  // The strip row of game k at its current position.
  function currentRow(k = shown) {
    const s = curs[k].state, g = games[k].g, rows = games[k].rows;
    if (g.outcome !== "loop") return s.over ? rows.length - 1 : Math.min(s.captures, rows.length - 1);
    const c = s.captures, mu = g.muTricks, P = g.periodTricks;
    // The strip holds two laps. For a role swap, odd and even laps
    // have opposite leaders and must keep their own evaluation rows.
    if (c < rows.length) return c;
    const offset = (c - mu) % (LAPS * P);
    return mu + (g.swapped ? offset : (LAPS - 1) * P + offset % P);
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
  const endTitle = () => (game.outcome === "loop" ? t("game.b.endorbit") : t("game.b.end"));

  // ---------------------------------------------------------------- strip

  function colors() {
    const css = getComputedStyle(document.documentElement);
    const v = (name) => css.getPropertyValue(name).trim();
    return { ink: v("--ink"), ink2: v("--ink-2"), hair: v("--hairline"), loop: v("--loop"), winA: v("--win-a"), winB: v("--win-b"),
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

  // One strip per game, side by side: rows = tricks, A's hand left of the centre line, B's right.
  function drawStrip(again = false) {
    const two = games.length > 1;
    const LEFT = two ? 28 : 30, GUT = 10, RIGHT = two ? 40 : 66, TOP = two ? 36 : 22;
    const EW = EVAL ? (two ? 30 : 40) : 0, EG = EVAL ? 8 : 0;  // the evaluation column, and its gap
    const n = Math.max(...games.map((G) => G.rows.length));
    const avail = $("strip-wrap").clientWidth;
    const px = Math.max(two ? 2 : 3, Math.min(8, Math.floor((avail - LEFT - games.length * (GUT + EG + EW + RIGHT)) / (80 * games.length))));
    const py = n <= 60 ? Math.max(px, 8) : n <= 150 ? 6 : n <= 300 ? 4 : 3;
    const half = 40 * px;
    const BW = 2 * half + GUT + EG + EW + RIGHT;
    const ox = games.map((_, k) => LEFT + k * BW);  // left edge of each strip
    const BOTTOM = games.some((G) => G.g.outcome === "loop") ? 24 : 10;
    const W = LEFT + games.length * BW, H = TOP + n * py + BOTTOM;
    geo = { LEFT, GUT, TOP, px, py, half, BW, ox, W, H, n, EW, EG };
    const ctx = sizeCanvas($("strip"), W, H);
    sizeCanvas($("overlay"), W, H);
    const C = colors();
    const cw = px - 1, ch = Math.max(1, py - 1);

    const every = py >= 6 ? 5 : py >= 4 ? 10 : 25;
    ctx.font = "9px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillStyle = C.ink2;
    for (let i = 0; i < n; i++) {
      const end = !two && games[0].rows[i].end;
      if (end || i === 0 || (i + 1) % every === 0) ctx.fillText(end ? t("game.strip.end") : fmt(i + 1), LEFT - 7, TOP + i * py + ch / 2 + 3);
    }
    games.forEach((G, k) => drawOne(ctx, C, G, ox[k] + half, k));
    if (two && partRow >= 0) {  // where the games part
      const y = TOP + (partRow + 1) * py - 0.5;
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(LEFT - 4, y);
      ctx.lineTo(W - 4, y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // A vertical scrollbar that comes with the new height (where scrollbars take space) narrows
    // the box: draw again to fit, once.
    const wrap = $("strip-wrap");
    if (!again && wrap.scrollWidth > wrap.clientWidth + 0.5) drawStrip(true);
  }

  function drawOne(ctx, C, G, cx, k) {
    const { LEFT, GUT, TOP, px, py, half, EW, EG } = geo;
    const g = G.g, rows = G.rows, n = rows.length;
    const two = games.length > 1;
    const cw = px - 1, ch = Math.max(1, py - 1);
    const hy = two ? 27 : 13;
    if (two) {
      ctx.font = k === shown ? "700 11px system-ui, sans-serif" : "500 11px system-ui, sans-serif";
      ctx.fillStyle = k === shown ? C.ink : C.ink2;
      ctx.textAlign = "center";
      ctx.fillText(`${LABEL[k]} · ${shortOutcome(g)}`, cx + GUT / 2, 11);
    }
    ctx.font = "600 10px system-ui, sans-serif";
    ctx.fillStyle = C.ink2;
    ctx.textAlign = "right";
    ctx.fillText("A  ←", cx - 2, hy);
    ctx.textAlign = "left";
    ctx.fillText("→  B", cx + GUT + 2, hy);
    ctx.fillStyle = C.hair;
    ctx.fillRect(cx + GUT / 2 - 0.5, TOP - 4, 1, n * py + 4);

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
    }

    if (EW) drawEval(ctx, C, rows, cx + GUT + half + EG, hy);
    const bx = cx + GUT + half + EG + EW + (two ? 6 : 10);
    ctx.textAlign = "left";
    if (g.outcome === "loop") {
      const mu = g.muTricks, P = g.periodTricks;
      ctx.strokeStyle = C.loop;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(cx - half - 4, TOP + mu * py - 0.5);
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
        ctx.fillText(L === 0 ? t("game.strip.orbit") : t("game.strip.lap", { n: L + 1 }), bx + (two ? 4 : 6), yA + 9);
      }
      const ever = t("game.strip.forever");  // moved left if it would pass the block's edge (the words differ by language)
      ctx.fillText(ever, Math.min(bx - 4, geo.ox[k] + geo.BW - 2 - ctx.measureText(ever).width), TOP + n * py + 16);
    } else {
      ctx.fillStyle = C.ink;
      ctx.font = "600 10px system-ui, sans-serif";
      ctx.fillText(t("game.wins", { p: g.outcome }), bx - 4, TOP + (n - 1) * py + ch / 2 + 3.5);
    }
  }

  // The evaluation column: one bar per trick from the middle (even chances), to the left (A's colour)
  // when A is ahead, to the right (B's) when B is, like the hands in the strip; a line joins the ends.
  function drawEval(ctx, C, rows, x0, hy) {
    const { TOP, py, EW } = geo, ch = Math.max(1, py - 1), xm = x0 + EW / 2;
    const xp = (p) => x0 + (1 - p) * EW;
    ctx.font = "600 10px system-ui, sans-serif";
    ctx.fillStyle = C.ink2;
    ctx.textAlign = "center";
    ctx.fillText(t("game.strip.eval"), xm, hy);
    ctx.fillStyle = C.hair;
    ctx.fillRect(x0, TOP - 4, EW, 1);
    ctx.fillRect(xm - 0.5, TOP - 4, 1, rows.length * py + 4);
    rows.forEach((r, i) => {
      const x = xp(pOf(r));
      ctx.fillStyle = pOf(r) >= 0.5 ? C.winA : C.winB;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(Math.min(x, xm), TOP + i * py, Math.abs(x - xm), ch);
    });
    ctx.globalAlpha = 1;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.25;
    ctx.lineJoin = "round";
    ctx.beginPath();
    rows.forEach((r, i) => {
      const x = xp(pOf(r)), y = TOP + i * py + ch / 2;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  function drawOverlay() {
    if (!geo) return;
    const { GUT, TOP, py, half, W, ox } = geo;
    const ctx = $("overlay").getContext("2d");
    ctx.clearRect(0, 0, W, geo.H);
    const C = colors();
    if (hoverRow >= 0) {
      ctx.fillStyle = "rgba(128, 128, 128, 0.16)";
      ctx.fillRect(0, TOP + hoverRow * py - 1, W, py + 1);
    }
    games.forEach((G, k) => {
      if (!curs[k]) return;
      const i = currentRow(k), x = ox[k];
      ctx.strokeStyle = k === shown ? C.ink : C.ink2;
      ctx.lineWidth = k === shown ? 1.5 : 1;
      ctx.strokeRect(x - 3.5, TOP + i * py - 2, 2 * half + GUT + geo.EG + geo.EW + 7, py + 2.5);
      if (k !== shown) return;
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      const ym = TOP + i * py + py / 2 - 0.5;
      ctx.moveTo(x - 5, ym); ctx.lineTo(x - 9, ym - 3.5); ctx.lineTo(x - 9, ym + 3.5);
      ctx.fill();
    });
  }

  function keepRowVisible() {
    if (!geo) return;
    const wrap = $("strip-wrap");
    const y = geo.TOP + currentRow() * geo.py;
    if (y < wrap.scrollTop + 30 || y > wrap.scrollTop + wrap.clientHeight - 30) {
      wrap.scrollTo({ top: y - wrap.clientHeight / 2, behavior: playing ? "auto" : "smooth" });
    }
  }

  // The row under the pointer, and in which strip (the nearest one).
  function rowAt(e) {
    const rect = $("overlay").getBoundingClientRect();
    const x = e.clientX - rect.left;
    hoverStrip = games.length > 1 && x >= geo.ox[1] - geo.GUT ? 1 : 0;
    const i = Math.floor((e.clientY - rect.top - geo.TOP) / geo.py);
    return i >= 0 && i < games[hoverStrip].rows.length ? i : -1;
  }

  function showTip(e, i) {
    const tip = $("tip"), wrap = $("strip-wrap");
    if (i < 0) { tip.style.display = "none"; return; }
    const r = games[hoverStrip].rows[i];
    const parts = [r.end ? t("game.tip.end") : t("game.tip.trick", { n: i + 1 }), t("game.tip.after", { n: r.steps }),
                   `A ${r.a.length} · B ${r.b.length}`];
    if (games.length > 1) parts.unshift(LABEL[hoverStrip]);
    if (!r.end) parts.push(t("game.tip.leads", { p: NAME[r.lead] }));
    if (EVAL && !r.end) parts.push(t("game.tip.eval", { e: evalText(pOf(r)) }));
    if (r.lap >= 0) parts.push(t("game.tip.lap", { n: r.lap + 1 }));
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
    const box = $("toast");
    box.textContent = msg;
    box.classList.add("show");
    setTimeout(() => box.classList.remove("show"), 1600);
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
      toast(ok ? t("game.copied") : t("game.copyfail"));
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(() => toast(t("game.copied")), fallback);
    } else {
      fallback();
    }
  }

  function setSpeed() {
    const v = Math.round(+$("speed").value);
    speed = SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, v))] || 5;
    $("speed-v").textContent = `${speed}/s`;
    $("speed").setAttribute("aria-valuetext", t("game.speed.text", { n: speed }));
  }

  function init() {
    document.body.classList.toggle("has-eval", !!EVAL);  // before the strip measures its width
    $("sec-model").hidden = !EVAL;
    $("eval-model").hidden = !EVALD;  // the switch, when there are two models
    if (EVAL) $("model-text").innerHTML = t("game.model.text", { games: EVAL.games, positions: EVALD ? EVALD.positions : 0 });
    if (EVALD) {
      try { evalModel = localStorage.getItem(EVAL_STORE) === "density" ? 1 : 0; } catch (e) { evalModel = 0; }
      document.querySelectorAll('input[name="evm"]').forEach((el) => {
        el.checked = +el.value === evalModel;
        el.addEventListener("change", () => {
          evalModel = +el.value;
          try { localStorage.setItem(EVAL_STORE, evalModel ? "density" : "cards"); } catch (e) { /* not kept */ }
          if (!games.length) return;
          renderSummary();
          drawStrip();
          renderEval();
        });
      });
    }
    document.querySelectorAll('input[name="show"]').forEach((el) => el.addEventListener("change", () => { pause(); showGame(+el.value); }));
    $("compare-close").addEventListener("click", () => load(CVC.dealStr(games[0].g.deal), T));
    const sel = $("presets");
    sel.innerHTML = `<option value="" disabled>${t("game.presets.head")}</option>`
      + DATA.presets.map((p, i) => `<option value="${i}">${t("game.preset", p)}</option>`).join("");
    sel.selectedIndex = 0;
    sel.addEventListener("change", () => load(DATA.presets[+sel.value].deal));

    // A's box may hold the whole deal (40 digits pasted in it): then B's is not read.
    $("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const a = $("deal-a").value;
      load(a.replace(/[^0-3]/g, "").length >= 40 ? a : a + "|" + $("deal-b").value);
    });
    $("info-btn").addEventListener("click", () => {
      const open = $("info").hidden;
      $("info").hidden = !open;
      $("info-btn").setAttribute("aria-expanded", String(open));
    });
    // The sections with data-wide-open start open on wide screens and closed on phones (again when the
    // width crosses 640 px); the overview is drawn again when it opens (closed, it has no width).
    const wide = window.matchMedia("(min-width: 641px)");
    const fold = () => document.querySelectorAll("details[data-wide-open]").forEach((d) => { d.open = wide.matches; });
    fold();
    wide.addEventListener("change", fold);
    $("sec-strip").addEventListener("toggle", () => { if ($("sec-strip").open && games.length) { drawStrip(); render(0); } });
    $("random").addEventListener("click", () => load(CVC.dealStr(CVC.randomDeal())));
    $("copy").addEventListener("click", copyLink);
    document.querySelectorAll('input[name="rule"]').forEach((el) =>
      el.addEventListener("change", () => load(CVC.dealStr(games[0].g.deal), 0, games[1] ? CVC.dealStr(games[1].g.deal) : null)));

    $("lap").addEventListener("click", () => {
      pause();
      goto(game.muSteps + (lapOf(T) + 1) * game.periodSteps);
    });
    $("b-start").addEventListener("click", () => { pause(); goto(0); });
    $("b-pcard").addEventListener("click", () => { pause(); goto(T - 1); });
    $("b-ncard").addEventListener("click", () => { pause(); goto(T + 1); });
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
    ov.addEventListener("click", (e) => {
      const i = rowAt(e);
      if (i < 0) return;
      pause();
      const k = hoverStrip;
      if (k !== shown) showGame(k);
      goto(games[k].rows[i].steps);
    });

    document.addEventListener("keydown", (e) => {
      const t = e.target;
      if (e.metaKey || e.ctrlKey || e.altKey || !t.closest) return;
      if (t.closest('select, textarea, input:not([type="range"])')) return;   // typing
      const byTrick = e.key === "ArrowUp" || e.key === "ArrowDown";
      if (t.type === "range" && e.key !== " " && !(t.id === "scrub" && byTrick)) return;  // other keys move the slider itself
      if (t.closest("button, summary") && (e.key === " " || e.key === "Enter")) return;  // the button (or section) handles it
      const keys = {
        " ": () => (playing ? pause() : play()),
        ArrowLeft: () => { pause(); e.shiftKey ? prevTrick() : goto(T - 1); },
        ArrowRight: () => { pause(); e.shiftKey ? nextTrick() : goto(T + 1); },
        s: () => { pause(); showGame(1 - shown); },
        S: () => { pause(); showGame(1 - shown); },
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
    const random = q.get("deal") === "random";
    const want = random ? CVC.dealStr(CVC.randomDeal()) : q.get("deal") || DATA.presets[0].deal;
    if (!load(want, +(q.get("t") || 0), random ? null : q.get("vs"))) load(DEAL_2017);
  }

  init();
})();
