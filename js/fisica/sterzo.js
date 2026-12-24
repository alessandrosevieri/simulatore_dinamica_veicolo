// OSCILLAZIONI DELLO STERZO in rettilineo: sbacchettamento (wobble) e serpeggiamento (weave).
// Modello lineare a quattro moti (laterale, imbardata, piega, sterzo) con due corpi, telaio e avantreno,
// ruote che girano (effetto giroscopico) e gomme che rispondono in ritardo. È la strada classica di questi studi.
// Semplificato e dichiarato: telaio e forcella rigidi, piccole oscillazioni, gomme sature solo in modo approssimato,
// pilota passivo. Le velocità a cui nascono le oscillazioni sono indicative, non quelle di una moto precisa.
import { MOTO } from '../dati.js';
import { gauss } from './vincoli.js';
import { G, D, clamp } from './vettori.js';
export class Sterzo {
  /** @param moto Moto già assestata @param reg {ammSterzo N·m·s, gioco 0..1, stretti 0..1} @param carico {bauletto kg} */
  constructor(moto, { ammSterzo = 7, gioco = 0, stretti = 0 } = {}, { bauletto = 0 } = {}) {
    const g = moto.geometria(), e = g.cannotto * D, mf = 31, M = moto.M + bauletto, s = this.s = Math.sin(e), c = this.c = Math.cos(e), wb = g.interasse / 1000;
    const zr = MOTO.ruotaPost[2], h = (moto.h * moto.M + 1.0 * bauletto) / M, zg = (moto.zg * moto.M + (-.95) * bauletto) / M;
    // riferimento a terra sotto la ruota posteriore; avantreno: baricentro poco avanti all'asse di sterzo
    const ef = .026, hf = .46, tn = this.tn = g.avancorsa / 1000 * c, af = wb + g.avancorsa / 1000 - hf * Math.tan(e) + ef * c, ar = ((zg - zr) * M - af * mf) / (M - mf), hr = (h * M - hf * mf) / (M - mf), mr = M - mf;
    this.M = M; const Zf = this.Zf = M * G * (zg - zr) / wb, Zr = this.Zr = M * G - Zf, R = MOTO.raggio;
    const J = [[mr, [1, ar, hr, 0]], [mf, [1, af, hf, ef]], [moto.Ixx + bauletto * .05 - 4, [0, 0, 1, 0]], [1.3, [0, 0, 1, s]], [19 + bauletto * .25, [0, 1, 0, 0]], [.48, [0, 1, 0, c]]];
    this.Mm = [0, 1, 2, 3].map(i => [0, 1, 2, 3].map(j => J.reduce((t, [m, a]) => t + m * a[i] * a[j], 0))); this.cen = [0, 1, 2, 3].map(i => mr * J[0][1][i] + mf * J[1][1][i]);
    this.gH = M * h; this.S = mf * ef + Zf / G * tn; this.wb = wb; this.If = .62 / R[0]; this.Ir = .85 / R[1];
    this.Cf = 11.5 * Zf; this.Cr = 11.5 * Zr; this.Kf = .95 * Zf; this.Kr = .95 * Zr; this.sig = [.24, .26]; this.tp = [.024, .03]; this.reg = { ammSterzo, gioco, stretti }; this.kp = 90;
    this.x = [0, 0, 0, 0, 0, 0, 0, 0];               // v, r, piega', sterzo', piega, sterzo, forza ant., forza post.
  }
  derivata(x, u, T) {
    const [v, r, lp, dp, la, de, Yf, Yr] = x, { s, c, tn, wb } = this, Hf = this.If * u, Hr = this.Ir * u, H = Hf + Hr, R = this.reg;
    const F = this.cen.map(k => -k * u * r);
    F[1] += H * lp + Hf * s * dp; F[2] += -H * r - Hf * c * dp; F[3] += Hf * (c * lp - s * r);               // effetto giroscopico
    F[2] += G * (this.gH * la + this.S * de); F[3] += G * this.S * (la + s * de);                             // peso
    F[0] += Yf + Yr; F[1] += wb * Yf; F[3] -= tn * Yf;                                                        // gomme
    const Tp = -(this.tp[0] * Yf), Tr = -(this.tp[1] * Yr); F[1] += Tp + Tr; F[3] += c * Tp;
    // cuscinetti con gioco: dentro il gioco l'ammortizzatore di sterzo e il pilota non lavorano, e l'avantreno flette
    const cs = (R.ammSterzo + 1.2) * (1 - .8 * R.gioco); F[3] += T - cs * dp - R.stretti ** 2.6 * 11 * Math.tanh(dp / .06);
    F[3] += this.kp * la;                                                                                    // il pilota raddrizza la moto piano, con poca forza
    const af = c * de - (v + wb * r - tn * dp) / u, ar = -v / u, sat = (y, m) => m * Math.tanh(y / m), Kc = 1 - .25 * R.gioco;
    const Y1 = sat(Kc * this.Cf * af + this.Kf * (la + s * de), 1.1 * this.Zf), Y2 = sat(this.Cr * ar + this.Kr * la, 1.1 * this.Zr);
    const a = gauss(this.Mm.map((q, i) => [...q, F[i]])); return [...a, lp, dp, (Y1 - Yf) * u / this.sig[0], (Y2 - Yr) * u / this.sig[1]];
  }
  passo(dt, u, T = 0) { const x = this.x, k1 = this.derivata(x, u, T), y = x.map((v, i) => v + dt / 2 * k1[i]), k2 = this.derivata(y, u, T); this.x = x.map((v, i) => v + dt * k2[i]); this.x[5] = clamp(this.x[5], -.35, .35); this.x[4] = clamp(this.x[4], -.7, .7); }
}
/** scossa al manubrio e misura delle oscillazioni */
export function scossa(moto, u, reg, car, T = 6, t0 = 1) {
  const s = new Sterzo(moto, reg, car), dt = 5e-4, fr = []; let X = 0, Z = 0, psi = 0;
  for (let n = 0; n * dt < T; n++) { const t = n * dt; s.passo(dt, u, t > t0 && t < t0 + .06 ? 16 : 0); const [v, r, , , la, de] = s.x; psi += r * dt; X += dt * (u * Math.sin(psi) + v); Z += dt * u * Math.cos(psi); if (n % 20 === 0) fr.push({ t, la, d: de, psi, X, Z, r }); }
  return { fr, s };
}
/** frequenza e smorzamento della parte veloce (sterzo) o lenta (piega) del segnale */
export function analizza(y, dt) {
  const m = y.reduce((a, b) => a + b, 0) / y.length, pk = []; for (let i = 1; i < y.length - 1; i++) { const a = Math.abs(y[i] - m); if (a > Math.abs(y[i - 1] - m) && a >= Math.abs(y[i + 1] - m) && a > 1e-7) pk.push([i * dt, a, Math.sign(y[i] - m)]); }
  const q = pk.filter((p, i) => !i || p[2] !== pk[i - 1][2]); if (q.length < 4) return { hz: 0, cresc: -9 }; const n = q.length - 1, hz = n / 2 / (q[n][0] - q[0][0]); const k = Math.max(1, Math.min(n, 12)); return { hz, cresc: Math.log(q[k][1] / q[0][1]) / (q[k][0] - q[0][0]) };
}
