// Modello 3D della moto: telaio, forcella anteriore rovesciata, forcellone con monoammortizzatore
// a leveraggio progressivo. Stessa logica dell'auto: la geometria visibile deriva dai parametri
// cinematici condivisi con il pannello angoli (suspkinematics.js).
// Valori geometrici didattici e indicativi: da far controllare ai docenti di laboratorio.
import * as THREE from 'three';
import {solveFork} from './suspkinematics.js';

export const MOTO_GEO = {
  wheelbase: 1.42, wheelR: 0.30, wheelW: 0.14, rakeDeg: 25, offset: 0.030,
  seatHeight: 0.80, forkTravel0: 0.62, swingLen: 0.54, swingPivot: new THREE.Vector3(0,0.33,-0.55),
  shockMountFrame: new THREE.Vector3(0,0.78,-0.30), shockMountSwing: new THREE.Vector3(0,0.22,-0.80),
};

function wheelMesh(mats, R, W){
  const g = new THREE.Group();
  const tyre = new THREE.Mesh(new THREE.CylinderGeometry(R,R,W,28), mats.rubber);
  tyre.rotation.z = Math.PI/2;
  tyre.castShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(R*0.5,R*0.5,W*1.05,20), mats.rim);
  rim.rotation.z = Math.PI/2;
  g.add(tyre, rim);
  return g;
}

export function buildMoto(mats){
  const G = MOTO_GEO;
  const group = new THREE.Group();

  // telaio semplificato: trave dal cannotto di sterzo al perno forcellone + serbatoio/sella
  const steerHeadPos = new THREE.Vector3(0, 0.98, 0.55);
  const frameBeam = new THREE.Mesh(new THREE.BoxGeometry(0.10,0.12,1.05), mats.chassis);
  frameBeam.position.set(0, 0.84, 0.0);
  frameBeam.rotation.x = -0.12;
  const tank = new THREE.Mesh(new THREE.SphereGeometry(0.22,16,12), mats.bodyPaintMoto);
  tank.scale.set(1,0.75,1.5);
  tank.position.set(0, 0.92, 0.30);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28,0.09,0.5), mats.blackPlastic);
  seat.position.set(0, G.seatHeight, -0.25);
  group.add(frameBeam, tank, seat);

  // forcella rovesciata: foderi (tubi larghi) in alto, steli (sottili) in basso che scorrono dentro — qui invertiamo lo spessore
  const forkLen = 0.62;
  const sliderL = new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.028,forkLen*0.55,12), mats.forkTube);
  const sliderR = sliderL.clone();
  const tubeL = new THREE.Mesh(new THREE.CylinderGeometry(0.040,0.040,forkLen*0.5,12), mats.damperFork);
  const tubeR = tubeL.clone();
  group.add(sliderL, sliderR, tubeL, tubeR);

  const frontWheel = wheelMesh(mats, G.wheelR, G.wheelW);
  const rearWheel = wheelMesh(mats, G.wheelR, G.wheelW);
  group.add(frontWheel, rearWheel);

  const swingarm = new THREE.Mesh(new THREE.BoxGeometry(0.09,0.07,G.swingLen), mats.aluminium);
  group.add(swingarm);

  const shockBody = new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.22,10), mats.damperBody);
  const shockSpring = new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.16,10), mats.springSteel);
  group.add(shockBody, shockSpring);

  function placeFork(travel){
    const rake = G.rakeDeg*Math.PI/180;
    const dir = new THREE.Vector3(0, Math.cos(rake), Math.sin(rake)); // asse forcella: su e indietro
    const axleFromHead = dir.clone().multiplyScalar(-(G.forkTravel0 + travel));
    const axle = steerHeadPos.clone().add(axleFromHead);
    for (const [slider, tube, side] of [[sliderL,tubeL,-1],[sliderR,tubeR,1]]){
      const headP = steerHeadPos.clone().add(new THREE.Vector3(side*0.11,0,0));
      const axleP = axle.clone().add(new THREE.Vector3(side*0.11,0,0));
      // il fodero (largo) sta in alto vicino alla piastra, lo stelo (sottile) scorre verso la ruota
      const mid = headP.clone().lerp(axleP, 0.5);
      tube.position.copy(headP.clone().lerp(axleP, 0.27));
      slider.position.copy(axleP.clone().lerp(headP, 0.27));
      for (const m of [slider, tube]){
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), dir);
      }
    }
    frontWheel.position.copy(axle);
    frontWheel.rotation.x = 0;
    return {axle, dir, trailM: solveFork(G.rakeDeg, G.offset, G.wheelR, 0,0).trailM};
  }

  function placeRear(swingAngleRad){
    const pivot = G.swingPivot;
    const restVec = new THREE.Vector3(0, -0.06, -G.swingLen);
    const v = restVec.clone().applyAxisAngle(new THREE.Vector3(1,0,0), swingAngleRad);
    const axleP = pivot.clone().add(v);
    swingarm.position.copy(pivot.clone().lerp(axleP,0.5));
    swingarm.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), v.clone().normalize());
    rearWheel.position.copy(axleP);
    // leveraggio: punto di aggancio ammortizzatore sul forcellone, a 35% dal perno
    const shockSwingPt = pivot.clone().lerp(axleP, 0.4).add(new THREE.Vector3(0,0.05,0));
    const frameMount = G.shockMountFrame;
    shockBody.position.copy(frameMount.clone().lerp(shockSwingPt,0.5));
    shockBody.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), shockSwingPt.clone().sub(frameMount).normalize());
    shockSpring.position.copy(frameMount.clone().lerp(shockSwingPt,0.35));
    shockSpring.quaternion.copy(shockBody.quaternion);
    return {axleP};
  }

  /**
   * state: {forkTravel (m, positivo=estesa, 0=statico), swingAngleDeg, leanDeg, steerDeg, exaggerate}
   */
  function update(state){
    const ex = state.exaggerate ?? 1;
    const fork = placeFork((state.forkTravel||0)*ex);
    const rear = placeRear((state.swingAngleDeg||0)*Math.PI/180*ex);
    group.rotation.y = (state.steerDeg||0)*Math.PI/180*0.4; // sterzo visivo semplificato (non cinematicamente completo)
    group.rotation.z = (state.leanDeg||0)*Math.PI/180; // piega: rotazione rigida attorno all'asse longitudinale
    return {
      trailM: fork.trailM - (state.forkTravel||0)*ex*Math.sin(G.rakeDeg*Math.PI/180)*0.0, // il trail varia poco con l'affondamento a rake costante
      wheelbaseM: rearWheel.position.distanceTo(frontWheel.position),
      rakeDeg: G.rakeDeg,
    };
  }

  group.traverse(o=>{ if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
  return {group, update, geo: G};
}
