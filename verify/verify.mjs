// Verifica numerica della fisica (fase 2, punto richiesto dal docente). Non fa parte del sito:
// è uno script di controllo da lanciare con Node prima di curare la grafica.
import {
  naturalFrequencyHz, stiffnessForFrequency, longitudinalLoadTransfer,
  effectiveAxleStiffness, understeerGradient, leanAngleTheoreticalDeg, leanAngleModelDeg, G,
} from '../js/vehdyn.js';

function line(s){ console.log(s); }
let anyFail = false;
function check(label, cond, detail){
  line(`${cond ? 'OK ' : 'XX '} ${label}${detail?' — '+detail:''}`);
  if (!cond) anyFail = true;
}

line('=== 1. Massa sospesa/molla: frequenza propria scocca ===');
const mCorner = 360; // kg, massa sospesa per angolo (indicativa)
const hzTarget = 1.2;
const k = stiffnessForFrequency(hzTarget, mCorner);
const hzBack = naturalFrequencyHz(k, mCorner);
line(`k richiesta per ${hzTarget} Hz con massa ${mCorner} kg: ${k.toFixed(0)} N/m`);
check('la frequenza calcolata torna indietro uguale', Math.abs(hzBack-hzTarget) < 1e-9, `${hzBack.toFixed(4)} Hz`);
check('la frequenza scelta è nel range tipico auto normale (1-1.5 Hz)', hzTarget>=1 && hzTarget<=1.5);

line('');
line('=== 2. Trasferimento di carico longitudinale in frenata ===');
const mass = 1400, decel = 0.8*G, cgH = 0.50, wb = 2.60;
const dFz = longitudinalLoadTransfer(mass, decel, cgH, wb);
const staticAxleLoad = mass*G/2; // ripartizione 50/50 di esempio
const frontLoaded = staticAxleLoad + dFz, rearLoaded = staticAxleLoad - dFz;
line(`decelerazione 0.8g, baricentro 0.50 m, passo 2.60 m => ΔFz = ${dFz.toFixed(0)} N`);
line(`asse anteriore: ${staticAxleLoad.toFixed(0)} N -> ${frontLoaded.toFixed(0)} N; posteriore: ${staticAxleLoad.toFixed(0)} N -> ${rearLoaded.toFixed(0)} N`);
check('la somma dei carichi a terra resta uguale al peso totale', Math.abs((frontLoaded+rearLoaded) - mass*G) < 1e-6, `somma=${(frontLoaded+rearLoaded).toFixed(1)} N, peso=${(mass*G).toFixed(1)} N`);
check('l\'asse anteriore guadagna carico e quello posteriore lo perde (frenata)', frontLoaded>staticAxleLoad && rearLoaded<staticAxleLoad);

line('');
line('=== 3. Barra antirollio e sottosterzo ===');
const common = {massTotal:1400, Wf:1400*G*0.52, Wr:1400*G*0.48, ay:0.6*G, cgHeight:0.5, track:1.52, Fz0:3500, Cy0:55000, sensitivity:0.25};
const low = effectiveAxleStiffness({...common, rollFrontShare:0.50});
const high = effectiveAxleStiffness({...common, rollFrontShare:0.70});
const K_low = understeerGradient(common.Wf, common.Wr, low.Cf, low.Cr);
const K_high = understeerGradient(common.Wf, common.Wr, high.Cf, high.Cr);
line(`ripartizione antirollio 50/50 => K = ${(K_low*180/Math.PI).toFixed(3)} deg/g  (Cf=${low.Cf.toFixed(0)}, Cr=${low.Cr.toFixed(0)})`);
line(`ripartizione antirollio 70/30 (più rigido davanti) => K = ${(K_high*180/Math.PI).toFixed(3)} deg/g  (Cf=${high.Cf.toFixed(0)}, Cr=${high.Cr.toFixed(0)})`);
check('più rigidezza antirollio davanti aumenta il sottosterzo (K più positivo)', K_high > K_low);

line('');
line('=== 4. Piega della moto: teorica vs modello ===');
const v = 15, R = 30;
const leanTheo = leanAngleTheoreticalDeg(v,R);
const leanMod = leanAngleModelDeg(v,R);
line(`v=${v} m/s, R=${R} m => piega teorica (massa puntiforme) = ${leanTheo.toFixed(2)}°, piega da modello (con correzione corona pneumatico) = ${leanMod.toFixed(2)}°`);
check('la correzione per la corona del pneumatico riduce leggermente la piega richiesta', leanMod < leanTheo, `differenza = ${(leanTheo-leanMod).toFixed(3)}°`);
check('la differenza resta piccola (modello semplificato, non introduce errori grandi)', (leanTheo-leanMod) < 3, `${(leanTheo-leanMod).toFixed(3)}° < 3°`);

line('');
line(anyFail ? 'ESITO: una o più verifiche NON tornano (vedi righe XX sopra).' : 'ESITO: tutte le verifiche tornano.');
process.exit(anyFail?1:0);
