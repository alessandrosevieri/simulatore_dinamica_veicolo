// LEZIONI, parte di calcolo: dai valori scritti in lezioni.js allo stato del veicolo e della prova.
import { regolazioniAuto, Auto, provaAuto } from './fisica/auto.js';
import { regolazioniMoto, Moto, provaMoto } from './fisica/moto.js';
import { AUTO, MOTO } from './dati.js';
import { GRANDEZZE, num } from './grandezze.js';
import { TIPI_AUTO } from './fisica/tipi-auto.js';
import { TIPI_ANT, TIPI_POST } from './fisica/tipi-moto.js';
import { confronto } from './esiti.js';
export const RUOTE = { AS: 0, AD: 1, PS: 2, PD: 3 };
const VEL = { auto: { frenata: 70, curva: 60, dosso: 40, accelerazione: 5, slalom: 45, corsia: 70, buca: 40, vento: 110, libero: 80 }, moto: { frenata: 70, curva: 50, dosso: 30, accelerazione: 18, slalom: 40, corsia: 60, buca: 40, vento: 90, scossa: 110, libero: 70 } };
const OPZ = { auto: { fondo: 'asciutto', carico: 'nessuno', R: 60, dec: .8, h: .06, acc: .45, motrici: 'ant', passo: 18, vento: 80, buca: .07 }, moto: { fondo: 'asciutto', pilota: 75, passeggero: 0, bauletto: 0, R: 40, dec: .8, h: .03, acc: .7, passo: 16, vento: 60, buca: .06 } };
const DI_OPZ = ['R', 'dec', 'h', 'acc', 'motrici', 'passo', 'buca', 'vento', 'fondo', 'carico', 'pilota', 'passeggero', 'bauletto'];
/** come si scrive ogni regolazione: k = nome breve, senza ruota */
const REG = {
  camp: (r, x, i) => { r.angoli[i].campanatura = x; }, conv: (r, x, i) => { r.angoli[i].convergenza = x; }, inc: (r, x, i) => { r.angoli[i].incidenza = x; },
  pres: (r, x, i) => { r.pressione[i] = x; }, boc: (r, x, i) => { r.boccola[i] = x; }, amm: (r, x, i) => { r.amm[i] = x; }, ced: (r, x, i) => { r.cedimento[i] = x / 1000; },
  ar0: (r, x) => { r.antirollio[0] = x; }, ar1: (r, x) => { r.antirollio[1] = x; }, as0: (r, x) => { r.assetto[0] = x / 1000; }, as1: (r, x) => { r.assetto[1] = x / 1000; }, elet: (r, x) => { r.elettronici = !!x; },
  pre0: (r, x) => { r.precarico[0] = x; }, pre1: (r, x) => { r.precarico[1] = x; }, com0: (r, x) => { r.compressione[0] = x; }, com1: (r, x) => { r.compressione[1] = x; }, est0: (r, x) => { r.estensione[0] = x; }, est1: (r, x) => { r.estensione[1] = x; },
  sfi: (r, x) => { r.sfilamento = x; }, amms: (r, x) => { r.ammSterzo = x; }, serr: (r, x) => { r.stretti = Math.max(0, x); r.gioco = Math.max(0, -x); }, all: (r, x) => { r.allineamento = x; }, mof: (r, x) => { r.molla[0] = x; }, oli: (r, x) => { r.olio = x; }, squ: (r, x) => { r.squadrata = x; }, gri: (r, x) => { r.grippato = x; },
  ta: (r, x) => { r.ant = x; }, tp: (r, x, i, v) => { if (v === 'moto') { r.post = x; return; } r.tipo = x; for (const k of [2, 3]) r.angoli[k] = { ...TIPI_AUTO[x].nom }; }
};
/** 'amm.*' vale per tutte le ruote, 'conv.ant' per le due davanti, 'conv.post' per le due dietro */
export const apri = set => Object.fromEntries(Object.entries(set).flatMap(([k, x]) => { const [a, w] = k.split('.'); return !w || a === 'm' ? [[k, x]] : (w === '*' ? ['AS', 'AD', 'PS', 'PD'] : w === 'ant' ? ['AS', 'AD'] : w === 'post' ? ['PS', 'PD'] : [w]).map(q => [`${a}.${q}`, x]); }));
/** stato completo al passo k: valori di serie + quelli della lezione + quelli del passo */
export function stato(L, k) {
  const S = { ...apri(L.base || {}), ...apri(L.passi[k].set || {}) }, r = L.v === 'auto' ? regolazioniAuto() : regolazioniMoto(), o = { ...OPZ[L.v] }, m = { su: 0, be: 0, ro: 0, st: 0, la: 0 }; let v = L.t ? VEL[L.v][L.t] : 0;
  for (const [q, x] of Object.entries(S)) { const [a, w] = q.split('.'); if (a === 'vel') v = x; else if (a === 'm') m[w] = x; else if (DI_OPZ.includes(a)) o[a] = x; else if (REG[a]) REG[a](r, x, RUOTE[w], L.v); else throw Error('comando sconosciuto: ' + q); }
  return { set: S, reg: r, opz: o, v, man: m };
}
export const veicoloDi = (L, s) => L.v === 'auto' ? new Auto(s.reg, s.opz.carico) : new Moto(s.reg, s.opz);
const D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** sospensioni mosse a mano, a veicolo fermo. m: su in metri, be (gradi per l'auto, cm per la moto), ro in gradi */
export function posaMossa(mod, m, auto) {
  const f = mod.fermo; if (auto) { const y = f.y - m.su, th = f.th + m.be * D, ph = f.ph + m.ro * D, e = f.zu.map((z, i) => clamp(z - (y - ((i < 2 ? 1 : -1) * AUTO.passo / 2 - mod.zg) * th + (i % 2 ? -1 : 1) * AUTO.carreggiata / 2 * ph), -.1, .1)); return { ...f, y, th, ph, e }; }
  const p = [clamp(f.p[0] + m.su + m.be / 100, 0, mod.corsa[0]), clamp(f.p[1] + m.su - m.be / 100, 0, MOTO.corsa[1])]; return { ...f, ...mod.posaCorse(p) };
}
/** le misure che la lezione chiede di leggere: [[nome, ruota, testo], ...] */
export function letture(L, k) {
  const s = stato(L, k), auto = L.v === 'auto', mod = veicoloDi(L, s), b = mod.banco(posaMossa(mod, s.man, auto));
  return L.leggi.map(([id, w]) => { const i = auto ? RUOTE[w] : w, nome = auto ? w : ['anteriore', 'posteriore'][w]; if (id === 'peso') return ['Peso sulla ruota ' + w, Math.round(auto ? b[i].carico : b.carichi[i]) + ' kg']; const q = GRANDEZZE[L.v].find(x => x.id === id); return [q.it + (q.unico ? '' : ' ' + nome), num(q.val(b, i), q.u)]; });
}

/* ---------- istruzioni e controllo ---------- */
const it = (x, d) => (Math.abs(x) < .5 * 10 ** -d ? 0 : x).toFixed(d).replace('.', ',').replace('-', '−'), mm = x => Math.round(x * 1000) + ' mm', pc = x => Math.round(x * 100) + '%', gr = d => x => it(x, d) + '°', serr = v => Math.abs(v) < .03 ? 'giusto' : v < 0 ? 'lento ' + pc(-v) : 'stretto ' + pc(v), voce = o => x => o[x];
/** per ogni valore: sezione del pannello, nome del comando come si legge nell'app, id del comando, come si scrive, tolleranza */
export const COMANDI = {
  vel: ['prova', 'Velocità', 'vel', x => x + ' km/h', .5], R: ['prova', 'Raggio della curva', 'R', x => x + ' m', 1], dec: ['prova', 'Frenata richiesta', 'dec', x => it(x, 2) + ' g', .02], h: ['prova', 'Altezza del dosso', 'h', mm, .002], acc: ['prova', 'Gas: accelerazione richiesta', 'acc', x => it(x, 2) + ' g', .02], passo: ['prova', 'Distanza tra i coni', 'passo', x => x + ' m', .4], buca: ['prova', 'Profondità della buca', 'buca', mm, .002], vento: ['prova', 'Raffica di vento', 'vento', x => x + ' km/h', 2],
  motrici: ['prova', 'Ruote motrici', 'motrici', voce({ ant: 'Anteriori', post: 'Posteriori' })], fondo: ['prova', 'Fondo', 'fondo', voce({ asciutto: 'Asfalto asciutto', bagnato: 'Asfalto bagnato', sconnesso: 'Asfalto sconnesso' })], carico: ['prova', 'Carico', 'carico', voce({ nessuno: 'Solo guidatore', passeggeri: 'Tre passeggeri', bagagliaio: 'Bagagliaio, 150 kg', tetto: 'Sul tetto, 120 kg' })], pilota: ['prova', 'Peso del pilota', 'pilota', x => x + ' kg', 2], passeggero: ['prova', 'Passeggero', 'passeggero', x => x ? x + ' kg' : 'Nessuno', 1], bauletto: ['prova', 'Peso nel bauletto', 'bauletto', x => x + ' kg', 2],
  camp: ['reg', 'Campanatura', 'campanatura', gr(2), .06], conv: ['reg', 'Convergenza', 'convergenza', gr(2), .06], inc: ['reg', 'Incidenza', 'incidenza', gr(1), .11], pres: ['reg', 'Pressione della gomma', 'pres', x => it(x, 1) + ' bar', .06], boc: ['reg', 'Boccole consumate: gioco', 'boc', x => it(x, 0) + ' mm', .3], amm: ['reg', 'Efficacia dell\'ammortizzatore', 'amm', pc, .03], ced: ['reg', 'Molla ceduta: altezza persa', 'ced', x => x + ' mm', .6],
  ar0: ['reg', 'Antirollio ant.', 'ar0', pc, .06], ar1: ['reg', 'Antirollio post.', 'ar1', pc, .06], as0: ['reg', 'Abbassa davanti', 'as0', x => x + ' mm', .6], as1: ['reg', 'Abbassa dietro', 'as1', x => x + ' mm', .6], elet: ['reg', 'Ammortizzatori', 'elet', x => x ? 'A controllo elettronico' : 'Tradizionali'],
  pre0: ['reg', 'Davanti, Precarico molla', 'pre0', x => x + ' mm', .6], pre1: ['reg', 'Dietro, Precarico molla', 'pre1', x => x + ' mm', .6], com0: ['reg', 'Davanti, Freno in compressione', 'com0', x => it(x, 2) + ' giri', .03], com1: ['reg', 'Dietro, Freno in compressione', 'com1', x => it(x, 2) + ' giri', .03], est0: ['reg', 'Davanti, Freno in estensione', 'est0', x => it(x, 2) + ' giri', .03], est1: ['reg', 'Dietro, Freno in estensione', 'est1', x => it(x, 2) + ' giri', .03],
  sfi: ['reg', 'Steli sfilati nelle piastre', 'sfi', x => x + ' mm', .6], amms: ['reg', 'Ammortizzatore di sterzo', 'amms', x => it(x, 1), .3], serr: ['reg', 'Serraggio dei cuscinetti di sterzo', 'serr', serr, .03], all: ['reg', 'Tendicatena: differenza tra i lati', 'all', x => it(x, 1) + ' mm', .3], mof: ['reg', 'Molle della forcella: rigidezza', 'mof', pc, .03], oli: ['reg', 'Olio della forcella: efficacia', 'oli', pc, .03], squ: ['reg', 'Gomma posteriore consumata piatta', 'squ', x => Math.round(x * 40) + ' mm', .05], gri: ['reg', 'Leveraggio posteriore grippato', 'gri', pc, .05],
  tp: ['tipo', 'Dietro', 'tp', x => (TIPI_AUTO[x] || TIPI_POST[x]).nome], ta: ['tipo', 'Davanti', 'ta', x => TIPI_ANT[x].nome], m: ['muovi', '', '', null, .11]
};
const MUOVI = { auto: { su: ['Scuotimento', mm], be: ['Beccheggio', gr(1)], ro: ['Rollio', gr(1)] }, moto: { su: ['Comprimi insieme', mm], be: ['Beccheggio', x => it(x, 1) + ' cm'] } };
/** valore di una voce in uno stato {reg, opz, v, man} */
export function leggi(k, s, v) {
  const [a, w] = k.split('.'), r = s.reg, i = RUOTE[w];
  if (a === 'vel') return s.v; if (a === 'm') return s.man[w]; if (DI_OPZ.includes(a)) return s.opz[a];
  return { camp: () => r.angoli[i].campanatura, conv: () => r.angoli[i].convergenza, inc: () => r.angoli[i].incidenza, pres: () => r.pressione[i], boc: () => r.boccola[i], amm: () => r.amm[i], ced: () => r.cedimento[i] * 1000, ar0: () => r.antirollio[0], ar1: () => r.antirollio[1], as0: () => r.assetto[0] * 1000, as1: () => r.assetto[1] * 1000, elet: () => r.elettronici ? 1 : 0, pre0: () => r.precarico[0], pre1: () => r.precarico[1], com0: () => r.compressione[0], com1: () => r.compressione[1], est0: () => r.estensione[0], est1: () => r.estensione[1], sfi: () => r.sfilamento, amms: () => r.ammSterzo, serr: () => r.stretti - r.gioco, all: () => r.allineamento, mof: () => r.molla[0], oli: () => r.olio, squ: () => r.squadrata, gri: () => r.grippato, ta: () => r.ant, tp: () => v === 'auto' ? r.tipo : r.post }[a]();
}
const uguali = (k, a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= (k === 'm.su' ? .0015 : COMANDI[k.split('.')[0]][4] ?? .001) : (a || 0) == (b || 0);
/** tutte le voci che la lezione tocca, in un passo qualunque */
const voci = L => [...new Set(L.passi.flatMap((p, k) => Object.keys(stato(L, k).set)))];
/** istruzioni del passo k: [{testo, sez, id, ruota, chiavi}]. Al primo passo ci sono tutte, dopo solo quelle che cambiano */
export function istruzioni(L, k) {
  const ora = stato(L, k), prima = k ? stato(L, k - 1) : null, G = new Map();
  for (const q of voci(L)) { const x = leggi(q, ora, L.v); if (prima ? uguali(q, x, leggi(q, prima, L.v)) : false) continue; const [a, w] = q.split('.'), g = a + (a === 'm' ? w : '') + '|' + x; if (!G.has(g)) G.set(g, { a, x, w: [], chiavi: [] }); const o = G.get(g); if (w && a !== 'm') o.w.push(w); o.chiavi.push(q); }
  return [...G.values()].map(({ a, x, w, chiavi }) => { if (a === 'm') { const w2 = chiavi[0].split('.')[1], [n, f] = MUOVI[L.v][w2]; return { sez: 'muovi', id: 'man-' + w2, ruota: null, chiavi, nome: n, valore: f(x), dove: '' }; } const [sez, nome, id, f] = COMANDI[a]; return { sez, id, chiavi, nome, valore: f(x), ruota: w.length ? RUOTE[w[0]] : null, ruote: w, dove: w.length === 4 ? 'su tutte e quattro le ruote' : w.length === 2 ? `sulle ruote ${w.join(' e ')}` : w.length ? `sulla ruota ${w[0]}` : '' }; });
}
/** true se l'istruzione è eseguita nello stato s */
export const fatta = (L, k, ist, s) => { const v = stato(L, k); return ist.chiavi.every(q => uguali(q, leggi(q, s, L.v), leggi(q, v, L.v))); };
/** voci diverse da quelle della lezione, comprese quelle che la lezione non nomina */
export function fuoriPosto(L, k, s) {
  const v = stato(L, k), ang = ['AS', 'AD', 'PS', 'PD'], T = L.v === 'auto' ? [...ang.flatMap(w => ['camp', 'conv', 'pres', 'boc', 'amm', 'ced'].map(a => `${a}.${w}`)), 'inc.AS', 'inc.AD', 'ar0', 'ar1', 'as0', 'as1', 'elet', 'tp', 'carico'] : ['pre0', 'pre1', 'com0', 'com1', 'est0', 'est1', 'sfi', 'amms', 'serr', 'all', 'mof', 'oli', 'squ', 'gri', 'ta', 'tp', 'passeggero', 'pilota'];
  if (L.t) T.push('vel', 'fondo', ...({ frenata: ['dec'], curva: ['R'], dosso: ['h'], accelerazione: L.v === 'auto' ? ['acc', 'motrici'] : ['acc'], slalom: ['passo'], buca: ['buca'], vento: ['vento'], scossa: ['bauletto'] }[L.t] || [])); else T.push('m.su', 'm.be', ...(L.v === 'auto' ? ['m.ro'] : []));
  if (L.t === 'accelerazione') T.splice(T.indexOf('vel'), 1);
  return T.filter(q => !uguali(q, leggi(q, s, L.v), leggi(q, v, L.v)));
}
export const NOME_PROVA = { frenata: 'Rettilineo e frenata', accelerazione: 'Accelerazione', libero: { auto: 'Rettilineo a volante libero', moto: 'Rettilineo' }, curva: 'Curva a sinistra', slalom: 'Slalom', corsia: 'Cambio di corsia improvviso', dosso: { auto: 'Dosso', moto: 'Otto dossi di fila' }, buca: { auto: 'Buca su una sola ruota', moto: 'Buca' }, vento: 'Vento laterale', scossa: { moto: 'Colpo al manubrio' } };
export const nomeProva = L => NOME_PROVA[L.t][L.v] ?? NOME_PROVA[L.t];

/* ---------- risultati in tabella ---------- */
export const corri = (L, k) => { const s = stato(L, k); return (L.v === 'auto' ? provaAuto : provaMoto)(L.t, s.reg, { ...s.opz, v: s.v }); };
const verso = (x, d = 1) => Math.abs(x) < .1 ? 'va dritta' : `${it(Math.abs(x), d)} m a ${x > 0 ? 'sinistra' : 'destra'}`, spegne = (w, no) => w.cresce ? 'non si spegne' : no ? 'assente' : w.lento ? 'si spegne lentamente' : 'si spegne subito';
const EXTRA = {
  auto: { frenata: [['Decelerazione', e => it(e.dec, 2) + ' g'], ['Scarto in frenata', e => verso(e.devFreno)]], curva: [['Forza laterale', e => it(e.ay, 2) + ' g']], accelerazione: [['Da 0 a 60 km/h', e => e.t60 ? it(e.t60, 1) + ' s' : 'non raggiunti']], slalom: [['Coda', e => e.giro ? 'parte' : 'tiene'], ['Ruote interne', e => e.alzate ? 'si sollevano' : 'a terra']], corsia: [['Coda', e => e.giro ? 'parte' : 'tiene']], dosso: [['Fine corsa', e => e.tampone ? 'toccato' : 'no']], libero: [['Deviazione', e => verso(e.dev)]], vento: [['Deviazione', e => verso(e.dev, 2)]], buca: [] },
  moto: { frenata: [['Peso sulla ruota posteriore', e => e.alza ? 'si solleva' : it(e.dietro, 0) + ' kg']], accelerazione: [['Peso sulla ruota anteriore', e => e.alza ? 'si solleva' : it(e.davanti, 0) + ' kg']], curva: [['Forza laterale', e => it(e.ay, 2) + ' g'], ['Sterzo opposto all\'inizio', e => it(Math.abs(e.controsterzo), 2) + '°'], ['Esito', e => e.caduta ? 'cade' : e.tocca ? 'tocca la pedana' : 'tiene']], slalom: [['Rapidità della piega', e => it(e.velRollio, 0) + '° al secondo']], corsia: [['Rapidità della piega', e => it(e.velRollio, 0) + '° al secondo']], dosso: [], buca: [], libero: [['Manubrio girato', e => Math.abs(e.manubrio) < .1 ? 'dritto' : `${it(Math.abs(e.manubrio), 1)}° a ${e.manubrio > 0 ? 'sinistra' : 'destra'}`]], vento: [['Deviazione', e => verso(e.dev, 2)], ['Piega contro il vento', e => it(Math.abs(e.piega), 1) + '°']], scossa: [['Sbacchettamento', e => spegne(e.wob, !e.wob.cresce && e.wob.hz < 5)], ['Serpeggiamento', e => spegne(e.wea)]] }
};
/** tabella [nome, valore prova 1, valore prova 2, ...] */
export function tabella(L, runs) {
  const M = new Map(), n = runs.length, metti = (t, i, x) => { if (!M.has(t)) M.set(t, Array(n).fill('')); M.get(t)[i] = x; }; if (!L.t) { runs.forEach((_, i) => letture(L, i).forEach(([t, x]) => metti(t, i, x))); return [...M].map(([t, x]) => [t, ...x]); }
  const X = EXTRA[L.v][L.t]; runs.forEach((r, i) => { if (L.t !== 'scossa') for (const [t, x] of confronto(r, r)) { if (X.some(q => q[0] === t) || (t === 'Deviazione' && L.t === 'frenata')) continue; metti(t.replace(' (1 = normale)', ''), i, x.trim().replace(' °', '°')); } for (const [t, f] of X) metti(t, i, f(r.esito)); if (L.v === 'auto') metti('Consumo gomme', i, it(Math.max(...r.esito.usura.flat()), 1)); if (L.t === 'dosso' && L.v === 'auto') metti('Tempo per calmarsi', i, it(r.esito.smorza, 1) + ' s'); });
  const R = [...M].map(([t, x]) => [t, ...x]), piatta = r => ['Consumo gomme', 'Scarto in frenata', 'Coni toccati', 'Tempo a fine estensione', 'Ruote interne', 'Deriva ant.', 'Deriva post.', 'Allargamento'].includes(r[0]) && r.slice(1).every(x => x === r[1]); return R.filter(r => !piatta(r));
}

/* ---------- comandi dentro la lezione ---------- */
/** minimo, massimo e passo dei cursori, uguali a quelli del pannello. Chi non c'è qui è un elenco di scelte */
export const LIMITI = { vel: [20, 130, 1], R: [20, 120, 5], dec: [.2, 1.2, .05], h: [.01, .1, .005], acc: [.1, 1.2, .05], passo: [12, 30, 1], buca: [.02, .12, .005], vento: [20, 120, 5], bauletto: [0, 40, 5], pilota: [50, 120, 5], camp: [-4, 2, .05], conv: [-2, 2, .05], inc: [0, 9, .1], pres: [1, 3.2, .1], boc: [0, 8, .5], amm: [.1, 1.6, .05], ced: [0, 45, 1], ar0: [0, 3, .1], ar1: [0, 3, .1], as0: [0, 45, 1], as1: [0, 45, 1], pre0: [0, 30, 1], pre1: [0, 30, 1], com0: [.25, 3, .05], com1: [.25, 3, .05], est0: [.25, 3, .05], est1: [.25, 3, .05], sfi: [0, 30, 1], amms: [0, 15, .5], serr: [-1, 1, .05], all: [-6, 6, .5], mof: [.5, 1.4, .05], oli: [.1, 1.3, .05], squ: [0, 1, .1], gri: [0, 1, .1], 'm.ro': [-4, 4, .1], 'm.be': [-4, 4, .1], 'm.su': [-.03, .07, .001] };
export const SCELTE = { motrici: ['ant', 'post'], fondo: ['asciutto', 'bagnato', 'sconnesso'], carico: ['nessuno', 'passeggeri', 'bagagliaio', 'tetto'], passeggero: [0, 70], elet: [0, 1] };
const nomeCorto = k => k.startsWith('m.') ? k : k.split('.')[0];
export const limiti = (k, L) => { const n = nomeCorto(k); return n === 'vel' && L.t === 'scossa' ? [20, 220, 1] : LIMITI[n]; };
export const scelteDi = (k, L) => k === 'tp' ? Object.keys(L.v === 'auto' ? TIPI_AUTO : TIPI_POST) : k === 'ta' ? Object.keys(TIPI_ANT) : SCELTE[nomeCorto(k)];
/** come si scrive un valore di questa voce */
export const scriviValore = (k, x, v) => k.startsWith('m.') ? MUOVI[v][k.slice(2)][1](x) : COMANDI[nomeCorto(k)][3](x);
/** cambia una voce nello stato vero dell'app {reg, opz, man, vel(v)} */
export function cambia(k, x, s, L) { const [a, w] = k.split('.'); if (a === 'vel') s.vel(x); else if (a === 'm') s.man[w] = x; else if (DI_OPZ.includes(a)) s.opz[a] = x; else REG[a](s.reg, x, RUOTE[w], L.v); }
/** veicolo di serie e prova della lezione, prima di toccare qualunque comando */
export const partenza = L => stato({ ...L, base: {}, passi: [{ set: {} }] }, 0);
/** istruzioni del passo k ancora da fare a partire dallo stato s */
export const daFare = (L, k, s) => { return raccogli(L, k).filter(i => !fatta(L, k, i, s)); };
/** tutte le voci della lezione al passo k, con il loro valore giusto */
export const raccogli = (L, k) => istruzioni({ ...L, passi: [L.passi[k], ...L.passi.filter((_, j) => j !== k)] }, 0);
/** nomi dei comandi che cambiano dopo la prima prova */
export const cheCambia = L => [...new Set(L.passi.flatMap((_, k) => k ? istruzioni(L, k).map(i => i.nome) : []))];

/* ---------- previsione prima della prova ---------- */
const A_PAROLE = { Coda: ['tiene', 'parte'], Esito: ['tiene', 'tocca la pedana', 'cade'], Sbacchettamento: ['si spegne subito', 'si spegne lentamente', 'non si spegne'], Serpeggiamento: ['si spegne subito', 'si spegne lentamente', 'non si spegne'], 'Manubrio girato': ['dritto', 'a sinistra', 'a destra'], Deviazione: ['va dritta', 'a sinistra', 'a destra'], 'Scarto in frenata': ['va dritta', 'a sinistra', 'a destra'] };
const numero = x => /solleva/.test(x) ? 0 : parseFloat(x.replace(',', '.').replace('−', '-')), U = 'resta quasi uguale';
/** le risposte tra cui lo studente sceglie, a seconda della grandezza */
export const previsioni = L => L.modo === 'coda' ? ['si abbassa di più', 'si alza di più', U] : L.modo === 'zero' ? ['si allontana da zero', 'torna verso zero', U] : A_PAROLE[L.g] && L.modo !== 'n' ? A_PAROLE[L.g] : /^Campanatura/.test(L.g) ? ['più positiva', 'più negativa', U] : ['aumenta', 'diminuisce', U];
/** che cosa è successo davvero alla grandezza tra la prova k-1 e la k: {esito, prima, dopo} */
export function accaduto(L, runs, k) {
  const r = tabella(L, runs.slice(0, k + 1)).find(x => x[0] === L.g); if (!r) return { esito: previsioni(L).at(-1), prima: '', dopo: '' }; const a = r[k], b = r[k + 1], P = previsioni(L); if (!P.includes(U)) return { esito: P.find(p => b.includes(p)) ?? P[0], prima: a, dopo: b };
  let x = numero(a), y = numero(b); if (L.modo === 'zero') { x = Math.abs(x); y = Math.abs(y); } const d = y - x, uguale = Math.abs(d) < (L.soglia ?? .04) * Math.max(Math.abs(x), Math.abs(y)); return { esito: uguale || !d ? U : d > 0 ? P[0] : P[1], prima: a, dopo: b };
}
