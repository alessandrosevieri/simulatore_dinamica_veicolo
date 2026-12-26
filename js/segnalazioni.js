// SEGNALAZIONI: testo, dati allegati, archivio sul dispositivo e invio al foglio Google. Nessun nome e nessun dato personale.
import { FOGLIO, VERSIONE } from './segnalazioni-config.js';
import { LEZIONI } from './lezioni.js';
export const CARTELLE = { lezioni: 'Lezioni', verifiche: 'Verifiche' };
export const TEMI = ['Un valore o un risultato mi sembra sbagliato', 'La causa o la risposta attesa mi sembra sbagliata', 'Un comando non funziona', 'Qualcosa si vede male', 'Un testo non è chiaro', 'Ho un\'idea per migliorare', 'Altro'];
const ALF = '23456789ABCDEFGHJKMNPQRSTVWXYZ', CHIAVE = 'dinamica-segnalazioni', MAX = 200;
export const nuovoCodice = () => Array.from({ length: 8 }, () => ALF[crypto.getRandomValues(new Uint8Array(1))[0] % ALF.length]).join('');

/** i dati servono a rifare la stessa situazione; sono mescolati per non mostrare la soluzione a chi li legge durante il compito */
export function chiudi(dati) { const b = new TextEncoder().encode(JSON.stringify(dati)); let s = ''; b.forEach((x, i) => { s += String.fromCharCode(x ^ (i * 73 + 41 & 255)); }); return btoa(s); }
export function riapri(t) { const s = atob(t); return JSON.parse(new TextDecoder().decode(Uint8Array.from(s, (c, i) => c.charCodeAt(0) ^ (i * 73 + 41 & 255)))); }
/** testo che finisce nella cartella: le prime righe si leggono, l'ultima è per il programma */
export const scrivi = r => [`Segnalazione ${r.id}`, `Cartella: ${CARTELLE[r.cartella]}`, `Quando: ${new Date(r.t).toLocaleString('it-IT')}`, `Da: ${r.da}`, `Dove: ${r.dove}`, `Caso: ${caso(r.dati)}`, `Riguarda: ${r.tema}`, `Che cosa non va: ${r.testo}`, ...(r.atteso ? [`Che cosa si aspettava: ${r.atteso}`] : []), allegato(r)].join('\n');
/** ritrova le segnalazioni in un testo qualunque: foglio esportato in CSV, copia e incolla, file */
export const leggi = testo => [...String(testo).matchAll(/DATI:([A-Za-z0-9+/=]+)/g)].map(m => { try { return riapri(m[1]); } catch { return null; } }).filter(Boolean);

/** codice del caso: uguale per tutte le segnalazioni nate nello stesso punto. LEZ-041-FACILE-OSSERVA-2, GUI-A05, PRO-M03, ESP-AUTO-CURVA */
const due = (n, k = 2) => String(n).padStart(k, '0'), cliente = id => id ? id[0].toUpperCase() + due(id.slice(1)) : '';
export function caso(d = {}) {
  const l = d.lezione, A = String(d.veicolo || '').toUpperCase(), T = String(d.opz?.tipo || '').toUpperCase(), u = (...x) => x.filter(Boolean).join('-');
  if (d.prova) return u('PRO', cliente(d.ver?.id) || (d.prova.stato === 'fine' ? 'FINE' : 'PAUSA'));
  if (d.area) return 'DOC';
  if (l) return u('LEZ', due(l.n, 3), ['', 'FACILE', 'MEDIA', 'DIFFICILE'][LEZIONI.find(x => x.n === l.n)?.liv], String(l.fase).toUpperCase(), ['prepara', 'osserva', 'libera'].includes(l.fase) && String(l.k + 1));
  if (d.modo === 'lezioni') return u('LEZ', 'ELENCO', A);
  if (d.modo === 'verifica') return d.ver ? u('VER', cliente(d.ver.id), d.ver.esito && 'SCHEDA') : u('VER', 'INIZIO', A);
  if (d.modo === 'guidata') return d.caso ? u('GUI', cliente(d.caso)) : u('GUI', 'ELENCO', A);
  return u('ESP', A, T);
}
/** Excel accetta al massimo 32767 caratteri per casella: se i dati sono troppi si tolgono prima quelli meno utili */
const LIMITE = 32000;
export function allegato(r) {
  const x = structuredClone({ ...r, stato: undefined }), d = x.dati || {}, prove = [() => {}, () => { delete d.passi; if (d.lezione) delete d.lezione.passaggi; }, () => { if (d.risultato) delete d.risultato.frasi; }, () => { if (d.lezione) delete d.lezione.risposte; }, () => { if (d.prova?.fatti) d.prova.fatti = d.prova.fatti.map(v => ({ id: v.id, esito: { totale: v.esito?.totale } })); }, () => { x.dati = { modo: d.modo, veicolo: d.veicolo, caso: d.caso, opz: d.opz, reg: d.reg }; }];
  let t = ''; for (const f of prove) { f(); t = 'DATI:' + chiudi(x); if (t.length <= LIMITE) return t; } return '';
}
/** la riga che parte verso il foglio */
export const riga = r => { const d = new Date(r.t), z = n => due(n); return { id: r.id, cartella: r.cartella, caso: caso(r.dati), quando: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`, chi: r.da, dove: r.dove, tema: r.tema, testo: r.testo, atteso: r.atteso || '', valori: r.valori || '', scelte: r.scelte || '', versione: r.versione || VERSIONE, schermo: (r.dati?.schermo || []).join(' x '), dati: allegato(r) }; };

let copia = [];   // se il browser non conserva niente, valgono per questa pagina
const CART = { altro: 'lezioni', compito: 'verifiche' };
/** le segnalazioni scritte prima del foglio Google si adattano e partono anche loro */
const adatta = r => ({ ...r, id: String(r.id).padEnd(8, '0'), cartella: CART[r.cartella] || r.cartella, stato: r.stato === 'arrivata' ? 'arrivata' : 'attesa' });
export const archivio = () => { try { const x = JSON.parse(localStorage.getItem(CHIAVE)); if (Array.isArray(x)) return x.filter(r => r?.id && r.testo).map(adatta); } catch { /* si usa la copia */ } return copia; };
/** se lo spazio è poco si tolgono prima quelle già arrivate */
const salva = L => { while (L.length > MAX) { const i = L.findIndex(r => r.stato === 'arrivata'); L.splice(Math.max(i, 0), 1); } copia = L; try { localStorage.setItem(CHIAVE, JSON.stringify(L)); return true; } catch { return false; } };
export const svuota = c => salva(archivio().filter(r => r.cartella !== c || r.stato !== 'arrivata'));
export const ferme = () => archivio().filter(r => r.stato !== 'arrivata');
export const attivo = () => !!FOGLIO;

/** manda quelle ferme. «Arrivata» solo se il foglio ha confermato quel numero; i doppioni li scarta il foglio, quindi riprovare non fa danni */
let corsa = null;
export const spedisci = () => corsa ||= (async () => {
  let n = 0; try {
    while (FOGLIO) {
      const L = []; let peso = 0; for (const r of ferme().slice(0, 10)) { const x = riga(r), q = JSON.stringify(x).length; if (L.length && peso + q > 200000) break; L.push(x); peso += q; } if (!L.length) break;
      const r = await fetch(FOGLIO, { method: 'POST', body: JSON.stringify({ segnalazioni: L }), signal: AbortSignal.timeout?.(30000) }), q = await r.json(), si = new Set((q.ricevute || []).filter(id => L.some(x => x.id === id))); if (!si.size) break;
      salva(archivio().map(x => si.has(x.id) ? { ...x, stato: 'arrivata', dati: undefined } : x)); n += si.size; globalThis.dispatchEvent?.(new Event('segnalazioni'));
    }
  } catch { /* senza rete restano ferme e ripartono dopo */ } return n;
})().finally(() => { corsa = null; });
export const statoDi = id => archivio().find(r => r.id === id)?.stato;
/** toglie email e indirizzi di consegna da tutto quello che parte, anche se li ha scritti lo studente */
export const ripulisci = r => JSON.parse(JSON.stringify(r, (k, x) => typeof x === 'string' ? x.replace(/([?&#]|\b)consegna=[^\s&#"]*/gi, '$1').replace(/[^\s@<>()",;:?&=]+(@|%40)[^\s@<>()",;:?&]+\.[a-z]{2,}/gi, '[email tolta]') : x));
/** salva sul dispositivo, poi manda. Se un invio era già in corso aspetta e riparte */
export async function registra(r) { r = ripulisci(r); const tenuta = salva([...archivio(), { ...r, versione: VERSIONE, stato: 'attesa' }]); if (corsa) await corsa; if (statoDi(r.id) !== 'arrivata') await spedisci(); return { stato: statoDi(r.id), tenuta }; }
