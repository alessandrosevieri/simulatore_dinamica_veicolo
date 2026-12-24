// Strada, coni, dossi e scie. Il nastro segue lo stesso percorso usato dalla simulazione.
import * as THREE from 'three';
import { canvasTex } from '../officina/materials.js';
import { V, mesh } from './parti.js';
const std = o => new THREE.MeshStandardMaterial(o);
const grana = (c, a, b, n = 7000) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = a + Math.random() * (b - a); g.fillStyle = `rgba(${v},${v},${v},.16)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
export class Strada3D {
  constructor() {
    this.g = new THREE.Group(); const erba = grana('#4d5a43', 40, 130); erba.repeat.set(160, 160); const p = mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), std({ map: erba, roughness: 1 }), this.g); p.position.y = -.03; p.castShadow = false;
    const as = grana('#3d4043', 40, 150, 12000); this.asf = std({ map: as, roughness: .93 }); this.bagn = std({ map: as, color: 0x4f5e72, roughness: .38, metalness: .1 }); this.bia = std({ color: 0xe4e6e2, roughness: .7 }); this.gial = std({ map: canvasTex(128, 32, (g, w, h) => { g.fillStyle = '#d9a514'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1d1f'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 16, h); }), roughness: .7 }); this.var = null; this.gruppi = new Map();
    // asfalto sconnesso: rappezzi e crepe
    this.sco = std({ map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#46474a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 40 + Math.random() * 110; g.fillStyle = `rgba(${v},${v},${v},.16)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(20,21,23,.55)' : 'rgba(120,118,112,.35)'; g.fillRect(Math.random() * w, Math.random() * h, 40 + Math.random() * 90, 40 + Math.random() * 90); } g.strokeStyle = 'rgba(12,12,13,.8)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) { x += (Math.random() - .5) * 60; y += Math.random() * 34; g.lineTo(x, y); } g.stroke(); } }), roughness: 1 });
    this.scie = [0xf29a2e, 0x74dcc6].map(c => { const l = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: c, toneMapped: false })); l.frustumCulled = false; this.g.add(l); return l; });
  }
  nastro(per, x0, x1, s0, s1, y, m, passo = 1, fy = null) {
    const n = Math.max(1, Math.ceil((s1 - s0) / passo)), p = [], uv = [], id = []; for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, [x, z, a] = per.punto(s), q = s < 0 ? z + (per.punto(0)[1] === 0 && z === 0 ? s : 0) : z, h = y + (fy ? fy(s) : 0); for (const k of [x0, x1]) { p.push(x + k * Math.cos(a), h, q - k * Math.sin(a)); uv.push(k / 4, s / 4); } if (i < n) { const b = i * 2; id.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); m.side = THREE.DoubleSide; const o = mesh(g, m, this.var); o.castShadow = false; return o;
  }
  /** una strada per ogni prova da mostrare: ognuna con il suo fondo, i suoi coni, i suoi dossi */
  prepara(runs) { for (const [r, g] of this.gruppi) if (!runs.includes(r)) { g.traverse(o => o.geometry?.dispose()); g.removeFromParent(); this.gruppi.delete(r); } for (const r of runs) if (!this.gruppi.has(r)) { this.var = new THREE.Group(); this.g.add(this.var); this.gruppi.set(r, this.var); this.costruisci(r); } }
  mostra(run) { for (const [r, g] of this.gruppi) g.visible = r === run; }
  costruisci(run) {
    const { tipo, opz, veicolo } = run, per = tipo === 'curva' ? run.per : { punto: s => [0, s, 0] }, sx = tipo === 'corsia' || tipo === 'scossa' ? -1 : 1, S1 = tipo === 'curva' ? Math.min(25 + 22 + 2 * Math.PI * opz.R * .93, 330) : 260, m = opz.fondo === 'bagnato' ? this.bagn : opz.fondo === 'sconnesso' ? this.sco : this.asf;
    const na = (a, b, ...r) => this.nastro(per, Math.min(a * sx, b * sx), Math.max(a * sx, b * sx), ...r), fine = tipo === 'scossa' || tipo === 'vento' || tipo === 'accelerazione' ? 420 : S1; na(-5.4, 1.9, -30, fine, 0, m); na(1.62, 1.74, -30, fine, .006, this.bia); na(-5.24, -5.12, -30, fine, .006, this.bia); for (let s = -28; s < fine; s += 9) na(-1.81, -1.69, s, Math.min(fine, s + 4), .006, this.bia);
    const cono = new THREE.ConeGeometry(.13, .5, 14).translate(0, .25, 0), arancio = std({ color: 0xe0651f, roughness: .6 }), cs = []; for (let s = -20; s < fine; s += 8) for (const k of [2.5 * sx, -6 * sx]) { const [x, z, a] = per.punto(Math.max(0, s)); cs.push([x + k * Math.cos(a), (s < 0 ? s : z) - k * Math.sin(a)]); } const im = new THREE.InstancedMesh(cono, arancio, cs.length), q = new THREE.Matrix4(); cs.forEach(([x, z], i) => im.setMatrixAt(i, q.makeTranslation(x, 0, z))); im.frustumCulled = false; this.var.add(im);
    for (const [x, z] of run.per.coni || []) { const c = mesh(cono, arancio, this.var); c.scale.set(1.15, 1.3, 1.15); c.position.set(x, 0, z); const f = mesh(new THREE.CylinderGeometry(.078, .098, .1, 14), this.bia, c); f.position.y = .22; }
    if (run.per.ostacolo) { const [x, z] = run.per.ostacolo, b = mesh(new THREE.BoxGeometry(1.8, 1.1, 2.6), std({ color: 0xa3271f, roughness: .6 }), this.var); b.position.set(x, .55, z); const t = mesh(new THREE.BoxGeometry(1.82, .18, 2.62), this.gial, this.var); t.position.set(x, .75, z); }
    if (run.bu) { const z0 = veicolo === 'auto' ? 16.52 : 14, x0 = veicolo === 'auto' ? .42 : -.4, bo = std({ color: 0x55595c, roughness: 1 }), q = std({ color: 0x0d0e0f, roughness: 1 }); this.nastro(per, x0 - .06, x0 + .78, z0 - .06, z0 + .61, .005, bo, .05); this.nastro(per, x0, x0 + .72, z0, z0 + .55, .008, q, .05); }
    if (run.ds) { const z0 = veicolo === 'auto' ? 14 + 2.52 : 12; for (let i = 0; i < (veicolo === 'auto' ? 1 : 8); i++) { const a = z0 + i * 2.2; this.nastro(per, -1.7, 1.6, a, a + 1.1, .004, this.gial, .05, run.ds); } }
    if (tipo === 'frenata') { const z = run.t0 * opz.v / 3.6; this.nastro(per, -1.7, 1.6, z, z + .3, .008, this.bia); }
  }
  scia(k, run, i) { const l = this.scie[k]; l.visible = !!run; if (!run) return; const n = Math.max(2, i), p = new Float32Array(n * 3); for (let j = 0; j < n; j++) { const f = run.fr[Math.min(j, run.fr.length - 1)]; p[j * 3] = f.X; p[j * 3 + 1] = .025; p[j * 3 + 2] = f.Z; } l.geometry.dispose(); l.geometry = new THREE.BufferGeometry(); l.geometry.setAttribute('position', new THREE.BufferAttribute(p, 3)); }
}
