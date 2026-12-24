// Corpo rigido tenuto da bielle, snodi e cerniere: si cerca la posizione che rispetta tutti i vincoli insieme.
import { add, sub, len, mul, rot, dist } from './vettori.js';
export function gauss(A) { const n = A.length; for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;[A[i], A[p]] = [A[p], A[i]]; for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; if (f) for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c]; } } const x = Array(n); for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; } return x; }
/** Newton: f(x) restituisce i residui, tanti quante le incognite */
export function newton(f, x0) { let x = [...x0], r = f(x); for (let k = 0; k < 25 && Math.max(...r.map(Math.abs)) > 1e-10; k++) { const h = 1e-6, J = x.map((_, j) => { const y = [...x]; y[j] += h; const q = f(y); return q.map((v, i) => (v - r[i]) / h); }), dx = gauss(r.map((v, i) => [...J.map(c => c[i]), -v])); x = x.map((v, i) => v + Math.max(-.2, Math.min(.2, dx[i]))); r = f(x); } x.res = Math.max(...r.map(Math.abs)); return x; }
/** posa di un corpo: spostamento e vettore di rotazione attorno a c */
export const posa = (x, c) => { const w = [x[3], x[4], x[5]], a = len(w), k = a > 1e-12 ? mul(w, 1 / a) : [1, 0, 0], t = [x[0], x[1], x[2]], R = v => a > 1e-12 ? rot(v, k, a) : v; return { R, T: p => add(add(c, t), R(sub(p, c))) }; };
export const biella = (b, q) => { const L = dist(b, q); return P => [dist(P.T(b), q) - L]; };
export const punto = (b, q, assi = [0, 1, 2]) => P => { const p = P.T(b); return assi.map(i => p[i] - q[i]); };
