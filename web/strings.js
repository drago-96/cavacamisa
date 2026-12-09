// strings.js - every text of the site, in English and Italian (used through i18n.js).
//
// key: { en, it }. A value is a string, which may hold HTML, or a function (a, f) of the
// arguments a and the formatters f of the language (f.num(x, decimals), f.dec(x, max decimals),
// f.sig(x, digits), f.pl(n, one, many), f.ord(k), f.and(list), f.date(iso)). Both languages must have the same keys (make test-web checks it).
//
// Words (decided 2026-12-09). The site says orbit, not cycle, and constellation, not basin, in both
// languages (the code and the research notes keep cycle and basin). Italian: court cards = carte che
// contano (asso, due, tre); hand = mano; trick = presa; pile = carte in tavola; deal = mescolata;
// orbit = orbita, lap = giro; constellation = costellazione; near-misses = quasi infinite;
// swap = scambio; to pay = pagare; the watcher = Gioca (Play).
const CVC_STRINGS = {
  // the top bar, on every page (also the page titles: "<name> · cavacamisa")
  "lang.switch": { en: "Language", it: "Lingua" },
  "nav.home": { en: "Home", it: "Inizio" },
  "nav.game": { en: "Play", it: "Gioca" },
  "nav.basin": { en: "Constellations", it: "Costellazioni" },
  "nav.nearmiss": { en: "Near-misses", it: "Quasi infinite" },
  "nav.stats": { en: "Statistics", it: "Statistiche" },

  // index.html
  "home.lead": {
    en: "The Italian beggar-my-neighbour. Can a game go on forever?",
    it: "Il gioco di carte senza scelte. Una partita può andare avanti per sempre?",
  },
  "home.rules": {
    en: `A 40-card Italian deck is split between two players, A and B, who take turns playing the top card
      of their hand onto a pile. Only aces, twos and threes matter (<b>1</b>, <b>2</b>, <b>3</b>): after one,
      the opponent must pay that many cards. If they turn up one of those cards themselves, the roles swap;
      otherwise whoever played the last 1, 2 or 3 takes the pile and puts it under their hand. You lose when you run out of cards.`,
    it: `Le 40 carte di un mazzo italiano vengono divise tra due giocatori, A e B, che a turno girano sul tavolo
      la prima carta della propria mano. Contano solo assi, due e tre (<b>1</b>, <b>2</b>, <b>3</b>): dopo una di
      queste carte l'avversario deve pagarne altrettante. Se mentre paga gira anche lui una carta che conta, i ruoli
      si invertono; altrimenti chi ha giocato l'ultimo 1, 2 o 3 prende le carte in tavola e le mette sotto la propria
      mano. Perde chi resta senza carte.`,
  },
  "home.nochoice": {
    en: `There is no choice anywhere: the deal decides everything. Most games last about 190 cards, but a
      few deals never end. This site lets you watch any game and explore those that loop.`,
    it: `Non c'è nessuna scelta: la mescolata decide tutto. Di solito una partita dura circa 190 carte, ma alcune
      mescolate non finiscono mai. Qui puoi guardare qualsiasi partita ed esplorare quelle che si ripetono all'infinito.`,
  },
  "home.other": { en: "0 (other cards)", it: "0 (le altre carte)" },
  "home.game": {
    en: "Any deal, card by card and trick by trick, with the orbit marked for infinite games.",
    it: "Qualsiasi mescolata, carta per carta e presa per presa, con l'orbita segnata nelle partite infinite.",
  },
  "home.first": { en: "The first infinite game found (2017) →", it: "La prima partita infinita trovata (2017) →" },
  "home.longest": {
    en: (a, f) => `${a.run ? "The longest finite game found so far" : "A very long finite game"} (${f.pl(a.steps, "card", "cards")}, ${a.outcome} wins) →`,
    it: (a, f) => `${a.run ? "La partita finita più lunga trovata finora" : "Una partita finita molto lunga"} (${f.pl(a.steps, "carta", "carte")}, vince ${a.outcome}) →`,
  },
  "home.random": { en: "A random deal →", it: "Una mescolata a caso →" },
  "home.basin": {
    en: "The constellation of an orbit is every position whose game falls into it: drawn as trees around the ring, with all its infinite deals.",
    it: "La costellazione di un'orbita è l'insieme delle posizioni da cui la partita ci finisce dentro: disegnate come alberi attorno all'anello, con tutte le sue mescolate infinite.",
  },
  "home.basin2017": { en: "The constellation of the 2017 orbit →", it: "La costellazione dell'orbita del 2017 →" },
  "home.table": { en: "Every orbit: see the table below", it: "Tutte le orbite: vedi la tabella qui sotto" },
  "home.nearmiss": {
    en: "What happens to an infinite deal when you swap two of its cards: which swaps stay infinite, and how long the others last.",
    it: "Cosa succede a una mescolata infinita se scambi due delle sue carte: quali scambi restano infiniti e quanto durano gli altri.",
  },
  "home.nmall": { en: "Every infinite deal, linked by swaps →", it: "Tutte le mescolate infinite, collegate dagli scambi →" },
  "home.nm2017": { en: "The swaps of the 2017 deal →", it: "Gli scambi della mescolata del 2017 →" },
  "home.stats": {
    en: "From a billion random deals: who wins with which court cards, what each card is worth, and how long games last.",
    it: "Da un miliardo di mescolate a caso: chi vince con quali carte che contano, quanto vale ciascuna e quanto durano le partite.",
  },
  "home.statslink": { en: "Who wins, and how long games last →", it: "Chi vince, e quanto durano le partite →" },
  "home.cycles": { en: "Infinite games found so far", it: "Le partite infinite trovate finora" },
  "home.th.cycle": { en: "Orbit", it: "Orbita" },
  "home.th.pcards": { en: "Period (cards)", it: "Periodo (carte)" },
  "home.th.ptricks": { en: "Period (tricks)", it: "Periodo (prese)" },
  "home.th.swap": { en: "A and B swap each lap", it: "A e B si scambiano a ogni giro" },
  "home.th.deals": { en: "Infinite deals", it: "Mescolate infinite" },
  "home.th.states": { en: "Positions in the constellation", it: "Posizioni nella costellazione" },
  "home.th.far": { en: "Farthest (tricks)", it: "Più lontana (prese)" },
  "home.cycle": { en: (a) => `Orbit ${a.n}`, it: (a) => `Orbita ${a.n}` },
  "home.new": { en: "new", it: "nuova" },
  "home.yes": { en: "yes", it: "sì" },
  "home.no": { en: "no", it: "no" },
  "home.tobasin": { en: "constellation →", it: "costellazione →" },
  "home.watch": { en: "watch one →", it: "guardane una →" },
  "home.note": {
    en: (a, f) => `${f.pl(a.deals, "infinite deal", "infinite deals")} in ${f.pl(a.cycles, "orbit", "orbits")}. Each count is exact: once one deal of an
      orbit is known, running the game backwards lists every deal that falls into it.`,
    it: (a, f) => `${f.pl(a.deals, "mescolata infinita", "mescolate infinite")} in ${f.pl(a.cycles, "orbita", "orbite")}. Ogni conteggio è esatto:
      trovata una mescolata di un'orbita, giocando la partita all'indietro si elencano tutte quelle che ci finiscono dentro.`,
  },
  "home.noterun": {
    en: (a, f) => ` The search over all ${f.num(a.space)} deals is ${f.num(a.pct, 1)}% done, so more orbits may appear.`,
    it: (a, f) => ` La ricerca su tutte le ${f.num(a.space)} mescolate è arrivata ${f.art("al", f.num(a.pct, 1))}%: potrebbero comparire altre orbite.`,
  },
  "home.nodata": {
    en: "No data: run <code>./viz.py site</code> and open the generated <code>site/index.html</code>.",
    it: "Nessun dato: esegui <code>./viz.py site</code> e apri il file generato <code>site/index.html</code>.",
  },
  "home.footer": { en: (a, f) => `Data generated ${f.date(a.date)}.`, it: (a, f) => `Dati generati ${f.art("il", f.date(a.date))}.` },
  // game.html, game.js: Play
  "game.deal.aria": { en: "Deal: A's 20 cards | B's 20 cards, top card first", it: "Mescolata: le 20 carte di A | le 20 carte di B, dalla prima in cima" },
  "game.deal.ph": { en: "A's 20 cards | B's 20 cards, top first (0-3)", it: "20 carte di A | 20 carte di B, prima quella in cima (0-3)" },
  "game.watch": { en: "Watch", it: "Guarda" },
  "game.random": { en: "Random deal", it: "Mescolata a caso" },
  "game.presets.aria": { en: "Interesting deals", it: "Mescolate interessanti" },
  "game.presets.head": { en: "Interesting deals…", it: "Mescolate interessanti…" },
  "game.preset": {
    en: (p, f) => (p.kind === "cycle" ? `Orbit ${p.n}${p.known ? "" : " (new)"}: repeats every ${f.pl(p.period, "card", "cards")}`
      : p.kind === "long" ? `Long finite game: ${f.pl(p.steps, "card", "cards")}, ${p.outcome} wins` : "The first infinite game found (2017)"),
    it: (p, f) => (p.kind === "cycle" ? `Orbita ${p.n}${p.known ? "" : " (nuova)"}: si ripete ogni ${f.pl(p.period, "carta", "carte")}`
      : p.kind === "long" ? `Partita finita lunga: ${f.pl(p.steps, "carta", "carte")}, vince ${p.outcome}` : "La prima partita infinita trovata (2017)"),
  },
  "game.rule.aria": { en: "End rule", it: "Regola di fine partita" },
  "game.rule.empty": { en: "Empty hand loses", it: "Perde chi resta senza carte" },
  "game.rule.empty.title": {
    en: "You lose as soon as your hand is empty (the rule used everywhere in this project)",
    it: "Perdi appena resti senza carte in mano (la regola usata ovunque in questo progetto)",
  },
  "game.rule.must": { en: "Can't play loses", it: "Perde chi non può giocare" },
  "game.rule.must.title": { en: "You lose only when you must play and have no cards", it: "Perdi solo quando devi giocare e non hai carte" },
  "game.copy": { en: "Copy link", it: "Copia link" },
  "game.copy.title": { en: "Copy a link to this game", it: "Copia un link a questa partita" },
  "game.copied": { en: "Link copied", it: "Link copiato" },
  "game.copyfail": { en: "Couldn't copy the link: copy the address instead", it: "Non sono riuscito a copiare il link: copia l'indirizzo della pagina" },
  "deal.invalid": {
    en: "Not a valid deal: it needs 40 cards (digits 0-3): 28 zeros and four each of 1, 2 and 3.",
    it: "Mescolata non valida: servono 40 carte (cifre da 0 a 3): 28 zeri e quattro ciascuno di 1, 2 e 3.",
  },
  "game.cmp.aria": { en: "The game on the table", it: "La partita sul tavolo" },
  "game.cmp.close": { en: "Stop comparing", it: "Smetti di confrontare" },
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
    en: (a) => `The two deals ${a.what}, marked <span class="mark-dot"></span> on the table. `,
    it: (a) => `Le due mescolate ${a.what} (segnate con <span class="mark-dot"></span> sul tavolo). `,
  },
  "game.cmp.part": {
    en: (a, f) => `Both games play the same first ${f.pl(a.same, "card", "cards")}; <b>card ${f.num(a.card)}</b> (trick ${f.num(a.trick)}) is one of
      ${a.swap ? "the two swapped" : "these"} cards, and from there they part: this deal ${a.o0}, the other ${a.o1}.`,
    it: (a, f) => `Le due partite giocano ${a.same === 1 ? "la stessa prima carta" : `le stesse prime ${f.num(a.same)} carte`}; la <b>carta ${f.num(a.card)}</b>
      (presa ${f.num(a.trick)}) è una ${a.swap ? "delle due scambiate" : "di queste"}, e da lì si separano: questa mescolata ${a.o0}, l'altra ${a.o1}.`,
  },
  "game.cmp.same": {
    en: "These cards are never played, so the two games are the same.",
    it: "Queste carte non vengono mai giocate, quindi le due partite sono uguali.",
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
  "game.st.tricks": { en: "tricks", it: "prese" },
  "game.st.longest": { en: "cards in the longest trick", it: "carte nella presa più lunga" },
  "game.st.eval": { en: "the model's eval at the deal", it: "la valutazione del modello all'inizio" },
  "game.ex.loop": {
    en: (a, f) => `After <b>${f.pl(a.mu, "trick", "tricks")}</b> (${f.pl(a.muSteps, "card", "cards")}) the game enters an orbit and repeats
      every <b>${f.pl(a.P, "trick", "tricks")}</b> (${f.pl(a.PSteps, "card", "cards")}) forever${a.swapped ? ", with A and B swapping places each lap." : "."}`,
    it: (a, f) => `Dopo <b>${f.pl(a.mu, "presa", "prese")}</b> (${f.pl(a.muSteps, "carta", "carte")}) la partita entra in un'orbita e si ripete
      ogni <b>${f.pl(a.P, "presa", "prese")}</b> (${f.pl(a.PSteps, "carta", "carte")}) per sempre${a.swapped ? ", con A e B che si scambiano di posto a ogni giro." : "."}`,
  },
  "game.ex.orbit": {
    en: (a, f) => ` This is <b>orbit ${a.n}</b>${a.known ? "" : " (new: not yet in known_cycles.txt)"}:
      ${f.pl(a.deals, "deal falls", "deals fall")} into it. <a href="${a.href}">See this deal in its constellation →</a>`,
    it: (a, f) => ` È l'<b>orbita ${a.n}</b>${a.known ? "" : " (nuova: non ancora in known_cycles.txt)"}:
      ci ${a.deals === 1 ? "finisce" : "finiscono"} ${f.pl(a.deals, "mescolata", "mescolate")}. <a href="${a.href}">Guarda questa mescolata nella sua costellazione →</a>`,
  },
  "game.ex.unknown": { en: " <b>This orbit is not in the list of known orbits.</b>", it: " <b>Quest'orbita non è nell'elenco delle orbite note.</b>" },
  "game.ex.finite": {
    en: (a, f) => `${a.loser} runs out of cards after <b>${f.pl(a.steps, "card", "cards")}</b> and ${f.pl(a.tricks, "trick", "tricks")}.
      A random deal lasts about 190 cards.`,
    it: (a, f) => `${a.loser} resta senza carte dopo <b>${f.pl(a.steps, "carta", "carte")}</b> e ${f.pl(a.tricks, "presa", "prese")}.
      Una mescolata a caso dura circa 190 carte.`,
  },
  "game.ex.nearmiss": {
    en: (a) => ` <a href="${a.href}">Swap two of its cards: near-misses →</a>`,
    it: (a) => ` <a href="${a.href}">Scambia due delle sue carte: quasi infinite →</a>`,
  },
  "game.table.aria": { en: "The table", it: "Il tavolo" },
  "game.toplay": { en: "to play", it: "di turno" },
  "game.count": { en: (a, f) => f.pl(a.n, "card", "cards"), it: (a, f) => f.pl(a.n, "carta", "carte") },
  "game.pile.empty": { en: "empty pile", it: "nessuna carta in tavola" },
  "game.owes": { en: (a) => `${a.p} owes <b>${a.n}</b>`, it: (a) => `${a.p} deve pagarne <b>${a.n}</b>` },
  "game.table.note": {
    en: `Top of each hand on the left; the outlined card is played next. A captured pile goes under the winner's hand, on the right.<span class="eval-only"> The bar on the
      left: the model's chance that A (top) or B (bottom) wins, at the start of this trick.</span>`,
    it: `La cima di ogni mano è a sinistra; la carta bordata è la prossima a essere giocata. Le carte prese vanno sotto la mano di chi vince la presa, a destra.<span class="eval-only">
      La barra a sinistra: la probabilità che vinca A (in alto) o B (in basso) secondo il modello, all'inizio di questa presa.</span>`,
  },
  "game.nar.first": { en: (a) => `${a.p} leads the first trick.`, it: (a) => `${a.p} è di mano nella prima presa.` },
  "game.nar.take": {
    en: (a, f) => `${a.p} pays a 0 and has paid in full: <b>${a.x} takes the pile</b> (${f.pl(a.n, "card", "cards")}) and leads the next trick.`,
    it: (a, f) => `${a.p} paga uno 0 e ha finito di pagare: <b>${a.x} prende le carte in tavola</b> (${f.pl(a.n, "carta", "carte")}) ed è di mano nella presa successiva.`,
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
    en: " <b>The two games part here</b>: this is one of the swapped cards.",
    it: " <b>Qui le due partite si separano</b>: questa è una delle carte scambiate.",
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
    en: (a) => `Eval at the start of this trick: ${a.e}, the model's chance to win`,
    it: (a) => `Valutazione all'inizio di questa presa: ${a.e}, la probabilità di vincere secondo il modello`,
  },
  "game.eval.model": {
    en: " (a rough model of the statistics page: it counts only the court cards each player holds)",
    it: " (un modello approssimativo, dalla pagina delle statistiche: tiene conto solo delle carte che contano in mano a ciascuno)",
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
  "game.strip.h": { en: "Tricks overview", it: "Le prese" },
  "game.leg.leads": { en: "leads", it: "è di mano" },
  "game.leg.orbit": { en: "orbit", it: "orbita" },
  "game.leg.part": { en: "games part", it: "le partite si separano" },
  "game.caption": {
    en: `One row per trick: A's hand left of the centre line, B's right, top cards at the line. Click a row to jump there.<span class="eval-only">
      <b>eval</b>: the model's chance that A wins at the start of each trick, to the left when A is ahead, to the right
      when B is. A rough model: a logistic fit to starting hands of random deals (statistics page), it only counts the
      court cards each player holds.</span>`,
    it: `Una riga per presa: la mano di A a sinistra della linea centrale, quella di B a destra, con le prime carte vicino alla linea.
      Clicca una riga per andarci.<span class="eval-only"> <b>val.</b>: la probabilità che vinca A all'inizio di ogni presa secondo il modello,
      verso sinistra quando è avanti A, verso destra quando è avanti B. Un modello approssimativo: una regressione logistica sulle mani
      iniziali di mescolate a caso (pagina delle statistiche), che tiene conto solo delle carte che contano in mano a ciascuno.</span>`,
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
  "basin.key.deal": { en: "deal (20 cards each)", it: "mescolata (20 carte a testa)" },
  "basin.key.orbit": { en: "the orbit, played clockwise", it: "l'orbita, percorsa in senso orario" },
  "basin.only": { en: "only positions that games reach", it: "solo le posizioni che le partite raggiungono" },
  "basin.zoom": { en: "Scroll to zoom, drag to pan.", it: "Scorri per ingrandire, trascina per spostarti." },
  "basin.reset": { en: "Reset view", it: "Ripristina la vista" },
  "basin.deals.h": { en: "Infinite deals in this constellation", it: "Mescolate infinite in questa costellazione" },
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
  "basin.center.swap": { en: "A and B swap each lap", it: "A e B si scambiano a ogni giro" },
  "basin.center.forever": { en: "↻ forever", it: "↻ per sempre" },
  "basin.about.p1": {
    en: (a, f) => `Every game in this constellation ends up repeating the same <b>${f.pl(a.tricks, "trick", "tricks")}
      (${f.pl(a.cards, "card", "cards")})</b> forever${a.swapped ? ", with A and B swapping places each lap" : ""}.`,
    it: (a, f) => `Ogni partita di questa costellazione finisce per ripetere le stesse <b>${f.pl(a.tricks, "presa", "prese")}
      (${f.pl(a.cards, "carta", "carte")})</b> per sempre${a.swapped ? ", con A e B che si scambiano di posto a ogni giro" : ""}.`,
  },
  "basin.st.states": { en: "positions in the constellation", it: "posizioni nella costellazione" },
  "basin.st.deals": { en: "infinite deals", it: "mescolate infinite" },
  "basin.st.onorbit": { en: "positions on the orbit", it: "posizioni sull'orbita" },
  "basin.st.far": { en: "farthest from the orbit", it: "la più lontana dall'orbita" },
  "basin.about.p2": {
    en: `Each dot is a position between two tricks: two hands and an empty pile. Every position leads to exactly
      one next position, so the lines run inward, from each dot to where its game goes next, until they reach
      the ring. There the game goes round clockwise forever.`,
    it: `Ogni punto è una posizione tra due prese: due mani e nessuna carta in tavola. Ogni posizione porta a una sola
      posizione successiva, quindi le linee vanno verso l'interno, da ogni punto a dove va poi la sua partita, fino
      all'anello. Lì la partita gira in senso orario per sempre.`,
  },
  "basin.about.p3": {
    en: `The outlined dots are <b>deals</b> (20 cards each): this constellation holds every deal that falls into this orbit.
      The colour is how many cards the player about to lead holds.`,
    it: `I punti bordati sono <b>mescolate</b> (20 carte a testa): questa costellazione contiene tutte le mescolate che
      finiscono in quest'orbita. Il colore indica quante carte ha chi è di mano.`,
  },
  "basin.about.p4": {
    en: (a, f) => `Only <b>${f.num(a.reached)} of the ${f.num(a.total)} positions</b> (${f.num(a.pct)}%) ever
      occur in a game: the deals, the positions their games pass through, and the orbit. The others lead into the
      orbit too, but no deal leads to them: most positions cannot be produced by any trick.`,
    it: (a, f) => `Solo <b>${f.num(a.reached)} delle ${f.num(a.total)} posizioni</b> (${f.num(a.pct)}%) compaiono
      davvero in una partita: le mescolate, le posizioni da cui passano le loro partite e l'orbita. Anche le altre
      portano all'orbita, ma nessuna mescolata porta a loro: la maggior parte delle posizioni non può uscire da nessuna presa.`,
  },
  "basin.showall": { en: "Show all positions", it: "Mostra tutte le posizioni" },
  "basin.showonly": { en: "Show only these", it: "Mostra solo queste" },
  "basin.about.new": {
    en: (a) => `<b>New orbit</b>: found ${a.swaps ? "by swapping two cards of an infinite deal (outside the part of the full search done so far)"
      : "by the current search"}, not yet in <code>known_cycles.txt</code>, so its number may still change.`,
    it: (a) => `<b>Orbita nuova</b>: trovata ${a.swaps ? "scambiando due carte di una mescolata infinita (fuori dalla parte della ricerca completa fatta finora)"
      : "dalla ricerca in corso"}, non ancora in <code>known_cycles.txt</code>, quindi il suo numero può ancora cambiare.`,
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
    it: (a, f) => (a.kind === "orbit" ? (a.v ? `qui ${a.v === 1 ? "entra" : "entrano"} nell'orbita ${f.pl(a.v, "mescolata", "mescolate")}` : "qui non entra nell'orbita nessuna mescolata")
      : a.kind === "deal" ? (a.v ? `di qui ${a.v === 1 ? "passa un'altra mescolata" : `passano altre ${f.num(a.v)} mescolate`}` : "di qui non passa nessun'altra mescolata")
        : a.v ? `di qui ${a.v === 1 ? "passa" : "passano"} ${f.pl(a.v, "mescolata", "mescolate")}` : "nessuna partita raggiunge mai questa posizione"),
  },
  "basin.hand": {
    en: (a, f) => (a.deal ? `${a.p} · 20 cards` : `${a.lead ? "leads" : "follows"} · ${f.num(a.n)}`),
    it: (a, f) => (a.deal ? `${a.p} · 20 carte` : `${a.lead ? "di mano" : "segue"} · ${f.num(a.n)}`),
  },
  "basin.bars.on": { en: "on the orbit", it: "sull'orbita" },
  "basin.bars.away": { en: (a, f) => `${f.pl(a.d, "trick", "tricks")} away`, it: (a, f) => `a ${f.pl(a.d, "presa", "prese")}` },
  "basin.deal.title": { en: "Select this deal", it: "Seleziona questa mescolata" },
  "basin.deal.on": { en: "on orbit", it: "sull'orbita" },
  "basin.deal.away": { en: (a) => `${a.d} away`, it: (a) => `a distanza ${a.d}` },
  "basin.sel.orbit": {
    en: (a) => `<p>This position is <b>${a.where}</b>. ${a.up}.</p>`,
    it: (a) => `<p>Questa posizione è <b>${a.where}</b>. ${a.up}.</p>`,
  },
  "basin.sel.path": {
    en: (a, f) => `<p>${a.deal ? "This game" : "From here, the game"} reaches the orbit after <b>${f.pl(a.dist, "trick", "tricks")}</b>
      (${f.pl(a.cards, "card", "cards")}), entering it at position ${a.entry} of ${a.P}.</p><p>${a.up}.</p>`,
    it: (a, f) => `<p>${a.deal ? "Questa partita" : "Da qui, la partita"} raggiunge l'orbita dopo <b>${f.pl(a.dist, "presa", "prese")}</b>
      (${f.pl(a.cards, "carta", "carte")}), ed entra alla posizione ${a.entry} di ${a.P}.</p><p>${a.up}.</p>`,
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
    it: (a, f) => `Questa mescolata finisce: vince ${a.p} dopo ${f.pl(a.steps, "carta", "carte")}. <a href="${a.href}">Guardala →</a>`,
  },
  "basin.notdata": {
    en: "That deal is infinite, but its orbit is not in the data (rerun <code>./viz.py site</code>).",
    it: "Questa mescolata è infinita, ma la sua orbita non è nei dati (riesegui <code>./viz.py site</code>).",
  },
  "basin.found": {
    en: (a) => `That deal is in the constellation of orbit ${a.n}.`,
    it: (a) => `Questa mescolata è nella costellazione dell'orbita ${a.n}.`,
  },
  // nearmiss.html, nearmiss.js: Near-misses
  "nm.find.ph": { en: "Any deal: A's 20 cards | B's 20 cards", it: "Una mescolata qualsiasi: 20 carte di A | 20 carte di B" },
  "nm.find.aria": { en: "A deal to swap cards of", it: "Una mescolata di cui scambiare le carte" },
  "nm.find": { en: "Show its swaps", it: "Mostra i suoi scambi" },
  "nm.intro": {
    en: `Take an infinite deal and swap two of its cards: is the new deal still infinite? Each dot below is an
      infinite deal; a line joins two of them when <b>swapping two cards</b> turns one into the other. Dots are grouped
      by the orbit their games end in.`,
    it: `Prendi una mescolata infinita e scambia due delle sue carte: la nuova mescolata è ancora infinita? Ogni punto qui
      sotto è una mescolata infinita; una linea ne unisce due quando <b>scambiando due carte</b> si passa dall'una all'altra.
      I punti sono raggruppati per l'orbita in cui finiscono le loro partite.`,
  },
  "nm.intro.note": {
    en: `Click a dot to see what all 384 swaps of its cards do to the game: who wins, how long it lasts,
      and when it parts from the infinite game.`,
    it: `Clicca un punto per vedere cosa fanno alla partita tutti i 384 scambi delle sue carte: chi vince, quanto dura
      e quando si separa dalla partita infinita.`,
  },
  "nm.leg.deal": { en: "an infinite deal", it: "una mescolata infinita" },
  "nm.leg.edge": { en: "one swap apart (the values swapped)", it: "a uno scambio di distanza (i valori scambiati)" },
  "nm.leg.num": { en: "numbers under dots: their orbits", it: "numeri sotto i punti: le loro orbite" },
  "nm.matrix.h": { en: "Every swap of two cards", it: "Tutti gli scambi di due carte" },
  "nm.mode.aria": { en: "Colour the swaps by", it: "Colora gli scambi per" },
  "nm.mode.length": { en: "Length", it: "Durata" },
  "nm.mode.length.title": { en: "How many cards the game after the swap lasts", it: "Quante carte dura la partita dopo lo scambio" },
  "nm.mode.winner": { en: "Winner", it: "Vincitore" },
  "nm.mode.winner.title": { en: "Who wins the game after the swap", it: "Chi vince la partita dopo lo scambio" },
  "nm.mode.part": { en: "Parts at", it: "Si separa a" },
  "nm.mode.part.title": {
    en: "The card at which the game after the swap first differs from this deal's",
    it: "La carta da cui la partita dopo lo scambio diventa diversa da quella di questa mescolata",
  },
  "nm.msvg.aria": {
    en: "Matrix of the swaps: row and column are the two cards swapped",
    it: "Matrice degli scambi: riga e colonna sono le due carte scambiate",
  },
  "nm.table": { en: "All the swaps as a table", it: "Tutti gli scambi in una tabella" },
  "nm.inf.h": { en: "Swaps that stay infinite", it: "Scambi che restano infiniti" },
  "nm.long.h": { en: "Longest finite games after a swap", it: "Le partite finite più lunghe dopo uno scambio" },
  "nm.nodata": {
    en: '<p class="note">No data: run <code>./viz.py site</code> and open the generated <code>site/nearmiss.html</code>.</p>',
    it: '<p class="note">Nessun dato: esegui <code>./viz.py site</code> e apri il file generato <code>site/nearmiss.html</code>.</p>',
  },
  "nm.badaddr": {
    en: "Not a valid deal in the address: showing every infinite deal instead.",
    it: "L'indirizzo non contiene una mescolata valida: ecco invece tutte le mescolate infinite.",
  },
  "nm.title.deal": { en: "Near-misses of a deal", it: "Gli scambi di una mescolata" },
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
    en: "No swap of two cards of these deals gives another infinite deal.",
    it: "Nessuno scambio di due carte di queste mescolate dà un'altra mescolata infinita.",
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
      return `In ogni ${name}, le ${NUM[a.size] || a.size} mescolate differiscono solo in ${NUM[a.npos] || a.npos} posizion${a.npos === 1 ? "e" : "i"}, che
        contengono ${a.values}: ${a.size === a.ways ? `tutti i ${a.ways} modi di disporle danno una partita infinita` : `${a.size} dei ${a.ways} modi di disporle danno una partita infinita`}.`;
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
  "nm.where.AB": { en: "in both hands", it: "in tutte e due" },
  "nm.dot.aria": { en: (a) => `Orbit ${a.n} deal ${a.deal}: its swaps`, it: (a) => `Orbita ${a.n}, mescolata ${a.deal}: i suoi scambi` },
  "nm.stats.h": { en: "All infinite deals", it: "Tutte le mescolate infinite" },
  "nm.stats.deals": {
    en: (a, f) => `infinite deals, ${f.pl(a.k, "orbit", "orbits")}`,
    it: (a, f) => `mescolate infinite, ${f.pl(a.k, "orbita", "orbite")}`,
  },
  "nm.stats.swaps": { en: "swaps of two different cards", it: "scambi di due carte diverse" },
  "nm.stats.inf": { en: "stay infinite", it: "restano infiniti" },
  "nm.stats.other": { en: "of them in another orbit", it: "di cui in un'altra orbita" },
  "nm.stats.note": {
    en: (a, f) => `Every deal has 384 swaps of two different cards.${a.inf ? ` Only <b>${f.num(a.inf)}</b> of these
      ${f.num(a.swaps)} give another infinite deal: ${f.num(a.pct, 2)}%.` : ""}`,
    it: (a, f) => `Ogni mescolata ha 384 scambi di due carte diverse.${a.inf ? ` Solo <b>${f.num(a.inf)}</b> di questi
      ${f.num(a.swaps)} danno un'altra mescolata infinita: ${f.art("il", f.num(a.pct, 2))}%.` : ""}`,
  },
  "nm.tip.map.t": { en: (a) => `Infinite deal · orbit ${a.n}`, it: (a) => `Mescolata infinita · orbita ${a.n}` },
  "nm.tip.map.f": {
    en: (a, f) => (a.k ? `${f.pl(a.k, "swap", "swaps")} of the outlined cards stay${a.k === 1 ? "s" : ""} infinite: ${a.list}` : "no swap stays infinite")
      + " · click for all its swaps",
    it: (a, f) => (a.k ? `${f.pl(a.k, "scambio", "scambi")} delle carte bordate ${a.k === 1 ? "resta infinito" : "restano infiniti"}: ${a.list}`
      : "nessuno scambio resta infinito") + " · clicca per tutti i suoi scambi",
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
  "nm.part.never": { en: "Neither card is ever played: the same game.", it: "Nessuna delle due carte viene mai giocata: la stessa partita." },
  "nm.part": {
    en: (a, f) => `Plays the same first ${f.pl(a.same, "card", "cards")} as this deal's game; card ${f.num(a.card)} is one of the swapped cards.`,
    it: (a, f) => `Gioca ${a.same === 1 ? "la stessa prima carta" : `le stesse prime ${f.num(a.same)} carte`} della partita di questa mescolata;
      la carta ${f.num(a.card)} è una di quelle scambiate.`,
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
    en: (a, f) => `This deal's game never ends: ${a.mu ? `after ${f.pl(a.mu, "trick", "tricks")} it repeats` : "it repeats from the start"} every ${f.pl(a.period, "card", "cards")}${
      a.n ? ` (orbit ${a.n})` : ", in an orbit not in the data"}.`,
    it: (a, f) => `La partita di questa mescolata non finisce mai: ${a.mu ? `dopo ${f.pl(a.mu, "presa", "prese")} si ripete` : "si ripete fin dall'inizio"} ogni ${f.pl(a.period, "carta", "carte")}${
      a.n ? ` (orbita ${a.n})` : ", in un'orbita che non è nei dati"}.`,
  },
  "nm.side.fin.h": { en: "Finite deal", it: "Mescolata finita" },
  "nm.side.fin": {
    en: (a, f) => `${a.p} wins after ${f.pl(a.steps, "card", "cards")} (${f.pl(a.tricks, "trick", "tricks")}).`,
    it: (a, f) => `Vince ${a.p} dopo ${f.pl(a.steps, "carta", "carte")} (${f.pl(a.tricks, "presa", "prese")}).`,
  },
  "nm.side.basin": { en: "Its constellation", it: "La sua costellazione" },
  "nm.sum.h": { en: (a, f) => `What the ${f.num(a.n)} swaps do`, it: (a, f) => `Cosa fanno i ${f.num(a.n)} scambi` },
  "nm.sum.inf": {
    en: (a, f) => `stay infinite${a.show ? ` (${f.num(a.same)} in the same orbit)` : ""}`,
    it: (a, f) => `restano infiniti${a.show ? ` (${f.num(a.same)} nella stessa orbita)` : ""}`,
  },
  "nm.sum.end": { en: (a, f) => `end: A wins ${f.num(a.a)}, B ${f.num(a.b)}`, it: (a, f) => `finiscono: A ne vince ${f.num(a.a)}, B ${f.num(a.b)}` },
  "nm.sum.median": { en: "cards, median of the finite ones", it: "carte, mediana di quelle finite" },
  "nm.sum.random": { en: "cards, median of random deals", it: "carte, mediana delle mescolate a caso" },
  "nm.sum.longer": {
    en: (a, f) => `<b>${f.num(a.pct)}%</b> of the finite games after a swap
      last longer than the median random deal (50% of random deals do); the longest lasts <b>${f.pl(a.longest, "card", "cards")}</b>.`,
    it: (a, f) => `${f.art("Il", `<b>${f.num(a.pct)}`)}%</b> delle partite finite dopo uno scambio dura più della mediana delle mescolate a caso
      (come il 50% delle mescolate a caso); la più lunga dura <b>${f.pl(a.longest, "carta", "carte")}</b>.`,
  },
  "nm.sum.parts": {
    en: (a, f) => `Each game after a swap plays the same cards as this deal's until one of the two swapped cards
      is played: by card <b>${f.num(a.max)}</b> at the latest here.`,
    it: (a, f) => `Ogni partita dopo uno scambio gioca le stesse carte di quella di questa mescolata finché non esce una delle
      due carte scambiate: qui al più tardi alla carta <b>${f.num(a.max)}</b>.`,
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
  "nm.th.part": { en: "Parts at card", it: "Si separa alla carta" },
  "nm.never": { en: "never", it: "mai" },
  "nm.compare": { en: "compare →", it: "confronta →" },
  // stats.html, stats.js: Statistics (a.unit is "cards" or "tricks")
  "st.h": { en: "Statistics of random deals", it: "Statistiche delle mescolate a caso" },
  "st.heat.h": { en: "Who wins, by the court cards A starts with", it: "Chi vince, secondo le carte che contano con cui parte A" },
  "st.by": { en: "Panels by A's", it: "Un riquadro per numero di" },
  "st.by.aria": { en: "One panel per number of", it: "Un riquadro per numero di" },
  "st.by1": { en: "1s", it: "1" },
  "st.by2": { en: "2s", it: "2" },
  "st.by3": { en: "3s", it: "3" },
  "st.metric.aria": { en: "Colour by", it: "Colora per" },
  "st.metric.p": { en: "Who wins", it: "Chi vince" },
  "st.metric.len": { en: "Mean length", it: "Durata media" },
  "st.worth.h": { en: "What a court card is worth", it: "Quanto vale una carta che conta" },
  "st.measure": { en: "Measure A's hand by", it: "Misura la mano di A con" },
  "st.measure.value": { en: "Inferred value", it: "Il valore stimato" },
  "st.measure.count": { en: "Counting the cards", it: "Il numero di carte" },
  "st.worth.aria": {
    en: "P(A wins) for each of the 125 starting hands against A's inferred value or count of court cards",
    it: "P(vince A) per ciascuna delle 125 mani iniziali, rispetto al valore stimato o al numero di carte che contano di A",
  },
  "st.len.h": { en: "How long a game lasts", it: "Quanto dura una partita" },
  "st.count": { en: "Count", it: "Conta" },
  "st.unit.aria": { en: "Length in", it: "Durata in" },
  "st.unit.cards": { en: "Cards played", it: "Carte giocate" },
  "st.unit.tricks": { en: "Tricks", it: "Prese" },
  "st.dist.h": { en: "Distribution", it: "Distribuzione" },
  "st.dist.sub": { en: "Share of games lasting exactly n (linear scale).", it: "Quota di partite che durano esattamente n (scala lineare)." },
  "st.dist.aria": { en: "Distribution of game lengths", it: "Distribuzione della durata delle partite" },
  "st.tail.h": { en: "The tail", it: "La coda" },
  "st.tail.sub": {
    en: "Share of games lasting n or more (log scale): a straight line is an exponential tail.",
    it: "Quota di partite che durano n o più (scala logaritmica): una retta è una coda esponenziale.",
  },
  "st.tail.aria": {
    en: "Share of games lasting at least n, log scale, with the exponential fit",
    it: "Quota di partite che durano almeno n, in scala logaritmica, con l'adattamento esponenziale",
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
      const one = (k, v) => `${["nessun", "un", "due", "tre", "tutti e quattro i"][k]} ${v}`;
      return `A: ${one(a.a1, 1)}, ${one(a.a2, 2)}, ${one(a.a3, 3)} · B: ${one(4 - a.a1, 1)}, ${one(4 - a.a2, 2)}, ${one(4 - a.a3, 3)}`;
    },
  },
  "st.tip.wins": {
    en: (a) => `A wins <b>${a.p}%</b> (95%: ${a.lo}–${a.hi}) · model ${a.m}%`,
    it: (a) => `Vince A nel <b>${a.p}%</b> (95%: ${a.lo}–${a.hi}) · modello ${a.m}%`,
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
    en: (a, f) => `<b>${f.num(a.games)} random deals</b> (<code>cvc_sample</code>, seed ${a.seed}; you lose
      when your hand is empty), a uniform sample of all ${f.num(a.all)} deals. So they are estimates,
      close ones: a share is known to about ±${f.num(a.pm, 3)} points overall,
      ±${f.num(a.pmMax, 2)} points at most for one starting hand.`,
    it: (a, f) => `<b>${f.num(a.games)} mescolate a caso</b> (<code>cvc_sample</code>, seme ${a.seed}; perde chi resta
      senza carte), un campione uniforme di tutte le ${f.num(a.all)} mescolate. Sono quindi stime, ma precise: una quota
      è nota a circa ±${f.num(a.pm, 3)} punti in generale, e al più a ±${f.num(a.pmMax, 2)} punti per una singola mano iniziale.`,
  },
  "st.intro.run": {
    en: (a, f) => `Who wins and what a card is worth come from ${a.sample} How long games last comes from the <b>full search</b>,
      which plays every deal to the end: ${a.partial ? `${f.num(a.pct, 1)}% done, ${f.num(a.games)} deals so far` : `all ${f.num(a.games)} deals`}.`,
    it: (a, f) => `Chi vince e quanto vale una carta vengono da ${a.sample} Quanto durano le partite viene dalla <b>ricerca completa</b>,
      che gioca ogni mescolata fino alla fine: ${a.partial ? `fatta ${f.art("al", f.num(a.pct, 1))}%, ${f.num(a.games)} mescolate finora` : `tutte le ${f.num(a.games)} mescolate`}.`,
  },
  "st.intro.all": { en: (a) => `Every number on this page comes from ${a.sample}`, it: (a) => `Tutti i numeri di questa pagina vengono da ${a.sample}` },
  "st.t.won.k": { en: "of deals won by A, who plays first", it: "delle mescolate vinte da A, che gioca per primo" },
  "st.t.won.s": {
    en: (a, f) => `95%: ${f.num(a.lo, 3)}–${f.num(a.hi, 3)}%. Leading costs up to ${f.num(a.lead, 2)} points (${a.at} vs ${12 - a.at} court cards).`,
    it: (a, f) => `95%: ${f.num(a.lo, 3)}–${f.num(a.hi, 3)}%. Essere di mano costa fino a ${f.num(a.lead, 2)} punti (${a.at} contro ${12 - a.at} carte che contano).`,
  },
  "st.cards": { en: (a, f) => `${f.num(a.n)} cards`, it: (a, f) => `${f.num(a.n)} carte` },
  "st.t.median.k": {
    en: (a) => (a.partial ? "median length in the deals searched so far" : "median length of a game"),
    it: (a) => (a.partial ? "durata mediana nelle mescolate cercate finora" : "durata mediana di una partita"),
  },
  "st.t.median.s": {
    en: (a, f) => `${f.num(a.tricks)} tricks; mean ${f.num(a.meanC)} cards, ${f.num(a.meanT, 1)} tricks.`
      + (a.partial ? ` The random sample, which is unbiased, gives ${f.num(a.sample)}: see below.` : ""),
    it: (a, f) => `${f.num(a.tricks)} prese; in media ${f.num(a.meanC)} carte, ${f.num(a.meanT, 1)} prese.`
      + (a.partial ? ` Il campione casuale, che non è distorto, dà ${f.num(a.sample)}: vedi sotto.` : ""),
  },
  "st.t.longest.k": {
    en: (a) => (a.partial ? "longest game found so far" : "longest game of all"),
    it: (a) => (a.partial ? "la partita più lunga trovata finora" : "la partita più lunga di tutte"),
  },
  "st.watch": { en: "watch it", it: "guardala" },
  "st.t.longest.s": {
    en: (a) => (a.partial ? `${a.p} wins (${a.watch}). The exponential tail expects about ${a.far} for the longest of all deals.` : `${a.p} wins: ${a.watch}.`),
    it: (a) => (a.partial ? `Vince ${a.p} (${a.watch}). La coda esponenziale prevede circa ${a.far} per la più lunga di tutte le mescolate.` : `Vince ${a.p}: ${a.watch}.`),
  },
  "st.t.sample.k": { en: (a) => `longest of the ${a.pow} games`, it: (a) => `la più lunga delle ${a.pow} partite` },
  "st.t.sample.s": {
    en: (a) => `The exponential tail expects about ${a.far} for the longest of all deals.`,
    it: (a) => `La coda esponenziale prevede circa ${a.far} per la più lunga di tutte le mescolate.`,
  },
  "st.t.worth.k": { en: "what a 1, a 2 and a 3 are worth", it: "quanto valgono un 1, un 2 e un 3" },
  "st.t.worth.s": { en: "From a logistic fit to the 125 starting hands: see below.", it: "Da una regressione logistica sulle 125 mani iniziali: vedi sotto." },
  "st.t.inf.k": { en: "infinite games among them", it: "partite infinite tra queste" },
  "st.t.inf.s": {
    en: (a, f) => `At least ${f.num(a.inf)} of all deals never end (${f.pl(a.k, "orbit", "orbits")}): about one in a trillion.`,
    it: (a, f) => `Almeno ${f.num(a.inf)} di tutte le mescolate non finiscono mai (${f.pl(a.k, "orbita", "orbite")}): circa una su mille miliardi.`,
  },
  "st.footer": {
    en: (a, f) => `Sample: ${f.num(a.games)} deals, seed ${a.seed}, rule ${a.rule}.`,
    it: (a, f) => `Campione: ${f.num(a.games)} mescolate, seme ${a.seed}, regola ${a.rule}.`,
  },
  "st.footer.run": {
    en: (a, f) => ` Full search: ${a.shards} of ${a.of} shards, ${f.num(a.pct, 2)}% of all deals.`,
    it: (a, f) => ` Ricerca completa: ${a.shards} blocchi su ${a.of}, ${f.art("il", f.num(a.pct, 2))}% di tutte le mescolate.`,
  },
  "st.panel": {
    en: (a) => `A holds ${["no", "one", "two", "three", "all four"][a.v]} ${a.by}${a.v === 1 ? "" : "s"}`,
    it: (a) => `A ha ${["nessun", "un", "due", "tre", "tutti e quattro i"][a.v]} ${a.by}`,
  },
  "st.panel.axis": { en: (a) => `${a.c}s in A's hand →`, it: (a) => `${a.c} nella mano di A →` },
  "st.heat.p": {
    en: (a, f) => `Each cell: <b>% of games A wins</b> when A starts with that many ${a.by}s (panel), ${a.r}s (row) and
      ${a.c}s (column); B holds the rest. A plays first. Every cell is known to ±${f.num(a.pm, 2)} points or better.`,
    it: (a, f) => `Ogni casella: <b>% di partite vinte da A</b> quando A parte con quel numero di ${a.by} (riquadro), di ${a.r} (riga)
      e di ${a.c} (colonna); B ha il resto. A gioca per primo. Ogni casella è nota a ±${f.num(a.pm, 2)} punti o meglio.`,
  },
  "st.heat.len": {
    en: `Each cell: <b>mean length of the game</b>, in cards played, for that starting hand of A. Uneven hands end quickly;
      balanced ones last longest.`,
    it: `Ogni casella: <b>durata media della partita</b>, in carte giocate, per quella mano iniziale di A. Le mani squilibrate
      finiscono presto; quelle equilibrate durano di più.`,
  },
  "st.heat.leg.p": { en: "← B wins more · A wins more →", it: "← vince più spesso B · vince più spesso A →" },
  "st.heat.leg.len": {
    en: (a, f) => `mean cards per game (${f.num(a.lo)} to ${f.num(a.hi)})`,
    it: (a, f) => `carte in media per partita (da ${f.num(a.lo)} a ${f.num(a.hi)})`,
  },
  "st.worth.x.value": {
    en: (a, f) => `A's inferred value, in 1s: n1 + ${f.num(a.r2, 2)} n2 + ${f.num(a.r3, 2)} n3 (all twelve: ${f.num(a.total, 2)})`,
    it: (a, f) => `Valore stimato della mano di A, in 1: n1 + ${f.num(a.r2, 2)} n2 + ${f.num(a.r3, 2)} n3 (tutte e dodici: ${f.num(a.total, 2)})`,
  },
  "st.worth.x.count": { en: "court cards in A's hand, n1 + n2 + n3 (of 12)", it: "carte che contano in mano ad A, n1 + n2 + n3 (su 12)" },
  "st.pA": { en: "P(A wins)", it: "P(vince A)" },
  "st.equal": { en: "equal hands", it: "mani pari" },
  "st.four1": { en: "four 1s, nothing else", it: "quattro 1 e nient'altro" },
  "st.four3": { en: "four 3s, nothing else", it: "quattro 3 e nient'altro" },
  "st.worth.note": {
    en: (a, f) => `Each dot is one of the <b>125 starting hands</b> of A, coloured by how many 1s it holds; the dashed
      curve is a logistic model fitted to them. ${a.value
        ? `Weighing the cards, it misses by up to <b>${f.num(a.mx, 1)} points</b> (${f.num(a.ma, 2)} on average); simply counting them misses by up to ${f.num(a.cx, 1)}.`
        : `Counting the court cards misses by up to <b>${f.num(a.mx, 1)} points</b> (${f.num(a.ma, 2)} on average): at each count, hands with more 1s win more.
           Weighing them misses by up to ${f.num(a.vx, 1)} (${f.num(a.va, 2)}).`}`,
    it: (a, f) => `Ogni punto è una delle <b>125 mani iniziali</b> di A, colorata secondo quanti 1 contiene; la curva tratteggiata
      è un modello logistico adattato a queste mani. ${a.value
        ? `Pesando le carte, sbaglia al massimo di <b>${f.num(a.mx, 1)} punti</b> (${f.num(a.ma, 2)} in media); contandole e basta si sbaglia fino a ${f.num(a.cx, 1)}.`
        : `Contando le carte che contano si sbaglia al massimo di <b>${f.num(a.mx, 1)} punti</b> (${f.num(a.ma, 2)} in media): a parità di numero, le mani
           con più 1 vincono di più. Pesandole si sbaglia al massimo di ${f.num(a.vx, 1)} (${f.num(a.va, 2)}).`}`,
  },
  "st.worth.ones": { en: "A's 1s:", it: "1 di A:" },
  "st.model": { en: "model", it: "modello" },
  "st.values": {
    en: (a, f) => `<p>A 1 is worth about <b>${f.num(a.v2, 1)} 2s</b> or <b>${f.num(a.v3, 1)} 3s</b>:
      the card that asks for the smallest payment is worth the most. All twelve court cards add up to ${f.num(a.total, 2)}.</p>
      <p>The weights are the slopes of the model, logit P(A wins) = c + w₁(n₁−2) + w₂(n₂−2) + w₃(n₃−2), relative to a 1's.</p>`,
    it: (a, f) => `<p>Un 1 vale circa <b>${f.num(a.v2, 1)} volte un 2</b> o <b>${f.num(a.v3, 1)} volte un 3</b>:
      la carta che chiede il pagamento più piccolo è quella che vale di più. Tutte e dodici le carte che contano sommano a ${f.num(a.total, 2)}.</p>
      <p>I pesi sono le pendenze del modello, logit P(vince A) = c + w₁(n₁−2) + w₂(n₂−2) + w₃(n₃−2), rispetto a quella di un 1.</p>`,
  },
  "st.tip.value": { en: (a, f) => `inferred value ${f.num(a.v, 2)}`, it: (a, f) => `valore stimato ${f.num(a.v, 2)}` },
  "st.tip.count": { en: (a) => `${a.n} court cards`, it: (a) => `${a.n} carte che contano` },
  "st.dist.x": {
    en: (a, f) => `${a.unit} in the game (up to the 99.9th percentile, ${f.num(a.to)})`,
    it: (a, f) => `${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit} nella partita (fino al 99,9° percentile, ${f.num(a.to)})`,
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
    en: (a) => `${a.unit} in the game`,
    it: (a) => `${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit} nella partita`,
  },
  "st.ref.all": {
    en: (a, f) => `one deal in ${f.num(a.tr, 1)} trillion (all deals)`,
    it: (a, f) => `una mescolata su ${f.num(a.tr, 1)} mila miliardi (tutte le mescolate)`,
  },
  "st.ref.sample": { en: (a) => `one game in ${a.pow} (the sample)`, it: (a) => `una partita su ${a.pow} (il campione)` },
  "st.fit": {
    en: (a, f) => `exponential fit: halves every ${f.num(a.h, 1)} ${a.unit}`,
    it: (a, f) => `adattamento esponenziale: si dimezza ogni ${f.num(a.h, 1)} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit}`,
  },
  "st.pt.longest": {
    en: (a, f) => `longest ${a.partial ? "so far" : "of all deals"}: ${f.num(a.n)}`,
    it: (a, f) => `la più lunga ${a.partial ? "finora" : "di tutte"}: ${f.num(a.n)}`,
  },
  "st.pt.sample": { en: (a, f) => `longest of the sample: ${f.num(a.n)}`, it: (a, f) => `la più lunga del campione: ${f.num(a.n)}` },
  "st.pt.expected": { en: (a) => `expected longest of all deals: ≈ ${a.far}`, it: (a) => `la più lunga prevista fra tutte: ≈ ${a.far}` },
  "st.share": { en: (a) => `${a.x} of games`, it: (a) => `${a.x} delle partite` },
  "st.onein": { en: (a) => `one in ${a.x}`, it: (a) => `una su ${a.x}` },
  "st.tail.tip": {
    en: (a, f) => `<div class="t">${f.num(a.n)} ${a.unit} or more</div>
      <div>${a.seen ? `${a.share} (${f.num(a.games)} games)` : `fit: ${a.share}`}</div>
      <div class="f">${a.onein}${a.seen ? (a.fit ? `; the fit says ${a.fit}` : "") : " (extrapolated)"}</div>`,
    it: (a, f) => `<div class="t">${f.num(a.n)} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit} o più</div>
      <div>${a.seen ? `${a.share} (${f.num(a.games)} partite)` : `adattamento: ${a.share}`}</div>
      <div class="f">${a.onein}${a.seen ? (a.fit ? `; secondo l'adattamento ${a.fit}` : "") : " (estrapolato)"}</div>`,
  },
  "st.len.note": {
    en: (a, f) => `Half of the games end within <b>${f.num(a.median)} ${a.unit}</b>; 99% within ${f.num(a.p99)}. Past
      ${f.num(a.lo)} ${a.unit} the share of games still going <b>halves every ${f.num(a.h, 1)} ${a.unit}</b> (fitted over
      ${f.num(a.lo)}–${f.num(a.hi)}). `,
    it: (a, f) => {
      const u = ({ cards: "carte", tricks: "prese" })[a.unit] || a.unit;
      return `Metà delle partite finisce entro <b>${f.num(a.median)} ${u}</b>; il 99% entro ${f.num(a.p99)}. Oltre
        ${f.num(a.lo)} ${u} la quota di partite ancora in corso <b>si dimezza ogni ${f.num(a.h, 1)} ${u}</b> (adattamento su
        ${f.num(a.lo)}–${f.num(a.hi)}). `;
    },
  },
  "st.len.done": {
    en: (a, f) => `The longest of all deals lasts ${f.num(a.max)} ${a.unit}.`,
    it: (a, f) => `La più lunga di tutte le mescolate dura ${f.num(a.max)} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit}.`,
  },
  "st.len.far": {
    en: (a, f) => `If the tail stays exponential, the longest of all deals lasts about ${a.far} ${a.unit}${a.run ? `; the search has found one of ${f.num(a.max)} so far` : ""}.`,
    it: (a, f) => `Se la coda resta esponenziale, la più lunga di tutte le mescolate dura circa ${a.far} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit}${
      a.run ? `; finora la ricerca ne ha trovata una di ${f.num(a.max)}` : ""}.`,
  },
  "st.len.below": {
    en: (a, f) => ` But the longest games fall below the line: it expects about ${f.num(a.exp)} games of ${f.num(a.max)} ${a.unit} or more
      among these ${f.num(a.N)}, and there ${a.obs === 1 ? "is one" : `are ${f.num(a.obs)}`}. So the longest of all deals is probably shorter than ${a.far}.`,
    it: (a, f) => ` Ma le partite più lunghe stanno sotto la retta: prevede circa ${f.num(a.exp)} partite di ${f.num(a.max)}
      ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit} o più tra queste ${f.num(a.N)}, e ${a.obs === 1 ? "ce n'è una" : `ce ne sono ${f.num(a.obs)}`}.
      Quindi la più lunga di tutte le mescolate è probabilmente più corta di ${a.far}.`,
  },
  "st.len.partial": {
    en: (a, f) => `<br>These are the ${f.num(a.N)} finished games of the full search so far, ${f.num(a.pct, 1)}% of all deals. It
      goes through the deals in a fixed order that leaves those with court cards at the bottom of B's hand for last, so for
      now A is a little stronger (wins ${f.num(a.winR, 1)}%, against ${f.num(a.winS, 1)}% of random deals) and
      games are a little shorter: median ${f.num(a.median)} ${a.unit}, against ${f.num(a.smedian)} in the
      random sample (dashed). The tail is the same: it halves every ${f.num(a.h, 1)} ${a.unit} in the sample.`,
    it: (a, f) => {
      const u = ({ cards: "carte", tricks: "prese" })[a.unit] || a.unit;
      return `<br>Queste sono le ${f.num(a.N)} partite finite della ricerca completa finora, ${f.art("il", f.num(a.pct, 1))}% di tutte le mescolate.
        La ricerca procede in un ordine fisso che lascia per ultime le mescolate con le carte che contano in fondo alla mano di B,
        quindi per ora A è un po' più forte (vince ${f.art("il", f.num(a.winR, 1))}%, contro ${f.art("il", f.num(a.winS, 1))}% delle mescolate a caso) e
        le partite sono un po' più corte: mediana ${f.num(a.median)} ${u}, contro ${f.num(a.smedian)} nel campione casuale
        (tratteggiato). La coda è la stessa: nel campione si dimezza ogni ${f.num(a.h, 1)} ${u}.`;
    },
  },
};

if (typeof module !== "undefined" && module.exports) module.exports = CVC_STRINGS;
