// Scena: officina, strada, telecamere, etichette, frecce di carico, confronto affiancato, qualità automatica.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { buildWorkshop } from '../officina/car3d.js';
import { Auto3D } from './auto3d.js'; import { Moto3D } from './moto3d.js'; import { Strada3D } from './strada3d.js'; import { Angoli3D } from './angoli3d.js';
import { V, asta, M } from './parti.js';
import { AUTO, MOTO } from '../dati.js';
const VISTE = { intero: { auto: [V(3.6, 1.9, 4.3), V(0, .5, 0)], moto: [V(2.6, 1.45, 2.5), V(0, .75, 0)] }, banco: { auto: [V(2.6, 2.6, 4.6), V(0, .3, 0)], moto: [V(2.7, .95, .35), V(0, .5, 0)] } };
export class Scena {
  constructor(canvas, marks) {
    this.c = canvas; this.marks = marks; this.lab = new Map(); const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.setScissorTest(true); this.ratio = Math.min(devicePixelRatio || 1, 1.75);
    const s = this.s = new THREE.Scene(); s.background = new THREE.Color(0x2b2f32); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .03).texture; s.environmentIntensity = .6;
    this.cam = new THREE.PerspectiveCamera(38, 1, .03, 900); const c = this.ctl = new OrbitControls(this.cam, canvas); c.enableDamping = true; c.dampingFactor = .09; c.maxPolarAngle = Math.PI * .56; c.minDistance = .35; c.maxDistance = 14; c.addEventListener('start', () => this.vola = null);
    const sun = this.sun = new THREE.DirectionalLight(0xfff4e4, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 16 }); s.add(sun, sun.target); const f = new THREE.DirectionalLight(0xcfe2ff, .5); f.position.set(-4, 3, 2); s.add(f);
    const w = this.off = buildWorkshop(); w.scale.setScalar(.1); w.position.set(0, .35, 1.40); w.userData.arms.visible = false; const ob = w.userData.obst; ob.splice(0, 2).forEach(([g]) => g.removeFromParent()); w.children.find(o => o.isGroup && Math.abs(o.children[0]?.position.y - 23.5) < .1)?.removeFromParent(); s.add(w);   // senza ponte: coprirebbe il veicolo
    this.auto = new Auto3D(); this.moto = new Moto3D(); s.add(this.auto.g, this.moto.g); this.strada = new Strada3D(); s.add(this.strada.g); this.ang = new Angoli3D(s);
    const m = new THREE.MeshBasicMaterial({ color: 0x74dcc6, transparent: true, opacity: .85, toneMapped: false }); this.fr = [0, 1, 2, 3].map(() => { const g = new THREE.Group(), a = asta(.018, m, g, .018, 14), p = new THREE.Mesh(new THREE.ConeGeometry(.042, .09, 18).translate(0, .045, 0), m); a.castShadow = a.receiveShadow = false; g.add(p); g.a = a; g.p = p; s.add(g); return g; });
    this.ven = new THREE.Group(); s.add(this.ven); this.vf = [-.9, 0, .9].map(z => { const g = new THREE.Group(), mv = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, toneMapped: false }), a = asta(.02, mv, g, .02, 12), p = new THREE.Mesh(new THREE.ConeGeometry(.06, .15, 16).translate(0, .075, 0), mv); g.add(p); a.castShadow = a.receiveShadow = false; g.rotation.z = Math.PI / 2; g.position.set(0, 0, z); g.a = a; g.p = p; this.ven.add(g); return g; }); this.ven.visible = false;
    this.piastre = [0, 1, 2, 3].map(() => { const o = new THREE.Mesh(new THREE.CylinderGeometry(.2, .21, .012, 40), M.pan); o.receiveShadow = true; s.add(o); return o; });
    this.v = 'auto'; this.vista = 'intero'; this.camS = 'esterna'; this.lente = .016; new ResizeObserver(() => this.misura()).observe(canvas.parentElement); this.misura(); this.salta();
  }
  misura() { const w = this.c.parentElement.clientWidth, h = this.c.parentElement.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); }
  get v3d() { return this[this.v]; }
  imposta(v, vista, ruota = 0) {
    const cambia = v !== this.v || vista !== this.vista || (vista === 'sospensione' && ruota !== this.ruota); this.v = v; this.vista = vista; this.ruota = ruota; const su = vista === 'strada'; this.off.visible = !su; this.strada.g.visible = su; if (!su) this.ven.visible = false; this.auto.g.visible = v === 'auto'; this.moto.g.visible = v === 'moto'; this.auto.isola(vista === 'sospensione' ? ruota : null);
    this.piastre.forEach((p, i) => p.visible = vista === 'banco' && v === 'auto'); this.s.background.set(su ? 0x9fb4c0 : 0x2b2f32); this.s.fog = su ? new THREE.Fog(0x9fb4c0, 60, 330) : null; this.ctl.enabled = !su; if (cambia) this.salta();
  }
  salta() {
    if (this.vista === 'strada') { this.vola = null; return; } let q; if (this.vista === 'sospensione') { if (this.v === 'auto') { const s = this.ruota % 2 ? -1 : 1, z = this.ruota < 2 ? 1.26 : -1.26, a = this.ruota < 2 ? 1 : -1; q = [V(s * .02, .92, z + a * 1.45), V(s * .56, .42, z)]; } else q = this.ruota ? [V(-1.45, .62, -.15), V(0, .42, -.36)] : [V(1.35, .8, 1.35), V(0, .5, .55)]; } else q = VISTE[this.vista][this.v]; this.vola = { t: 0, a: this.cam.position.clone(), b: this.ctl.target.clone(), p: q[0], q: q[1] };
    const k = Math.max(1, 1.15 / ((this.w || 1) / (this.h || 1))); this.vola.p = q[0].clone().sub(q[1]).multiplyScalar(k).add(q[1]);
  }
  subito() { if (this.vola) this.vola.t = 1; }
  etichetta(k, p, testo, cl, vp) {
    let e = this.lab.get(k); if (!e) { e = document.createElement('div'); this.marks.append(e); this.lab.set(k, e); } const q = p.clone().project(this.cam), vis = q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1; e.vivo = true; e.hidden = !vis; if (!vis) return; e.className = 'ang ' + (cl || ''); if (e.t !== testo) e.textContent = e.t = testo; e.style.transform = `translate(${(vp.x + (q.x * .5 + .5) * vp.w).toFixed(1)}px,${(vp.y + (.5 - q.y * .5) * vp.h).toFixed(1)}px) translate(-50%,-50%)`;
  }
  carichi(P, Fz, rif) { this.fr.forEach((g, i) => { g.visible = i < P.length && !!Fz; if (!g.visible) return; const h = Math.max(.002, Fz[i] / 9.81 * rif); g.position.copy(P[i]); g.a.scale.y = h; g.p.position.y = h; g.top = V(P[i].x, P[i].y + h + .17, P[i].z); }); }
  /** frecce del vento, dalla sinistra del veicolo */
  vento(f, forza, m) { const v = Math.abs(forza || 0) > 1; this.ven.visible = v; if (!v) return; const L = m ? Math.abs(forza) / 260 : Math.abs(forza) / 1100; this.ven.position.set(f.X + 1.15 + L, m ? 1.0 : .85, f.Z + .3); for (const g of this.vf) { g.a.scale.y = L; g.p.position.y = L; } }
  telecamera(f, veh) {                                   // telecamere che seguono il veicolo
    const c = this.cam, s = Math.sin(f.psi), k = Math.cos(f.psi), P = (x, y, z) => V(f.X + x * k + z * s, y, f.Z - x * s + z * k), m = veh === 'moto', st = c.aspect < 1.1, q = { esterna: [P((m ? 2.4 : 3.4) * (st ? .5 : 1), m ? 1.35 : 1.9, (m ? -4 : -6) * (st ? 1.2 : 1)), P(0, .7, m ? 1 : 1.5), 45], laterale: [P(m ? 3.9 : 6.2, .85, 0), P(0, .6, 0), 38], frontale: [P(0, 1.05, m ? 4.4 : 6.2), P(0, .6, 0), 34], sospensione: m ? [P(1.7, .5, -.35), P(0, .42, -.4), 42] : [P(1.95, .42, 2.5), P(.55, .35, 1.0), 42], alto: [P(.01, st ? 22 : 17, m ? -1 : -1.5), P(0, 0, m ? 2 : 2.5), 48], guida: null }[this.camS];
    if (q) { c.position.copy(q[0]); c.up.set(0, 1, 0); c.fov = q[2]; c.lookAt(q[1]); }
    else { const S = m ? this.moto.telaio : this.auto.scocca, o = m ? V(0, 1.46, .12) : V(.35, 1.255, -.03), d = m ? V(0, .72, 3) : V(.33, 1.12, 3); c.position.copy(o.applyMatrix4(S.matrixWorld)); c.up.set(0, 1, 0).transformDirection(S.matrixWorld); c.fov = m ? 70 : 62; c.lookAt(d.applyMatrix4(S.matrixWorld)); c.up.set(0, 1, 0); }
    this.sun.target.position.set(f.X, 0, f.Z); this.sun.position.set(f.X + 3, 7, f.Z + 2.5);
  }
  /** disegni: una o due funzioni che posano il veicolo prima di ogni riquadro */
  disegna(dt, pose) {
    this.qualita(dt);                                    // prima del disegno: cambiare risoluzione svuota l'immagine
    const r = this.r, c = this.cam; if (this.vista !== 'strada') { const v = this.vola; if (v) { v.t = Math.min(1, v.t + dt * 1.7); const e = v.t * v.t * (3 - 2 * v.t); c.position.lerpVectors(v.a, v.p, e); this.ctl.target.lerpVectors(v.b, v.q, e); if (v.t >= 1) this.vola = null; } c.up.set(0, 1, 0); c.fov = 38; this.ctl.update(); this.sun.target.position.set(0, 0, 0); this.sun.position.set(2.6, 6.5, 2.4); }
    for (const e of this.lab.values()) e.vivo = false; const n = pose.length; this.off.visible && this.off.userData.obst.forEach(([g, p, rr]) => { const q = V(p.x * .1, 0, p.z * .1 + 1.4); g.visible = q.distanceTo(V(c.position.x, 0, c.position.z)) > rr * .1 + .25; });
    pose.forEach((f, i) => { const vp = { x: this.w / n * i, y: 0, w: this.w / n, h: this.h }; c.aspect = vp.w / vp.h; c.updateProjectionMatrix(); f(vp, i); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.dopo?.(vp, i); r.setViewport(vp.x, 0, vp.w, vp.h); r.setScissor(vp.x, 0, vp.w, vp.h); r.render(this.s, c); });
    for (const [k, e] of this.lab) if (!e.vivo) { e.remove(); this.lab.delete(k); }
  }
  qualita(dt) { this.lente += (dt - this.lente) * .04; this.tq = (this.tq || 0) + dt; if (this.tq < 2.5 || document.hidden) return; if (this.lente > .036 && this.ratio > .7) { this.tq = 0; this.ratio = Math.max(.7, this.ratio * .8); this.misura(); if (this.ratio < 1 && this.r.shadowMap.enabled) { this.r.shadowMap.enabled = false; this.sun.castShadow = false; this.s.traverse(o => o.material && (o.material.needsUpdate = true)); } } }
}
