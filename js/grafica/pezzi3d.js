// Disegna un elenco di pezzi [forma, da, a, c]: lo stesso elenco prodotto dalla cinematica dei tipi di sospensione.
import * as THREE from 'three';
import { C, M, V, mesh, asta, tra, sfera, metti, scatola, Molla } from './parti.js';
import { add, sub, mul, unit, dist, lerp } from '../fisica/vettori.js';
const T = {
  braccio: [.018, C.braccio], braccioS: [.013, C.braccioAlto], tirante: [.0085, C.tirante], panhard: [.012, C.bielletta], tubo: [.026, C.braccio], tuboG: [.036, C.braccio], trave: [.022, C.barra], puntone: [.0095, C.bielletta], bilanciere: [.013, C.barra], mozzo: [.019, C.montante], mozzoG: [.028, C.montante], perno: [.013, C.stelo], torsione: [.013, C.molla], semiasse: [.012, C.stelo], albero: [.028, C.stelo], staffa: [.013, C.telaio], biscottino: [.011, C.bielletta], telaio: [.022, C.telaio],
  tuboF: [.0135, C.telaio], ponte: [.017, C.telaio], ponteB: [.014, C.braccio], fodero: [.029, C.amm], stelo: [.0195, C.stelo], forbice: [.009, C.bielletta], asseS: [.018, C.bielletta], cardano: [.038, C.braccioAlto], coppia: [.085, C.montante], reazione: [.0105, C.bielletta], asse: [.013, C.stelo]
};
function crea(k, g, p) {
  if (T[k]) return [asta(T[k][0], T[k][1], g)]; if (k === 'snodo') return [sfera(.017, C.stelo, g)]; if (k === 'snodoG') return [sfera(.036, C.braccio, g)];
  if (k === 'attacco') return [scatola(.05, .05, .05, C.telaio, g)]; if (k === 'duomo') return [mesh(new THREE.CylinderGeometry(.06, .066, .02, 28), C.telaio, g)];
  if (k === 'diff') { const s = sfera(.115, C.montante, g); s.scale.set(.85, 1, 1.1); return [s]; }
  if (k === 'amm') return [asta(.021, C.amm, g), asta(.0095, C.stelo, g)];
  if (k === 'aria') return [asta(.021, C.amm, g), asta(.012, C.stelo, g), mesh(new THREE.CylinderGeometry(.056, .056, 1, 30).translate(0, .5, 0), C.gomma, g), mesh(new THREE.TorusGeometry(.043, .017, 12, 30).rotateX(Math.PI / 2), C.gomma, g), asta(.06, C.telaio, g)];
  if (k === 'molla') { const piccola = dist(p[1], p[2]) < .3, R = piccola ? .034 : .043, m = new Molla(R, .0058, piccola ? 6 : 5.5, C.molla, g), q = [asta(.020, C.amm, g), asta(.0095, C.stelo, g), asta(R + .008, C.amm, g), asta(R + .008, C.amm, g)]; q.molla = m; return q; }
  if (k === 'balestra') return [0, 1, 2].map(() => { const n = 24, geo = new THREE.BoxGeometry(.06, .009, 1, 1, 1, n), o = mesh(geo, C.molla, g); o.frustumCulled = false; o.receiveShadow = false; return o; });
  throw new Error('pezzo sconosciuto: ' + k);
}
function lama(o, a, m, b, i) {                                    // foglia di balestra: parabola che passa per i due occhi e per il ponte
  const g = o.geometry, p = g.attributes.position; o.base ??= p.array.slice(); const f0 = i ? .5 - .5 / (1 + i * .55) : 0, um = (m[2] - a[2]) / (b[2] - a[2]), y = t => { const z = t, l = (z - um) * (z - 1) / ((0 - um) * (0 - 1)), k = z * (z - 1) / (um * (um - 1)), r = z * (z - um) / (1 - um); return a[1] * l + m[1] * k + b[1] * r; };
  for (let j = 0; j < p.count; j++) { const x = o.base[j * 3], h = o.base[j * 3 + 1], u = o.base[j * 3 + 2] + .5, t = um + (f0 + u * (1 - 2 * f0) - .5) * (i ? 1 : 1) + (i ? 0 : .5 - um); p.setXYZ(j, a[0] + x, y(Math.min(1, Math.max(0, t))) + h - i * .0088, a[2] + (b[2] - a[2]) * t); } p.needsUpdate = true; g.computeVertexNormals();
}
export class Pezzi {
  constructor(parent) { this.g = new THREE.Group(); parent.add(this.g); this.l = []; this.firma = ''; }
  posa(elenco) {
    const f = elenco.map(p => p[0]).join(); if (f !== this.firma) { this.firma = f; this.g.traverse(o => o.geometry?.dispose()); this.g.clear(); this.l = elenco.map(p => crea(p[0], this.g, p)); }
    elenco.forEach((p, i) => {
      const [k, a, b, c] = p, o = this.l[i]; if (T[k]) tra(o[0], a, b); else if (k === 'balestra') o.forEach((q, j) => lama(q, a, b, c, j)); else if (k === 'amm') { const m = lerp(a, b, .5); tra(o[0], a, m); tra(o[1], m, b); }
      else if (k === 'aria') { const d = unit(sub(b, a)), L = dist(a, b), t = add(a, mul(d, .55 * L)); tra(o[0], a, t); tra(o[1], t, b); tra(o[2], add(a, mul(d, .5 * L)), b); metti(o[3], add(a, mul(d, .5 * L))); o[3].quaternion.copy(o[2].quaternion); tra(o[4], add(b, mul(d, -.02)), b); }
      else if (k === 'molla') { const d = unit(sub(b, a)), L = dist(a, b), s = add(a, mul(d, Math.min(.045, L * .13))), t = add(b, mul(d, -Math.min(.03, L * .1))), m = add(a, mul(d, Math.min(.16, L * .45))); tra(o[0], a, m); tra(o[1], m, b); o.molla.posa(s, t); tra(o[2], add(s, mul(d, -.007)), s); tra(o[3], t, add(t, mul(d, .007))); }
      else metti(o[0], a);
    });
  }
  mostra(v) { this.g.visible = v; }
}
