// strings.js - every text of the site, in English and Italian (used through i18n.js).
//
// key: { en, it }. A value is a string, which may hold HTML, or a function (a, f) of the
// arguments a and the formatters f of the language (f.num(x, decimals), f.dec(x, max decimals),
// f.sig(x, digits), f.pl(n, one, many), f.ord(k), f.and(list), f.date(iso)). Both languages must have the same keys (make test-web checks it).
//
// Orbit (orbita) is a repeating cycle. Constellation (costellazione) is the corresponding
// basin of attraction. Deal (mescolata) means the initial order of both hands. The rules call
// aces, twos and threes by name. Short labels and charts use 1, 2 and 3.
const CVC_STRINGS = {
  // the top bar, on every page (also the page titles: "<name> · cavacamisa")
  "lang.switch": { en: "Language", it: "Lingua" },
  "nav.game": { en: "Replay", it: "Simulatore" },
  "nav.stats": { en: "Statistics", it: "Statistiche" },
  "nav.basin": { en: "Constellations", it: "Costellazioni" },
  "nav.nearmiss": { en: "Card swaps", it: "Scambi" },

  // index.html
  "home.lead": {
    en: "A card game with no choices. Some deals never end.",
    it: "Un gioco di carte senza scelte. Alcune partite durano all’infinito.",
  },
  "home.project": {
    en: `Cavacamisa is the Italian version of beggar-my-neighbour. Suits don’t affect play, so there are
      <b>193,584,473,082,000</b> distinct deals by card value. The goal is to test every one, find all the infinite games
      and measure how long the rest last.`,
    it: `Cavacamisa è la variante italiana di <i lang="en">beggar-my-neighbour</i>. I semi non contano.
      Se distinguiamo le carte solo per valore, le distribuzioni iniziali possibili sono <b>193.584.473.082.000</b>.
      L’obiettivo è provarle tutte, trovare ogni partita infinita e misurare la durata delle altre.`,
  },
  "home.rules": {
    en: `Each player starts with 20 cards. A goes first, then the players take turns flipping the top card of their own stack.
      An ace, two or three makes the opponent pay 1, 2 or 3 cards in a row. If they flip an ace, two or three while paying,
      the roles reverse. If they pay in full with zeros, the player who set the payment takes the pile, adds it under their stack in play order
      and leads the next trick. Under the rule used here, you lose when you run out of cards.`,
    it: `Si parte con 20 carte a testa. A gioca per primo, poi i due giocatori girano a turno la prima carta del proprio mazzetto.
      Un asso, un due o un tre obbliga l’avversario a pagare 1, 2 o 3 carte di fila. Se durante il pagamento esce un asso, un due o un tre,
      i ruoli si invertono. Se escono solo zeri e il pagamento è completo, chi l’ha imposto raccoglie le carte in tavola,
      le mette sotto il proprio mazzetto nell’ordine in cui sono uscite e apre la presa successiva. Nella variante usata qui, chi resta senza carte perde.`,
  },
  "home.other": { en: "0 · other cards", it: "0 · altre carte" },
  "home.ace": { en: "1 · ace", it: "1 · asso" },
  "home.two": { en: "2 · two", it: "2 · due" },
  "home.three": { en: "3 · three", it: "3 · tre" },
  "home.game": {
    en: "Replay any deal, card by card. If the game runs forever, jump straight to the start of its orbit.",
    it: "Segui qualsiasi partita, carta per carta. Se è infinita, salta direttamente all’inizio del ciclo.",
  },
  "home.first": { en: "Watch the first infinite game we found (2017) →", it: "Guarda la prima partita infinita scoperta nel progetto (2017) →" },
  "home.longest": {
    en: (a, f) => `${a.run ? `Longest finite game${a.done ? "" : " found so far"}` : "A very long finite game"} (${f.pl(a.steps, "card", "cards")}, ${a.outcome} wins) →`,
    it: (a, f) => `${a.run ? `La partita finita più lunga${a.done ? "" : " trovata finora"}` : "Una partita finita molto lunga"} (${f.pl(a.steps, "carta", "carte")}, vince ${a.outcome}) →`,
  },
  "home.random": { en: "Replay a random deal →", it: "Guarda una partita a caso →" },
  "home.basin": {
    en: "Different deals can lead to the same repeating cycle, or orbit. Follow the branches into the ring to see which positions lead there.",
    it: "Partite diverse possono entrare nello stesso ciclo, detto orbita. Segui i rami verso l’anello per vedere da quali posizioni ci si arriva.",
  },
  "home.basin2017": { en: "The constellation of the 2017 orbit →", it: "La costellazione dell'orbita del 2017 →" },
  "home.table": { en: "Browse the orbit catalog ↓", it: "Vai al catalogo delle orbite ↓" },
  "home.nearmiss": {
    en: "Swap two cards in an infinite deal. Will the game end, find a different orbit or return to the same one?",
    it: "Scambia due carte all’inizio di una partita infinita. La partita finirà, entrerà in un’altra orbita o tornerà nella stessa?",
  },
  "home.nmall": { en: "Explore the swap map →", it: "Esplora la mappa degli scambi →" },
  "home.nm2017": { en: "Try swaps on the 2017 deal →", it: "Prova gli scambi sulla partita del 2017 →" },
  "home.stats": {
    en: "How much is an ace worth? Does going first help? A billion random deals give us estimates. The exhaustive search tracks how long games can last.",
    it: "Quanto vale un asso? Conviene iniziare? Un miliardo di partite casuali dà una stima. La ricerca esaustiva misura fin dove può arrivare la durata di una partita.",
  },
  "home.statslink": { en: "Explore the statistics →", it: "Esplora le statistiche →" },
  "home.cycles": { en: "Catalog of infinite games", it: "Catalogo delle partite infinite" },
  "home.th.cycle": { en: "Orbit", it: "Orbita" },
  "home.th.pcards": { en: "Period (cards)", it: "Periodo (carte)" },
  "home.th.ptricks": { en: "Period (tricks)", it: "Periodo (prese)" },
  "home.th.swap": { en: "A and B swap roles each lap", it: "A e B si scambiano i ruoli a ogni giro" },
  "home.th.deals": { en: "Infinite deals", it: "Mescolate infinite" },
  "home.th.states": { en: "Positions in the constellation", it: "Posizioni nella costellazione" },
  "home.th.far": { en: "Max. distance (tricks)", it: "Distanza max. (prese)" },
  "home.cycle": { en: (a) => `Orbit ${a.n}`, it: (a) => `Orbita ${a.n}` },
  "home.new": { en: "new", it: "nuova" },
  "home.yes": { en: "yes", it: "sì" },
  "home.no": { en: "no", it: "no" },
  "home.tobasin": { en: "constellation →", it: "costellazione →" },
  "home.watch": { en: "watch one →", it: "guardane una →" },
  "home.note": {
    en: (a, f) => `${f.pl(a.deals, "infinite deal", "infinite deals")} in ${f.pl(a.cycles, "orbit", "orbits")} shown here. Each orbit’s count is exact.
      Working backward from the cycle finds every starting deal that reaches it.`,
    it: (a, f) => `${f.pl(a.deals, "mescolata infinita", "mescolate infinite")} in ${f.pl(a.cycles, "orbita", "orbite")} nel catalogo.
      Il totale di ogni orbita è esatto. Partendo dal ciclo e risalendo alle posizioni precedenti si trovano tutte le distribuzioni iniziali che lo raggiungono.`,
  },
  "home.noterun": {
    en: (a, f) => a.done ? " The exhaustive search is complete." : ` The search has tested ${f.dec(a.pct, 2)}% of all deals so far. More orbits may turn up.`,
    it: (a, f) => a.done ? " La ricerca esaustiva è completa." : ` La ricerca ha esaminato ${f.art("il", f.dec(a.pct, 2))}% delle distribuzioni possibili. Potrebbero emergere altre orbite.`,
  },
  "home.nodata": {
    en: "No data: run <code>./viz.py site</code> and open the generated <code>site/index.html</code>.",
    it: "Nessun dato: esegui <code>./viz.py site</code> e apri il file generato <code>site/index.html</code>.",
  },
  "home.footer": { en: (a, f) => `Data generated ${f.date(a.date)}.`, it: (a, f) => `Dati generati ${f.art("il", f.date(a.date))}.` },
  // game.html, game.js: Replay
  "game.deal.aria": { en: "A deal as 40 digits. A's 20 cards first, then B's. Enter each hand from top to bottom.", it: "Una mescolata in 40 cifre. Prima le 20 carte di A, poi quelle di B. Per ogni mano, dalla cima del mazzetto al fondo." },
  "game.deal.ph": { en: "A’s 20 cards | B’s 20 cards (0–3, top first)", it: "20 carte di A | 20 carte di B (0–3, dalla cima)" },
  "game.watch": { en: "Load deal", it: "Carica" },
  "game.random": { en: "Random deal", it: "Mescolata a caso" },
  "game.presets.aria": { en: "Example deals", it: "Partite di esempio" },
  "game.presets.head": { en: "Example deals…", it: "Partite di esempio…" },
  "game.preset": {
    en: (p, f) => (p.kind === "cycle" ? `Orbit ${p.n}${p.known ? "" : " (new)"}: repeats every ${f.pl(p.period, "card", "cards")}`
      : p.kind === "long" ? `${f.pl(p.steps, "card", "cards")} · ${p.outcome} wins` : "The 2017 infinite game"),
    it: (p, f) => (p.kind === "cycle" ? `Orbita ${p.n}${p.known ? "" : " (nuova)"}: si ripete ogni ${f.pl(p.period, "carta", "carte")}`
      : p.kind === "long" ? `${f.pl(p.steps, "carta", "carte")} · vince ${p.outcome}` : "La partita infinita del 2017"),
  },
  "game.rule.aria": { en: "End rule", it: "Regola di fine partita" },
  "game.rule.empty": { en: "Empty hand loses", it: "Perde chi resta senza carte" },
  "game.rule.empty.title": {
    en: "You lose as soon as you run out of cards. The search uses this rule.",
    it: "Perdi appena resti senza carte. La ricerca usa questa regola.",
  },
  "game.rule.must": { en: "Can't play loses", it: "Perde chi non può giocare" },
  "game.rule.must.title": { en: "You lose only when you must play and have no cards", it: "Perdi solo quando devi giocare e non hai carte" },
  "game.copy": { en: "Copy link", it: "Copia link" },
  "game.copy.title": { en: "Copy a link to this game", it: "Copia un link a questa partita" },
  "game.copied": { en: "Link copied", it: "Link copiato" },
  "game.copyfail": { en: "Copy the link from the address bar.", it: "Copia il link dalla barra degli indirizzi." },
  "deal.invalid": {
    en: "Enter 40 digits with 28 zeros and four each of 1, 2 and 3. A’s 20 cards come first.",
    it: "Inserisci 40 cifre, con 28 zeri, quattro 1, quattro 2 e quattro 3. Le prime 20 carte sono di A.",
  },
  "game.cmp.aria": { en: "The game on the table", it: "La partita sul tavolo" },
  "game.cmp.close": { en: "Close comparison", it: "Chiudi il confronto" },
  "game.cmp.close.title": { en: "Watch only this deal", it: "Guarda solo questa mescolata" },
  "game.lbl.this": { en: "This deal", it: "Questa mescolata" },
  "game.lbl.swap": { en: "After the swap", it: "Dopo lo scambio" },
  "game.lbl.other": { en: "The other deal", it: "L'altra mescolata" },
  "game.cmp.swap": {
    en: (a, f) => `differ by a swap of ${a.p0}'s ${f.ord(a.k0)} card (a ${a.v0}) and ${a.p1}'s ${f.ord(a.k1)} (a ${a.v1})`,
    it: (a, f) => `differiscono per lo scambio ${f.art("della", f.ord(a.k0))} carta di ${a.p0} (${+a.v0 === 0 ? "uno" : "un"} ${a.v0})
      con ${f.art("la", f.ord(a.k1))} di ${a.p1} (${+a.v1 === 0 ? "uno" : "un"} ${a.v1})`,
  },
  "game.cmp.diff": { en: (a, f) => `differ at ${f.pl(a.n, "position", "positions")}`, it: (a, f) => `differiscono in ${f.pl(a.n, "posizione", "posizioni")}` },
  "game.cmp.intro": {
    en: (a) => `The two deals ${a.what}. The table marks the affected cards with <span class="mark-dot"></span>. `,
    it: (a) => `Le due mescolate ${a.what}. Sul tavolo, le carte interessate sono segnate con <span class="mark-dot"></span>. `,
  },
  "game.cmp.part": {
    en: (a, f) => `The games first diverge at <b>card ${f.num(a.card)}</b> (trick ${f.num(a.trick)}).
      This game ${a.o0}. The other ${a.o1}.`,
    it: (a, f) => `Le due partite divergono alla <b>carta ${f.num(a.card)}</b> (presa ${f.num(a.trick)}).
      Questa ${a.o0}. L’altra ${a.o1}.`,
  },
  "game.cmp.same": {
    en: "Both games play the same sequence of card values.",
    it: "Le due partite giocano la stessa sequenza di valori.",
  },
  "game.out.ends": {
    en: (a, f) => `ends after ${f.pl(a.steps, "card", "cards")} (${a.p} wins)`,
    it: (a, f) => `finisce dopo ${f.pl(a.steps, "carta", "carte")} (vince ${a.p})`,
  },
  "game.out.forever": {
    en: (a) => `goes on forever${a.n ? ` (orbit ${a.n})` : ""}`,
    it: (a) => `va avanti per sempre${a.n ? ` (orbita ${a.n})` : ""}`,
  },
  "game.infinite": { en: "Infinite game", it: "Partita infinita" },
  "game.wins": { en: (a) => `${a.p} wins`, it: (a) => `vince ${a.p}` },
  "game.st.before": { en: "tricks before the orbit", it: "prese prima dell'orbita" },
  "game.st.ptricks": { en: "tricks per lap", it: "prese a giro" },
  "game.st.pcards": { en: "cards per lap", it: "carte a giro" },
  "game.st.cards": { en: "cards played", it: "carte giocate" },
  "game.st.tricks": { en: "completed tricks", it: "prese concluse" },
  "game.st.longest": { en: "cards in the longest trick", it: "carte nella presa più lunga" },
  "game.st.eval": { en: "model estimate at the start", it: "stima del modello all’inizio" },
  "game.ex.loop": {
    en: (a, f) => (a.mu ? `The game enters the orbit after <b>${f.pl(a.mu, "trick", "tricks")}</b> (${f.pl(a.muSteps, "card", "cards")}). `
      : "The game starts on the orbit. ")
      + `The same sequence of <b>${f.pl(a.P, "trick", "tricks")}</b> (${f.pl(a.PSteps, "card", "cards")}) repeats forever.`
      + (a.swapped ? " A and B swap roles each lap. It takes two laps for each player to get their own hand back." : ""),
    it: (a, f) => (a.mu ? `La partita entra nell’orbita dopo <b>${f.pl(a.mu, "presa", "prese")}</b> (${f.pl(a.muSteps, "carta", "carte")}). `
      : "La partita parte già sull’orbita. ")
      + `La stessa sequenza di <b>${f.pl(a.P, "presa", "prese")}</b> (${f.pl(a.PSteps, "carta", "carte")}) si ripete all’infinito.`
      + (a.swapped ? " A e B si scambiano i ruoli a ogni giro. La posizione all’ingresso nell’orbita ritorna dopo due giri." : ""),
  },
  "game.ex.orbit": {
    en: (a, f) => ` <b>Orbit ${a.n}</b>${a.known ? "" : " (provisional number)"} has ${f.pl(a.deals, "starting deal", "starting deals")} in its basin.
      <a href="${a.href}">Find this deal in the constellation →</a>`,
    it: (a, f) => ` Il bacino dell’<b>orbita ${a.n}</b>${a.known ? "" : " (numero provvisorio)"} contiene ${f.pl(a.deals, "mescolata iniziale", "mescolate iniziali")}.
      <a href="${a.href}">Trova questa mescolata nella costellazione →</a>`,
  },
  "game.ex.unknown": { en: " <b>This orbit is not in the list of known orbits.</b>", it: " <b>Quest'orbita non è nell'elenco delle orbite note.</b>" },
  "game.ex.finite": {
    en: (a, f) => `The game ends with ${a.loser} out of cards. In total, <b>${f.pl(a.steps, "card", "cards")}</b> played and ${f.pl(a.tricks, "completed trick", "completed tricks")}.`,
    it: (a, f) => `La partita finisce con ${a.loser} senza carte. In tutto, <b>${f.pl(a.steps, "carta giocata", "carte giocate")}</b> e ${f.pl(a.tricks, "presa conclusa", "prese concluse")}.`,
  },
  "game.ex.nearmiss": {
    en: (a) => ` <a href="${a.href}">See what changes when you swap two cards →</a>`,
    it: (a) => ` <a href="${a.href}">Scambia due carte e guarda cosa cambia →</a>`,
  },
  "game.table.aria": { en: "The table", it: "Il tavolo" },
  "game.toplay": { en: "to play", it: "di turno" },
  "game.count": { en: (a, f) => f.pl(a.n, "card", "cards"), it: (a, f) => f.pl(a.n, "carta", "carte") },
  "game.pile.empty": { en: "empty pile", it: "nessuna carta in tavola" },
  "game.owes": { en: (a, f) => `${a.p} owes <b>${f.pl(a.n, "card", "cards")}</b>`, it: (a, f) => `${a.p} deve pagare <b>${f.pl(a.n, "carta", "carte")}</b>` },
  "game.table.note": {
    en: `The outline marks the next card. Cards won in a trick go to the right, under the winner’s stack.<span class="eval-only">
      The bar shows the model’s estimate of who wins, based on the hands at the start of the trick.</span>`,
    it: `Il bordo evidenzia la prossima carta. Chi fa la presa mette le carte vinte in fondo al proprio mazzetto, a destra.<span class="eval-only">
      La barra mostra la probabilità di vittoria stimata dal modello in base alle mani all’inizio della presa.</span>`,
  },
  "game.nar.first": { en: (a) => `${a.p} leads the first trick.`, it: (a) => `${a.p} è di mano nella prima presa.` },
  "game.nar.take": {
    en: (a, f) => `${a.p} pays the last card. <b>${a.x} takes the pile</b> (${f.pl(a.n, "card", "cards")}).`,
    it: (a, f) => `${a.p} paga l’ultima carta. <b>${a.x} raccoglie le carte in tavola</b> (${f.pl(a.n, "carta", "carte")}).`,
  },
  "game.nar.court": {
    en: (a, f) => `${a.p} ${a.paying ? "answers with" : "plays"} a <b>${a.card}</b>: ${a.paying ? "now " : ""}${a.o} must pay ${f.pl(a.card, "card", "cards")}.`,
    it: (a, f) => `${a.p} ${a.paying ? "risponde con" : "gioca"} un <b>${a.card}</b>: ${a.paying ? "ora " : ""}${a.o} deve pagare ${f.pl(a.card, "carta", "carte")}.`,
  },
  "game.nar.pay0": {
    en: (a) => `${a.p} pays a 0 (${a.left} more to go).`,
    it: (a) => `${a.p} paga uno 0 (${a.left === 1 ? "ne manca 1" : `ne mancano ${a.left}`}).`,
  },
  "game.nar.play0": { en: (a) => `${a.p} plays a 0.`, it: (a) => `${a.p} gioca uno 0.` },
  "game.nar.over": {
    en: (a) => ` <b>${a.w} wins</b>: ${a.l} has no cards left.`,
    it: (a) => ` <b>Vince ${a.w}</b>: ${a.l} è rimasto senza carte.`,
  },
  "game.nar.part": {
    en: " <b>The two games diverge here.</b>",
    it: " <b>Qui le due partite divergono.</b>",
  },
  "game.status.loop": {
    en: (a, f) => `Card ${f.num(a.card)} · trick ${f.num(a.trick)} · `
      + (a.lap > 0 ? `in the orbit, lap ${f.num(a.lap)}` : `the orbit starts at trick ${f.num(a.start)}`),
    it: (a, f) => `Carta ${f.num(a.card)} · presa ${f.num(a.trick)} · `
      + (a.lap > 0 ? `nell'orbita, giro ${f.num(a.lap)}` : `l'orbita comincia alla presa ${f.num(a.start)}`),
  },
  "game.status.finite": {
    en: (a, f) => `Card ${f.num(a.card)} of ${f.num(a.total)} · trick ${f.num(a.trick)}`,
    it: (a, f) => `Carta ${f.num(a.card)} di ${f.num(a.total)} · presa ${f.num(a.trick)}`,
  },
  "game.status.other": { en: (a, f) => ` · the other game is at card ${f.num(a.t)}`, it: (a, f) => ` · l'altra partita è alla carta ${f.num(a.t)}` },
  "game.eval.won": { en: (a) => `${a.p} has won`, it: (a) => `Ha vinto ${a.p}` },
  "game.eval.at": {
    en: (a) => `Estimated chance to win at the start of the trick (${a.e})`,
    it: (a) => `Probabilità di vittoria stimata all’inizio della presa (${a.e})`,
  },
  "game.eval.model": {
    en: " from the counts of aces, twos and threes in each hand.",
    it: " in base al numero di assi, due e tre in ciascuna mano.",
  },
  "game.eval.model.density": {
    en: " from the aces, twos and threes in each hand, how many cards each player holds, and how tightly each hand’s aces, twos and threes are packed (next to each other or one card apart, more often than by chance).",
    it: " in base ad assi, due e tre di ciascuna mano, al numero di carte di ciascun giocatore e a quanto sono ravvicinati assi, due e tre in ogni mano (attaccati o a una carta di distanza, più spesso che per puro caso).",
  },
  "game.evm.h": { en: "Estimate", it: "Stima" },
  "game.evm.aria": { en: "Model behind the estimate", it: "Modello della stima" },
  "game.evm.cards": { en: "aces, twos, threes", it: "assi, due, tre" },
  "game.evm.density": { en: "+ density", it: "+ densità" },
  "game.evm.note": {
    en: "<b>+ density</b> also weighs how many cards each player holds and how tightly each hand’s aces, twos and threes are packed.",
    it: "<b>+ densità</b> tiene conto anche di quante carte ha ciascun giocatore e di quanto sono ravvicinati assi, due e tre in ogni mano.",
  },
  "game.scrub.aria": { en: "Position in the game", it: "Posizione nella partita" },
  "game.keys": {
    en: `<kbd>Space</kbd> play · <kbd>←</kbd><kbd>→</kbd> card · <kbd>↑</kbd><kbd>↓</kbd> trick<span id="keys-switch" hidden> · <kbd>S</kbd> switch game</span>`,
    it: `<kbd>Spazio</kbd> avvia · <kbd>←</kbd><kbd>→</kbd> carta · <kbd>↑</kbd><kbd>↓</kbd> presa<span id="keys-switch" hidden> · <kbd>S</kbd> cambia partita</span>`,
  },
  "game.b.start": { en: "Start (Home)", it: "Inizio (tasto Home)" },
  "game.b.ptrick": { en: "Previous trick (↑)", it: "Presa precedente (↑)" },
  "game.b.pcard": { en: "Previous card (←)", it: "Carta precedente (←)" },
  "game.b.play": { en: "Play / pause (Space)", it: "Avvia / ferma (Spazio)" },
  "game.b.ncard": { en: "Next card (→)", it: "Carta successiva (→)" },
  "game.b.ntrick": { en: "Next trick (↓)", it: "Presa successiva (↓)" },
  "game.b.endorbit": { en: "Start of the orbit (End)", it: "Inizio dell'orbita (tasto End)" },
  "game.b.end": { en: "End (End)", it: "Fine (tasto End)" },
  "game.speed": { en: "Speed", it: "Velocità" },
  "game.speed.text": { en: (a) => `${a.n} cards per second`, it: (a) => `${a.n} carte al secondo` },
  "game.strip.aria": { en: "Every trick of the game", it: "Tutte le prese della partita" },
  "game.strip.h": { en: "Trick by trick", it: "Una presa alla volta" },
  "game.leg.leads": { en: "leads", it: "è di mano" },
  "game.leg.orbit": { en: "orbit", it: "orbita" },
  "game.leg.part": { en: "first difference", it: "prima differenza" },
  "game.caption": {
    en: `Click a row to jump to that trick. A’s hand is on the left and B’s on the right, with the top cards nearest the centre line.<span class="eval-only">
      The <b>eval</b> column leans toward the player the model favours. It applies the logistic fit from the starting hands in the random sample to each trick.</span>`,
    it: `Clicca su una riga per andare a quella presa. La mano di A è a sinistra, quella di B a destra, con le prime carte vicino alla linea centrale.<span class="eval-only">
      La colonna <b>val.</b> punta verso il giocatore favorito dal modello. A ogni presa applichiamo la regressione logistica stimata sulle mani iniziali del campione casuale.</span>`,
  },
  "game.strip.end": { en: "end", it: "fine" },
  "game.strip.orbit": { en: "orbit", it: "orbita" },
  "game.strip.lap": { en: (a) => `lap ${a.n}`, it: (a) => `giro ${a.n}` },
  "game.strip.forever": { en: "↻ forever", it: "↻ per sempre" },
  "game.strip.eval": { en: "eval", it: "val." },
  "game.tip.end": { en: "End of the game", it: "Fine della partita" },
  "game.tip.trick": { en: (a, f) => `Trick ${f.num(a.n)}`, it: (a, f) => `Presa ${f.num(a.n)}` },
  "game.tip.after": { en: (a, f) => `after ${f.pl(a.n, "card", "cards")}`, it: (a, f) => `dopo ${f.pl(a.n, "carta", "carte")}` },
  "game.tip.leads": { en: (a) => `${a.p} leads`, it: (a) => `${a.p} è di mano` },
  "game.tip.eval": { en: (a) => `eval ${a.e}`, it: (a) => `val. ${a.e}` },
  "game.tip.lap": { en: (a) => `orbit, lap ${a.n}`, it: (a) => `orbita, giro ${a.n}` },
  // basin.html, basin.js: Constellations
  "basin.h": { en: "Constellation", it: "Costellazione" },
  "basin.select.aria": { en: "Orbit", it: "Orbita" },
  "basin.find.ph": { en: "Find a deal: A's 20 cards | B's 20 cards", it: "Cerca una mescolata: 20 carte di A | 20 carte di B" },
  "basin.find.aria": { en: "Find a deal", it: "Cerca una mescolata" },
  "basin.find": { en: "Find", it: "Cerca" },
  "basin.svg.aria": {
    en: "The constellation of the orbit, drawn as trees around a ring",
    it: "La costellazione dell'orbita, disegnata come alberi attorno a un anello",
  },
  "basin.ramp": { en: "leader's cards: few <i></i> many", it: "carte di chi è di mano: poche <i></i> molte" },
  "basin.key.deal": { en: "starting deal (20 each)", it: "mescolata iniziale (20 a testa)" },
  "basin.key.orbit": { en: "orbit · clockwise", it: "orbita · senso orario" },
  "basin.only": { en: "Only reachable positions", it: "Solo posizioni raggiungibili" },
  "basin.zoom": { en: "Scroll to zoom. Drag to move.", it: "Usa la rotella per lo zoom. Trascina per spostarti." },
  "basin.reset": { en: "Reset view", it: "Ripristina" },
  "basin.deals.h": { en: "Starting deals that reach this orbit", it: "Mescolate che portano a quest’orbita" },
  "basin.nod3": {
    en: "<p>D3 is missing: run <code>make vendor</code>, then <code>./viz.py site</code>.</p>",
    it: "<p>Manca D3: esegui <code>make vendor</code> e poi <code>./viz.py site</code>.</p>",
  },
  "basin.nodata": {
    en: "<p>No data: run <code>./viz.py site</code> and open the generated <code>site/basin.html</code>.</p>",
    it: "<p>Nessun dato: esegui <code>./viz.py site</code> e apri il file generato <code>site/basin.html</code>.</p>",
  },
  "basin.option": {
    en: (a, f) => `Orbit ${a.n}${a.known ? "" : " (new)"} · ${f.pl(a.tricks, "trick", "tricks")}, ${f.pl(a.deals, "deal", "deals")}`,
    it: (a, f) => `Orbita ${a.n}${a.known ? "" : " (nuova)"} · ${f.pl(a.tricks, "presa", "prese")}, ${f.pl(a.deals, "mescolata", "mescolate")}`,
  },
  "basin.title": {
    en: (a) => `Constellation of orbit ${a.n}${a.known ? "" : '<span class="new">new</span>'}`,
    it: (a) => `Costellazione dell'orbita ${a.n}${a.known ? "" : '<span class="new">nuova</span>'}`,
  },
  "basin.doctitle": { en: (a) => `Constellation of orbit ${a.n} · cavacamisa`, it: (a) => `Costellazione dell'orbita ${a.n} · cavacamisa` },
  "basin.orbit": { en: (a) => `Orbit ${a.n}`, it: (a) => `Orbita ${a.n}` },
  "basin.tricks": { en: (a, f) => f.pl(a.n, "trick", "tricks"), it: (a, f) => f.pl(a.n, "presa", "prese") },
  "basin.center.len": {
    en: (a, f) => `${f.pl(a.tricks, "trick", "tricks")} · ${f.pl(a.cards, "card", "cards")}`,
    it: (a, f) => `${f.pl(a.tricks, "presa", "prese")} · ${f.pl(a.cards, "carta", "carte")}`,
  },
  "basin.center.swap": { en: "A ↔ B each lap", it: "A ↔ B a ogni giro" },
  "basin.center.forever": { en: "↻ forever", it: "↻ per sempre" },
  "basin.about.p1": {
    en: (a, f) => `This orbit repeats every <b>${f.pl(a.tricks, "trick", "tricks")} (${f.pl(a.cards, "card", "cards")})</b>.
      Its <b>basin of attraction</b>, drawn here as a constellation, includes every position that leads into it.${a.swapped ? " A and B swap roles each lap." : ""}`,
    it: (a, f) => `Quest’orbita si ripete ogni <b>${f.pl(a.tricks, "presa", "prese")} (${f.pl(a.cards, "carta", "carte")})</b>.
      Il suo <b>bacino di attrazione</b>, qui disegnato come una costellazione, comprende tutte le posizioni che la raggiungono.${a.swapped ? " A e B si scambiano i ruoli a ogni giro." : ""}`,
  },
  "basin.st.states": { en: "positions in the constellation", it: "posizioni nella costellazione" },
  "basin.st.deals": { en: "infinite deals", it: "mescolate infinite" },
  "basin.st.onorbit": { en: "positions on the orbit", it: "posizioni sull'orbita" },
  "basin.st.far": { en: "maximum distance to the orbit", it: "distanza massima dall’orbita" },
  "basin.about.p2": {
    en: `Each dot records the two ordered hands with the pile empty and the player about to lead listed first.
      Each step inward plays one trick. Once on the ring, play follows it clockwise forever.`,
    it: `Ogni punto mostra le due mani a tavolo vuoto, nell’ordine delle carte, con la mano di chi inizia la presa per prima.
      Ogni passo verso l’interno corrisponde a una presa. Sull’anello, la partita prosegue in senso orario all’infinito.`,
  },
  "basin.about.p3": {
    en: `Outlined dots mark <b>starting deals</b> with 20 cards each. Select a dot to trace its path to the orbit.
      Its colour shows how many cards the player about to lead holds.`,
    it: `I punti con un bordo segnano le <b>mescolate iniziali</b>, con 20 carte a testa. Seleziona un punto per seguirne il percorso fino all’orbita.
      Il colore indica quante carte ha chi è di mano.`,
  },
  "basin.about.p4": {
    en: (a, f) => `Only <b>${f.num(a.reached)} of ${f.num(a.total)} positions</b> (${f.num(a.pct)}%) can occur in games that start with 20 cards each.
      The rest would reach the orbit if play started from those positions.`,
    it: (a, f) => `Solo <b>${f.num(a.reached)} posizioni su ${f.num(a.total)}</b> (${f.num(a.pct)}%) si possono incontrare partendo da 20 carte a testa.
      Anche le altre porterebbero all’orbita se si cominciasse a giocare da lì.`,
  },
  "basin.showall": { en: "Show all positions", it: "Mostra tutte le posizioni" },
  "basin.showonly": { en: "Show only reachable positions", it: "Mostra solo le posizioni raggiungibili" },
  "basin.about.new": {
    en: (a) => `<b>New orbit.</b> ${a.swaps ? "A swap of two cards in a known infinite deal led to this orbit."
      : "The exhaustive search found this orbit."} Its number is provisional.`,
    it: (a) => `<b>Nuova orbita.</b> ${a.swaps ? "È emersa scambiando due carte in una mescolata infinita già nota."
      : "È emersa dalla ricerca esaustiva."} Il numero è provvisorio.`,
  },
  "basin.about.warn": {
    en: (a) => `<b>Warning</b>: the summary lists ${a.n} deals for this orbit.`,
    it: (a) => `<b>Attenzione</b>: il riepilogo indica ${a.n} mescolate per quest'orbita.`,
  },
  "basin.where": {
    en: (a, f) => (a.on ? `on the orbit (position ${a.i} of ${a.P})` : `${f.pl(a.dist, "trick", "tricks")} from the orbit`),
    it: (a, f) => (a.on ? `sull'orbita (posizione ${a.i} di ${a.P})` : `a ${f.pl(a.dist, "presa", "prese")} dall'orbita`),
  },
  "basin.up": {
    en: (a, f) => (a.kind === "orbit" ? (a.v ? `${f.pl(a.v, "deal joins", "deals join")} the orbit here` : "no deal joins the orbit here")
      : a.kind === "deal" ? (a.v ? `${f.pl(a.v, "other deal passes", "other deals pass")} through here` : "no other deal passes through here")
        : a.v ? `${f.pl(a.v, "deal passes", "deals pass")} through here` : "no game ever reaches this position"),
    it: (a, f) => (a.kind === "orbit" ? (a.v ? `da ${f.pl(a.v, "mescolata si entra", "mescolate si entra")} in orbita in questo punto` : "nessuna partita entra in orbita in questo punto")
      : a.kind === "deal" ? (a.v ? `${a.v === 1 ? "un’altra partita passa" : `altre ${f.num(a.v)} partite passano`} da qui` : "nessun’altra partita passa da qui")
        : a.v ? `${f.pl(a.v, "partita passa", "partite passano")} da qui` : "nessuna partita con 20 carte a testa passa da qui"),
  },
  "basin.hand": {
    en: (a, f) => (a.deal ? `${a.p} · 20 cards` : `${a.lead ? "leads" : "follows"} · ${f.num(a.n)}`),
    it: (a, f) => (a.deal ? `${a.p} · 20 carte` : `${a.lead ? "di mano" : "risponde"} · ${f.num(a.n)}`),
  },
  "basin.bars.on": { en: "on the orbit", it: "sull'orbita" },
  "basin.bars.away": { en: (a, f) => `${f.pl(a.d, "trick", "tricks")} away`, it: (a, f) => `a ${f.pl(a.d, "presa", "prese")}` },
  "basin.deal.title": { en: "Select this deal", it: "Seleziona questa mescolata" },
  "basin.deal.on": { en: "on orbit", it: "sull'orbita" },
  "basin.deal.away": { en: (a, f) => `${f.pl(a.d, "trick", "tricks")} away`, it: (a, f) => `a ${f.pl(a.d, "presa", "prese")}` },
  "basin.sel.orbit": {
    en: (a) => `<p>This position is <b>${a.where}</b>. ${a.up}.</p>`,
    it: (a) => `<p>Questa posizione è <b>${a.where}</b>. ${a.up}.</p>`,
  },
  "basin.sel.path": {
    en: (a, f) => `<p>${a.deal ? "This game" : "From here, the game"} reaches the orbit after <b>${f.pl(a.dist, "trick", "tricks")}</b>
      (${f.pl(a.cards, "card", "cards")}), entering it at position ${a.entry} of ${a.P}.</p><p>${a.up}.</p>`,
    it: (a, f) => `<p>${a.deal ? "La partita" : "Da qui la partita"} entra in orbita dopo <b>${f.pl(a.dist, "presa", "prese")}</b>
      (${f.pl(a.cards, "carta", "carte")}), alla posizione ${a.entry} su ${a.P}.</p><p>${a.up}.</p>`,
  },
  "basin.watch": { en: "Watch this game →", it: "Guarda questa partita →" },
  "basin.swap": { en: "Swap two cards →", it: "Scambia due carte →" },
  "basin.sel.deal": { en: "Infinite deal", it: "Mescolata infinita" },
  "basin.sel.pos": { en: "Position", it: "Posizione" },
  "basin.clear": { en: "clear ✕", it: "chiudi ✕" },
  "basin.clear.title": { en: "Clear the selection (Esc)", it: "Togli la selezione (Esc)" },
  "basin.tip": { en: (a) => `${a.deal ? "Deal · " : ""}${a.where}`, it: (a) => `${a.deal ? "Mescolata · " : ""}${a.where}` },
  "basin.tip.f": { en: (a) => `${a.up} · click to select`, it: (a) => `${a.up} · clicca per selezionare` },
  "basin.finite": {
    en: (a, f) => `That deal is finite: ${a.p} wins after ${f.pl(a.steps, "card", "cards")}. <a href="${a.href}">Watch it →</a>`,
    it: (a, f) => `Vince ${a.p} dopo ${f.pl(a.steps, "carta giocata", "carte giocate")}. <a href="${a.href}">Guarda la partita →</a>`,
  },
  "basin.notdata": {
    en: "That deal is infinite, but its orbit is not in the data (rerun <code>./viz.py site</code>).",
    it: "Questa mescolata è infinita, ma la sua orbita non è nei dati (riesegui <code>./viz.py site</code>).",
  },
  "basin.found": {
    en: (a) => `That deal is in the constellation of orbit ${a.n}.`,
    it: (a) => `Questa mescolata è nella costellazione dell'orbita ${a.n}.`,
  },
  // nearmiss.html, nearmiss.js: Card swaps
  "nm.find.ph": { en: "Any deal: A's 20 cards | B's 20 cards", it: "Una mescolata qualsiasi: 20 carte di A | 20 carte di B" },
  "nm.find.aria": { en: "Starting deal for the swap analysis", it: "Mescolata iniziale da analizzare" },
  "nm.find": { en: "Show swaps", it: "Mostra gli scambi" },
  "nm.intro": {
    en: `Can one swap break an infinite game? Each dot is a starting deal that plays forever. A line connects two deals
      if <b>swapping two cards</b> turns one into the other.`,
    it: `Basta uno scambio per interrompere una partita infinita? Ogni punto è una mescolata da cui parte una partita infinita.
      Un segmento collega due mescolate se basta <b>scambiare due carte</b> per passare dall’una all’altra.`,
  },
  "nm.intro.note": {
    en: `Select a dot to see all 384 swaps of cards with different values. Compare winners, game lengths and the first card where play changes.`,
    it: `Seleziona un punto per vedere tutti i 384 scambi tra carte di valore diverso. Confronta chi vince, quanto dura la partita e a quale carta cambia.`,
  },
  "nm.leg.deal": { en: "an infinite deal", it: "una mescolata infinita" },
  "nm.leg.edge": { en: "one swap · values shown on the line", it: "uno scambio · valori indicati sul segmento" },
  "nm.leg.num": { en: "orbit numbers below dots", it: "numero dell’orbita sotto al punto" },
  "nm.matrix.h": { en: "Every swap of two cards", it: "Tutti gli scambi di due carte" },
  "nm.mode.aria": { en: "Swap matrix colours", it: "Colori della matrice degli scambi" },
  "nm.mode.length": { en: "Length", it: "Durata" },
  "nm.mode.length.title": { en: "Cards played after changing the starting deal", it: "Numero di carte giocate nella partita dopo lo scambio" },
  "nm.mode.winner": { en: "Winner", it: "Vincitore" },
  "nm.mode.winner.title": { en: "Who wins the game after the swap", it: "Chi vince la partita dopo lo scambio" },
  "nm.mode.part": { en: "First difference", it: "Prima differenza" },
  "nm.mode.part.title": {
    en: "The first card played whose value differs from the original game",
    it: "La prima carta giocata con un valore diverso rispetto alla partita originale",
  },
  "nm.msvg.aria": {
    en: "Matrix of the swaps: row and column are the two cards swapped",
    it: "Matrice degli scambi: riga e colonna sono le due carte scambiate",
  },
  "nm.table": { en: "All swaps in a table", it: "Tabella di tutti gli scambi" },
  "nm.inf.h": { en: "Swaps that yield infinite games", it: "Scambi che danno partite infinite" },
  "nm.long.h": { en: "Longest finite games after a swap", it: "Le partite finite più lunghe dopo uno scambio" },
  "nm.nodata": {
    en: '<p class="note">No data: run <code>./viz.py site</code> and open the generated <code>site/nearmiss.html</code>.</p>',
    it: '<p class="note">Nessun dato: esegui <code>./viz.py site</code> e apri il file generato <code>site/nearmiss.html</code>.</p>',
  },
  "nm.badaddr": {
    en: "Not a valid deal in the address: showing every infinite deal instead.",
    it: "L'indirizzo non contiene una mescolata valida: ecco invece tutte le mescolate infinite.",
  },
  "nm.title.deal": { en: "Swaps for this deal", it: "Scambi per questa mescolata" },
  "nm.orbits": {
    en: (a) => `${a.k === 1 ? "Orbit" : "Orbits"} ${a.list}`,
    it: (a) => `${a.k === 1 ? "Orbita" : "Orbite"} ${a.list}`,
  },
  "nm.orbit": { en: (a) => `orbit ${a.n}`, it: (a) => `orbita ${a.n}` },
  "nm.group.title": {
    en: (a, f) => `${a.orbits} · ${f.pl(a.deals, "deal", "deals")}`
      + (a.shape === "single" ? "" : ` in ${f.pl(a.comps, ...{ triangle: ["triangle", "triangles"], chain: ["chain", "chains"] }[a.shape] || ["group", "groups"])}`),
    it: (a, f) => `${a.orbits} · ${f.pl(a.deals, "mescolata", "mescolate")}`
      + (a.shape === "single" ? "" : ` in ${f.pl(a.comps, ...{ triangle: ["triangolo", "triangoli"], chain: ["catena", "catene"] }[a.shape] || ["gruppo", "gruppi"])}`),
  },
  "nm.group.single": {
    en: "Every swap of two different values produces a finite game for these deals.",
    it: "In queste partite, qualunque scambio tra carte di valore diverso fa sì che la partita finisca.",
  },
  "nm.group.same": {
    en: (a) => {
      const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
      const name = { triangle: "triangle", chain: "chain" }[a.shape] || "group";
      return `In each ${name}, the ${NUM[a.size] || a.size} deals differ only at ${NUM[a.npos] || a.npos} position${a.npos === 1 ? "" : "s"}, which hold
        ${a.values}: ${a.size === a.ways ? `all ${a.ways} ways to place them are infinite` : `${a.size} of the ${a.ways} ways to place them are infinite`}.`;
    },
    it: (a) => {
      const NUM = ["nessuna", "una", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci"];
      const name = { triangle: "triangolo", chain: "catena" }[a.shape] || "gruppo";
      return `In ogni ${name}, le ${NUM[a.size] || a.size} mescolate differiscono solo in ${NUM[a.npos] || a.npos} posizion${a.npos === 1 ? "e" : "i"}.
        Le carte in gioco sono ${a.values}. ${a.size === a.ways ? `Tutti i ${a.ways} ordini possibili danno una partita infinita` : `${a.size} ordini su ${a.ways} danno una partita infinita`}.`;
    },
  },
  "nm.group.chain": { en: " Each deal is one swap from the next.", it: " Ogni mescolata è a uno scambio dalla successiva." },
  "nm.values": {
    en: (a, f) => f.and([0, 1, 2, 3].filter((v) => a["k" + v]).map((v) => {
      const k = a["k" + v];
      return `${["", "a", "two", "three", "four"][k] || k} ${v}${k > 1 ? "s" : ""}`;
    })),
    it: (a, f) => f.and([0, 1, 2, 3].filter((v) => a["k" + v]).map((v) => {
      const k = a["k" + v];
      return `${k === 1 ? (v === 0 ? "uno" : "un") : ["", "", "due", "tre", "quattro"][k] || k} ${v}`;
    })),
  },
  "nm.where.A": { en: "in A's hand", it: "nella mano di A" },
  "nm.where.B": { en: "in B's hand", it: "nella mano di B" },
  "nm.where.AB": { en: "in both hands", it: "in entrambe le mani" },
  "nm.dot.aria": { en: (a) => `Orbit ${a.n} deal ${a.deal}: its swaps`, it: (a) => `Orbita ${a.n}, mescolata ${a.deal}: i suoi scambi` },
  "nm.stats.h": { en: "Swaps across the catalog", it: "Gli scambi nel catalogo" },
  "nm.stats.deals": {
    en: (a, f) => `infinite deals, ${f.pl(a.k, "orbit", "orbits")}`,
    it: (a, f) => `mescolate infinite, ${f.pl(a.k, "orbita", "orbite")}`,
  },
  "nm.stats.swaps": { en: "swaps between different values", it: "scambi tra valori diversi" },
  "nm.stats.inf": { en: "swaps yielding infinite games", it: "scambi che danno partite infinite" },
  "nm.stats.other": { en: "swaps that change the orbit", it: "scambi che cambiano l’orbita" },
  "nm.stats.note": {
    en: (a, f) => `We count each swap from its starting deal, so a link between two infinite deals counts in both directions.${a.inf ? `
      <b>${f.num(a.inf)} of ${f.num(a.swaps)} swaps (${f.num(a.pct, 2)}%)</b> yield another infinite game.` : ""}`,
    it: (a, f) => `Contiamo gli scambi a partire da ogni mescolata. Un collegamento tra due mescolate infinite conta quindi in entrambe le direzioni.${a.inf ? `
      <b>${f.num(a.inf)} scambi su ${f.num(a.swaps)} (${f.num(a.pct, 2)}%)</b> danno un’altra partita infinita.` : ""}`,
  },
  "nm.tip.map.t": { en: (a) => `Infinite deal · orbit ${a.n}`, it: (a) => `Mescolata infinita · orbita ${a.n}` },
  "nm.tip.map.f": {
    en: (a, f) => (a.k ? `${f.pl(a.k, "swap", "swaps")} of the outlined cards stay${a.k === 1 ? "s" : ""} infinite: ${a.list}` : "no swap stays infinite")
      + " · click for all its swaps",
    it: (a, f) => (a.k ? `${f.pl(a.k, "scambio dà una partita infinita", "scambi danno partite infinite")} (${a.list})`
      : "tutti gli scambi danno partite finite") + " · clicca per vedere tutti gli scambi",
  },
  "nm.axis.top": { en: (a) => `${a.p}'s hand →`, it: (a) => `mano di ${a.p} →` },
  "nm.axis.left": { en: (a) => `← ${a.p}'s hand`, it: (a) => `← mano di ${a.p}` },
  "nm.out.loop": {
    en: (a) => `∞ infinite${a.n ? `: orbit ${a.n}` : ": an orbit not in the data"}${a.own ? " (the same orbit)" : ""}`,
    it: (a) => `∞ infinita${a.n ? `: orbita ${a.n}` : ": un'orbita che non è nei dati"}${a.own ? " (la stessa orbita)" : ""}`,
  },
  "nm.out.fin": {
    en: (a, f) => `${a.p} wins after ${f.pl(a.steps, "card", "cards")}${a.long ? ` (${f.pl(a.tricks, "trick", "tricks")})` : ""}`,
    it: (a, f) => `vince ${a.p} dopo ${f.pl(a.steps, "carta", "carte")}${a.long ? ` (${f.pl(a.tricks, "presa", "prese")})` : ""}`,
  },
  "nm.pos": { en: (a, f) => `${a.p}'s ${f.ord(a.k)}`, it: (a, f) => `${f.ord(a.k)} di ${a.p}` },
  "nm.tip.swap": {
    en: (a, f) => `Swap ${a.p0}'s ${f.ord(a.k0)} card (a ${a.v0}) and ${a.p1}'s ${f.ord(a.k1)} (a ${a.v1})`,
    it: (a, f) => `Scambia ${f.art("la", f.ord(a.k0))} carta di ${a.p0} (${+a.v0 === 0 ? "uno" : "un"} ${a.v0}) con ${f.art("la", f.ord(a.k1))} di ${a.p1}
      (${+a.v1 === 0 ? "uno" : "un"} ${a.v1})`,
  },
  "nm.part.never": { en: "The game ends before either swapped card is played.", it: "La partita finisce prima che esca una delle due carte scambiate." },
  "nm.part": {
    en: (a, f) => `Play diverges at card ${f.num(a.card)}, when the first swapped card is played.`,
    it: (a, f) => `Le partite divergono alla carta ${f.num(a.card)}, quando esce la prima delle due carte scambiate.`,
  },
  "nm.tip.click": { en: "Click to watch both games.", it: "Clicca per guardare le due partite." },
  "nm.foot.inf": { en: (a, f) => `∞ infinite (${f.num(a.n)})`, it: (a, f) => `∞ infinita (${f.num(a.n)})` },
  "nm.foot.blank": { en: "two equal cards: no swap", it: "due carte uguali: nessuno scambio" },
  "nm.foot.wins": { en: (a, f) => `${a.p} wins (${f.num(a.n)})`, it: (a, f) => `vince ${a.p} (${f.num(a.n)})` },
  "nm.foot.part": { en: "first different card", it: "prima carta diversa" },
  "nm.foot.len": { en: "cards played (log)", it: "carte giocate (scala log.)" },
  "nm.foot.median": { en: (a, f) => `▼ random deals: median ${f.num(a.m)}`, it: (a, f) => `▼ mescolate a caso: mediana ${f.num(a.m)}` },
  "nm.side.inf.h": { en: (a) => `Infinite deal${a.n ? ` · orbit ${a.n}` : ""}`, it: (a) => `Mescolata infinita${a.n ? ` · orbita ${a.n}` : ""}` },
  "nm.side.inf": {
    en: (a, f) => `${a.mu ? `After ${f.pl(a.mu, "trick", "tricks")}, play repeats` : "Play repeats from the start"} every ${f.pl(a.period, "card", "cards")}${
      a.n ? ` (orbit ${a.n})` : " (uncataloged orbit)"}.`,
    it: (a, f) => `${a.mu ? `Dopo ${f.pl(a.mu, "presa", "prese")}, la partita si ripete` : "La partita si ripete fin dall’inizio"} ogni ${f.pl(a.period, "carta", "carte")}${
      a.n ? ` (orbita ${a.n})` : " (orbita fuori catalogo)"}.`,
  },
  "nm.side.fin.h": { en: "Finite deal", it: "Mescolata finita" },
  "nm.side.fin": {
    en: (a, f) => `${a.p} wins after ${f.pl(a.steps, "card", "cards")} (${f.pl(a.tricks, "trick", "tricks")}).`,
    it: (a, f) => `Vince ${a.p} dopo ${f.pl(a.steps, "carta", "carte")} (${f.pl(a.tricks, "presa", "prese")}).`,
  },
  "nm.side.basin": { en: "Its constellation", it: "La sua costellazione" },
  "nm.sum.h": { en: (a, f) => `Results of ${f.pl(a.n, "swap", "swaps")}`, it: (a, f) => `Risultati di ${f.pl(a.n, "scambio", "scambi")}` },
  "nm.sum.inf": {
    en: (a, f) => `infinite games${a.show ? ` (${f.num(a.same)} in the same orbit)` : ""}`,
    it: (a, f) => `partite infinite${a.show ? ` (${f.num(a.same)} nella stessa orbita)` : ""}`,
  },
  "nm.sum.end": { en: (a, f) => `finite games · A wins ${f.num(a.a)}, B wins ${f.num(a.b)}`, it: (a, f) => `partite finite · A ne vince ${f.num(a.a)}, B ${f.num(a.b)}` },
  "nm.sum.median": { en: "cards · median after a swap (finite games)", it: "carte · mediana dopo lo scambio (partite finite)" },
  "nm.sum.random": { en: "cards · median in the random sample", it: "carte · mediana nel campione casuale" },
  "nm.sum.longer": {
    en: (a, f) => `<b>${f.num(a.pct)}%</b> of the finite games after a swap exceed the random-sample median.
      The longest lasts <b>${f.pl(a.longest, "card", "cards")}</b>.`,
    it: (a, f) => `${f.art("Il", `<b>${f.num(a.pct)}`)}%</b> delle partite finite dopo uno scambio supera la mediana del campione casuale.
      La più lunga dura <b>${f.pl(a.longest, "carta", "carte")}</b>.`,
  },
  "nm.sum.parts": {
    en: (a, f) => `Among swaps that change play, the latest first difference is at <b>card ${f.num(a.max)}</b>.`,
    it: (a, f) => `Tra gli scambi che cambiano la partita, la prima differenza arriva al più tardi alla <b>carta ${f.num(a.max)}</b>.`,
  },
  "nm.item.title": { en: "Watch both games", it: "Guarda le due partite" },
  "nm.inf.item": {
    en: (a) => (a.n ? `orbit ${a.n} · <a href="${a.href}">its swaps</a>` : "new orbit"),
    it: (a) => (a.n ? `orbita ${a.n} · <a href="${a.href}">i suoi scambi</a>` : "orbita nuova"),
  },
  "nm.inf.none": { en: "None: every swap gives a finite game.", it: "Nessuno: ogni scambio dà una partita finita." },
  "nm.long.item": {
    en: (a, f) => `${a.p} wins · ${f.pl(a.steps, "card", "cards")}`,
    it: (a, f) => `vince ${a.p} · ${f.pl(a.steps, "carta", "carte")}`,
  },
  "nm.long.none": { en: "None.", it: "Nessuna." },
  "nm.th.swapped": { en: "Cards swapped", it: "Carte scambiate" },
  "nm.th.game": { en: "Game after the swap", it: "Partita dopo lo scambio" },
  "nm.th.cards": { en: "Cards", it: "Carte" },
  "nm.th.part": { en: "First differing card", it: "Prima carta diversa" },
  "nm.never": { en: "never", it: "mai" },
  "nm.compare": { en: "compare →", it: "confronta →" },
  // stats.html, stats.js: Statistics (a.unit is "cards" or "tricks")
  "st.h": { en: "Cavacamisa in numbers", it: "Cavacamisa in numeri" },
  "st.heat.h": { en: "Who wins with each starting hand?", it: "Chi vince con quale mano?" },
  "st.by": { en: "Group hands by", it: "Raggruppa le mani per" },
  "st.by.aria": { en: "Card value used to group A’s hands", it: "Valore della carta usato per raggruppare le mani di A" },
  "st.by1": { en: "1s", it: "1" },
  "st.by2": { en: "2s", it: "2" },
  "st.by3": { en: "3s", it: "3" },
  "st.metric.aria": { en: "Colour by", it: "Colora per" },
  "st.metric.p": { en: "Who wins", it: "Chi vince" },
  "st.metric.len": { en: "Mean length", it: "Durata media" },
  "st.worth.h": { en: "How much is an ace worth?", it: "Quanto vale un asso?" },
  "st.measure": { en: "Measure A’s hand by", it: "Misura della mano di A" },
  "st.measure.value": { en: "Inferred value", it: "Il valore stimato" },
  "st.measure.count": { en: "Count of 1s, 2s and 3s", it: "Numero di 1, 2 e 3" },
  "st.worth.aria": {
    en: "A’s win rate for each of 125 starting hand types, plotted against the estimated value or count of its aces, twos and threes",
    it: "Frequenza di vittoria di A per 125 tipi di mano iniziale, in funzione del valore stimato o del numero di assi, due e tre",
  },
  "st.len.h": { en: "How long a game lasts", it: "Quanto dura una partita" },
  "st.count": { en: "Measure in", it: "Misura in" },
  "st.unit.aria": { en: "Length in", it: "Durata in" },
  "st.unit.cards": { en: "Cards played", it: "Carte giocate" },
  "st.unit.tricks": { en: "Tricks", it: "Prese" },
  "st.dist.h": { en: "Distribution", it: "Distribuzione" },
  "st.dist.sub": { en: "How common is each length? Linear scale.", it: "Quanto è frequente ogni durata? Scala lineare." },
  "st.dist.aria": { en: "Distribution of game lengths", it: "Distribuzione della durata delle partite" },
  "st.tail.h": { en: "How rare are long games?", it: "Quanto sono rare le partite lunghe?" },
  "st.tail.sub": {
    en: "Share of finite games that last at least this long. On a log scale, exponential decay looks like a straight line.",
    it: "Quota di partite finite che durano almeno tanto quanto indica l’asse orizzontale. In scala logaritmica, un calo esponenziale appare come una retta.",
  },
  "st.tail.aria": {
    en: "Share of games lasting at least n, log scale, with the exponential fit",
    it: "Quota di partite che durano almeno n, in scala logaritmica, con il modello esponenziale",
  },
  "st.nod3": {
    en: "D3 is missing: run <code>make vendor</code>, then <code>./viz.py site</code>.",
    it: "Manca D3: esegui <code>make vendor</code> e poi <code>./viz.py site</code>.",
  },
  "st.nodata": {
    en: "No data: this page needs the random-deal sample (<code>./cvc_sample … --out=runs/random</code>), then "
      + "<code>./viz.py site</code> (not with <code>--known-only</code>).",
    it: "Nessun dato: questa pagina ha bisogno del campione di mescolate a caso (<code>./cvc_sample … --out=runs/random</code>), poi "
      + "<code>./viz.py site</code> (non con <code>--known-only</code>).",
  },
  "st.hand": {
    en: (a) => {
      const one = (k, v) => `${["no", "one", "two", "three", "all four"][k]} ${v}${k === 1 ? "" : "s"}`;
      return `A: ${one(a.a1, 1)}, ${one(a.a2, 2)}, ${one(a.a3, 3)} · B: ${one(4 - a.a1, 1)}, ${one(4 - a.a2, 2)}, ${one(4 - a.a3, 3)}`;
    },
    it: (a) => {
      const one = (k, v) => `${k} × ${v}`;
      return `A: ${one(a.a1, 1)}, ${one(a.a2, 2)}, ${one(a.a3, 3)} · B: ${one(4 - a.a1, 1)}, ${one(4 - a.a2, 2)}, ${one(4 - a.a3, 3)}`;
    },
  },
  "st.tip.wins": {
    en: (a) => `A wins <b>${a.p}%</b> (95% CI ${a.lo}–${a.hi}%) · model ${a.m}%`,
    it: (a) => `Vittorie di A <b>${a.p}%</b> (IC al 95% ${a.lo}–${a.hi}%) · modello ${a.m}%`,
  },
  "st.tip.len": {
    en: (a, f) => `Mean length ${f.num(a.cards)} cards, ${f.num(a.tricks, 1)} tricks`,
    it: (a, f) => `Durata media ${f.num(a.cards)} carte, ${f.num(a.tricks, 1)} prese`,
  },
  "st.tip.games": {
    en: (a, f) => `${f.num(a.games)} games · ${f.sig(a.share, 2)}% of all deals`,
    it: (a, f) => `${f.num(a.games)} partite · ${f.sig(a.share, 2)}% di tutte le mescolate`,
  },
  "st.intro.sample": {
    en: (a, f) => `<b>${f.num(a.games)} deals</b> sampled uniformly from all ${f.num(a.all)} possible deals.
      In these games, an empty hand loses. The 95% confidence interval for A’s overall win rate spans about ±${f.num(a.pm, 3)} percentage points.`,
    it: (a, f) => `<b>${f.num(a.games)} mescolate</b> estratte uniformemente dalle ${f.num(a.all)} possibili.
      Perde chi resta senza carte. L’intervallo di confidenza al 95% per la frequenza complessiva di vittoria di A è di circa ±${f.num(a.pm, 3)} punti percentuali.`,
  },
  "st.intro.run": {
    en: (a, f) => `Win rates and card values come from ${a.sample} The length charts use the <b>exhaustive search</b>${a.partial
      ? `, which has examined ${f.num(a.games)} deals so far (${f.dec(a.pct, 2)}% of the total)` : ` across all ${f.num(a.games)} deals`}.`,
    it: (a, f) => `Per stimare vittorie e valori delle carte usiamo ${a.sample} I grafici delle durate usano i dati della <b>ricerca esaustiva</b>${a.partial
      ? `, che finora ha esaminato ${f.num(a.games)} mescolate (${f.dec(a.pct, 2)}% del totale)` : ` su tutte le ${f.num(a.games)} mescolate`}.`,
  },
  "st.intro.all": { en: (a) => `The estimates on this page use ${a.sample}`, it: (a) => `Le stime in questa pagina si basano su ${a.sample}` },
  "st.t.won.k": { en: "of games won by A, who plays first", it: "di partite vinte da A, che gioca per primo" },
  "st.t.won.s": {
    en: (a, f) => `95% confidence interval ${f.num(a.lo, 3)}–${f.num(a.hi, 3)}%. At a fixed count of 1s, 2s and 3s, half the win-rate gap
      between going first and second is at most ${f.num(a.lead, 2)} percentage points (with ${a.at} cards against ${12 - a.at}).`,
    it: (a, f) => `Intervallo di confidenza al 95% ${f.num(a.lo, 3)}–${f.num(a.hi, 3)}%. A parità di numero totale di 1, 2 e 3,
      la metà dello scarto tra la frequenza di vittoria di chi inizia e di chi gioca per secondo arriva a ${f.num(a.lead, 2)} punti percentuali (${a.at} carte contro ${12 - a.at}).`,
  },
  "st.cards": { en: (a, f) => `${f.num(a.n)} cards`, it: (a, f) => `${f.num(a.n)} carte` },
  "st.t.median.k": {
    en: (a) => (a.partial ? "median length in the search so far" : "median length of a finite game"),
    it: (a) => (a.partial ? "durata mediana nella ricerca finora" : "durata mediana di una partita finita"),
  },
  "st.t.median.s": {
    en: (a, f) => `Median in tricks ${f.num(a.tricks)}. Mean ${f.num(a.meanC)} cards or ${f.num(a.meanT, 1)} tricks.`
      + (a.partial ? ` The random sample’s median is ${f.num(a.sample)} cards.` : ""),
    it: (a, f) => `Mediana in prese ${f.num(a.tricks)}. Media ${f.num(a.meanC)} carte oppure ${f.num(a.meanT, 1)} prese.`
      + (a.partial ? ` Nel campione casuale, la mediana è di ${f.num(a.sample)} carte.` : ""),
  },
  "st.t.longest.k": {
    en: (a) => (a.partial ? "longest finite game found so far" : "longest finite game"),
    it: (a) => (a.partial ? "partita finita più lunga trovata finora" : "partita finita più lunga"),
  },
  "st.watch": { en: "watch it", it: "guardala" },
  "st.t.longest.s": {
    en: (a) => `${a.p} wins (${a.watch}).`,
    it: (a) => `Vince ${a.p} (${a.watch}).`,
  },
  "st.t.sample.k": { en: (a) => `longest finite game in the ${a.pow}-deal sample`, it: (a) => `partita finita più lunga nel campione di ${a.pow} mescolate` },
  "st.t.sample.s": {
    en: (a) => `At about ${a.far} cards, the exponential fit projects one game this long or longer across all deals.`,
    it: (a) => `Attorno a ${a.far} carte, il modello esponenziale prevede in media una partita di almeno questa durata tra tutte le mescolate.`,
  },
  "st.t.worth.k": { en: "what a 1, a 2 and a 3 are worth", it: "quanto valgono un 1, un 2 e un 3" },
  "st.t.worth.s": { en: "From a logistic fit to the 125 starting hands: see below.", it: "Da una regressione logistica sulle 125 mani iniziali: vedi sotto." },
  "st.t.inf.k": { en: "infinite games in the random sample", it: "partite infinite nel campione casuale" },
  "st.t.inf.s": {
    en: (a, f) => `The catalog contains ${f.pl(a.inf, "infinite deal", "infinite deals")} across ${f.pl(a.k, "orbit", "orbits")}.`,
    it: (a, f) => `Il catalogo raccoglie ${f.pl(a.inf, "mescolata infinita", "mescolate infinite")} in ${f.pl(a.k, "orbita", "orbite")}.`,
  },
  "st.footer": {
    en: (a, f) => `Sample generated with cvc_sample (${f.num(a.games)} deals, seed ${a.seed}, rule ${a.rule}).`,
    it: (a, f) => `Campione generato con cvc_sample (${f.num(a.games)} mescolate, seme ${a.seed}, regola ${a.rule}).`,
  },
  "st.footer.run": {
    en: (a, f) => ` Full search: ${a.shards} of ${a.of} shards, ${f.num(a.pct, 2)}% of all deals.`,
    it: (a, f) => ` Ricerca completa: ${a.shards} blocchi su ${a.of}, ${f.art("il", f.num(a.pct, 2))}% di tutte le mescolate.`,
  },
  "st.panel": {
    en: (a) => `A holds ${["no", "one", "two", "three", "all four"][a.v]} ${a.by}${a.v === 1 ? "" : "s"}`,
    it: (a) => `A ha ${a.v} × ${a.by}`,
  },
  "st.panel.axis": { en: (a) => `${a.c}s in A's hand →`, it: (a) => `${a.c} nella mano di A →` },
  "st.heat.p": {
    en: (a, f) => `Each cell shows <b>A’s win rate</b> for a starting hand with a given number of ${a.by}s (panel), ${a.r}s (row) and ${a.c}s (column).
      A plays first and B gets the remaining cards. The 95% confidence intervals extend at most about ±${f.num(a.pm, 2)} percentage points.`,
    it: (a, f) => `Ogni casella mostra <b>quanto spesso vince A</b> quando parte con un dato numero di ${a.by} (riquadro), ${a.r} (riga) e ${a.c} (colonna).
      A gioca per primo, B ha le carte rimanenti. Gli intervalli di confidenza al 95% si estendono al massimo di circa ±${f.num(a.pm, 2)} punti percentuali.`,
  },
  "st.heat.len": {
    en: `Each cell shows the mean number of cards played in <b>finite games</b> for that starting hand. Games tend to last longer when the hands are evenly matched.`,
    it: `Ogni casella mostra quante carte si giocano in media nelle <b>partite finite</b> con quella mano iniziale. Le partite tendono a durare di più quando le due mani si equivalgono.`,
  },
  "st.heat.leg.p": { en: "← B wins more · A wins more →", it: "← vince più spesso B · vince più spesso A →" },
  "st.heat.leg.len": {
    en: (a, f) => `mean cards per game (${f.num(a.lo)} to ${f.num(a.hi)})`,
    it: (a, f) => `carte in media per partita (da ${f.num(a.lo)} a ${f.num(a.hi)})`,
  },
  "st.worth.x.value": {
    en: (a, f) => `Estimated value in aces · n₁ + ${f.num(a.r2, 2)} n₂ + ${f.num(a.r3, 2)} n₃`,
    it: (a, f) => `Valore stimato in assi · n₁ + ${f.num(a.r2, 2)} n₂ + ${f.num(a.r3, 2)} n₃`,
  },
  "st.worth.x.count": { en: "1s, 2s and 3s in A’s hand · n₁ + n₂ + n₃ (out of 12)", it: "1, 2 e 3 nella mano di A · n₁ + n₂ + n₃ (su 12)" },
  "st.pA": { en: "P(A wins)", it: "P(vince A)" },
  "st.equal": { en: "equal hands", it: "mani pari" },
  "st.four1": { en: "four aces + zeros", it: "quattro assi + zeri" },
  "st.four3": { en: "four threes + zeros", it: "quattro 3 + zeri" },
  "st.worth.note": {
    en: (a, f) => `The <b>125 dots</b> cover every combination of 0–4 aces, twos and threes in A’s hand. Colour shows the number of aces.
      The dashed curve is a logistic fit to A’s observed win rates. ${a.value
        ? `The weighted model differs from those rates by up to <b>${f.num(a.mx, 1)} percentage points</b> (${f.num(a.ma, 2)} on average, weighted by games). A model based on the total count differs by up to ${f.num(a.cx, 1)} points.`
        : `At a given count, hands with more aces tend to win more. The count model differs by up to <b>${f.num(a.mx, 1)} percentage points</b> (${f.num(a.ma, 2)} on average, weighted by games). The weighted card model differs by up to ${f.num(a.vx, 1)} points (${f.num(a.va, 2)} on average).`}`,
    it: (a, f) => `I <b>125 punti</b> rappresentano tutte le combinazioni da 0 a 4 assi, due e tre nella mano di A. Il colore indica il numero di assi.
      La curva tratteggiata è una regressione logistica sulle frequenze di vittoria osservate. ${a.value
        ? `Il modello con i pesi si discosta dai dati fino a <b>${f.num(a.mx, 1)} punti percentuali</b> (${f.num(a.ma, 2)} in media, ponderando per il numero di partite). Il modello basato sul conteggio arriva a ${f.num(a.cx, 1)} punti.`
        : `A parità di numero di carte, le mani con più assi tendono a vincere più spesso. Il modello basato sul conteggio si discosta dai dati fino a <b>${f.num(a.mx, 1)} punti percentuali</b> (${f.num(a.ma, 2)} in media, ponderando per il numero di partite). Con i pesi, lo scarto massimo è di ${f.num(a.vx, 1)} punti (${f.num(a.va, 2)} in media).`}`,
  },
  "st.worth.ones": { en: "A's 1s:", it: "1 di A:" },
  "st.model": { en: "model", it: "modello" },
  "st.values": {
    en: (a, f) => `<p>The ace demands the fewest cards and gets the highest weight. In the model, it’s worth about
      <b>${f.num(a.v2, 1)} twos</b> or <b>${f.num(a.v3, 1)} threes</b>.</p>
      <p>We fit logit P(A wins) = c + w₁(n₁−2) + w₂(n₂−2) + w₃(n₃−2), where nₖ counts value k in A’s hand. The chart shows each weight divided by w₁.</p>`,
    it: (a, f) => `<p>L’asso fa pagare meno carte di tutti, eppure è quello a cui il modello dà più peso. Vale circa
      <b>${f.num(a.v2, 1)} volte un due</b> o <b>${f.num(a.v3, 1)} volte un tre</b>.</p>
      <p>Stimiamo logit P(vince A) = c + w₁(n₁−2) + w₂(n₂−2) + w₃(n₃−2), dove nₖ è il numero di carte di valore k nella mano di A. Nel grafico ogni peso è diviso per w₁.</p>`,
  },
  "st.tip.value": { en: (a, f) => `inferred value ${f.num(a.v, 2)}`, it: (a, f) => `valore stimato ${f.num(a.v, 2)}` },
  "st.tip.count": { en: (a) => `${a.n} cards of value 1–3`, it: (a) => `${a.n} carte di valore da 1 a 3` },
  "st.dist.x": {
    en: (a, f) => `${a.unit === "cards" ? "cards played" : "completed tricks"} (up to the 99.9th percentile, ${f.num(a.to)})`,
    it: (a, f) => `${a.unit === "cards" ? "carte giocate" : "prese concluse"} (fino al 99,9° percentile, ${f.num(a.to)})`,
  },
  "st.dist.run": { en: (a, f) => `full search so far (${f.num(a.pct, 1)}% of deals)`, it: (a, f) => `ricerca completa finora (${f.num(a.pct, 1)}% delle mescolate)` },
  "st.dist.sample": { en: (a) => `random sample (${a.pow} deals)`, it: (a) => `campione casuale (${a.pow} mescolate)` },
  "st.median": { en: (a, f) => `median ${f.num(a.n)}`, it: (a, f) => `mediana ${f.num(a.n)}` },
  "st.mean": { en: (a, f) => `mean ${f.num(a.n, a.d)}`, it: (a, f) => `media ${f.num(a.n, a.d)}` },
  "st.peak": {
    en: (a, f) => `peak: ${f.num(a.n)} ${a.unit} (${f.num(a.pct, 2)}% of games)`,
    it: (a, f) => `picco: ${f.num(a.n)} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit} (${f.num(a.pct, 2)}% delle partite)`,
  },
  "st.dist.tip": {
    en: (a, f) => `<div class="t">${f.num(a.n)} ${a.unit}</div>
      <div>exactly ${f.num(a.n)}: ${f.num(a.exact, 3)}% of games</div><div>${f.num(a.n)} or more: ${f.num(a.more, 2)}%</div>`
      + (a.cmp ? `<div class="f">random sample: ${f.num(a.c, 3)}% exactly ${f.num(a.n)}</div>` : ""),
    it: (a, f) => `<div class="t">${f.num(a.n)} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit}</div>
      <div>esattamente ${f.num(a.n)}: ${f.num(a.exact, 3)}% delle partite</div><div>${f.num(a.n)} o più: ${f.num(a.more, 2)}%</div>`
      + (a.cmp ? `<div class="f">campione casuale: ${f.num(a.c, 3)}% esattamente ${f.num(a.n)}</div>` : ""),
  },
  "st.tail.x": {
    en: (a) => a.unit === "cards" ? "cards played" : "completed tricks",
    it: (a) => a.unit === "cards" ? "carte giocate" : "prese concluse",
  },
  "st.ref.all": {
    en: (a, f) => `one deal in ${f.num(a.tr, 1)} trillion (all deals)`,
    it: (a, f) => `una mescolata su ${f.num(a.tr, 1)} mila miliardi (tutte le mescolate)`,
  },
  "st.ref.sample": { en: (a) => `one game in ${a.pow} (the sample)`, it: (a) => `una partita su ${a.pow} (il campione)` },
  "st.fit": {
    en: (a, f) => `exponential fit · halves every ${f.num(a.h, 1)} ${a.unit}`,
    it: (a, f) => `modello esponenziale · dimezzamento ogni ${f.num(a.h, 1)} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit}`,
  },
  "st.pt.longest": {
    en: (a, f) => `longest ${a.partial ? "so far" : "of all deals"}: ${f.num(a.n)}`,
    it: (a, f) => `la più lunga ${a.partial ? "finora" : "di tutte"}: ${f.num(a.n)}`,
  },
  "st.pt.sample": { en: (a, f) => `longest of the sample: ${f.num(a.n)}`, it: (a, f) => `la più lunga del campione: ${f.num(a.n)}` },
  "st.pt.expected": { en: (a) => `one expected at ≈ ${a.far} or more`, it: (a) => `una partita attesa da ≈ ${a.far} in su` },
  "st.share": { en: (a) => `${a.x} of games`, it: (a) => `${a.x} delle partite` },
  "st.onein": { en: (a) => `one in ${a.x}`, it: (a) => `una su ${a.x}` },
  "st.tail.tip": {
    en: (a, f) => `<div class="t">${f.num(a.n)} ${a.unit} or more</div>
      <div>${a.seen ? `${a.share} (${f.num(a.games)} games)` : `fit: ${a.share}`}</div>
      <div class="f">${a.onein}${a.seen ? (a.fit ? `; the fit says ${a.fit}` : "") : " (extrapolated)"}</div>`,
    it: (a, f) => `<div class="t">${f.num(a.n)} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit} o più</div>
      <div>${a.seen ? `${a.share} (${f.num(a.games)} partite)` : `stima dal modello · ${a.share}`}</div>
      <div class="f">${a.onein}${a.seen ? (a.fit ? ` · il modello stima ${a.fit}` : "") : " (estrapolazione)"}</div>`,
  },
  "st.len.note": {
    en: (a, f) => `Half of the finite games end within <b>${f.num(a.median)} ${a.unit}</b> and 99% within ${f.num(a.p99)}.
      Over the range ${f.num(a.lo)}–${f.num(a.hi)}, the exponential fit puts the halving time at <b>${f.num(a.h, 1)} ${a.unit}</b>.
      With each such increase in length, roughly half as many games make it that far. `,
    it: (a, f) => {
      const u = ({ cards: "carte", tricks: "prese" })[a.unit] || a.unit;
      return `Metà delle partite finite termina entro <b>${f.num(a.median)} ${u}</b> e il 99% entro ${f.num(a.p99)}.
        Tra ${f.num(a.lo)} e ${f.num(a.hi)} ${u}, il modello esponenziale stima che la quota di partite ancora in corso
        <b>si dimezzi ogni ${f.num(a.h, 1)} ${u}</b>. `;
    },
  },
  "st.len.done": {
    en: (a, f) => `The longest finite game lasts ${f.num(a.max)} ${a.unit}.`,
    it: (a, f) => `La partita finita più lunga dura ${f.num(a.max)} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit}.`,
  },
  "st.len.far": {
    en: (a, f) => `If that decay holds, the model expects one finite game of about ${a.far} ${a.unit} or more across all deals.${a.run
      ? ` The longest observed so far is ${f.num(a.max)}.` : ""}`,
    it: (a, f) => `Se il calo prosegue allo stesso ritmo, il modello prevede in media una partita finita di circa ${a.far} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit} o più tra tutte le mescolate.${
      a.run ? ` Il record osservato finora è ${f.num(a.max)}.` : ""}`,
  },
  "st.len.below": {
    en: (a, f) => ` The longest observed games already fall below the fitted line. Among ${f.num(a.N)} finite games, the model predicts about
      ${f.num(a.exp)} lasting ${f.num(a.max)} ${a.unit} or more. We observe ${f.num(a.obs)}. The extrapolation may overstate how long the longest game lasts.`,
    it: (a, f) => ` Le partite più lunghe osservate sono già sotto la retta del modello. Su ${f.num(a.N)} partite finite, il modello ne prevede circa
      ${f.num(a.exp)} da ${f.num(a.max)} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit} in su. Ne osserviamo ${f.num(a.obs)}. L’estrapolazione potrebbe sovrastimare la durata massima.`,
  },
  "st.len.partial": {
    en: (a, f) => `<br>Because of the search order, the deals examined so far tend to put more 1s, 2s and 3s in A’s hand.
      A has won ${f.num(a.winR, 1)}% of the deals tested so far. In the random sample, A wins ${f.num(a.winS, 1)}%.
      The median so far is ${f.num(a.median)} ${a.unit}, compared with ${f.num(a.smedian)} in the random sample (dashed in the distribution chart).
      The random sample’s fitted tail halves every ${f.num(a.h, 1)} ${a.unit}.`,
    it: (a, f) => {
      const u = ({ cards: "carte", tricks: "prese" })[a.unit] || a.unit;
      return `<br>Per via dell’ordine della ricerca, nelle mescolate esaminate finora i valori 1, 2 e 3 tendono a concentrarsi nella mano di A.
        Finora A ha vinto ${f.art("il", f.num(a.winR, 1))}% delle partite esaminate. Nel campione casuale vince ${f.art("il", f.num(a.winS, 1))}%.
        La mediana finora è di ${f.num(a.median)} ${u}, contro ${f.num(a.smedian)} nel campione casuale (linea tratteggiata nel grafico della distribuzione).
        Nel campione, la coda stimata si dimezza ogni ${f.num(a.h, 1)} ${u}.`;
    },
  },
};

if (typeof module !== "undefined" && module.exports) module.exports = CVC_STRINGS;
