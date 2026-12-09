// strings.js - every text of the site, in English and Italian (used through i18n.js).
//
// key: { en, it }. A value is a string, which may hold HTML, or a function (a, f) of the
// arguments a and the formatters f of the language (f.num(x, decimals), f.pl(n, one, many),
// f.date(iso)). Both languages must have the same keys (make test-web checks it).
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
  "home.new": { en: "new", it: "nuovo" },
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
    it: (a, f) => ` La ricerca su tutte le ${f.num(a.space)} mescolate è arrivata al ${f.num(a.pct, 1)}%: potrebbero comparire altre orbite.`,
  },
  "home.nodata": {
    en: "No data: run <code>./viz.py site</code> and open the generated <code>site/index.html</code>.",
    it: "Nessun dato: esegui <code>./viz.py site</code> e apri il file generato <code>site/index.html</code>.",
  },
  "home.footer": { en: (a, f) => `Data generated ${f.date(a.date)}.`, it: (a, f) => `Dati generati il ${f.date(a.date)}.` },
};

if (typeof module !== "undefined" && module.exports) module.exports = CVC_STRINGS;
