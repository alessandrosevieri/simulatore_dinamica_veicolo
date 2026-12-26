// LEZIONI, parte che si vede. Una pagina per volta: leggi, prepara, osserva, concludi, riepilogo.
// Lampeggia sempre un solo comando: quello che tocca allo studente. La scheda si compila da sola con il registro z.log.
import { LEZIONI, ARGOMENTI } from './lezioni.js';
import { VEDI, PAROLE } from './lezioni-testi.js';
import * as St from './lezioni-stato.js';
import { frasi } from './esiti.js';
const LIV = ['', 'facile', 'media', 'difficile'], MIN = 15;
const FASI = [['leggi', 'Leggi'], ['prepara', 'Prepara'], ['osserva', 'Osserva'], ['concludi', 'Concludi'], ['riepilogo', 'Riepilogo']];
export const perNumero = n => LEZIONI.find(L => L.n === +n);
const maiu = t => t[0].toUpperCase() + t.slice(1), nudo = t => t.replace(/<[^>]*>/g, '');

/** app = quello che serve dell'app principale: stato S, $, dillo, pannello, svuota... */
export function creaLezioni(app) {
  const { S, $, $$, dillo, esc } = app, adesso = () => ({ reg: S.reg[S.v], opz: S.opz[S.v], v: S.opz[S.v].v[S.opz[S.v].tipo], man: S.man, vel: x => { S.opz[S.v].v[S.opz[S.v].tipo] = x; } });
  const chiave = n => 'lezione-' + n, leggiS = n => { try { return JSON.parse(sessionStorage.getItem(chiave(n))); } catch { return null; } };
  const salva = () => { const z = S.lez; try { sessionStorage.setItem(chiave(z.L.n), JSON.stringify({ k: z.k, fase: z.fase === 'libera' ? z.da : z.fase, fatte: z.runs.length, prev: z.prev, prev0: z.prev0, risposte: z.risposte, prime: z.prime, vista: z.vista, log: z.log })); } catch { /* memoria non disponibile */ } };
  const nota = (tipo, testo) => { const z = S.lez, u = z.log.at(-1); if (u && u.tipo === tipo && u.testo === testo) return; z.log.push({ t: Date.now(), tipo, testo }); if (z.log.length > 300) z.log.splice(1, 1); salva(); };
  const nomeQ = L => L.t ? 'Prova' : 'Lettura', quante = L => `${L.passi.length} ${L.t ? 'prove' : 'letture'}`, tutte = z => z.runs.length >= z.L.passi.length;

  /* ---------- elenco ---------- */
  function elenco() {
    const liv = S.livLez || 0, D = LEZIONI.filter(L => L.v === S.v && (!liv || L.liv === liv)); return `<div class="blocco"><h2>Lezioni</h2><p>Ogni lezione comincia con una spiegazione. Poi l'app ti guida: tocca a te solo dove lampeggia.</p><label class="s">Difficoltà<select id="liv">${['Tutte', 'Facile', 'Media', 'Difficile'].map((t, i) => `<option value="${i}"${i === liv ? ' selected' : ''}>${t}</option>`).join('')}</select></label><div class="riga"><label class="s" style="flex:1;margin:0">Numero<input type="text" inputmode="numeric" id="numlez" maxlength="3" autocomplete="off" placeholder="da 1 a ${LEZIONI.length}"></label><button id="vailez" style="align-self:end">Apri</button></div></div>
    ${ARGOMENTI.map((a, i) => { const X = D.filter(L => L.arg === i); return X.length ? `<div class="blocco"><h2>${a}</h2>${X.map(L => { const m = leggiS(L.n); return `<button class="caso" data-lez="${L.n}"><b>${L.n}. ${L.titolo}</b><span>${LIV[L.liv]}, ${L.t ? L.passi.length + ' prove' : 'al banco'}${m?.vista ? ', finita' : m?.fatte ? ', iniziata' : ''}</span></button>`; }).join('')}</div>` : ''; }).join('')}`;
  }

  /* ---------- pezzi comuni ---------- */
  const area = (id, t, v) => `<label class="s">${t}<textarea id="${id}" rows="3">${esc(v || '')}</textarea></label>`;
  const tab = z => z.runs.length ? `<table class="ris"><thead><tr><th></th>${z.runs.map((_, i) => `<th>${nomeQ(z.L)} ${i + 1}</th>`).join('')}</tr></thead><tbody>${St.tabella(z.L, z.runs).map(r => `<tr${r[0] === z.L.g ? ' class="guarda"' : ''}>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
  const ruote = i => i.ruote?.length ? (i.ruote.length === 4 ? ', tutte le ruote' : `, ruot${i.ruote.length > 1 ? 'e' : 'a'} ${i.ruote.join(' e ')}`) : '';
  const cond = (L, k) => { const I = St.istruzioni(L, k); return I.map(i => `${i.nome}${ruote(i)}: ${i.valore}`).join('; '); };
  const nomeG = L => L.g.replace('Coda, + si siede', 'Altezza della coda');
  /** «Laterale», «Rallenta»... scritti nei testi diventano pulsanti che premono quello vero sulla scena */
  const TASTI = { Laterale: '[data-c=laterale]', Frontale: '[data-c=frontale]', 'Dall\'alto': '[data-c=alto]', Sospensione: '[data-c=sospensione]', Ripeti: '#rip', Rallenta: '#lento' }, VOCE = { 'Escursione delle sospensioni': 'esc', 'Angolo di sterzo': 'sterzo' };
  const attivo = t => t.replace(/«([^»]+)»/g, (x, n) => TASTI[n] ? `<button class="qui" data-scena="${n}">${n}</button>` : VOCE[n] ? `<button class="qui" data-voce="${VOCE[n]}">${n}</button>` : x);
  const previsto = (z, k) => { if (!k || !z.runs[k]) return ''; const a = St.accaduto(z.L, z.runs, k), p = z.prev[k]; return `<p class="${p === a.esito ? 'esatto' : 'diverso'}"><b>${nomeG(z.L)}: ${a.esito}</b>${a.prima ? `, da ${a.prima} a ${a.dopo}` : ''}.${p ? ` Avevi previsto: ${p}. ${p === a.esito ? 'Giusto.' : 'Non è andata così: chiediti perché.'}` : ''}</p>`; };
  const testa = (z, tipo, titolo, testo) => `<div class="adesso ${tipo}"><b>${titolo}</b><p>${testo}</p></div>`;

  /* ---------- la pagina della lezione ---------- */
  function blocco() {
    const z = S.lez, L = z.L, i = FASI.findIndex(f => f[0] === z.fase);
    return `<div class="blocco" id="lezione"><p class="nota">${ARGOMENTI[L.arg]}. Lezione ${LIV[L.liv]}.</p><h2 class="tito">${L.n}. ${L.titolo}</h2>
    ${z.fase === 'libera' ? '' : `<ol class="fasi" aria-label="A che punto sei">${FASI.map((f, j) => `<li class="${j < i ? 'fatta' : j === i ? 'ora' : ''}"${j === i ? ' aria-current="step"' : ''}>${f[1]}</li>`).join('')}</ol>`}
    ${{ leggi, prepara, osserva, concludi, riepilogo, libera }[z.fase](z, L)}
    ${z.fase === 'leggi' || z.fase === 'libera' ? '' : gia(z)}
    <div class="riga piedi">${z.fase === 'leggi' ? '' : `<button id="indietro">Indietro</button><button id="dacapo">Ricomincia</button>`}<button id="chiudilez">Tutte le lezioni</button></div>${z.fase === 'leggi' ? '' : '<p class="nota">Qualcosa non è chiaro o non funziona? <button class="qui" id="mostrasegn">Segnala un problema</button></p>'}</div>`;
  }
  function leggi(z, L) {
    const cam = St.cheCambia(L), tx = [L.oss, L.cambia, L.fine, L.capire, L.g, ...cam].join(' '), P = PAROLE.filter(p => p[1].test(tx)).slice(0, 6);
    return `<div class="intro"><h3>Che cosa vedi</h3><p>${VEDI[L.v][L.t || 'banco']}</p>
    <h3>Che cosa vuoi capire</h3><p>${L.capire}</p>
    <h3>Che cosa devi fare</h3><p>Fai ${quante(L)}. Tra una e l'altra cambi solo ${cam.length > 1 ? 'questi valori' : 'questo valore'}: <b>${cam.join(', ')}</b>.</p>
    <ol class="cosa"><li><b class="t-prepara">Prepara.</b> Usa il comando che lampeggia: porta il cursore sulla tacca verde o scegli la voce indicata. Dalla seconda ${L.t ? 'prova' : 'lettura'} in poi, prima dici che cosa ti aspetti.</li><li><b class="t-osserva">Osserva.</b> Qui non cambi niente: guardi, leggi i numeri e scrivi che cosa vedi.</li><li><b class="t-prepara">Concludi.</b> Rispondi a due domande con parole tue.</li><li><b class="t-riepilogo">Riepilogo.</b> Leggi perché è successo, che cosa si fa nella realtà e quali sono i pericoli. La tua scheda è già compilata.</li></ol>
    <p>Lampeggia un solo comando per volta: è quello che tocca a te. Con «Indietro» puoi sempre tornare e cambiare.</p>
    <h3>A che cosa serve</h3><p>${L.serve}</p>
    ${P.length ? `<h3>Parole da conoscere</h3><dl class="parole">${P.map(p => `<dt>${p[0]}</dt><dd>${maiu(p[2])}</dd>`).join('')}</dl>` : ''}
    <div class="aiuto"><b>Se qualcosa non va</b><p>Un comando non funziona, un testo non è chiaro, un risultato ti sembra sbagliato? Scrivilo con il pulsante «Segnala un problema», in alto a sinistra sulla scena. C'è sempre, anche durante le prove.</p><button id="mostrasegn">Fammi vedere dov'è</button></div></div>
    <div class="riga"><button class="main" id="comincia">Comincia la lezione</button></div>`;
  }
  const idc = j => 'lz-' + j;
  function comando(L, i, j) {
    const k = i.chiavi[0], lim = St.limiti(k, L), b = St.leggi(k, St.stato(L, S.lez.k), L.v), att = St.leggi(k, adesso(), L.v), sc = !lim && St.scelteDi(k, L);
    return `<div class="cmd" id="cmd-${j}"><p class="nomec"><b>${i.nome}${ruote(i)}</b></p><p class="meta" id="meta-${j}"></p>${lim ? `<div class="corsa"><button data-meno="${j}" aria-label="Diminuisci">−</button><div class="bin"><i style="left:calc(9px + (100% - 18px) * ${((b - lim[0]) / (lim[1] - lim[0])).toFixed(4)})"></i><input type="range" id="${idc(j)}" aria-label="${i.nome}, porta a ${i.valore}" min="${lim[0]}" max="${lim[1]}" step="${lim[2]}" value="${att}"></div><button data-piu="${j}" aria-label="Aumenta">+</button></div>` : `<select id="${idc(j)}" aria-label="${i.nome}, scegli ${i.valore}">${sc.map(x => `<option value="${x}"${String(x) === String(att) ? ' selected' : ''}>${St.scriviValore(k, x, L.v)}</option>`).join('')}</select>`}${app.perche(i.id).replace(/<div class="cons".*$/, '')}</div>`;
  }
  function prepara(z, L) {
    const n = L.passi.length, q = nomeQ(L), gia = St.raccogli(L, z.k).filter(i => !z.cmd.some(c => c.chiavi[0] === i.chiavi[0]));
    return `${testa(z, 'prepara', `Prepara: ${q.toLowerCase()} ${z.k + 1} di ${n}`, z.k ? 'Adesso cambi qualcosa. Prima dici che cosa ti aspetti, poi muovi il comando.' : z.cmd.length ? 'Adesso imposti i valori. Usa il comando che lampeggia: cursore sulla tacca verde, oppure voce indicata.' : 'Per la prima volta è già tutto pronto. Non devi cambiare niente.')}
    ${z.k ? `<div class="previ" id="previ"><p><b>${nomeG(L)}</b>, rispetto a prima: che cosa succederà?</p><div class="scelte">${St.previsioni(L).map(p => `<button data-prev="${p}" aria-pressed="${z.prev[z.k] === p}">${maiu(p)}</button>`).join('')}</div><p class="nota">Non è un voto. Puoi cambiare idea fino alla prova.</p></div>` : ''}
    ${z.cmd.map((i, j) => comando(L, i, j)).join('')}
    ${gia.length ? `<p class="nota">Già a posto: ${gia.map(i => `${i.nome}${ruote(i)}: ${i.valore}`).join('; ')}.</p>` : ''}
    <p class="manca" id="manca" role="status"></p><div class="riga"><button class="main" id="vailez2">${L.t ? 'Esegui la prova' : 'Leggi le misure'}</button></div>${z.cmd.length ? '<div class="riga"><button id="perme">Imposta i valori al posto mio</button></div>' : ''}`;
  }
  function osserva(z, L) {
    const n = L.passi.length, k = z.k, r = z.runs[k], poi = k + 1 < n ? (L.t ? `Avanti: prova ${k + 2}` : `Avanti: lettura ${k + 2}`) : 'Avanti: le conclusioni';
    return `${testa(z, 'osserva', `Osserva: ${nomeQ(L).toLowerCase()} ${k + 1} di ${n}`, 'Adesso non cambi niente. Guarda, leggi e scrivi.')}
    <p class="cond">${cond(L, k) || 'Veicolo di serie'}.</p><ol class="cosa"><li>${attivo(L.oss)}</li>${L.t ? `<li>Puoi rivedere la prova: ${attivo('«Ripeti»')} ${attivo('«Rallenta»')}</li>` : '<li>Le misure sono nella tabella qui sotto. Tocca una voce per vederla sul modello.</li>'}<li>Scrivi con parole tue che cosa hai visto.</li></ol>
    ${previsto(z, k)}${tab(z)}${L.t ? `<div class="scheda">${frasi(r).filter(Boolean).map(x => `<p>${x}</p>`).join('')}</div>${app.grafico()}` : ''}
    ${area('ris' + k, k ? 'Che cosa è cambiato?' : 'Che cosa vedi?', z.risposte[k])}
    <div class="riga"><button class="main" id="avanti">${poi}</button></div><div class="riga"><button id="rifai" data-rifai="${k}">Cambia e rifai</button><button id="liberati">Prova altri valori</button></div>`;
  }
  function concludi(z, L) {
    return `${testa(z, 'prepara', 'Concludi', 'Guarda tutti i risultati insieme e rispondi alle due domande.')}${tab(z)}${area('cambia', L.cambia, z.risposte.cambia)}${area('fine', L.fine, z.risposte.fine)}<div class="riga"><button class="main" id="controlla">Leggi la spiegazione</button></div>`;
  }
  const giuste = z => { const K = z.L.passi.map((_, k) => k).filter(k => k && z.prev0[k] && z.runs[k]); return [K.filter(k => St.accaduto(z.L, z.runs, k).esito === z.prev0[k]).length, K.length]; };
  function riepilogo(z, L) {
    const R = z.risposte, [g, t] = giuste(z);
    return `${testa(z, 'riepilogo', 'Riepilogo', 'Leggi che cosa è successo e perché. Poi confronta con quello che hai scritto.')}
    <div class="capito"><h3>Che cosa hai fatto</h3><ol class="cosa">${L.passi.map((_, k) => `<li>${cond(L, k)}.${k ? ` <span class="esitino">${nomeG(L)}: ${St.accaduto(L, z.runs, k).esito}.</span>` : ''}</li>`).join('')}</ol>${t ? `<p>Previsioni giuste: ${g} su ${t}.</p>` : ''}
    <h3>Che cosa è successo e perché</h3>${tab(z)}<p>${L.concl}</p>
    <h3>Come si fa nella realtà</h3><p>${L.fare}</p>
    <div class="pericoli"><h3>Pericoli e punti critici</h3><p>${L.rischi}</p></div>
    <h3>Le tue risposte</h3><p class="nota">${L.cambia}</p><p class="mia">${esc(R.cambia)}</p><p class="nota">${L.fine}</p><p class="mia">${esc(R.fine)}</p></div>
    <div class="riga"><button id="riapri">Correggi le mie risposte</button><button id="liberati">Prova altri valori</button></div>
    <div class="riga"><button class="main" id="stampalez">Stampa la mia scheda</button></div><div class="riga"><button id="copialez">Copia il testo</button>${L.n < LEZIONI.length ? '<button id="prossima">Lezione successiva</button>' : ''}</div><p class="nota">La scheda contiene valori, risultati, previsioni, risposte e passaggi. Resta qui solo finché questa pagina del browser è aperta: stampala o copiala prima di chiudere.</p>`;
  }
  const libera = z => `${testa(z, 'prepara', 'Prova altri valori', 'Qui puoi cambiare tutto quello che vuoi. La lezione resta com\'è: queste prove si aggiungono solo alla tua storia.')}<div class="riga"><button class="main" id="tornalez">Torna alla lezione</button></div>`;
  /** prove già fatte, storia compilata dall'app */
  function gia(z) {
    const L = z.L, qui = z.fase === 'osserva' ? z.k : -1, F = z.runs.map((_, i) => i).filter(i => i !== qui && z.fase !== 'riepilogo'); return `${F.length ? `<details class="storia" data-s="fatte"${z.ap?.fatte ? ' open' : ''}><summary>${L.t ? 'Prove' : 'Letture'} già fatte: ${F.length}</summary>${F.map(i => `<div class="passo"><h3>${nomeQ(L)} ${i + 1}</h3><p class="nota">${cond(L, i)}</p>${area('ris' + i, i ? 'Che cosa è cambiato?' : 'Che cosa vedi?', z.risposte[i])}<div class="riga"><button data-rivedi="${i}">Rivedi</button><button data-rifai="${i}">Cambia e rifai</button></div></div>`).join('')}</details>` : ''}<details class="storia" data-s="log"${z.ap?.log ? ' open' : ''}><summary>La mia scheda: si compila da sola</summary><ol class="log">${z.log.map(x => `<li><span>${ora(x.t)}</span> ${esc(x.testo)}</li>`).join('')}</ol></details>`;
  }
  const ora = t => new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

  /* ---------- passaggi ---------- */
  const applicaStato = s => { const o = S.opz[S.v], L = S.lez.L; S.reg[S.v] = s.reg; Object.assign(o, s.opz); if (L.t) { o.tipo = L.t; o.v[L.t] = s.v; } for (const k in S.man) S.man[k] = 0; Object.assign(S.man, s.man); app.ricalcola(); };
  /** mette il veicolo e la prova esattamente nello stato del passo k; -1 = come all'inizio */
  const imposta = k => applicaStato(k < 0 ? St.partenza(S.lez.L) : St.stato(S.lez.L, k));
  function banco() { const L = S.lez.L; if (!L.leggi) return; const [id, w] = L.leggi[0]; if (id !== 'peso') S.g[S.v] = id; S.ruota = L.v === 'auto' ? St.RUOTE[w] : w; S.vista = 'banco'; S.aperti.mis = true; }
  function vai(fase, k = S.lez.k) {
    const z = S.lez, L = z.L; z.fase = fase; z.k = k; $('#msg').hidden = true;
    if (fase === 'leggi') { imposta(-1); S.vista = 'intero'; }
    if (fase === 'prepara') { imposta(k - 1); z.cmd = St.daFare(L, k, adesso()); S.affianca = false; if (L.t) S.vista = 'intero'; else banco(); }
    if (fase === 'osserva') { imposta(k); if (L.t) { S.run = S.des = z.runs[k]; z.runs[k].vecchia = false; S.sin = k ? z.runs[k - 1] : null; S.affianca = k > 0; S.vista = 'strada'; S.t = 0; S.play = true; } else banco(); }
    if (fase === 'concludi' || fase === 'riepilogo') { const u = L.passi.length - 1; z.k = u; imposta(u); if (L.t && S.run !== z.runs[u]) { S.run = S.des = z.runs[u]; S.sin = z.runs[u - 1]; } if (!L.t) banco(); }
    if (fase === 'libera') { Object.assign(S.aperti, { prova: !!L.t, mis: !L.t, reg: false, muovi: false, tipo: false }); S.affianca = false; }
    salva(); app.ridisegna(); suTesta();
  }
  const suTesta = () => { $('#side').scrollTop = 0; if (matchMedia('(max-width:760px) and (max-aspect-ratio:3/2)').matches) requestAnimationFrame(() => $('#lezione')?.scrollIntoView({ block: 'start' })); };
  function apri(n, ricordo = true) {
    const L = perNumero(n); if (!L) return false; S.modo = 'lezioni'; S.v = L.v; S.lez = null; app.azzera(); const m = ricordo && leggiS(L.n) || {}, F = Math.min(m.fatte || 0, L.passi.length);
    const z = S.lez = { L, k: m.k || 0, fase: 'leggi', cmd: [], runs: [], prev: m.prev || {}, prev0: m.prev0 || {}, risposte: m.risposte || {}, prime: m.prime || {}, vista: !!m.vista, log: m.log || [], ap: {} };
    for (let k = 0; k < F; k++) { const run = L.t ? St.corri(L, k) : {}; z.runs.push(run); if (L.t) { run.reg = St.stato(L, k).reg; app.archivia(run); } }
    if (!z.log.length) nota('apre', `Apre la lezione ${L.n}.`); let f = m.fase || 'leggi'; if (['osserva'].includes(f) && !z.runs[z.k]) f = 'prepara'; if (['concludi', 'riepilogo'].includes(f) && !tutte(z)) f = 'prepara'; vai(f, z.k); if (f === 'leggi') { $('#segnala').classList.remove('lamp'); void $('#segnala').offsetWidth; $('#segnala').classList.add('lamp'); } return true;
  }
  /** chiamata dopo ogni «Esegui la prova». true = la prova è quella della lezione */
  function provata(run) {
    const z = S.lez; if (!z || !z.L.t) return; if (z.fase !== 'prepara') { nota('libera' + Date.now(), `Prova altri valori: ${app.descrivi(run)}.`); return; }
    z.runs[z.k] = run; prima(z); nota('prova' + z.k + Date.now(), `Esegue la prova ${z.k + 1} (${cond(z.L, z.k)}).${esitoLog(z)}`); return true;
  }
  /** conta solo la prima previsione: dopo aver visto il risultato è facile indovinare */
  const prima = z => { if (z.k) z.prev0[z.k] ??= z.prev[z.k]; };
  const esitoLog = z => { if (!z.k) return ''; const a = St.accaduto(z.L, z.runs, z.k), p = z.prev[z.k]; return ` ${nomeG(z.L)}: ${a.esito}${p ? `, previsione ${p === a.esito ? 'giusta' : 'diversa (' + p + ')'}` : ''}.`; };
  const primo = z => z.cmd.findIndex(i => !St.fatta(z.L, z.k, i, adesso()));
  /** aggiorna valori, verso e lampeggio senza ridisegnare la pagina */
  function aggiorna() {
    const z = S.lez; if (!z) return; if (z.fase === 'prepara') {
      const s = adesso(); let m = 0; z.cmd.forEach((i, j) => { const e = $('#meta-' + j); if (!e) return; const k = i.chiavi[0], x = St.leggi(k, s, z.L.v), b = St.leggi(k, St.stato(z.L, z.k), z.L.v), ok = St.fatta(z.L, z.k, i, s); if (!ok) m++; $('#cmd-' + j).classList.toggle('si', ok); const h = ok ? `✓ Giusto: <b>${i.valore}</b>` : St.limiti(k, z.L) ? `Ora è ${St.scriviValore(k, x, z.L.v)}. Porta a <b>${i.valore}</b>: sposta a ${b > x ? 'destra ▶' : 'sinistra ◀'}` : `Ora è «${St.scriviValore(k, x, z.L.v)}». Scegli <b>${i.valore}</b>`; if (e.innerHTML !== h) e.innerHTML = h; });
      const q = $('#manca'); if (q) q.textContent = z.k && !z.prev[z.k] ? 'Per continuare: scegli che cosa ti aspetti.' : m ? `Per continuare: ${m === 1 ? 'manca un valore' : `mancano ${m} valori`}. È il comando che lampeggia.` : `Tutto pronto. Premi «${z.L.t ? 'Esegui la prova' : 'Leggi le misure'}».`;
    } lampeggia();
  }
  function bersaglio() {
    const z = S.lez, vuota = k => !(z.risposte[k] || '').trim(); switch (z.fase) {
      case 'leggi': return '#comincia'; case 'prepara': { if (z.k && !z.prev[z.k]) return '#previ .scelte'; const j = primo(z); return j < 0 ? '#vailez2' : `#cmd-${j}`; }
      case 'osserva': return vuota(z.k) ? `label:has(#ris${z.k})` : '#avanti'; case 'concludi': return ['cambia', 'fine'].find(k => (z.risposte[k] || '').trim().length < MIN) ? `label:has(#${['cambia', 'fine'].find(k => (z.risposte[k] || '').trim().length < MIN)})` : '#controlla'; case 'libera': return null; default: return null; } }
  let ultimo = {};
  /** un solo comando lampeggia; se è fuori vista la pagina ci va da sola */
  function lampeggia() { const b = S.lez && bersaglio(), e = b && $(b); $$('.tocca').forEach(x => x !== e && x.classList.remove('tocca')); if (e) e.classList.add('tocca'); const c = `${S.lez?.fase}${S.lez?.k}`; if (e && S.lez.fase === 'prepara' && ultimo.c === c && ultimo.b !== b) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); ultimo = { c, b }; }
  function mancante() { const z = S.lez; if (z.k && !z.prev[z.k]) return dillo('Prima scegli che cosa ti aspetti: tocca una delle risposte che lampeggiano.', '#previ .scelte'); const i = z.cmd[primo(z)]; nota('manca', `Prova a partire, ma manca: ${i.nome}${ruote(i)} a ${i.valore}.`); dillo(`Manca un valore: porta «${i.nome}» a ${i.valore}.`, `#cmd-${primo(z)}`); }
  /** cambia un valore dal comando dentro la lezione. Vicino al traguardo il cursore scatta sul valore giusto */
  function muovi(j, x, scatto) {
    const z = S.lez, i = z.cmd[j], k = i.chiavi[0], lim = St.limiti(k, z.L), b = St.leggi(k, St.stato(z.L, z.k), z.L.v), prima = St.leggi(k, adesso(), z.L.v), e = $('#' + idc(j)); if (lim) { x = Math.min(lim[1], Math.max(lim[0], x)); if (scatto && Math.abs(x - b) <= Math.max(lim[2] * 1.01, (lim[1] - lim[0]) * .02)) x = b; if (!scatto && (prima - b) * (x - b) < 0) x = b; }
    for (const q of i.chiavi) St.cambia(q, x, adesso(), z.L); if (e && +e.value !== x && lim) e.value = x; if (z.L.leggi || /^(tp|ta|m)/.test(k)) S.vista = z.L.leggi ? 'banco' : S.vista; app.cambiato(); aggiorna(); return [prima, x];
  }
  const annota = (j, da) => { const z = S.lez, i = z.cmd[j], k = i.chiavi[0], a = St.leggi(k, adesso(), z.L.v), f = x => St.scriviValore(k, x, z.L.v), ok = St.fatta(z.L, z.k, i, adesso()); if (a === da) return; const T = `Cambia ${i.nome}${ruote(i)}`, u = z.log.at(-1); if (u?.tipo === 'cmd' + z.k + j) { u.testo = `${T}: da ${u.da} a ${f(a)}${ok ? ', giusto' : ''}.`; salva(); } else { nota('cmd' + z.k + j, `${T}: da ${f(da)} a ${f(a)}${ok ? ', giusto' : ''}.`); z.log.at(-1).da = f(da); } };
  const avverte = {}; const conferma = (id, t) => { if (Date.now() - (avverte[id] || 0) < 7000) { avverte[id] = 0; return true; } avverte[id] = Date.now(); dillo(t, '#' + id); return false; };
  /** quando si lascia una pagina scrive nel registro le risposte nuove o cambiate */
  function registraRisposte() { const z = S.lez, N = { cambia: 'domanda 1', fine: 'domanda 2' }; for (const [k, v] of Object.entries(z.risposte)) { const t = v.trim(); if (!t || z.prime[k]?.at(-1) === t) continue; const nuova = !z.prime[k]; (z.prime[k] ||= []).push(t); nota('risp' + k + Date.now(), `${nuova ? 'Scrive' : 'Corregge'} la risposta: ${N[k] || nomeQ(z.L).toLowerCase() + ' ' + (+k + 1)}${z.vista ? ', dopo aver letto la spiegazione' : ''}.`); } }

  /* ---------- scheda compilata ---------- */
  const dati = z => { const L = z.L, v = x => (x || '').trim(), [g, t] = giuste(z), conta = p => z.log.filter(x => x.tipo.startsWith(p)).length; return { T: St.tabella(L, z.runs), g, t, v, num: `Inizio ${new Date(z.log[0].t).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}, ultima azione ore ${ora(z.log.at(-1).t)}. ${nomeQ(L) === 'Prova' ? 'Prove' : 'Letture'} completate: ${z.runs.length} su ${L.passi.length}. Previsioni giuste: ${g} su ${t}. Rifatte: ${conta('rifa')}. Valori impostati dall'app: ${conta('perme')}. Partenze con un valore mancante: ${conta('manca')}. Prove con altri valori: ${conta('libera')}.` }; };
  const vecchia = (z, k) => z.vista && z.prime[k]?.length > 1 ? z.prime[k][0] : '';
  function testo() { const z = S.lez, L = z.L, d = dati(z), R = z.risposte, v = x => d.v(x) || '(nessuna risposta)', pr = k => z.prev0[k] ? `Prima previsione: ${z.prev0[k]}. ` : '', ris = k => [v(R[k]), ...(vecchia(z, k) ? [`(prima risposta: ${vecchia(z, k)})`] : [])]; return [`Dinamica del veicolo, lezione ${L.n}: ${L.titolo}`, d.num, '', `Obiettivo: ${L.capire}`, '', ...z.runs.flatMap((_, i) => [`${nomeQ(L)} ${i + 1}. ${cond(L, i)}`, ...(i ? [`${pr(i)}È successo: ${nomeG(L)} ${St.accaduto(L, z.runs, i).esito}.`] : []), `${i ? 'Che cosa è cambiato' : 'Che cosa vedi'}: ${ris(i).join(' ')}`, '']), ...d.T.map(r => `${r[0]}: ${r.slice(1).join(' | ')}`), '', L.cambia, ...ris('cambia'), '', L.fine, ...ris('fine'), ...(z.vista ? ['', `Spiegazione: ${L.concl}`, `Come si fa: ${L.fare}`, `Pericoli: ${L.rischi}`] : []), '', 'Passaggi', ...z.log.map(x => `${ora(x.t)} ${x.testo}`)].join('\n'); }
  function stampa() {
    registraRisposte(); const z = S.lez, L = z.L, R = z.risposte, d = dati(z), v = k => (d.v(R[k]) ? `<p class="risp">${esc(R[k])}</p>` : '<p class="vuota"></p><p class="vuota"></p>') + (vecchia(z, k) ? `<p class="risp"><i>Prima risposta: ${esc(vecchia(z, k))}</i></p>` : ''), e = document.createElement('div'); e.id = 'scheda'; e.className = 'solo-stampa';
    e.innerHTML = `<p>Nome ______________________________ &nbsp; Classe __________</p><h2>Lezione ${L.n}. ${L.titolo}</h2><p>${d.num}</p><p><b>Che cosa vuoi capire.</b> ${L.capire}</p>${z.runs.map((_, i) => `<h3>${nomeQ(L)} ${i + 1}</h3><p>${cond(L, i)}.</p>${i ? `<p>${z.prev0[i] ? `Prima previsione: ${z.prev0[i]}. ` : ''}È successo: ${nomeG(L)}, ${St.accaduto(L, z.runs, i).esito}.</p>` : ''}<p><b>${i ? 'Che cosa è cambiato?' : 'Che cosa vedi?'}</b></p>${v(i)}`).join('')}${tab(z)}<p><b>${L.cambia}</b></p>${v('cambia')}<p><b>${L.fine}</b></p>${v('fine')}${z.vista ? `<p><b>Spiegazione.</b> ${L.concl}</p><p><b>Come si fa nella realtà.</b> ${L.fare}</p><p><b>Pericoli e punti critici.</b> ${L.rischi}</p>` : ''}<h3>I miei passaggi, scritti dall'app</h3><ol class="log">${z.log.map(x => `<li><span>${ora(x.t)}</span> ${esc(x.testo)}</li>`).join('')}</ol>`; $('#side').append(e); app.stampa(); setTimeout(() => e.remove(), 1500);
  }

  /* ---------- comandi ---------- */
  function rifai(k) { registraRisposte(); nota('rifa' + Date.now(), `Torna indietro e rifà la ${nomeQ(S.lez.L).toLowerCase()} ${k + 1}.`); vai('prepara', k); }
  function avanti() {
    const z = S.lez, v = (z.risposte[z.k] || '').trim(); if (!v && !conferma('avanti', 'Non hai scritto che cosa hai visto. Se vuoi continuare lo stesso premi di nuovo.')) return; registraRisposte(); const k = z.k + 1;
    if (k >= z.L.passi.length) vai('concludi'); else vai(z.runs[k] ? 'osserva' : 'prepara', k);
  }
  function indietro() { const z = S.lez; registraRisposte(); if (z.fase === 'prepara') z.k ? vai('osserva', z.k - 1) : vai('leggi'); else if (z.fase === 'osserva') rifai(z.k); else if (z.fase === 'concludi') vai('osserva', z.L.passi.length - 1); else vai('concludi'); }
  function collega() {
    const cl = (id, f) => { const e = $('#' + id); if (e) e.onclick = f; }, z = S.lez;
    $$('[data-lez]').forEach(b => b.onclick = () => apri(b.dataset.lez)); const lv = $('#liv'); if (lv) lv.onchange = () => { S.livLez = +lv.value; app.pannello(); }; const num = () => { if (!apri($('#numlez').value.trim())) dillo(`Scrivi un numero da 1 a ${LEZIONI.length}.`, '#numlez'); }; cl('vailez', num); const nl = $('#numlez'); if (nl) nl.onkeydown = e => { if (e.key === 'Enter') num(); };
    if (!z) return; for (const e of $$('#lezione textarea')) e.oninput = () => { z.risposte[e.id.startsWith('ris') ? +e.id.slice(3) : e.id] = e.value; salva(); lampeggia(); };
    $$('#lezione details.storia').forEach(d => d.addEventListener('toggle', () => { if (d.isConnected) (z.ap ||= {})[d.dataset.s] = d.open; }));
    $$('[data-scena]').forEach(b => b.onclick = () => { if (S.vista !== 'strada') return; $(TASTI[b.dataset.scena])?.click(); requestAnimationFrame(() => { const e = $(TASTI[b.dataset.scena]); if (e) { e.classList.remove('lamp'); void e.offsetWidth; e.classList.add('lamp'); } }); });
    $$('[data-voce]').forEach(b => b.onclick = () => { S.voce = b.dataset.voce; const s = $('#voce'); if (s) s.value = S.voce; $('#graf')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
    $$('[data-prev]').forEach(b => b.onclick = () => { z.prev[z.k] = b.dataset.prev; $$('[data-prev]').forEach(x => x.setAttribute('aria-pressed', x === b)); const u = z.log.at(-1); if (u?.tipo === 'prev' + z.k) { u.testo = `Prevede: ${nomeG(z.L)}, ${b.dataset.prev}.`; salva(); } else nota('prev' + z.k, `Prevede: ${nomeG(z.L)}, ${b.dataset.prev}.`); aggiorna(); });
    if (z.fase === 'prepara') z.cmd.forEach((i, j) => { const e = $('#' + idc(j)), lim = St.limiti(i.chiavi[0], z.L); if (!e) return; let da = null; const v = () => St.leggi(i.chiavi[0], adesso(), z.L.v); e.addEventListener('input', () => { da ??= v(); muovi(j, e.type === 'range' ? +e.value : isNaN(e.value) || e.value === '' ? e.value : +e.value, true); }); e.addEventListener('change', () => { if (da != null) annota(j, da); da = null; });
      if (lim) for (const [s, q] of [['meno', -1], ['piu', 1]]) $(`[data-${s}="${j}"]`).onclick = () => { if (St.fatta(z.L, z.k, i, adesso())) return dillo('Questo valore è già giusto. Segui il comando che lampeggia.', bersaglio()); const p = v(), passo = lim[2] * Math.max(1, Math.round((lim[1] - lim[0]) / lim[2] / 20)); muovi(j, +(p + q * passo).toFixed(4), false); annota(j, p); }; });
    cl('comincia', () => { nota('comincia', 'Legge la spiegazione e comincia.'); vai(tutte(z) ? 'concludi' : 'prepara', tutte(z) ? z.k : z.runs.length); });
    cl('mostrasegn', () => dillo('Il pulsante «Segnala un problema» è questo che lampeggia, in alto a sinistra sulla scena.', '#segnala'));
    cl('vailez2', () => { if ((z.k && !z.prev[z.k]) || primo(z) >= 0) return mancante(); if (z.L.t) { app.esegui(); return; } z.runs[z.k] = {}; prima(z); nota('prova' + z.k + Date.now(), `Legge le misure ${z.k + 1} (${cond(z.L, z.k)}).${esitoLog(z)}`); vai('osserva'); });
    cl('perme', () => { imposta(z.k); nota('perme' + z.k, `Fa impostare i valori all'app: ${cond(z.L, z.k)}.`); const m = z.cmd; app.ridisegna(true); z.cmd = m; });
    cl('avanti', avanti); cl('indietro', indietro); $$('[data-rifai]').forEach(b => b.onclick = () => rifai(+b.dataset.rifai)); $$('[data-rivedi]').forEach(b => b.onclick = () => { registraRisposte(); vai('osserva', +b.dataset.rivedi); });
    cl('liberati', () => { registraRisposte(); z.da = z.fase; z.dk = z.k; vai('libera'); }); cl('tornalez', () => vai(z.da, z.dk));
    cl('controlla', () => { const t = ['cambia', 'fine'].find(k => (z.risposte[k] || '').trim().length < MIN); if (t) return dillo('Prima scrivi la tua risposta nel riquadro che lampeggia. Bastano poche parole.', `label:has(#${t})`); registraRisposte(); if (!z.vista) nota('vista', 'Legge la spiegazione.'); z.vista = true; vai('riepilogo'); });
    cl('riapri', () => vai('concludi')); cl('stampalez', stampa); cl('copialez', () => app.copia(testo(), 'Testo copiato: ora puoi incollarlo in un documento.')); cl('prossima', () => apri(z.L.n + 1)); cl('chiudilez', () => { registraRisposte(); S.lez = null; app.azzera(); app.ridisegna(); $('#side').scrollTop = 0; });
    cl('dacapo', () => { if ((z.runs.length || Object.keys(z.risposte).length) && !conferma('dacapo', 'Così cancelli prove, risposte e scheda di questa lezione. Premi di nuovo per confermare.')) return; try { sessionStorage.removeItem(chiave(z.L.n)); } catch { /* niente */ } apri(z.L.n, false); });
    aggiorna();
  }
  return { elenco, blocco, collega, apri, provata, aggiorna, esegue: () => vai('osserva'), sola: () => !!S.lez && S.lez.fase !== 'libera', misure: () => !!S.lez && !S.lez.L.t && S.lez.fase === 'osserva' };
}
