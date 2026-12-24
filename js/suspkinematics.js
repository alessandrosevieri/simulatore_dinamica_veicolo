// Cinematica delle sospensioni calcolata dai punti di attacco reali (hardpoint).
// Convenzione dei segni (dichiarata qui, usata in tutta l'app):
//  - assi veicolo: X laterale (positivo verso destra), Y verticale (positivo in alto), Z longitudinale (positivo in avanti)
//  - campanatura (camber): negativa quando la parte alta della ruota è inclinata verso l'interno del veicolo (caso più comune)
//  - convergenza (toe): positiva quando la parte anteriore delle due ruote dello stesso asse è più vicina (convergenza), negativa se divergente
//  - incidenza (caster): positiva quando la parte alta dell'asse di sterzo è inclinata verso il retro del veicolo
//  - angoli espressi in gradi nelle funzioni pubbliche, in radianti internamente

import * as THREE from 'three';

const R2D = 180/Math.PI;

function rotateAbout(point, pivot, axis, angle){
  const v = point.clone().sub(pivot);
  v.applyAxisAngle(axis, angle);
  return v.add(pivot);
}

/**
 * Sospensione McPherson (anteriore tipica).
 * params (nel sistema di riferimento del telaio, metri):
 *  topMount: Vector3  — punto fisso al telaio dove si fissa la testa dell'ammortizzatore
 *  armPivot: Vector3  — punto fisso al telaio dove ruota il braccio inferiore
 *  armAxis:  Vector3  — asse di rotazione del braccio (circa longitudinale)
 *  ballJoint0: Vector3 — posizione della giunto sferico inferiore ad altezza di marcia (theta=0)
 *  hubAlong: number   — distanza del centro ruota dal giunto sferico, misurata lungo l'asse della colonna (verso l'alto)
 *  hubOut: number     — scostamento laterale del centro ruota rispetto all'asse della colonna (carreggiata)
 * theta: angolo di rotazione del braccio rispetto alla posizione di riposo (rad, positivo = ruota verso l'alto/compressione)
 */
export function solveMcPherson(p, theta){
  const ball = rotateAbout(p.ballJoint0, p.armPivot, p.armAxis, theta);
  const strutAxis = p.topMount.clone().sub(ball).normalize();
  // centro ruota: lungo l'asse della colonna a partire dal giunto sferico, poi spostato lateralmente verso l'esterno
  const lateral = new THREE.Vector3(1,0,0).applyAxisAngle(new THREE.Vector3(0,0,1), 0); // riferimento locale
  const wheelCenter = ball.clone()
    .add(strutAxis.clone().multiplyScalar(p.hubAlong))
    .add(new THREE.Vector3(Math.sign(p.hubOut||1)*Math.abs(p.hubOut||0),0,0));

  // campanatura: inclinazione dell'asse colonna nel piano frontale (X-Y) rispetto alla verticale
  const camberRad = Math.atan2(strutAxis.x, strutAxis.y);
  // incidenza: inclinazione dell'asse colonna nel piano laterale (Z-Y) rispetto alla verticale
  const casterRad = Math.atan2(strutAxis.z, strutAxis.y);

  return {
    wheelCenter, strutAxis,
    camberDeg: camberRad*R2D,
    casterDeg: casterRad*R2D,
    rideChange: ball.y - p.ballJoint0.y,
    ballJoint: ball,
  };
}

/**
 * Sospensione a quadrilateri (bracci disuguali), tipica posteriore o anteriore sportiva.
 * params:
 *  upperPivot, upperAxis, upperBall0, upperLen (non usato direttamente, derivato dai punti)
 *  lowerPivot, lowerAxis, lowerBall0
 *  hubOut: scostamento del centro ruota dalla linea upper-lower (verso l'esterno)
 *  hubAlong: posizione del centro ruota lungo la linea upper-lower (0=lower,1=upper)
 * theta: angolo di escursione (stesso angolo applicato a entrambi i bracci con rapporto diverso per bracci disuguali)
 * ratio: rapporto di escursione tra braccio superiore e inferiore (bracci disuguali => ratio != 1)
 */
export function solveWishbone(p, theta, ratio=0.72){
  const upperBall = rotateAbout(p.upperBall0, p.upperPivot, p.upperAxis, theta*ratio);
  const lowerBall = rotateAbout(p.lowerBall0, p.lowerPivot, p.lowerAxis, theta);
  const axis = upperBall.clone().sub(lowerBall); // asse "king-pin" equivalente del quadrilatero
  const axisN = axis.clone().normalize();
  const wheelCenter = lowerBall.clone()
    .add(axis.clone().multiplyScalar(p.hubAlong ?? 0.8))
    .add(new THREE.Vector3(Math.sign(p.hubOut||1)*Math.abs(p.hubOut||0),0,0));

  const camberRad = Math.atan2(axisN.x, axisN.y);
  return {
    wheelCenter, axis: axisN,
    camberDeg: camberRad*R2D,
    rideChange: lowerBall.y - p.lowerBall0.y,
    upperBall, lowerBall,
  };
}

/** Convergenza (toe) da escursione: piccola componente longitudinale del giunto esterno rispetto al semi-passo di riferimento. */
export function toeFromLateralShift(dz, trackHalf){
  return Math.atan2(dz, trackHalf) * R2D;
}

/**
 * Geometria forcella anteriore moto (anche rovesciata): asse di sterzo inclinato (rake),
 * offset piastre, scorrimento (travel) lungo l'asse della forcella.
 * rakeDeg: inclinazione del cannotto di sterzo dalla verticale
 * offset: distanza tra asse di sterzo e asse ruota (offset piastre), m
 * wheelRadius: raggio ruota, m
 * travel: scorrimento forcella dal punto di riferimento (m, positivo = estesa)
 */
export function solveFork(rakeDeg, offset, wheelRadius, travel, travel0){
  const rake = rakeDeg*Math.PI/180;
  const forkAxis = new THREE.Vector3(0, Math.cos(rake), Math.sin(rake)); // punta verso l'alto e indietro
  // avancorsa (trail) = R*sin(rake) - offset*cos(rake), cambia poco con l'affondamento ma l'altezza sì
  const trail = wheelRadius*Math.sin(rake) - offset*Math.cos(rake);
  const dive = (travel - travel0); // variazione di estensione: negativa = forcella affondata
  return {forkAxis, trailM: trail, diveM: dive};
}
