// TIPI DI SOSPENSIONE dell'asse posteriore. Punti del lato sinistro (X sinistra, Y alto, Z avanti), il destro è speculare.
// Ogni tipo restituisce la posizione delle due ruote date le due escursioni: nei ponti una ruota trascina l'altra.
// "pezzi" = [forma, da, a]: elenco che la grafica disegna così com'è, quindi il disegno non può staccarsi dalla cinematica.
import { AUTO } from '../dati.js';
import { Angolo, angoliRuota, asseRuota } from './cinematica.js';
import { newton, posa, biella, punto } from './vincoli.js';
import { add, sub, mul, unit, dot, cross, dist, lerp, rot, D, clamp } from './vettori.js';
const mir = (p, s) => [p[0] * s, p[1], p[2]], Wc = AUTO.post.centro, R = AUTO.raggio, UP = [0, 1, 0];

export const TIPI_AUTO = {
  quadrilateri: { nome: 'Quadrilateri, bracci disuguali', indip: true, reg: true, m: 35, nom: AUTO.nominali.post },
  uguali: { nome: 'Quadrilateri, bracci uguali', indip: true, reg: true, m: 35, nom: { campanatura: -1, convergenza: .15 }, geo: { ...AUTO.post, snodo: [.68, .185, -1.26], braccio: [[.32, .19, -1.08], [.32, .19, -1.44]], snodoAlto: [.665, .46, -1.27], braccioAlto: [[.305, .465, -1.06], [.305, .465, -1.47]], tirante: [.67, .225, -1.405], cremagliera: [.31, .23, -1.405], mollaBasso: [.56, .187, -1.26] } },
  multilink: { nome: 'Multilink a cinque bracci', indip: true, reg: true, m: 34, nom: { campanatura: -1.2, convergenza: .15 } },
  longitudinali: { nome: 'Bracci longitudinali', indip: true, m: 36, nom: { campanatura: -.5, convergenza: .1 }, cern: [[.63, .30, -.82], [.44, .30, -.82]] },
  obliqui: { nome: 'Bracci obliqui', indip: true, m: 37, nom: { campanatura: -1, convergenza: .15 }, cern: [[.60, .27, -.84], [.22, .27, -1.00]] },
  torcente: { nome: 'Ponte torcente', m: 34, nom: { campanatura: -1.3, convergenza: .2 } },
  balestre: { nome: 'Ponte rigido con balestre', m: 62, nom: { campanatura: 0, convergenza: 0 } },
  molle: { nome: 'Ponte rigido con molle e bracci', m: 60, nom: { campanatura: 0, convergenza: 0 } },
  dedion: { nome: 'De Dion', m: 42, nom: { campanatura: 0, convergenza: 0 } },
  pushrod: { nome: 'Push-rod da competizione', indip: true, reg: true, m: 30, nom: { campanatura: -1.5, convergenza: .15 } }
};
export const tolleranzeTipo = t => { const n = TIPI_AUTO[t].nom; return { campanatura: [n.campanatura - .6, n.campanatura + .6], convergenza: [n.convergenza - .15, n.convergenza + .15] }; };

/** completa la misura di una ruota con centro W, asse n; "giu" = come si muove l'impronta solidale al portamozzo */
function ruota(s, W, n, extra) { const giu = unit(sub(mul(n, n[1]), UP)); return { W, n, impronta: add(W, mul(giu, R)), ...angoliRuota(n, s), incidenza: 0, kpi: 0, braccioTerra: 0, avancorsa: 0, ...extra }; }
const imp0 = s => add(mir(Wc, s), [0, -R, 0]);

/* ---------- tipi indipendenti: una funzione per lato ---------- */
function latoAngolo(g, nom, v, s, push) {
  const a = new Angolo(g, s, nom, R).regola(v); if (push) a.push = bilanciere(s); const loc = add(imp0(s), [0, 0, 0]);
  const P0 = a.risolvi(0), v0 = sub(P0.impronta, P0.C), b = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(P0.M), l = b.map(k => dot(v0, k));
  return e => { const p = a.risolvi(e); p.A = a.A; p.mat = add(p.C, p.M(l)); p.angolo = a; if (push) push_(p, a, s); else p.pezzi = braccia(p, a).concat([['molla', p.mollaBasso, p.mollaAlto], ['duomo', p.mollaAlto], ['braccioS', lerp(a.A[0], p.C, .684), lerp(a.A[1], p.C, .684)]]); return p; };
}
// push-rod: il puntone sale dal braccio basso al bilanciere, che comprime la molla messa di traverso
const PR = { basso: [.60, .188, -1.26], K: [.27, .55, -1.26], E: [.37, .64, -1.26], J: [.27, .67, -1.26], S: [.045, .67, -1.26] };
function bilanciere(s) { return { L: dist(PR.basso, PR.E), s }; }
function push_(p, a, s) {
  const B = a.sulBraccio(mir(PR.basso, s), p.th), K = mir(PR.K, s), g = t => rot(sub(mir(PR.E, s), K), [0, 0, 1], t); let t = p.th * .9; for (let i = 0; i < 20; i++) { const f = dist(B, add(K, g(t))) - a.push.L; if (Math.abs(f) < 1e-10) break; t -= f / ((dist(B, add(K, g(t + 1e-6))) - dist(B, add(K, g(t - 1e-6)))) / 2e-6); }
  const E = add(K, g(t)), J = add(K, rot(sub(mir(PR.J, s), K), [0, 0, 1], t)), S = mir(PR.S, s); p.lunghezza = dist(J, S); p.mollaBasso = J; p.mollaAlto = S;
  p.pezzi = braccia(p, a).concat([['puntone', B, E], ['bilanciere', K, E], ['bilanciere', E, J], ['bilanciere', J, K], ['perno', add(K, [0, 0, -.03]), add(K, [0, 0, .03])], ['molla', J, S], ['attacco', S, S]]);
}
const braccia = (p, a) => { const N = add(p.W, mul(p.n, -.05)); return [['braccio', a.A[0], p.C], ['braccio', a.A[1], p.C], ['braccioS', p.B[0], p.T], ['braccioS', p.B[1], p.T], ['tirante', p.Q, p.P], ['mozzo', N, p.C], ['mozzo', N, p.T], ['mozzo', N, p.P], ...[...a.A, ...p.B, p.Q].map(q => ['attacco', q, q])]; };

/** corpo unico con vincoli dati (multilink e cerniere) */
function latoCorpo(s, nom, v, vinc, disegna) {
  const c = mir(Wc, s), n0 = asseRuota(s, v.campanatura, v.convergenza); let x = [0, 0, 0, 0, 0, 0];
  return e => { const w0 = Wc[1] + e; x = newton(q => { const P = posa(q, c); return [...vinc.flatMap(f => f(P)), P.T(c)[1] - w0]; }, Math.abs(e) < .001 ? [0, 0, 0, 0, 0, 0] : x); const P = posa(x, c), W = P.T(c), n = P.R(n0), r = ruota(s, W, n, { mat: P.T(imp0(s)), res: x.res }); return Object.assign(r, disegna(P, W, n)); };
}
const ML = { barre: [[[.665, .46, -1.17], [.36, .43, -1.02]], [[.655, .45, -1.34], [.365, .425, -1.42]], [[.68, .185, -1.25], [.27, .20, -1.24]], [[.67, .215, -1.40], [.33, .2228, -1.415]], [[.66, .25, -1.13], [.58, .285, -.68]]] };
function multilink(s, nom, v) {
  const B = ML.barre.map(q => q.map(p => mir(p, s))), alto = mir([.485, .63, -1.245], s);
  return latoCorpo(s, nom, v, B.map(([b, q]) => biella(b, q)), (P, W, n) => { const N = add(W, mul(n, -.05)), bb = B.map(([b]) => P.T(b)), g = lerp(B[2][1], bb[2], .72); return { mollaBasso: g, mollaAlto: alto, lunghezza: dist(g, alto), pezzi: [['braccioS', B[0][1], bb[0]], ['braccioS', B[1][1], bb[1]], ['braccio', B[2][1], bb[2]], ['tirante', B[3][1], bb[3]], ['braccio', B[4][1], bb[4]], ...bb.map(b => ['mozzo', N, b]), ...bb.map(b => ['snodo', b, b]), ...B.map(b => ['attacco', b[1], b[1]]), ['aria', g, alto], ['duomo', alto, alto]] }; });
}
function cerniera(s, nom, v, t, tors) {
  const [a, b] = t.cern.map(p => mir(p, s)), ax = unit(sub(b, a)), c0 = mir(Wc, s), ob = !tors, mb = mir(ob ? [.50, .235, -1.21] : [.60, .285, -1.10], s), ma = mir(ob ? [.47, .60, -1.20] : [.575, .64, -1.02], s);
  return latoCorpo(s, nom, v, [punto(a, a), P => { const q = sub(P.T(b), b), u = Math.abs(ax[0]) > .5 ? [1, 2] : [0, 1]; return u.map(i => q[i]); }], (P, W, n) => {
    const N = add(W, mul(n, -.05)), g = P.T(mb), y = P.R([0, 0, -1]), z0 = sub([0, 0, -1], mul(ax, dot([0, 0, -1], ax))), z1 = sub(y, mul(ax, dot(y, ax))), th = Math.atan2(dot(cross(z0, z1), ax), dot(z0, z1)) * Math.sign(-ax[0] * s) * s;
    const G = P.T(add(c0, [-s * .10, -.0, .12])); const base = [['braccio', a, ob ? G : P.T(mir([.63, .305, -1.15], s))], ['braccio', b, ob ? G : P.T(mir([.63, .305, -1.12], s))], ['mozzoG', ob ? G : P.T(mir([.63, .305, -1.13], s)), N], ['perno', a, add(a, mul(ax, .05))], ['perno', b, add(b, mul(ax, -.05))], ['attacco', a, a], ['attacco', b, b]];
    if (ob) return { mollaBasso: g, mollaAlto: ma, lunghezza: dist(g, ma), pezzi: [...base, ['braccioS', lerp(b, G, .75), g], ['molla', g, ma], ['duomo', ma, ma]] };
    const L = .45 - .12 * (th * -s) * -1; const fz = mir([-.36, .30, -.82 - (s > 0 ? 0 : .055)], s), in_ = add(b, [0, 0, s > 0 ? 0 : -.055]);
    return { mollaBasso: b, mollaAlto: fz, angolo_: th, lunghezza: .45 - .12 * Math.asin(clamp((W[1] - .30) / .44, -1, 1)), pezzi: [...base, ['torsione', in_, fz], ['bilanciere', b, in_], ['attacco', fz, fz], ['amm', g, ma], ['duomo', ma, ma], ['braccioS', P.T(mir([.63, .305, -1.10], s)), g]] };
  });
}

/* ---------- ponti: un corpo solo per due ruote ---------- */
const PONTI = {
  balestre: { v: () => [...[1, -1].map(s => biella([s * .50, .30, -1.26], [s * .50, .337, -.87])), punto([0, .315, -1.26], [0, .315, -1.26], [0]), P => [P.R([0, 1, 0])[2]]] },
  molle: { v: () => [...[1, -1].map(s => biella([s * .50, .235, -1.24], [s * .50, .285, -.72])), biella([.13, .455, -1.24], [.13, .465, -.86]), biella([-.50, .36, -1.42], [.50, .385, -1.42])] },
  dedion: { v: () => [punto([0, .30, -.60], [0, .30, -.60]), biella([-.46, .33, -1.52], [.46, .35, -1.52])] }
};
function ponte(tipo) {
  const c = [0, .315, -1.26], V = PONTI[tipo].v(), Ws = [1, -1].map(s => mir(Wc, s)), ns = [1, -1].map(s => [s, 0, 0]);
  return (eL, eR) => {
    const x = newton(q => { const P = posa(q, c); return [...V.flatMap(f => f(P)), P.T(Ws[0])[1] - Ws[0][1] - eL, P.T(Ws[1])[1] - Ws[1][1] - eR]; }, [0, (eL + eR) / 2, 0, 0, 0, (eL - eR) / 1.51]), P = posa(x, c), T = P.T;
    return [1, -1].map((s, i) => {
      const W = T(Ws[i]), m = p => mir(p, s), st = m([.47, .345, -1.26]), basso = T(tipo === 'balestre' ? m([.50, .34, -1.26]) : tipo === 'dedion' ? m([.50, .33, -1.33]) : st), alto = tipo === 'balestre' ? [s * .50, .70, basso[2]] : tipo === 'dedion' ? m([.48, .66, -1.33]) : m([.455, .66, -1.26]); let z = [];
      const am = [['amm', T(m([.585, .27, -1.33])), m([.55, .68, -1.36])], ['duomo', m([.55, .68, -1.36]), 0]], u = i === 0;
      if (tipo === 'balestre') z = [['tuboG', T([0, .315, -1.26]), T(m([.70, .315, -1.26]))], ['balestra', [s * .50, .355, -.76], T(m([.50, .357, -1.26])), [s * .50, .385, -1.76]], ['attacco', [s * .50, .355, -.76]], ['biscottino', [s * .50, .385, -1.76], [s * .50, .47, -1.78]], ['attacco', [s * .50, .47, -1.78]], ['staffa', T(m([.50, .28, -1.26])), T(m([.50, .375, -1.26]))], ...am, ...(u ? [['diff', T([0, .315, -1.26])], ['albero', T([0, .315, -1.13]), [0, .36, -.55]]] : [])];
      if (tipo === 'molle') z = [['tuboG', T([0, .315, -1.26]), T(m([.70, .315, -1.26]))], ['braccio', m([.50, .285, -.72]), T(m([.50, .235, -1.24]))], ['mozzo', T(m([.50, .315, -1.26])), T(m([.50, .235, -1.24]))], ['attacco', m([.50, .285, -.72])], ['molla', basso, alto], ['duomo', alto], ...am, ...(u ? [['diff', T([0, .315, -1.26])], ['albero', T([0, .315, -1.13]), [0, .36, -.55]], ['braccioS', [.13, .465, -.86], T([.13, .455, -1.24])], ['mozzo', T([.10, .34, -1.26]), T([.13, .455, -1.24])], ['attacco', [.13, .465, -.86]], ['panhard', [.50, .385, -1.42], T([-.50, .36, -1.42])], ['attacco', [.50, .385, -1.42]], ['mozzo', T([-.50, .315, -1.27]), T([-.50, .36, -1.42])]] : [])];
      if (tipo === 'dedion') z = [['tubo', T([0, .30, -1.50]), T(m([.50, .30, -1.50]))], ['tubo', T(m([.50, .30, -1.50])), T(m([.66, .315, -1.29]))], ['snodoG', T(m([.50, .30, -1.50]))], ['mozzoG', T(m([.66, .315, -1.29])), T(m([.71, .315, -1.26]))], ['braccio', [0, .30, -.60], T(m([.50, .30, -1.50]))], ['semiasse', m([.12, .315, -1.24]), T(m([.70, .315, -1.26]))], ['snodo', m([.12, .315, -1.24])], ['mozzo', T(m([.50, .30, -1.50])), basso], ['molla', basso, alto], ['duomo', alto], ['amm', T(m([.60, .285, -1.40])), m([.565, .68, -1.42])], ['duomo', m([.565, .68, -1.42])], ...(u ? [['diff', [0, .315, -1.24]], ['attacco', [0, .30, -.60]], ['snodoG', [0, .30, -.60]], ['telaio', [0, .43, -1.24], [0, .52, -1.24]], ['panhard', [.46, .35, -1.52], T([-.46, .33, -1.52])], ['attacco', [.46, .35, -1.52]]] : [])];
      return ruota(s, W, P.R(ns[i]), { mat: T(imp0(s)), mollaBasso: basso, mollaAlto: alto, lunghezza: tipo === 'balestre' ? alto[1] - basso[1] : dist(basso, alto), pezzi: z, res: x.res });
    });
  };
}
/** ponte torcente: ogni braccio gira con l'altro attorno alle boccole; quando le ruote si muovono in modo diverso la traversa si torce */
function torcente(nom) {
  const B = [.54, .30, -.80], Cs = [0, .315, -.985];
  const lato = (s, a, b) => { const o = mir(B, s), R1 = v => rot(v, [1, 0, 0], a), ax = unit(R1(sub(Cs, o))), T = p => add(o, rot(R1(sub(p, o)), ax, b)), Rn = v => rot(R1(v), ax, b); return { T, R: Rn }; };
  return (eL, eR) => {
    const y = q => [lato(1, q[0], q[1]).T(mir(Wc, 1))[1] - Wc[1] - eL, lato(-1, q[0], q[1]).T(mir(Wc, -1))[1] - Wc[1] - eR], x = newton(y, [(eL + eR) / 2 / .46, 0]);
    return [1, -1].map(s => { const P = lato(s, x[0], x[1]), m = p => mir(p, s), T = p => P.T(m(p)), W = T(Wc), n = P.R(asseRuota(s, nom.campanatura, nom.convergenza)), lo = T([.49, .265, -1.23]), hi = m([.475, .60, -1.20]), q = T([.50, .315, -.985]); const N = add(W, mul(n, -.05));
      return ruota(s, W, n, { mat: P.T(imp0(s)), mollaBasso: lo, mollaAlto: hi, lunghezza: dist(lo, hi), res: x.res, meta: q, pezzi: [['perno', m([.51, .30, -.80]), m([.57, .30, -.80])], ['attacco', m([.54, .30, -.80])], ['tubo', m(B), q], ['tubo', q, T([.61, .31, -1.20])], ['snodoG', q], ['mozzoG', T([.61, .31, -1.20]), N], ['braccioS', T([.59, .30, -1.16]), lo], ['molla', lo, hi], ['duomo', hi], ['amm', T([.60, .275, -1.36]), m([.565, .67, -1.33])], ['mozzo', N, T([.60, .275, -1.36])], ['duomo', m([.565, .67, -1.33])]] }); });
  };
}

/** asse posteriore completo. risolvi(eS, eD) → [ruota sinistra, ruota destra] */
export class Asse {
  constructor(tipo, reg) {
    const t = this.t = TIPI_AUTO[tipo]; this.tipo = tipo; this.indip = !!t.indip; const v = i => t.reg ? { ...t.nom, campanatura: reg[i].campanatura, convergenza: reg[i].convergenza } : t.nom;
    const f = t.geo || tipo === 'quadrilateri' || tipo === 'pushrod' ? (s, i) => latoAngolo(t.geo || AUTO.post, t.nom, v(i), s, tipo === 'pushrod') : tipo === 'multilink' ? (s, i) => multilink(s, t.nom, v(i)) : t.cern ? (s, i) => cerniera(s, t.nom, v(i), t, tipo === 'longitudinali') : null;
    if (f) { const l = [f(1, 0), f(-1, 1)]; this.lati = l; this.risolvi = (a, b) => [l[0](a), l[1](b)]; } else { const p = tipo === 'torcente' ? torcente(t.nom) : ponte(tipo); this.risolvi = (a, b) => { const q = p(a, b); if (tipo === 'torcente') q[0].pezzi.push(['trave', q[0].meta, q[1].meta]); return q; }; }
  }
  /** tabelle per la simulazione: per ogni ruota [campanatura, convergenza, lunghezza molla], e quanto ogni escursione i muove la ruota j */
  tabella() {
    const E = .115, N = this.indip ? 24 : 10, h = 2 * E / N, d = 2e-4, dati = q => q.map(p => [p.campanatura, p.convergenza, p.lunghezza]), der = (a, b) => [0, 1].map(j => [-(b[j].lunghezza - a[j].lunghezza) / (2 * d), (b[j].mat[0] - a[j].mat[0]) / (2 * d), (b[j].mat[2] - a[j].mat[2]) / (2 * d)]);
    const nodo = (x, y) => { const q = this.risolvi(x, y), i0 = der(this.risolvi(x - d, y), this.risolvi(x + d, y)), i1 = der(this.risolvi(x, y - d), this.risolvi(x, y + d)); return [...dati(q).flat(), ...i0.flat(), ...i1.flat()]; }, mix = (a, b, f) => a.map((v, k) => v + (b[k] - v) * f), ix = e => { const x = clamp((e + E) / h, 0, N - 1e-6), i = x | 0; return [i, x - i]; };
    if (this.indip) { const r = Array.from({ length: N + 1 }, (_, i) => nodo(-E + i * h, -E + i * h)), L = [0, 1, 2, 6, 7, 8, 9, 10, 11]; return (a, b) => { const [i, f] = ix(a), [j, g] = ix(b), p = mix(r[i], r[i + 1], f), q = mix(r[j], r[j + 1], g); return q.map((v, k) => L.includes(k) ? p[k] : v); }; }
    const r = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: N + 1 }, (_, j) => nodo(-E + i * h, -E + j * h))); return (a, b) => { const [i, f] = ix(a), [j, g] = ix(b); return mix(mix(r[i][j], r[i][j + 1], g), mix(r[i + 1][j], r[i + 1][j + 1], g), f); };
  }
}
