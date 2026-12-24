// Strada, coni, dossi e scie. Il nastro segue lo stesso percorso usato dalla simulazione.
import * as THREE from 'three';
import { canvasTex } from '../officina/materials.js';
import { V, mesh } from './parti.js';
const std = o => new THREE.MeshStandardMaterial(o);
const grana = (c, a, b, n = 7000) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = a + Math.random() * (b - a); g.fillStyle = `rgba(${v},${v},${v},.16)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
export class Strada3D {
  constructor() {
    this.g = new THREE.Group(); const erba = grana('#4d5a43', 40, 130); erba.repeat.set(160, 160); const p = mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), std({ map: erba, roughness: 1 }), this.g); p.position.y = -.03; p.castShadow = false;
    const as = grana('#3d4043', 40, 150, 12000); this.asf = std({ map: as, roughness: .93 }); this.bagn = std({ map: as, color: 0x8b929a, roughness: .28, metalness: .25 }); this.bia = std({ color: 0xe4e6e2, roughness: .7 }); this.gial = std({ map: canvasTex(128, 32, (g, w, h) => { g.fillStyle = '#d9a514'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1d1f'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 16, h); }), roughness: .7 }); this.var = new THREE.Group(); this.g.add(this.var);
    this.scie = [0xf29a2e, 0x74dcc6].map(c => { const l = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: c, toneMapped: false })); l.frustumCulled = false; this.g.add(l); return l; });
  }
  nastro(per, x0, x1, s0, s1, y, m, passo = 1, fy = null) {
    const n = Math.max(1, Math.ceil((s1 - s0) / passo)), p = [], uv = [], id = []; for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, [x, z, a] = per.punto(s), q = s < 0 ? z + (per.punto(0)[1] === 0 && z === 0 ? s : 0) : z, h = y + (fy ? fy(s) : 0); for (const k of [x0, x1]) { p.push(x + k * Math.cos(a), h, q - k * Math.sin(a)); uv.push(k / 4, s / 4); } if (i < n) { const b = i * 2; id.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); m.side = THREE.DoubleSide; const o = mesh(g, m, this.var); o.castShadow = false; return o;
  }
  prepara(run) {
    this.var.traverse(o => o.geometry?.dispose()); this.var.clear(); const { per, tipo, opz, veicolo } = run, S1 = tipo === 'curva' ? Math.min(25 + 22 + 2 * Math.PI * opz.R * .93, 330) : 260, m = opz.fondo === 'bagnato' ? this.bagn : this.asf;
    this.nastro(per, -5.4, 1.9, -30, S1, 0, m); this.nastro(per, 1.62, 1.74, -30, S1, .006, this.bia); this.nastro(per, -5.24, -5.12, -30, S1, .006, this.bia); for (let s = -28; s < S1; s += 9) this.nastro(per, -1.81, -1.69, s, Math.min(S1, s + 4), .006, this.bia);
    const cono = new THREE.ConeGeometry(.13, .5, 14).translate(0, .25, 0), arancio = std({ color: 0xe0651f, roughness: .6 }), cs = []; for (let s = -20; s < S1; s += 8) for (const k of [2.5, -6]) { const [x, z, a] = per.punto(Math.max(0, s)); cs.push([x + k * Math.cos(a), (s < 0 ? s : z) - k * Math.sin(a)]); } const im = new THREE.InstancedMesh(cono, arancio, cs.length), q = new THREE.Matrix4(); cs.forEach(([x, z], i) => im.setMatrixAt(i, q.makeTranslation(x, 0, z))); im.frustumCulled = false; this.var.add(im);
    if (run.ds) { const z0 = veicolo === 'auto' ? 14 + 2.52 : 12; for (let i = 0; i < (veicolo === 'auto' ? 1 : 8); i++) { const a = z0 + i * 2.2; this.nastro(per, -1.7, 1.6, a, a + 1.1, .004, this.gial, .05, run.ds); } }
    if (tipo === 'frenata') { const z = run.t0 * opz.v / 3.6; this.nastro(per, -1.7, 1.6, z, z + .3, .008, this.bia); }
  }
  scia(k, run, i) { const l = this.scie[k]; l.visible = !!run; if (!run) return; const n = Math.max(2, i), p = new Float32Array(n * 3); for (let j = 0; j < n; j++) { const f = run.fr[Math.min(j, run.fr.length - 1)]; p[j * 3] = f.X; p[j * 3 + 1] = .025; p[j * 3 + 2] = f.Z; } l.geometry.dispose(); l.geometry = new THREE.BufferGeometry(); l.geometry.setAttribute('position', new THREE.BufferAttribute(p, 3)); }
}
