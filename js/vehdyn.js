// Fisica semplificata ma verificabile. Nessuna dipendenza da Three.js: queste funzioni sono pure
// (solo numeri), così si possono testare anche da Node, fuori dal browser (vedi verify.js).
// Dichiarato cosa è semplificato: niente elasto-cinematica delle boccole, niente aerodinamica,
// pneumatico con un solo parametro di sensibilità al carico, nessun modello di wobble/weave della moto
// (solo accennati nel testo, non simulati dinamicamente).

export const G = 9.81;

// --- Verticale -------------------------------------------------------------

/** Frequenza propria di un grado di libertà massa-molla (Hz). k in N/m, m in kg. */
export function naturalFrequencyHz(k, m){
  return Math.sqrt(k/m) / (2*Math.PI);
}

/** Rigidezza di molla necessaria per una frequenza target (N/m). */
export function stiffnessForFrequency(hz, m){
  const w = hz*2*Math.PI;
  return w*w*m;
}

/** Un grado di libertà massa-molla-smorzatore con smorzamento diverso in compressione/estensione. */
export function quarterCarStep(y, vy, dt, {k, cBump, cRebound, m, roadVel, bumpStopK, travelLimit}){
  const defl = y; // deflessione dal punto di equilibrio statico (m), positiva = compressa
  const relVel = vy - roadVel;
  const c = relVel > 0 ? cBump : cRebound; // in compressione (vy>roadVel) smorzamento diverso che in estensione
  let springF = -k*defl;
  if (Math.abs(defl) > travelLimit){
    const over = Math.abs(defl)-travelLimit;
    springF += -Math.sign(defl) * bumpStopK * over; // tampone di fine corsa
  }
  const damperF = -c*relVel;
  const a = (springF + damperF) / m;
  const vy2 = vy + a*dt;
  const y2 = y + vy2*dt;
  return {y:y2, vy:vy2, force: -(springF+damperF)};
}

// --- Trasferimento di carico -------------------------------------------------

/** Trasferimento di carico longitudinale in frenata/accelerazione (N). decel positiva in frenata. */
export function longitudinalLoadTransfer(mass, decel, cgHeight, wheelbase){
  return mass*decel*cgHeight/wheelbase;
}

/** Trasferimento di carico laterale totale in curva (N). ay = accelerazione laterale (m/s^2). */
export function lateralLoadTransfer(mass, ay, cgHeight, track){
  return mass*ay*cgHeight/track;
}

/** Quota del trasferimento laterale che va all'asse anteriore, secondo la ripartizione di rigidezza antirollio (0..1). */
export function lateralTransferFrontShare(rollStiffFrontShare){
  return rollStiffFrontShare;
}

// --- Pneumatico con sensibilità al carico ------------------------------------

/**
 * Rigidezza di deriva di UN pneumatico (N/rad) in funzione del carico verticale.
 * sensitivity=0 -> perfettamente lineare col carico (nessuna perdita).
 * sensitivity>0 -> il pneumatico "satura": raddoppiare il carico meno che raddoppia l'aderenza laterale.
 */
export function tireCorneringStiffness(Fz, Fz0, Cy0, sensitivity){
  const ratio = Fz/Fz0;
  return Cy0 * ratio * (1 - sensitivity*(ratio-1));
}

/** Rigidezza totale di un asse (somma dei due pneumatici), dati i due carichi verticali. */
export function axleCorneringStiffness(FzL, FzR, Fz0, Cy0, sensitivity){
  return tireCorneringStiffness(FzL,Fz0,Cy0,sensitivity) + tireCorneringStiffness(FzR,Fz0,Cy0,sensitivity);
}

// --- Sottosterzo / sovrasterzo (modello bicicletta, stato stazionario) --------

/**
 * Gradiente di sottosterzo K (rad per g). K>0 sottosterzo, K<0 sovrasterzo, K=0 neutro.
 * Wf, Wr: carico statico sugli assi anteriore/posteriore (N). Cf, Cr: rigidezza di deriva di asse (N/rad).
 */
export function understeerGradient(Wf, Wr, Cf, Cr){
  return Wf/Cf - Wr/Cr;
}

/** Angolo di sterzo richiesto in curva a raggio costante (rad). ay in m/s^2, R raggio, L passo. */
export function steerAngleSteady(wheelbase, R, K, ay){
  return wheelbase/R + K*(ay/G);
}

/**
 * Calcola Cf e Cr "effettivi" tenendo conto del trasferimento di carico laterale e della sua
 * ripartizione tra i due assi (antirollio anteriore vs posteriore), per un dato ay.
 */
export function effectiveAxleStiffness({massTotal, Wf, Wr, ay, cgHeight, track, Fz0, Cy0, sensitivity, rollFrontShare}){
  const totalTransfer = lateralLoadTransfer(massTotal, ay, cgHeight, track);
  const dFzF = totalTransfer*rollFrontShare;
  const dFzR = totalTransfer*(1-rollFrontShare);
  const FzFL = Wf/2 + dFzF, FzFR = Wf/2 - dFzF;
  const FzRL = Wr/2 + dFzR, FzRR = Wr/2 - dFzR;
  const Cf = axleCorneringStiffness(Math.max(FzFL,0), Math.max(FzFR,0), Fz0, Cy0, sensitivity);
  const Cr = axleCorneringStiffness(Math.max(FzRL,0), Math.max(FzRR,0), Fz0, Cy0, sensitivity);
  return {Cf, Cr};
}

// --- Moto: equilibrio in piega -------------------------------------------------

/** Angolo di piega teorico (gradi) per equilibrio in curva a raggio costante, massa puntiforme. */
export function leanAngleTheoreticalDeg(v, R){
  return Math.atan2(v*v, G*R) * 180/Math.PI;
}

/**
 * Stima della piega "da modello" includendo l'altezza del baricentro combinato pilota+moto
 * e un piccolo termine di correzione per il raggio di rotolamento del pneumatico (corona),
 * che sposta leggermente il punto di contatto verso l'interno curva all'aumentare della piega.
 * Resta un modello semplificato, dichiarato come tale: non riproduce wobble/weave.
 */
export function leanAngleModelDeg(v, R, tireCrownRadius=0.09){
  const leanRad = Math.atan2(v*v, G*R);
  const corr = Math.asin(Math.min(0.98, tireCrownRadius*Math.sin(leanRad)/R));
  return (leanRad - corr) * 180/Math.PI;
}

/** SAG (m) dato il peso sospeso sulla ruota e la rigidezza molla (N/m). */
export function sagFromWeight(weightN, k){
  return weightN/k;
}
