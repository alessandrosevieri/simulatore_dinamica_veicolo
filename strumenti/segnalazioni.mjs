// Rilegge le segnalazioni: foglio Google scaricato in Excel (.xlsx) o CSV, oppure testo copiato dall'app.
// Uso: node strumenti/segnalazioni.mjs file.xlsx
import fs from 'fs';
import { execFileSync } from 'child_process';
import { leggi, caso } from '../js/segnalazioni.js';
import { valuta } from '../js/verifica.js';
import { provaAuto } from '../js/fisica/auto.js';
import { provaMoto } from '../js/fisica/moto.js';
import { confronto } from '../js/esiti.js';
/** rifà la prova allegata con la versione attuale: null se non c'era una prova */
export function rifai(r) { const d = r.dati; const q = d?.risultato; if (!q?.reg || !q.opz) return null; const run = (d.veicolo === 'auto' ? provaAuto : provaMoto)(q.tipo, structuredClone(q.reg), q.opz), ora = confronto(run, run).map(x => [x[0], x[1]]); return { ora, uguale: JSON.stringify(ora) === JSON.stringify(d.risultato.righe) }; }
/** ricalcola i voti di un lavoro consegnato con casi e pesi attuali */
export function rivaluta(r) { const p = r.dati?.prova; if (!r.consegna || !p) return null; const V = p.fatti.map(v => ({ id: v.id, prima: v.esito.totale, ora: valuta(v, v.consegnata, v.fine).totale })), n = p.ordine.length, uscite = Math.round(p.fatti.reduce((s, v) => s + v.esito.totale, 0) / n) - +/Totale (\d+)/.exec(r.testo)[1]; return { veicoli: V, prima: +/Totale (\d+)/.exec(r.testo)[1], ora: Math.max(0, Math.round(V.reduce((s, v) => s + v.ora, 0) / n) - uscite) }; }
if (process.argv[1]?.endsWith('segnalazioni.mjs') && process.argv[2] && import.meta.url.endsWith('strumenti/segnalazioni.mjs')) {
  const visti = new Set(), L = leggi(/\.xlsx$/i.test(process.argv[2]) ? execFileSync('unzip', ['-p', process.argv[2], 'xl/sharedStrings.xml', 'xl/worksheets/*.xml'], { encoding: 'utf8', maxBuffer: 1e9 }) : fs.readFileSync(process.argv[2], 'utf8')).filter(r => !visti.has(r.id) && visti.add(r.id)).sort((a, b) => a.t - b.t); console.log(`${L.length} segnalazioni`);
  for (const r of L) { console.log(`\n[${r.id}] ${caso(r.dati)} · ${r.cartella} · ${new Date(r.t).toLocaleString('it-IT')} · ${r.da}\nDove: ${r.dove}${r.dati?.caso ? ` · caso ${r.dati.caso}` : ''}\n${r.tema}: ${r.testo}${r.atteso ? `\nSi aspettava: ${r.atteso}` : ''}`); const f = rifai(r), v = rivaluta(r); if (r.dati?.risultato) console.log('Risultato visto: ' + r.dati.risultato.righe.map(x => x.join(' ')).join('; ')); if (f) console.log(f.uguale ? 'Rifatta ora: identica.' : 'Rifatta ora: ' + f.ora.map(x => x.join(' ')).join('; ')); if (v) console.log(`Voto: era ${v.prima}, con la versione attuale ${v.ora}. ` + v.veicoli.map(x => `${x.id} ${x.prima}→${x.ora}`).join(', ')); }
}
