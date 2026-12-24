// Quattro casi con malfunzionamento (due auto, due moto). Il comportamento anomalo nasce dai
// parametri del modello fisico/cinematico (non da un'animazione preparata): applyFault scrive
// valori sbagliati nello stesso "state" che guida la cinematica 3D e la fisica dei test.
// Se lo studente corregge il valore solo in parte, il veicolo migliora solo in parte, perché i
// test leggono sempre lo stato corrente, qualunque esso sia.

export const CASES = [
  {
    id: 'auto_toe',
    vehicle: 'car',
    titolo: 'Auto — "Tira a destra e consuma le gomme all\'interno"',
    segnalazione: 'Il cliente dice che l\'auto tira a destra in rettilineo e che le gomme anteriori si consumano di più sul bordo interno.',
    comportamentoVisibile: 'Nella prova su strada il volante va tenuto leggermente storto per andare dritto; nella prova in curva il comportamento è asimmetrico tra destra e sinistra.',
    misureAlterate: 'Convergenza anteriore sinistra +0.9° (troppo convergente), destra -0.4° (leggermente divergente): asimmetria tra i due lati.',
    causa: 'Urto di una ruota contro il marciapiede: il tirante dello sterzo si è leggermente piegato, cambiando la lunghezza effettiva e quindi la convergenza di quel lato.',
    correzioneTesto: 'Si rimette la convergenza di entrambi i lati al valore nominale (banco assetto), regolando la lunghezza del tirante.',
    spiegazione: 'Quando le due ruote anteriori non hanno la stessa convergenza, generano forze laterali diverse: l\'auto tende a "tirare" verso il lato con più convergenza (resistenza al rotolamento maggiore) e il pneumatico più convergente striscia di più sul bordo interno, consumandosi prima.',
    suggerimento: 'Guarda il pannello "Banco assetto" con la vista Sospensione al banco: la convergenza del lato sinistro è fuori dai limiti (in rosso).',
    apply(state){
      state.toe = {...state.toe, fl: 0.9, fr: -0.4};
    },
    nominal(state){ return {fl:0, fr:0}; },
    correct(state, amount){ // amount 0..1: 0 = guasto, 1 = corretto
      const f = this.apply, n = this.nominal(state);
      state.toe = {...state.toe, fl: 0.9*(1-amount), fr: -0.4*(1-amount)};
    },
  },
  {
    id: 'auto_molla',
    vehicle: 'car',
    titolo: 'Auto — "L\'auto pende da un lato e rimbalza sui dossi"',
    segnalazione: 'Il cliente dice che l\'auto sembra "pendere" da un lato quando è ferma e che sui dossi rimbalza più del solito.',
    comportamentoVisibile: 'Nella vista Veicolo intero l\'altezza da terra è diversa tra i due lati posteriori; nella prova del dosso quel lato rimbalza più a lungo.',
    misureAlterate: 'Altezza di marcia posteriore sinistra ridotta di circa 35 mm rispetto al lato destro; camber posteriore sinistro più negativo del normale a causa dell\'abbassamento.',
    causa: 'Molla elicoidale posteriore sinistra cedimento per fatica (ha perso parte della sua altezza libera).',
    correzioneTesto: 'Sostituzione della molla con una di rigidezza e altezza corrette; si riporta l\'altezza di marcia al valore nominale.',
    spiegazione: 'Una molla cedimento sostiene meno carico alla stessa altezza: quell\'angolo si abbassa, il camber cambia (di solito diventa più negativo) e il rimbalzo aumenta perché il punto di lavoro dell\'ammortizzatore si sposta verso fine corsa, dove intervengono i tamponi.',
    suggerimento: 'Nella vista Banco assetto confronta l\'altezza di marcia e il camber tra rl e rr: il lato sinistro è fuori dai limiti.',
    apply(state){
      state.travel = {...state.travel, rl: 0.26}; // compressione permanente equivalente al cedimento molla
    },
    nominal(state){ return {rl:0}; },
    correct(state, amount){
      state.travel = {...state.travel, rl: 0.26*(1-amount)};
    },
  },
  {
    id: 'moto_sag',
    vehicle: 'moto',
    titolo: 'Moto — "In curva tocca e si sente instabile"',
    segnalazione: 'Il pilota (più pesante della media) dice che in piega qualcosa tocca per terra e che la moto si sente "morbida" e meno precisa.',
    comportamentoVisibile: 'Il SAG con il pilota a bordo è molto superiore al valore consigliato: la moto si abbassa troppo e la piega disponibile si riduce prima di arrivare all\'angolo teorico.',
    misureAlterate: 'SAG con pilota ≈ 55 mm (atteso 30-35 mm): precarico molla insufficiente per il peso del pilota.',
    causa: 'Il precarico della molla (sia forcella sia monoammortizzatore) non è stato adattato al peso del pilota: molla troppo "morbida" per quel carico.',
    correzioneTesto: 'Si aumenta il precarico (o si monta una molla più rigida) finché il SAG con il pilota torna nel range consigliato.',
    spiegazione: 'Un SAG eccessivo abbassa l\'assetto e consuma corsa utile della sospensione: in piega la moto si abbassa di più del previsto e qualunque sporgenza (cavalletto, pedana) tocca prima per terra; inoltre la geometria dello sterzo cambia (meno avancorsa) e la moto risulta meno stabile.',
    suggerimento: 'Nella vista Banco assetto guarda il valore di SAG con pilota: è fuori dal range consigliato (in rosso).',
    apply(state){
      state.sagExcessM = 0.022; // 22 mm di SAG in eccesso rispetto al nominale
    },
    nominal(state){ return {sagExcessM:0}; },
    correct(state, amount){
      state.sagExcessM = 0.022*(1-amount);
    },
  },
  {
    id: 'moto_estensione',
    vehicle: 'moto',
    titolo: 'Moto — "Sui dossi ravvicinati si impacchetta"',
    segnalazione: 'Su una serie di dossi ravvicinati (o su un fondo sconnesso) la moto sembra "impacchettarsi": ogni colpo la abbassa un po\' di più e non recupera.',
    comportamentoVisibile: 'Nella prova del dosso ripetuto, l\'altezza della moto scende progressivamente colpo dopo colpo invece di tornare al punto di partenza.',
    misureAlterate: 'Smorzamento in estensione (ritorno) troppo alto: la sospensione non fa in tempo a riestendersi tra un colpo e il successivo.',
    causa: 'Registro idraulico di estensione chiuso troppo (quasi a fine corsa) sul monoammortizzatore.',
    correzioneTesto: 'Si apre il registro di estensione fino a un valore che lascia riestendere la sospensione tra un colpo e l\'altro, senza farla rimbalzare troppo.',
    spiegazione: 'Lo smorzamento in estensione controlla la velocità con cui la sospensione torna ad allungarsi dopo un colpo. Se è troppo alto, la molla non riesce a restituire tutta la corsa prima del colpo successivo: ad ogni dosso la sospensione parte già un po\' più compressa, finché non "si impacchetta" vicino a fine corsa e perde capacità di assorbire.',
    suggerimento: 'Nella vista Verifica, prova di guida "Dosso ripetuto": osserva come l\'altezza non recupera tra un colpo e l\'altro finché il registro resta troppo chiuso.',
    apply(state){
      state.reboundFaultMult = 3.4; // moltiplicatore sullo smorzamento in estensione nominale
    },
    nominal(state){ return {reboundFaultMult:1}; },
    correct(state, amount){
      state.reboundFaultMult = 1 + (3.4-1)*(1-amount);
    },
  },
];

export function findCase(id){ return CASES.find(c=>c.id===id); }
