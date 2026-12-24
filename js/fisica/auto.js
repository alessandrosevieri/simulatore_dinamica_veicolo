// DINAMICA DELL'AUTO nel tempo. Gradi di libertà: velocità laterale e imbardata (piano), scuotimento,
// beccheggio e rollio della scocca, moto verticale delle quattro ruote. Assi: vedi vettori.js.
// Semplificato e dichiarato: angoli di scocca piccoli, bracci e boccole rigidi, freni che non bloccano (ABS ideale),
// niente aerodinamica, angolo di sterzo imposto dal guidatore senza elasticità del piantone.
import { AUTO, FONDI } from '../dati.js';
import { Angolo, tabella } from './cinematica.js';
import { Asse, TIPI_AUTO } from './tipi-auto.js';
import { laterale, picco } from './pneumatico.js';
import { curva, diritto, dossi, ruvido, slalom, corsia, buca, raffica, coniToccati } from './percorso.js';
import { G, D, clamp } from './vettori.js';

export const RUOTE = ['AS', 'AD', 'PS', 'PD'], LATO = [1, -1, 1, -1];
export function regolazioniAuto() {
  const r = () => ({ ...AUTO.nominali.ant }), p = () => ({ ...AUTO.nominali.post });
  return {
    tipo: 'quadrilateri',                           // sospensione posteriore, vedi tipi-auto.js
    angoli: [r(), r(), p(), p()],                   // angoli impostati con i registri, alla quota di marcia
    molla: [1, 1, 1, 1],                            // rigidezza relativa
    cedimento: [0, 0, 0, 0],                        // m di altezza persi dalla molla
    amm: [1, 1, 1, 1],                              // smorzamento relativo
    elettronici: false,                             // ammortizzatori a controllo elettronico
    pressione: [2.3, 2.3, 2.3, 2.3],                // bar
    boccola: [0, 0, 0, 0],                          // gioco delle boccole dei bracci, mm
    antirollio: [1, 1], assetto: [0, 0]             // rigidezza barre relativa; m di abbassamento voluto (davanti, dietro)
  };
}
const CARICO = { nessuno: null, passeggeri: { m: 210, y: .62, z: -.15 }, bagagliaio: { m: 150, y: .62, z: -1.45 }, tetto: { m: 120, y: 1.62, z: -.1 } };

export class Auto {
  constructor(reg = regolazioniAuto(), carico = 'nessuno') {
    this.reg = reg; this.carico = carico; const A = AUTO, c = CARICO[carico];
    const m0 = A.massa, M = this.M = m0 + (c ? c.m : 0), b = A.baricentro;
    this.zg = c ? (m0 * b.z + c.m * c.z) / M : b.z; this.h = c ? (m0 * b.y + c.m * c.y) / M : b.y;
    const add = (mm, y, z) => mm * ((y - this.h) ** 2 + (z - this.zg) ** 2);
    this.Iyy = A.Iyy + (c ? add(c.m, c.y, c.z) : 0); this.Izz = A.Izz + (c ? c.m * (c.z - this.zg) ** 2 : 0); this.Ixx = A.Ixx + (c ? c.m * .12 : 0);
    this.ang = [0, 1].map(i => new Angolo(A.ant, LATO[i], A.nominali.ant, A.raggio).regola(reg.angoli[i])); this.asse = new Asse(reg.tipo, reg.angoli.slice(2));
    this.tab = this.ang.map(a => tabella(a, true)); this.tabP = this.asse.tabella();
    const L = A.passo, mu = this.mr = [A.massaRuota[0], A.massaRuota[1], TIPI_AUTO[reg.tipo].m, TIPI_AUTO[reg.tipo].m], Fa = m0 * G * (L / 2 + b.z) / L / 2, Fp = m0 * G * (L / 2 - b.z) / L / 2;
    // molla reale: rigidezza e precarico che reggono l'auto alla quota di marcia; "cedimento" la accorcia
    this.k = []; this.F0 = []; this.L0 = [];
    const tp = this.tabP(0, 0);
    for (let i = 0; i < 4; i++) { const p = i < 2 ? this.tab[i](0) : null, l = p ? p[2] : tp[(i - 2) * 3 + 2], r = p ? p[3] : tp[6] + tp[12], F = (i < 2 ? Fa : Fp) - mu[i] * G; this.k[i] = A.molla[i] / (r * r); this.F0[i] = F / r; this.L0[i] = l; }
    this.carichi0 = [Fa, Fa, Fp, Fp];
    // il baricentro della sola scocca non coincide con quello di tutta l'auto
    this.Mb = this.M - mu[0] - mu[1] - mu[2] - mu[3]; this.mom = (this.M * this.zg - (mu[0] + mu[1] - mu[2] - mu[3]) * L / 2) * G - this.Mb * this.zg * G;
    this.x = { y: 0, vy: 0, th: 0, wth: 0, ph: 0, wph: 0, zu: [0, 0, 0, 0], vu: [0, 0, 0, 0], u: 0, v: 0, r: 0, X: 0, Z: 0, psi: 0, a: [0, 0, 0, 0], d: 0, dist: 0 };
    this.assesta();
  }
  /** lascia assestare il veicolo da fermo e ne ricorda la posizione */
  assesta() { const x = this.x; for (let i = 0; i < 4000; i++) { this.passo(5e-4, { fermo: true }); x.vy *= .995; x.wth *= .995; x.wph *= .995; for (let j = 0; j < 4; j++) x.vu[j] *= .99; } this.fermo = this.stato(); }
  passo(dt, { fermo = false, mu = 1, strada = null, delta = 0, dec = 0, trazione = 0, motrici = 'ant', vento = 0 }) {
    const A = AUTO, x = this.x, R = this.reg, L2 = A.passo / 2, g = A.gomma, kt = g.rigidezza, m = this.mr;
    const Mb = this.Mb, e = [], ve = [], T = [], Fz = [], Fy = [], Fx = [], out = this.out ??= {};
    for (let i = 0; i < 4; i++) {
      const zi = (i < 2 ? L2 : -L2) - this.zg, xi = LATO[i] * A.carreggiata / 2;
      // quota della scocca sopra la ruota: beccheggio th > 0 = muso giù, rollio ph > 0 = lato sinistro su
      const yb = x.y - zi * x.th + xi * x.ph, vb = x.vy - zi * x.wth + xi * x.wph;
      e[i] = x.zu[i] - yb; ve[i] = x.vu[i] - vb; if (i < 2) T[i] = this.tab[i](e[i]);
      const st = strada ? strada(x.dist + (i < 2 ? L2 : -L2), LATO[i]) : 0;
      const kp = (R.pressione[i] / 2.3) ** .8;                 // gomma sgonfia: più cedevole
      Fz[i] = Math.max(0, kp * (this.carichi0[i] + kt * (st - x.zu[i])) - g.smorz * x.vu[i]);
    }
    // asse posteriore: quanto l'escursione della ruota i muove molla e impronta della ruota j
    const tp = this.tabP(e[2], e[3]), acc = (i, j, k) => tp[6 + ((i - 2) * 2 + j - 2) * 3 + k]; T[2] = tp.slice(0, 3); T[3] = tp.slice(3, 6);
    const somma = Fz[0] + Fz[1] + Fz[2] + Fz[3];
    for (let i = 0; i < 4; i++) {
      if (fermo) { Fx[i] = Fy[i] = 0; continue; }
      const s = LATO[i], zi = (i < 2 ? L2 : -L2) - this.zg, xi = s * A.carreggiata / 2, t = T[i];
      // una boccola consumata lascia arretrare il braccio: in frenata la ruota si apre
      const gb = R.boccola[i] ? R.boccola[i] * .32 * D * Math.tanh((x.fx0?.[i] ?? 0) / 900) : 0;
      const dr = -s * (t[1] * D + gb) + (i < 2 ? delta : 0);         // direzione della ruota rispetto alla scocca, + = sinistra
      const al = dr - Math.atan2(x.v + zi * x.r, Math.max(3, x.u - xi * x.r));
      x.a[i] += (al - x.a[i]) * Math.min(1, dt * Math.max(5, x.u) / g.rilassamento);
      const pend = s * t[0] * D - x.ph;                       // la gomma spinge verso il lato da cui pende
      const fr = dec > 0 ? -dec * this.M * (this.quota?.[i] ?? Fz[i] / somma) : (motrici === 'ant') === (i < 2) ? trazione / 2 : 0, P = picco(Fz[i], mu, g);
      Fx[i] = clamp(fr, -.96 * P, .96 * P); const pr = R.pressione[i] / 2.3; Fy[i] = laterale((x.a[i] + g.spintaCamber * pend) * pr ** .45, Fz[i], mu, g, Fx[i]);
      Fx[i] -= (.011 * pr ** -1.6) * Fz[i] * Math.min(1, x.u / 3); (x.fx0 ??= [0, 0, 0, 0])[i] = Fx[i];
      out.lim = out.lim || [0, 0, 0, 0]; out.lim[i] = Math.hypot(Fx[i], Fy[i]) / P;
    }
    let SF = 0, Mth = 0, Mph = 0, FY = 0, FX = 0, Mz = 0;
    const roll = [e[0] - e[1], e[2] - e[3]], Fs = [], el = T.map((t, i) => Math.max(0, this.F0[i] + this.k[i] * (this.L0[i] - t[2] - R.cedimento[i] - R.assetto[i < 2 ? 0 : 1]) * R.molla[i]));
    for (let i = 0; i < 4; i++) {
      const s = LATO[i], t = T[i], zi = (i < 2 ? L2 : -L2) - this.zg, xi = s * A.carreggiata / 2;
      let F = i < 2 ? el[i] * t[3] : el[2] * acc(i, 2, 0) + el[3] * acc(i, 3, 0);
      // controllo elettronico: frena forte quando l'ammortizzatore può calmare la scocca, si apre quando la spingerebbe
      let ca = 1; if (R.elettronici) { const vb = x.vu[i] - ve[i]; ca = -vb * ve[i] > 0 ? Math.min(2.8, .45 + 2.6 * Math.abs(vb) / Math.max(.05, Math.abs(ve[i]))) : .45; }
      F += (ve[i] > 0 ? A.ammCompr[i] : A.ammEst[i]) * R.amm[i] * ca * ve[i];
      F += s * A.antirollio[i < 2 ? 0 : 1] * R.antirollio[i < 2 ? 0 : 1] * roll[i < 2 ? 0 : 1];
      const c = A.corsa; out.tamp = out.tamp || [0, 0, 0, 0]; out.tamp[i] = Math.abs(e[i]) > c ? 1 : 0;
      if (e[i] > c) F += A.tampone * (e[i] - c) + 1500 * ve[i]; else if (e[i] < -c) F += A.tampone * (e[i] + c);
      Fs[i] = F;
      const J = i < 2 ? -Fy[i] * t[4] - Fx[i] * t[5] : -Fy[2] * acc(i, 2, 1) - Fy[3] * acc(i, 3, 1) - Fx[2] * acc(i, 2, 2) - Fx[3] * acc(i, 3, 2);                 // parte di carico che passa dai bracci (centri di rollio e beccheggio)
      x.vu[i] += dt * (Fz[i] - m[i] * G - (F + J)) / m[i];
      SF += F + J; Mth -= zi * (F + J); Mph += xi * (F + J); FY += Fy[i]; FX += Fx[i]; Mz += zi * Fy[i] - xi * Fx[i];
    }
    // vento laterale: spinge in un punto più alto e più avanti del baricentro
    if (vento) { FY += vento; Mz += A.vento.z * vento; Mph -= (A.vento.y - this.h) * vento; Mph -= this.h * vento; }
    x.vy += dt * (SF / Mb - G); x.wth += dt * (Mth + this.mom - this.h * FX) / this.Iyy; x.wph += dt * (Mph + this.h * FY) / this.Ixx;
    x.y += dt * x.vy; x.th += dt * x.wth; x.ph += dt * x.wph; for (let i = 0; i < 4; i++) x.zu[i] += dt * x.vu[i];
    if (!fermo) {
      const du = FX / this.M + x.v * x.r, dv = FY / this.M - x.u * x.r;
      x.u = Math.max(0, x.u + dt * du); x.v += dt * dv; x.r += dt * Mz / this.Izz; x.psi += dt * x.r;
      x.X += dt * (x.u * Math.sin(x.psi) + x.v * Math.cos(x.psi)); x.Z += dt * (x.u * Math.cos(x.psi) - x.v * Math.sin(x.psi)); x.dist += dt * x.u;
    }
    x.d = delta; Object.assign(out, { e, Fz, Fy, Fx, T, Fs, ay: FY / this.M, ax: FX / this.M });
  }
  stato() {
    const x = this.x, o = this.out;
    return { y: x.y, th: x.th, ph: x.ph, e: [...o.e], zu: [...x.zu], Fz: [...o.Fz], Fy: [...o.Fy], Fx: [...o.Fx], ay: o.ay, ax: o.ax, u: x.u, X: x.X, Z: x.Z, psi: x.psi, r: x.r, v: x.v, d: x.d, a: [...x.a], lim: o.lim ? [...o.lim] : [0, 0, 0, 0], dist: x.dist, tamp: [...o.tamp], camber: o.T.map(t => t[0]), toe: o.T.map(t => t[1]) };
  }
  /** coppia che le forze a terra danno allo sterzo, attorno agli assi veri (N·m, + = sinistra) */
  coppiaSterzo() {
    this.ster ??= [0, 1].map(i => { const p = this.ang[i].risolvi(this.fermo.e[i]), r = [0, 1, 2].map(k => p.impronta[k] - p.C[k]), d = p.d; return F => (r[1] * F[2] - r[2] * F[1]) * d[0] + (r[2] * F[0] - r[0] * F[2]) * d[1] + (r[0] * F[1] - r[1] * F[0]) * d[2]; });
    const o = this.out; return [0, 1].reduce((t, i) => t + this.ster[i]([o.Fy[i], o.Fz[i], o.Fx[i]]) - .022 * o.Fy[i], 0);
  }
  /** misure del banco, da fermo e con le ruote dritte */
  /** posizione delle quattro ruote alle escursioni date */
  pose(e, crem = 0) { return [...this.ang.map((a, i) => { const p = a.risolvi(e[i], crem); p.A = a.A; return p; }), ...this.asse.risolvi(e[2], e[3])]; }
  banco(f = this.fermo) {
    const r = this.pose(f.e).map((p, i) => { const s = LATO[i];
      return { campanatura: p.campanatura - s * f.ph / D, convergenza: p.convergenza, incidenza: p.incidenza + f.th / D * -1, kpi: p.kpi + s * f.ph / D, braccioTerra: p.braccioTerra * 1000, avancorsa: p.avancorsa * 1000, altezza: this.altezza(i, f) * 1000, carico: (f.Fz ?? this.fermo.Fz)[i] / G, pezzo: p }; });
    r.spinta = (r[3].convergenza - r[2].convergenza) / 2; r.convAnt = r[0].convergenza + r[1].convergenza; r.centroRollio = [0, 1].map(k => this.centroRollio(k, f) * 1000); r.ribaltamento = this.limiteRibaltamento(); const R = this.reg; r.forEach((q, i) => Object.assign(q, { pressione: R.pressione[i], ammort: R.amm[i] * 100, boccola: R.boccola[i], mollaK: R.molla[i] * 100, barra: R.antirollio[i < 2 ? 0 : 1] * 100 })); return r;
  }
  /** altezza (m) del centro di rollio di un asse: 0 anteriore, 1 posteriore */
  centroRollio(asse, f = this.fermo) { const t = AUTO.carreggiata / 2; if (!asse) return t * (this.tab[0](f.e[0])[4] - this.tab[1](f.e[1])[4]) / 2; const q = this.tabP(f.e[2], f.e[3]); return t * (q[7] - q[13] + q[10] - q[16]) / 2; }
  /** accelerazione laterale (g) alla quale un'auto rigida si ribalta, se la gomma tenesse */
  limiteRibaltamento() { return AUTO.carreggiata / 2 / this.h; }
  /** variazione dell'altezza del passaruota rispetto al nominale */
  altezza(i, f = this.fermo) { const zi = (i < 2 ? 1 : -1) * AUTO.passo / 2 - this.zg; return f.y - zi * f.th + LATO[i] * AUTO.carreggiata / 2 * f.ph; }
}

/** esegue una prova e registra 100 fotogrammi al secondo */
export function provaAuto(tipo, reg, opz = {}) {
  const o = { v: 70, fondo: 'asciutto', carico: 'nessuno', R: 60, dec: .8, h: .06, acc: .45, motrici: 'ant', passo: 18, vento: 80, buca: .07, ...opz }, { v, R, dec, h } = o;
  const a = new Auto(reg, o.carico), x = a.x, F = FONDI[o.fondo], mu = F.mu, dt = 5e-4, fr = [], L = AUTO.passo, u0 = tipo === 'accelerazione' ? 1.5 : v / 3.6, z0 = 14 + L; x.u = u0;
  const per = tipo === 'curva' ? curva(R) : tipo === 'slalom' ? slalom(o.passo, 1.35) : tipo === 'corsia' ? corsia() : diritto, guida = per !== diritto;
  const ds = tipo === 'dosso' ? dossi(z0, 1, 0, h, 1.0) : null, bu = tipo === 'buca' ? buca(z0, o.buca, .55) : null;
  const strada = (z, s) => (ds ? ds(z) : 0) + (bu && s > 0 ? bu(z) : 0) + (F.ruvido ? ruvido(F.ruvido, z, s) : 0);
  const T = tipo === 'dosso' || tipo === 'buca' ? Math.min(9, 24 / u0 + 2.5) : tipo === 'slalom' ? Math.min(16, (40 + 7.5 * o.passo) / u0) : tipo === 'corsia' ? Math.min(12, 150 / u0) : tipo === 'vento' ? 6 : tipo === 'libero' ? 6 : tipo === 'accelerazione' ? 7 : 9;
  const t0 = tipo === 'frenata' ? 2.5 : 1e9; let delta = 0, s = 0, tr = 0, integ = 0, t100 = null, ved = 0, wd = 0;
  for (let n = 0; n * dt < T; n++) {
    const t = n * dt; let trazione = 0, d = 0, err = 0, vento = 0;
    if (tipo === 'accelerazione') trazione = t < .5 ? 0 : Math.min(o.acc * a.M * G * Math.min(1, (t - .5) / .25), 95000 / Math.max(4, x.u));
    else if (t < t0) trazione = clamp((u0 - x.u) * 6000, -2500, 5200); else d = dec * G * Math.min(1, (t - t0) / .15);
    if (tipo === 'vento') { const w = o.vento / 3.6 * raffica(t), q = .5 * 1.2 * (x.u * x.u + w * w) * AUTO.vento.area; vento = -q * AUTO.vento.cy * Math.sin(Math.atan2(w, x.u)); ved += (-(.010 * x.X + .32 * x.psi) - ved) * dt / .4; delta = clamp(ved, -.2, .2); }   // il guidatore si accorge in ritardo e corregge
    // volante libero: lo muovono solo le gomme e la geometria dello sterzo
    if (tipo === 'libero' && t > 1 && a.out.Fy) { wd += dt * (a.coppiaSterzo() - 38 * wd) / 2.6; delta = clamp(delta + dt * wd, -.3, .3); }
    if (guida) {                                              // guidatore: guarda avanti e corregge
      const svelto = tipo !== 'curva', p = per.punto(s), av = svelto ? Math.max(3.5, x.u * .38) : Math.max(5, x.u * .55); s += dt * x.u;
      const c = Math.cos(p[2]), sn = Math.sin(p[2]), lon = (x.X - p[0]) * sn + (x.Z - p[1]) * c; s += lon * .5; err = (x.X - p[0]) * c - (x.Z - p[1]) * sn;
      const q = per.punto(s + av), dx = q[0] - x.X, dz = q[1] - x.Z, lx = dx * Math.cos(x.psi) - dz * Math.sin(x.psi), lz = dx * Math.sin(x.psi) + dz * Math.cos(x.psi), k = 2 * lx / (lx * lx + lz * lz);
      if (!svelto) integ = clamp(integ - err * dt * .025, -.15, .15);
      const des = clamp(svelto ? L * k * (1 + .0016 * x.u * x.u) : L * k - err * .012 + integ, -.42, .42); delta += clamp((des - delta) * dt / (svelto ? .06 : .09), -(svelto ? 1.3 : .9) * dt, (svelto ? 1.3 : .9) * dt);
    }
    a.passo(dt, { mu, strada, delta, dec: d, trazione, motrici: o.motrici, vento });
    if (t100 == null && x.u > 60 / 3.6) t100 = t - .5;
    if (n % 20 === 0) fr.push({ t, err, ...a.stato(), s, vento });
    if (tipo === 'frenata' && x.u < .4 && t > t0) { tr = tr || t; if (t > tr + .8) break; x.u = 0; x.v = 0; x.r = 0; }
    if (Math.abs(x.ph) > .5) break;                           // ribaltamento
    if (Math.abs(Math.atan2(x.v, Math.max(1, x.u))) > 1.2) break;   // testacoda completo: il modello non vale più
  }
  return { tipo, veicolo: 'auto', fr, a, per, ds, bu, strada, opz: o, t0, L, esito: esitoAuto(tipo, fr, a, { R, u0, t0, z0, t60: t100, guida, per }) };
}

/** numeri letti dalla registrazione, mai scritti a mano */
function esitoAuto(tipo, fr, a, { R, u0, t0, z0, t60, guida, per }) {
  const L = AUTO.passo, o = {}, max = f => fr.reduce((m, q) => Math.max(m, f(q)), -1e9), fine = fr[fr.length - 1];
  o.rollio = max(q => Math.abs(q.ph - a.fermo.ph)) / D; o.beccheggio = max(q => Math.abs(q.th - a.fermo.th)) / D; o.tampone = fr.some(q => q.tamp.some(k => k)); o.staccata = max(q => q.Fz.filter(z => z < 5).length) > 0;
  if (tipo === 'frenata') { const i = fr.findIndex(q => q.t >= t0); o.spazio = fine.Z - fr[i].Z; o.devRett = fr[i].X; o.dev = fine.X; o.dec = max(q => -q.ax) / G; }
  if (tipo === 'curva') { const c = fr.filter(q => q.t > fine.t - 2), m = f => c.reduce((s, q) => s + f(q), 0) / c.length; o.ay = m(q => q.ay) / G; o.sterzo = m(q => q.d) / D; o.neutro = L / R / D; o.largo = max(q => -q.err); o.derivaA = m(q => (Math.abs(q.a[0]) + Math.abs(q.a[1])) / 2) / D; o.derivaP = m(q => (Math.abs(q.a[2]) + Math.abs(q.a[3])) / 2) / D; o.giro = Math.abs(fine.v / Math.max(1, fine.u)) > .35; o.v = fine.u * 3.6; }
  if (tipo === 'dosso') { const dopo = fr.filter(q => q.dist > 14 + 2 * L + 1); o.emax = [0, 1, 2, 3].map(i => max(q => q.e[i]) * 1000); const f = a.fermo.y; let e = 0; dopo.forEach(q => { if (Math.abs(q.y - f) > .003 || Math.abs(q.ph - a.fermo.ph) > .003) e = q.t; }); o.smorza = Math.max(0, e - (dopo[0]?.t ?? 0)); o.salto = max(q => q.y - f) * 1000; }
  const g1 = q => Math.abs(q.v / Math.max(1, q.u)); if (guida && tipo !== 'curva') o.coni = coniToccati(per, fr, .87);
  if (guida) { o.imbardata = max(g1) / D * .9; o.giro = max(g1) > .35; o.aymax = max(q => Math.abs(q.ay)) / G; o.errmax = max(q => Math.abs(q.err)); o.alzate = max(q => q.Fz.filter(z => z < 30).length); o.ribalta = Math.abs(fine.ph) > .45; o.lim = max(q => Math.max(...q.lim)); }
  if (tipo === 'accelerazione') { const c = fr.filter(q => q.t > 1.2 && q.t < 2.5), m = f => c.reduce((s, q) => s + f(q), 0) / c.length; o.acc = m(q => q.ax) / G; o.t60 = t60; o.seduta = -m(q => q.th - a.fermo.th) / D; o.passa = (m(q => q.Fz[2] + q.Fz[3]) - a.fermo.Fz[2] - a.fermo.Fz[3]) / G; o.pattina = m(q => Math.max(...q.lim)) > .94; }
  if (tipo === 'buca') { o.emax = [0, 1, 2, 3].map(i => max(q => Math.abs(q.e[i])) * 1000); o.vuoto = [0, 2].map(i => fr.filter(q => q.Fz[i] < 5).length * 10); o.colpo = [0, 1, 2, 3].map(i => max(q => q.Fz[i]) / G); o.dev = fine.X; }
  if (tipo === 'libero') { o.dev = fine.X; o.volante = fine.d / D * 16; }
  if (tipo === 'frenata') o.devFreno = fine.X - o.devRett - (fr.find(q => q.t >= t0)?.psi ?? 0) * o.spazio;
  if (tipo === 'vento') { o.dev = fr.reduce((m, q) => Math.abs(q.X) > Math.abs(m) ? q.X : m, 0); o.raffica = max(q => Math.abs(q.vento)); o.devDurante = (fr.find(q => q.t > 4) || fine).X; }
  o.usura = usura(a); return o;
}
/** consumo relativo del battistrada in rettilineo: 1 = auto a posto. [interno, esterno] per ruota */
export function usura(a) {
  const f = a.fermo, b = a.banco(), c = (b[0].convergenza + b[1].convergenza) / 2, p = (b[2].convergenza + b[3].convergenza) / 2;
  return [0, 1, 2, 3].map(i => { const t = i < 2 ? c : p, g = b[i].campanatura, k = Math.abs(t) * 1.7; return [1 + Math.max(0, -t) * 3 + k * .3 + Math.max(0, -g - .5) * .35, 1 + Math.max(0, t) * 3 + k * .3 + Math.max(0, g) * .35]; });
}
