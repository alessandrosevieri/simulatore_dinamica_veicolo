// CASI CON GUASTO. File pensato per essere corretto da un docente: testi e valori sono qui.
// "guasto" scrive valori sbagliati nelle regolazioni del veicolo: il comportamento anomalo lo calcola la fisica.
// "riparato" guarda le misure del banco, non il nome del pezzo toccato.
// Ruote: 0 anteriore sinistra, 1 anteriore destra, 2 posteriore sinistra, 3 posteriore destra.
import { AUTO, MOTO } from './dati.js';
const tra = (x, [a, b]) => x >= a - .001 && x <= b + .001;

export const CASI = [
  {
    id: 'a1', veicolo: 'auto',
    segnalazione: 'Ho preso un marciapiede. Da allora l\'auto tira a destra e le gomme davanti si consumano all\'interno.',
    prova: { tipo: 'frenata', opz: { v: 70, dec: .6 } }, provaTesto: 'Rettilineo e frenata: il volante resta fermo e dritto.',
    guasto: r => { r.angoli[1].convergenza = -.7; },
    riparato: b => tra(b[0].convergenza, AUTO.tolleranze.ant.convergenza) && tra(b[1].convergenza, AUTO.tolleranze.ant.convergenza),
    suggerimenti: ['Al banco confronta le due ruote anteriori: quale valore è diverso tra destra e sinistra?', 'La convergenza anteriore destra è negativa: la ruota guarda verso l\'esterno. Quale pezzo ne decide la direzione?', 'Regola il tirante dello sterzo destro finché la convergenza torna verde.'],
    causa: 'Tirante dello sterzo destro piegato dall\'urto.',
    spiegazione: 'Il tirante decide dove guarda la ruota. Piegandosi ha girato la ruota destra verso l\'esterno: con il volante dritto l\'auto va a destra. Per andare dritto il guidatore corregge, e così entrambe le ruote restano un po\' divergenti e strisciano sul bordo interno. In officina un tirante piegato si sostituisce, poi si regola la convergenza.'
  },
  {
    id: 'a2', veicolo: 'auto',
    segnalazione: 'L\'auto è più bassa dietro a sinistra. Sui dossi sento un colpo secco da quella parte.',
    prova: { tipo: 'dosso', opz: { v: 40, h: .06 } }, provaTesto: 'Dosso a 40 km/h: guarda la ruota posteriore sinistra.',
    guasto: r => { r.cedimento[2] = .038; r.molla[2] = .78; },
    riparato: (b, r) => r.cedimento.every(c => c < .004) && r.molla.every(m => Math.abs(m - 1) < .05) && b.every(q => tra(q.altezza, AUTO.tolleranze.altezza)),
    suggerimenti: ['Misura l\'altezza da terra ai quattro angoli.', 'Le altezze sono diverse e anche i pesi sulle ruote. Gli angoli sono una conseguenza, non la causa.', 'Che cosa regge il peso dell\'auto in quell\'angolo? Quel pezzo non si regola: si sostituisce.'],
    causa: 'Molla posteriore sinistra ceduta.',
    spiegazione: 'Una molla ceduta è più corta e più morbida: l\'angolo si abbassa e resta meno corsa. Sul dosso la sospensione arriva al tampone di fine corsa, e si sente il colpo. L\'auto poggia male anche in diagonale: cambiano i pesi sulle ruote. Regolare gli angoli non serve finché l\'altezza è sbagliata. In officina le molle si cambiano a coppia sullo stesso asse.'
  },
  {
    id: 'm1', veicolo: 'moto', pilota: 105,
    segnalazione: 'Peso 105 kg. La moto è comoda ma molto seduta, e in piega la pedana gratta sull\'asfalto.',
    prova: { tipo: 'curva', opz: { v: 66, R: 40 } }, provaTesto: 'Curva di 40 m a 66 km/h: guarda la luce sotto la pedana.',
    guasto: r => { r.precarico = [2, 0]; },
    riparato: b => b.sagPilota.every(s => tra(s, MOTO.tolleranze.sagPilota)),
    suggerimenti: ['Misura quanto si abbassa la moto con il pilota in sella: è il SAG con pilota.', 'Il SAG è troppo alto davanti e dietro. Quale registro alza la moto senza cambiare la molla?', 'Aumenta il precarico davanti e dietro finché il SAG con pilota torna verde.'],
    causa: 'Precarico troppo basso per il peso del pilota.',
    spiegazione: 'Il precarico comprime un po\' la molla già a moto ferma. Se è basso per il peso di chi guida, la moto si abbassa troppo: resta meno corsa e la pedana tocca prima. Aumentando il precarico la moto si alza e può piegare qualche grado in più. Attenzione: il precarico non rende la molla più rigida. Se il SAG statico diventa troppo piccolo, serve una molla più dura.'
  },
  {
    id: 'm2', veicolo: 'moto', pilota: 75,
    segnalazione: 'Su una fila di piccoli dossi la moto si abbassa dietro sempre di più e diventa durissima.',
    prova: { tipo: 'dosso', opz: { v: 30, h: .03 } }, provaTesto: 'Otto dossi di fila a 30 km/h: segui il grafico dell\'escursione posteriore.',
    guasto: r => { r.estensione[1] = .3; },
    riparato: (b, r) => r.estensione.every(g => tra(g, MOTO.tolleranze.giri)) && r.compressione.every(g => tra(g, MOTO.tolleranze.giri)),
    suggerimenti: ['Da ferma la moto misura giusta: il difetto si vede solo in movimento. Quale pezzo lavora solo quando la sospensione si muove?', 'La ruota sale in fretta ma scende troppo piano. Quale freno idraulico controlla il ritorno?', 'Apri il registro di estensione posteriore fino a 1-2 giri.'],
    causa: 'Freno in estensione posteriore troppo chiuso.',
    spiegazione: 'Il freno in estensione rallenta il ritorno della sospensione. Se è troppo chiuso, la ruota non ridiscende prima del dosso successivo: ogni colpo comprime un po\' di più. Si dice che la sospensione si impacchetta. Aprendo il registro ritorna in tempo. Se invece lo apri troppo, la moto continua a rimbalzare.'
  }
];
export const casiDi = v => CASI.filter(c => c.veicolo === v);
