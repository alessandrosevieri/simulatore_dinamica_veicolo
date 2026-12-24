// Interfaccia. Tutto parte da un solo stato (S): i comandi lo cambiano, il pannello e la scena lo leggono.
import { AUTO, MOTO, FONDI } from './dati.js';
import { Auto, provaAuto, regolazioniAuto } from './fisica/auto.js';
import { Moto, provaMoto, regolazioniMoto } from './fisica/moto.js';
import { Angolo } from './fisica/cinematica.js';
import { Asse, TIPI_AUTO } from './fisica/tipi-auto.js';
import { TIPI_ANT, TIPI_POST } from './fisica/tipi-moto.js';
import { TESTI_AUTO, TESTI_ANT, TESTI_POST } from './tipi.js';
import { D, G, clamp } from './fisica/vettori.js';
import { GRANDEZZE, REGISTRI, RUOTA, centro, num } from './grandezze.js';
import { casiDi, daSistemare } from './casi.js';
import { INFO } from './variabili.js';
import { Scena } from './grafica/scena.js';
import { V } from './grafica/parti.js';
import { picco } from './fisica/pneumatico.js';
import { VOCI, disegnaGrafico, disegnaCurve, disegnaCerchi } from './grafico.js';
import { frasi, confronto } from './esiti.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], copia = o => JSON.parse(JSON.stringify(o));
const nuovoReg = () => ({ auto: regolazioniAuto(), moto: regolazioniMoto() });
const TEST = { frenata: 'Rettilineo e frenata', accelerazione: 'Accelerazione', libero: { auto: 'Rettilineo a volante libero', moto: 'Rettilineo' }, curva: 'Curva a sinistra', slalom: 'Slalom', corsia: 'Cambio di corsia improvviso', dosso: { auto: 'Dosso', moto: 'Otto dossi di fila' }, buca: { auto: 'Buca su una sola ruota', moto: 'Buca' }, vento: 'Vento laterale', scossa: { moto: 'Colpo al manubrio' } };
const OSSERVA = {
  frenata: ['Il carico passa davanti e il muso si abbassa: è il beccheggio.', 'La forcella affonda e l\'avancorsa cala. Se freni troppo si solleva la ruota posteriore: è lo stoppie.'],
  accelerazione: ['Il carico passa dietro. Confronta trazione anteriore e posteriore.', 'La ruota anteriore si scarica. Con tanto gas o con il passeggero la moto si impenna.'],
  curva: ['La scocca si inclina verso l\'esterno: è il rollio. Le ruote esterne portano più carico.', 'La moto si inclina verso l\'interno. Un attimo prima lo sterzo va dalla parte opposta: è il controsterzo.'],
  libero: ['Il guidatore toglie le mani dal volante: solo gomme e angoli decidono dove va l\'auto.', 'Guarda se il manubrio resta dritto e se le due ruote passano sulla stessa linea.'],
  slalom: ['Il carico passa di continuo da un lato all\'altro. Aumenta la velocità finché la coda parte.', 'Ogni cambio di piega nasce da un colpo di controsterzo.'],
  corsia: ['Evita l\'ostacolo e rientra. Il momento critico è il rientro, quando il rollio si inverte.', 'Evita l\'ostacolo e rientra. Più vai forte, più tempo serve per cambiare piega.'],
  dosso: ['Tutta la scocca sale e scende: è lo scuotimento. Con ammortizzatori scarichi anche la ruota saltella.', 'Se la sospensione non ha il tempo di riestendersi, si impacchetta.'],
  buca: ['Solo la ruota sinistra cade nella buca. Con un ponte rigido si inclina anche la destra.', 'Conta la corsa rimasta: con troppo SAG la forcella arriva a fondo.'],
  vento: ['La raffica sposta l\'auto e le fa girare il muso: questo movimento si chiama imbardata.', 'Il pilota si inclina verso il vento per andare dritto.'],
  scossa: ['', 'Sbacchettamento (wobble): lo sterzo trema veloce. Serpeggiamento (weave): ondeggia tutta la moto, più piano. Prova a cambiare velocità, ammortizzatore di sterzo, cuscinetti e bauletto.']
};
const nuoveOpz = () => ({ auto: { tipo: 'frenata', v: { frenata: 70, curva: 60, dosso: 40, accelerazione: 5, slalom: 45, corsia: 70, buca: 40, vento: 110, libero: 80 }, fondo: 'asciutto', carico: 'nessuno', R: 60, dec: .8, h: .06, acc: .45, motrici: 'ant', passo: 18, vento: 80, buca: .07 }, moto: { tipo: 'frenata', v: { frenata: 70, curva: 50, dosso: 30, accelerazione: 18, slalom: 40, corsia: 60, buca: 40, vento: 90, scossa: 110, libero: 70 }, fondo: 'asciutto', pilota: 75, passeggero: 0, bauletto: 0, R: 40, dec: .8, h: .03, acc: .7, passo: 16, vento: 60, buca: .06 } });
const S = { v: 'auto', modo: 'esplora', vista: 'intero', ruota: 0, g: { auto: 'campanatura', moto: 'cannotto' }, ex: 1, corpo: 'piena', reg: nuovoReg(), man: { su: 0, be: 0, ro: 0, st: 0, la: 0 }, opz: nuoveOpz(), caso: null, sugg: 0, esito: null, prima: null, run: null, storia: [], num: 0, sin: null, des: null, affianca: false, t: 0, play: false, lento: false, voce: 'carico', moto_c: 'uguale', aperti: { tipo: false, mis: true, reg: false, muovi: false, prova: true } };
let mod, vis, rifMis; const scena = new Scena($('#scena'), $('#marks'));

/* ---------- modello corrente ---------- */
const reg = () => S.reg[S.v], opz = () => S.opz[S.v], auto = () => S.v === 'auto', pilota = () => S.caso?.pilota ?? opz().pilota;
function ricalcola() {
  mod = auto() ? new Auto(reg(), S.caso ? 'nessuno' : opz().carico) : new Moto(reg(), { pilota: pilota(), passeggero: S.caso ? 0 : opz().passeggero }); vis = null; rifMis = mod.banco(posaFerma());
}
/** geometria esagerata solo nel disegno: l'etichetta mostra sempre il valore vero */
function disegno() {
  const g = S.g.auto; if (!auto() || S.ex === 1 || !['campanatura', 'convergenza', 'incidenza'].includes(g)) return mod; const k = S.ex + g;
  if (vis?.k !== k) { const a = reg().angoli.map(q => { const lim = g === 'incidenza' ? 16 : 11, v = { ...q }; v[g] = clamp(v[g] * S.ex, -lim, lim); return v; }), o = Object.create(mod); o.k = k; o.ang = mod.ang.map((q, i) => new Angolo(q.g, q.s, q.nom, q.R).regola(a[i])); o.asse = TIPI_AUTO[reg().tipo].reg ? new Asse(reg().tipo, a.slice(2)) : mod.asse; vis = o; } return vis;
}
function posaFerma() {
  const f = mod.fermo, m = S.man; if (auto()) { const y = f.y - m.su, th = f.th + m.be * D, ph = f.ph + m.ro * D, e = f.zu.map((z, i) => clamp(z - (y - ((i < 2 ? 1 : -1) * AUTO.passo / 2 - mod.zg) * th + (i % 2 ? -1 : 1) * AUTO.carreggiata / 2 * ph), -.1, .1)); return { ...f, y, th, ph, e }; }
  const p = [clamp(f.p[0] + m.su + m.be / 100, 0, mod.corsa[0]), clamp(f.p[1] + m.su - m.be / 100, 0, MOTO.corsa[1])]; return { ...f, ...mod.posaCorse(p) };
}
const mosso = () => Object.entries(S.man).some(([k, v]) => k !== 'st' && Math.abs(v) > 1e-6);

/* ---------- pannello ---------- */
const due_ = (id, a, b) => `<div class="eff" data-e="${id}"><p data-s="1"><i>▲</i>${a}</p><p data-s="-1"><i>▼</i>${b}</p></div>`;
/** che cosa succede se aumenta e se diminuisce: sta subito sotto il cursore */
const effetti = id => { const r = REGISTRI[id], g = ['campanatura', 'convergenza', 'incidenza'].includes(id) && GRANDEZZE.auto.find(q => q.id === id); return r ? due_(id, r[0], r[1]) : g ? due_(id, g.piu, g.meno) : ''; };
/** accende la riga che vale adesso: +1 sopra la norma, -1 sotto, 0 nella norma */
const accendi = (e, k) => e.querySelectorAll('[data-s]').forEach(p => p.classList.toggle('vale', +p.dataset.s === k));
/** spiegazione che si apre, e riquadro con le misure che cambiano davvero */
const perche = id => (INFO[id] ? `<details class="perche"><summary>Come si regola e che cosa comporta</summary><dl><dt>Come si fa</dt><dd>${INFO[id][0]}</dd><dt>Effetto diretto</dt><dd>${INFO[id][1]}</dd><dt>Effetti indiretti</dt><dd>${INFO[id][2]}</dd></dl></details>` : '') + `<div class="cons" id="c-${id}"></div>`;
const cursore = (id, nome, min, max, passo, val, testo) => `<label class="r"><span>${nome}<output id="${id}-o">${testo}</output></span><input type="range" id="${id}" min="${min}" max="${max}" step="${passo}" value="${val}"></label>${effetti(id)}${perche(id)}`;
const segm = (id, voci, sel) => `<div class="seg" id="${id}">${voci.map(([k, t]) => `<button data-k="${k}" aria-pressed="${String(k) === String(sel)}">${t}</button>`).join('')}</div>`;
const scelta = (id, nome, voci, sel) => `<label class="s">${nome}<select id="${id}">${voci.map(([k, t]) => `<option value="${k}"${String(k) === String(sel) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>${perche(id)}`;
const sezione = (id, t, c) => `<details id="d-${id}" data-d="${id}"${S.aperti[id] ? ' open' : ''}><summary>${t}</summary><div>${c}</div></details>`;
const it = (x, d) => (Math.abs(x) < .5 * 10 ** -d ? 0 : x).toFixed(d).replace('.', ',').replace('-', '−'), kmh = v => v + ' km/h', perc = v => Math.round(v * 100) + '%';

function pannello() {
  const g = S.modo === 'guidata'; $('#side').innerHTML = `<h1>Dinamica del veicolo</h1>${segm('veh', [['auto', 'Auto'], ['moto', 'Moto']], S.v)}${segm('modo', [['esplora', 'Esplora'], ['guidata', 'Guidata']], S.modo)}
    ${g && !S.caso ? clienti() : `${g ? cliente() : ''}${g ? '' : sezione('tipo', 'Tipo di sospensione', tipi())}${sezione('mis', auto() ? 'Banco assetto: misure' : 'Banco: misure', misure())}${sezione('reg', 'Regolazioni', regolazioni())}${g ? '' : sezione('muovi', auto() ? 'Muovi la scocca' : 'Muovi le sospensioni', muovi())}${sezione('prova', 'Prova su strada', prova())}`}`;
  collega(); aggiornaMisure(); viste();
}
const clienti = () => `<div class="blocco"><h2>Chi aspetta in officina</h2>${casiDi(S.v).map((c, i) => `<button class="caso" data-caso="${c.id}"><b>Cliente ${i + 1}</b><span>${c.segnalazione}</span></button>`).join('')}<p class="nota">Ascolta il cliente, prova il veicolo, misura e correggi. Puoi seguire l'ordine che vuoi.</p></div>`;
function cliente() {
  const c = S.caso, n = S.sugg; return `<div class="blocco"><h2>Il tuo lavoro</h2><p>${c.provaTesto}</p>${c.suggerimenti.slice(0, n).map(s => `<div class="scheda"><p>${s}</p></div>`).join('')}
  ${S.esito ? `<div class="scheda"><b class="ok">Veicolo riparato</b><p><b>Causa:</b> ${c.causa}</p><p>${c.spiegazione}</p></div>` : ''}
  <div class="riga">${n < c.suggerimenti.length && !S.esito ? `<button id="sugg">Suggerimento ${n + 1} di ${c.suggerimenti.length}</button>` : ''}<button id="altro">Altro cliente</button></div>${S.esito ? '' : '<div class="riga"><button class="main" id="consegna">Consegna il veicolo</button></div>'}</div>`;
}
function tipi() {
  const r = reg(), testo = ([a, b, c]) => `<div class="scheda"><p>${a}</p><p><b class="ok">Pregio.</b> ${b}</p><p><b class="ko">Limite.</b> ${c}</p></div>`, voci = o => Object.entries(o).map(([k, t]) => [k, t.nome]);
  if (auto()) return `<p class="nota" style="margin:0">Davanti: McPherson. Il montante contiene l'ammortizzatore e fa da asse di sterzo: pochi pezzi e poco ingombro.</p>${scelta('tp', 'Dietro', voci(TIPI_AUTO), r.tipo)}${testo(TESTI_AUTO[r.tipo])}${scelta('mc', 'Come si muovono le ruote posteriori', [['uguale', 'Salgono insieme (dosso)'], ['rollio', 'Una sale e l\'altra scende (curva)'], ['una', 'Sale solo la sinistra (buca)']], S.moto_c)}<canvas class="grafico" id="cur"></canvas><div class="leg"><span><i style="background:#f29a2e"></i>Campanatura sin.</span><span><i style="background:#74dcc6"></i>Convergenza sin.</span><span>Gradi. Tratteggio: quadrilateri di serie</span></div>`;
  return `${scelta('ta', 'Davanti', voci(TIPI_ANT), r.ant)}${testo(TESTI_ANT[r.ant])}<canvas class="grafico" id="cur"></canvas><div class="leg"><span><i style="background:#f29a2e"></i>Avancorsa (mm) lungo la corsa. Tratteggio: forcella</span></div>${scelta('tp', 'Dietro', voci(TIPI_POST), r.post)}${testo(TESTI_POST[r.post])}<canvas class="grafico" id="cur2"></canvas><div class="leg"><span><i style="background:#f29a2e"></i>Rapporto ruota/molla. Se scende, la sospensione è progressiva. Tratteggio: leveraggio di serie</span></div>`;
}
let serie0; function curve() {
  if (!$('#cur') || !$('#d-tipo').open) return; const col = '#f29a2e', c2 = '#74dcc6';
  if (auto()) { const xs = Array.from({ length: 29 }, (_, i) => -70 + i * 5), n = AUTO.nominali.post, b = serie0 ??= new Asse('quadrilateri', [n, n]), q = a => xs.map(x => a.risolvi(x / 1000, S.moto_c === 'uguale' ? x / 1000 : S.moto_c === 'rollio' ? -x / 1000 : 0)[0]), p = q(mod.asse), z = q(b); disegnaCurve($('#cur'), xs, [{ y: z.map(o => o.campanatura), col, tratteggio: 1 }, { y: z.map(o => o.convergenza), col: c2, tratteggio: 1 }, { y: p.map(o => o.campanatura), col }, { y: p.map(o => o.convergenza), col: c2 }], 'salita della ruota sinistra (mm)'); return; }
  const m0 = new Moto(regolazioniMoto()), xs = Array.from({ length: 23 }, (_, i) => i * 5).filter(x => x <= mod.corsa[0] * 1000), av = m => xs.map(x => m.geometria({ ...m.fermo, th: 0, p: [x / 1000, .035] }).avancorsa), lv = m => xs.map(x => 1 / m.leva(x / 1000)[1]); disegnaCurve($('#cur'), xs, [{ y: av(m0), col, tratteggio: 1 }, { y: av(mod), col }], 'corsa anteriore (mm)'); disegnaCurve($('#cur2'), xs, [{ y: lv(m0), col, tratteggio: 1 }, { y: lv(mod), col }], 'corsa posteriore (mm)');
}
function misure() {
  const L = GRANDEZZE[S.v], n = auto() ? 4 : 2, teste = auto() ? ['AS', 'AD', 'PS', 'PD'] : ['Ant.', 'Post.'];
  return `<table><thead><tr><th>${auto() ? 'A/P: ant./post. S/D: sin./des.' : ''}</th>${teste.map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${L.map((q, k) => `${q.mano && !L[k - 1].mano ? `<tr class="tit"><td colspan="${n + 1}">Controlli sui pezzi</td></tr>` : ''}<tr data-g="${q.id}" class="${q.id === S.g[S.v] ? 'scelta' : ''}"><td><button>${q.it}</button></td>${q.unico ? `<td colspan="${n}" id="m-${q.id}-0"></td>` : Array.from({ length: n }, (_, i) => `<td id="m-${q.id}-${i}"></td>`).join('')}</tr>${q.id === S.g[S.v] ? `<tr class="info"><td colspan="${n + 1}"><div id="spiega"></div></td></tr>` : ''}`).join('')}<tr><td>Peso sulle ruote</td>${Array.from({ length: n }, (_, i) => `<td id="m-peso-${i}"></td>`).join('')}</tr></tbody></table><p class="nota">Tocca una voce per vederla sul modello e leggere che cosa cambia.</p><div class="riga"><button id="segna">Segna come «prima»</button></div>`;
}
function spiega() {
  const q = GRANDEZZE[S.v].find(x => x.id === S.g[S.v]), n = q.unico ? [0] : auto() ? (q.ant ? [0, 1] : [0, 1, 2, 3]) : [0, 1], ex = auto() && ['campanatura', 'convergenza', 'incidenza'].includes(q.id);
  $('#spiega').innerHTML = `<b>${q.it}</b> <span class="dim">(${q.en})</span><p>${q.segno}</p>${due_('g', q.piu, q.meno)}<p id="pd" class="nota"></p>${ex ? cursore('ex', 'Esagera il disegno', 1, 10, 1, S.ex, '×' + S.ex) : ''}`; q.n = n; const e = $('#ex'); if (e) e.oninput = () => { S.ex = +e.value; $('#ex-o').value = '×' + S.ex; };
}
function regolazioni() {
  const r = reg(), g = S.modo === 'guidata', i = S.ruota; if (!auto()) return segm('ruo', [[0, 'Osserva davanti'], [1, 'Osserva dietro']], i) + [0, 1].map(k => `<h2 style="margin-top:${k ? 16 : 0}px">${k ? 'Dietro' : 'Davanti'}</h2>${cursore('pre' + k, 'Precarico molla', 0, 30, 1, r.precarico[k], r.precarico[k] + ' mm')}${cursore('com' + k, 'Freno in compressione, giri aperti', .25, 3, .05, r.compressione[k], it(r.compressione[k], 2))}${cursore('est' + k, 'Freno in estensione, giri aperti', .25, 3, .05, r.estensione[k], it(r.estensione[k], 2))}`).join('') + cursore('sfi', 'Steli sfilati nelle piastre', 0, 30, 1, r.sfilamento, r.sfilamento + ' mm') + '<h2 style="margin-top:16px">Sterzo</h2>' + cursore('amms', 'Ammortizzatore di sterzo', 0, 15, .5, r.ammSterzo, it(r.ammSterzo, 1)) + cursore('serr', 'Serraggio dei cuscinetti di sterzo', -1, 1, .05, r.stretti - r.gioco, SERR(r.stretti - r.gioco)) + '<p class="nota">Lo sterzo si prova con il «Colpo al manubrio».</p><h2 style="margin-top:16px">Pezzi e catena</h2>' + cursore('all', 'Tendicatena: differenza tra i lati', -6, 6, .5, r.allineamento, it(r.allineamento, 1) + ' mm') + (g ? '<div class="riga"><button id="cmof">Sostituisci le molle della forcella</button><button id="coli">Cambia l\'olio della forcella</button><button id="cgom">Monta una gomma posteriore nuova</button><button id="clev">Revisiona il leveraggio</button></div>' : cursore('mof', 'Molle della forcella: rigidezza', .5, 1.4, .05, r.molla[0], perc(r.molla[0])) + cursore('oli', 'Olio della forcella: efficacia', .1, 1.3, .05, r.olio, perc(r.olio)) + cursore('squ', 'Gomma posteriore consumata piatta', 0, 1, .1, r.squadrata, Math.round(r.squadrata * 40) + ' mm') + cursore('gri', 'Leveraggio posteriore grippato', 0, 1, .1, r.grippato, perc(r.grippato))) + '<p class="nota">I giri si contano dal registro tutto chiuso: norma da 1 a 2. Il precarico è la compressione della molla a sospensione estesa.</p><div class="riga"><button id="ripr">Rimetti i valori di serie</button></div>'.replace(g ? /<div class="riga">.*<\/div>/ : /$^/, '');
  const a = r.angoli[i], ant = i < 2, rg = ant || TIPI_AUTO[r.tipo].reg; return `${segm('ruo', [[0, 'AS'], [1, 'AD'], [2, 'PS'], [3, 'PD']], i)}<p class="nota" style="margin:0">Ruota ${RUOTA.auto[i].toLowerCase()}</p>
  ${rg ? '' : `<p class="nota">Nel tipo «${TIPI_AUTO[r.tipo].nome}» campanatura e convergenza posteriori non si regolano: se sono sbagliate c'è un pezzo piegato o usurato.</p>`}${rg ? cursore('campanatura', 'Campanatura: ' + (ant ? 'attacco alto del montante' : 'attacco del braccio superiore'), -4, 2, .05, a.campanatura, '') + cursore('convergenza', 'Convergenza: ' + (ant ? 'tirante dello sterzo' : 'braccetto posteriore'), -2, 2, .05, a.convergenza, '') : ''}${ant ? cursore('incidenza', 'Incidenza: attacco alto, avanti e indietro', 0, 9, .1, a.incidenza, '') : ''}
  ${cursore('pres', 'Pressione della gomma', 1, 3.2, .1, r.pressione[i], it(r.pressione[i], 1) + ' bar')}
  <div class="riga"><button id="cmolla">Sostituisci la molla</button><button id="camm">Sostituisci l'ammortizzatore</button><button id="cboc">Sostituisci le boccole</button>${g ? '<button id="cbar">Ricollega la barra antirollio</button>' : ''}</div>
  ${g ? '' : `${cursore('ced', 'Molla ceduta: altezza persa', 0, 45, 1, r.cedimento[i] * 1000, Math.round(r.cedimento[i] * 1000) + ' mm')}${cursore('amm', 'Efficacia dell\'ammortizzatore', .1, 1.6, .05, r.amm[i], perc(r.amm[i]))}${cursore('boc', 'Boccole consumate: gioco', 0, 8, .5, r.boccola[i], it(r.boccola[i], 1) + ' mm')}<h2 style="margin-top:16px">Tutta l'auto</h2>${scelta('elet', 'Ammortizzatori', [['', 'Tradizionali'], ['1', 'A controllo elettronico']], r.elettronici ? '1' : '')}<p class="nota" style="margin:4px 0 8px">Quelli elettronici cambiano il freno in ogni istante: duri quando la scocca si muove, morbidi quando lavora solo la ruota.</p><div class="due">${cursore('ar0', 'Antirollio ant.', 0, 3, .1, r.antirollio[0], perc(r.antirollio[0]))}${cursore('ar1', 'Antirollio post.', 0, 3, .1, r.antirollio[1], perc(r.antirollio[1]))}${cursore('as0', 'Abbassa davanti', 0, 45, 1, r.assetto[0] * 1000, r.assetto[0] * 1000 + ' mm')}${cursore('as1', 'Abbassa dietro', 0, 45, 1, r.assetto[1] * 1000, r.assetto[1] * 1000 + ' mm')}</div><div class="riga"><button id="ripr">Rimetti i valori di serie</button></div>`}`;
}
const SERR = v => Math.abs(v) < .03 ? 'giusto' : v < 0 ? 'lento ' + perc(-v) : 'stretto ' + perc(v);
const MUOVI = { auto: [['su', 'Scuotimento', -.07, .07, .002, v => Math.round(v * 1000) + ' mm'], ['be', 'Beccheggio', -2.5, 2.5, .1, v => it(v, 1) + '°'], ['ro', 'Rollio', -4, 4, .1, v => it(v, 1) + '°'], ['st', 'Sterzo', -30, 30, 1, v => v + '°']], moto: [['su', 'Comprimi insieme', -.035, .08, .001, v => Math.round(v * 1000) + ' mm'], ['be', 'Beccheggio', -4, 4, .1, v => it(v, 1) + ' cm'], ['la', 'Piega', -50, 50, 1, v => v + '°'], ['st', 'Sterzo', -25, 25, 1, v => v + '°']] };
const DEF = { auto: { su: 'Tutta la scocca sale o scende.', be: 'Il muso scende e la coda sale, o il contrario.', ro: 'La scocca si inclina di lato.', st: 'Fa girare l\'auto attorno alla verticale: quel movimento è l\'imbardata.' }, moto: { su: 'Le due sospensioni lavorano insieme.', be: 'Una sospensione si comprime e l\'altra si estende.', la: 'La moto si inclina verso l\'interno della curva.', st: 'Ruota attorno all\'asse del cannotto.' } };
const muovi = () => MUOVI[S.v].map(([k, n, a, b, p, f]) => cursore('man-' + k, n, a, b, p, S.man[k], f(S.man[k])) + `<small class="def">${DEF[S.v][k]}</small>`).join('') + `<p class="nota">Da tastiera, anche insieme: W e S beccheggio, A e D ${auto() ? 'rollio' : 'piega'}, Q ed E su e giù, frecce per lo sterzo. Le ruote restano a terra: guarda come cambiano gli angoli.</p><div class="riga"><button id="fermo">Torna in posizione di marcia</button></div>`;
function prova() {
  const o = opz(), t = o.tipo, c = S.caso, sel = []; if (c) return `<button class="main" id="vai">Prova il veicolo</button>${esitoProva()}`;
  sel.push(scelta('tipo', 'Prova', Object.entries(TEST).filter(([, x]) => typeof x === 'string' || x[S.v]).map(([k, x]) => [k, x[S.v] ?? x]), t), `<p class="nota">${OSSERVA[t][auto() ? 0 : 1]}</p>`); if (t !== 'accelerazione') sel.push(cursore('vel', 'Velocità', 20, t === 'scossa' ? 220 : 130, 1, o.v[t], kmh(o.v[t]))); if (t === 'curva') sel.push(cursore('R', 'Raggio della curva', 20, 120, 5, o.R, o.R + ' m')); if (t === 'frenata') sel.push(cursore('dec', 'Frenata richiesta', .2, 1.2, .05, o.dec, it(o.dec, 2) + ' g')); if (t === 'dosso') sel.push(cursore('h', 'Altezza del dosso', .01, .1, .005, o.h, Math.round(o.h * 1000) + ' mm'));
  if (t === 'accelerazione') { sel.push(cursore('acc', 'Gas: accelerazione richiesta', .1, 1.2, .05, o.acc, it(o.acc, 2) + ' g')); if (auto()) sel.push(scelta('motrici', 'Ruote motrici', [['ant', 'Anteriori'], ['post', 'Posteriori']], o.motrici)); }
  if (t === 'slalom') sel.push(cursore('passo', 'Distanza tra i coni', 12, 30, 1, o.passo, o.passo + ' m')); if (t === 'buca') sel.push(cursore('buca', 'Profondità della buca', .02, .12, .005, o.buca, Math.round(o.buca * 1000) + ' mm')); if (t === 'vento') sel.push(cursore('vento', 'Raffica di vento', 20, 120, 5, o.vento, kmh(o.vento))); if (t === 'scossa') sel.push(cursore('bauletto', 'Peso nel bauletto', 0, 40, 5, o.bauletto, o.bauletto + ' kg'));
  sel.push(`<div class="due">${scelta('fondo', 'Fondo', Object.entries(FONDI).map(([k, f]) => [k, f.nome]), o.fondo)}${auto() ? scelta('carico', 'Carico', [['nessuno', 'Solo guidatore'], ['passeggeri', 'Tre passeggeri'], ['bagagliaio', 'Bagagliaio, 150 kg'], ['tetto', 'Sul tetto, 120 kg']], o.carico) : scelta('passeggero', 'Passeggero', [[0, 'Nessuno'], [70, '70 kg']], o.passeggero)}</div>`); if (!auto()) sel.push(cursore('pilota', 'Peso del pilota', 50, 120, 5, o.pilota, o.pilota + ' kg'));
  return sel.join('') + `<div class="riga"><button class="main" id="vai">Esegui la prova</button></div>${esitoProva()}`;
}
const nomeProva = r => TEST[r.tipo][r.veicolo] ?? TEST[r.tipo];
/** condizioni della prova in poche parole */
function condizioni(r) {
  const o = r.opz, L = [r.tipo === 'accelerazione' ? `gas ${it(o.acc, 2)} g` : kmh(o.v), FONDI[o.fondo].nome.replace('Asfalto ', 'asfalto ')]; if (r.tipo === 'frenata') L.push(`frenata ${it(o.dec, 2)} g`); if (r.tipo === 'curva') L.push(`raggio ${o.R} m`); if (r.tipo === 'dosso') L.push(`dosso ${Math.round(o.h * 1000)} mm`); if (r.tipo === 'buca') L.push(`buca ${Math.round(o.buca * 1000)} mm`); if (r.tipo === 'slalom') L.push(`coni ogni ${o.passo} m`); if (r.tipo === 'vento') L.push(`vento ${kmh(o.vento)}`); if (r.tipo === 'accelerazione' && r.veicolo === 'auto') L.push(o.motrici === 'ant' ? 'trazione ant.' : 'trazione post.');
  if (r.veicolo === 'auto' && o.carico !== 'nessuno') L.push({ passeggeri: 'tre passeggeri', bagagliaio: 'bagagliaio carico', tetto: 'carico sul tetto' }[o.carico]); if (r.veicolo === 'moto') { if (o.pilota !== 75) L.push(`pilota ${o.pilota} kg`); if (o.passeggero) L.push('con passeggero'); if (o.bauletto && r.tipo === 'scossa') L.push(`bauletto ${o.bauletto} kg`); } return L;
}
const targa = r => `Prova ${r.n}: ${nomeProva(r)}<br><small>${condizioni(r).join(', ')}</small>`;
const NOMI = { tipo: 'sospensione posteriore', angoli: 'angoli', molla: 'molle', cedimento: 'altezza delle molle', amm: 'ammortizzatori', elettronici: 'ammortizzatori elettronici', pressione: 'pressione gomme', boccola: 'boccole', antirollio: 'barre antirollio', assetto: 'altezza da terra', precarico: 'precarico', compressione: 'freno in compressione', estensione: 'freno in estensione', sfilamento: 'steli sfilati', ant: 'sospensione anteriore', post: 'sospensione posteriore', ammSterzo: 'ammortizzatore di sterzo', gioco: 'cuscinetti di sterzo', stretti: 'cuscinetti di sterzo', olio: 'olio forcella', allineamento: 'tendicatena', squadrata: 'gomma posteriore', grippato: 'leveraggio' };
/** che cosa cambia tra due prove: condizioni e regolazioni */
function differenze(a, b) { const A = condizioni(a), B = condizioni(b), L = []; A.forEach(x => { if (!B.includes(x)) L.push(`solo nella ${a.n}: ${x}`); }); B.forEach(x => { if (!A.includes(x)) L.push(`solo nella ${b.n}: ${x}`); }); const R = [...new Set(Object.keys(a.reg).filter(k => JSON.stringify(a.reg[k]) !== JSON.stringify(b.reg[k])).map(k => NOMI[k] || k))]; if (R.length) L.push('regolazioni diverse: ' + R.join(', ')); return L; }
function esitoProva() {
  const r = S.run; if (!r || r.veicolo !== S.v) return ''; const a = S.sin, b = S.des, due = S.storia.length > 1, stesso = a && b && a !== b && a.tipo === b.tipo, voci = S.storia.map(x => [x.n, `${x.n}. ${nomeProva(x)}, ${condizioni(x).join(', ')}`]);
  return `<p class="nota" id="vecchia"${r.vecchia ? '' : ' hidden'}>Hai cambiato qualcosa: ripeti la prova per vedere l'effetto.</p><div class="scheda"><b>Prova ${r.n}</b>${frasi(r).map(x => `<p>${x}</p>`).join('')}</div>
  <div class="confr"><h3>Confronta due prove</h3>${due ? `<p class="nota">Le ultime prove restano qui da sole. Scegli quali mettere a sinistra e a destra.</p>${scelta('psin', 'A sinistra', voci, a?.n)}${scelta('pdes', 'A destra', voci, b?.n)}${a !== b ? `<ul>${(differenze(a, b).length ? differenze(a, b) : ['le due prove sono uguali']).map(x => `<li>${x}</li>`).join('')}</ul><div class="riga"><button id="aff" class="${S.affianca ? '' : 'main'}" aria-pressed="${S.affianca}">${S.affianca ? 'Torna a una sola finestra' : 'Guardale affiancate'}</button></div>` : '<p class="nota">Scegli due prove diverse.</p>'}${stesso ? `<table style="margin-top:10px"><thead><tr><th>Risultati</th><th>Prova ${a.n}</th><th>Prova ${b.n}</th></tr></thead><tbody>${confronto(a, b).map(x => `<tr><td>${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td></tr>`).join('')}</tbody></table>` : ''}` : '<p class="nota">Questa prova è già in memoria. Cambia una sola cosa, per esempio il fondo, e premi di nuovo il pulsante arancio: qui potrai affiancarle.</p>'}</div>
  ${scelta('voce', 'Grafico', Object.entries(VOCI[S.v]).map(([k, x]) => [k, x[0]]), S.voce)}<canvas class="grafico" id="graf"></canvas><div class="leg" id="leg"></div>`;
}

/* ---------- eventi del pannello ---------- */
let attesa = 0; const superata = () => { if (S.run) S.run.vecchia = true; const e = $('#vecchia'); if (e) e.hidden = false; };
const cambiaReg = () => { superata(); S.esito = null; attesa ||= requestAnimationFrame(() => { attesa = 0; ricalcola(); aggiornaMisure(); conseguenze(); }); };
/** ricorda le misure prima di toccare una variabile, per mostrare che cosa è cambiato insieme a lei */
function iniziaTocco(id) { const k = id + S.ruota + S.v; if (S.tocca?.k === k) return; $$('.cons').forEach(c => { c.innerHTML = ''; }); S.tocca = { k, id, b: mod.banco() }; }
const SOGLIA = { '°': .05, ' mm': 1, ' g': .02, '%': 2, ' bar': .05, ' giri': .02 };
function conseguenze() {
  const t = S.tocca, c = t && $('#c-' + t.id); if (!c || !INFO[t.id]) return; const b = mod.banco(), n = auto() ? ['AS', 'AD', 'PS', 'PD'] : ['ant.', 'post.'], L = [];
  for (const q of GRANDEZZE[S.v]) for (let i = 0; i < (q.unico ? 1 : n.length); i++) { if ((q.ant && i > 1) || (['carreggiata', 'centroRollio'].includes(q.id) && i % 2)) continue; const a = q.val(t.b, i), z = q.val(b, i), p = Math.abs(z - a) / (SOGLIA[q.u] || 1); if (p >= 1) L.push([p, `${q.it}${q.unico ? '' : ' ' + n[i]}: ${num(a, q.u)} → ${num(z, q.u)}`]); }
  const pe = b2 => auto() ? b2.map(x => x.carico) : b2.carichi; pe(b).forEach((z, i) => { const d = z - pe(t.b)[i]; if (Math.abs(d) >= 2) L.push([Math.abs(d) / 3, `Peso ${n[i]}: ${Math.round(z - d)} → ${Math.round(z)} kg`]); });
  L.sort((x, y) => y[0] - x[0]); c.innerHTML = `<b>Che cosa è cambiato, da fermo</b>` + (L.length ? L.slice(0, 7).map(x => `<span>${x[1]}</span>`).join('') + (L.length > 7 ? `<em>e altre ${L.length - 7} misure nella tabella</em>` : '') : '<em>Nessuna misura. L\'effetto si vede solo in movimento: fai una prova su strada.</em>');
}
function lega(id, fn, testo) { const e = $('#' + id); if (!e) return; e.addEventListener('input', () => { iniziaTocco(id); const v = e.type === 'range' ? +e.value : e.value; fn(v); if (testo) $(`#${id}-o`).value = testo(v); }); }
function collega() {
  $$('#side details[data-d]').forEach(d => d.addEventListener('toggle', () => { S.aperti[d.dataset.d] = d.open; if (d.dataset.d === 'tipo') curve(); }));
  const cambiaTipo = (campo, ruota) => v => { const r = reg(); r[campo] = v; if (campo === 'tipo') for (const i of [2, 3]) r.angoli[i] = { ...TIPI_AUTO[v].nom }; S.ruota = ruota; if (S.vista !== 'strada') S.vista = 'sospensione'; if (S.run) S.run.vecchia = true; S.tocca = null; ricalcola(); applica(); const y = $('#side').scrollTop; pannello(); $('#side').scrollTop = y; };
  lega('tp', auto() ? cambiaTipo('tipo', 2) : cambiaTipo('post', 1)); lega('ta', cambiaTipo('ant', 0)); lega('mc', v => { S.moto_c = v; curve(); }); curve();
  $$('#veh button').forEach(b => b.onclick = () => { if (b.dataset.k !== S.v) { S.v = b.dataset.k; S.caso = null; S.reg = nuovoReg(); svuota(); S.ruota = 0; S.man = { su: 0, be: 0, ro: 0, st: 0, la: 0 }; S.prima = null; S.ex = 1; if (S.vista === 'strada') S.vista = 'intero'; ricalcola(); applica(); pannello(); } });
  $$('#modo button').forEach(b => b.onclick = () => { if (b.dataset.k !== S.modo) { S.modo = b.dataset.k; esci(); } });
  $$('.caso').forEach(b => b.onclick = () => apri(casiDi(S.v).find(c => c.id === b.dataset.caso)));
  $$('#ruo button').forEach(b => b.onclick = () => { S.ruota = +b.dataset.k; applica(); pannello(); });
  $$('tr[data-g]').forEach(t => t.onclick = () => { const q = t.dataset.g, d = GRANDEZZE[S.v].find(x => x.id === q); S.g[S.v] = q; S.ex = 1; if (d.ant && S.ruota > 1) S.ruota -= 2; if (S.vista === 'strada') S.vista = 'banco'; applica(); pannello(); });
  if ($('#spiega')) spiega(); if (!mod) return; const r = reg(), i = S.ruota, o = opz();
  if (auto()) { for (const k of ['campanatura', 'convergenza', 'incidenza']) lega(k, v => { r.angoli[i][k] = v; if (S.g.auto !== k) { S.g.auto = k; S.ex = 1; const inf = $('tr.info'); $$('tr[data-g]').forEach(t => { const x = t.dataset.g === k; t.classList.toggle('scelta', x); if (x && inf) t.after(inf); }); spiega(); } cambiaReg(); }); lega('pres', v => { r.pressione[i] = v; cambiaReg(); }, v => it(v, 1) + ' bar'); lega('boc', v => { r.boccola[i] = v; cambiaReg(); }, v => it(v, 1) + ' mm'); lega('elet', v => { r.elettronici = !!v; cambiaReg(); }); lega('ced', v => { r.cedimento[i] = v / 1000; cambiaReg(); }, v => v + ' mm'); lega('amm', v => { r.amm[i] = v; cambiaReg(); }, perc); for (const k of [0, 1]) { lega('ar' + k, v => { r.antirollio[k] = v; cambiaReg(); }, perc); lega('as' + k, v => { r.assetto[k] = v / 1000; cambiaReg(); }, v => v + ' mm'); } }
  else { for (const k of [0, 1]) { lega('pre' + k, v => { r.precarico[k] = v; cambiaReg(); }, v => v + ' mm'); lega('com' + k, v => { r.compressione[k] = v; cambiaReg(); }, v => it(v, 2)); lega('est' + k, v => { r.estensione[k] = v; cambiaReg(); }, v => it(v, 2)); } for (const [id, k, f] of [['amms', 'ammSterzo', v => it(v, 1)], ['all', 'allineamento', v => it(v, 1) + ' mm'], ['oli', 'olio', perc], ['squ', 'squadrata', v => Math.round(v * 40) + ' mm'], ['gri', 'grippato', perc]]) lega(id, v => { r[k] = v; cambiaReg(); }, f); lega('mof', v => { r.molla[0] = v; cambiaReg(); }, perc); lega('serr', v => { r.stretti = Math.max(0, v); r.gioco = Math.max(0, -v); cambiaReg(); }, SERR); lega('sfi', v => { r.sfilamento = v; cambiaReg(); }, v => v + ' mm'); }
  for (const [k, , , , , f] of MUOVI[S.v]) lega('man-' + k, v => { S.man[k] = v; if (S.vista === 'strada') { S.vista = 'intero'; applica(); viste(); } aggiornaMisure(); }, f);
  const cl = (id, fn) => { const e = $('#' + id); if (e) e.onclick = fn; };
  cl('fermo', () => { for (const k in S.man) S.man[k] = 0; pannello(); }); cl('ripr', () => { S.reg[S.v] = nuovoReg()[S.v]; if (S.run) S.run.vecchia = true; ricalcola(); requestAnimationFrame(pannello); });
  cl('cmolla', () => { r.cedimento[i] = 0; r.molla[i] = 1; cambiaReg(); dillo(`Molla ${RUOTA.auto[i].toLowerCase()} sostituita.`); requestAnimationFrame(pannello); }); cl('camm', () => { r.amm[i] = 1; cambiaReg(); dillo(`Ammortizzatore ${RUOTA.auto[i].toLowerCase()} sostituito.`); requestAnimationFrame(pannello); });
  for (const [id, fn, t] of [['cboc', () => { r.boccola[i] = 0; }, () => `Boccole ${RUOTA.auto[i].toLowerCase()} sostituite.`], ['cbar', () => { r.antirollio = [1, 1]; }, () => 'Barra antirollio controllata e ricollegata.'], ['cmof', () => { r.molla[0] = 1; }, () => 'Molle della forcella sostituite.'], ['coli', () => { r.olio = 1; }, () => 'Olio della forcella cambiato.'], ['cgom', () => { r.squadrata = 0; }, () => 'Gomma posteriore nuova montata.'], ['clev', () => { r.grippato = 0; }, () => 'Leveraggio pulito e ingrassato.']]) cl(id, () => { S.tocca = null; fn(); cambiaReg(); dillo(t()); requestAnimationFrame(pannello); });
  cl('segna', () => { S.prima = mod.banco(); aggiornaMisure(); dillo('Misure segnate: ora sotto ogni voce scelta vedi il valore di prima.'); });
  lega('tipo', v => { o.tipo = v; pannello(); }); const s = superata; lega('vel', v => { o.v[o.tipo] = v; s(); }, kmh); lega('R', v => { o.R = v; s(); }, v => v + ' m'); lega('dec', v => { o.dec = v; s(); }, v => it(v, 2) + ' g'); lega('h', v => { o.h = v; s(); }, v => Math.round(v * 1000) + ' mm'); for (const [k, f] of [['acc', v => it(v, 2) + ' g'], ['passo', v => v + ' m'], ['buca', v => Math.round(v * 1000) + ' mm'], ['vento', kmh], ['bauletto', v => v + ' kg'], ['motrici']]) lega(k, v => { o[k] = v; s(); }, f); lega('fondo', v => { o.fondo = v; s(); }); lega('carico', v => { o.carico = v; cambiaReg(); }); lega('passeggero', v => { o.passeggero = +v; cambiaReg(); }); lega('pilota', v => { o.pilota = v; cambiaReg(); }, v => v + ' kg'); lega('voce', v => { S.voce = v; });
  cl('vai', esegui); const tieni = () => { const y = $('#side').scrollTop; pannello(); $('#side').scrollTop = y; }; cl('aff', () => { S.affianca = !S.affianca; S.vista = 'strada'; S.t = 0; S.play = true; applica(); tieni(); }); for (const [id, k] of [['psin', 'sin'], ['pdes', 'des']]) lega(id, v => { S[k] = S.storia.find(x => x.n === +v); S.t = 0; if (S.affianca && S.sin === S.des) S.affianca = false; if (S.vista === 'strada') applica(); tieni(); });
  cl('sugg', () => { S.sugg++; pannello(); }); cl('altro', esci); cl('consegna', consegna);
}
function svuota() { S.run = S.sin = S.des = S.tocca = null; S.storia = []; S.num = 0; S.affianca = false; }
function apri(c) { S.caso = c; S.reg = nuovoReg(); c.guasto(S.reg[S.v]); S.sugg = 0; S.esito = null; svuota(); S.ruota = 0; S.vista = 'intero'; for (const k in S.man) S.man[k] = 0; ricalcola(); S.prima = mod.banco(); applica(); pannello(); $('#side').scrollTop = 0; dillo('Comincia dalla prova: premi «Prova il veicolo» nel pannello.', '#vai'); }
function esci() { S.caso = null; S.reg = nuovoReg(); svuota(); S.prima = S.esito = null; if (S.vista === 'strada') S.vista = 'intero'; for (const k in S.man) S.man[k] = 0; ricalcola(); applica(); pannello(); }
function consegna() {
  const manca = daSistemare(S.caso, mod.banco(), reg()); if (manca.length) { dillo(S.run ? `Non è ancora a posto: ${manca.length === 1 ? 'una misura è' : manca.length + ' misure sono'} fuori norma. Controlla i valori rossi, oppure chiedi un suggerimento.` : 'Il difetto c\'è ancora. Non hai provato il veicolo: comincia da lì.', S.run ? '#d-mis' : '#vai'); return; }
  if (!S.run || S.run.vecchia) { dillo('Le misure ora sono giuste. Prima di consegnare ripeti la prova su strada.', '#vai'); return; }
  S.esito = true; pannello(); $('#side').scrollTop = 0;
}
function esegui() {
  $('#msg').hidden = true;
  const o = opz(), c = S.caso, prec = S.run; const r = copia(reg()), t = c ? c.prova.tipo : o.tipo, q = c ? { ...c.prova.opz, ...(c.pilota ? { pilota: c.pilota } : {}) } : { ...o, v: o.v[t] };
  S.run = (auto() ? provaAuto : provaMoto)(t, r, q); S.run.n = ++S.num; S.run.reg = r; S.storia.push(S.run); if (S.storia.length > 8) S.storia.splice(c ? 1 : 0, 1);
  S.des = S.run; S.sin = c ? S.storia[0] : [...S.storia].reverse().find(x => x !== S.run && x.tipo === t) || S.storia.at(-2) || null; S.affianca = !!(c && prec); S.vista = 'strada'; S.t = 0; S.play = true; if (c && t === 'dosso') S.voce = 'esc'; S.voce = t === 'scossa' ? 'sterzo' : t === 'buca' || t === 'dosso' ? 'esc' : !auto() && ['curva', 'slalom', 'corsia'].includes(t) ? 'rollio' : S.voce; if (t === 'libero') S.voce = 'sterzo'; applica(); const y = $('#side').scrollTop; pannello(); $('#side').scrollTop = y;
}
let quando; function dillo(t, sel) { const m = $('#msg'); m.hidden = false; m.firstElementChild.textContent = t; clearTimeout(quando); quando = setTimeout(() => m.hidden = true, 7000); if (sel) requestAnimationFrame(() => { const e = $(sel); if (!e) return; if (e.tagName === 'DETAILS') e.open = true; const d = e.closest('details'); if (d) d.open = true; e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); e.classList.remove('lamp'); void e.offsetWidth; e.classList.add('lamp'); }); }
$('#msg button').onclick = () => $('#msg').hidden = true;

/* ---------- misure ---------- */
function aggiornaMisure() {
  if (!$('#m-peso-0') || !mod) return; const f = posaFerma(), b = mod.banco(f), n = auto() ? 4 : 2; rifMis = b;
  for (const q of GRANDEZZE[S.v]) for (let i = 0; i < (q.unico ? 1 : n); i++) { const e = $(`#m-${q.id}-${i}`), no = q.ant && i > 1, v = no ? 0 : q.val(b, i), ok = no || !q.norma || S.caso?.salvo?.includes(q.id) ? null : q.norma(v, i, reg()); e.textContent = no ? '–' : num(v, q.u); e.className = ok == null ? '' : ok ? 'ok' : 'ko'; }
  for (let i = 0; i < n; i++) $('#m-peso-' + i).textContent = Math.round(auto() ? b[i].carico : b.carichi[i]) + ' kg';
  const q = GRANDEZZE[S.v].find(x => x.id === S.g[S.v]), p = S.prima, e = $('#pd');
  // evidenzia l'effetto che vale con i valori di adesso
  const lato = (v, t) => !t ? 0 : v > t[1] + .005 ? 1 : v < t[0] - .005 ? -1 : 0, ig = q.unico ? 0 : q.ant ? S.ruota % 2 : S.ruota;
  $$('.eff').forEach(d => { const k = d.dataset.e; if (k === 'g') { const t = centro(q.id, ig, reg(), S.v); accendi(d, lato(q.val(b, ig), t)); } else if (REGISTRI[k] && S.caso) accendi(d, 0); else if (REGISTRI[k]) { const v = +$('#' + k).value, z = REGISTRI[k][2]; accendi(d, Math.abs(v - z) < 1e-6 ? 0 : Math.sign(v - z)); } else accendi(d, lato(b[S.ruota][k], centro(k, S.ruota, reg(), 'auto'))); }); if (e) e.textContent = (p ? 'Prima: ' + (q.n || [0]).map(i => num(q.val(p, i), q.u)).join('  ') : '') + (mosso() ? (p ? '. ' : '') + 'Valori nella posizione spostata, non in quella di marcia.' : '');
  if (auto()) for (const k of ['campanatura', 'convergenza', 'incidenza']) { const o = $(`#${k}-o`); if (o) { const v = b[S.ruota][k], d = GRANDEZZE.auto.find(x => x.id === k); o.value = num(v, '°'); o.className = d.norma(v, S.ruota, reg()) ? 'ok' : 'ko'; } }
}

/* ---------- viste, telecamere, lettore ---------- */
const VI = [['intero', 'Veicolo intero'], ['sospensione', 'Sospensione'], ['banco', 'Banco assetto'], ['strada', 'Prova su strada']], CAM = [['esterna', 'Esterna'], ['laterale', 'Laterale'], ['frontale', 'Frontale'], ['alto', 'Dall\'alto'], ['sospensione', 'Sospensione'], ['guida', 'Guida']];
function viste() {
  const ghost = S.vista !== 'sospensione' || !auto(); $('#viste').innerHTML = VI.map(([k, t]) => `<button data-v="${k}" aria-pressed="${k === S.vista}">${t}</button>`).join('') + (ghost ? `<button id="corpo">${{ piena: 'Rendi trasparente', trasparente: 'Nascondi scocca', nascosta: 'Mostra tutto' }[S.corpo]}</button>` : ''); $('#viste').querySelectorAll('[data-v]').forEach(b => b.onclick = () => vista(b.dataset.v)); const c = $('#corpo'); if (c) c.onclick = () => { S.corpo = { piena: 'trasparente', trasparente: 'nascosta', nascosta: 'piena' }[S.corpo]; applica(); viste(); };
  $('#player').hidden = S.vista !== 'strada'; $('#ader').hidden = S.vista !== 'strada' || !S.run || S.run.tipo === 'scossa'; $('#cams').innerHTML = CAM.map(([k, t]) => `<button data-c="${k}" aria-pressed="${k === scena.camS}">${t}</button>`).join(''); $$('#cams button').forEach(b => b.onclick = () => { camera(b.dataset.c); }); $('#job').hidden = !S.caso; if (S.caso) { $('#jobT').textContent = 'Che cosa dice il cliente'; $('#jobP').textContent = S.caso.segnalazione; }
}
function camera(k) { scena.camS = k; if (k === 'sospensione' && S.corpo === 'piena') S.corpo = 'trasparente'; if (k === 'guida') S.corpo = 'piena'; applica(); viste(); }
function vista(v) { if (v === 'strada' && !S.run) { S.aperti.prova = true; if (S.modo === 'guidata' && !S.caso) dillo('Prima scegli un cliente nel pannello.', '.caso'); else { $('#d-prova').open = true; dillo('Non c\'è ancora una prova: premi il pulsante arancio nel pannello.', '#vai'); } return; } S.vista = v; if (v === 'banco' && S.corpo === 'piena') S.corpo = 'trasparente'; if (v === 'intero') S.corpo = 'piena'; if (v === 'sospensione' && !auto() && S.corpo === 'piena') S.corpo = 'trasparente'; applica(); viste(); }
function applica() { scena.imposta(S.v, S.vista, S.ruota); scena.v3d.corpo(S.vista === 'sospensione' && auto() ? 'nascosta' : S.corpo); $('#linea').hidden = !(S.vista === 'strada' && coppia().length > 1); if (coppia().length > 1) { $('#nA').innerHTML = targa(S.sin); $('#nB').innerHTML = targa(S.des); } if (S.vista === 'strada') scena.strada.prepara(coppia()); else scena.ang.vuoto(); }
$('#play').onclick = () => { if (S.t >= durata()) S.t = 0; S.play = !S.play; }; $('#rip').onclick = () => { S.t = 0; S.play = true; }; $('#lento').onclick = () => { S.lento = !S.lento; $('#lento').setAttribute('aria-pressed', S.lento); }; $('#tempo').oninput = e => { S.play = false; S.t = +e.target.value * durata(); };
const coppia = () => S.affianca && S.sin && S.des && S.sin !== S.des ? [S.sin, S.des] : [S.run], durata = () => S.run ? Math.max(...coppia().map(r => r.fr.at(-1).t)) : 1;
const premuti = new Set(), scrive = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range';
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || scrive(e)) return; const k = e.key.toLowerCase(); if (k.startsWith('arrow') && e.target.type === 'range') return; if (S.vista === 'strada') { if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('#play').click(); } if (k === 'r') $('#rip').click(); if (k === 'l') $('#lento').click(); if (k === 'c') camera(CAM[(CAM.findIndex(x => x[0] === scena.camS) + 1) % CAM.length][0]); if (k === 'arrowleft' || k === 'arrowright') { S.play = false; S.t = clamp(S.t + (k === 'arrowleft' ? -.02 : .02), 0, durata()); } return; } if ('wasdqe'.includes(k) || k.startsWith('arrow')) { premuti.add(k); if (k.startsWith('arrow')) e.preventDefault(); } });
addEventListener('keyup', e => premuti.delete(e.key.toLowerCase())); addEventListener('blur', () => premuti.clear());
function tasti(dt) {
  if (!premuti.size || S.modo !== 'esplora' || S.vista === 'strada') return; const p = (a, b) => (premuti.has(a) ? 1 : 0) - (premuti.has(b) ? 1 : 0), M = Object.fromEntries(MUOVI[S.v].map(x => [x[0], x])), va = (k, d) => { if (!d) return; const [, , a, b, , f] = M[k]; S.man[k] = clamp(S.man[k] + d * (b - a) * .5 * dt, a, b); const e = $('#man-' + k); if (e) { e.value = S.man[k]; $(`#man-${k}-o`).value = f(+(+S.man[k]).toFixed(k === 'su' ? 3 : k === 'st' || k === 'la' ? 0 : 1)); } };
  va('be', p('w', 's')); va(auto() ? 'ro' : 'la', auto() ? p('d', 'a') : p('a', 'd')); va('su', p('q', 'e')); va('st', p('arrowleft', 'arrowright')); aggiornaMisure();
}

/* ---------- ciclo ---------- */
const mescola = (a, b, k) => { const o = { ...a }; for (const q in a) { const x = a[q], y = b[q]; if (typeof x === 'number') o[q] = x + (y - x) * k; else if (Array.isArray(x) && typeof x[0] === 'number') o[q] = x.map((v, i) => v + (y[i] - v) * k); } return o; };
const fotogramma = (r, t) => { const i = clamp(t * 100, 0, r.fr.length - 1.001), n = i | 0; return mescola(r.fr[n], r.fr[n + 1], i - n); };
function posaOfficina(vp) {
  const f = posaFerma(), v = scena.v3d, id = S.g[S.v], q = GRANDEZZE[S.v].find(x => x.id === id); v.g.position.set(0, 0, 0); v.g.rotation.set(0, 0, 0); scena.strada.scia(0, null); scena.strada.scia(1, null); let ok, val, i = q.unico ? 0 : S.ruota;
  if (auto()) { const P = v.posa(disegno(), f, S.man.st * D, 0, mod.zg); scena.ang.vuoto(); val = q.val(rifMis, i); scena.ang.auto(id, i, P, v.scocca, { v: val, h: mod.h + f.y, zg: mod.zg }); ok = q.norma?.(val, i, reg()); scena.piastre.forEach((p, k) => p.position.set(P[k].impronta[0], .004, P[k].impronta[2])); scena.carichi(P.map((p, k) => V(p.impronta[0] + (k % 2 ? -.34 : .34), .01, p.impronta[2])), S.vista === 'banco' ? mod.fermo.Fz : null, .0014); }
  else { const sf = reg().sfilamento / 1000; v.sag = id === 'sagStatico' ? rifMis.sagStatico : f.p.map(p => p * 1000); v.posa({ ...f, y: f.y - sf * .45, th: f.th + sf / 1.41 }, { la: S.man.la * D, st: S.man.st * D, mod, zg: mod.zg, pilota: S.vista === 'intero' && id !== 'sagStatico', sf: reg().sfilamento }); v.tiro = mod.tiro(f.p[1]); v.hg = mod.h + f.y; v.zgw = mod.zg; scena.ang.vuoto(); if (Math.abs(S.man.la) < 1) scena.ang.moto(id, i, v); val = q.val(rifMis, i); ok = q.norma?.(val, i, reg()); scena.carichi([V(-.42, .01, .71), V(-.42, .01, -.70)], S.vista === 'banco' ? mod.fermo.Fz : null, .0022); }
  scena.ang.colore(ok); scena.dopo = () => { if (scena.ang.punto) scena.etichetta('g', scena.ang.punto, `${q.it} ${num(val, q.u)}${S.ex > 1 ? '  (disegno ×' + S.ex + ')' : ''}`, ok == null ? '' : ok ? 'ok' : 'ko', vp); if (S.vista === 'banco') etCarichi(mod.fermo.Fz, 'b', vp); };
}
const etCarichi = (Fz, k, vp) => Fz.forEach((F, i) => scena.etichetta(k + i, scena.fr[i].top, Math.round(F / G) + ' kg', 'kg', vp));
const posaStrada = (r, k) => vp => {
  const f = fotogramma(r, S.t), v = scena.v3d, i = Math.min(r.fr.length - 1, Math.round(S.t * 100)), giro = f.dist / (auto() ? AUTO.raggio : MOTO.raggio[1]); v.g.position.set(f.X, 0, f.Z); v.g.rotation.set(0, f.psi, 0); scena.strada.mostra(r); let P;
  if (auto()) { const p = v.posa(r.a, f, f.d, giro, r.a.zg); P = p.map((q, j) => V(q.impronta[0] + (j % 2 ? -.3 : .3), .02, q.impronta[2])); } else { v.posa(f, { mod: r.a, la: f.la, st: f.d, giro, zg: r.a.zg, sf: r.a.reg.sfilamento, testa: scena.camS !== 'guida' }); P = [V(-.3, .02, .71), V(-.3, .02, -.70)]; }
  v.g.updateMatrixWorld(true); P.forEach(p => p.applyMatrix4(v.g.matrixWorld)); const gui = scena.camS === 'guida'; scena.ang.vuoto(); scena.carichi(P, gui ? null : f.Fz, auto() ? .0014 : .0022); scena.strada.scia(0, r, i); scena.strada.scia(1, null); scena.vento(f, f.vento, !auto()); scena.telecamera(f, S.v); scena.dopo = () => { if (!gui) etCarichi(f.Fz, 's' + k, vp); };
};
function aderenza(r, f) {
  const c = $('#cerchi'); if (!c.clientWidth) return; const mu = FONDI[r.opz.fondo].mu; if (auto()) { disegnaCerchi(c, f.Fz.map((F, i) => { const P = F < 5 ? 1e9 : picco(F, mu, AUTO.gomma); return { x: f.Fy[i] / P, z: f.Fx[i] / P }; }), ['AS', 'AD', 'PS', 'PD']); return; }
  const T = f.Fz[0] + f.Fz[1] || 1, ge = Math.hypot(G, f.ay) / G; disegnaCerchi(c, f.Fz.map((F, i) => { const P = F < 5 ? 1e9 : mu * MOTO.gomma.mu * F; return { x: r.a.M * f.ay * F / T / P * ge, z: f.Fx[i] / P }; }), ['Anteriore', 'Posteriore']);
}
let ultimo = performance.now(), tg = 0;
function ciclo(ora) {
  requestAnimationFrame(ciclo); const dt = Math.min(.1, (ora - ultimo) / 1000); ultimo = ora; if (document.hidden) return; tasti(dt);
  if (S.vista === 'strada' && S.run) {
    const T = durata(); if (S.play) { S.t += dt * (S.lento ? .2 : 1); if (S.t >= T) { S.t = T; S.play = false; } } const c = coppia(); scena.disegna(dt, c.map((r, i) => posaStrada(r, i))); $('#tempo').value = S.t / T; const pl = $('#play'), sm = S.play ? '❚❚' : '▶'; if (pl.textContent !== sm) pl.textContent = sm;
    if (ora - tg > 50) { tg = ora; const f = fotogramma(c.at(-1), S.t), g = $('#graf'); $('#leggi').value = `${Math.round(f.u * 3.6)} km/h  ${auto() ? 'rollio ' + it((f.ph - c.at(-1).a.fermo.ph) / D, 1) : 'piega ' + it(Math.abs(f.la) / D, 0)}°  ${it(S.t, 1)} s`; $('#ader').hidden = c.length > 1 || S.run.tipo === 'scossa'; aderenza(S.run, f); if (g && $('#d-prova')?.open) disegnaGrafico(g, $('#leg'), c.length > 1 ? [c[1], c[0]] : c, VOCI[S.v][S.voce] ? S.voce : 'carico', S.t); }
  } else scena.disegna(dt, [posaOfficina]);
}
ricalcola(); applica(); scena.subito(); pannello(); requestAnimationFrame(t => { ultimo = t; ciclo(t); $('#load').hidden = true; });
window.__app = { S, scena, get mod() { return mod; } };
