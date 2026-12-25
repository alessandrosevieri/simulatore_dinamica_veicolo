// SEGNALAZIONI: testo, dati allegati, archivio sul dispositivo e invio. Nessun nome e nessun dato personale.
import { MODULI } from './segnalazioni-config.js';
export const CARTELLE = { altro: 'Fuori dal compito', compito: 'Durante il compito' };
export const TEMI = ['Un valore o un risultato mi sembra sbagliato', 'La causa o la risposta attesa mi sembra sbagliata', 'Un comando non funziona', 'Qualcosa si vede male', 'Un testo non è chiaro', 'Ho un\'idea per migliorare', 'Altro'];
const ALF = '23456789ABCDEFGHJKMNPQRSTVWXYZ', CHIAVE = 'dinamica-segnalazioni', MAX = 200;
export const nuovoCodice = () => Array.from({ length: 5 }, () => ALF[Math.floor(Math.random() * ALF.length)]).join('');

/** i dati servono a rifare la stessa situazione; sono mescolati per non mostrare la soluzione a chi li legge durante il compito */
export function chiudi(dati) { const b = new TextEncoder().encode(JSON.stringify(dati)); let s = ''; b.forEach((x, i) => { s += String.fromCharCode(x ^ (i * 73 + 41 & 255)); }); return btoa(s); }
export function riapri(t) { const s = atob(t); return JSON.parse(new TextDecoder().decode(Uint8Array.from(s, (c, i) => c.charCodeAt(0) ^ (i * 73 + 41 & 255)))); }
/** testo che finisce nella cartella: le prime righe si leggono, l'ultima è per il programma */
export const scrivi = r => [`Segnalazione ${r.id}`, `Cartella: ${CARTELLE[r.cartella]}`, `Quando: ${new Date(r.t).toLocaleString('it-IT')}`, `Da: ${r.da}`, `Dove: ${r.dove}`, `Riguarda: ${r.tema}`, `Che cosa non va: ${r.testo}`, ...(r.atteso ? [`Che cosa si aspettava: ${r.atteso}`] : []), `DATI:${chiudi({ ...r, stato: undefined })}`].join('\n');
/** ritrova le segnalazioni in un testo qualunque: foglio esportato in CSV, copia e incolla, file */
export const leggi = testo => [...String(testo).matchAll(/DATI:([A-Za-z0-9+/=]+)/g)].map(m => { try { return riapri(m[1]); } catch { return null; } }).filter(Boolean);

/** dal link precompilato ricava indirizzo di invio e campo */
export function modulo(link) { const m = /^https:\/\/docs\.google\.com\/forms\/d\/e\/([\w-]+)\/viewform\?/.exec(String(link).trim()), e = /[?&](entry\.\d+)=/.exec(link || ''); return m && e ? { url: `https://docs.google.com/forms/d/e/${m[1]}/formResponse`, campo: e[1] } : null; }
export const attivo = c => !!modulo(MODULI[c]);

export const archivio = () => { try { const x = JSON.parse(localStorage.getItem(CHIAVE)); return Array.isArray(x) ? x : []; } catch { return []; } };
const salva = L => { try { localStorage.setItem(CHIAVE, JSON.stringify(L.slice(-MAX))); return true; } catch { return false; } };
export const svuota = c => salva(archivio().filter(r => r.cartella !== c));

/** Google non risponde con una conferma leggibile: 'partita' vuol dire che la rete ha accettato l'invio */
async function spedisci(r) { const m = modulo(MODULI[r.cartella]); if (!m) return 'locale'; try { await fetch(m.url, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ [m.campo]: scrivi(r) }) }); return 'partita'; } catch { return 'attesa'; } }
const segna = (id, stato) => salva(archivio().map(r => r.id === id ? { ...r, stato, ...(stato === 'partita' ? { dati: undefined } : {}) } : r));
export async function registra(r) { const tenuta = salva([...archivio(), { ...r, stato: 'attesa' }]), stato = await spedisci(r); segna(r.id, stato); return { stato, tenuta }; }
/** riprova quelle rimaste indietro: all'apertura e quando torna la rete */
let corre = false; export async function riprova() { if (corre) return; corre = true; for (const r of archivio()) if (r.stato !== 'partita' && attivo(r.cartella)) segna(r.id, await spedisci(r)); corre = false; }
