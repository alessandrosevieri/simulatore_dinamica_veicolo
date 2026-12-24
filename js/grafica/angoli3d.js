// Disegna angoli e misure direttamente sul modello: riferimento (chiaro), asse misurato (verde acqua), arco con il valore.
import * as THREE from 'three';
import { V, v3, asta, tra, sfera } from './parti.js';
const bm = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
export class Angoli3D {
  constructor(scena) {
    const g = this.g = new THREE.Group(); scena.add(g); g.renderOrder = 10; const L = (c, r) => { const o = asta(r, bm(c), g, r, 10); o.castShadow = o.receiveShadow = false; o.renderOrder = 12; return o; };
    this.rif = L(0xf0f1ef, .0035); this.asse = L(0x74dcc6, .005); this.quota = L(0x74dcc6, .005); this.t = [L(0x74dcc6, .0035), L(0x74dcc6, .0035)]; this.pt = [0, 1].map(() => { const s = sfera(.012, bm(0x74dcc6), g); s.castShadow = false; s.renderOrder = 13; return s; });
    this.N = 40; this.geo = new THREE.BufferGeometry(); this.pos = new Float32Array((this.N + 2) * 3); this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); const id = []; for (let i = 1; i <= this.N; i++) id.push(0, i, i + 1); this.geo.setIndex(id);
    this.set = new THREE.Mesh(this.geo, bm(0x74dcc6, .35)); this.set.frustumCulled = false; this.set.renderOrder = 11; g.add(this.set); this.vuoto();
  }
  vuoto() { for (const o of this.g.children) o.visible = false; this.punto = null; }
  colore(ok) { const c = ok === false ? 0xff7d6b : ok ? 0x66c28a : 0x74dcc6; for (const o of [this.asse, this.quota, ...this.t, ...this.pt, this.set]) o.material.color.set(c); }
  /** arco nel piano di a e b (versori) con centro c */
  arco(c, a, b, R) {
    a = a.clone().normalize(); b = b.clone().normalize(); const p = this.pos, q = V(), ang = a.angleTo(b), ax = V().crossVectors(a, b).normalize(); p.set([c.x, c.y, c.z], 0);
    for (let i = 0; i <= this.N; i++) { q.copy(a).applyAxisAngle(ax, ang * i / this.N).multiplyScalar(R).add(c); p.set([q.x, q.y, q.z], (i + 1) * 3); } this.geo.attributes.position.needsUpdate = true; this.set.visible = ang > 1e-4;
    this.linea(this.rif, c.clone().addScaledVector(a, -R * .25), c.clone().addScaledVector(a, R * 1.12)); this.linea(this.asse, c.clone().addScaledVector(b, -R * .25), c.clone().addScaledVector(b, R * 1.12)); this.punto = c.clone().addScaledVector(a.clone().add(b).normalize(), R * 1.2);
  }
  linea(o, a, b) { o.visible = true; tra(o, a.toArray(), b.toArray()); }
  misura(a, b, n = V(0, .05, 0)) { this.linea(this.quota, a, b); this.pt.forEach((s, i) => { s.visible = true; s.position.copy(i ? b : a); }); this.t.forEach((o, i) => { const q = i ? b : a; this.linea(o, q.clone().sub(n), q.clone().add(n)); }); this.punto = a.clone().lerp(b, .5).add(V(0, .04, 0)); }
  auto(id, i, P, S, x) {
    const w = q => v3(q).applyMatrix4(S.matrixWorld), d = q => v3(q).transformDirection(S.matrixWorld), k = id === 'spinta' || id === 'passo' ? 2 : i, p = P[k], s = k % 2 ? -1 : 1, UP = V(0, 1, 0), n = d(p.n), W = w(p.W);
    if (id === 'centroRollio') { const k = i < 2 ? 0 : 2, a = w(P[k].impronta), b = w(P[k + 1].impronta), c = V((a.x + b.x) / 2, x.v / 1000, (a.z + b.z) / 2); this.linea(this.asse, a, c); this.linea(this.quota, b, c); this.linea(this.rif, V(c.x, 0, c.z), V(c.x, .8, c.z)); this.pt[0].visible = true; this.pt[0].position.copy(c); this.punto = c.clone().add(V(0, .1, 0)); return; }
    if (id === 'ribaltamento') { const a = w(P[1].impronta), c = V(a.x, 0, x.zg), g = V(0, x.h, x.zg); this.arco(c, UP, g.clone().sub(c), .62); this.linea(this.asse, c, g); this.pt[0].visible = true; this.pt[0].position.copy(g); this.punto = g.clone().add(V(0, .1, 0)); return; }
    if (id === 'campanatura') { const u = UP.clone().addScaledVector(n, -n.y).setZ(0); this.arco(W.clone().add(V(s * .13, 0, 0)), UP, u, .46); }
    else if (id === 'convergenza') { const h = V(-s * n.z, 0, s * n.x); this.arco(W.clone().add(V(0, .36, 0)), V(0, 0, 1), h, .5); }
    else if (id === 'incidenza' || id === 'kpi') { const a = d(p.d), c = w(p.C); if (id === 'kpi') { a.setZ(0); c.z = W.z + .14; } else { a.setX(0); c.x = W.x + s * .13; } this.arco(c, UP, a, .62); const g = w(p.terra); if (id === 'kpi') g.z = c.z; else g.x = c.x; this.linea(this.quota, c, g); }
    else if (id === 'avancorsa' || id === 'braccioTerra') { const g = w(p.terra), c = w(p.impronta), y = .006; g.y = c.y = y; if (id === 'avancorsa') { g.x = c.x = W.x + s * .13; } else { g.z = c.z = W.z + .17; } this.misura(g, c); const t = w(p.T); if (id === 'avancorsa') t.x = g.x; else t.z = g.z; this.linea(this.asse, g, t); }
    else if (id === 'altezza') { const a = V(W.x + s * .16, 0, W.z + .4), b = w([p.W[0] + s * .16, .665, p.W[2] + .4]); b.x = a.x; b.z = a.z; this.misura(a, b, V(.05, 0, 0)); }
    else if (id === 'carreggiata') { const a = w(P[i < 2 ? 1 : 3].impronta), b = w(P[i < 2 ? 0 : 2].impronta), z = i < 2 ? .5 : -.5; a.z += z; b.z += z; a.y = b.y = .01; this.misura(a, b); }
    else if (id === 'passo') { const a = w(P[2].impronta), b = w(P[0].impronta); a.x += .25; b.x += .25; a.y = b.y = .01; this.misura(a, b); }
    else if (id === 'spinta') { const h = q => { const n = d(P[q].n), s = q % 2 ? -1 : 1; return V(-s * n.z, 0, s * n.x); }, a = h(2).add(h(3)); this.arco(V(0, .02, W.z), V(0, 0, 1), a, 2.2); }
  }
  moto(id, i, m) {
    const S = m.telaio, w = q => v3(q).applyMatrix4(S.matrixWorld), UP = V(0, 1, 0), x = .22, side = v => { v.x = x; return v; }, W = [w(m.ra.position.toArray()), w(m.rp.position.toArray())], A = v3(m.qa.A).transformDirection(S.matrixWorld), O = w(m.qa.O);
    if (id === 'cannotto' || id === 'avancorsa') { const t = -O.y / A.y, g = side(O.clone().addScaledVector(A, t)); if (id === 'cannotto') { this.arco(side(O.clone().addScaledVector(A, .12)), UP, A, .62); this.linea(this.quota, g, side(O.clone())); } else { const c = side(W[0].clone()); c.y = g.y = .006; this.misura(g, c); this.linea(this.asse, g, side(O.clone().addScaledVector(A, .7))); } }
    else if (id === 'antiAff') { const t = m.tiro, W0 = side(w(t.W)), I = side(w([0, t.y, t.z])), T = side(W0.clone()); T.y = .005; const lim = p => { const d = p.clone().sub(T); return d.length() > 2.2 ? T.clone().add(d.setLength(2.2)) : p; }, J = lim(I); this.linea(this.rif, W0, side(w([0, .42, -.10])).lerp(W0, -1)); this.linea(this.t[0], side(w(t.b2)), J); this.linea(this.asse, T, J); this.pt[0].visible = true; this.pt[0].position.copy(J); this.punto = T.clone().lerp(J, .6).add(V(0, .12, 0)); }
    else if (id === 'interasse') this.misura(side(W[1].clone()), side(W[0].clone()));
    else if (id === 'forcellone') { const p = side(w([0, .42, -.10])); this.arco(p, V(0, 0, -1), side(W[1].clone()).sub(p), .62); }
    else if (id === 'sagPilota' || id === 'sagStatico') { const r = side(W[i].clone()), q = m.sag[i] / 1000, a = r.clone(); if (i === 0) a.addScaledVector(A, -q); else a.y -= q; this.misura(a, r, V(0, 0, .07)); }
    else if (id === 'baricentro') { const c = V(0, m.hg, m.zgw); this.misura(V(x, 0, c.z), side(c), V(0, 0, .07)); }
    else if (id === 'piegaMax') { const p = w([.28, .30, -.16]); this.linea(this.quota, V(0, .005, p.z), p); this.pt[0].visible = true; this.pt[0].position.copy(p); this.punto = p.clone().add(V(0, .06, 0)); }
  }
}
