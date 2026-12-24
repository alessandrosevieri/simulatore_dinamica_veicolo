// Mattoni 3D condivisi (metri). Ogni pezzo collegato si posa tra due punti veri: così gli snodi non si staccano mai.
import * as THREE from 'three';
import { M } from '../officina/materials.js';
export { M };
export const V = (x, y, z) => new THREE.Vector3(x, y, z), v3 = p => new THREE.Vector3(p[0], p[1], p[2]);
const std = o => new THREE.MeshStandardMaterial(o);
export const C = {
  braccio: std({ color: 0x4a5157, metalness: .55, roughness: .48 }), braccioAlto: std({ color: 0x6d757b, metalness: .7, roughness: .4 }), montante: std({ color: 0x8a867f, metalness: .65, roughness: .55 }),
  molla: std({ color: 0x2f6fae, metalness: .3, roughness: .38 }), amm: std({ color: 0x24282c, metalness: .5, roughness: .35 }), stelo: std({ color: 0xe2e6e8, metalness: 1, roughness: .14 }),
  tirante: std({ color: 0xb9bec2, metalness: .9, roughness: .3 }), barra: std({ color: 0x8c2f28, metalness: .35, roughness: .45 }), gomma: M.rubber, telaio: std({ color: 0x33383c, metalness: .45, roughness: .55 }),
  disco: std({ color: 0xc3c7c9, metalness: .95, roughness: .28 }), pinza: std({ color: 0x8f2a22, roughness: .5 }), bielletta: std({ color: 0xd0a030, metalness: .6, roughness: .4 })
};
export function mesh(g, m, p) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; if (p) p.add(o); return o; }
const Y = V(0, 1, 0), t0 = V(), t1 = V();
/** cilindro (anche conico) lungo 1, da posare con tra(a, b) */
export const asta = (r, m, p, r2 = r, seg = 18) => mesh(new THREE.CylinderGeometry(r2, r, 1, seg).translate(0, .5, 0), m, p);
export function tra(o, a, b, scala = true) { t0.set(...a); t1.set(...b).sub(t0); const l = t1.length(); o.position.copy(t0); o.quaternion.setFromUnitVectors(Y, t1.divideScalar(l || 1)); if (scala) o.scale.y = l; return o; }
export const sfera = (r, m, p) => mesh(new THREE.SphereGeometry(r, 20, 14), m, p);
export const metti = (o, a) => { o.position.set(...a); return o; };
export const scatola = (w, h, d, m, p) => mesh(new THREE.BoxGeometry(w, h, d), m, p);
/** molla elicoidale lunga 1 lungo Y; il filo non si schiaccia quando la si comprime */
export class Molla {
  constructor(R, filo, spire, m, p) {
    this.N = spire * 18; this.R = R; this.f = filo; this.sp = spire; this.K = 8; const n = (this.N + 1) * (this.K + 1);
    const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.n = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n, 3));
    const id = []; for (let i = 0; i < this.N; i++) for (let j = 0; j < this.K; j++) { const a = i * (this.K + 1) + j, b = a + this.K + 1; id.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(id); this.o = mesh(g, m, p); this.o.frustumCulled = false; this.L = 0;
  }
  posa(a, b) {
    tra(this.o, a, b, false); const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (Math.abs(L - this.L) < 2e-4) return; this.L = L; const { N, K, R, f, sp, p, n } = this; let k = 0;
    for (let i = 0; i <= N; i++) { const u = i / N, w = u * sp * 2 * Math.PI, e = .9 / sp, q = u < e ? 0 : u > 1 - e ? 1 : (u - e) / (1 - 2 * e), y = f + q * (L - 2 * f), c = Math.cos(w), s = Math.sin(w); for (let j = 0; j <= K; j++) { const v = j / K * 2 * Math.PI, cv = Math.cos(v), sv = Math.sin(v); n[k] = c * cv; n[k + 1] = sv; n[k + 2] = s * cv; p[k] = c * (R + f * cv); p[k + 1] = y + f * sv; p[k + 2] = s * (R + f * cv); k += 3; } }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}
/** orienta un gruppo con gli assi dati (vettori unitari ortogonali) */
const mat = new THREE.Matrix4();
export function orienta(o, x, y, z, p) { mat.makeBasis(v3(x), v3(y), v3(z)); o.quaternion.setFromRotationMatrix(mat); if (p) o.position.set(...p); return o; }
