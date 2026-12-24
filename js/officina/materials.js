// Copiato dall'app "Banco diagnosi officina" dello stesso autore, tenendo solo ciò che serve qui.
// Unità: 1 = 10 cm. Assi uguali al resto dell'app (X sinistra, Y alto, Z avanti).
// Materiali e texture generati da codice: nessuna immagine esterna.
import * as THREE from 'three';

export function canvasTex(w, h, draw, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const grain = (scale, lo, hi, rep) => {
  const t = canvasTex(256, 256, (g, w, h) => {
    const im = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = lo + Math.random() * (hi - lo); im.data.set([v, v, v, 255], i * 4); }
    g.putImageData(im, 0, 0); if (scale > 1) { g.imageSmoothingEnabled = true; g.drawImage(g.canvas, 0, 0, w / scale, h / scale, 0, 0, w, h); }
  }, false); t.repeat.set(rep, rep); return t;
};
const castB = grain(2, 60, 200, 2.5), fineB = grain(1, 100, 160, 4), rough = grain(8, 150, 255, 1);
const std = o => new THREE.MeshStandardMaterial(o), phy = o => new THREE.MeshPhysicalMaterial(o);
const teeth = (bg, fg, across) => canvasTex(64, 64, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; if (across) g.fillRect(0, 0, w * .4, h); else for (let i = 0; i < 5; i++) g.fillRect(0, i * h / 5, w, h / 12); if (!across) { g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(0, 0, w * .12, h); } });

export const M = {
  alu: std({ color: 0x8e9295, metalness: .82, roughness: .52, bumpMap: castB, bumpScale: .9, roughnessMap: rough }),
  iron: std({ color: 0x61666b, metalness: .6, roughness: .62, bumpMap: castB, bumpScale: 1.3 }),
  pan: std({ color: 0x24272a, metalness: .55, roughness: .45, bumpMap: fineB, bumpScale: .3 }),
  machined: std({ color: 0xcfd3d6, metalness: 1, roughness: .22 }),
  forged: std({ color: 0x8b8f93, metalness: .9, roughness: .42, bumpMap: fineB, bumpScale: .3 }),
  steel: std({ color: 0xb9bec2, metalness: 1, roughness: .32 }),
  gear: std({ color: 0x6f757a, metalness: .9, roughness: .4 }),
  pulley: std({ color: 0x2b2e31, metalness: .7, roughness: .38 }),
  piston: std({ color: 0xc4c7c8, metalness: .9, roughness: .36 }),
  liner: std({ color: 0xd8dcde, metalness: 1, roughness: .2, side: THREE.DoubleSide }),
  brass: std({ color: 0xb8954a, metalness: 1, roughness: .35 }),
  exhaust: std({ color: 0x7d6a5a, metalness: .75, roughness: .6, bumpMap: castB, bumpScale: .8 }),
  plastic: std({ color: 0x1b1d1f, metalness: 0, roughness: .58, bumpMap: fineB, bumpScale: .5 }),
  cover: std({ color: 0x232629, metalness: .15, roughness: .5, bumpMap: fineB, bumpScale: .6 }),
  conn: std({ color: 0x4a4d50, roughness: .6 }),
  rubber: std({ color: 0x141516, roughness: .82, bumpMap: fineB, bumpScale: .3 }),
  loom: std({ color: 0x101112, roughness: .7 }),
  dark: std({ color: 0x0c0d0e, roughness: .9 }),
  ceramic: std({ color: 0xf1efe9, roughness: .25 }),
  gasket: std({ color: 0x3a3f44, metalness: .4, roughness: .6 }),
  filter: std({ color: 0x1f5f93, metalness: .2, roughness: .35 }),
  yellow: std({ color: 0xf0b414, roughness: .45 }),
  mark: std({ color: 0xffffff, roughness: .5 }),
  cut: std({ color: 0xb3261e, roughness: .55 }),
  water: std({ color: 0x2f7fc4, roughness: .4 }),
  stand: std({ color: 0xb4431f, metalness: .2, roughness: .45 }),
  ghost: phy({ color: 0xbfd4e2, metalness: 0, roughness: .12, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }),
  timingBelt: std({ map: teeth('#202224', '#3a3d40', true), roughness: .8 }),
  accBelt: std({ map: teeth('#1b1c1e', '#0b0c0d', false), roughness: .75 }),
  paint: phy({ color: 0x1c4f86, metalness: .55, roughness: .3, clearcoat: 1, clearcoatRoughness: .05, side: THREE.DoubleSide }),
  paintIn: std({ color: 0x173f6b, metalness: .2, roughness: .55, side: THREE.DoubleSide }),
  liningHood: std({ color: 0x1a1b1d, roughness: .95, bumpMap: castB, bumpScale: 2, side: THREE.DoubleSide }),
  glass: phy({ color: 0x0d1418, metalness: 0, roughness: .04, transparent: true, opacity: .62, clearcoat: 1, side: THREE.DoubleSide }),
  lamp: phy({ color: 0xe8f0f5, metalness: 0, roughness: .03, clearcoat: 1, transparent: true, opacity: .3, side: THREE.DoubleSide }),
  tail: phy({ color: 0x8e0f12, roughness: .12, clearcoat: 1, emissive: 0x7a0000, emissiveIntensity: .35, side: THREE.DoubleSide }),
  bluish: std({ color: 0x8fa6bd, metalness: .92, roughness: .3 }),
  straw: std({ color: 0xc2b28c, metalness: .9, roughness: .32 }),
  flow: std({ color: 0xf0a33c, metalness: .75, roughness: .35, emissive: 0x7a3c00, emissiveIntensity: .55 }),
  friction: std({ color: 0x6b4a34, roughness: .9 }),
  packOn: std({ color: 0xf0a33c, metalness: .3, roughness: .5, emissive: 0x7a3c00, emissiveIntensity: .7 }),
  drl: std({ color: 0xffffff, emissive: 0xe8f2ff, emissiveIntensity: .9, side: THREE.DoubleSide }),
  lens: std({ color: 0x20262b, metalness: .2, roughness: .05 }),
  tyre: std({ color: 0x17181a, roughness: .88 }),
  tank: phy({ color: 0xe9ebe6, roughness: .35, transparent: true, opacity: .72 }),
  coolant: std({ color: 0xd8558b, roughness: .3 }),
  washer: std({ color: 0x2f86d6, roughness: .4 }),
  brakeFl: std({ color: 0xd8c98a, roughness: .35 })
};
