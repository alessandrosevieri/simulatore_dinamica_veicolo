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
