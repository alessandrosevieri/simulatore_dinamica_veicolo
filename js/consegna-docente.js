// RISULTATI AL DOCENTE. Il pannello, i link e l'invio stanno nel modulo comune a tutte le app: qui lo si carica e gli si passa il risultato.
// Il modulo si importa sempre dal suo indirizzo: se non risponde l'app funziona lo stesso.
import * as Pr from './prova.js';
const INDIRIZZO = 'https://alessandrosevieri.github.io/consegna.js';
let modulo = null, corsa = null, giri = 0;
export const pronto = () => modulo;
/** restituisce il modulo, oppure null se non si carica. Dopo un errore si può richiamare */
export const carica = () => modulo ? Promise.resolve(modulo) : corsa ||= import(giri ? `${INDIRIZZO}?giro=${giri}` : INDIRIZZO).then(m => modulo = m, () => { giri++; return null; }).finally(() => { corsa = null; });

const SIGLA = { Causa: 'causa', 'Misura che la dimostra': 'misura', Riparazione: 'riparazione', Metodo: 'metodo' };
/** il risultato di una prova finita, nella forma chiesta dal modulo comune */
export function risultato(p) {
  const uscite = Pr.contaUscite(p, p.fine), pen = Pr.penalita(p);
  return { app: 'Dinamica del veicolo', titolo: p.def.titolo || 'Prova del docente', punti: Pr.totale(p), max: 100,
    righe: [...p.ordine.map((id, i) => { const v = p.fatti[i]; return [`Veicolo ${i + 1}, ${id[0] === 'm' ? 'moto' : 'auto'}, caso ${id.slice(1)}`, v ? v.esito.totale : 0, 100, v ? v.esito.righe.map(([n, q]) => `${SIGLA[n] || 'interventi'} ${q}`).join(', ') : 'non consegnato']; }),
      ...(pen ? [['Penalità per le uscite', `${pen} punti in meno`, null]] : []), ...(p.chiusa ? [['Chiusura', p.chiusa === 'tempo' ? 'tempo scaduto' : 'troppe uscite', null]] : []), ...(p.segn?.length ? [['Problemi segnalati', p.segn.map(x => x.id).join(', '), null]] : [])],
    minuti: (p.fine - p.inizio) / 60000, uscite, aperture: p.volte, prova: p.codice };
}

/** un solo pannello per prova: se la pagina si ridisegna si rimette lo stesso, con quello che lo studente ha già scritto */
let suo = '', casa = null;
export function pannelloConsegna(posto, p) {
  if (!posto || p.docente || p.stato !== 'fine') return; const k = p.codice + p.inizio; if (suo === k && casa) { posto.append(casa); return; }
  suo = k; const c = casa = document.createElement('div'); posto.append(c); const r = risultato(p);
  const prova = async () => { c.innerHTML = '<p class="nota" role="status">Preparo la consegna al docente…</p>'; const m = await carica(); if (casa !== c) return; c.innerHTML = ''; if (m) { m.mostra(c, r); return; }
    c.innerHTML = '<div class="scheda" role="alert"><b class="ko">La consegna al docente non si è caricata</b><p>Il punteggio è salvo. Controlla la rete e riprova. Se non va, usa «Copia il testo» e mandalo al docente.</p><div class="riga"><button class="main" id="riprovacons">Riprova</button></div></div>'; c.querySelector('#riprovacons').onclick = prova; };
  prova();
}
