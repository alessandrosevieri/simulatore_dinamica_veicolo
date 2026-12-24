// Modello 3D dell'auto: carrozzeria, 4 ruote, sospensione anteriore McPherson, posteriore a quadrilateri
// a bracci disuguali. Tutte le posizioni di ruote, bracci e molle derivano dalla STESSA cinematica
// (suspkinematics.js) usata per calcolare gli angoli, così la geometria visibile e i valori numerici
// non possono mai andare fuori sincrono, e ogni snodo resta unito durante il movimento.
// Valori geometrici didattici e indicativi: da far controllare ai docenti di laboratorio (non sono dati di una vettura reale).
import * as THREE from 'three';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {solveMcPherson, solveWishbone} from './suspkinematics.js';

export const CAR_GEO = {
  wheelbase: 2.60, trackF: 1.52, trackR: 1.50, wheelR: 0.325, wheelW: 0.21, rideHeight: 0.33,
  front(side){ // side = +1 destra, -1 sinistra
    const s = side;
    return {
      armPivot: new THREE.Vector3(s*0.30, 0.20, 1.30),
      armAxis: new THREE.Vector3(0,0,1),
      ballJoint0: new THREE.Vector3(s*0.75, 0.16, 1.30),
      topMount: new THREE.Vector3(s*0.62, 0.95, 1.33),
      hubAlong: 0.22, hubOut: 0,
    };
  },
  rear(side){
    const s = side;
    return {
      lowerPivot: new THREE.Vector3(s*0.25, 0.14, -1.30),
      lowerAxis: new THREE.Vector3(0,0,1),
      lowerBall0: new THREE.Vector3(s*0.73, 0.18, -1.30),
      upperPivot: new THREE.Vector3(s*0.10, 0.42, -1.22),
      upperAxis: new THREE.Vector3(0,0,1),
      upperBall0: new THREE.Vector3(s*0.70, 0.46, -1.30),
      hubOut: 0, hubAlong: 0.62,
    };
  }
};

function wheelMesh(mats, R, W){
  const g = new THREE.Group();
  const tyre = new THREE.Mesh(new THREE.CylinderGeometry(R, R, W, 28), mats.rubber);
  tyre.rotation.z = Math.PI/2;
  tyre.castShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(R*0.56, R*0.56, W*1.02, 24), mats.rim);
  rim.rotation.z = Math.PI/2;
  g.add(tyre, rim);
  return g;
}

function springMesh(mats, len, radius=0.065, coils=7){
  const pts = [];
  const turns = coils, segs = turns*16;
  for (let i=0;i<=segs;i++){
    const t = i/segs;
    const a = t*turns*Math.PI*2;
    pts.push(new THREE.Vector3(Math.cos(a)*radius, t*len, Math.sin(a)*radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, segs, 0.009, 6, false);
  const m = new THREE.Mesh(geo, mats.springSteel);
  m.castShadow = true;
  return m;
}

function damperMesh(mats, len){
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,len*0.62,12), mats.damperBody);
  body.position.y = len*0.31;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,len*0.55,10), mats.aluminium);
  rod.position.y = len*0.62 + len*0.27*0.5;
  g.add(body, rod);
  return g;
}

function arm(mats, length, thick=0.045){
  const m = new THREE.Mesh(new THREE.BoxGeometry(thick, thick*0.8, length), mats.aluminium);
  m.castShadow = true;
  return m;
}

function lineBetween(p1, p2, mesh){
  const d = p2.clone().sub(p1);
  const len = d.length();
  mesh.scale.set(1,1,len);
  mesh.position.copy(p1).add(d.clone().multiplyScalar(0.5));
  mesh.lookAt(p2);
  mesh.rotateX(Math.PI/2);
  return mesh;
}

export function buildCar(mats){
  const G = CAR_GEO;
  const group = new THREE.Group();

  const body = new THREE.Mesh(new RoundedBoxGeometry(1.74, 0.46, G.wheelbase+0.95, 4, 0.08), mats.bodyPaint);
  body.position.set(0, G.rideHeight+0.34, 0);
  body.castShadow = true;
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.42, 1.55, 4, 0.1), mats.glass);
  cabin.position.set(0, G.rideHeight+0.34+0.42, -0.05);
  group.add(body, cabin);

  const corners = {};
  for (const [key, side, axle] of [['fl',-1,'front'],['fr',1,'front'],['rl',-1,'rear'],['rr',1,'rear']]){
    const wheel = wheelMesh(mats, G.wheelR, G.wheelW);
    wheel.castShadow = true;
    group.add(wheel);
    const isFront = axle==='front';
    const spring = springMesh(mats, isFront?0.30:0.26);
    const damper = damperMesh(mats, isFront?0.34:0.30);
    const armLower = arm(mats, isFront?0.47:0.50);
    const armUpper = isFront ? null : arm(mats, 0.62, 0.035);
    group.add(spring, damper, armLower);
    if (armUpper) group.add(armUpper);
    corners[key] = {wheel, spring, damper, armLower, armUpper, side, axle, params: axle==='front'?G.front(side):G.rear(side)};
  }

  /**
   * state: {travel:{fl,fr,rl,rr} (rad, bump positivo), steerDeg, exaggerate}
   * ritorna un oggetto con gli angoli calcolati per ogni angolo, per il pannello numerico.
   */
  function update(state){
    const ex = state.exaggerate ?? 1;
    const out = {};
    // guadagno di bump-steer: piccola variazione di convergenza indotta dall'escursione (geometria reale del tirante/braccetto)
    const bumpSteerGain = 0.035; // gradi di toe per ogni grado di escursione del braccio
    for (const key of ['fl','fr','rl','rr']){
      const c = corners[key];
      const theta = (state.travel?.[key] ?? 0) * ex;
      const toeOffsetDeg = (state.toe?.[key] ?? 0); // convergenza impostata al banco (tirante/braccetto), indipendente dall'escursione
      if (c.axle === 'front'){
        const r = solveMcPherson(c.params, theta);
        const steer = (state.steerDeg||0)*Math.PI/180 * (c.side);
        const toeRad = toeOffsetDeg*Math.PI/180 * Math.sign(c.side) + theta*bumpSteerGain*Math.PI/180*Math.sign(c.side);
        c.wheel.position.copy(r.wheelCenter);
        c.wheel.rotation.set(0, steer + toeRad, 0);
        c.wheel.rotation.z = -r.camberDeg*Math.PI/180 * Math.sign(c.side);
        lineBetween(c.params.armPivot, r.ballJoint, c.armLower);
        lineBetween(r.ballJoint, c.params.topMount, c.damper);
        lineBetween(r.ballJoint.clone().lerp(c.params.topMount,0.15), c.params.topMount, c.spring);
        out[key] = {camberDeg:r.camberDeg, casterDeg:r.casterDeg, toeDeg: toeOffsetDeg + theta*bumpSteerGain*180/Math.PI, rideChange:r.rideChange};
      } else {
        const r = solveWishbone(c.params, theta);
        const toeRad = toeOffsetDeg*Math.PI/180*Math.sign(c.side) + theta*bumpSteerGain*0.6*Math.PI/180*Math.sign(c.side);
        c.wheel.position.copy(r.wheelCenter);
        c.wheel.rotation.set(0, toeRad, 0);
        c.wheel.rotation.z = -r.camberDeg*Math.PI/180 * Math.sign(c.side);
        lineBetween(c.params.lowerPivot, r.lowerBall, c.armLower);
        lineBetween(c.params.upperPivot, r.upperBall, c.armUpper);
        lineBetween(r.lowerBall.clone().lerp(r.upperBall,0.1), r.upperBall, c.damper);
        lineBetween(r.lowerBall.clone().lerp(r.upperBall,0.35), r.upperBall, c.spring);
        out[key] = {camberDeg:r.camberDeg, casterDeg:0, toeDeg: toeOffsetDeg + theta*bumpSteerGain*0.6*180/Math.PI, rideChange:r.rideChange};
      }
    }
    // body: beccheggio/rollio/scuotimento medio dalle quattro escursioni
    const avg = (state.travel?.fl + state.travel?.fr + state.travel?.rl + state.travel?.rr || 0)/4;
    const pitch = ((state.travel?.fl||0)+(state.travel?.fr||0) - (state.travel?.rl||0)-(state.travel?.rr||0))*0.12;
    const roll = ((state.travel?.fl||0)+(state.travel?.rl||0) - (state.travel?.fr||0)-(state.travel?.rr||0))*0.12;
    body.position.y = G.rideHeight+0.34 - avg*0.18*ex;
    body.rotation.x = -pitch*ex;
    body.rotation.z = -roll*ex;
    cabin.position.copy(body.position).add(new THREE.Vector3(0,0.42,-0.05));
    cabin.rotation.copy(body.rotation);
    return out;
  }

  group.traverse(o=>{ if (o.isMesh) o.receiveShadow = true; });
  return {group, corners, update, geo: G};
}
