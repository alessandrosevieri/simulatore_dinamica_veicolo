// Percorsi delle prove. Curvatura > 0 = curva a sinistra. s = distanza percorsa (m).
/** ingresso graduale in curva: rettilineo, raccordo, arco */
export function curva(R, s0 = 25, racc = 22) {
  const k = s => s < s0 ? 0 : s < s0 + racc ? (s - s0) / racc / R : 1 / R;
  const ds = .1, pts = [[0, 0, 0]]; for (let i = 1; i < 6000; i++) { const [x, z, p] = pts[i - 1], q = p + k(i * ds) * ds; pts.push([x + Math.sin((p + q) / 2) * ds, z + Math.cos((p + q) / 2) * ds, q]); }
  return { k, ds, pts, punto: s => { const f = Math.min(5998, Math.max(0, s / ds)), i = f | 0, t = f - i, a = pts[i], b = pts[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; } };
}
export const diritto = { k: () => 0, punto: s => [0, s, 0] };
/** dossi: profilo a coseno rialzato, altezza h e lunghezza L */
export const dossi = (z0, n, passo, h, L) => z => { for (let i = 0; i < n; i++) { const d = z - z0 - i * passo; if (d > 0 && d < L) return h * (1 - Math.cos(2 * Math.PI * d / L)) / 2; } return 0; };
/** fondo sconnesso ripetibile: somma di onde, diversa sui due lati */
const W = [[.31, 1, 0, 1.9], [.73, .7, 1.1, .3], [1.37, .5, 2.6, 4.1], [2.4, .33, .7, 2.2], [3.9, .2, 5.1, .9]];
export const ruvido = (amp, z, lato) => amp ? amp * W.reduce((t, [k, a, p, q]) => t + a * Math.sin(k * z * 2 + (lato > 0 ? p : q)), 0) : 0;
/** percorso qualunque dato come spostamento laterale x(z), + = sinistra */
export function daProfilo(f, zmax = 420) {
  const ds = .1, pts = [[0, 0, 0]], d = z => (f(z + .05) - f(z - .05)) / .1; let z = 0; while (z < zmax) { const p = Math.atan(d(z)); z += Math.cos(p) * ds; pts.push([f(z), z, Math.atan(d(z))]); }
  const n = pts.length - 2, punto = s => { const g = Math.min(n, Math.max(0, s / ds)), i = g | 0, t = g - i, a = pts[i], b = pts[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  return { punto, k: s => (punto(s + .6)[2] - punto(s - .6)[2]) / 1.2, f };
}
const liscio = t => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (6 * t - 15) + 10); };
/** slalom tra coni distanti "passo": si passa a lato di ogni cono */
export const slalom = (passo, amp, n = 7, z0 = 40) => { const f = z => { const fine = z0 + (n - 1) * passo, e = liscio((z - z0 + passo) / passo) * (1 - liscio((z - fine) / passo)); return amp * Math.cos(Math.PI * (z - z0) / passo) * e; }; const p = daProfilo(f); p.coni = Array.from({ length: n }, (_, i) => [0, z0 + i * passo]); return p; };
/** cambio di corsia e ritorno, come per evitare un ostacolo */
export const corsia = (lato = 3.3, z0 = 40, l1 = 30, mezzo = 16, l2 = 30) => { const p = daProfilo(z => lato * (liscio((z - z0) / l1) - liscio((z - z0 - l1 - mezzo) / l2))); p.ostacolo = [0, z0 + l1 + mezzo / 2 - 2]; p.coni = [[-1.45, z0 - 2], [1.45, z0 - 2], [lato - 1.45, z0 + l1 + 1], [lato + 1.45, z0 + l1 + 1], [lato - 1.45, z0 + l1 + mezzo - 1], [lato + 1.45, z0 + l1 + mezzo - 1], [-1.45, z0 + l1 + mezzo + l2 + 3], [1.45, z0 + l1 + mezzo + l2 + 3]]; return p; };
/** buca: discesa e risalita ripide */
export const buca = (z0, prof, L) => z => { const d = z - z0; return d <= 0 || d >= L ? 0 : -prof * Math.min(1, d / .12, (L - d) / .12); };
/** raffica: sale in 0,3 s, dura, scende */
export const raffica = (t, t0 = 1.5, T = 2.5) => t < t0 ? 0 : Math.min(1, (t - t0) / .3, Math.max(0, (t0 + T - t) / .3));
/** quanti coni (e l'ostacolo) ha toccato un veicolo largo 2·m */
export function coniToccati(per, fr, m) {
  const xa = z => { const i = fr.findIndex(q => q.Z >= z); return i < 1 ? null : fr[i].X; }; let n = 0; for (const [x, z] of per.coni) { const v = xa(z); if (v != null && Math.abs(v - x) < m + .1) n++; }
  const o = per.ostacolo, v = o && xa(o[1]); return { n, urto: !!o && v != null && Math.abs(v) < m + .9, tot: per.coni.length };
}
