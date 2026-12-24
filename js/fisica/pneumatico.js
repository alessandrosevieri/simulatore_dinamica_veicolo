// Pneumatico: forza laterale che cresce con la deriva e poi satura; la rigidezza dipende dal carico,
// e l'aderenza massima cresce meno del carico (per questo il trasferimento di carico costa aderenza).
/** @param a deriva (rad)  @param Fz carico (N)  @param mu aderenza del fondo  @param g dati gomma  @param pr pressione relativa */
export function laterale(a, Fz, mu, g, Fx = 0) {
  if (Fz <= 1) return 0;
  const D = picco(Fz, mu, g), K = g.c1 * Math.sin(2 * Math.atan(Fz / g.c2)), B = K / (g.forma * D);
  return D * Math.sin(g.forma * Math.atan(B * a)) * Math.sqrt(Math.max(0, 1 - Math.min(1, (Fx / D) ** 2)));   // cerchio di aderenza
}
export const picco = (Fz, mu, g) => Math.max(1, mu * Fz * (1 - g.sensib * (Fz / g.Fz0 - 1)));
