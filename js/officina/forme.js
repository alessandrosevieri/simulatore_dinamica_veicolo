// Copiato dall'app "Banco diagnosi officina" dello stesso autore, tenendo solo ciò che serve qui.
// Unità: 1 = 10 cm. Assi uguali al resto dell'app (X sinistra, Y alto, Z avanti).
// Motore 3D parametrico: in linea o a V, costruito interamente da codice.
// Unità: 1 = 10 cm. X = asse dell'albero motore, Y = alto, Z = davanti. Origine sull'asse dell'albero.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { M } from './materials.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D = Math.PI / 180;


/* ---------- aiuti ---------- */
export function mesh(geo, mat, info, pos, parent) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true;
  if (info) m.userData.info = info; if (pos) m.position.copy(pos); if (parent) parent.add(m); return m;
}
export const box = (w, h, d, r = .06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const cyl = (r, h, s = 32, r2 = r) => new THREE.CylinderGeometry(r, r2, h, s);
export const cylX = (r, h, s = 32, r2 = r) => cyl(r, h, s, r2).rotateZ(Math.PI / 2);
export const cylZ = (r, h, s = 32, r2 = r) => cyl(r, h, s, r2).rotateX(Math.PI / 2);
export function tube(pts, r, mat, info, parent, ribs = 0) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .5), len = c.getLength();
  const seg = Math.max(24, Math.round(len * (ribs ? 26 : 9))), rad = 14;
  const g = new THREE.TubeGeometry(c, seg, r, rad);
  if (ribs) {
    const p = g.attributes.position, nn = g.attributes.normal;
    for (let i = 0; i <= seg; i++) { const a = Math.sin(i / seg * len * ribs * Math.PI * 2) * r * .09; for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; p.setXYZ(k, p.getX(k) + nn.getX(k) * a, p.getY(k) + nn.getY(k) * a, p.getZ(k) + nn.getZ(k) * a); } }
    g.computeVertexNormals();
  }
  return mesh(g, mat, info, null, parent);
}
export function clamp(at, dir, r, parent) {
  const t = mesh(new THREE.TorusGeometry(r, .035, 8, 28), M.steel, null, at, parent);
  t.quaternion.setFromUnitVectors(V(0, 0, 1), dir.clone().normalize()); return t;
}
export function bolt(at, dir, r, parent) {
  const b = mesh(cyl(r, r * .9, 6), M.steel, null, at, parent);
  b.quaternion.setFromUnitVectors(V(0, 1, 0), dir); return b;
}

