// DINAMICA DELLA MOTO. Due modelli accoppiati:
//  1) nel piano della moto: scuotimento, beccheggio e corsa delle due sospensioni;
//  2) in curva: rollio (piega) come pendolo inverso che il pilota controlla con lo sterzo.
//     Per piegare a sinistra lo sterzo va prima un poco a destra: il controsterzo nasce dal calcolo.
// Semplificato e dichiarato: telaio e forcella rigidi, inclinazione longitudinale piccola anche in impennata.
// Sbacchettamento e serpeggiamento stanno in sterzo.js, con un modello a parte.
import { MOTO, FONDI } from '../dati.js';
import { curva, diritto, dossi, ruvido, slalom, corsia, buca, raffica, coniToccati } from './percorso.js';
import { TIPI_ANT, TIPI_POST, anteriore3, posteriore3 } from './tipi-moto.js';
import { scossa, analizza } from './sterzo.js';
import { G, D, clamp } from './vettori.js';

export function regolazioniMoto() { return { precarico: [15, 13], compressione: [1.5, 1.5], estensione: [1.5, 1.5], sfilamento: 0, molla: [1, 1], ant: 'rovesciata', post: 'leveraggio', ammSterzo: 7, gioco: 0, stretti: 0, olio: 1, allineamento: 0, squadrata: 0, grippato: 0 }; }  // precarico in mm, idraulica in giri dal tutto chiuso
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
    this.reg = reg; const M = MOTO; this.bau = 0; this.pil = pilota; this.pas = passeggero;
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
  passo(dt, { fermo = false, mu = 1, strada = null, dec = 0, spinta = 0, ge = G }) {
    const M = MOTO, x = this.x, R = this.reg, m = M.massaRuota, o = this.out ??= {}, ce = this.ce, g = M.gomma, Fz = [], Fx = [0, 0], F = [], p = [], sm = [M.smorzAnt, M.smorzPost]; let SF = 0, Mt = 0;
    for (let i = 0; i < 2; i++) { const st = strada ? strada(x.dist + this.zr[i]) : 0; Fz[i] = Math.max(0, g.rigidezza * (st - x.zu[i]) - g.smorz * x.vu[i]); }
    if (dec > 0) { const F0 = dec * this.M, q = mu * g.mu, s = Fz[0] + Fz[1] || 1; Fx[1] = -Math.min(F0 * .3, q * Fz[1] * .9); Fx[0] = -Math.min(F0 + Fx[1], q * Fz[0] * .96); o.alza = Fz[1] < 5; }
    if (spinta > 0) Fx[1] = Math.min(spinta, mu * g.mu * Fz[1] * .97); o.davantiSu = Fz[0] < 5;
    for (let i = 0; i < 2; i++) {
      const zi = this.zr[i] - this.zg, e = x.zu[i] - (x.y - zi * x.th), ve = x.vu[i] - (x.vy - zi * x.wth); let f, gz;
      if (i === 0) { p[0] = M.sagNominale[0] + e / ce; const [l, r, q] = this.levaA(p[0]); f = Math.max(0, this.kF * R.molla[0] * (this.estesaA - l + R.precarico[0] / 1000 * this.rA)) * r / ce; gz = q / ce; }
      else { p[1] = M.sagNominale[1] + e; const [l, r, q] = this.leva(p[1]); f = Math.max(0, this.kP * R.molla[1] * (this.estesa - l + R.precarico[1] / 1000 * this.r0)) * r; gz = q; }
      f += (ve > 0 ? sm[i][0] * freno(R.compressione[i]) : sm[i][1] * freno(R.estensione[i])) * (i ? 1 : R.olio) * ve;
      if (i && R.grippato) f += 1500 * R.grippato * Math.tanh(ve / .03);                // leveraggio grippato: attrito secco
      const c = this.corsa[i]; if (p[i] > c) f += M.tampone * (p[i] - c) + 800 * ve; else if (p[i] < 0) f += M.tampone * p[i] * .6;   // tampone e fine corsa in estensione
      if (i === 1 && spinta > 0) gz = -this.tiro(p[1]).tg;   // in accelerazione conta il tiro della catena (o del cardano)
      const J = -Fx[i] * gz; F[i] = f + J; x.vu[i] += dt * (Fz[i] - m[i] * ge - F[i]) / m[i]; SF += F[i]; Mt -= zi * F[i];
    }
    const FX = Fx[0] + Fx[1]; x.vy += dt * (SF / this.Mb - ge); x.wth += dt * (Mt + this.mom - this.h * FX) / this.Iyy; x.y += dt * x.vy; x.th += dt * x.wth; for (let i = 0; i < 2; i++) x.zu[i] += dt * x.vu[i];
    if (!fermo) { x.u = Math.max(0, x.u + dt * FX / this.M); x.dist += dt * x.u; }
    Object.assign(o, { Fz, Fx, p, ax: FX / this.M });
  }
  /** tiro catena: la ruota motrice spinge come se il forcellone ruotasse attorno al punto dove si incontrano forcellone e catena */
  tiro(p) {
    const k = Math.round(p * 2000); if ((this.ct ??= new Map()).has(k)) return this.ct.get(k); const q = this.retro(k / 2000), W = q.W, P = MOTO.perno, R = MOTO.raggio[1]; let a1, a2, b1, b2;
    if (this.reg.post === 'cardano') { const r = q.F.find(z => z[0] === 'reazione'), h = q.F.find(z => z[0] === 'cardano'); a1 = P; a2 = h[2]; b1 = r[1]; b2 = r[2]; }
    else { const [y, z, r1] = MOTO.pignone, r2 = MOTO.corona_, dy = y - W[1], dz = z - W[2], d = Math.hypot(dy, dz), f = Math.atan2(dy, dz) + Math.asin((r1 - r2) / d) , n = [Math.cos(f), -Math.sin(f)]; a1 = P; a2 = W; b1 = [0, y + r1 * n[0], z + r1 * n[1]]; b2 = [0, W[1] + r2 * n[0], W[2] + r2 * n[1]]; }
    const ma = (a2[1] - a1[1]) / (a2[2] - a1[2]), mb = (b2[1] - b1[1]) / (b2[2] - b1[2]), z = (b1[1] - a1[1] + ma * a1[2] - mb * b1[2]) / (ma - mb), y = a1[1] + ma * (z - a1[2]), tg = clamp((y - (W[1] - R)) / (z - W[2]), -1, 2);
    const v = { y, z, tg, b1, b2, W }; this.ct.set(k, v); return v;
  }
  /** 100%: in accelerazione il retrotreno non si abbassa e non si alza */
  antiAffondamento(f = this.fermo) { return this.tiro(f.p[1]).tg / (this.h / (this.zr[0] - this.zr[1])) * 100; }
  retro(p) { return this.fP ? this.fP(p - MOTO.sagNominale[1]) : posterioreCorsa(p); }
  /** geometria che si misura: cannotto e avancorsa cambiano con l'assetto */
  geometria(f = this.fermo) {
    const R = MOTO.raggio[0], q = this.fA(this.eAnt(f.p[0])), wa = q.W, wp = this.retro(f.p[1]).W, sf = (this.tele ? this.reg.sfilamento : 0) / 1000, w = [q.W[1] - q.O[1], q.W[2] - q.O[2]], off = w[1] * q.A[1] - w[0] * q.A[2];
    const inc = Math.atan2(-q.A[2], q.A[1]) - f.th - sf / (MOTO.ruotaAnt[2] - MOTO.ruotaPost[2]);
    return { cannotto: inc / D, avancorsa: (R * Math.sin(inc) - off) / Math.cos(inc) * 1000, interasse: Math.hypot(wa[1] - wp[1], wa[2] - wp[2]) * 1000, forcellone: Math.atan2(MOTO.perno[1] - wp[1], MOTO.perno[2] - wp[2]) / D - f.th / D, baricentro: (this.h + f.y) * 1000 };
  }
  /** piega alla quale la pedana tocca terra, con le corse date */
  piegaMassima(f = this.fermo) { const [px, py, pz] = MOTO.pedana, rc = MOTO.corona[1], h = py + f.y - (pz - this.zg) * f.th - rc, r = Math.hypot(h, px); return (Math.atan2(h, px) + Math.asin(clamp(rc / r, -1, 1))) / D; }
  stato() { const x = this.x, o = this.out; return { y: x.y, th: x.th, p: [...o.p], zu: [...x.zu], Fz: [...o.Fz], Fx: [...o.Fx], u: x.u, la: x.la, d: x.d, X: x.X, Z: x.Z, psi: x.psi, dist: x.dist, ax: o.ax, alza: !!o.alza, davantiSu: !!o.davantiSu }; }
  /** posa con le ruote a terra e le corse volute */
  posaCorse(p) { const ef = this.eAnt(p[0]), er = p[1] - MOTO.sagNominale[1], zf = this.zr[0] - this.zg, zr = this.zr[1] - this.zg, th = (ef - er) / (zf - zr); return { p, th, y: -ef + zf * th, zu: [0, 0] }; }
  /** banco: SAG statico (sola moto), SAG con pilota, geometria */
  banco(f = this.fermo) { const R0 = this.reg; this.vuota ??= new Moto(this.reg, { pilota: 0 }).fermo.p; return { sagStatico: this.vuota.map(p => p * 1000), sagPilota: this.fermo.p.map(p => p * 1000), ...this.geometria(f), antiAff: this.antiAffondamento(f), piegaMax: this.piegaMassima(f), carichi: this.fermo.Fz.map(F => F / G), mollaK: R0.molla.map(k => k * 100), olio: R0.olio * 100, compr: R0.compressione, est: R0.estensione, allineamento: R0.allineamento, piatto: R0.squadrata * 40, gioco: R0.gioco * 100, stretti: R0.stretti * 100, attrito: R0.grippato * 100, residua: this.corsa.map((c, i) => (c - f.p[i]) * 1000) }; }
}
/** piega d'equilibrio con gomme di sezione rotonda: più della formula del punto, perché l'appoggio si sposta all'interno */
export function piegaEquilibrio(ay, h, rc) { let l = Math.atan(ay / G); for (let i = 0; i < 20; i++) l = Math.atan(ay / G) + Math.asin(clamp(rc * Math.sin(Math.atan(ay / G)) / (h - rc), -1, 1)); return l; }

/** quanto pesa l'effetto giroscopico delle ruote nel rollio: metri da sommare al braccio della forza centrifuga */
const bracciogiro = M => (.62 / MOTO.raggio[0] + .85 / MOTO.raggio[1]) / M;

export function provaMoto(tipo, reg, opz = {}) {
  const o = { v: 60, fondo: 'asciutto', pilota: 75, passeggero: 0, bauletto: 0, R: 40, dec: .8, h: .03, acc: .8, passo: 16, vento: 60, durata: 3.5, buca: .06, ...opz }, { v, R, dec, h } = o;
  const a = new Moto(reg, { pilota: o.pilota, passeggero: o.passeggero }), x = a.x, F = FONDI[o.fondo], mu = F.mu, dt = 5e-4, fr = [], u0 = tipo === 'accelerazione' ? 5 : v / 3.6, L = MOTO.ruotaAnt[2] - MOTO.ruotaPost[2], rc = (MOTO.corona[0] + MOTO.corona[1]) / 2, H = a.h - rc, I = a.Ixx + a.M * H * H, bg = bracciogiro(a.M); x.u = u0;
  if (tipo === 'scossa') return provaScossa(a, o);
  if (tipo === 'libero') return provaAllineamento(a, o);
  const per = tipo === 'curva' ? curva(R, 22, Math.max(16, u0 * 1.3)) : tipo === 'slalom' ? slalom(o.passo, .6) : tipo === 'corsia' ? corsia(3.3, 40, 44, 18, 44) : diritto, guida = per !== diritto || tipo === 'vento';
  const NB = 8, PB = 2.2, ds = tipo === 'dosso' ? dossi(12, NB, PB, h, 1.1) : null, bu = tipo === 'buca' ? buca(14, o.buca, .55) : null, strada = z => (ds ? ds(z) : 0) + (bu ? bu(z) : 0) + (F.ruvido ? ruvido(F.ruvido, z, 1) : 0);
  const T = tipo === 'dosso' ? Math.min(12, (14 + NB * PB) / u0 + 2) : tipo === 'buca' ? 20 / u0 + 2 : tipo === 'slalom' ? Math.min(16, (40 + 7.5 * o.passo) / u0) : tipo === 'corsia' ? Math.min(14, 170 / u0) : tipo === 'accelerazione' ? 5 : tipo === 'vento' ? 4.5 + o.durata : 9, t0 = tipo === 'frenata' ? 2 : 1e9;
  let s = 0, tr = 0, caduta = null, tocca = null, kc = 0, scivola = 0, stima = 0, gas = 1, spig = 0, ge0 = G;
  for (let n = 0; n * dt < T; n++) {
    const t = n * dt; let d = 0, ge = G, err = 0, spinta = 0, fw = 0;
    if (t > t0) d = dec * G * Math.min(1, (t - t0) / .4);
    if (tipo === 'accelerazione') { const im = -(x.th - a.fermo.th); gas = im > .2 ? Math.max(0, gas - dt * 6) : im < .12 ? Math.min(1, gas + dt * 1.5) : gas; spinta = t < .6 ? 0 : gas * Math.min(o.acc * a.M * G * Math.min(1, (t - .6) / .35), 78000 / Math.max(4, x.u)); }
    if (tipo === 'vento') { const w = o.vento / 3.6 * raffica(t, 1.5, o.durata), q = .5 * 1.2 * (x.u * x.u + w * w) * MOTO.vento.area; fw = -q * MOTO.vento.cy * Math.sin(Math.atan2(w, x.u)) / a.M; stima += (fw - stima) * dt / .35; }
    if (guida) {
      const p = per.punto(s), vel = tipo === 'slalom' || tipo === 'corsia', tv = tipo === 'vento'; s += dt * x.u; const c = Math.cos(p[2]), sn = Math.sin(p[2]); s += ((x.X - p[0]) * sn + (x.Z - p[1]) * c) * .3; err = (x.X - p[0]) * c - (x.Z - p[1]) * sn;
      const dpsi = Math.atan2(Math.sin(x.psi - p[2]), Math.cos(x.psi - p[2])), hv = MOTO.vento.y;
      const eq = k => piegaEquilibrio(Math.abs(x.u * x.u * k) * (1 + bg / a.h), a.h, rc) * Math.sign(k), kv = per.k, sa = s + x.u * (vel ? .32 : .45);
      const kr = kv(sa) - err * (tv ? .45 / (x.u * x.u) : .004) - dpsi * (tv ? 1.25 / x.u : vel ? .11 : .075), ref = eq(kr) + Math.asin(clamp(spig / (G * H), -.8, .8)) - Math.asin(clamp(stima * hv / (G * H), -.8, .8));
      // nelle manovre svelte il pilota non chiede mai tutta l'aderenza: piuttosto allarga
      const lr = vel ? Math.atan(.62 * mu * MOTO.gomma.mu) : 1.05;
      const sv = vel || tv, kP = sv ? 40 : 26, kD = sv ? 14 : 9, aM = sv ? 18 : 5, des = clamp(kP * (clamp(ref, -lr, lr) - x.la) - kD * x.wl, -aM, aM), br = rc + H * Math.cos(x.la) + bg, b = L / 2;
      // curvatura che serve al pilota per ottenere l'accelerazione di rollio voluta (il vento lo sente in ritardo)
      const kcmd = (G * H * Math.sin(x.la) + stima * hv - spig - I / a.M * des) / (x.u * x.u * br), k0 = x.k, lim = mu * MOTO.gomma.mu * G / (x.u * x.u), lc = vel ? lim * .98 : Infinity;
      kc += (clamp(kcmd, -lc, lc) - kc) * dt / .05; x.k = clamp(kc, -lim, lim); scivola = Math.abs(vel ? (G * H * Math.sin(x.la)) / (x.u * x.u * br) : kc) > lim * 1.01 ? scivola + dt : 0; if (scivola > .25 && !caduta) caduta = { t, motivo: 'aderenza' };
      const ay = x.u * x.u * x.k + x.u * b * clamp((x.k - k0) / dt, -.5, .5);
      // gomma squadrata: appena la moto si inclina l'appoggio salta sullo spigolo e la raddrizza; il pilota se ne accorge in ritardo
      const sp = reg.squadrata * .034 * Math.tanh(x.la / .09) * ge0; spig += (sp - spig) * dt / .25;
      x.wl += dt * a.M / I * (G * H * Math.sin(x.la) - ay * br + fw * hv - sp); x.la += dt * x.wl; x.d = Math.atan(x.k * L * Math.cos(x.la) / Math.cos(eps));
      x.psi += dt * x.u * x.k; x.X += dt * x.u * Math.sin(x.psi); x.Z += dt * x.u * Math.cos(x.psi); ge = G * Math.cos(x.la) + x.u * x.u * x.k * Math.sin(x.la); ge0 = ge; a.ay = ay;
    } else { x.Z = x.dist; }
    a.passo(dt, { mu, strada, dec: d, spinta, ge });
    if (n % 20 === 0) { const q = { t, err, ...a.stato(), ay: guida ? x.u * x.u * x.k : 0, s, vento: fw * a.M }; Object.assign(q, a.geometria(q)); q.limite = a.piegaMassima(q); if (guida && !tocca && Math.abs(q.la) / D > q.limite) tocca = { t, piega: Math.abs(q.la) / D }; fr.push(q); }
    if (Math.abs(x.la) > 70 * D) { caduta ??= { t, motivo: 'equilibrio' }; break; }
    if (Math.abs(x.th) > .7) { caduta = { t, motivo: x.th > 0 ? 'ribaltamento' : 'impennata' }; break; }
    if (tipo === 'frenata' && x.u < .4 && t > t0) { tr = tr || t; if (t > tr + .8) break; x.u = 0; }
  }
  const max = f => fr.reduce((m, q) => Math.max(m, f(q)), -1e9), min = f => -max(q => -f(q)), e = { caduta, tocca }, f = a.fermo, fine = fr.at(-1), med = (c, g) => c.reduce((s, q) => s + g(q), 0) / c.length;
  e.pmax = [max(q => q.p[0]) * 1000, max(q => q.p[1]) * 1000]; e.fondo = [0, 1].map(i => e.pmax[i] > a.corsa[i] * 1000);
  if (tipo === 'frenata') { const i = fr.findIndex(q => q.t >= t0); e.spazio = fine.Z - fr[i].Z; e.dec = max(q => -q.ax) / G; e.avancorsaMin = min(q => q.avancorsa); e.avancorsa0 = fr[0].avancorsa; const w = fr.filter(q => q.t > t0 + .6 && q.u > 2); e.dietro = med(w, q => q.Fz[1]) / G; e.alza = w.filter(q => q.alza).length > .3 * w.length; e.stoppie = max(q => q.th - f.th) / D; e.affonda = e.pmax[0] - f.p[0] * 1000; }
  if (tipo === 'curva') { const c = fr.filter(q => q.t > fine.t - 2), m = g => med(c, g); e.piega = m(q => q.la) / D; e.ay = m(q => q.ay) / G; e.teorica = Math.atan(e.ay) / D; e.limite = m(q => q.limite); e.controsterzo = min(q => q.d) / D; e.largo = max(q => -q.err); e.giro = (piegaEquilibrio(e.ay * G * (1 + bg / a.h), a.h, rc) - piegaEquilibrio(e.ay * G, a.h, rc)) / D; }
  if (tipo === 'dosso') { const cr = q => q.dist > 12 && q.dist < 12 + NB * PB, me = (a, b, i) => med(fr.filter(q => q.dist > 12 + a * PB && q.dist < 12 + b * PB), q => q.p[i]) * 1000; e.primo = me(0, 1, 1); e.ultimo = me(NB - 1, NB, 1); e.impacco = e.ultimo - f.p[1] * 1000; e.stacco = fr.filter(q => cr(q) && q.Fz[1] < 5).length / Math.max(1, fr.filter(cr).length) * 100; }
  e.pmin = [0, 1].map(i => min(q => q.p[i]) * 1000); e.estesa = fr.filter(q => q.t > .2 && Math.min(...q.p) <= 0).length / fr.length * 100;
  if (tipo === 'slalom' || tipo === 'corsia') { e.piegaMax = max(q => Math.abs(q.la)) / D; e.errmax = max(q => Math.abs(q.err)); e.coni = coniToccati(per, fr, .32); e.sterzo = max(q => Math.abs(q.d)) / D; e.aymax = max(q => Math.abs(q.ay)) / G; let w = 0; for (let j = 1; j < fr.length; j++) w = Math.max(w, Math.abs(fr[j].la - fr[j - 1].la) * 100); e.velRollio = w / D; }
  if (tipo === 'accelerazione') { const c = fr.filter(q => q.t > 1.4 && q.t < 2.6); e.acc = med(c, q => q.ax) / G; e.davanti = med(c, q => q.Fz[0]) / G; e.impennata = max(q => -(q.th - f.th)) / D; e.alza = fr.filter(q => q.davantiSu).length > 15; e.dietroCorsa = (med(c, q => q.p[1]) - f.p[1]) * 1000; e.v = fine.u * 3.6; }
  if (tipo === 'buca') { e.vuoto = [0, 1].map(i => fr.filter(q => q.Fz[i] < 5).length * 10); e.colpo = [0, 1].map(i => max(q => q.Fz[i]) / G); }
  if (tipo === 'vento') { e.dev = min(q => q.X); const w = fr.filter(q => q.t > .3 + o.durata && q.t < 1.2 + o.durata); e.piega = med(w, q => q.la) / D; e.teorica = Math.asin(e.piega ? med(w, q => -q.vento) * MOTO.vento.y / (a.M * G * H) : 0) / D; e.raffica = max(q => Math.abs(q.vento)); }
  return { tipo, veicolo: 'moto', fr, a, per, ds, bu, strada, opz: o, t0, L, esito: e };
}
/** colpo al manubrio in rettilineo: nasce uno sbacchettamento o un serpeggiamento? */
function provaScossa(a, o) {
  a.bau = o.bauletto;
  const u = o.v / 3.6, { fr: q } = scossa(a, u, a.reg, { bauletto: o.bauletto }), f = a.fermo, g = a.geometria(), fr = q.map(k => ({ ...f, ...g, ...k, u, dist: u * k.t, Fz: [...f.Fz], Fx: [0, 0], ax: 0, ay: u * k.r, err: k.X, s: u * k.t, vento: 0, limite: a.piegaMassima() }));
  // la parte veloce è lo sterzo meno la sua media mobile; la parte lenta è la piega
  const d = q.map(k => k.d), l = q.map(k => k.la), mob = (y, n) => y.map((_, i) => { const A = Math.max(0, i - n), B = Math.min(y.length, i + n + 1); let s = 0; for (let j = A; j < B; j++) s += y[j]; return s / (B - A); }), lento = mob(d, 7), veloce = d.map((x, i) => x - lento[i]), lm = mob(l, 6), lp = lm.map((x, i) => i ? x - lm[i - 1] : 0), pi = 112;
  const w = analizza(veloce.slice(pi, 330), .01), s = analizza(lp.slice(pi, 560), .01), amp = (y, A, B) => Math.max(...y.slice(A, B).map(Math.abs)) / D, e = { caduta: null, tocca: null, pmax: f.p.map(p => p * 1000), fondo: [false, false] };
  e.wob = { hz: w.hz, cr: w.cresc, inizio: amp(veloce, 112, 140), fine: amp(veloce, 540, 590), cresce: w.hz > 5 && w.cresc > -.3 }; e.wob.lento = !e.wob.cresce && w.hz > 5 && w.cresc > -2; e.wea = { hz: s.hz, cr: s.cresc, inizio: amp(lm, 112, 210), fine: amp(lm, 480, 590) }; e.wea.cresce = !e.wob.cresce && s.hz > .8 && s.hz < 4.6 && s.cresc > -.3; e.wea.lento = !e.wob.cresce && !e.wea.cresce && s.hz > .8 && s.cresc > -1.2;
  return { tipo: 'scossa', veicolo: 'moto', fr, a, per: diritto, ds: null, bu: null, strada: () => 0, opz: o, t0: 1, L: MOTO.ruotaAnt[2] - MOTO.ruotaPost[2], esito: e };
}

/** rettilineo: se la ruota posteriore guarda di lato, la moto va dritta ma di traverso e il manubrio resta girato */
function provaAllineamento(a, o) {
  const u = o.v / 3.6, L = MOTO.ruotaAnt[2] - MOTO.ruotaPost[2], th = a.reg.allineamento / 200, f = a.fermo, g = a.geometria(), fr = []; let psi = 0, X = 0;   // mm di differenza tra i due tendicatena, distanti 200 mm
  for (let i = 0; i < 600; i++) { const t = i / 100, r = u * (-th - psi) / L; psi += r * .01 * (t > .5 ? 1 : 0); X += u * (psi + th) * .01 * (t > .5 ? 1 : 0); fr.push({ ...f, ...g, t, u, la: 0, d: psi * -1 / Math.cos(eps), psi, X, Z: u * t, dist: u * t, s: u * t, Fz: [...f.Fz], Fx: [0, 0], ax: 0, ay: 0, err: X, vento: 0, limite: a.piegaMassima() }); }
  const q = fr.at(-1); return { tipo: 'libero', veicolo: 'moto', fr, a, per: diritto, ds: null, bu: null, strada: () => 0, opz: o, t0: 1, L, esito: { caduta: null, tocca: null, manubrio: q.d / D, impronte: Math.abs(L * Math.sin(psi)) * 1000, pmax: f.p.map(p => p * 1000), fondo: [false, false] } };
}
