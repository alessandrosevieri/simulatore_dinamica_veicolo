// TIPI DI SOSPENSIONE DELLA MOTO, nel piano longitudinale (Y alto, Z avanti; X serve solo al disegno).
// Tutti partono dalla stessa posizione di marcia: stesso cannotto, stessa avancorsa. Cambia ciò che succede quando lavorano.
import { MOTO } from '../dati.js';
import { newton } from './vincoli.js';
import { add, sub, mul, unit, dist, lerp, D, clamp } from './vettori.js';
const eps = MOTO.cannotto * D, A0 = [0, Math.cos(eps), -Math.sin(eps)], F0 = [0, Math.sin(eps), Math.cos(eps)], W0 = MOTO.ruotaAnt, O0 = sub(W0, mul(F0, MOTO.offset));
/** punto sull'asse di sterzo a distanza t dal basso, spostato di f in avanti e x di lato */
export const su = (t, x = 0, f = 0) => add(add(O0, mul(A0, t)), add(mul(F0, f), [x, 0, 0]));
const giro = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };
const piano = (q, c) => ({ T: p => add(add(c, [0, q[0], q[1]]), giro(sub(p, c), q[2])), R: v => giro(v, q[2]), a: q[2] });
const riga = (b, q) => { const L = dist(b, q); return P => dist(P.T(b), q) - L; }, fisso = (b, i) => P => P.T(b)[i] - b[i];
/** ruota portata da un corpo con due vincoli; si avanza a piccoli passi per non saltare su una soluzione sbagliata */
function corpo(W, vinc) {
  let x = [0, 0, 0], u = 0; const ris = (e, x0) => newton(q => { const P = piano(q, W); return [...vinc.map(f => f(P)), P.T(W)[1] - W[1] - e]; }, x0);
  return e => { if (Math.abs(e) < Math.abs(e - u)) { x = [0, 0, 0]; u = 0; } while (Math.abs(e - u) > .008) { u += .008 * Math.sign(e - u); x = ris(u, x); } x = ris(e, x); u = e; const P = piano(x, W); P.res = x.res; return P; };
}
const xx = (f) => [-1, 1].flatMap(f), al = (p, x) => [x, p[1], p[2]];

export const TIPI_ANT = {
  rovesciata: { nome: 'Forcella rovesciata', tele: true, corsa: .120 }, tradizionale: { nome: 'Forcella tradizionale', tele: true, corsa: .120 },
  parallelogramma: { nome: 'Forcella a parallelogramma (d\'epoca)', corsa: .105 }, earles: { nome: 'Forcella a bracci oscillanti (Earles)', corsa: .120 },
  telelever: { nome: 'Braccio e forcella separati (Telelever)', corsa: .120 }, hossack: { nome: 'Doppio braccio (Hossack)', corsa: .120 }, mozzo: { nome: 'Sterzo nel mozzo', corsa: .110 }
};
export const TIPI_POST = {
  leveraggio: { nome: 'Monoammortizzatore con leveraggio', base: true }, doppio: { nome: 'Doppio ammortizzatore' }, cantilever: { nome: 'Monoammortizzatore a cantilever' },
  monobraccio: { nome: 'Forcellone monobraccio', base: true }, cardano: { nome: 'Cardano con braccio di reazione' }
};
/** avantreno: at(e) con e = salita verticale della ruota dalla posizione di marcia */
export function anteriore3(tipo) {
  const m = p => ({ W: p.T(W0), a: p.a, mat: p.T([0, 0, W0[2]]), res: p.res, T: p.T, R: p.R });
  if (TIPI_ANT[tipo].tele) return e => { const c = e / A0[1], W = add(W0, mul(A0, c)); return { W, O: O0, A: A0, a: 0, mat: add([0, 0, W0[2]], mul(A0, c)), lung: .4 - c, res: 0, S: [], F: [] }; };
  if (tipo === 'parallelogramma') {
    const a1 = su(.655, 0, .045), a2 = su(.465, 0, .045), b1 = su(.63, 0, .165), b2 = su(.44, 0, .165), f = corpo(W0, [riga(b1, a1), riga(b2, a2)]), mb = su(.47, 0, .165), ma = su(.735, 0, .085);
    return e => { const p = f(e), B1 = p.T(b1), B2 = p.T(b2), W = p.T(W0), M = p.T(mb); return { ...m(p), O: O0, A: A0, lung: dist(M, ma), F: [], S: [...xx(s => [['tuboF', al(W, s * .092), al(B2, s * .092)], ['tuboF', al(W, s * .092), al(B1, s * .092)], ['tuboF', al(B2, s * .092), al(B1, s * .092)], ['braccio', al(a1, s * .06), al(B1, s * .092)], ['braccio', al(a2, s * .06), al(B2, s * .092)]]), ['perno', al(a1, -.065), al(a1, .065)], ['perno', al(a2, -.065), al(a2, .065)], ['perno', al(B1, -.095), al(B1, .095)], ['perno', al(B2, -.095), al(B2, .095)], ['perno', al(M, -.092), al(M, .092)], ['molla', M, ma], ['staffa', su(.70), ma], ['staffa', su(.655), a1], ['staffa', su(.465), a2]] }; };
  }
  if (tipo === 'earles') {
    const pv = [0, .325, .385], f = corpo(W0, [fisso(pv, 1), fisso(pv, 2)]), mb = lerp(pv, W0, .78), ma = su(.43, 0, .035);
    return e => { const p = f(e), W = p.T(W0), M = p.T(mb); return { ...m(p), O: O0, A: A0, lung: dist(M, ma), F: [], S: xx(s => [['tuboF', su(.655, s * .10), su(.42, s * .10)], ['tuboF', su(.42, s * .10), al(pv, s * .10)], ['tuboF', su(.40, s * .10), al(ma, s * .125)], ['perno', al(pv, s * .085), al(pv, s * .125)], ['braccio', al(pv, s * .105), al(W, s * .092)], ['molla', al(M, s * .125), al(ma, s * .125)], ['perno', al(M, s * .09), al(M, s * .13)]]).concat([['perno', su(.42, -.10), su(.42, .10)]]) }; };
  }
  if (tipo === 'telelever') {
    const T = su(.60), C = su(.415), K = [0, .60, .27], d0 = sub(T, C), f = corpo(W0, [riga(C, K), p => { const d = p.R(d0), v = sub(T, p.T(C)); return d[1] * v[2] - d[2] * v[1]; }]), mb = lerp(K, C, .45), ma = [0, .88, .32];
    return e => { const p = f(e), W = p.T(W0), c = p.T(C), d = unit(sub(T, c)), g = [0, -d[2], d[1]], q = Math.atan2(c[1] - K[1], c[2] - K[2]) - Math.atan2(C[1] - K[1], C[2] - K[2]), M = add(K, giro(sub(mb, K), -q)), top = add(T, mul(g, .03)); return { ...m(p), O: c, A: d, lung: dist(M, ma), S: [...xx(s => [['fodero', al(W, s * .098), al(add(W, mul(d, .37)), s * .098)], ['stelo', al(add(W, mul(d, .30)), s * .098), al(top, s * .098)]]), ['ponte', al(add(W, mul(d, .36)), -.098), al(add(W, mul(d, .36)), .098)], ['staffa', add(W, mul(d, .37)), c], ['ponte', al(top, -.12), al(top, .12)], ['snodo', T]], F: [...xx(s => [['braccio', al(K, s * .085), c], ['attacco', al(K, s * .085)]]), ['snodo', c], ['ponteB', al(lerp(K, c, .45), -.05), al(lerp(K, c, .45), .05)], ['molla', M, ma], ['attacco', ma]] }; };
  }
  if (tipo === 'hossack') {
    const C = su(.415), U = su(.575), K1 = [0, .615, .255], K2 = [0, .765, .235], f = corpo(W0, [riga(C, K1), riga(U, K2)]), ma = [0, .88, .32];
    return e => { const p = f(e), W = p.T(W0), c = p.T(C), u = p.T(U), q = lerp(K1, c, .3); return { ...m(p), O: c, A: unit(sub(u, c)), lung: dist(q, ma), S: [...xx(s => [['tuboF', al(W, s * .092), al(p.T(su(.40, 0, .03)), s * .085)], ['tuboF', al(p.T(su(.40, 0, .03)), s * .085), u]]), ['ponte', al(p.T(su(.40, 0, .03)), -.085), al(p.T(su(.40, 0, .03)), .085)], ['staffa', p.T(su(.40, 0, .03)), c], ['forbice', u, su(.655, 0, .06)]], F: [...xx(s => [['braccio', al(K1, s * .13), c], ['braccio', al(K2, s * .13), u], ['attacco', al(K1, s * .13)], ['attacco', al(K2, s * .13)]]), ['snodo', c], ['snodo', u], ['ponteB', al(q, -.09), al(q, .09)], ['molla', q, ma], ['attacco', ma]] }; };
  }
  // sterzo nel mozzo: forcellone anteriore e asta che tiene fermo l'angolo del perno di sterzo
  const K1 = [0, .325, .21], K2 = [0, .445, .19], H = [0, .418, .69], f = corpo(W0, [riga(W0, K1), riga(H, K2)]), mb = lerp(K1, W0, .16), ma = [0, .62, .27];
  return e => { const p = f(e), W = p.T(W0), h = p.T(H), A = p.R(A0), O = p.T(O0), g = t => lerp(K1, W, t), r = g(.16), rr = g(.55); return { ...m(p), O, A, lung: dist(r, ma), S: [['asseS', add(O, mul(A, -.045)), add(O, mul(A, .045))], ['tirante', al(add(h, [0, .0, -.0]), -.10), al(add(h, [0, .02, -.2]), -.215)]], F: [...xx(s => [['braccio', al(K1, s * .12), al(rr, s * .225)], ['braccio', al(rr, s * .225), al(W, s * .20)], ['snodoG', al(rr, s * .225)], ['attacco', al(K1, s * .12)]]), ['braccio', al(W, -.20), al(W, .20)], ['ponteB', al(r, -.145), al(r, .145)], ['braccioS', al(K2, .12), al(lerp(K2, h, .5), .225)], ['braccioS', al(lerp(K2, h, .5), .225), al(h, .20)], ['mozzo', al(h, .20), al(W, .20)], ['attacco', al(K2, .12)], ['ponteB', al(r, .14), al(r, .195)], ['molla', al(r, .195), al(ma, .195)], ['staffa', al(ma, .195), [.135, .73, .17]]] }; };
}
const P = MOTO.perno, WR = MOTO.ruotaPost;
/** retrotreno (i tipi con leveraggio usano posteriore() in moto.js) */
export function posteriore3(tipo) {
  if (tipo === 'cardano') {
    const H1 = [0, .345, -.60], Q = [0, .335, -.125], H2 = [0, .245, -.62], f = corpo(WR, [riga(H1, P), riga(H2, Q)]), mb = lerp(P, H1, .62), ma = [0, .72, -.33], x = -.115;
    return e => { const p = f(e), W = p.T(WR), h = p.T(H1), h2 = p.T(H2), j = lerp(P, h, .62); return { W, a: p.a, mat: p.T([0, 0, WR[2]]), res: p.res, amm: dist(j, ma), S: [], F: [['cardano', al(P, x), al(h, x)], ['snodoG', al(h, x)], ['coppia', al(W, x + .012), al(W, x - .05)], ['mozzoG', al(h, x), al(W, x)], ['reazione', al(Q, x), al(h2, x)], ['snodo', al(Q, x)], ['snodo', al(h2, x)], ['mozzo', al(W, x), al(h2, x)], ['asse', al(W, x), al(W, .05)], ['mozzoG', al(P, x), al(P, .10)], ['staffa', al(Q, x), al([0, .30, -.12], -.10)], ['molla', al(j, x + .045), al(ma, -.05)], ['staffa', al(j, x), al(j, x + .045)], ['attacco', al(ma, -.05)]] }; };
  }
  const f = corpo(WR, [fisso(P, 1), fisso(P, 2)]), dop = tipo === 'doppio', mb = dop ? [0, .365, -.60] : [0, .565, -.27], ma = dop ? [0, .76, -.47] : [0, .69, .005];
  return e => { const p = f(e), W = p.T(WR), j = p.T(mb), c = p.T([0, .41, -.31]), bracci = xx(s => [['braccio', al(P, s * .09), al(c, s * .10)], ['braccio', al(c, s * .10), al(W, s * .118)]]); return { W, a: p.a, mat: p.T([0, 0, WR[2]]), res: p.res, amm: dist(j, ma), S: [], F: [...bracci, ['ponteB', al(c, -.10), al(c, .10)], ['asse', al(W, -.12), al(W, .12)], ...(dop ? xx(s => [['molla', al(j, s * .165), al(ma, s * .15)], ['staffa', al(lerp(p.T([0, .41, -.31]), W, .75), s * .115), al(j, s * .165)], ['staffa', al(ma, s * .07), al(ma, s * .16)]]) : [...xx(s => [['braccioS', al(P, s * .09), al(j, s * .02)], ['braccioS', al(p.T([0, .345, -.56]), s * .114), al(j, s * .03)]]), ['molla', j, ma], ['ponteB', al(ma, -.11), al(ma, .11)]])] }; };
}
