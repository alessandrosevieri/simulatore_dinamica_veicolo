// Cinematica dell'AUTO, risolta sui vincoli veri: bracci rigidi che ruotano sulle boccole,
// montante rigido, tirante di lunghezza fissa. Campanatura, convergenza e carreggiata sono un RISULTATO.
//
// SEGNI
//   campanatura (camber)  > 0: la parte alta della ruota pende verso l'ESTERNO
//   convergenza (toe)     > 0: la parte anteriore della ruota guarda verso l'INTERNO
//   incidenza (caster)    > 0: la parte alta dell'asse di sterzo sta più INDIETRO
//   inclinazione perno (KPI) > 0: la parte alta dell'asse di sterzo sta più all'INTERNO
//   braccio a terra       > 0: il centro dell'impronta sta più all'ESTERNO dell'asse di sterzo
//   avancorsa             > 0: l'asse di sterzo tocca terra DAVANTI all'impronta
//   escursione            > 0: compressione (la ruota sale rispetto alla scocca)
import { add, sub, mul, dot, cross, len, unit, dist, rot, D, clamp } from './vettori.js';

const mir = (p, s) => [p[0] * s, p[1], p[2]];
const UP = [0, 1, 0];

/** asse di rotazione della ruota, verso l'esterno, da campanatura e convergenza */
export function asseRuota(s, camber, toe) {
  const c = camber * D, t = toe * D;
  return [s * Math.cos(c) * Math.cos(t), -Math.sin(c), Math.cos(c) * Math.sin(t)];
}
export function angoliRuota(n, s) {
  return { campanatura: -Math.asin(clamp(n[1], -1, 1)) / D, convergenza: Math.atan2(n[2], s * n[0]) / D };
}
/** rotazione minima che porta u su v */
function porta(p, u, v) { const k = cross(u, v), sn = len(k); return sn < 1e-12 ? p : rot(p, mul(k, 1 / sn), Math.atan2(sn, dot(u, v))); }

export class Angolo {
  /** @param g punti di attacco lato sinistro  @param s lato  @param nom angoli nominali  @param R raggio ruota */
  constructor(g, s, nom, R) {
    this.g = g; this.s = s; this.R = R; this.mc = g.tipo === 'mcpherson'; this.nom = nom;
    this.C0 = mir(g.snodo, s); this.W0 = mir(g.centro, s);
    this.A = g.braccio.map(p => mir(p, s)); this.kA = unit(sub(this.A[0], this.A[1]));
    this.alto0 = mir(this.mc ? g.duomo : g.snodoAlto, s);
    this.P0 = mir(g.tirante, s); this.Q0 = mir(g.cremagliera, s);
    if (!this.mc) { this.B0 = g.braccioAlto.map(p => mir(p, s)); this.LU = dist(this.C0, this.alto0); }
    this.n0 = asseRuota(s, nom.campanatura, nom.convergenza);
    this.L0 = dist(this.P0, this.Q0);
    this.reg = { x: 0, z: 0, l: 0 };                // registri: spostamento laterale e longitudinale dell'attacco alto, lunghezza tirante
  }
  /** posizione completa dato l'angolo del braccio inferiore e lo spostamento della cremagliera */
  posa(th, crem = 0) {
    const { reg, s } = this, C = add(this.A[1], rot(sub(this.C0, this.A[1]), this.kA, th));
    let T, B = null;
    const off = [reg.x, 0, reg.z];
    if (this.mc) T = add(this.alto0, off);
    else {                                          // snodo superiore: cerchio del braccio alto a distanza fissa dallo snodo inferiore
      B = this.B0.map(p => add(p, off)); const k = unit(sub(B[0], B[1])), r0 = sub(add(this.alto0, off), B[1]);
      // la lunghezza del braccio non cambia: spostando l'attacco si sposta tutto il braccio, poi si richiude il quadrilatero
      const par = mul(k, dot(k, r0)), pe = sub(r0, par), q = cross(k, pe), O = add(B[1], par), w = sub(O, C);
      const a = 2 * dot(w, pe), b = 2 * dot(w, q), c = this.LU ** 2 - dot(w, w) - dot(pe, pe), h = Math.hypot(a, b);
      const ph = Math.atan2(b, a), ac = Math.acos(clamp(c / h, -1, 1)), a1 = norm(ph + ac), a2 = norm(ph - ac), an = Math.abs(a1) < Math.abs(a2) ? a1 : a2;
      T = add(O, add(mul(pe, Math.cos(an)), mul(q, Math.sin(an))));
    }
    const d0 = unit(sub(this.alto0, this.C0)), d = unit(sub(T, C));
    // montante: segue l'asse di sterzo, poi gira finché il tirante ha la sua lunghezza
    const p = porta(sub(this.P0, this.C0), d0, d), Q = add(this.Q0, [crem, 0, 0]), L = this.L0 + reg.l;
    const par = mul(d, dot(d, p)), pe = sub(p, par), q = cross(d, pe), w = sub(add(C, par), Q);
    const a = 2 * dot(w, pe), b = 2 * dot(w, q), c = L * L - dot(w, w) - dot(pe, pe), h = Math.hypot(a, b), ph = Math.atan2(b, a), ac = Math.acos(clamp(c / h, -1, 1));
    const a1 = norm(ph + ac), a2 = norm(ph - ac), an = Math.abs(a1) < Math.abs(a2) ? a1 : a2;
    const M = v => rot(porta(v, d0, d), d, an);     // porta un vettore del montante nella posizione attuale
    const W = add(C, M(sub(this.W0, this.C0))), n = M(this.n0);
    return { C, T, B, d, W, n, P: add(C, M(sub(this.P0, this.C0))), Q, M, th };
  }
  /** posizione alla escursione richiesta (m, + = compressione) */
  risolvi(e = 0, crem = 0) {
    const y = this.W0[1] + e, sg = Math.sign(rot(sub(this.C0, this.A[1]), this.kA, .01)[1] - sub(this.C0, this.A[1])[1]);
    let th = sg * e / .36, p = this.posa(th, crem);
    for (let i = 0; i < 12; i++) { const f = p.W[1] - y; if (Math.abs(f) < 1e-9) break; const h = 1e-5, q = this.posa(th + h, crem); th -= f / ((q.W[1] - p.W[1]) / h); p = this.posa(th, crem); }
    return this.misura(p);
  }
  misura(p) {
    const { s, R } = this, a = angoliRuota(p.n, s), giu = unit(sub(mul(p.n, dot(UP, p.n)), UP));
    const imp = add(p.W, mul(giu, R)), t = (imp[1] - p.C[1]) / p.d[1], g = add(p.C, mul(p.d, t));
    Object.assign(p, a, { impronta: imp, terra: g, kpi: Math.atan2(-s * p.d[0], p.d[1]) / D, incidenza: Math.atan2(-p.d[2], p.d[1]) / D, braccioTerra: s * (imp[0] - g[0]), avancorsa: g[2] - imp[2] });
    if (this.mc) { p.mollaAlto = p.T; p.mollaBasso = p.C; } else { p.mollaAlto = mir(this.g.mollaAlto, s); p.mollaBasso = this.sulBraccio(mir(this.g.mollaBasso, s), p.th); }
    p.lunghezza = dist(p.mollaAlto, p.mollaBasso);
    p.biella = this.sulBraccio(add(mul(add(this.A[0], this.A[1]), .5 * (1 - this.g.biella)), mul(this.C0, this.g.biella)), p.th);
    return p;
  }
  sulBraccio(p, th) { return add(this.A[1], rot(sub(p, this.A[1]), this.kA, th)); }
  /** cerca i registri che danno gli angoli richiesti alla quota di marcia (come fa il gommista) */
  regola(v) {
    const vo = { ...this.nom, ...v }, key = this.mc ? ['x', 'z', 'l'] : ['x', 'l'], ang = this.mc ? ['campanatura', 'incidenza', 'convergenza'] : ['campanatura', 'convergenza'], n = key.length;
    this.reg = { x: 0, z: 0, l: 0 };
    for (let it = 0; it < 14; it++) {
      const m = this.risolvi(0), e = ang.map(k => vo[k] - m[k]); if (Math.max(...e.map(Math.abs)) < 1e-7) break;
      const J = key.map(k => { this.reg[k] += 1e-5; const q = this.risolvi(0); this.reg[k] -= 1e-5; return ang.map(a => (q[a] - m[a]) / 1e-5); });
      const dx = gauss(ang.map((_, i) => [...key.map((_, j) => J[j][i]), e[i]]), n);
      key.forEach((k, i) => this.reg[k] += clamp(dx[i], -.04, .04));
    }
    return this;
  }
}
const norm = a => Math.atan2(Math.sin(a), Math.cos(a));
function gauss(A, n) {
  for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;[A[i], A[p]] = [A[p], A[i]]; for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c]; } }
  return A.map((r, i) => r[n] / r[i]);
}

/** tabella veloce per la simulazione: tutte le grandezze in funzione dell'escursione */
export function tabella(ang, sterzante) {
  const E0 = -.115, E1 = .115, N = 46, h = (E1 - E0) / N, r = [], KS = sterzante ? 1e-3 : 0;
  for (let i = 0; i <= N; i++) {
    const e = E0 + i * h, d = 1e-4, a = ang.risolvi(e - d), b = ang.risolvi(e + d), m = ang.risolvi(e);
    const q = KS ? ang.risolvi(e, KS) : m;
    // punto dell'impronta come punto materiale del montante (ruota frenata)
    const pm = p => add(p.C, p.M(ang.loc ??= inv(ang)));
    const pa = pm(a), pb = pm(b);
    r.push([m.campanatura, m.convergenza, m.lunghezza, -(b.lunghezza - a.lunghezza) / (2 * d), (pb[0] - pa[0]) / (2 * d), (pb[2] - pa[2]) / (2 * d), KS ? (q.convergenza - m.convergenza) / KS : 0, m.impronta[0], m.impronta[2]]);
  }
  return e => { const x = clamp((e - E0) / h, 0, N - 1e-6), i = x | 0, f = x - i, a = r[i], b = r[i + 1]; return a.map((v, k) => v + (b[k] - v) * f); };
}
/** posizione dell'impronta nel sistema del montante a riposo */
function inv(ang) { const p = ang.risolvi(0), v = sub(p.impronta, p.C), ex = p.M([1, 0, 0]), ey = p.M([0, 1, 0]), ez = p.M([0, 0, 1]); return [dot(v, ex), dot(v, ey), dot(v, ez)]; }

/** cremagliera (m) che dà l'angolo medio di sterzo richiesto (rad, + = sinistra) */
export function cremagliera(as, ad, delta, eS = 0, eD = 0) {
  let c = -delta * .135;
  const f = c => (-as.risolvi(eS, c).convergenza + ad.risolvi(eD, c).convergenza) / 2 * D;
  const f0 = f(0); for (let i = 0; i < 8; i++) { const v = f(c) - f0 - delta; if (Math.abs(v) < 1e-7) break; c -= v / ((f(c + 1e-5) - f(c - 1e-5)) / 2e-5); } return clamp(c, -.075, .075);
}
