// VERIFICA: punteggio su 100. Solo calcoli, nessuna interfaccia: servirà anche per la prova in una stanza del docente.
// I pesi si cambiano qui sotto. La somma deve fare 100.
import { Auto, regolazioniAuto } from './fisica/auto.js';
import { Moto, regolazioniMoto } from './fisica/moto.js';
import { GRANDEZZE, RUOTA, limiti } from './grandezze.js';
import { CASI, VERIFICA, casiDi, daSistemare } from './casi.js';

export const PUNTI = { causa: 40, misura: 10, riparazione: 25, provaPrima: 5, misuraPrima: 5, provaDopo: 5, inutili: 10 };
const PER_INUTILE = 5;   // punti tolti per ogni intervento che non serviva

const copia = o => JSON.parse(JSON.stringify(o));
const mescola = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const banco = (c, r) => (c.veicolo === 'auto' ? new Auto(r) : new Moto(r, { pilota: c.pilota })).banco();
export const casoDi = id => CASI.find(c => c.id === id);

/** sceglie un cliente a caso, evitando quelli già usciti */
export function sorteggia(veicolo, usciti = []) { const L = casiDi(veicolo), n = L.filter(c => !usciti.includes(c.id)); return mescola(n.length ? n : L)[0].id; }

/** nuova verifica: tutto quello che serve a valutarla sta qui dentro e si può scrivere in JSON */
export function nuova(id, adesso = Date.now()) {
  const c = casoDi(id), reg = c.veicolo === 'auto' ? regolazioniAuto() : regolazioniMoto(); c.guasto(reg);
  return { id, inizio: adesso, fine: null, reg, cause: mescola([id, ...VERIFICA[id].cause]), misure: [], prove: [], pezzi: [], primaDiRegolare: null, causa: '', prova: '', esito: null };
}
/** le azioni dello studente */
export const misura = (v, id) => { if (!v.misure.includes(id)) v.misure.push(id); };
export const regola = (v, pezzo) => { v.primaDiRegolare ??= { provato: v.prove.length > 0, misure: [...v.misure] }; v.toccato = v.prove.length; if (pezzo && !v.pezzi.includes(pezzo)) v.pezzi.push(pezzo); };
export const provato = (v, tipo) => { v.prove.push(tipo); };

/* ---------- interventi che non servivano ---------- */
const foglie = (o, p = '') => typeof o === 'object' && o ? Object.entries(o).flatMap(([k, x]) => foglie(x, p ? p + '.' + k : k)) : [[p, o]];
const pezzo = p => p.replace('cedimento', 'molla').replace('stretti', 'gioco');
const PASSO = { precarico: 1, sfilamento: 1, allineamento: .6 };
const diversi = (a, b) => { const B = Object.fromEntries(foglie(b)); return [...new Set(foglie(a).filter(([p, x]) => typeof x === 'number' ? Math.abs(x - B[p]) > (PASSO[p.split('.')[0]] ?? (p.startsWith('cedimento') ? 1e-4 : .11)) : x !== B[p]).map(([p]) => pezzo(p)))]; };
/** in officina molle, ammortizzatori e boccole si cambiano a coppia: il pezzo compagno non è un errore */
function ammessi(c, guasto) {
  const nuovo = c.veicolo === 'auto' ? regolazioniAuto() : regolazioniMoto(), L = new Set(foglie(guasto).filter(([p, x]) => x !== Object.fromEntries(foglie(nuovo))[p]).map(([p]) => pezzo(p)));
  if (c.veicolo === 'auto') for (const p of [...L]) { const [k, i] = p.split('.'); if (['molla', 'amm', 'boccola'].includes(k)) L.add(`${k}.${+i ^ 1}`); }
  return p => L.has(p) || (VERIFICA[c.id].ammesse || []).some(x => p.startsWith(x));
}
const NOME = { molla: 'molla', amm: 'ammortizzatore', boccola: 'boccole', pressione: 'pressione', antirollio: 'barra antirollio', precarico: 'precarico', compressione: 'freno in compressione', estensione: 'freno in estensione', sfilamento: 'steli sfilati', ammSterzo: 'ammortizzatore di sterzo', gioco: 'cuscinetti di sterzo', olio: 'olio della forcella', allineamento: 'tendicatena', squadrata: 'gomma posteriore', grippato: 'leveraggio' };
export function nomePezzo(p, v) { const [k, i, q] = p.split('.'), r = i != null && k !== 'antirollio' ? ' ' + RUOTA[v][i].toLowerCase() : ''; return (k === 'angoli' ? q : NOME[k] || k) + r; }

/* ---------- riparazione: conta anche quella parziale ---------- */
const fuori = (c, b, r) => daSistemare(c, b, r).map(([id, i]) => { const q = GRANDEZZE[c.veicolo].find(x => x.id === id), x = q.val(b, i), [a, z] = limiti(q, i, r); return { k: id + i, d: Math.max(a - x, x - z, 0) }; });
function riparazione(c, prima, dopo) {
  const A = fuori(c, banco(c, prima), prima), B = fuori(c, banco(c, dopo), dopo), resta = A.reduce((s, a) => { const b = B.find(x => x.k === a.k); return s + (b ? Math.min(1, b.d / a.d) : 0); }, 0) + B.filter(b => !A.some(a => a.k === b.k)).length;
  return { quota: Math.max(0, 1 - resta / A.length), mancano: B.length };
}

/** valuta la consegna: righe [voce, punti, massimo, spiegazione] e totale */
export function valuta(v, reg, adesso = Date.now()) {
  const c = casoDi(v.id), P = PUNTI, R = riparazione(c, v.reg, reg), ok = ammessi(c, v.reg), inutili = [...new Set([...v.pezzi, ...diversi(reg, v.reg)])].filter(p => !ok(p)), tocco = !!v.primaDiRegolare, giuste = VERIFICA[v.id].misure, minu = t => t.startsWith('SAG') ? t : t.toLowerCase(), nome = id => GRANDEZZE[c.veicolo].find(q => q.id === id)?.it || 'nessuna';
  const causa = v.causa === v.id, prova = giuste.includes(v.prova), rip = R.mancano ? Math.min(P.riparazione * .8, P.riparazione * R.quota) : P.riparazione;
  const pr = tocco ? v.primaDiRegolare : { provato: v.prove.length > 0, misure: v.misure }, dopo = tocco && v.prove.length > v.toccato, mPrima = giuste.some(x => pr.misure.includes(x)), pi = rip > 0 ? Math.max(0, P.inutili - PER_INUTILE * inutili.length) : 0;
  const met = (pr.provato ? P.provaPrima : 0) + (mPrima ? P.misuraPrima : 0) + (dopo ? P.provaDopo : 0), no = [!pr.provato && 'il veicolo andava provato prima di regolare', !mPrima && 'la misura che dimostra il difetto andava fatta prima di regolare', !dopo && 'dopo la riparazione andava ripetuta la prova su strada'].filter(Boolean);
  const righe = [
    ['Causa', causa ? P.causa : 0, P.causa, causa ? 'Giusta.' : `Hai indicato: ${casoDi(v.causa)?.causa || 'nessuna causa.'}`],
    ['Misura che la dimostra', prova ? P.misura : 0, P.misura, prova ? `${nome(v.prova)}: giusta.` : `Hai indicato: ${minu(nome(v.prova))}. Serviva: ${giuste.map(x => minu(nome(x))).join(' oppure ')}.`],
    ['Riparazione', Math.round(rip), P.riparazione, !R.mancano ? 'Tutte le misure sono nella norma.' : `${R.mancano === 1 ? 'Una misura è' : R.mancano + ' misure sono'} ancora fuori norma${rip > 0 ? ': hai migliorato il veicolo solo in parte' : ''}.`],
    ['Metodo', met, P.provaPrima + P.misuraPrima + P.provaDopo, no.length ? 'Da migliorare: ' + no.join('; ') + '.' : 'Hai provato, misurato, riparato e riprovato.'],
    ['Nessun intervento inutile', pi, P.inutili, !(rip > 0) ? 'Questi punti valgono solo se il veicolo migliora.' : inutili.length ? 'Non serviva toccare: ' + inutili.map(p => nomePezzo(p, c.veicolo)).join(', ') + '.' : 'Hai toccato solo ciò che serviva.']
  ];
  return { righe, totale: righe.reduce((s, r) => s + r[1], 0), secondi: Math.round((adesso - v.inizio) / 1000), riparato: !R.mancano, causa };
}
