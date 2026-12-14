// strings.js - every text of the site, in English and Italian (used through i18n.js).
//
// key: { en, it }. A value is a string, which may hold HTML, or a function (a, f) of the
// arguments a and the formatters f of the language (f.num(x, decimals), f.dec(x, max decimals),
// f.sig(x, digits), f.pl(n, one, many), f.ord(k), f.and(list), f.date(iso)). Both languages must have the same keys (make test-web checks it).
//
// Orbit (orbita) is a repeating cycle. Constellation (costellazione) is the corresponding
// basin of attraction. Deal (configurazione) means the initial order of both hands. The rules call
// aces, twos and threes by name. Short labels and charts use 1, 2 and 3.
const CVC_STRINGS = {
  // the top bar, on every page (also the page titles: "<name> · cavacamisa")
  "lang.switch": { en: "Language", it: "Lingua" },
  "nav.game": { en: "Replay", it: "Simulatore" },
  "nav.stats": { en: "Statistics", it: "Statistiche" },
  "nav.github": { en: "Code on GitHub ↗", it: "Codice su GitHub ↗" },
  "nav.basin": { en: "Infinite games", it: "Partite infinite" },
  "nav.nearmiss": { en: "Card swaps", it: "Scambi" },

  // index.html
  "home.meta": { en: "40 cards · 1 GPU · 19 hours", it: "40 carte · 1 GPU · 19 ore" },
  "home.question": { en: "Can a card game last forever?", it: "Una partita a carte può durare per sempre?" },
  "home.lead": {
    en: "In Cavacamisa, an Italian card game, neither player makes a single decision. The shuffle decides everything.",
    it: "A Cavacamisa, o straccia camicia, i giocatori non fanno scelte. Decide tutto il mazzo.",
  },
  "home.project": {
    en: (a, f) => `We tested all <b>${f.num(a.games / 1e12, 1)} trillion</b> possible deals.
      <strong>Only ${f.num(a.inf)} never end.</strong><small>That’s about 1 in ${f.num(a.odds / 1e12, 1)} trillion.</small>`,
    it: (a, f) => `Abbiamo esaminato tutte le <b>${f.num(a.games / 1e12, 1)} mila miliardi</b> di configurazioni possibili.
      <strong>Solo ${f.num(a.inf)} durano per sempre.</strong><small>Circa una su ${f.num(Math.round(a.odds / 1e11) * 100)} miliardi.</small>`,
  },
  "home.goal": {
    en: "Can we find every deal that leads to an infinite game?",
    it: "Possiamo trovare tutte le configurazioni che portano a una partita infinita?",
  },
  "home.rules.h": { en: "How to play", it: "Come si gioca" },
  "home.rules": {
    en: `<p>Each player is dealt 20 cards, and A goes first. Taking turns, each player turns over the top card of their stack.</p>
      <p>When an ace, a two or a three is played, the opponent must answer by playing one, two or three cards respectively.
      If another ace, two or three turns up among them, the roles are reversed.</p>
      <p>Otherwise, whoever played the last ace, two or three collects all the cards on the table, puts them under their
      stack in the order they were played, and starts again.</p>
      <p>Whoever runs out of cards loses.</p>`,
    it: `<p>Si distribuiscono 20 carte a ciascun giocatore. Inizia il giocatore A. A turno, ciascun giocatore scopre la prima
      carta del proprio mazzetto.</p>
      <p>Quando viene giocato un asso, un due o un tre, l’avversario deve rispondere giocando rispettivamente una, due o tre carte.
      Se tra queste compare un altro asso, due o tre, i ruoli si invertono.</p>
      <p>In caso contrario, chi ha giocato l’ultima carta speciale raccoglie tutte le carte sul tavolo, le mette in fondo al
      proprio mazzetto nell’ordine in cui sono state giocate e riprende il gioco.</p>
      <p>Chi rimane senza carte perde.</p>`,
  },
  "home.first": { en: "Watch an infinite game", it: "Guarda una partita infinita" },
  "home.random": { en: "Try a random deal →", it: "Prova una partita a caso →" },
  "home.demo": {
    en: "<span>∞</span> The first infinite game we found, 2017",
    it: "<span>∞</span> La nostra prima partita infinita, 2017",
  },
  "home.other": { en: "Other cards", it: "Altre carte" },
  "home.full": { en: "Watch it in full", it: "Guarda la partita completa" },
  "home.orbit": { en: "Orbit 1", it: "Orbita 1" },
  "home.lap": { en: (a) => `${a.n} tricks per lap`, it: (a) => `${a.n} prese per giro` },
  "home.caption": {
    en: (a) => `See how ${a.n} deals reach the same loop →`,
    it: (a) => `Scopri come ${a.n} configurazioni portano allo stesso ciclo →`,
  },
  "home.glance.h": { en: "What we found", it: "Cosa abbiamo scoperto" },
  "home.loops": { en: (a) => `${a.n} loops`, it: (a) => `${a.n} cicli` },
  "home.basin": {
    en: (a) => `All ${a.inf} infinite games settle into one of these repeating patterns.`,
    it: (a) => `Tutte le ${a.inf} partite infinite finiscono per ripetere una di queste sequenze.`,
  },
  "home.catalog": { en: "Explore the orbits →", it: "Esplora le orbite →" },
  "home.cards": { en: (a, f) => `${f.num(a.n)} cards`, it: (a, f) => `${f.num(a.n)} carte` },
  "home.game": {
    en: (a, f) => `The longest finite game took nearly 25 times the average of ${f.num(a.mean)} cards.`,
    it: (a, f) => `La partita finita più lunga è durata quasi 25 volte la media di ${f.num(a.mean)} carte.`,
  },
  "home.longest": { en: "Watch the longest game →", it: "Guarda la partita più lunga →" },
  "home.stats": {
    en: "The first player wins slightly less than half the time.",
    it: "È la percentuale di vittorie di chi gioca per primo. Iniziare è un leggero svantaggio.",
  },
  "home.statslink": { en: "Explore the statistics →", it: "Esplora le statistiche →" },
  "home.nearmiss": {
    en: "Swap two different card values in an infinite deal and the game almost always ends.",
    it: "Scambiando due carte di valore diverso prima di iniziare, una partita infinita quasi sempre diventa finita.",
  },
  "home.nmall": { en: "Try a swap →", it: "Prova uno scambio →" },
  "home.story": {
    en: "In 2017 we found our first infinite game. How many more were out there?",
    it: "Nel 2017 abbiamo trovato la nostra prima partita infinita. Quante altre ce n’erano?",
  },
  // timeline (dates as written in each language)
  "home.tl.h": { en: "How we got here", it: "Come ci siamo arrivati" },
  "home.tl.other": { en: "Elsewhere", it: "Altrove" },
  "home.tl.1999.w": { en: "Feb 1999", it: "feb 1999" },
  "home.tl.1999": {
    en: `Paulhus puts the question among the Unsolved Problems of the <i>American Mathematical Monthly</i>: can beggar-my-neighbour
      go on forever? He builds endless games with fewer cards; with the full 52-card deck, nobody knows.`,
    it: `Paulhus porta la domanda tra i problemi aperti dell’<i>American Mathematical Monthly</i>: <i lang="en">beggar-my-neighbour</i>
      può durare per sempre? Costruisce partite infinite con meno carte; con il mazzo completo da 52, nessuno lo sa.`,
  },
  "home.tl.2016.w": { en: "Oct 2016", it: "ott 2016" },
  "home.tl.2016": {
    en: "The project starts: Python scripts and multi-threaded C++ for beggar-my-neighbour, adapted to the 40-card Italian deck.",
    it: "Nasce il progetto: script Python e codice C++ multi-thread per <i lang=\"en\">beggar-my-neighbour</i>, adattati al mazzo italiano da 40 carte.",
  },
  "home.tl.2017.w": { en: "Feb 2017", it: "feb 2017" },
  "home.tl.2017": {
    en: `Run on a small cluster of computers at the Scuola Normale Superiore in Pisa, the C++ code finds the first infinite game of
      cavacamisa. <a href="game.html?deal=0030202030310000031000100200002000000010">Watch it →</a>`,
    it: `Su un piccolo cluster di computer della Scuola Normale Superiore di Pisa, il codice C++ trova la prima partita infinita di
      cavacamisa. <a href="game.html?deal=0030202030310000031000100200002000000010">Guardala →</a>`,
  },
  "home.tl.2024.w": { en: "Mar 2024", it: "mar 2024" },
  "home.tl.2024": {
    en: `Casella and colleagues publish the first infinite game of 52-card beggar-my-neighbour, settling a question open for decades.
      <a href="https://arxiv.org/abs/2403.13855">Paper →</a>`,
    it: `Casella e colleghi pubblicano la prima partita infinita di <i lang="en">beggar-my-neighbour</i> con 52 carte: una domanda aperta da decenni.
      <a href="https://arxiv.org/abs/2403.13855">Articolo →</a>`,
  },
  "home.tl.2025.w": { en: "Dec 2025", it: "dic 2025" },
  "home.tl.2025": {
    en: "A first GPU program plays 4.8 trillion random deals and finds five more infinite games. With the 2017 one, they fall into 3 orbits.",
    it: "Un primo programma per GPU gioca 4,8 mila miliardi di partite a caso e trova altre cinque partite infinite. Con quella del 2017 ricadono in 3 orbite.",
  },
  "home.tl.2026a.w": { en: "Feb 2026", it: "feb 2026" },
  "home.tl.2026a": {
    en: `Andorno and colleagues simulate beggar-my-neighbour with many deck sizes, cavacamisa included: in 10 million games,
      none is infinite and the longest lasts 420 tricks. <a href="https://arxiv.org/abs/2602.23406">Paper →</a>`,
    it: `Andorno e colleghi simulano <i lang="en">beggar-my-neighbour</i> con mazzi di varie dimensioni, cavacamisa compresa: in 10 milioni
      di partite nessuna è infinita e la più lunga dura 420 prese. <a href="https://arxiv.org/abs/2602.23406">Articolo →</a>`,
  },
  "home.tl.2026b.w": { en: "Oct 2026", it: "ott 2026" },
  "home.tl.2026b": {
    en: "A new engine, built for an exhaustive search. Playing backward from the 3 known orbits lists every deal that reaches them: 122.",
    it: "Un nuovo motore, pensato per la ricerca esaustiva. Giocando all’indietro dalle 3 orbite note si trovano tutte le configurazioni che le raggiungono: 122.",
  },
  "home.tl.2026c.w": { en: "Dec 2026", it: "dic 2026" },
  "home.tl.2026c": {
    en: (a, f) => `<b>Every deal played.</b> ${f.num(a.inf)} never end, in ${f.pl(a.k, "orbit", "orbits")}${a.new > 0
      ? `, ${a.new} of them new` : ""}. That’s all there are.`,
    it: (a, f) => `<b>Giocate tutte le configurazioni.</b> ${f.num(a.inf)} non finiscono mai, in ${f.pl(a.k, "orbita", "orbite")}${a.new > 0
      ? `, di cui ${a.new} ${a.new === 1 ? "nuova" : "nuove"}` : ""}. Non ce ne sono altre.`,
  },
  // how it was computed
  "home.how.h": { en: "How do you play 193 trillion games?", it: "Come si giocano 193 mila miliardi di partite?" },
  "home.how.value": {
    en: "<b>Count by value.</b> Suits never matter, so a deal is just where the twelve aces, twos and threes sit: 5,586,853,480 ways to place them, times 34,650 ways to order their values. That gives 193,584,473,082,000 distinct deals with 40 cards.",
    it: "<b>Contare per valore.</b> I semi non contano: una configurazione è solo la posizione dei dodici assi, due e tre. Ci sono 5.586.853.480 modi di collocarli, per 34.650 modi di ordinarne i valori. Con 40 carte si ottengono così 193.584.473.082.000 configurazioni distinte.",
  },
  "home.how.engine": {
    en: "<b>A fast engine, checked.</b> It jumps from one ace, two or three to the next instead of playing every zero, and matches a plain card-by-card simulator on 250,006 test deals.",
    it: "<b>Un motore veloce, verificato.</b> Salta da un asso, due o tre al successivo invece di giocare ogni zero, e coincide con un semplice simulatore carta per carta su 250.006 configurazioni di prova.",
  },
  "home.how.gpu": {
    en: "<b>One GPU, 19 hours.</b> Anna’s RTX 5090 played 2.8 billion games a second, in 4,096 chunks. Thank you, Anna!",
    it: "<b>Una GPU, 19 ore.</b> La RTX 5090 di Anna ha giocato 2,8 miliardi di partite al secondo, in 4.096 blocchi. Grazie, Anna!",
  },
  "home.how.loops": {
    en: "<b>Loops caught exactly.</b> A game that comes back to a position it has already seen repeats forever. The engine checks for that exactly: no game counts as infinite just for being long.",
    it: "<b>Cicli rilevati con esattezza.</b> Una partita che torna in una posizione già vista si ripete per sempre. Il motore lo controlla in modo esatto: nessuna partita è considerata infinita solo perché lunga.",
  },
  "home.how.back": {
    en: (a, f) => `<b>Checked backward.</b> Playing backward from each orbit lists every deal that leads into it${a.inf
      ? `: the same ${f.num(a.inf)} deals the search found` : ""}.`,
    it: (a, f) => `<b>Verificato all’indietro.</b> Giocando all’indietro da ogni orbita si trovano tutte le configurazioni che vi portano${a.inf
      ? `: sono le stesse ${f.num(a.inf)} trovate dalla ricerca` : ""}.`,
  },
  "home.nodata": {
    en: "No data: run <code>python3 -m cavacamisa.viz site</code> and open the generated <code>site/index.html</code>.",
    it: "Nessun dato: esegui <code>python3 -m cavacamisa.viz site</code> e apri il file generato <code>site/index.html</code>.",
  },
  "home.footer": { en: (a, f) => `Data generated ${f.date(a.date)}.`, it: (a, f) => `Dati generati ${f.art("il", f.date(a.date))}.` },
  // game.html, game.js: Replay
  "game.sec.deal": { en: "Starting deal", it: "Configurazione iniziale" },
  "game.deal.a": { en: "A’s 20 cards, from the top of the stack", it: "Le 20 carte di A, dalla cima del mazzetto" },
  "game.deal.b": { en: "B’s 20 cards, from the top of the stack", it: "Le 20 carte di B, dalla cima del mazzetto" },
  "game.deal.legend": {
    en: "0 = other cards · 1 = ace · 2 = two · 3 = three. You can also paste all 40 digits into the first box.",
    it: "0 = altre carte · 1 = asso · 2 = due · 3 = tre. Puoi anche incollare tutte le 40 cifre nel primo riquadro.",
  },
  "game.watch": { en: "Load deal", it: "Carica" },
  "game.random": { en: "Random deal", it: "Partita a caso" },
  "game.presets.aria": { en: "Example deals", it: "Partite di esempio" },
  "game.presets.head": { en: "Example deals…", it: "Partite di esempio…" },
  "game.preset": {
    en: (p, f) => (p.kind === "cycle" ? `Orbit ${p.n}${p.known ? "" : " (new)"}`
      : p.kind === "long" ? f.pl(p.steps, "card", "cards") : "2017 · Orbit 1"),
    it: (p, f) => (p.kind === "cycle" ? `Orbita ${p.n}${p.known ? "" : " (nuova)"}`
      : p.kind === "long" ? f.pl(p.steps, "carta", "carte") : "2017 · Orbita 1"),
  },
  "game.rule.h": { en: "Who loses", it: "Condizione di sconfitta" },
  "game.rule.empty": { en: "Out of cards", it: "Resta senza carte" },
  "game.rule.must": { en: "Can’t play", it: "Non può giocare" },
  "game.rule.note": {
    en: "The search uses the first rule: you lose as soon as your hand is empty. With the second, you lose only when you must play a card and have none.",
    it: "La ricerca usa la prima regola: perdi appena resti senza carte. Con la seconda, perdi solo quando devi giocare una carta e non ne hai.",
  },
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
  "game.cmp.close.title": { en: "Watch only this deal", it: "Guarda solo questa configurazione" },
  "game.lbl.this": { en: "This deal", it: "Questa configurazione" },
  "game.lbl.swap": { en: "After the swap", it: "Dopo lo scambio" },
  "game.lbl.other": { en: "The other deal", it: "L'altra configurazione" },
  "game.cmp.swap": {
    en: (a, f) => `differ by a swap of ${a.p0}'s ${f.ord(a.k0)} card (a ${a.v0}) and ${a.p1}'s ${f.ord(a.k1)} (a ${a.v1})`,
    it: (a, f) => `differiscono per lo scambio ${f.art("della", f.ord(a.k0))} carta di ${a.p0} (${+a.v0 === 0 ? "uno" : "un"} ${a.v0})
      con ${f.art("la", f.ord(a.k1))} di ${a.p1} (${+a.v1 === 0 ? "uno" : "un"} ${a.v1})`,
  },
  "game.cmp.diff": { en: (a, f) => `differ at ${f.pl(a.n, "position", "positions")}`, it: (a, f) => `differiscono in ${f.pl(a.n, "posizione", "posizioni")}` },
  "game.cmp.intro": {
    en: (a) => `The two deals ${a.what}. The table marks the affected cards with <span class="mark-dot"></span>. `,
    it: (a) => `Le due configurazioni ${a.what}. Sul tavolo, le carte interessate sono segnate con <span class="mark-dot"></span>. `,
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
  "game.st.ptricks": { en: "tricks per lap", it: "prese per giro" },
  "game.st.pcards": { en: "cards played per lap", it: "carte giocate per giro" },
  "game.st.basin": { en: "starting deals in its basin", it: "configurazioni iniziali nel bacino" },
  "game.st.cards": { en: "cards played", it: "carte giocate" },
  "game.st.tricks": { en: "completed tricks", it: "prese concluse" },
  "game.st.longest": { en: "cards in the longest trick", it: "carte nella presa più lunga" },
  "game.st.eval": { en: "model estimate at the start", it: "stima del modello all’inizio" },
  "game.ex.loop": {
    en: (a, f) => (a.mu ? `After ${f.pl(a.mu, "trick", "tricks")} the game enters the orbit: from then on the same tricks repeat forever.`
      : "The game is periodic from the start: the same tricks repeat forever.")
      + (a.swapped ? " A and B swap roles each lap, so the same position comes back after two laps." : ""),
    it: (a, f) => (a.mu ? `Dopo ${f.pl(a.mu, "presa", "prese")} la partita entra nell’orbita: da lì le stesse prese si ripetono all’infinito.`
      : "La partita è periodica fin dall’inizio: le stesse prese si ripetono all’infinito.")
      + (a.swapped ? " A e B si scambiano i ruoli a ogni giro, così la stessa posizione ritorna dopo due giri." : ""),
  },
  "game.link.basin": { en: (a) => `Explore orbit ${a.n} →`, it: (a) => `Esplora l’orbita ${a.n} →` },
  "game.ex.unknown": { en: " <b>This orbit is not in the list of known orbits.</b>", it: " <b>Quest'orbita non è nell'elenco delle orbite note.</b>" },
  "game.ex.finite": {
    en: (a) => `The game ends when ${a.loser} runs out of cards.`,
    it: (a) => `La partita finisce quando ${a.loser} resta senza carte.`,
  },
  "game.link.nearmiss": { en: "Swap two cards →", it: "Scambia due carte →" },
  "game.ident.orbit": { en: (a) => `Orbit ${a.n}${a.known ? "" : " (new)"}`, it: (a) => `Orbita ${a.n}${a.known ? "" : " (nuova)"}` },
  "game.ident.must": { en: "rule: can’t play loses", it: "regola: perde chi non può giocare" },
  "game.table.aria": { en: "The table", it: "Il tavolo" },
  "game.toplay": { en: "to play", it: "di turno" },
  "game.count": { en: (a, f) => f.pl(a.n, "card", "cards"), it: (a, f) => f.pl(a.n, "carta", "carte") },
  "game.pile.empty": { en: "empty pile", it: "nessuna carta in tavola" },
  "game.owes": { en: (a, f) => `${a.p} owes <b>${f.pl(a.n, "card", "cards")}</b>`, it: (a, f) => `${a.p} deve pagare <b>${f.pl(a.n, "carta", "carte")}</b>` },
  "game.dial": { en: (a, f) => `Lap ${f.num(a.n)}`, it: (a, f) => `Giro ${f.num(a.n)}` },
  "game.loop.detail": {
    en: (a, f) => `${f.pl(a.cards, "card", "cards")} · ${f.pl(a.tricks, "trick", "tricks")} per lap`,
    it: (a, f) => `${f.pl(a.cards, "carta", "carte")} · ${f.pl(a.tricks, "presa", "prese")} per giro`,
  },
  "game.finite.detail": {
    en: (a, f) => `${f.pl(a.tricks, "trick", "tricks")} · ${a.p} wins`,
    it: (a, f) => `${f.pl(a.tricks, "presa", "prese")} · vince ${a.p}`,
  },
  "game.info.loop": { en: "Model estimate · Nobody wins this game", it: "Stima del modello · Nessun vincitore" },
  "game.lap.start": { en: "Skip to loop →", it: "Vai al ciclo →" },
  "game.lap.jump": { en: "Skip to next lap →", it: "Giro seguente →" },
  "game.lap.flip": {
    en: "Same cards, opposite players. A and B have swapped hands and roles.",
    it: "Stesse carte, giocatori invertiti. A e B si sono scambiati mani e ruoli.",
  },
  "game.lap.same": {
    en: "Both hands and the player to move match the start of the loop. It repeats forever.",
    it: "Le mani e il turno sono identici a quelli di inizio ciclo. La partita si ripete per sempre.",
  },
  "game.info.eval": { en: "Model estimate", it: "Stima del modello" },
  "game.info.text": {
    en: `<p>Who usually wins with hands like these, according to a model that looks only at a few features of the hands,
      such as how many aces, twos and threes each player holds. It can’t see the order of the cards, which is what decides
      the game, so it can be wrong: in an infinite game nobody ever wins. More under “Prediction model”.</p>`,
    it: `<p>Chi vince di solito con mani come queste, secondo un modello che guarda solo alcune caratteristiche delle mani,
      come quanti assi, due e tre ha ciascun giocatore. Non vede l’ordine delle carte, che è ciò che decide la partita,
      quindi può sbagliare: in una partita infinita non vince mai nessuno. Più dettagli in «Modello di previsione».</p>`,
  },
  "game.rules.table": {
    en: "<p>On the table, the outline marks the next card, and the cards won in a trick go to the right, under the winner’s stack.</p>",
    it: "<p>Sul tavolo, il bordo evidenzia la prossima carta e le carte vinte in una presa vanno a destra, in fondo al mazzetto di chi le ha prese.</p>",
  },
  "game.model.text": {
    en: (a, f) => `<p>The bar on the table estimates, at the start of each trick, the chance that A wins. With
      <b>aces, twos, threes</b> the model sees only how many aces, twos and threes each player holds; it was fitted on the
      winners of ${a.games === 1e9 ? "a billion" : f.num(a.games)} random deals.${a.positions ? ` With <b>+ density</b> it also
      sees how many cards each player holds and how close together their aces, twos and threes are; it was fitted on
      ${f.num(a.positions)} positions from random games.` : ""}</p>
      <p>The model doesn’t know the order of the cards, and the order is what decides the game: it tells who usually wins
      with hands like these, not who wins this one. So it can be far off, and in an infinite game, where nobody ever wins,
      it is always wrong. Watching the bar as the game goes on shows how much the order matters.</p>`,
    it: (a, f) => `<p>La barra sul tavolo stima, all’inizio di ogni presa, la probabilità che vinca A. Con
      <b>assi, due, tre</b> il modello vede solo quanti assi, due e tre ha ciascun giocatore; è stimato sui vincitori di
      ${a.games === 1e9 ? "un miliardo di" : f.num(a.games)} configurazioni a caso.${a.positions ? ` Con <b>+ densità</b> vede anche
      quante carte ha ciascuno e quanto sono ravvicinati assi, due e tre; è stimato su ${f.num(a.positions)} posizioni di
      partite a caso.` : ""}</p>
      <p>Il modello non conosce l’ordine delle carte, ed è l’ordine a decidere la partita: dice chi vince di solito con mani
      come queste, non chi vince questa. Per questo può sbagliare di molto, e in una partita infinita, dove non vince mai
      nessuno, sbaglia sempre. Guardare la barra mentre la partita va avanti mostra quanto conta l’ordine.</p>`,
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
  "game.sec.model": { en: "Prediction model", it: "Modello di previsione" },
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
  "basin.intro": {
    en: (a, f) => `${f.num(a.inf)} infinite games. <strong>${a.k} loops.</strong>`,
    it: (a, f) => `${f.num(a.inf)} partite infinite. <strong>${a.k} cicli.</strong>`,
  },
  "basin.intro2": {
    en: "Different deals can lead to the same loop. Pick an <b>orbit</b> and follow the branches inwards. Once you reach the ring, the same tricks repeat forever.",
    it: "Partite diverse possono entrare nello stesso ciclo. Scegli un’<b>orbita</b> e segui i rami verso il centro. Sull’anello le stesse prese si ripetono per sempre.",
  },
  "basin.pick.h": { en: "Explore the orbits", it: "Esplora le orbite" },
  "basin.s.tricks": { en: "Tricks per lap", it: "Prese per giro" },
  "basin.s.cards": { en: "Cards played per lap", it: "Carte giocate per giro" },
  "basin.s.deals": { en: "Starting deals", it: "Configurazioni iniziali" },
  "basin.s.reached": { en: "Reachable positions", it: "Posizioni raggiungibili" },
  "basin.o.swap": {
    en: "A and B swap roles every lap. The full state repeats after two laps.",
    it: "A e B si scambiano i ruoli a ogni giro. Lo stato completo si ripete dopo due giri.",
  },
  "basin.o.same": { en: "Every lap ends in exactly the position it started from.", it: "Ogni giro torna esattamente alla posizione di partenza." },
  "basin.how.h": { en: "How to read the constellation", it: "Come leggere la costellazione" },
  "basin.zoom.mouse": { en: "Scroll to zoom, drag to move.", it: "Rotella per lo zoom, trascina per spostarti." },
  "basin.zoom.touch": { en: "Use two fingers to move and zoom.", it: "Usa due dita per spostarti e regolare lo zoom." },
  "basin.zoom.in": { en: "Zoom in", it: "Ingrandisci" },
  "basin.zoom.out": { en: "Zoom out", it: "Riduci" },
  "basin.b.h": { en: "The basin of attraction", it: "Il bacino di attrazione" },
  "basin.b.on": { en: (a, f) => `${f.num(a.n)} reachable`, it: (a, f) => `${f.num(a.n)} raggiungibili` },
  "basin.b.off": { en: (a, f) => `${f.num(a.n)} unreachable`, it: (a, f) => `${f.num(a.n)} non raggiungibili` },
  "basin.b.text": {
    en: (a, f) => `The basin holds ${f.pl(a.total, "position", "positions")}, ${f.num(a.P)} of them on the orbit. Only ${f.num(a.reached)}
      can be reached from valid starting deals: the others lead into the orbit too, but no starting deal leads to them.`,
    it: (a, f) => `Il bacino conta ${f.pl(a.total, "posizione", "posizioni")}, di cui ${f.num(a.P)} sull’orbita. Solo ${f.num(a.reached)}
      sono raggiungibili da configurazioni iniziali valide: anche le altre portano all’orbita, ma nessuna configurazione iniziale ci arriva.`,
  },
  "basin.only.note": {
    en: "Shows only the positions a game can reach from a starting deal of 20 cards each.",
    it: "Mostra soltanto le posizioni che una partita può raggiungere partendo da 20 carte a testa.",
  },
  "basin.cat.h": {
    en: (a, f) => (a.k === 1 ? "The orbit" : `Compare the ${f.num(a.k)} orbits`),
    it: (a, f) => (a.k === 1 ? "L’orbita" : `Confronta le ${f.num(a.k)} orbite`),
  },
  "basin.cat.th.orbit": { en: "Orbit", it: "Orbita" },
  "basin.cat.th.pcards": { en: "Period (cards)", it: "Periodo (carte)" },
  "basin.cat.th.ptricks": { en: "Period (tricks)", it: "Periodo (prese)" },
  "basin.cat.th.swap": { en: "A ↔ B each lap", it: "A ↔ B a ogni giro" },
  "basin.cat.th.deals": { en: "Infinite deals", it: "Configurazioni infinite" },
  "basin.cat.th.states": { en: "Positions in the constellation", it: "Posizioni nella costellazione" },
  "basin.cat.th.far": { en: "Farthest (tricks)", it: "Distanza max. (prese)" },
  "basin.cat.pick": { en: "Draw its constellation", it: "Disegna la sua costellazione" },
  "basin.cat.new": { en: "new", it: "nuova" },
  "basin.cat.yes": { en: "yes", it: "sì" },
  "basin.cat.no": { en: "no", it: "no" },
  "basin.cat.watch": { en: "watch one →", it: "guardane una →" },
  "basin.cat.note": {
    en: (a, f) => (a.done
      ? `That’s all of them: the search played every deal and found exactly these ${f.pl(a.deals, "deal", "deals")}
      in ${f.pl(a.cycles, "orbit", "orbits")}. Playing backward from each orbit finds the same deals, and they loop under the other
      end rule too. Click a row to draw its constellation.`
      : `${f.pl(a.deals, "infinite deal", "infinite deals")} in ${f.pl(a.cycles, "orbit", "orbits")} so far. Each orbit’s count is exact:
      playing backward from it finds every deal that reaches it.`),
    it: (a, f) => (a.done
      ? `Sono tutte: la ricerca ha giocato ogni configurazione e ha trovato esattamente queste ${f.pl(a.deals, "configurazione", "configurazioni")}
      in ${f.pl(a.cycles, "orbita", "orbite")}. Giocando all’indietro da ogni orbita si ritrovano le stesse, e sono infinite anche
      con l’altra regola di fine partita. Scegli una riga per disegnarne la costellazione.`
      : `${f.pl(a.deals, "configurazione infinita", "configurazioni infinite")} in ${f.pl(a.cycles, "orbita", "orbite")} finora. Il totale di ogni
      orbita è esatto: giocando all’indietro si trovano tutte le configurazioni che la raggiungono.`),
  },
  "basin.cat.noterun": {
    en: (a, f) => ` The search has covered ${f.dec(a.pct, 2)}% of all deals; more orbits may turn up.`,
    it: (a, f) => ` La ricerca ha coperto ${f.art("il", f.dec(a.pct, 2))}% delle configurazioni: potrebbero emergere altre orbite.`,
  },
  "basin.find.ph": { en: "Search: digits of a deal, or paste all 40", it: "Cerca: cifre di una configurazione, o incollale tutte e 40" },
  "basin.find.aria": { en: "Find a deal", it: "Cerca una configurazione" },
  "basin.svg.aria": {
    en: "The constellation of the orbit, drawn as trees around a ring",
    it: "La costellazione dell'orbita, disegnata come alberi attorno a un anello",
  },
  "basin.ramp": { en: "number of cards held by the leader <i></i>", it: "numero di carte di chi è di mano <i></i>" },
  "basin.key.deal": { en: "starting deal (20 cards each)", it: "configurazione iniziale (20 carte a testa)" },
  "basin.key.orbit": { en: "orbit · clockwise", it: "orbita · senso orario" },
  "basin.only": { en: "Only reachable positions", it: "Solo posizioni raggiungibili" },
  "basin.reset": { en: "Reset view", it: "Ripristina la vista" },
  "basin.reach.h": { en: "How do games reach the orbit?", it: "Come si raggiunge l’orbita?" },
  "basin.reach.note": {
    en: (a, f) => {
      const w = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][a.far] || f.num(a.far);
      return a.far === 0 ? `All ${f.num(a.n)} starting deals are on the orbit already.`
        : `The ${f.num(a.n)} starting deals reach the orbit within ${w} ${a.far === 1 ? "trick" : "tricks"}.`;
    },
    it: (a, f) => {
      const w = ["", "una", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci"][a.far] || f.num(a.far);
      return a.far === 0 ? `Le ${f.num(a.n)} configurazioni iniziali sono già tutte sull’orbita.`
        : `Le ${f.num(a.n)} configurazioni iniziali raggiungono l’orbita entro ${w} ${a.far === 1 ? "presa" : "prese"}.`;
    },
  },
  "basin.chips.aria": { en: "Show the deals", it: "Mostra le configurazioni" },
  "basin.chip.all": { en: (a, f) => `All (${f.num(a.n)})`, it: (a, f) => `Tutte (${f.num(a.n)})` },
  "basin.chip.on": { en: (a, f) => `On the orbit (${f.num(a.n)})`, it: (a, f) => `Sull’orbita (${f.num(a.n)})` },
  "basin.chip.away": {
    en: (a, f) => `${f.pl(a.d, "trick", "tricks")} away (${f.num(a.n)})`,
    it: (a, f) => `A ${f.pl(a.d, "presa", "prese")} (${f.num(a.n)})`,
  },
  "basin.more": { en: (a, f) => `Show all ${f.num(a.n)} deals`, it: (a, f) => `Mostra tutte le ${f.num(a.n)} configurazioni` },
  "basin.none": { en: "No deal of this orbit matches.", it: "Nessuna configurazione di quest’orbita corrisponde." },
  "basin.play": { en: "Watch the game", it: "Guarda la partita" },
  "basin.nod3": {
    en: "<p>D3 is missing: run <code>make vendor</code>, then <code>python3 -m cavacamisa.viz site</code>.</p>",
    it: "<p>Manca D3: esegui <code>make vendor</code> e poi <code>python3 -m cavacamisa.viz site</code>.</p>",
  },
  "basin.nodata": {
    en: "<p>No data: run <code>python3 -m cavacamisa.viz site</code> and open the generated <code>site/basin.html</code>.</p>",
    it: "<p>Nessun dato: esegui <code>python3 -m cavacamisa.viz site</code> e apri il file generato <code>site/basin.html</code>.</p>",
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
  "basin.about.p2": {
    en: `Each dot is a position at the start of a trick: both hands, in order. Each step inward plays one trick.
      On the ring, play goes clockwise forever.`,
    it: `Ogni punto è una posizione all’inizio di una presa: le due mani, carta per carta. Ogni passo verso l’interno è una presa.
      Sull’anello, la partita gira in senso orario per sempre.`,
  },
  "basin.about.p3": {
    en: `Outlined dots are <b>starting deals</b>, 20 cards each. Colour shows how many cards the leader holds.
      Select a dot to trace its way into the orbit.`,
    it: `I punti con il bordo sono <b>configurazioni iniziali</b>, 20 carte a testa. Il colore indica quante carte ha chi è di mano.
      Seleziona un punto per seguirne il percorso fino all’orbita.`,
  },
  "basin.about.new": {
    en: (a) => `<b>New orbit.</b> ${a.swaps ? "A swap of two cards in a known infinite deal led to this orbit."
      : "The exhaustive search found this orbit."} Its number is provisional.`,
    it: (a) => `<b>Nuova orbita.</b> ${a.swaps ? "È emersa scambiando due carte in una configurazione infinita già nota."
      : "È emersa dalla ricerca esaustiva."} Il numero è provvisorio.`,
  },
  "basin.about.warn": {
    en: (a) => `<b>Warning</b>: the summary lists ${a.n} deals for this orbit.`,
    it: (a) => `<b>Attenzione</b>: il riepilogo indica ${a.n} configurazioni per quest'orbita.`,
  },
  "basin.where": {
    en: (a, f) => (a.on ? `on the orbit (position ${a.i} of ${a.P})` : `${f.pl(a.dist, "trick", "tricks")} from the orbit`),
    it: (a, f) => (a.on ? `sull'orbita (posizione ${a.i} di ${a.P})` : `a ${f.pl(a.dist, "presa", "prese")} dall'orbita`),
  },
  "basin.up": {
    en: (a, f) => (a.kind === "orbit" ? (a.v ? `${f.pl(a.v, "deal joins", "deals join")} the orbit here` : "no deal joins the orbit here")
      : a.kind === "deal" ? (a.v ? `${f.pl(a.v, "other deal passes", "other deals pass")} through here` : "no other deal passes through here")
        : a.v ? `${f.pl(a.v, "deal passes", "deals pass")} through here` : "no game ever reaches this position"),
    it: (a, f) => (a.kind === "orbit" ? (a.v ? `da ${f.pl(a.v, "configurazione si entra", "configurazioni si entra")} in orbita in questo punto` : "nessuna partita entra in orbita in questo punto")
      : a.kind === "deal" ? (a.v ? `${a.v === 1 ? "un’altra partita passa" : `altre ${f.num(a.v)} partite passano`} da qui` : "nessun’altra partita passa da qui")
        : a.v ? `${f.pl(a.v, "partita passa", "partite passano")} da qui` : "nessuna partita con 20 carte a testa passa da qui"),
  },
  "basin.hand": {
    en: (a, f) => (a.deal ? `${a.p} · 20 cards` : `${a.lead ? "leads" : "follows"} · ${f.num(a.n)}`),
    it: (a, f) => (a.deal ? `${a.p} · 20 carte` : `${a.lead ? "di mano" : "risponde"} · ${f.num(a.n)}`),
  },
  "basin.bars.on": { en: "on the orbit", it: "sull'orbita" },
  "basin.bars.away": { en: (a, f) => `${f.pl(a.d, "trick", "tricks")} away`, it: (a, f) => `a ${f.pl(a.d, "presa", "prese")}` },
  "basin.deal.title": { en: "Select this deal", it: "Seleziona questa configurazione" },
  "basin.deal.on": { en: "on the orbit", it: "sull'orbita" },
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
  "basin.sel.deal": { en: "Infinite deal", it: "Configurazione infinita" },
  "basin.sel.pos": { en: "Position", it: "Posizione" },
  "basin.clear": { en: "clear ✕", it: "chiudi ✕" },
  "basin.clear.title": { en: "Clear the selection (Esc)", it: "Togli la selezione (Esc)" },
  "basin.tip": { en: (a) => `${a.deal ? "Deal · " : ""}${a.where}`, it: (a) => `${a.deal ? "Configurazione · " : ""}${a.where}` },
  "basin.tip.f": { en: (a) => `${a.up} · click to select`, it: (a) => `${a.up} · clicca per selezionare` },
  "basin.finite": {
    en: (a, f) => `That deal is finite: ${a.p} wins after ${f.pl(a.steps, "card", "cards")}. <a href="${a.href}">Watch it →</a>`,
    it: (a, f) => `Vince ${a.p} dopo ${f.pl(a.steps, "carta giocata", "carte giocate")}. <a href="${a.href}">Guarda la partita →</a>`,
  },
  "basin.notdata": {
    en: "That deal is infinite, but its orbit is not in the data (rerun <code>python3 -m cavacamisa.viz site</code>).",
    it: "Questa configurazione è infinita, ma la sua orbita non è nei dati (riesegui <code>python3 -m cavacamisa.viz site</code>).",
  },
  "basin.found": {
    en: (a) => `That deal is in the constellation of orbit ${a.n}.`,
    it: (a) => `Questa configurazione è nella costellazione dell'orbita ${a.n}.`,
  },
  // nearmiss.html, nearmiss.js: Card swaps
  "nm.find.ph": { en: "Paste a deal", it: "Incolla 40 cifre" },
  "nm.find.aria": { en: "Starting deal for the swap analysis", it: "Configurazione iniziale da analizzare" },
  "nm.find": { en: "Show swaps", it: "Mostra gli scambi" },
  "nm.question": { en: "Can one swap break the loop?", it: "Basta uno scambio per spezzare il ciclo?" },
  "nm.answer": {
    en: (a, f) => `<b>${f.num(a.pct, 2)}%</b> of swaps between different card values turn an infinite game into a finite one. Try it on our first infinite deal by swapping A’s first and seventh cards.`,
    it: (a, f) => `Il <b>${f.num(a.pct, 2)}%</b> degli scambi tra carte di valore diverso rende finita una partita infinita. Prova a scambiare la prima e la settima carta di A nella partita infinita del 2017.`,
  },
  "nm.before": { en: "Before · ∞", it: "Prima · ∞" },
  "nm.after": { en: (a) => `After · ${a.n} cards`, it: (a) => `Dopo · ${a.n} carte` },
  "nm.example": { en: "Compare the two games →", it: "Confronta le due partite →" },
  "nm.intro": {
    en: "Each dot below is an infinite deal. A line joins two deals if swapping two cards turns one into the other.",
    it: "Ogni punto rappresenta una configurazione infinita. Una linea unisce due configurazioni se basta uno scambio per passare dall’una all’altra.",
  },
  "nm.intro.note": {
    en: "Pick a dot to try all 384 swaps between cards of different values.",
    it: "Scegli un punto per provare tutti i 384 scambi tra carte di valore diverso.",
  },
  "nm.leg.deal": { en: "an infinite deal", it: "una configurazione infinita" },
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
    en: '<p class="note">No data: run <code>python3 -m cavacamisa.viz site</code> and open the generated <code>site/nearmiss.html</code>.</p>',
    it: '<p class="note">Nessun dato: esegui <code>python3 -m cavacamisa.viz site</code> e apri il file generato <code>site/nearmiss.html</code>.</p>',
  },
  "nm.badaddr": {
    en: "Not a valid deal in the address: showing every infinite deal instead.",
    it: "L'indirizzo non contiene una configurazione valida: ecco invece tutte le configurazioni infinite.",
  },
  "nm.title.deal": { en: "Swaps for this deal", it: "Scambi per questa configurazione" },
  "nm.orbits": {
    en: (a) => `${a.k === 1 ? "Orbit" : "Orbits"} ${a.list}`,
    it: (a) => `${a.k === 1 ? "Orbita" : "Orbite"} ${a.list}`,
  },
  "nm.orbit": { en: (a) => `orbit ${a.n}`, it: (a) => `orbita ${a.n}` },
  "nm.group.title": {
    en: (a, f) => `${a.orbits} · ${f.pl(a.deals, "deal", "deals")}`
      + (a.shape === "single" ? "" : ` in ${f.pl(a.comps, ...{ triangle: ["triangle", "triangles"], chain: ["chain", "chains"] }[a.shape] || ["group", "groups"])}`),
    it: (a, f) => `${a.orbits} · ${f.pl(a.deals, "configurazione", "configurazioni")}`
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
      return `In ogni ${name}, le ${NUM[a.size] || a.size} configurazioni differiscono solo in ${NUM[a.npos] || a.npos} posizion${a.npos === 1 ? "e" : "i"}.
        Le carte in gioco sono ${a.values}. ${a.size === a.ways ? `Tutti i ${a.ways} ordini possibili danno una partita infinita` : `${a.size} ordini su ${a.ways} danno una partita infinita`}.`;
    },
  },
  "nm.group.chain": { en: " Each deal is one swap from the next.", it: " Ogni configurazione è a uno scambio dalla successiva." },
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
  "nm.dot.aria": { en: (a) => `Orbit ${a.n} deal ${a.deal}: its swaps`, it: (a) => `Orbita ${a.n}, configurazione ${a.deal}: i suoi scambi` },
  "nm.stats.h": { en: "Swaps across the catalog", it: "Gli scambi nel catalogo" },
  "nm.stats.deals": {
    en: (a, f) => `infinite deals, ${f.pl(a.k, "orbit", "orbits")}`,
    it: (a, f) => `configurazioni infinite, ${f.pl(a.k, "orbita", "orbite")}`,
  },
  "nm.stats.swaps": { en: "swaps between different values", it: "scambi tra valori diversi" },
  "nm.stats.inf": { en: "swaps yielding infinite games", it: "scambi che danno partite infinite" },
  "nm.stats.other": { en: "swaps that change the orbit", it: "scambi che cambiano l’orbita" },
  "nm.stats.note": {
    en: (a, f) => `We count each swap from its starting deal, so a link between two infinite deals counts in both directions.${a.inf ? `
      <b>${f.num(a.inf)} of ${f.num(a.swaps)} swaps (${f.num(a.pct, 2)}%)</b> yield another infinite game.` : ""}`,
    it: (a, f) => `Contiamo gli scambi a partire da ogni configurazione. Un collegamento tra due configurazioni infinite conta quindi in entrambe le direzioni.${a.inf ? `
      <b>${f.num(a.inf)} scambi su ${f.num(a.swaps)} (${f.num(a.pct, 2)}%)</b> danno un’altra partita infinita.` : ""}`,
  },
  "nm.tip.map.t": { en: (a) => `Infinite deal · orbit ${a.n}`, it: (a) => `Configurazione infinita · orbita ${a.n}` },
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
  "nm.foot.median": { en: (a, f) => `▼ random deals: median ${f.num(a.m)}`, it: (a, f) => `▼ partite a caso: mediana ${f.num(a.m)}` },
  "nm.side.inf.h": { en: (a) => `Infinite deal${a.n ? ` · orbit ${a.n}` : ""}`, it: (a) => `Configurazione infinita${a.n ? ` · orbita ${a.n}` : ""}` },
  "nm.side.inf": {
    en: (a, f) => `${a.mu ? `After ${f.pl(a.mu, "trick", "tricks")}, play repeats` : "Play repeats from the start"} every ${f.pl(a.period, "card", "cards")}${
      a.n ? ` (orbit ${a.n})` : " (uncataloged orbit)"}.`,
    it: (a, f) => `${a.mu ? `Dopo ${f.pl(a.mu, "presa", "prese")}, la partita si ripete` : "La partita si ripete fin dall’inizio"} ogni ${f.pl(a.period, "carta", "carte")}${
      a.n ? ` (orbita ${a.n})` : " (orbita fuori catalogo)"}.`,
  },
  "nm.side.fin.h": { en: "Finite deal", it: "Configurazione finita" },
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
  "st.question": { en: "How long can a game last?", it: "Quanto può durare una partita?" },
  "st.threshold": { en: "Cards played", it: "Carte giocate" },
  "st.drag": { en: "Drag to explore", it: "Trascina il cursore" },
  "st.running": {
    en: (a, f) => `After ${f.pl(a.n, "card", "cards")}, <b>${f.num(a.pct, 1)}%</b> of games are still going.`,
    it: (a, f) => `Dopo ${f.pl(a.n, "carta", "carte")}, <b>${f.art("il", f.num(a.pct, 1))}%</b> delle partite è ancora in corso.`,
  },
  "st.h": { en: "Cavacamisa in numbers", it: "Cavacamisa in numeri" },
  "st.jump.aria": { en: "Sections", it: "Sezioni" },
  "st.jump.len": { en: "Length", it: "Durata" },
  "st.jump.top": { en: "Longest games", it: "Partite più lunghe" },
  "st.jump.hands": { en: "Starting hands", it: "Mani iniziali" },
  "st.jump.worth": { en: "Card worth", it: "Valore delle carte" },
  "st.heat.h": { en: "How much does the starting hand matter?", it: "Quanto conta la mano iniziale?" },
  "st.by": { en: "Group by", it: "Raggruppa per" },
  "st.by.aria": { en: "Card value used to group A’s hands", it: "Valore della carta usato per raggruppare le mani di A" },
  "st.by1": { en: "aces", it: "assi" },
  "st.by2": { en: "twos", it: "due" },
  "st.by3": { en: "threes", it: "tre" },
  "st.pick": {
    en: (a) => `${["", "Aces", "Twos", "Threes"][a.by] || a.by} in A’s hand:`,
    it: (a) => `${["", "Assi", "Due", "Tre"][a.by] || a.by} nella mano di A:`,
  },
  "st.read.hint": { en: "Tap a square to read its hand.", it: "Tocca una casella per leggerne la mano." },
  "st.metric.aria": { en: "Colour by", it: "Colora per" },
  "st.metric.p": { en: "Who wins", it: "Chi vince" },
  "st.metric.len": { en: "Mean length", it: "Durata media" },
  "st.worth.h": { en: "How much is an ace worth?", it: "Quanto vale un asso?" },
  "st.measure": { en: "Measure A’s hand by", it: "Misura della mano di A" },
  "st.measure.value": { en: "Estimated value", it: "Valore stimato" },
  "st.measure.count": { en: "Aces + twos + threes", it: "Assi + due + tre" },
  "st.worth.aria": {
    en: "A’s win rate for each of 125 starting hand types, plotted against the estimated value or count of its aces, twos and threes",
    it: "Frequenza di vittoria di A per 125 tipi di mano iniziale, in funzione del valore stimato o del numero di assi, due e tre",
  },
  "st.len.h": { en: "Game lengths", it: "Durata delle partite" },
  "st.count": { en: "Measure in", it: "Misura in" },
  "st.unit.aria": { en: "Length in", it: "Durata in" },
  "st.unit.cards": { en: "Cards played", it: "Carte giocate" },
  "st.unit.tricks": { en: "Tricks", it: "Prese" },
  "st.dist.h": { en: "Distribution", it: "Distribuzione" },
  "st.dist.sub": { en: "Share of games of each length.", it: "Percentuale di partite per ogni durata." },
  "st.dist.short": {
    en: (a, f) => `The shortest last ${f.pl(a.min, "card", "cards")}, and ${f.num(a.zero)} deals end before anyone takes a trick.`,
    it: (a, f) => `Le più brevi durano ${f.pl(a.min, "carta", "carte")}, e ${f.num(a.zero)} configurazioni finiscono prima che qualcuno faccia una presa.`,
  },
  "st.dist.aria": { en: "Distribution of game lengths", it: "Distribuzione della durata delle partite" },
  "st.tail.h": { en: "How rare are long games?", it: "Quanto sono rare le partite lunghe?" },
  "st.tail.sub": {
    en: (a, f) => `The line shows how many games are still going, as a fraction of all games. Beyond about ${f.num(a.lo)} ${a.unit}, it’s nearly straight on this log scale. That’s where we estimate the halving time.`,
    it: (a, f) => `La curva mostra la quota di partite ancora in corso. Dopo circa ${f.num(a.lo)} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit} è quasi una retta in scala logaritmica. Da questo tratto stimiamo il tempo di dimezzamento.`,
  },
  "st.f.median": { en: "Half of all games end within", it: "Metà delle partite finisce entro" },
  "st.f.p99": { en: "99% end within", it: "Il 99% entro" },
  "st.f.half": { en: "Half the remaining games end in about", it: "Le partite rimaste si dimezzano in circa" },
  "st.f.v": {
    en: (a, f) => `${f.num(a.n, a.d)} <small>${a.unit}</small>`,
    it: (a, f) => `${f.num(a.n, a.d)} <small>${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit}</small>`,
  },
  "st.far.h": { en: "And the longest game?", it: "E la partita più lunga?" },
  "st.tail.aria": {
    en: "Share of games lasting at least n, log scale, with the exponential fit",
    it: "Quota di partite che durano almeno n, in scala logaritmica, con il modello esponenziale",
  },
  "st.nod3": {
    en: "D3 is missing: run <code>make vendor</code>, then <code>python3 -m cavacamisa.viz site</code>.",
    it: "Manca D3: esegui <code>make vendor</code> e poi <code>python3 -m cavacamisa.viz site</code>.",
  },
  "st.nodata": {
    en: "No data: this page needs the random-deal sample (<code>./cvc_sample … --out=runs/random</code>), then "
      + "<code>python3 -m cavacamisa.viz site</code> (not with <code>--known-only</code>).",
    it: "Nessun dato: questa pagina ha bisogno del campione di partite a caso (<code>./cvc_sample … --out=runs/random</code>), poi "
      + "<code>python3 -m cavacamisa.viz site</code> (non con <code>--known-only</code>).",
  },
  // "A: two aces, one two, no threes · B: two aces, three twos, all four threes"
  "st.hand": {
    en: (a) => {
      const C = [null, ["ace", "aces"], ["two", "twos"], ["three", "threes"]];
      const one = (k, v) => `${["no", "one", "two", "three", "all four"][k]} ${C[v][k === 1 ? 0 : 1]}`;
      return `A: ${one(a.a1, 1)}, ${one(a.a2, 2)}, ${one(a.a3, 3)} · B: ${one(4 - a.a1, 1)}, ${one(4 - a.a2, 2)}, ${one(4 - a.a3, 3)}`;
    },
    it: (a) => {
      const C = [null, ["asso", "assi"], ["due", "due"], ["tre", "tre"]];
      const one = (k, v) => `${k} ${C[v][k === 1 ? 0 : 1]}`;
      return `A: ${one(a.a1, 1)}, ${one(a.a2, 2)}, ${one(a.a3, 3)} · B: ${one(4 - a.a1, 1)}, ${one(4 - a.a2, 2)}, ${one(4 - a.a3, 3)}`;
    },
  },
  "st.tip.wins": {
    en: (a) => `A wins <b>${a.p}%</b> · model ${a.m}%`,
    it: (a) => `Vittorie di A <b>${a.p}%</b> · modello ${a.m}%`,
  },
  "st.tip.len": {
    en: (a, f) => `Mean length ${f.num(a.cards)} cards, ${f.num(a.tricks, 1)} tricks`,
    it: (a, f) => `Durata media ${f.num(a.cards)} carte, ${f.num(a.tricks, 1)} prese`,
  },
  "st.tip.games": {
    en: (a, f) => `${f.num(a.games)} games · ${f.sig(a.share, 2)}% of all deals`,
    it: (a, f) => `${f.num(a.games)} partite · ${f.sig(a.share, 2)}% di tutte le configurazioni`,
  },
  "st.intro.sample": {
    en: (a, f) => `<b>${f.num(a.games)} deals</b> sampled uniformly from all ${f.num(a.all)} possible deals.
      In these games, an empty hand loses.`,
    it: (a, f) => `<b>${f.num(a.games)} configurazioni</b> estratte uniformemente dalle ${f.num(a.all)} possibili.
      Perde chi resta senza carte.`,
  },
  "st.intro.run": {
    en: (a, f) => `Win rates and card values come from ${a.sample} The length charts use the <b>exhaustive search</b>${a.partial
      ? `, which has examined ${f.num(a.games)} deals so far (${f.dec(a.pct, 2)}% of the total)` : ` across all ${f.num(a.games)} deals`}.`,
    it: (a, f) => `Per stimare vittorie e valori delle carte usiamo ${a.sample} I grafici delle durate usano i dati della <b>ricerca esaustiva</b>${a.partial
      ? `, che finora ha esaminato ${f.num(a.games)} configurazioni (${f.dec(a.pct, 2)}% del totale)` : ` su tutte le ${f.num(a.games)} configurazioni`}.`,
  },
  "st.intro.done": {
    en: (a, f) => `Half of all games end within <b>${f.num(a.median)} cards</b>. The longest finite game lasted <b>${f.num(a.max)}</b>. Out of ${f.num(a.games)} deals, <strong>${f.num(a.inf)} never end.</strong>`,
    it: (a, f) => `Metà delle partite finisce entro <b>${f.num(a.median)} carte</b>. La più lunga tra quelle finite ne richiede <b>${f.num(a.max)}</b>. Su ${f.num(a.games)} configurazioni, <strong>${f.num(a.inf)} durano per sempre.</strong>`,
  },
  "st.fn": {
    en: (a, f) => `<b>* Estimates from ${a.games === 1e9 ? "a billion" : f.num(a.games)} random deals.</b> For starting hands and card values we used a sample. A wins ${f.num(a.pS, 3)}% of these games and ${f.num(a.pR, 4)}% of all games.`,
    it: (a, f) => `<b>* Stime su ${a.games === 1e9 ? "un miliardo di" : f.num(a.games)} configurazioni casuali.</b> Per le mani iniziali e il valore delle carte abbiamo usato un campione. A vince ${f.art("il", f.num(a.pS, 3))}% delle partite del campione e ${f.art("il", f.num(a.pR, 4))}% di tutte le partite.`,
  },
  "st.intro.all": { en: (a) => `The estimates on this page use ${a.sample}`, it: (a) => `Le stime in questa pagina si basano su ${a.sample}` },
  "st.t.won.k": { en: "First player wins", it: "Vittorie di chi inizia" },
  "st.t.won.exact": { en: "Going first is a slight handicap.", it: "Chi inizia è leggermente svantaggiato." },
  "st.t.won.s": {
    en: "Estimated from the random sample.",
    it: "Stima dal campione casuale.",
  },
  "st.t.median.k": {
    en: (a) => (a.partial ? "Median length so far" : "Median length"),
    it: (a) => (a.partial ? "Durata mediana finora" : "Durata mediana"),
  },
  "st.t.median.s": {
    en: (a, f) => `${f.num(a.meanC)} cards played on average.` + (a.partial ? ` The random sample’s median is ${f.num(a.sample)}.` : ""),
    it: (a, f) => `${f.num(a.meanC)} carte giocate in media.` + (a.partial ? ` Nel campione casuale la mediana è ${f.num(a.sample)}.` : ""),
  },
  "st.t.longest.k": {
    en: (a) => (a.partial ? "Longest finite game so far" : "Longest finite game"),
    it: (a) => (a.partial ? "Record di durata finora" : "Record di durata"),
  },
  "st.t.longest.s": {
    en: (a, f) => `${a.tricks ? `${f.pl(a.tricks, "trick", "tricks")} · ` : ""}${a.p} wins`,
    it: (a, f) => `${a.tricks ? `${f.pl(a.tricks, "presa", "prese")} · ` : ""}Vince ${a.p}`,
  },
  "st.t.sample.k": {
    en: (a) => `Longest game in the ${a.pow}-deal sample`,
    it: (a) => `Record del campione di ${a.pow} configurazioni`,
  },
  "st.t.sample.s": {
    en: (a) => `At about ${a.far} cards, the exponential fit projects one game this long or longer across all deals.`,
    it: (a) => `Attorno a ${a.far} carte, il modello esponenziale prevede in media una partita di almeno questa durata tra tutte le configurazioni.`,
  },
  "st.t.inf.k": { en: "Infinite games in the random sample", it: "Partite infinite nel campione casuale" },
  "st.t.inf.all": { en: "Infinite games", it: "Partite infinite" },
  "st.t.inf.alls": {
    en: (a, f) => `${f.pl(a.k, "distinct orbit", "distinct orbits")}.`,
    it: (a, f) => `${f.pl(a.k, "orbita distinta", "orbite distinte")}.`,
  },
  "st.t.inf.s": {
    en: (a, f) => `The catalog contains ${f.pl(a.inf, "infinite deal", "infinite deals")} across ${f.pl(a.k, "orbit", "orbits")}.`,
    it: (a, f) => `Il catalogo raccoglie ${f.pl(a.inf, "configurazione infinita", "configurazioni infinite")} in ${f.pl(a.k, "orbita", "orbite")}.`,
  },
  // the longest games (full search)
  "st.top.h": { en: "The longest games", it: "Le partite più lunghe" },
  "st.top.note": {
    en: (a) => `The ${a.k} longest finite games${a.partial ? " found so far" : " of all"}.`,
    it: (a) => `Le ${a.k} partite finite più lunghe${a.partial ? " trovate finora" : " in assoluto"}.`,
  },
  "st.rec.k": {
    en: (a) => (a.partial ? "The longest finite game so far" : "The longest finite game"),
    it: (a) => (a.partial ? "La partita finita più lunga finora" : "La partita finita più lunga"),
  },
  "st.top.merge": {
    en: (a, f) => `<b>${a.games} of the ${a.k} longest games${a.partial ? " found so far" : ""} end up as one game.</b> Within
      ${f.pl(a.within, "card", "cards")} they reach the same position (20 cards each), with ${f.num(a.steps)} cards still to play.`,
    it: (a, f) => `<b>${a.games} delle ${a.k} partite più lunghe${a.partial ? " trovate finora" : ""} confluiscono nella stessa partita.</b>
      Entro ${f.pl(a.within, "carta giocata", "carte giocate")} raggiungono una stessa configurazione (20 carte a testa), da cui restano
      ${f.num(a.steps)} carte da giocare.`,
  },
  "st.top.common": { en: "Watch the shared game →", it: "Guarda la partita comune →" },
  "st.top.list": {
    en: (a) => `The ${a.k} longest games${a.partial ? " so far" : ""}`,
    it: (a) => `Le ${a.k} partite più lunghe${a.partial ? " finora" : ""}`,
  },
  "st.top.cards": { en: "Cards", it: "Carte" },
  "st.top.tricks": { en: "Tricks", it: "Prese" },
  "st.top.winner": { en: "Winner", it: "Vince" },
  "st.top.deal": { en: "Deal (A | B)", it: "Configurazione (A | B)" },
  "st.top.joins": { en: "Converges after", it: "Converge dopo" },
  "st.top.after": { en: (a, f) => f.pl(a.n, "card", "cards"), it: (a, f) => f.pl(a.n, "carta", "carte") },
  "st.top.watch": { en: "watch →", it: "guarda →" },
  // endings: every game of 4096+ cards, grouped by the ending it shares (full search)
  "st.ends.h": { en: "Many games, few endings", it: "Tante partite, pochi finali" },
  "st.ends.lead": { en: "It isn’t only the record games that converge.", it: "La convergenza non riguarda soltanto le partite da record." },
  "st.ends.n.k": { en: (a, f) => `Games of ${f.num(a.min)} cards or more`, it: (a, f) => `Partite da almeno ${f.num(a.min)} carte` },
  "st.ends.k.k": { en: "Distinct endings", it: "Finali distinti" },
  "st.ends.within": {
    en: (a, f) => `Within just ${f.pl(a.within, "card", "cards")}, each one reaches the longest game with the same ending, then plays the
      same cards to the end.`,
    it: (a, f) => `Entro appena ${f.pl(a.within, "carta giocata", "carte giocate")}, ciascuna confluisce nella partita più lunga con lo stesso
      finale, e da lì ne gioca le stesse carte fino alla fine.`,
  },
  "st.ends.how.h": { en: "How to read the chart", it: "Come leggere il grafico" },
  "st.ends.how": {
    en: (a) => `${a.shown < a.k ? `Here are the ${a.shown} endings with the longest games` : "Here are all the endings"}, one per row,
      lined up by their last card: across, the cards still to play. On the left of each row, the length of its longest game; on the right,
      how many games share the ending. Each branch is one deal, from its first card; some meet another one on the way. The band widens
      with every deal that reaches the longest game. Point at a dot (or tap it) to follow its way; click (or tap again) to watch the game.`,
    it: (a) => `${a.shown < a.k ? `Ecco i ${a.shown} finali con le partite più lunghe` : "Ecco tutti i finali"}, uno per riga, allineati
      sull’ultima carta: in orizzontale, le carte ancora da giocare. A sinistra di ogni riga la durata della sua partita più lunga, a
      destra quante partite hanno quel finale. Ogni ramo è una configurazione iniziale e parte dalla sua prima carta; alcuni rami ne
      incontrano un altro lungo la strada. La fascia si allarga a ogni configurazione che raggiunge la partita più lunga. Passa su un
      punto (o toccalo) per seguirne il percorso; clicca (o tocca di nuovo) per guardare la partita.`,
  },
  "st.ends.x": {
    en: (a, f) => `Cards still to play (the chart stops ${f.num(a.lo)} before the end)`,
    it: (a, f) => `Carte ancora da giocare (il grafico si ferma ${f.num(a.lo)} carte prima della fine)`,
  },
  "st.ends.deals": { en: "games", it: "partite" },
  "st.ends.aria": {
    en: (a, f) => `${f.num(a.games)} long games with ${a.k} endings: the ${a.shown} with the longest games`,
    it: (a, f) => `${f.num(a.games)} partite lunghe con ${a.k} finali: i ${a.shown} con le partite più lunghe`,
  },
  "st.ends.leg.w": {
    en: "the longest game; the band widens with the deals that have reached it",
    it: "la partita più lunga; la fascia si allarga con le configurazioni che l’hanno raggiunta",
  },
  "st.ends.leg.dot": {
    en: "a deal, from its first card until it meets a longer one",
    it: "una configurazione, dalla prima carta finché non ne incontra una più lunga",
  },
  "st.ends.tip.game": { en: (a, f) => `${f.num(a.cards)} cards · ${a.p} wins`, it: (a, f) => `${f.num(a.cards)} carte · vince ${a.p}` },
  "st.ends.tip.src": { en: (a) => `The longest game with ending ${a.i}.`, it: (a) => `La partita più lunga con il finale ${a.i}.` },
  "st.ends.tip.on": {
    en: (a) => `Starts on the longest game with ending ${a.i}: its first position comes up there.`,
    it: (a) => `Parte già sulla partita più lunga con il finale ${a.i}: la sua posizione iniziale compare lì.`,
  },
  "st.ends.tip.join": {
    en: (a, f) => `Reaches the longest game after ${f.pl(a.after, "card", "cards")}, with ${f.num(a.left)} still to play.`,
    it: (a, f) => `Raggiunge la partita più lunga dopo ${f.pl(a.after, "carta", "carte")}, a ${f.num(a.left)} carte dalla fine.`,
  },
  "st.ends.tip.meet": {
    en: (a, f) => `Meets a longer deal after ${f.pl(a.meet, "card", "cards")}, the longest game after ${f.num(a.after)}.`,
    it: (a, f) => `Incontra una configurazione più lunga dopo ${f.pl(a.meet, "carta", "carte")}, la partita più lunga dopo ${f.num(a.after)}.`,
  },
  "st.ends.tip.onbranch": {
    en: (a, f) => `Starts on a longer deal’s way; reaches the longest game after ${f.pl(a.after, "card", "cards")}.`,
    it: (a, f) => `Parte già sul percorso di una configurazione più lunga; raggiunge la partita più lunga dopo ${f.pl(a.after, "carta", "carte")}.`,
  },
  "st.ends.tip.click": { en: "Click to watch it", it: "Clicca per guardarla" },
  "st.ends.tip.group": {
    en: (a, f) => `<div class="t">Ending ${a.i}</div><div>${f.pl(a.n, "deal", "deals")} of ${f.num(a.min)} to ${f.num(a.max)} cards</div>
      <div class="f">${f.num(a.on)} on the longest game with ${f.num(a.c)} cards to go</div>`,
    it: (a, f) => `<div class="t">Finale ${a.i}</div><div>${f.pl(a.n, "configurazione", "configurazioni")} da ${f.num(a.min)} a ${f.num(a.max)} carte</div>
      <div class="f">${f.num(a.on)} già nella partita più lunga a ${f.num(a.c)} carte dalla fine</div>`,
  },
  "st.footer": {
    en: (a, f) => `Sample generated with cvc_sample (${f.num(a.games)} deals, seed ${a.seed}, rule ${a.rule}).`,
    it: (a, f) => `Campione generato con cvc_sample (${f.num(a.games)} configurazioni, seme ${a.seed}, regola ${a.rule}).`,
  },
  "st.footer.run": {
    en: (a, f) => ` Full search: ${a.shards} of ${a.of} shards, ${f.num(a.pct, 2)}% of all deals.`,
    it: (a, f) => ` Ricerca completa: ${a.shards} blocchi su ${a.of}, ${f.art("il", f.num(a.pct, 2))}% di tutte le configurazioni.`,
  },
  "st.panel": {
    en: (a) => `A holds ${["no", "one", "two", "three", "all four"][a.v] || a.v} ${([null, ["ace", "aces"], ["two", "twos"], ["three", "threes"]][a.by] || [a.by, a.by])[a.v === 1 ? 0 : 1]}`,
    it: (a) => {
      const [one, many] = [null, ["asso", "assi"], ["due", "due"], ["tre", "tre"]][a.by] || [a.by, a.by];
      return a.v === 0 ? `A non ha ${many}` : `A ha ${a.v} ${a.v === 1 ? one : many}`;
    },
  },
  "st.panel.axis": {
    en: (a) => `${["", "aces", "twos", "threes"][a.c] || a.c} in A’s hand →`,
    it: (a) => `${["", "assi", "due", "tre"][a.c] || a.c} nella mano di A →`,
  },
  "st.heat.p": {
    en: (a) => {
      const N = (k) => ["", "aces", "twos", "threes"][k] || k;
      return `How often A wins, by how many ${N(a.by)} (panel), ${N(a.r)} (row) and ${N(a.c)} (column) A starts with. B holds the rest.`;
    },
    it: (a) => {
      const N = (k) => ["", "assi", "due", "tre"][k] || k;
      return `Quanto spesso vince A, in base a quanti ${N(a.by)} (riquadro), ${N(a.r)} (riga) e ${N(a.c)} (colonna) ha all’inizio. B ha il resto.`;
    },
  },
  "st.heat.len": {
    en: "Mean cards played in each starting hand’s finite games. Evenly matched hands play longest.",
    it: "Carte giocate in media nelle partite finite di ogni mano iniziale. Le mani alla pari giocano più a lungo.",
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
  "st.worth.x.count": { en: "Aces, twos and threes in A’s hand · n₁ + n₂ + n₃ (out of 12)", it: "Assi, due e tre nella mano di A · n₁ + n₂ + n₃ (su 12)" },
  "st.pA": { en: "P(A wins)", it: "P(vince A)" },
  "st.equal": { en: "equal hands", it: "mani pari" },
  "st.four1": { en: "four aces + zeros", it: "quattro assi + zeri" },
  "st.four3": { en: "four threes + zeros", it: "quattro tre + zeri" },
  "st.worth.note": {
    en: (a, f) => `Each of the <b>125 dots</b> is one mix of 0–4 aces, twos and threes in A’s hand; colour counts the aces.
      The dashed curve is a logistic fit. ${a.value
        ? `Weighting the cards, it is off by at most <b>${f.num(a.mx, 1)} percentage points</b> (${f.num(a.ma, 2)} on average); counting them as equal, by up to ${f.num(a.cx, 1)}.`
        : `At the same count, hands with more aces win more often. Counting the cards as equal, the fit is off by up to <b>${f.num(a.mx, 1)} percentage points</b> (${f.num(a.ma, 2)} on average); weighting them, by at most ${f.num(a.vx, 1)} (${f.num(a.va, 2)}).`}`,
    it: (a, f) => `Ognuno dei <b>125 punti</b> è una combinazione di 0–4 assi, due e tre nella mano di A; il colore conta gli assi.
      La curva tratteggiata è una regressione logistica. ${a.value
        ? `Pesando le carte, l’errore massimo è di <b>${f.num(a.mx, 1)} punti percentuali</b> (${f.num(a.ma, 2)} in media); contandole tutte uguali, arriva a ${f.num(a.cx, 1)}.`
        : `A parità di numero, le mani con più assi vincono più spesso. Contando le carte tutte uguali, l’errore arriva a <b>${f.num(a.mx, 1)} punti percentuali</b> (${f.num(a.ma, 2)} in media); pesandole, al massimo di ${f.num(a.vx, 1)} (${f.num(a.va, 2)}).`}`,
  },
  "st.worth.ones": { en: "A’s aces:", it: "Assi di A:" },
  "st.model": { en: "model", it: "modello" },
  "st.name.1": { en: "ace", it: "asso" },
  "st.name.2": { en: "two", it: "due" },
  "st.name.3": { en: "three", it: "tre" },
  "st.values.lead": { en: "Estimated weights, with the ace = 1:", it: "Pesi stimati, con l’asso = 1:" },
  "st.values": {
    en: (a, f) => `An ace weighs about <b>${f.num(a.v2, 1)} times a two</b> and <b>${f.num(a.v3, 1)} times a three</b>.`,
    it: (a, f) => `Un asso pesa circa <b>${f.num(a.v2, 1)} volte un due</b> e <b>${f.num(a.v3, 1)} volte un tre</b>.`,
  },
  "st.why.h": { en: "Why is the ace worth the most?", it: "Perché l’asso vale di più?" },
  "st.why": {
    en: "Whoever played the last ace, two or three collects the cards on the table, every ace, two and three among them. After an ace "
      + "the opponent has one card to answer with; after a three, three. So the ace is the most likely to stay last and take the table. "
      + "A three is answered more often, and when it isn’t, the three cards paid are all plain cards.",
    it: "Chi ha giocato l’ultima carta speciale raccoglie le carte sul tavolo, con tutti gli assi, i due e i tre che ci sono. Dopo un asso "
      + "l’avversario ha una sola carta per rispondere, dopo un tre ne ha tre: così l’asso è la carta che più spesso resta l’ultima e "
      + "raccoglie il tavolo. Un tre riceve risposta più spesso, e quando non la riceve le tre carte pagate sono tutte scartine.",
  },
  "st.method.h": { en: "How the weights are estimated", it: "Come sono stimati i pesi" },
  "st.method": {
    en: `<p>A logistic fit to the starting hands of the random sample: logit P(A wins) = c + w₁(n₁−2) + w₂(n₂−2) + w₃(n₃−2), where nₖ
      counts the cards of value k in A’s hand (1 = ace). Each bar is a weight divided by w₁.</p>
      <p>These are the weights of a statistical model: they say how much each card shifts the odds at the deal, not what it is worth
      at every point of a game.</p>`,
    it: `<p>Una regressione logistica sulle mani iniziali del campione casuale: logit P(vince A) = c + w₁(n₁−2) + w₂(n₂−2) + w₃(n₃−2),
      dove nₖ conta le carte di valore k nella mano di A (1 = asso). Ogni barra è un peso diviso per w₁.</p>
      <p>Sono i pesi di un modello statistico: dicono quanto ogni carta sposta le probabilità all’inizio, non quanto vale in ogni
      momento della partita.</p>`,
  },
  "st.tip.value": { en: (a, f) => `estimated value ${f.num(a.v, 2)}`, it: (a, f) => `valore stimato ${f.num(a.v, 2)}` },
  "st.tip.count": { en: (a) => `${a.n} aces, twos and threes in all`, it: (a) => `${a.n} tra assi, due e tre` },
  "st.dist.x": {
    en: (a, f) => `${a.unit === "cards" ? "cards played" : "completed tricks"} (up to the 99.9th percentile, ${f.num(a.to)})`,
    it: (a, f) => `${a.unit === "cards" ? "carte giocate" : "prese concluse"} (fino al 99,9° percentile, ${f.num(a.to)})`,
  },
  "st.dist.run": { en: (a, f) => `full search so far (${f.num(a.pct, 1)}% of deals)`, it: (a, f) => `ricerca completa finora (${f.num(a.pct, 1)}% delle configurazioni)` },
  "st.dist.sample": { en: (a) => `random sample (${a.pow} deals)`, it: (a) => `campione casuale (${a.pow} configurazioni)` },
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
    it: (a, f) => `una configurazione su ${f.num(a.tr, 1)} mila miliardi (tutte le configurazioni)`,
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
  "st.len.done": {
    en: (a, f) => `At the very end the tail drops even faster than the line. Extended to all deals, the line expects one game of
      about ${a.far} ${a.unit}, but the longest lasts ${f.num(a.max)}.`,
    it: (a, f) => `In fondo la coda scende ancora più in fretta della retta. Estesa a tutte le configurazioni, la retta prevede una
      partita di circa ${a.far} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit}, ma la più lunga ne dura ${f.num(a.max)}.`,
  },
  "st.len.far": {
    en: (a, f) => `If that decay holds, the model expects one finite game of about ${a.far} ${a.unit} or more across all deals.${a.run
      ? ` The longest observed so far is ${f.num(a.max)}.` : ""}`,
    it: (a, f) => `Se il calo prosegue allo stesso ritmo, il modello prevede in media una partita finita di circa ${a.far} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit} o più tra tutte le configurazioni.${
      a.run ? ` Il record osservato finora è ${f.num(a.max)}.` : ""}`,
  },
  "st.len.below": {
    en: (a, f) => ` The longest observed games already fall below the fitted line. Among ${f.num(a.N)} finite games, the model predicts about
      ${f.num(a.exp)} lasting ${f.num(a.max)} ${a.unit} or more. We observe ${f.num(a.obs)}. The extrapolation may overstate how long the longest game lasts.`,
    it: (a, f) => ` Le partite più lunghe osservate sono già sotto la retta del modello. Su ${f.num(a.N)} partite finite, il modello ne prevede circa
      ${f.num(a.exp)} da ${f.num(a.max)} ${({ cards: "carte", tricks: "prese" })[a.unit] || a.unit} in su. Ne osserviamo ${f.num(a.obs)}. L’estrapolazione potrebbe sovrastimare la durata massima.`,
  },
  "st.len.partial": {
    en: (a, f) => `Because of the search order, the deals examined so far tend to put more aces, twos and threes in A’s hand.
      A has won ${f.num(a.winR, 1)}% of the deals tested so far. In the random sample, A wins ${f.num(a.winS, 1)}%.
      The median so far is ${f.num(a.median)} ${a.unit}, compared with ${f.num(a.smedian)} in the random sample (dashed in the distribution chart).
      The random sample’s fitted tail halves every ${f.num(a.h, 1)} ${a.unit}.`,
    it: (a, f) => {
      const u = ({ cards: "carte", tricks: "prese" })[a.unit] || a.unit;
      return `Per via dell’ordine della ricerca, nelle configurazioni esaminate finora assi, due e tre tendono a concentrarsi nella mano di A.
        Finora A ha vinto ${f.art("il", f.num(a.winR, 1))}% delle partite esaminate. Nel campione casuale vince ${f.art("il", f.num(a.winS, 1))}%.
        La mediana finora è di ${f.num(a.median)} ${u}, contro ${f.num(a.smedian)} nel campione casuale (linea tratteggiata nel grafico della distribuzione).
        Nel campione, la coda stimata si dimezza ogni ${f.num(a.h, 1)} ${u}.`;
    },
  },
};

if (typeof module !== "undefined" && module.exports) module.exports = CVC_STRINGS;
