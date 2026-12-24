// ASSI, validi in tutta l'app (fisica e grafica):
//   X = verso la SINISTRA del veicolo, Y = in alto, Z = in avanti. Metri, radianti, newton.
//   Con Y in alto e Z avanti la terna è destrorsa solo se X va a sinistra: non cambiarlo.
//   lato s = +1 ruota sinistra, s = -1 ruota destra. Ordine delle ruote: AS, AD, PS, PD.
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const unit = a => mul(a, 1 / (len(a) || 1));
export const dist = (a, b) => len(sub(a, b));
export const lerp = (a, b, t) => add(a, mul(sub(b, a), t));
/** ruota v attorno all'asse unitario k (Rodrigues) */
export const rot = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a); return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c))); };
export const D = Math.PI / 180;
export const G = 9.81;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
