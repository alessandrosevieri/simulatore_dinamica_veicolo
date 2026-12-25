// PROVA PREPARATA DAL DOCENTE. Il codice contiene tutto: casi, tempo, ordine, titolo. Non c'è nessun server.
// Il codice è mescolato per non mostrare i casi a colpo d'occhio, ma non è una protezione: chi legge il programma può decifrarlo.
import { CASI } from './casi.js';
import { valuta } from './verifica.js';

const ALF = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', VERSIONE = 2;
export const MAX_CASI = 8, MAX_TITOLO = 40;
const somma = b => b.reduce((h, x) => (Math.imul(h ^ x, 16777619) >>> 0), 2166136261) & 0xffff;
const chiave = s => { let a = s + 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return (t ^ t >>> 14) & 255; }; };

/** def = { casi: ['a1', 'm3'], minuti: 0, mescola: true, soluzioni: true, titolo: '', penalita: 5, massimo: 3 }
 *  penalita = punti tolti a ogni uscita (multipli di 5); massimo = uscita alla quale la prova si consegna da sola (0 = mai) */
export function codifica(def) {
  const t = [...new TextEncoder().encode(String(def.titolo || '').trim().slice(0, MAX_TITOLO))], b = [VERSIONE << 4 | (def.mescola ? 1 : 0) | (def.soluzioni ? 2 : 0), def.minuti || 0, (def.penalita || 0) / 5 << 4 | (def.massimo || 0), def.casi.length, ...def.casi.map(id => (id[0] === 'm' ? 128 : 0) + +id.slice(1)), ...t], s = somma(b), k = chiave(s), B = [s >> 8, s & 255, ...b.map(x => x ^ k())];
  let bit = 0, n = 0, o = ''; for (const x of B) { bit = bit << 8 | x; n += 8; while (n >= 5) { n -= 5; o += ALF[bit >> n & 31]; } bit &= (1 << n) - 1; } if (n) o += ALF[bit << 5 - n & 31]; return o.match(/.{1,4}/g).join('-');
}
/** restituisce la prova, oppure null se il codice è sbagliato */
export function decodifica(testo) {
  const p = String(testo || '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); let bit = 0, n = 0; const B = [];
  for (const c of p) { const x = ALF.indexOf(c); if (x < 0) return null; bit = bit << 5 | x; n += 5; if (n >= 8) { n -= 8; B.push(bit >> n & 255); bit &= (1 << n) - 1; } }
  if (B.length < 6) return null; const s = B[0] << 8 | B[1], k = chiave(s), b = B.slice(2).map(x => x ^ k()); if (somma(b) !== s || b[0] >> 4 !== VERSIONE) return null;
  const q = b[3], casi = b.slice(4, 4 + q).map(x => (x & 128 ? 'm' : 'a') + (x & 127)); if (!q || q > MAX_CASI || casi.some(id => !CASI.some(c => c.id === id))) return null;
  return { casi, minuti: b[1], mescola: !!(b[0] & 1), soluzioni: !!(b[0] & 2), titolo: new TextDecoder().decode(new Uint8Array(b.slice(4 + q))), penalita: (b[2] >> 4) * 5, massimo: b[2] & 15 };
}
/** stato di una prova: si può scrivere in JSON, come servirà alla prova in una stanza */
export function prepara(def, codice, extra = {}) { const o = [...def.casi]; if (def.mescola) for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return { def, codice, ordine: o, stato: 'attesa', fatti: [], uscite: [], inizio: null, fine: null, volte: 1, ...extra }; }
export const resta = (p, adesso = Date.now()) => p.def.minuti && p.inizio != null ? Math.max(0, Math.ceil((p.inizio + p.def.minuti * 60000 - adesso) / 1000)) : null;
/** registra la consegna di un veicolo */
export function consegnato(p, v, reg, adesso = Date.now()) { v.fine = adesso; v.consegnata = JSON.parse(JSON.stringify(reg)); v.esito = valuta(v, reg, adesso); p.fatti.push(v); p.stato = p.fatti.length < p.ordine.length ? 'tra' : 'fine'; if (p.stato === 'fine') p.fine = adesso; }
/** chiusura anticipata, per 'tempo' o per 'uscite': i veicoli non consegnati valgono zero */
export const chiudi = (p, motivo, adesso = Date.now()) => { p.stato = 'fine'; p.fine = motivo === 'tempo' ? Math.min(adesso, p.inizio + p.def.minuti * 60000) : adesso; p.chiusa = motivo; rientra(p, p.fine); };

/* ---------- uscite dalla schermata ---------- */
export const esce = (p, perche, t = Date.now()) => { p.uscite.push({ da: t, a: null, perche }); };
export const rientra = (p, t = Date.now()) => { const u = p.uscite.at(-1); if (u && u.a == null) u.a = Math.max(t, u.da); };
export const durata = (u, adesso = Date.now()) => Math.round(((u.a ?? adesso) - u.da) / 1000);
/** ogni minuto intero passato fuori conta come un'altra uscita */
export const contaUscite = (p, adesso = Date.now()) => p.uscite.reduce((s, u) => s + 1 + Math.floor(durata(u, adesso) / 60), 0);
export const troppe = (p, adesso = Date.now()) => p.def.massimo > 0 && contaUscite(p, adesso) >= p.def.massimo;

export const media = p => Math.round(p.fatti.reduce((s, v) => s + v.esito.totale, 0) / p.ordine.length);
export const penalita = p => Math.min(media(p), p.def.penalita * contaUscite(p, p.fine ?? undefined));
export const totale = p => media(p) - penalita(p);
