// Modello 3D dell'auto. Le posizioni arrivano dalla cinematica (Angolo.risolvi): qui non si calcola nessun angolo.
import * as THREE from 'three';
import { AUTO } from '../dati.js';
import { add, sub, mul, unit, cross, dot, lerp, rot, dist } from '../fisica/vettori.js';
import { Asse } from '../fisica/tipi-auto.js';
import { cremagliera } from '../fisica/cinematica.js';
import { buildCar, wheel } from '../officina/car3d.js';
import { Pezzi } from './pezzi3d.js';
import { M, C, V, mesh, asta, tra, sfera, metti, scatola, Molla, orienta } from './parti.js';

const L2 = AUTO.passo / 2;
class Ruota3D {
  constructor(i, p) {
    this.i = i; this.s = i % 2 ? -1 : 1; this.ant = i < 2; const g0 = this.g = new THREE.Group(); p.add(g0); const g = this.fisse = new THREE.Group(); g0.add(g);
    // ruota e parti solidali al montante
    this.mozzo = new THREE.Group(); g0.add(this.mozzo); if (i > 1) this.pz = new Pezzi(g0); const w = this.ruota = new THREE.Group(); this.mozzo.add(w);
    const r = wheel(1, 0, w, true); r.parent.position.set(0, 0, 0); w.scale.setScalar(.1);
    const X = (R, h, m, x, q = w, seg = 40) => { const o = mesh(new THREE.CylinderGeometry(R, R, h, seg).rotateZ(Math.PI / 2), m, q); o.position.x = x; return o; };
    X(1.38, .2, C.disco, .1, w, 56); X(.62, .5, C.montante, .25);
    const k = this.mozzo; X(.052, .07, C.montante, -.035, k, 28); const pz = scatola(.05, .12, .075, C.pinza, k); pz.position.set(.005, .06, -.115);
    this.snodi = [0, 1, 2, 3].map(() => sfera(.017, C.stelo, g));
    this.m1 = asta(.021, C.montante, g, .026); this.m2 = asta(.019, C.montante, g, .024); this.m3 = asta(.013, C.montante, g, .018);
    this.b1 = asta(.019, C.braccio, g, .015); this.b2 = asta(.019, C.braccio, g, .015); this.traversa = asta(.013, C.braccio, g);
    this.boc = [0, 1, 2, 3].map(() => mesh(new THREE.CylinderGeometry(.026, .026, .05, 22).rotateX(Math.PI / 2), C.gomma, g));
    this.tir = asta(.0085, C.tirante, g); this.dado = asta(.013, C.bielletta, g, .013, 6);
    if (!this.ant) { this.a1 = asta(.013, C.braccioAlto, g, .011); this.a2 = asta(.013, C.braccioAlto, g, .011); }
    this.corpo = asta(this.ant ? .027 : .024, C.amm, g); this.stelo = asta(.0105, C.stelo, g); this.molla = new Molla(this.ant ? .047 : .043, .0062, 5.5, C.molla, g);
    this.pi = [0, 1].map(() => mesh(new THREE.CylinderGeometry(this.ant ? .058 : .053, .05, .008, 30).translate(0, -.004, 0), C.amm, g)); this.soff = asta(.018, C.gomma, g, .021);
    this.duomo = mesh(new THREE.CylinderGeometry(.075, .085, .022, 34), C.telaio, g);
    this.bie = asta(.0065, C.bielletta, g); this.leva = asta(.0105, C.barra, g);
  }
  /** p = posizione dalla cinematica */
  posa(p, giro = 0) {
    const { s } = this, u = unit(sub([0, 1, 0], mul(p.n, p.n[1]))), z = cross(p.n, u); orienta(this.mozzo, p.n, u, z, p.W); this.ruota.rotation.x = s * giro; if (this.pz) { const e = !!p.pezzi && !p.base; this.pz.mostra(e); this.fisse.visible = !e; if (e) { this.pz.posa(p.pezzi); return; } }
    const [A, B] = p.A, N = add(p.W, mul(p.n, -.05));
    tra(this.b1, A, p.C); tra(this.b2, B, p.C); [A, B].forEach((q, i) => metti(this.boc[i], q)); const tq = this.ant ? .4 : .684; tra(this.traversa, lerp(A, p.C, tq), lerp(B, p.C, tq));
    [p.C, p.P, p.Q].forEach((q, i) => metti(this.snodi[i], q)); tra(this.m1, N, p.C); tra(this.m3, N, p.P); tra(this.tir, p.Q, p.P); tra(this.dado, lerp(p.Q, p.P, .72), lerp(p.Q, p.P, .84));
    if (this.ant) {                                           // montante telescopico: corpo solidale al mozzo, stelo che scorre fino al duomo
      const a = add(p.C, mul(p.d, .10)), b = add(p.C, mul(p.d, .44)), t = add(p.T, mul(p.d, -.018));
      tra(this.corpo, a, b); tra(this.stelo, b, p.T); tra(this.m2, N, add(p.C, mul(p.d, .17))); this.molla.posa(b, t); this.pos(this.pi[0], b, p.d); this.pos(this.pi[1], add(t, mul(p.d, .008)), p.d); tra(this.soff, t, lerp(t, b, .35)); this.pos(this.duomo, add(p.T, mul(p.d, .004)), [0, 1, 0]); this.snodi[3].visible = false;
    } else {
      const [E, F] = p.B; tra(this.a1, E, p.T); tra(this.a2, F, p.T); metti(this.boc[2], E); metti(this.boc[3], F); metti(this.snodi[3], p.T); tra(this.m2, N, p.T);
      const a = p.mollaBasso, b = p.mollaAlto, d = unit(sub(b, a)), m = add(a, mul(d, .23)), t = add(b, mul(d, -.03)), k = add(a, mul(d, .19)); tra(this.corpo, a, m); tra(this.stelo, m, b); this.molla.posa(k, t); this.pos(this.pi[0], k, d); this.pos(this.pi[1], add(t, mul(d, .008)), d); tra(this.soff, t, lerp(t, k, .3)); this.pos(this.duomo, add(b, [0, .012, 0]), [0, 1, 0]);
    }
    this.boc[2].visible = this.boc[3].visible = !this.ant;
    // barra antirollio: la leva ruota finché la bielletta ha la sua lunghezza
    const O = this.barraO, q = p.biella, l = this.lb; let lo = -1.2, hi = 1.2; const E = a => add(O, rot([0, 0, (this.ant ? -1 : 1) * this.rl], [1, 0, 0], a));
    this.e0 ??= 0; let a = this.e0; for (let i = 0; i < 14; i++) { const f = dist(E(a), q) - l; if (Math.abs(f) < 1e-7) break; a -= f / ((dist(E(a + 1e-5), q) - dist(E(a - 1e-5), q)) / 2e-5); } this.err = Math.abs(dist(E(a), q) - l); tra(this.leva, O, E(a)); tra(this.bie, E(a), q); this.fine = O;
  }
  pos(o, a, d) { tra(o, a, add(a, d), false); }
  /** punti fissi della barra antirollio, scelti una volta alla quota di marcia */
  barra(p) { this.barraO = this.ant ? [this.s * (Math.abs(p.biella[0]) - .004), p.biella[1] + .085, p.biella[2] + .19 * -1 + .0] : [this.s * (Math.abs(p.biella[0]) - .004), p.biella[1] + .075, p.biella[2] + .2]; this.rl = .19 * (this.ant ? -1 : -1); const E = add(this.barraO, [0, 0, (this.ant ? -1 : 1) * this.rl]); this.lb = dist(E, p.biella); this.e0 = 0; }
}

export class Auto3D {
  constructor() {
    this.g = new THREE.Group(); this.scocca = new THREE.Group(); this.g.add(this.scocca);
    this.r = [0, 1, 2, 3].map(i => new Ruota3D(i, this.scocca));
    this.telaietto = new THREE.Group(); this.scocca.add(this.telaietto); this.crem = asta(.013, C.stelo, this.telaietto); this.scat = asta(.026, C.montante, this.telaietto); this.barre = [asta(.0105, C.barra, this.telaietto), asta(.0095, C.barra, this.telaietto)];
    this.fatto = false; this.telP = new THREE.Group(); this.telaietto.add(this.telP); this.telP.add(this.barre[1]);
    // pianale posteriore: gli attacchi dei vari tipi si appoggiano qui
    this.pian = new THREE.Group(); this.telaietto.add(this.pian); const pl = scatola(1.3, .02, 1.5, new THREE.MeshStandardMaterial({ color: 0x8b949a, transparent: true, opacity: .22, depthWrite: false }), this.pian); pl.position.set(0, .73, -1.22); pl.castShadow = false; this.carichi3d(); this.pali = Array.from({ length: 16 }, () => asta(.012, C.telaio, this.pian)); this.carrozzeria();
  }
  carrozzeria() {
    const c = buildCar(); this.cor = c; for (const [w] of c.wheels) w.parent.removeFromParent(); c.bay.removeFromParent(); const b = this.body = new THREE.Group(); b.add(c.group); b.scale.setScalar(.1); b.position.set(0, .35, 1.40); this.scocca.add(b);
    this.ghost = new THREE.MeshPhysicalMaterial({ color: 0x9fc0da, transparent: true, opacity: .10, roughness: .15, depthWrite: false, side: THREE.DoubleSide }); this.mm = []; b.traverse(o => { if (o.isMesh) this.mm.push([o, o.material, o.material === M.paint || o.material.isMeshPhysicalMaterial]); }); this.modo = '';
  }
  /** persone e bagagli semitrasparenti, dove la simulazione mette il loro peso */
  carichi3d() {
    const m = new THREE.MeshStandardMaterial({ color: 0xd9b06a, transparent: true, opacity: .42, roughness: .7, depthWrite: false }), nuovo = () => { const g = new THREE.Group(); this.scocca.add(g); return g; }, sc = (g, w, h, d, p) => { const o = scatola(w, h, d, m, g); o.position.set(...p); o.castShadow = false; };
    const pe = nuovo(); for (const [x, z] of [[-.35, -.13], [-.35, -1.02], [.35, -1.02]]) { const b = mesh(new THREE.CapsuleGeometry(.14, .34, 6, 18), m, pe); b.position.set(x, .84, z); b.rotation.x = -.2; const t = sfera(.105, m, pe); t.position.set(x, 1.22, z - .06); for (const s of [-1, 1]) tra(asta(.07, m, pe, .05), [x + s * .09, .62, z + .05], [x + s * .11, .66, z + .42]); }
    const ba = nuovo(); sc(ba, .62, .36, .30, [.02, .72, -1.50]); sc(ba, .40, .24, .28, [.28, 1.02, -1.52]); sc(ba, .30, .30, .28, [-.28, 1.05, -1.52]);
    const te = nuovo(); sc(te, .95, .30, 1.15, [0, 1.70, -.55]); for (const z of [-.2, -.9]) sc(te, 1.12, .03, .05, [0, 1.54, z]);
    this.car = { passeggeri: pe, bagagliaio: ba, tetto: te }; for (const g of Object.values(this.car)) g.traverse(o => { o.castShadow = false; });
  }
  /** 'piena' | 'trasparente' | 'nascosta' */
  corpo(m) { if (m === this.modo) return; this.modo = m; this.body.visible = m !== 'nascosta'; for (const [o, mat, p] of this.mm) { o.material = m === 'trasparente' ? this.ghost : mat; o.visible = m !== 'trasparente' || p; o.castShadow = m === 'piena'; } }
  /** @param ang quattro Angolo (cinematica) @param f stato {y, th, ph, e} @param st sterzo rad @param giro rotazione ruote @param zg baricentro */
  posa(mod, f, st = 0, giro = 0, zg = AUTO.baricentro.z) {
    const S = this.scocca; S.matrixAutoUpdate = true; S.rotation.set(f.th, 0, f.ph, 'XYZ'); const o = V(0, 0, -zg).applyEuler(S.rotation); S.position.set(o.x, f.y + o.y, zg + o.z);
    const ang = mod.ang, base = mod.asse.tipo === 'quadrilateri', c = st ? cremagliera(ang[0], ang[1], st, f.e[0], f.e[1]) : 0, P = this.p = mod.pose(f.e, c); P[2].base = P[3].base = base; for (const k in this.car) this.car[k].visible = mod.carico === k;
    if (!this.fatto) { this.fatto = true; const q = [...ang, ...new Asse('quadrilateri', [AUTO.nominali.post, AUTO.nominali.post]).risolvi(0, 0).map(p => p.angolo)]; q.forEach((a, i) => this.r[i].barra(a.risolvi(0))); this.costruisciTelaio(q); }
    this.telP.visible = base; this.pian.visible = !base; if (!base) { const at = P.slice(2).flatMap(p => p.pezzi).filter(p => p[0] === 'attacco' || p[0] === 'duomo').map(p => p[1]); this.pali.forEach((o, i) => { o.visible = i < at.length && at[i][1] < .72; if (o.visible) tra(o, at[i], [at[i][0], .73, at[i][2]]); }); }
    P.forEach((p, i) => this.r[i].posa(p, giro)); tra(this.crem, P[1].Q, P[0].Q); [[0, 1], [2, 3]].forEach(([a, b], i) => (i === 0 || base) && tra(this.barre[i], this.r[b].fine, this.r[a].fine));
    if (this.cor.cabinIn.sw) this.cor.cabinIn.sw.rotation.z = st * 15; this.g.updateMatrixWorld(true); return P;
  }
  costruisciTelaio(ang) {
    let t = this.telaietto; const tubo = (a, b, r = .022) => tra(asta(r, C.telaio, t), a, b), cul = q => { const o = scatola(.05, .062, .075, C.telaio, t); o.position.set(q[0] - Math.sign(q[0]) * .032, q[1], q[2]); };
    for (const k of [0, 2]) { t = k ? this.telP : this.telaietto; const a = ang[k], b = ang[k + 1], n = q => [q[0] - Math.sign(q[0]) * .045, q[1], q[2]]; for (let j = 0; j < 2; j++) { cul(a.A[j]); cul(b.A[j]); tubo(n(b.A[j]), n(a.A[j])); } tubo(n(a.A[0]), n(a.A[1])); tubo(n(b.A[0]), n(b.A[1])); if (a.B) { for (const q of [a, b]) { q.B.forEach(cul); tubo(n(q.B[0]), n(q.B[1])); q.B.forEach((p, j) => tubo(n(p), n(q.A[j]))); } } }
    const Q = ang[0].Q0; tra(this.scat, [-Q[0] + .07, Q[1], Q[2]], [Q[0] - .07, Q[1], Q[2]]); for (const s of [-1, 1]) { const q = ang[2].Q0, o = scatola(.05, .07, .05, C.telaio, t); o.position.set(s * (q[0] - .03), q[1], q[2]); tubo([s * (q[0] - .045), q[1], q[2]], [s * .255, .197, -1.44], .014); const c = scatola(.05, .05, .05, C.telaio, t); c.position.set(s * (Q[0] - .1), Q[1] - .03, Q[2]); }
  }
  /** mostra solo un angolo, per la vista al banco */
  isola(i) { this.r.forEach((r, k) => r.g.visible = i == null || k === i || (i > 1 && k > 1)); }
}
