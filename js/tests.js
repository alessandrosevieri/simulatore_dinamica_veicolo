// Tre prove di guida simulate (frenata, curva a raggio costante, dosso) per auto e moto.
// Usano le stesse funzioni di js/vehdyn.js verificate numericamente in verify/verify.mjs:
// qui non si "racconta" un risultato, si calcola con gli stessi numeri dello stato corrente.
import * as V from './vehdyn.js';

export function drawTrace(canvas, series, {color='#f29a2e', ref=null, refColor='#66c28a', min=null, max=null}={}){
  const ctx = canvas.getContext('2d');
  const w = canvas.width = canvas.clientWidth*2, h = canvas.height = canvas.clientHeight*2;
  ctx.clearRect(0,0,w,h);
  const all = ref ? series.concat(ref) : series;
  const lo = min ?? Math.min(...all), hi = max ?? Math.max(...all);
  const span = (hi-lo)||1;
  function path(arr, col){
    ctx.beginPath();
    arr.forEach((v,i)=>{
      const x = i/(arr.length-1)*w;
      const y = h - ( (v-lo)/span )*h;
      i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
    });
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
  }
  if (ref) path(ref, refColor);
  path(series, color);
}

// --- AUTO --------------------------------------------------------------

export function testFrenataAuto({mass=1400, decel_g=0.8, cgHeight=0.50, wheelbase=2.60, staticSplit=0.5}){
  const decel = decel_g*V.G;
  const dFz = V.longitudinalLoadTransfer(mass, decel, cgHeight, wheelbase);
  const Wf0 = mass*V.G*staticSplit, Wr0 = mass*V.G*(1-staticSplit);
  const Wf1 = Wf0+dFz, Wr1 = Wr0-dFz;
  return {dFz, Wf0, Wr0, Wf1, Wr1, pitchApproxDeg: Math.atan2(dFz/35000, wheelbase)*180/Math.PI*4};
}

export function testCurvaAuto({mass=1400, speed=25, radius=60, cgHeight=0.50, track=1.52, wheelbase=2.60,
                                 rollFrontShare=0.55, staticSplit=0.52, Fz0=3500, Cy0=55000, sensitivity=0.25}){
  const ay = speed*speed/radius;
  const Wf = mass*V.G*staticSplit, Wr = mass*V.G*(1-staticSplit);
  const {Cf, Cr} = V.effectiveAxleStiffness({massTotal:mass, Wf, Wr, ay, cgHeight, track, Fz0, Cy0, sensitivity, rollFrontShare});
  const K = V.understeerGradient(Wf, Wr, Cf, Cr);
  const steerDeg = V.steerAngleSteady(wheelbase, radius, K, ay)*180/Math.PI;
  const KdegG = K*180/Math.PI;
  let esito = 'neutro';
  if (KdegG > 0.3) esito = 'sottosterzo';
  else if (KdegG < -0.3) esito = 'sovrasterzo';
  return {ay, Cf, Cr, K: KdegG, steerDeg, esito};
}

export function testDossoAuto({mCorner=360, k=22000, cBump=1800, cRebound=2600, bumpHeight=0.05, bumpDurationS=0.18, dt=0.004, steps=400, travelLimit=0.09, bumpStopK=180000}){
  let y=0, vy=0; const trace=[];
  for (let i=0;i<steps;i++){
    const t = i*dt;
    const roadVel = (t<bumpDurationS) ? (bumpHeight/bumpDurationS)*Math.sin(Math.PI*t/bumpDurationS) : 0;
    const r = V.quarterCarStep(y, vy, dt, {k,cBump,cRebound,m:mCorner,roadVel,bumpStopK,travelLimit});
    y=r.y; vy=r.vy; trace.push(y);
  }
  return {trace, dt};
}

// --- MOTO ----------------------------------------------------------------

export function testFrenataMoto({mass=220, decel_g=0.9, cgHeight=0.62, wheelbase=1.42, rakeDeg=25, offset=0.03, wheelR=0.30}){
  const decel = decel_g*V.G;
  const dFz = V.longitudinalLoadTransfer(mass, decel, cgHeight, wheelbase);
  const diveApproxM = Math.min(0.08, dFz/18000); // affondamento forcella approssimato dalla rigidezza equivalente
  const rake = rakeDeg*Math.PI/180;
  const trail0 = wheelR*Math.sin(rake)-offset*Math.cos(rake);
  const trailReductionApprox = diveApproxM*Math.sin(rake)*0.5;
  return {dFz, diveApproxM, trail0, trailAfterApprox: trail0-trailReductionApprox};
}

export function testCurvaMoto({speed=15, radius=30, sagExcessM=0, seatHeight=0.80}){
  const leanTheo = V.leanAngleTheoreticalDeg(speed, radius);
  const leanMod = V.leanAngleModelDeg(speed, radius);
  // un SAG eccessivo abbassa la moto: approssimiamo la riduzione di piega disponibile prima che qualcosa tocchi
  const leanMaxDisponibile = 50 - (sagExcessM*1000)*0.9; // gradi, stima didattica
  const tocca = leanMod > leanMaxDisponibile;
  return {leanTheo, leanMod, leanMaxDisponibile, tocca};
}

export function testDossoMoto({mUnsprungSide=28, k=19000, cBump=1500, cReboundNominal=2100, reboundFaultMult=1, bumpHeight=0.045, every=0.6, speed=8, dt=0.004, totalS=2.6, travelLimit=0.08, bumpStopK=150000}){
  let y=0, vy=0; const trace=[];
  const cRebound = cReboundNominal*reboundFaultMult;
  const steps = Math.round(totalS/dt);
  for (let i=0;i<steps;i++){
    const t = i*dt;
    const phase = (t*speed) % every;
    const bumpDur = 0.12;
    const roadVel = (phase<bumpDur) ? (bumpHeight/bumpDur)*Math.sin(Math.PI*phase/bumpDur) : 0;
    const r = V.quarterCarStep(y, vy, dt, {k,cBump,cRebound,m:mUnsprungSide,roadVel,bumpStopK,travelLimit});
    y=r.y; vy=r.vy; trace.push(y);
  }
  // "impacchettamento": confronta il livello medio della coda rispetto all'inizio
  const head = trace.slice(0, Math.round(trace.length*0.1));
  const tail = trace.slice(-Math.round(trace.length*0.1));
  const avg = a=>a.reduce((s,v)=>s+v,0)/a.length;
  const drift = avg(tail) - avg(head);
  return {trace, dt, drift, impacchetta: Math.abs(drift) > 0.01};
}
