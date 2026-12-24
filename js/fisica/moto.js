// DINAMICA DELLA MOTO. Due modelli accoppiati:
//  1) nel piano della moto: scuotimento, beccheggio e corsa delle due sospensioni;
//  2) in curva: rollio (piega) come pendolo inverso che il pilota controlla con lo sterzo.
//     Per piegare a sinistra lo sterzo va prima un poco a destra: il controsterzo nasce dal calcolo.
// Semplificato e dichiarato: niente effetto giroscopico, niente tiro catena, telaio e forcella rigidi.
// Lo sbacchettamento (wobble) e il serpeggiamento (weave) NON sono simulati in questa versione.
import { MOTO, FONDI } from '../dati.js';
import { curva, diritto, dossi, ruvido } from './percorso.js';
import { TIPI_ANT, TIPI_POST, anteriore3, posteriore3 } from './tipi-moto.js';
import { G, D, clamp } from './vettori.js';

export function regolazioniMoto() { return { precarico: [15, 13], compressione: [1.5, 1.5], estensione: [1.5, 1.5], sfilamento: 0, molla: [1, 1], ant: 'rovesciata', post: 'leveraggio' }; }  // precarico in mm, idraulica in giri dal tutto chiuso
const freno = giri => 1.5 / Math.max(.2, giri);   // più il registro è chiuso, più frena

const giro = (p, o, a) => { const y = p[1] - o[1], z = p[2] - o[2], c = Math.cos(a), s = Math.sin(a); return [p[0], o[1] + y * c - z * s, o[2] + y * s + z * c]; };   // rotazione attorno a X
const dYZ = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2]);

/** forcellone, bilanciere e ammortizzatore. a = rotazione del forcellone (a > 0: la ruota sale) */
export function posteriore(a) {
  const L = MOTO.leveraggio, P = MOTO.perno, W = giro(MOTO.ruotaPost, P, a), Q = giro(L.forcellone, P, a), K = L.bilanciere, l0 = dYZ(L.forcellone, L.biella), r = dYZ(L.biella, K), d = dYZ(Q, K);
  // la bielletta ha lunghezza fissa: il bilanciere gira finché l'attacco dista l0 da Q
  const f0 = Math.atan2(L.biella[1] - K[1], L.biella[2] - K[2]), fq = Math.atan2(Q[1] - K[1], Q[2] - K[2]), c = Math.acos(clamp((r * r + d * d - l0 * l0) / (2 * r * d), -1, 1));
  const n = x => Math.atan2(Math.sin(x), Math.cos(x)), c1 = n(fq + c - f0), c2 = n(fq - c - f0), b = -(Math.abs(c1) < Math.abs(c2) ? c1 : c2);
  const E = giro(L.biella, K, b), J = giro(L.ammBilanciere, K, b);
  return { a, b, W, Q, E, J, K, S: L.ammTelaio, amm: dYZ(J, L.ammTelaio) };
}
/** forcellone alla corsa voluta (m, misurata alla ruota in verticale dal tutto esteso) */
export function posterioreCorsa(p) { const e = p - MOTO.sagNominale[1], P = MOTO.perno, W = MOTO.ruotaPost, R = dYZ(W, P), a0 = Math.asin((W[1] - P[1]) / R); return posteriore(Math.asin(clamp((W[1] + e - P[1]) / R, -1, 1)) - a0); }
const eps = MOTO.cannotto * D, ASSE = [0, Math.cos(eps), -Math.sin(eps)];
/** asse ruota anteriore nel sistema del telaio, alla corsa p della forcella (m dal tutto esteso) */
export const anteriore = (p, sf = 0) => { const c = p - MOTO.sagNominale[0] + sf / 1000, w = MOTO.ruotaAnt; return [0, w[1] + ASSE[1] * c, w[2] + ASSE[2] * c]; };
export const asseSterzo = ASSE;

export class Moto {
  constructor(reg = regolazioniMoto(), { pilota = 75, passeggero = 0 } = {}) {
    this.reg = reg; const M = MOTO; this.pil = pilota; this.pas = passeggero;
    const c = [[M.massa, M.baricentroMoto], [pilota, M.baricentroPilota], [passeggero, M.baricentroPasseggero]], m = this.M = c.reduce((s, q) => s + q[0], 0);
    this.h = c.reduce((s, q) => s + q[0] * q[1].y, 0) / m; this.zg = c.reduce((s, q) => s + q[0] * q[1].z, 0) / m;
    this.Iyy = M.Iyy + c.reduce((s, q) => s + q[0] * ((q[1].y - this.h) ** 2 + (q[1].z - this.zg) ** 2), 0);
    this.Ixx = M.Ixx + c.reduce((s, q) => s + q[0] * (q[1].y - this.h) ** 2, 0);
    this.zr = [M.ruotaAnt[2], M.ruotaPost[2]]; const mr = M.massaRuota; this.Mb = m - mr[0] - mr[1]; this.mom = (m * this.zg - mr[0] * this.zr[0] - mr[1] * this.zr[1]) * G - this.Mb * this.zg * G;
    this.tele = !!TIPI_ANT[reg.ant].tele; this.ce = this.tele ? Math.cos(eps) : 1; this.corsa = [TIPI_ANT[reg.ant].corsa, M.corsa[1]]; this.fA = anteriore3(reg.ant); this.fP = TIPI_POST[reg.post].base ? null : posteriore3(reg.post);
    // tabelle in funzione della corsa p: lunghezza della molla, quanto si accorcia, quanto l'impronta si sposta avanti
    const N = 60, h = .165 / N, tab = f => { const r = Array.from({ length: N + 1 }, (_, i) => { const p = -.022 + i * h, a = f(p - 1e-4), b = f(p + 1e-4); return [f(p)[0], (a[0] - b[0]) / 2e-4, (b[1] - a[1]) / 2e-4]; }); return p => { const x = clamp((p + .022) / h, 0, N - 1e-6), i = x | 0, k = x - i; return r[i].map((v, j) => v + (r[i + 1][j] - v) * k); }; };
    this.leva = tab(this.fP ? p => { const q = this.fP(p - M.sagNominale[1]); return [q.amm, q.mat[2]]; } : p => { const q = posterioreCorsa(p); return [q.amm, q.W[2] + MOTO.raggio[1] * q.a]; });
    this.levaA = tab(p => { const q = this.fA(this.eAnt(p)); return [q.lung, q.mat[2]]; });
    const r0 = this.leva(M.sagNominale[1]), a0 = this.levaA(M.sagNominale[0]); this.kP = M.mollaPost / r0[1] ** 2; this.estesa = this.leva(0)[0]; this.r0 = r0[1];
    this.kF = M.mollaAnt / Math.cos(eps) ** 2 * this.ce ** 2 / a0[1] ** 2; this.rA = a0[1] / this.ce * Math.cos(eps); this.estesaA = a0[0] + this.rA * M.sagNominale[0];
    this.x = { y: 0, vy: 0, th: 0, wth: 0, zu: [0, 0], vu: [0, 0], u: 0, la: 0, wl: 0, d: 0, k: 0, X: 0, Z: 0, psi: 0, dist: 0 }; this.assesta();
  }
  /** salita verticale della ruota anteriore alla corsa p, e viceversa (nelle forcelle p si misura lungo lo stelo) */
  eAnt(p) { return (p - MOTO.sagNominale[0]) * this.ce; }
  assesta() { const x = this.x; for (let i = 0; i < 5000; i++) { this.passo(5e-4, { fermo: true }); x.vy *= .995; x.wth *= .995; } this.fermo = this.stato(); }
  passo(dt, { fermo = false, mu = 1, strada = null, dec = 0, ge = G }) {
    const M = MOTO, x = this.x, R = this.reg, m = M.massaRuota, o = this.out ??= {}, ce = this.ce, g = M.gomma, Fz = [], Fx = [0, 0], F = [], p = [], sm = [M.smorzAnt, M.smorzPost]; let SF = 0, Mt = 0;
    for (let i = 0; i < 2; i++) { const st = strada ? strada(x.dist + this.zr[i]) : 0; Fz[i] = Math.max(0, g.rigidezza * (st - x.zu[i]) - g.smorz * x.vu[i]); }
    if (dec > 0) { const F0 = dec * this.M, q = mu * g.mu, s = Fz[0] + Fz[1] || 1; Fx[1] = -Math.min(F0 * .3, q * Fz[1] * .9); Fx[0] = -Math.min(F0 + Fx[1], q * Fz[0] * .96); o.alza = Fz[1] < 5; }
    for (let i = 0; i < 2; i++) {
      const zi = this.zr[i] - this.zg, e = x.zu[i] - (x.y - zi * x.th), ve = x.vu[i] - (x.vy - zi * x.wth); let f, gz;
      if (i === 0) { p[0] = M.sagNominale[0] + e / ce; const [l, r, q] = this.levaA(p[0]); f = Math.max(0, this.kF * R.molla[0] * (this.estesaA - l + R.precarico[0] / 1000 * this.rA)) * r / ce; gz = q / ce; }
      else { p[1] = M.sagNominale[1] + e; const [l, r, q] = this.leva(p[1]); f = Math.max(0, this.kP * R.molla[1] * (this.estesa - l + R.precarico[1] / 1000 * this.r0)) * r; gz = q; }
      f += (ve > 0 ? sm[i][0] * freno(R.compressione[i]) : sm[i][1] * freno(R.estensione[i])) * ve;
      const c = this.corsa[i]; if (p[i] > c) f += M.tampone * (p[i] - c) + 800 * ve; else if (p[i] < 0) f += M.tampone * p[i] * .6;   // tampone e fine corsa in estensione
      const J = -Fx[i] * gz; F[i] = f + J; x.vu[i] += dt * (Fz[i] - m[i] * ge - F[i]) / m[i]; SF += F[i]; Mt -= zi * F[i];
    }
    const FX = Fx[0] + Fx[1]; x.vy += dt * (SF / this.Mb - ge); x.wth += dt * (Mt + this.mom - this.h * FX) / this.Iyy; x.y += dt * x.vy; x.th += dt * x.wth; for (let i = 0; i < 2; i++) x.zu[i] += dt * x.vu[i];
    if (!fermo) { x.u = Math.max(0, x.u + dt * FX / this.M); x.dist += dt * x.u; }
    Object.assign(o, { Fz, Fx, p, ax: FX / this.M });
  }
  retro(p) { return this.fP ? this.fP(p - MOTO.sagNominale[1]) : posterioreCorsa(p); }
  /** geometria che si misura: cannotto e avancorsa cambiano con l'assetto */
  geometria(f = this.fermo) {
    const R = MOTO.raggio[0], q = this.fA(this.eAnt(f.p[0])), wa = q.W, wp = this.retro(f.p[1]).W, sf = (this.tele ? this.reg.sfilamento : 0) / 1000, w = [q.W[1] - q.O[1], q.W[2] - q.O[2]], off = w[1] * q.A[1] - w[0] * q.A[2];
    const inc = Math.atan2(-q.A[2], q.A[1]) - f.th - sf / (MOTO.ruotaAnt[2] - MOTO.ruotaPost[2]);
    return { cannotto: inc / D, avancorsa: (R * Math.sin(inc) - off) / Math.cos(inc) * 1000, interasse: Math.hypot(wa[1] - wp[1], wa[2] - wp[2]) * 1000, forcellone: Math.atan2(MOTO.perno[1] - wp[1], MOTO.perno[2] - wp[2]) / D - f.th / D, baricentro: (this.h + f.y) * 1000 };
  }
  /** piega alla quale la pedana tocca terra, con le corse date */
  piegaMassima(f = this.fermo) { const [px, py, pz] = MOTO.pedana, rc = MOTO.corona[1], h = py + f.y - (pz - this.zg) * f.th - rc, r = Math.hypot(h, px); return (Math.atan2(h, px) + Math.asin(clamp(rc / r, -1, 1))) / D; }
  stato() { const x = this.x, o = this.out; return { y: x.y, th: x.th, p: [...o.p], zu: [...x.zu], Fz: [...o.Fz], Fx: [...o.Fx], u: x.u, la: x.la, d: x.d, X: x.X, Z: x.Z, psi: x.psi, dist: x.dist, ax: o.ax, alza: !!o.alza }; }
  /** posa con le ruote a terra e le corse volute */
  posaCorse(p) { const ef = this.eAnt(p[0]), er = p[1] - MOTO.sagNominale[1], zf = this.zr[0] - this.zg, zr = this.zr[1] - this.zg, th = (ef - er) / (zf - zr); return { p, th, y: -ef + zf * th, zu: [0, 0] }; }
  /** banco: SAG statico (sola moto), SAG con pilota, geometria */
  banco(f = this.fermo) { this.vuota ??= new Moto(this.reg, { pilota: 0 }).fermo.p; return { sagStatico: this.vuota.map(p => p * 1000), sagPilota: this.fermo.p.map(p => p * 1000), ...this.geometria(f), piegaMax: this.piegaMassima(f), carichi: this.fermo.Fz.map(F => F / G), residua: this.corsa.map((c, i) => (c - f.p[i]) * 1000) }; }
}
/** piega d'equilibrio con gomme di sezione rotonda: più della formula del punto, perché l'appoggio si sposta all'interno */
export function piegaEquilibrio(ay, h, rc) { let l = Math.atan(ay / G); for (let i = 0; i < 20; i++) l = Math.atan(ay / G) + Math.asin(clamp(rc * Math.sin(Math.atan(ay / G)) / (h - rc), -1, 1)); return l; }

export function provaMoto(tipo, reg, { v = 60, fondo = 'asciutto', pilota = 75, passeggero = 0, R = 40, dec = .8, h = .03 } = {}) {
  const a = new Moto(reg, { pilota, passeggero }), x = a.x, F = FONDI[fondo], mu = F.mu, dt = 5e-4, fr = [], u0 = v / 3.6, L = MOTO.ruotaAnt[2] - MOTO.ruotaPost[2], rc = (MOTO.corona[0] + MOTO.corona[1]) / 2, H = a.h - rc, I = a.Ixx + a.M * H * H; x.u = u0;
  const per = tipo === 'curva' ? curva(R, 22, Math.max(16, u0 * 1.3)) : diritto, NB = 8, PB = 2.2, ds = tipo === 'dosso' ? dossi(12, NB, PB, h, 1.1) : null, strada = z => (ds ? ds(z) : 0) + (F.ruvido ? ruvido(F.ruvido, z, 1) : 0);
  const T = tipo === 'curva' ? 9 : tipo === 'dosso' ? Math.min(12, (14 + NB * PB) / u0 + 2) : 9, t0 = tipo === 'frenata' ? 2 : 1e9; let s = 0, tr = 0, caduta = null, tocca = null, kc = 0, scivola = 0;
  for (let n = 0; n * dt < T; n++) {
    const t = n * dt; let d = 0, ge = G, err = 0;
    if (t > t0) d = dec * G * Math.min(1, (t - t0) / .4);
    if (tipo === 'curva') {
      const p = per.punto(s); s += dt * x.u; const c = Math.cos(p[2]), sn = Math.sin(p[2]); s += ((x.X - p[0]) * sn + (x.Z - p[1]) * c) * .3; err = (x.X - p[0]) * c - (x.Z - p[1]) * sn;
      const dpsi = Math.atan2(Math.sin(x.psi - p[2]), Math.cos(x.psi - p[2]));
      const kr = per.k(s + x.u * .45) - err * .004 - dpsi * .075, ref = piegaEquilibrio(Math.abs(x.u * x.u * kr), a.h, rc) * Math.sign(kr);
      const des = clamp(26 * (clamp(ref, -1.05, 1.05) - x.la) - 9 * x.wl, -5, 5), br = rc + H * Math.cos(x.la), b = L / 2;
      // curvatura che serve al pilota per ottenere l'accelerazione di rollio voluta
      const kcmd = (G * H * Math.sin(x.la) - I / a.M * des) / (x.u * x.u * br), k0 = x.k, lim = mu * MOTO.gomma.mu * G / (x.u * x.u);
      kc += (kcmd - kc) * dt / .05; x.k = clamp(kc, -lim, lim); scivola = Math.abs(kc) > lim * 1.01 ? scivola + dt : 0; if (scivola > .25 && !caduta) caduta = { t, motivo: 'aderenza' };
      const ay = x.u * x.u * x.k + x.u * b * clamp((x.k - k0) / dt, -.5, .5);
      x.wl += dt * a.M / I * (G * H * Math.sin(x.la) - ay * br); x.la += dt * x.wl; x.d = Math.atan(x.k * L * Math.cos(x.la) / Math.cos(eps));
      x.psi += dt * x.u * x.k; x.X += dt * x.u * Math.sin(x.psi); x.Z += dt * x.u * Math.cos(x.psi); ge = G * Math.cos(x.la) + x.u * x.u * x.k * Math.sin(x.la); a.ay = ay;
    } else { x.Z = x.dist; }
    a.passo(dt, { mu, strada, dec: d, ge });
    if (n % 20 === 0) { const q = { t, err, ...a.stato(), ay: tipo === 'curva' ? x.u * x.u * x.k : 0, s }; Object.assign(q, a.geometria(q)); q.limite = a.piegaMassima(q); if (tipo === 'curva' && !tocca && Math.abs(q.la) / D > q.limite) tocca = { t, piega: q.la / D }; fr.push(q); }
    if (Math.abs(x.la) > 70 * D) { caduta ??= { t, motivo: 'equilibrio' }; break; }
    if (x.th > .7) { caduta = { t, motivo: 'ribaltamento' }; break; }
    if (tipo === 'frenata' && x.u < .4 && t > t0) { tr = tr || t; if (t > tr + .8) break; x.u = 0; }
  }
  const max = f => fr.reduce((m, q) => Math.max(m, f(q)), -1e9), min = f => -max(q => -f(q)), o = { caduta, tocca }, f = a.fermo;
  o.pmax = [max(q => q.p[0]) * 1000, max(q => q.p[1]) * 1000]; o.fondo = [0, 1].map(i => o.pmax[i] > a.corsa[i] * 1000);
  if (tipo === 'frenata') { const i = fr.findIndex(q => q.t >= t0), z = fr.at(-1); o.spazio = z.Z - fr[i].Z; o.dec = max(q => -q.ax) / G; o.avancorsaMin = min(q => q.avancorsa); o.avancorsa0 = fr[0].avancorsa; const w = fr.filter(q => q.t > t0 + .6 && q.u > 2); o.dietro = w.reduce((s, q) => s + q.Fz[1], 0) / w.length / G; o.alza = w.filter(q => q.alza).length > .3 * w.length; o.affonda = o.pmax[0] - f.p[0] * 1000; }
  if (tipo === 'curva') { const c = fr.filter(q => q.t > fr.at(-1).t - 2), m = g => c.reduce((s, q) => s + g(q), 0) / c.length; o.piega = m(q => q.la) / D; o.ay = m(q => q.ay) / G; o.teorica = Math.atan(o.ay) / D; o.limite = m(q => q.limite); o.controsterzo = min(q => q.d) / D; o.largo = max(q => -q.err); }
  if (tipo === 'dosso') { const cr = q => q.dist > 12 && q.dist < 12 + NB * PB, me = (a, b, i) => { const c = fr.filter(q => q.dist > 12 + a * PB && q.dist < 12 + b * PB); return c.reduce((s, q) => s + q.p[i], 0) / c.length * 1000; }; o.primo = me(0, 1, 1); o.ultimo = me(NB - 1, NB, 1); o.impacco = o.ultimo - f.p[1] * 1000; o.stacco = fr.filter(q => cr(q) && q.Fz[1] < 5).length / Math.max(1, fr.filter(cr).length) * 100; }
  return { tipo, veicolo: 'moto', fr, a, per, ds, strada, opz: { v, fondo, pilota, passeggero, R, dec, h }, t0, L, esito: o };
}
