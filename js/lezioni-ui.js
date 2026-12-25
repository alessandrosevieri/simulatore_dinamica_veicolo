// LEZIONI, parte che si vede: elenco, passi, domande, conclusione, scheda da stampare.
import { LEZIONI, ARGOMENTI } from './lezioni.js';
import * as St from './lezioni-stato.js';
import { frasi } from './esiti.js';
const LIV = ['', 'facile', 'media', 'difficile'], MIN = 15, SEZ = { prova: '«Prova su strada»', reg: '«Regolazioni»', tipo: '«Tipo di sospensione»' };
export const perNumero = n => LEZIONI.find(L => L.n === +n);

/** app = quello che serve dell'app principale: stato S, $, dillo, pannello, svuota... */
export function creaLezioni(app) {
  const { S, $, $$, dillo, esc } = app, adesso = () => ({ reg: S.reg[S.v], opz: S.opz[S.v], v: S.opz[S.v].v[S.opz[S.v].tipo], man: S.man });
  const chiave = n => 'lezione-' + n, salva = () => { const z = S.lez; try { sessionStorage.setItem(chiave(z.L.n), JSON.stringify({ k: z.k, risposte: z.risposte, vista: z.vista })); } catch { /* memoria non disponibile */ } }, leggiS = n => { try { return JSON.parse(sessionStorage.getItem(chiave(n))); } catch { return null; } };
  const finita = z => z.k >= z.L.passi.length, sezMuovi = () => S.v === 'auto' ? '«Muovi la scocca»' : '«Muovi le sospensioni»';

  /* ---------- elenco ---------- */
  function elenco() {
    const liv = S.livLez || 0, D = LEZIONI.filter(L => L.v === S.v && (!liv || L.liv === liv)); return `<div class="blocco"><h2>Lezioni</h2><p>Apri una lezione, imposta i valori, prova e rispondi. Poi cambia una cosa sola e riprova.</p><label class="s">Difficoltà<select id="liv">${['Tutte', 'Facile', 'Media', 'Difficile'].map((t, i) => `<option value="${i}"${i === liv ? ' selected' : ''}>${t}</option>`).join('')}</select></label><div class="riga"><label class="s" style="flex:1;margin:0">Numero<input type="text" inputmode="numeric" id="numlez" maxlength="3" autocomplete="off" placeholder="da 1 a ${LEZIONI.length}"></label><button id="vailez" style="align-self:end">Apri</button></div></div>
    ${ARGOMENTI.map((a, i) => { const X = D.filter(L => L.arg === i); return X.length ? `<div class="blocco"><h2>${a}</h2>${X.map(L => `<button class="caso" data-lez="${L.n}"><b>${L.n}. ${L.titolo}</b><span>${LIV[L.liv]}, ${L.t ? L.passi.length + ' prove' : 'al banco'}${leggiS(L.n)?.k ? ', iniziata' : ''}</span></button>`).join('')}</div>` : ''; }).join('')}`;
  }

  /* ---------- lezione aperta ---------- */
  const testoIst = (z, k, i) => { const dove = i.sez === 'muovi' ? sezMuovi() : SEZ[i.sez]; return `In ${dove}${i.dove ? ', ' + i.dove : ''}: <b>${i.nome}</b> a <b>${i.valore}</b>.`; };
  const elencoIst = (z, k) => { const L = z.L, s = adesso(), I = St.istruzioni(L, k), P = L.t && S.opz[S.v].tipo !== L.t; return (L.t && (!k || P) ? [{ id: 'tipo', sez: 'prova', testo: `In «Prova su strada»: <b>Prova</b>, scegli <b>${St.nomeProva(L)}</b>.`, ok: !P }] : []).concat(I.map(i => ({ ...i, testo: testoIst(z, k, i), ok: St.fatta(L, k, i, s) }))); };
  const pronto = (z, k = z.k) => (!z.L.t || S.opz[S.v].tipo === z.L.t) && !St.fuoriPosto(z.L, k, adesso()).length;
  const lista = z => { const I = elencoIst(z, z.k); return `<ul class="ist">${I.map((i, j) => `<li class="${i.ok ? 'si' : ''}"><span>${i.ok ? '✓' : '○'}</span><p>${i.testo}</p>${i.ok ? '' : `<button data-dove="${j}">Dov'è?</button>`}</li>`).join('')}</ul>${I.every(i => i.ok) && !pronto(z) ? '<p class="nota ko">Hai cambiato anche altri valori: così il confronto non vale.</p><div class="riga"><button id="riordina">Rimetti a posto gli altri</button></div>' : ''}`; };
  const area = (id, t, v, ro) => `<label class="s">${t}<textarea id="${id}" rows="3"${ro ? ' readonly' : ''}>${esc(v || '')}</textarea></label>`;
  const tab = z => { const n = z.runs.length; return n ? `<table class="ris"><thead><tr><th></th>${z.runs.map((_, i) => `<th>${z.L.t ? 'Prova' : 'Lettura'} ${i + 1}</th>`).join('')}</tr></thead><tbody>${St.tabella(z.L, z.runs).map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''; };
  const cond = (L, k) => St.istruzioni(L, k).map(i => `${i.nome}${i.ruote?.length ? ' ' + i.ruote.join(', ') : ''}: ${i.valore}`).join('; ');
  function blocco() {
    const z = S.lez, L = z.L, q = L.t ? 'prova' : 'lettura', Q = L.t ? 'Prova' : 'Lettura', fine = finita(z), leggere = L.leggi?.map(([id, w]) => St.letture(L, 0)[L.leggi.findIndex(x => x[0] === id && x[1] === w)][0]);
    return `<div class="blocco" id="lezione"><h2>${L.n}. ${L.titolo}</h2><p class="nota">${ARGOMENTI[L.arg]}. Lezione ${LIV[L.liv]}.</p><p>${L.oss}</p>
    ${z.runs.map((r, i) => `<div class="passo fatto"><h3>${Q} ${i + 1}</h3><p class="nota">${cond(L, i)}</p>${r?.esito ? `<details><summary>Rileggi il risultato</summary>${frasi(r).filter(Boolean).map(x => `<p>${x}</p>`).join('')}</details>` : ''}${area('ris' + i, i ? 'Che cosa è cambiato?' : 'Che cosa vedi?', z.risposte[i], z.vista)}</div>`).join('')}
    ${fine ? '' : `<div class="passo" id="oralez"><h3>${Q} ${z.k + 1} di ${L.passi.length}${z.k ? ': ora cambia' : ''}</h3><div id="ist">${lista(z)}</div>${z.k ? `<p class="nota">Prima di continuare fermati: che cosa ti aspetti?</p>` : ''}${L.t ? `<div class="riga"><button class="main" id="vailez2">Esegui la prova</button></div>` : `<p>Poi leggi in «${S.v === 'auto' ? 'Banco assetto: misure' : 'Banco: misure'}»: <b>${leggere.join(', ')}</b>.</p><div class="riga"><button id="dovemis">Dov'è?</button><button class="main" id="letto">Ho letto i valori</button></div>`}<div class="riga"><button id="perme">Imposta i valori al posto mio</button></div></div>`}
    ${z.runs.length > 1 || (fine && z.runs.length) ? `<div class="passo"><h3>I risultati insieme</h3>${tab(z)}</div>` : ''}
    ${fine ? `<div class="passo" id="chiusa">${area('cambia', L.cambia, z.risposte.cambia, z.vista)}${area('fine', L.fine, z.risposte.fine, z.vista)}${z.vista ? `<div class="scheda"><b class="ok">Conclusione</b><p>${L.concl}</p></div><p class="nota">La tua risposta è bloccata: confrontala con questa.</p>` : '<div class="riga"><button class="main" id="controlla">Controlla la conclusione</button></div>'}<div class="riga"><button id="stampalez">Stampa la scheda</button><button id="copialez">Copia il testo</button></div></div>` : ''}
    <div class="riga">${fine && L.n < LEZIONI.length ? '<button id="prossima">Lezione successiva</button>' : ''}<button id="dacapo">Ricomincia</button><button id="chiudilez">Tutte le lezioni</button></div>${fine ? '<p class="nota">Le risposte restano solo finché questa scheda del browser è aperta. Prima di chiuderla stampa o copia il testo.</p>' : ''}</div>`;
  }

  /* ---------- azioni ---------- */
  function apri(n, ricordo = true) {
    const L = perNumero(n); if (!L) return false; S.modo = 'lezioni'; S.v = L.v; S.lez = null; app.azzera(); const m = ricordo && leggiS(L.n) || { k: 0, risposte: {}, vista: false }; S.lez = { L, k: m.k, runs: [], risposte: m.risposte || {}, vista: m.vista };
    for (let k = 0; k < m.k; k++) { const run = L.t ? St.corri(L, k) : {}; S.lez.runs.push(run); if (L.t) { run.reg = St.stato(L, k).reg; app.archivia(run); } } if (m.k) imposta(Math.min(m.k - 1, L.passi.length - 1));
    Object.assign(S.aperti, { tipo: false, mis: !L.t, reg: false, muovi: false, prova: true }); if (L.leggi) { const id = L.leggi[0][0]; if (id !== 'peso') S.g[S.v] = id; const w = L.leggi[0][1]; S.ruota = L.v === 'auto' ? St.RUOTE[w] : w; S.vista = 'banco'; } app.ridisegna(); $('#side').scrollTop = 0; return true;
  }
  /** mette il veicolo e la prova esattamente nello stato del passo k */
  function imposta(k) { const L = S.lez.L, s = St.stato(L, k), o = S.opz[S.v]; S.reg[S.v] = s.reg; Object.assign(o, s.opz); if (L.t) { o.tipo = L.t; o.v[L.t] = s.v; } Object.assign(S.man, s.man); app.ricalcola(); }
  const vaiA = sel => requestAnimationFrame(() => $(sel)?.scrollIntoView({ block: 'start' }));
  function provata(run) { // chiamata dopo ogni «Esegui la prova»
    const z = S.lez; if (!z || finita(z) || !z.L.t) return; if (!pronto(z)) { const I = elencoIst(z, z.k).filter(i => !i.ok); dillo(I.length ? `Questa prova non conta per la lezione: ${I.length === 1 ? 'manca un valore' : `mancano ${I.length} valori`}. Guarda l'elenco.` : 'Questa prova non conta: hai cambiato anche altri valori.', '#ist'); return; }
    z.runs.push(run); z.k++; salva(); return true;
  }
  const mancante = () => { const z = S.lez, I = elencoIst(z, z.k), j = I.findIndex(i => !i.ok); if (j < 0) return dillo('Hai cambiato anche altri valori. Premi «Rimetti a posto gli altri».', '#riordina'); dillo('Prima imposta il valore che lampeggia.'); dove(I[j]); };
  function dove(i) { S.aperti[i.sez] = true; if (i.ruota != null && S.v === 'auto') { const w = i.chiavi.find(q => !St.fatta(S.lez.L, S.lez.k, { chiavi: [q] }, adesso())); S.ruota = w ? St.RUOTE[w.split('.')[1]] : i.ruota; } app.ridisegna(true); if (!$('#' + i.id)) { dillo(`Prima scegli la prova «${St.nomeProva(S.lez.L)}» nel comando che lampeggia. Poi compare «${i.nome}».`, 'label:has(#tipo)'); return; } dillo(i.id === 'tipo' ? 'Scegli la prova nel comando che lampeggia.' : `Il comando che lampeggia è «${i.nome}»${i.ruota != null ? `, ruota ${['AS', 'AD', 'PS', 'PD'][S.ruota]}` : ''}. Portalo a ${i.valore}.`, `label:has(#${i.id})`); }
  function aggiorna() { const z = S.lez, e = $('#ist'); if (!z || !e || finita(z)) return; const h = lista(z); if (e.h !== h) { e.innerHTML = h; e.h = h; legaIst(); } }
  function legaIst() { const z = S.lez; $$('[data-dove]').forEach(b => b.onclick = () => dove(elencoIst(z, z.k)[+b.dataset.dove])); const r = $('#riordina'); if (r) r.onclick = () => { imposta(z.k); app.ridisegna(true); dillo('Ora è cambiato solo quello che serve.'); }; }
  function testo() { const z = S.lez, L = z.L, T = St.tabella(L, z.runs), R = z.risposte, v = x => (x || '').trim() || '(nessuna risposta)'; return [`Dinamica del veicolo, lezione ${L.n}: ${L.titolo}`, '', ...z.runs.flatMap((_, i) => [`${L.t ? 'Prova' : 'Lettura'} ${i + 1}. ${cond(L, i)}`, `${i ? 'Che cosa è cambiato' : 'Che cosa vedi'}: ${v(R[i])}`, '']), ...T.map(r => `${r[0]}: ${r.slice(1).join(' | ')}`), '', L.cambia, v(R.cambia), '', L.fine, v(R.fine), ...(z.vista ? ['', `Conclusione letta dopo aver risposto: ${L.concl}`] : [])].join('\n'); }
  function stampa() { const z = S.lez, L = z.L, R = z.risposte, v = x => (x || '').trim() ? `<p class="risp">${esc(x)}</p>` : '<p class="vuota"></p><p class="vuota"></p>'; const d = document.createElement('div'); d.id = 'scheda'; d.className = 'solo-stampa'; d.innerHTML = `<p>Nome ______________________________ &nbsp; Classe __________ &nbsp; Data __________</p><h2>Lezione ${L.n}. ${L.titolo}</h2><p>${L.oss}</p>${z.runs.map((_, i) => `<h3>${L.t ? 'Prova' : 'Lettura'} ${i + 1}</h3><p>${cond(L, i)}</p><p><b>${i ? 'Che cosa è cambiato?' : 'Che cosa vedi?'}</b></p>${v(R[i])}`).join('')}${tab(z)}<p><b>${L.cambia}</b></p>${v(R.cambia)}<p><b>${L.fine}</b></p>${v(R.fine)}${z.vista ? `<p><b>Conclusione, letta dopo aver risposto.</b> ${L.concl}</p>` : ''}`; $('#side').append(d); app.stampa(); setTimeout(() => d.remove(), 1500); }
  function collega() {
    const cl = (id, f) => { const e = $('#' + id); if (e) e.onclick = f; }, z = S.lez;
    $$('[data-lez]').forEach(b => b.onclick = () => apri(b.dataset.lez)); const lv = $('#liv'); if (lv) lv.onchange = () => { S.livLez = +lv.value; app.pannello(); }; const num = () => { if (!apri($('#numlez').value.trim())) dillo(`Scrivi un numero da 1 a ${LEZIONI.length}.`, '#numlez'); }; cl('vailez', num); const nl = $('#numlez'); if (nl) nl.onkeydown = e => { if (e.key === 'Enter') num(); };
    if (!z) return; legaIst(); for (const e of $$('#lezione textarea')) e.oninput = () => { const k = e.id.startsWith('ris') ? +e.id.slice(3) : e.id; z.risposte[k] = e.value; salva(); };
    cl('vailez2', () => pronto(z) ? app.esegui() : mancante()); cl('dovemis', () => dillo('Le misure sono nella tabella che lampeggia.', '#d-mis'));
    cl('letto', () => { if (!pronto(z)) return mancante(); z.runs.push({}); z.k++; salva(); app.ridisegna(true); vaiA(`label:has(#ris${z.k - 1})`); });
    cl('perme', () => { imposta(z.k); app.ridisegna(true); dillo(z.L.t ? 'Valori impostati. Ora premi «Esegui la prova».' : 'Valori impostati. Ora leggi le misure al banco.', z.L.t ? '#vailez2' : '#d-mis'); });
    cl('controlla', () => { const t = ['cambia', 'fine'].find(k => (z.risposte[k] || '').trim().length < MIN); if (t) return dillo('Prima scrivi la tua risposta nel riquadro che lampeggia. Bastano poche parole.', `label:has(#${t})`); z.vista = true; salva(); app.ridisegna(true); vaiA('#chiusa'); });
    cl('stampalez', stampa); cl('copialez', () => app.copia(testo(), 'Testo copiato: ora puoi incollarlo in un documento.')); cl('prossima', () => apri(z.L.n + 1)); cl('chiudilez', () => { S.lez = null; app.azzera(); app.ridisegna(); $('#side').scrollTop = 0; });
    let t = 0; cl('dacapo', () => { if ((z.k || Object.keys(z.risposte).length) && Date.now() - t > 7000) { t = Date.now(); return dillo('Così cancelli prove e risposte di questa lezione. Premi di nuovo per confermare.', '#dacapo'); } try { sessionStorage.removeItem(chiave(z.L.n)); } catch { /* niente */ } apri(z.L.n, false); });
  }
  return { elenco, blocco, collega, apri, provata, aggiorna, mostraRisposta: () => vaiA(`label:has(#ris${S.lez.k - 1})`) };
}
