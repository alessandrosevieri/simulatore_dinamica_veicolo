// Copiato dall'app "Banco diagnosi officina" dello stesso autore, tenendo solo ciò che serve qui.
// Unità: 1 = 10 cm. Assi uguali al resto dell'app (X sinistra, Y alto, Z avanti).
// Auto generica e officina, costruite da codice (nessun marchio o modello reale).
import * as THREE from 'three';
import { M, canvasTex } from './materials.js';
import { buildInterior } from './cabin3d.js';
import { mesh, box, cyl, cylX, cylZ, tube, clamp, bolt } from './forme.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const GROUND = -3.5;
const ZF = 7.6, ZR = -32.6, AXF = -1.4, AXR = -26.6, SILL = -2.25, WHEEL_Y = GROUND + 3.15, HX = 6.55, HZ0 = -3.2, HZ1 = 6.1;

function grid(nu, nv, f, mat, info, parent, closed) {
  const p = [], id = [], w = nv + 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(closed && i === nu ? 0 : i / nu, j / nv, i, j); p.push(q.x, q.y, q.z); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j; id.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals();
  return mesh(g, mat, info, null, parent);
}

/* forme della carrozzeria: ogni pannello nasce dalle stesse funzioni, così i bordi combaciano */
const ARCH = 3.55, HXF = 4.8;                                            // raggio passaruota, semilarghezza cofano davanti
const beltY = z => z > 2 ? lerp(4.55, 3.55, sm(2, 7.8, z)) : z > -6 ? lerp(5.35, 4.55, sm(-6, 2, z)) : lerp(6.25, 5.35, sm(-33, -6, z));
const hxAt = z => HX - (HX - HXF) * Math.pow(sm(0, 1, (Math.min(z, HZ1) - .5) / (HZ1 - .5)), 1.25);
const hoodFront = S => HZ1 + .6 * (1 - S * S);
const topY = (x, z) => beltY(z) + .13 + .4 * (1 - Math.min(1, Math.abs(x) / hxAt(z)) ** 2.5) * sm(HZ1 + .75, HZ1 - 3.4, z) * (.55 + .45 * sm(-4.6, -1.5, z));
const inset = v => v < .3 ? .55 * Math.pow(1 - v / .3, 2) : v < .72 ? .05 * Math.sin((v - .3) / .42 * Math.PI) : .95 * Math.pow((v - .72) / .28, 2.1);
function loop(hx, z0, z1, ex, N, taper = () => 1) {
  const raw = [], e = 2 / ex, zc = (z0 + z1) / 2, hz = (z1 - z0) / 2;
  for (let i = 0; i < 6000; i++) { const a = i / 6000 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), z = zc + hz * Math.sign(s) * Math.pow(Math.abs(s), e); raw.push([hx * Math.sign(c) * Math.pow(Math.abs(c), e) * taper(z), z]); }
  const out = [], L = [0]; for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1], b = raw[i % raw.length]; L.push(L[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
  let k = 0; for (let i = 0; i < N; i++) { const t = i / N * L[raw.length]; while (L[k + 1] < t) k++; const a = raw[k], b = raw[(k + 1) % raw.length], f = (t - L[k]) / (L[k + 1] - L[k] || 1); out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]); }
  return out.map((p, i) => { const a = out[(i - 1 + N) % N], b = out[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: p[0], z: p[1], nx: (b[1] - a[1]) / l, nz: -(b[0] - a[0]) / l }; });
}
const ring = loop(8.75, ZR, ZF, 4.6, 760, z => 1 - .07 * sm(0, 8, z) - .05 * sm(-24, -33, z));
const surf = (r, y, off = 0) => { const top = beltY(r.z), v = Math.min(1, Math.max(0, (y - SILL) / (top - SILL))), d = off - inset(v); return V(r.x + r.nx * d, y, r.z + r.nz * d); };
// punto esatto della fiancata alla quota z (interpolato, non approssimato)
const flank = (z, s) => { for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; if (a.x * s > 5 && b.x * s > 5 && (a.z - z) * (b.z - z) <= 0) { const f = (z - a.z) / (b.z - a.z || 1), nx = lerp(a.nx, b.nx, f), nz = lerp(a.nz, b.nz, f), l = Math.hypot(nx, nz); return { x: lerp(a.x, b.x, f), z, nx: nx / l, nz: nz / l }; } } return ring[0]; };
const val = (f, r) => typeof f === 'function' ? f(r) : f;
function patch(sel, y0, y1, off, mat, info, parent, nv = 8) {
  const k = ring.findIndex((r, i) => sel(r) && !sel(ring[(i + ring.length - 1) % ring.length])), rs = []; for (let i = 0; i < ring.length; i++) { const r = ring[(k + i) % ring.length]; if (!sel(r)) break; rs.push(r); }
  rs.reverse();
  return grid(rs.length - 1, nv, (u, v, i) => surf(rs[i], lerp(val(y0, rs[i]), val(y1, rs[i]), v), off), mat, info, parent);
}
// vernice con passaruota ritagliati e fughe dei pannelli disegnate sulla superficie
function bodyPaint(gaps) {
  const m = M.paint.clone(); m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;\nfloat ln(float d){ float w = fwidth(d); return 1. - smoothstep(.028, .028 + max(w, .012), abs(d)); }')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float aF = distance(vP.yz, vec2(${WHEEL_Y.toFixed(3)}, ${AXF.toFixed(3)})), aR = distance(vP.yz, vec2(${WHEEL_Y.toFixed(3)}, ${AXR.toFixed(3)}));
        if (abs(vP.x) > 5.6 && min(aF, aR) < ${ARCH.toFixed(3)}) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat g = 0.; float ax = abs(vP.x);\n${gaps}\ndiffuseColor.rgb *= 1. - .93 * clamp(g, 0., 1.);`);
  }; return m;
}
const label = (w, h, fn) => new THREE.MeshStandardMaterial({ map: canvasTex(w, h, fn), roughness: .5 });
const sticker = (mat, w, h, pos, parent, rot) => { const m = mesh(new THREE.PlaneGeometry(w, h), mat, null, pos, parent); if (rot) m.rotation.set(...rot); m.castShadow = false; return m; };

export function buildCar() {
  const car = new THREE.Group(), bay = new THREE.Group(), wheels = []; car.add(bay);

  /* ---- fiancate, paraurti, parafanghi ---- */
  const N = ring.length, body = bodyPaint(`
    float fl = step(6., ax) * step(-2.0, vP.y);
    g += fl * (ln(vP.z + 5.6) + ln(vP.z + 14.2) + ln(vP.z + 22.4));
    g += fl * step(-22.4, vP.z) * step(vP.z, -5.6) * ln(vP.y + 1.95);
    g += step(2.0, vP.z) * ln(vP.y - 1.42);
    g += step(vP.z, -29.9) * step(5.4, ax) * ln(vP.y - 1.3);
    g += step(vP.z, -30.5) * step(1.3, vP.y) * ln(ax - 5.4) + step(vP.z, -31.) * step(ax, 5.4) * ln(vP.y - 1.3);
    g += step(6., vP.x) * ln(max(abs(vP.y - 3.5), abs(vP.z + 26.4)) - .62);`), capPaint = bodyPaint('');
  grid(N, 22, (u, v, i) => { const r = ring[i % N]; return surf(r, lerp(SILL, beltY(r.z), v)); }, body, null, car);
  // raccordo superiore: arriva esattamente al bordo del cofano e alla base dei vetri
  const cabin = r => { const q = surf(r, beltY(r.z), -.22); q.y = beltY(r.z) + .13; return q; };
  const inner = r => { const hx = hxAt(r.z), x = Math.max(-hx, Math.min(hx, r.x)), z = Math.min(r.z, hoodFront(Math.min(1, Math.abs(x) / hx))), a = V(x, topY(x, z), z); return r.z > HZ0 ? a : a.lerp(cabin(r), sm(HZ0, -4.6, r.z)); };
  grid(N, 5, (u, v, i) => { const r = ring[i % N], a = surf(r, beltY(r.z)), b = inner(r); const q = a.clone().lerp(b, v); q.y = a.y + (b.y - a.y) * Math.sin(v * Math.PI / 2); return q; }, capPaint, null, car);
  // passaruota chiusi e bordo aderente alla fiancata
  const wellMat = Object.assign(M.dark.clone(), { side: THREE.DoubleSide });
  for (const s of [-1, 1]) for (const a of [AXF, AXR]) {
    const t0 = Math.asin((SILL + .02 - WHEEL_Y) / ARCH), R = [ARCH - .03, ARCH + .02, ARCH + .17, ARCH + .2], O = [-.12, .085, .075, -.05];
    grid(64, 3, (u, v, i, j) => { const t = t0 + u * (Math.PI - 2 * t0), z = a + Math.cos(t) * R[j], y = WHEEL_Y + Math.sin(t) * R[j]; return surf(flank(z, s), y, O[j]); }, Object.assign(M.plastic.clone(), { side: THREE.DoubleSide }), null, car);
    grid(48, 1, (u, v) => { const t = t0 + u * (Math.PI - 2 * t0), z = a + Math.cos(t) * ARCH, y = WHEEL_Y + Math.sin(t) * ARCH, o = surf(flank(z, s), y, -.05); return v ? V(s * (a === AXF ? 6.62 : 5.85), y, z) : o; }, wellMat, null, car).castShadow = false;
    const pl = new THREE.Shape(); pl.absarc(0, 0, ARCH, t0, Math.PI - t0, false); pl.closePath(); const w = mesh(new THREE.ShapeGeometry(pl, 40), wellMat, null, V(s * (a === AXF ? 6.63 : 5.86), WHEEL_Y, a), car); w.rotation.y = Math.PI / 2; w.castShadow = false;
    wheels.push([wheel(s, a, car), s, a]);
  }
  for (const s of [-1, 1]) {
    grid(50, 3, (u, v, i, j) => { const z = lerp(AXF - ARCH - .1, AXR + ARCH + .1, u), y = SILL + [-.12, -.12, .22, .3][j]; const q = surf(flank(z, s), Math.max(SILL, y), [-.9, .1, .1, -.02][j]); q.y = y; return q; }, Object.assign(M.plastic.clone(), { side: THREE.DoubleSide }), null, car);
    for (const z of [-13, -21.2]) {
      const r = flank(z, s), h = new THREE.Group(); h.position.copy(surf(r, 3.75)); h.rotation.y = Math.atan2(r.nx, r.nz); h.rotation.z = 0; car.add(h);
      mesh(box(1.5, .42, .1, .05), M.dark, null, V(0, 0, -.03), h); mesh(box(1.55, .17, .13, .06), M.paint, null, V(0, .03, .12), h); for (const k of [-.68, .68]) mesh(box(.16, .17, .2, .05), M.paint, null, V(k, .03, .04), h);
    }
    const mr = surf(flank(-7.2, s), beltY(-7.2)), mir = new THREE.Group(); mir.position.set(mr.x, mr.y + .62, -7.0); car.add(mir);
    mesh(box(1.5, 1.0, .85, .3), M.paint, null, V(s * 1.0, .15, 0), mir); const arm = mesh(box(1.2, .26, .5, .1), M.plastic, null, V(s * .15, -.42, 0), mir); arm.rotation.z = s * .35;
    const g = mesh(new THREE.PlaneGeometry(1.2, .76), M.machined, null, V(s * 1.0, .15, -.44), mir); g.rotation.y = Math.PI;
  }

  /* ---- abitacolo ---- */
  const ROOF = 11.05, cutLoop = (pts, zc) => {                          // da destra davanti, dietro, a sinistra davanti
    const n = pts.length, seq = []; let k = 0; for (let i = 0; i < n; i++) if (pts[i].x > 0 && pts[i].z <= zc && pts[(i + 1) % n].z > zc) k = i;
    for (let i = 0; i < n; i++) { const p = pts[(k - i + n) % n]; if (p.z > zc) break; seq.push(p); }
    const c0 = seq.findIndex(p => Math.abs(p.nz) > Math.abs(p.nx)), c1 = seq.length - 1 - [...seq].reverse().findIndex(p => Math.abs(p.nz) > Math.abs(p.nx)), part = (a, b) => { const q = seq.slice(a, b + 1), L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i].x - q[i - 1].x, q[i].z - q[i - 1].z)); return t => { const w = t * L.at(-1); let i = 0; while (i < q.length - 2 && L[i + 1] < w) i++; const f = (w - L[i]) / (L[i + 1] - L[i] || 1); return [lerp(q[i].x, q[i + 1].x, f), lerp(q[i].z, q[i + 1].z, f)]; }; };
    return [null, part(0, c0), part(c0, c1), part(c1, seq.length - 1)];
  };
  const base = cutLoop(ring.map(r => { const q = cabin(r); return { x: q.x, z: q.z, nx: r.nx, nz: r.nz }; }), -4.6), roof = cutLoop(loop(5.95, -28.9, -5, 5, 500), -11.4);
  const per = (g, u, bow) => { u = ((u % 4) + 4) % 4; const k = Math.floor(u), t = u - k; if (k) return g[k](t); const a = g[3](1), b = g[1](0), q = 1 - (2 * t - 1) ** 2; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + bow * q]; };
  const gs = (u, v, off = 0) => { const a = per(base, u, .9), b = per(roof, u, .7), x = lerp(a[0], b[0], v), z = lerp(a[1], b[1], v), bul = Math.sin(v * Math.PI) * .32, zz = (z + 18) * .6, l = Math.hypot(x, zz) || 1; return V(x + x / l * (bul + off), lerp(beltY(a[1]) + .13, ROOF, v) + off * .3, z + zz / l * (bul * .4 + off)); };
  const glassMat = M.glass; grid(240, 12, (u, v) => gs(u * 4, v), glassMat, null, car);
  const strip = (u0, u1, mat = M.paint, o = .04) => grid(14, 14, (u, v) => gs(lerp(u0, u1, u), v, o * Math.sin(Math.min(1, u * 8, (1 - u) * 8) * Math.PI / 2)), mat, null, car);
  strip(-.045, .045); strip(.955, 1.045); strip(1.44, 1.5, M.plastic); strip(3.5, 3.56, M.plastic); strip(1.86, 2.1); strip(2.9, 3.14);
  grid(240, 2, (u, v, i, j) => gs(u * 4, [0, .02, .045][j], [-.02, .06, .03][j]), Object.assign(M.plastic.clone(), { side: THREE.DoubleSide }), null, car);
  grid(240, 14, (u, v) => { const b = per(roof, u * 4, .7), w = v * v * (3 - 2 * v) * .25 + v * .75; return V(b[0] * w, ROOF + .55 * (1 - w ** 3.2), lerp(-19, b[1], w)); }, M.paint, null, car);
  grid(240, 3, (u, v, i, j) => gs(u * 4, [.955, .97, 1, 1][j], [.0, .07, .07, 0][j]).add(V(0, j === 3 ? .02 : 0, 0)), M.paint, null, car);
  // interni essenziali visibili dai vetri
  const seat = M.loom; mesh(box(13, .4, 24, .1), M.dark, null, V(0, -1.6, -17), car);
  for (const [x, z] of [[-3.5, -15], [3.5, -15]]) { mesh(box(4.4, 1.2, 4.6, .5), seat, null, V(x, 1.6, z), car); const b = mesh(box(4.4, 5.6, 1.2, .5), seat, null, V(x, 4.6, z - 2.6), car); b.rotation.x = -.22; mesh(box(2, 1.3, .7, .3), seat, null, V(x, 8, z - 3.4), car); }
  mesh(box(12.6, 1.2, 4.6, .5), seat, null, V(0, 1.7, -24), car); { const b = mesh(box(12.6, 5, 1.2, .5), seat, null, V(0, 4.4, -26.6), car); b.rotation.x = -.25; }
const cabinIn = buildInterior(); car.add(cabinIn.group);

  /* ---- frontale e coda ---- */
  const front = r => r.z > 0, top = d => r => beltY(r.z) - d;
  for (const s of [-1, 1]) {
    const sel = r => r.x * s > 4.15 && r.z > 3.4, low = r => beltY(r.z) - lerp(2.0, 1.0, sm(6.4, 3.4, r.z)), hi = r => beltY(r.z) - lerp(.72, .62, sm(6.4, 3.4, r.z));
    patch(sel, low, hi, .012, M.pan, null, car); patch(sel, r => low(r) + .09, r => hi(r) - .09, .035, M.lamp, null, car);
    patch(sel, r => low(r) + .1, r => low(r) + .24, .025, M.drl, null, car, 2);
    for (const x of [4.95, 6.35]) { const r = ring.reduce((m, q) => q.z > 0 && Math.abs(q.x - s * x) < Math.abs(m.x - s * x) ? q : m, { x: 1e9 }), y = (low(r) + hi(r)) / 2 + .06, h = new THREE.Group(); h.position.copy(surf(r, y, .012)); h.lookAt(surf(r, y, 1)); car.add(h); const R = x < 5 ? .44 : .36; mesh(cylZ(R, .03, 36), M.steel, null, null, h); mesh(cylZ(R * .78, .04, 36), M.machined, null, null, h); mesh(cylZ(R * .3, .05, 24), M.lens, null, null, h); }
    patch(r => r.x * s > 6.0 && r.z < -28.6, r => lerp(4.0, 3.0, sm(-29, -31.6, r.z)), 5.15, .02, M.tail, null, car); patch(r => r.x * s > 6.0 && r.z < -28.8, r => lerp(4.25, 3.9, sm(-29, -31.6, r.z)), 4.35, .04, M.lamp, null, car, 2);
    patch(r => r.x * s > 5.2 && r.z > 5.4, -1.3, -.2, .012, M.plastic, null, car);
  }
  patch(r => front(r) && Math.abs(r.x) < 3.9, top(1.85), top(.75), .03, M.dark, null, car);
  for (let i = 0; i < 4; i++) patch(r => front(r) && Math.abs(r.x) < 3.85, r => beltY(r.z) - 1.75 + i * .26, r => beltY(r.z) - 1.66 + i * .26, .08, M.steel, null, car, 1);
  patch(r => front(r) && Math.abs(r.x) < 4.7, -1.55, .1, .03, M.dark, null, car); for (let i = 0; i < 5; i++) patch(r => front(r) && Math.abs(r.x) < 4.6, -1.42 + i * .32, -1.32 + i * .32, .07, M.plastic, null, car, 1);
  const plate = label(512, 110, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d4fa0'; g.fillRect(0, 0, 44, h); g.fillRect(w - 44, 0, 44, h); g.fillStyle = '#111'; g.font = 'bold 84px Arial'; g.textAlign = 'center'; g.fillText('DIDATTICA', w / 2, 86, 400); });
  sticker(plate, 5.2, 1.1, V(0, .75, 7.75), car); sticker(plate, 5.2, 1.1, V(0, 2.5, -32.72), car, [0, Math.PI, 0]);
  mesh(cylZ(.32, 1.6), M.steel, null, V(5, -2.25, -32.4), car); mesh(cylZ(.26, 1.62), M.dark, null, V(5, -2.25, -32.42), car);

  /* ---- vano motore ---- */
  const lin = M.paintIn;
  mesh(box(15, 7.2, .25, .05), lin, null, V(0, 1.6, -3.55), bay);
  mesh(box(9.5, 3.4, .22, .1), M.liningHood, null, V(0, 2.6, -3.36), bay);
  for (const s of [-1, 1]) {
    mesh(box(.25, 5.6, 5.4, .05), lin, null, V(s * 6.5, 1.6, -.8), bay); { const q = mesh(box(.25, 4.7, 3.5, .05), lin, null, V(s * 5.95, 1.1, 3.4), bay); q.rotation.y = -s * .3; }; mesh(box(.9, 1.3, 9.2, .15), lin, null, V(s * 5.3, -.9, 1.4), bay);
    mesh(box(.5, .16, 5.2, .05), lin, null, V(s * 6.4, 4.5, -.7), bay).rotation.x = .085;
    mesh(cyl(1.12, 4.4, 40, 1.2), lin, 'strut', V(s * 5.4, 1.7, -1.55), bay); mesh(cyl(.95, .22, 40), M.dark, 'strut', V(s * 5.4, 3.95, -1.55), bay); mesh(cyl(.55, .3, 32), M.rubber, 'strut', V(s * 5.4, 4.08, -1.55), bay); mesh(cyl(.18, .5, 6), M.steel, 'strut', V(s * 5.4, 4.25, -1.55), bay);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; bolt(V(s * 5.4 + Math.cos(a) * .7, 4.1, -1.55 + Math.sin(a) * .7), V(0, 1, 0), .11, bay); }
  }
  mesh(box(9.2, .5, .9, .12), lin, null, V(0, 3.4, 5.4), bay); mesh(box(10.8, .5, .6, .1), lin, null, V(0, -1.9, 5.2), bay);
  mesh(box(10.2, .08, 1.35, .03), M.plastic, null, V(0, 3.72, 5.3), bay); for (let i = 0; i < 6; i++) mesh(cyl(.12, .04, 16), M.dark, null, V(-4.6 + i * 1.84, 3.78, 5.45), bay);
  mesh(box(.7, .3, .4, .06), M.steel, 'hood', V(0, 3.82, 5.3), bay);
  // vaschetta parabrezza e tergicristalli
  grid(20, 3, (u, v) => { const S = u * 2 - 1, a = per(base, u, .9), z = lerp(HZ0 - .02, a[1], v), x = lerp(S * hxAt(HZ0), a[0], v); return V(x, lerp(topY(S * hxAt(HZ0), HZ0) - .16, beltY(a[1]) + .1, v), z); }, M.plastic, null, car);
  for (const [x, l] of [[-4.6, 5.8], [1.4, 5.2]]) tube([V(x, 5.45, -4.1), V(x + l * .5, 5.75, -4.35), V(x + l, 5.9, -4.8)], .07, M.loom, null, car);

  /* radiatore ed elettroventola */
  const fins = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#5b6064'; g.fillRect(0, 0, w, h); g.fillStyle = '#17191b'; for (let i = 0; i < 16; i++) g.fillRect(0, i * 8, w, 4); g.fillStyle = '#8d9296'; for (let i = 0; i < 8; i++) g.fillRect(i * 16, 0, 2, h); }), metalness: .6, roughness: .5 }); fins.map.repeat.set(5, 3);
  mesh(new THREE.BoxGeometry(7.6, 4.5, .4), fins, 'radiator', V(0, .9, 4.95), bay);
  for (const s of [-1, 1]) mesh(box(.6, 4.7, .6, .12), M.plastic, 'radiator', V(s * 4.05, .9, 4.95), bay);
  const shroud = new THREE.Shape(); shroud.moveTo(-3.9, -2.2); shroud.lineTo(3.9, -2.2); shroud.lineTo(3.9, 2.2); shroud.lineTo(-3.9, 2.2); shroud.closePath(); const fx = -.9; shroud.holes.push(new THREE.Path().absarc(fx, 0, 1.95, 0, Math.PI * 2));
  mesh(new THREE.ExtrudeGeometry(shroud, { depth: .22, bevelEnabled: false, curveSegments: 40 }), M.plastic, 'fan', V(0, .9, 4.4), bay);
  const fan = new THREE.Group(); fan.position.set(fx, .9, 4.42); bay.add(fan); mesh(cylZ(.55, .4), M.plastic, 'fan', null, fan);
  for (let i = 0; i < 7; i++) { const h = new THREE.Group(); h.rotation.z = i / 7 * Math.PI * 2; fan.add(h); const b = mesh(box(.62, 1.4, .05, .02), M.plastic, 'fan', V(0, 1.18, 0), h); b.rotation.y = .5; }
  for (let i = 0; i < 3; i++) { const b = mesh(box(.12, 3.9, .08, .02), M.plastic, 'fan', V(fx, .9, 4.33), bay); b.rotation.z = i * Math.PI / 3; } mesh(cylZ(.42, .3), M.pan, 'fan', V(fx, .9, 4.24), bay);

  /* batteria */
  const B = V(4.35, 2.35, -1.15); // più interna del duomo
  B.x = 3.9; mesh(box(1.75, 1.75, 2.5, .08), M.pan, 'battery', B, bay); mesh(box(1.79, .3, 2.54, .06), M.plastic, 'battery', B.clone().add(V(0, .82, 0)), bay);
  sticker(label(256, 180, (g, w, h) => { g.fillStyle = '#e9ecee'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3261e'; g.fillRect(0, 0, w, 44); g.fillStyle = '#fff'; g.font = 'bold 30px Arial'; g.fillText('BATTERIA', 14, 33); g.fillStyle = '#111'; g.font = 'bold 44px Arial'; g.fillText('12 V', 14, 96); g.font = '28px Arial'; g.fillText('60 Ah  540 A', 14, 140); }), 1.4, 1.0, B.clone().add(V(0, -.12, 1.26)), bay);
  for (const [z, m, c] of [[-.85, M.brass, '+'], [.85, M.steel, '-']]) { mesh(cyl(.13, .26, 20), M.steel, 'battery', B.clone().add(V(-.5, 1.08, z)), bay); mesh(box(.42, .2, .34, .05), c === '+' ? new THREE.MeshStandardMaterial({ color: 0xb01c1c, roughness: .5 }) : M.steel, 'battery', B.clone().add(V(-.5, 1.12, z)), bay); }
  const red = new THREE.MeshStandardMaterial({ color: 0xa81b1b, roughness: .6 });
  tube([B.clone().add(V(-.6, 1.15, -.85)), V(3.0, 3.6, -2.5), V(4.5, 3.6, -2.9), V(5.0, 3.5, 1)], .08, red, 'battery', bay); tube([B.clone().add(V(-.6, 1.15, .85)), V(2.9, 3.0, .3), V(3.0, 1.2, .8)], .08, M.loom, 'battery', bay);
  /* fusibili, centralina, serbatoi */
  mesh(box(1.5, .9, 2.1, .1), M.plastic, 'fuse', V(5.35, 3.3, 1.55), bay); mesh(box(1.54, .16, 2.14, .06), M.cover, 'fuse', V(5.35, 3.78, 1.55), bay);
  sticker(label(200, 280, (g, w, h) => { g.fillStyle = '#ddd'; g.fillRect(0, 0, w, h); g.strokeStyle = '#333'; g.font = '20px Arial'; g.fillStyle = '#222'; g.fillText('FUSIBILI', 50, 28); for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) { g.strokeRect(18 + c * 58, 44 + r * 28, 46, 18); g.fillText([10, 15, 20, 5][(r + c) % 4] + 'A', 24 + c * 58, 60 + r * 28); } }), .9, 1.3, V(5.35, 3.865, 1.55), bay, [-Math.PI / 2, 0, 0]);
  mesh(box(1.9, .34, 1.4, .05), M.alu, 'ecu', V(-3.7, 3.55, -2.45), bay); for (let i = 0; i < 9; i++) mesh(box(.05, .12, 1.3, .01), M.alu, 'ecu', V(-4.5 + i * .2, 3.76, -2.45), bay);
  for (const x of [-.45, .45]) mesh(box(.7, .3, .4, .04), M.plastic, 'ecu', V(-3.7 + x, 3.55, -1.6), bay);
  tube([V(-4.1, 3.55, -1.4), V(-3.6, 3.5, -.9), V(-2.4, 3.9, -1.1), V(-1.2, 3.95, -1.5)], .16, M.loom, 'ecu', bay, 4); tube([V(-3.2, 3.55, -1.4), V(-2.9, 3.4, -1.1), V(0, 3.6, -2.3), V(3, 3.4, -2.8), V(5.6, 3.6, -.2), V(5.4, 3.5, .6)], .13, M.loom, 'ecu', bay, 4);
  const liquid = (x, y, z, w, h, d, m, id, lvl, cap) => { mesh(box(w, h, d, .22), M.tank, id, V(x, y, z), bay).castShadow = false; mesh(box(w - .12, h * lvl, d - .12, .15), m, id, V(x, y - h * (1 - lvl) / 2 + .03, z), bay); mesh(cyl(.32, .3, 28), cap, id, V(x, y + h / 2 + .14, z), bay); mesh(cyl(.36, .06, 28), cap, id, V(x, y + h / 2 + .06, z), bay); };
  liquid(-5.35, 3.2, 1.7, 1.45, 1.5, 1.7, M.coolant, 'tank', .55, M.plastic); liquid(-5.0, 2.55, 4.0, 1.2, 1.9, 1.1, M.washer, 'washer', .6, new THREE.MeshStandardMaterial({ color: 0x1c5fae, roughness: .5 }));
  sticker(label(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#eceee9'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 26px Arial'; g.fillText('MAX ─', 20, 44); g.fillText('MIN ─', 20, 100); }), .6, .6, V(-4.61, 3.2, 1.7), bay, [0, Math.PI / 2, 0]);
  liquid(3.6, 4.0, -2.75, .9, .6, .7, M.brakeFl, 'brake', .7, M.yellow); mesh(cylZ(.95, .55), M.pan, 'brake', V(3.6, 3.1, -3.1), bay); mesh(cylZ(.24, 1.1), M.alu, 'brake', V(3.6, 3.4, -2.6), bay);
  /* scatola filtro */
  const air = V(4.0, 2.9, 3.35); mesh(box(2.3, 1.1, 1.7, .16), M.plastic, 'airbox', air, bay); mesh(box(2.36, .5, 1.76, .16), M.cover, 'airbox', air.clone().add(V(0, .72, 0)), bay);
  for (let i = 0; i < 5; i++) mesh(box(.06, .05, 1.4, .02), M.cover, 'airbox', air.clone().add(V(-.8 + i * .4, .98, 0)), bay); for (const x of [-.9, .9]) for (const z of [-.9, .9]) mesh(box(.22, .3, .06, .02), M.steel, 'airbox', air.clone().add(V(x, .45, z)), bay);
  tube([air.clone().add(V(.2, .1, .8)), V(4.3, 3.2, 4.9), V(4.5, 3.4, 5.9)], .36, M.plastic, 'airbox', bay);

  /* ---- cofano ---- */
  const hood = new THREE.Group(), hy = topY(0, HZ0); hood.position.set(0, hy, HZ0); car.add(hood);
  const hf = (o, k = 1) => (s, t) => { const S = s * 2 - 1, z = lerp(HZ0 + .04, hoodFront(S) - .06, t), x = S * (hxAt(z) - .06) * k, cr = .06 * Math.exp(-(((Math.abs(S) - .62) / .07) ** 2)) * sm(1, .8, t) * sm(0, .1, t); return V(x, topY(x, z) + cr - o - hy, z - HZ0); };
  grid(56, 56, hf(0), M.paint, 'hood', hood); grid(40, 40, hf(.14, .985), M.paintIn, 'hood', hood); grid(24, 24, (s, t) => hf(.2, .84)(s, .1 + t * .74), M.liningHood, 'hood', hood);
  // battuta scura sotto le fughe del cofano
  grid(90, 1, (u, v) => { const S = u * 2 - 1, z = hoodFront(S), x = S * hxAt(z); return V(x * (v ? .93 : 1.0), topY(x, z) - .1 - v * .25, z - (v ? .5 : -.02)); }, wellMat, null, car);
  for (const s of [-1, 1]) grid(40, 1, (u, v) => { const z = lerp(HZ0, HZ1, u), x = s * (hxAt(z) - v * .35); return V(x, topY(s * hxAt(z), z) - .1 - v * .2, z); }, wellMat, null, car);
  for (const s of [-1, 1]) mesh(box(.3, .12, 1.2, .04), M.steel, 'hood', V(s * 5.7, -.42, .35), hood);
  const prop = new THREE.Group(); prop.position.set(-5.3, 3.75, 4.9); bay.add(prop); const rod = mesh(cyl(.06, 1, 12).translate(0, .5, 0), M.steel, 'hood', null, prop);

  return { group: car, wheels, bay, cabinIn, glassMat, hood, fan, prop, rod, air, tail: V(5, -2.2, -33.6) };
}

export function wheel(s, z, parent, bare) {
  const g = new THREE.Group(); g.position.set(s * 7.55, WHEEL_Y, z); if (s < 0) g.rotation.y = Math.PI; parent.add(g); const fix = new THREE.Group(), rot = new THREE.Group(); g.add(fix, rot);
  const prof = [[2.1, -.95], [2.75, -1.0], [3.0, -.9], [3.13, -.65], [3.15, 0], [3.13, .65], [3.0, .9], [2.75, 1.0], [2.1, .95]].map(p => new THREE.Vector2(...p));
  mesh(new THREE.LatheGeometry(prof, 64).rotateZ(-Math.PI / 2), M.tyre, null, null, rot);
  for (const x of [-.5, -.17, .17, .5]) mesh(new THREE.TorusGeometry(3.135, .035, 6, 64).rotateY(Math.PI / 2), M.dark, null, V(x, 0, 0), rot);
  const rim = [[1.95, -.9], [2.12, -.95], [2.0, -.5], [1.9, .5], [2.1, .9], [2.17, .98], [2.02, .95]].map(p => new THREE.Vector2(...p));
  const r = mesh(new THREE.LatheGeometry(rim, 64).rotateZ(-Math.PI / 2), M.alu, null, null, rot); r.material = Object.assign(M.steel.clone(), { side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) for (const d of [-.16, .16]) { const h = new THREE.Group(); h.rotation.x = i / 5 * Math.PI * 2 + d; rot.add(h); mesh(box(.28, 1.75, .3, .08), M.steel, null, V(.68, 1.15, 0), h); }
  mesh(cylX(.55, .35), M.steel, null, V(.7, 0, 0), rot); mesh(cylX(.28, .4), M.pan, null, V(.72, 0, 0), rot); for (let i = 0; i < 5; i++) bolt(V(.88, Math.cos(i * 1.257) * .4, Math.sin(i * 1.257) * .4), V(1, 0, 0), .07, rot);
  if (bare) return rot;
  mesh(cylX(1.5, .16, 56), M.forged, null, V(.1, 0, 0), rot); mesh(box(.5, 1.3, .8, .15), new THREE.MeshStandardMaterial({ color: 0x8f2a22, roughness: .5 }), null, V(.15, .7, -1.05), fix);
  return rot;
}

export function buildWorkshop() {
  const w = new THREE.Group();
  const floor = canvasTex(1024, 1024, (g, W, H) => { g.fillStyle = '#5d6163'; g.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { const v = 95 + Math.random() * 50; g.fillStyle = `rgba(${v},${v},${v},.10)`; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, Math.random() * 2.2, 0, 7); g.fill(); } for (let i = 0; i < 14; i++) { const x = Math.random() * W, y = Math.random() * H, r = 14 + Math.random() * 50, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(25,25,25,.16)'); q.addColorStop(1, 'rgba(25,25,25,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } });
  floor.repeat.set(4, 4); const f = mesh(new THREE.PlaneGeometry(180, 180).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: floor, roughness: .42, metalness: .1 }), null, V(0, GROUND, -13), w); f.castShadow = false;
  const yl = new THREE.MeshStandardMaterial({ color: 0xd9a514, roughness: .5 }); for (const x of [-14, 14]) mesh(new THREE.BoxGeometry(.5, .02, 54), yl, null, V(x, GROUND + .015, -11), w).castShadow = false;
  const wall = new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g, W, H) => { g.fillStyle = '#a9adab'; g.fillRect(0, 0, W, H); g.fillStyle = '#35505f'; g.fillRect(0, H * .64, W, H); g.fillStyle = '#d9a514'; g.fillRect(0, H * .625, W, 8); }), roughness: .85 });
  for (const [x, z, r] of [[0, -58, 0], [-52, -13, Math.PI / 2], [52, -13, -Math.PI / 2], [0, 42, Math.PI]]) { const m = mesh(new THREE.PlaneGeometry(110, 34), wall, null, V(x, GROUND + 17, z), w); m.rotation.y = r; m.castShadow = false; }
  const lift = new THREE.MeshStandardMaterial({ color: 0x2b5f8a, metalness: .3, roughness: .45 });
  const obst = w.userData.obst = [];
  for (const s of [-1, 1]) { const pg = new THREE.Group(); w.add(pg); mesh(box(1.8, 27, 2.6, .1), lift, null, V(s * 17.5, GROUND + 13.5, -14), pg); mesh(box(4, .2, 5, .05), M.pan, null, V(s * 17.5, GROUND + .1, -14), pg); obst.push([pg, V(s * 17.5, 0, -14), 5]); }
  const beam = new THREE.Group(); w.add(beam); mesh(box(37, 1.4, 1.6, .1), lift, null, V(0, GROUND + 27, -14), beam);
  // bracci del ponte: salgono insieme all'auto
  const arms = w.userData.arms = new THREE.Group(); w.add(arms); for (const s of [-1, 1]) { mesh(box(1.4, 2, 2.4, .1), M.pan, null, V(s * 16.4, -3.3, -14), arms); for (const z of [-7.5, -21]) { const a = V(s * 15.8, -3.6, -14), b = V(s * 7.2, -3.6, z), L = a.distanceTo(b), m = mesh(box(L, .5, .7, .08), lift, null, a.clone().lerp(b, .5), arms); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); mesh(cyl(.6, .9, 24), M.rubber, null, b.clone().add(V(0, .45, 0)), arms); } }
  // carrello attrezzi e banco
  const cart = new THREE.Group(); cart.position.set(-13.5, GROUND, 9); cart.rotation.y = .5; w.add(cart); obst.push([cart, V(-13.5, 0, 9), 7]); const cr = new THREE.MeshStandardMaterial({ color: 0x9c1f1a, metalness: .3, roughness: .35 });
  mesh(box(6.5, 7.4, 4, .15), cr, 'toolcart', V(0, 4.6, 0), cart); mesh(box(6.7, .25, 4.2, .08), M.rubber, 'toolcart', V(0, 8.4, 0), cart); for (let i = 0; i < 6; i++) { mesh(box(6, .06, .06, .02), M.dark, null, V(0, 1.9 + i * 1.12, 2.01), cart); mesh(box(5.4, .14, .16, .04), M.steel, 'toolcart', V(0, 2.65 + i * 1.12, 2.08), cart); }
  for (const x of [-2.7, 2.7]) for (const z of [-1.5, 1.5]) mesh(cylX(.55, .4), M.rubber, null, V(x, .55, z), cart); for (let i = 0; i < 5; i++) { const k = mesh(box(.26, .08, 2.2 - i * .2, .03), M.steel, 'toolcart', V(-2.2 + i * .5, 8.57, 0), cart); mesh(new THREE.TorusGeometry(.2, .07, 8, 18).rotateX(Math.PI / 2), M.steel, null, V(-2.2 + i * .5, 8.57, 1.1 - i * .1), cart); }
  const bench = new THREE.Group(); bench.position.set(-46, GROUND, -20); w.add(bench); mesh(box(6, .5, 34, .05), new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: .7 }), null, V(0, 8.8, 0), bench); for (const z of [-15, -5, 5, 15]) mesh(box(5, 8.4, 5, .1), lift, null, V(0, 4.3, z), bench);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const t = mesh(new THREE.TorusGeometry(2.3, .95, 14, 36), M.tyre, null, V(-16 + i * 7, GROUND + 3.3 + j * .0 + (j % 2) * 7, -54 - (j > 1 ? 2.2 : 0)), w); t.castShadow = false; }
  // plafoniere
  const em = new THREE.MeshBasicMaterial({ color: 0xffffff }); for (const x of [-15, 0, 15]) for (const z of [-34, -14, 8]) { mesh(new THREE.BoxGeometry(1.6, .3, 12), em, null, V(x, 28.5, z), w).castShadow = false; }
  const ceil = mesh(new THREE.PlaneGeometry(110, 110).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4c5154, roughness: 1 }), null, V(0, 30.5, -10), w); ceil.castShadow = false;
  return w;
}
