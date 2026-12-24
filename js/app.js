// Interfaccia: collega scena 3D, modelli auto/moto, pannello angoli, modalità Esplora/Guidata/Verifica.
import * as THREE from 'three';
import {buildScene} from './scene3d.js';
import {buildMaterials} from './materials.js';
import {buildCar} from './car3d.js';
import {buildMoto} from './moto3d.js';
import {CASES, findCase} from './cases.js';
import * as T from './tests.js';

const $ = (sel, el=document) => el.querySelector(sel);
const $all = (sel, el=document) => [...el.querySelectorAll(sel)];

const canvas = $('#scene');
const {scene, camera, controls, onFrame} = buildScene(canvas);
const mats = buildMaterials();
const car = buildCar(mats);
const moto = buildMoto(mats);
scene.add(car.group, moto.group);

let vehicle = 'car';
let mode = 'explore';
let view = 'full';

const state = {
  car: {travel:{fl:0,fr:0,rl:0,rr:0}, toe:{fl:0,fr:0,rl:0,rr:0}, steerDeg:0, exaggerate:1},
  moto: {forkTravel:0, swingAngleDeg:0, leanDeg:0, steerDeg:0, exaggerate:1, sagExcessM:0, reboundFaultMult:1},
};

let activeCaseId = null, correctionAmount = 0;

function applyVehicleVisibility(){
  car.group.visible = vehicle==='car';
  moto.group.visible = vehicle==='moto';
  $('#vehTag').textContent = vehicle==='car' ? 'Auto' : 'Moto';
}
applyVehicleVisibility();

// --- Camere preimpostate per vista -----------------------------------------
function setView(v){
  view = v;
  $all('#views button').forEach(b=> b.setAttribute('aria-pressed', String(b.dataset.v===v)));
  $('#benchPanel').hidden = (v!=='bench');
  const targets = {
    full:   {pos:[4.2,2.2,5.0], look:[0,0.5,0]},
    corner: {pos:[1.6,1.1,1.8], look:[0.7,0.4,1.0]},
    bench:  {pos:[3.0,1.6,3.4], look:[0,0.4,0]},
    road:   {pos:[6.0,1.4,0.2], look:[0,0.4,0]},
  };
  const t = targets[v];
  camera.position.set(...t.pos);
  controls.target.set(...t.look);
}
$all('#views button').forEach(b=> b.addEventListener('click', ()=> setView(b.dataset.v)));
setView('full');

// --- Pannello angoli (Banco assetto) ---------------------------------------
const TOL = { // range "normale" indicativo, solo didattico
  camberDeg: [-1.6,-0.3], casterDeg:[2,7], toeDeg:[-0.3,0.5],
};
function fmt(n){ return (Math.round(n*100)/100).toFixed(2); }
function withinTol(key, v){ const r = TOL[key]; return r ? (v>=r[0]&&v<=r[1]) : true; }

function renderBench(cornerData){
  const rows = [];
  const labels = {fl:'Ant. sinistra', fr:'Ant. destra', rl:'Post. sinistra', rr:'Post. destra'};
  for (const k of ['fl','fr','rl','rr']){
    const d = cornerData[k]; if (!d) continue;
    const cOk = withinTol('camberDeg', d.camberDeg);
    const tOk = withinTol('toeDeg', d.toeDeg);
    rows.push(`<div class="row"><span>${labels[k]} — camber</span><b class="${cOk?'norm':'fuori'}">${fmt(d.camberDeg)}°</b></div>`);
    rows.push(`<div class="row"><span>${labels[k]} — convergenza</span><b class="${tOk?'norm':'fuori'}">${fmt(d.toeDeg)}°</b></div>`);
    if (d.casterDeg!==undefined && (k==='fl'||k==='fr')){
      const kOk = withinTol('casterDeg', d.casterDeg);
      rows.push(`<div class="row"><span>${labels[k]} — incidenza</span><b class="${kOk?'norm':'fuori'}">${fmt(d.casterDeg)}°</b></div>`);
    }
  }
  $('#benchPanel').innerHTML = rows.join('');
}

// --- Modalità: tabs ----------------------------------------------------------
$all('.tabs button').forEach(b=>{
  b.addEventListener('click', ()=>{
    mode = b.dataset.m;
    $all('.tabs button').forEach(x=> x.setAttribute('aria-selected', String(x===b)));
    $('#panelExplore').hidden = mode!=='explore';
    $('#panelGuided').hidden = mode!=='guided';
    $('#panelTest').hidden = mode!=='test';
    $('#modeTag').textContent = {explore:'Esplora',guided:'Guidata',test:'Verifica'}[mode];
    renderPanels();
  });
});

$('#vehSel').addEventListener('change', e=>{
  vehicle = e.target.value;
  applyVehicleVisibility();
  renderPanels();
});

// --- Pannello Esplora ----------------------------------------------------------
function sliderRow(id, label, min, max, step, val, unit=''){
  return `<label class="slider-row"><span>${label}</span><span class="v" id="${id}v">${val}${unit}</span></label>
  <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}">`;
}

/** Aggiorna l'etichetta numerica di ogni cursore (mantenendo l'unità di misura) ad ogni movimento. */
function liveLabels(root){
  $all('input[type=range]', root).forEach(inp=>{
    const label = document.getElementById(inp.id+'v');
    if (!label) return;
    const suffix = label.textContent.replace(/^-?[\d.]+/, '');
    inp.addEventListener('input', ()=>{ label.textContent = inp.value+suffix; });
  });
}

function renderExplore(){
  const el = $('#panelExplore');
  if (vehicle==='car'){
    el.innerHTML = `
      <h2>Escursione sospensioni (gradi braccio)</h2>
      <div class="grid2">
        ${sliderRow('t_fl','Ant. sinistra',-25,25,1,0,'°')}
        ${sliderRow('t_fr','Ant. destra',-25,25,1,0,'°')}
        ${sliderRow('t_rl','Post. sinistra',-25,25,1,0,'°')}
        ${sliderRow('t_rr','Post. destra',-25,25,1,0,'°')}
      </div>
      <h2>Sterzo e convergenza</h2>
      ${sliderRow('steer','Angolo di sterzo',-30,30,1,0,'°')}
      ${sliderRow('toe_f','Convergenza anteriore (entrambi i lati)',-2,2,0.1,0,'°')}
      <h2>Visualizzazione</h2>
      ${sliderRow('exag','Esagera il movimento',1,4,0.5,1,'×')}
      <p class="note">Campanatura (camber), convergenza (toe) e incidenza (caster) sono calcolate dai punti di attacco reali: muovendo i cursori l'angolo disegnato sul modello 3D e il valore nel Banco assetto cambiano insieme.</p>`;
    $('#t_fl').addEventListener('input', e=>{ state.car.travel.fl = parseFloat(e.target.value)*Math.PI/180; $('#t_flv').textContent=e.target.value+'°'; });
    $('#t_fr').addEventListener('input', e=>{ state.car.travel.fr = parseFloat(e.target.value)*Math.PI/180; $('#t_frv').textContent=e.target.value+'°'; });
    $('#t_rl').addEventListener('input', e=>{ state.car.travel.rl = parseFloat(e.target.value)*Math.PI/180; $('#t_rlv').textContent=e.target.value+'°'; });
    $('#t_rr').addEventListener('input', e=>{ state.car.travel.rr = parseFloat(e.target.value)*Math.PI/180; $('#t_rrv').textContent=e.target.value+'°'; });
    $('#steer').addEventListener('input', e=>{ state.car.steerDeg = parseFloat(e.target.value); $('#steerv').textContent=e.target.value+'°'; });
    $('#toe_f').addEventListener('input', e=>{ const v=parseFloat(e.target.value); state.car.toe.fl=v; state.car.toe.fr=v; $('#toe_fv').textContent=v+'°'; });
    $('#exag').addEventListener('input', e=>{ state.car.exaggerate = parseFloat(e.target.value); $('#exagv').textContent=e.target.value+'×'; });
    liveLabels(el);
  } else {
    el.innerHTML = `
      <h2>Forcella e forcellone</h2>
      ${sliderRow('fork','Affondamento forcella',-8,8,0.5,0,' cm')}
      ${sliderRow('swing','Angolo forcellone',-8,8,0.5,0,'°')}
      <h2>Guida</h2>
      ${sliderRow('lean','Piega',-45,45,1,0,'°')}
      ${sliderRow('msteer','Sterzo',-20,20,1,0,'°')}
      <h2>Visualizzazione</h2>
      ${sliderRow('mexag','Esagera il movimento',1,3,0.5,1,'×')}
      <p class="note">L'avancorsa (trail) e la piega sono calcolate dalla geometria reale di forcella e forcellone.</p>`;
    $('#fork').addEventListener('input', e=>{ state.moto.forkTravel = parseFloat(e.target.value)/100; $('#forkv').textContent=e.target.value+' cm'; });
    $('#swing').addEventListener('input', e=>{ state.moto.swingAngleDeg = parseFloat(e.target.value); $('#swingv').textContent=e.target.value+'°'; });
    $('#lean').addEventListener('input', e=>{ state.moto.leanDeg = parseFloat(e.target.value); $('#leanv').textContent=e.target.value+'°'; });
    $('#msteer').addEventListener('input', e=>{ state.moto.steerDeg = parseFloat(e.target.value); $('#msteerv').textContent=e.target.value+'°'; });
    $('#mexag').addEventListener('input', e=>{ state.moto.exaggerate = parseFloat(e.target.value); $('#mexagv').textContent=e.target.value+'×'; });
    liveLabels(el);
  }
}

// --- Pannello Guidata (4 casi) -------------------------------------------------
function renderGuided(){
  const el = $('#panelGuided');
  const list = CASES.filter(c=>c.vehicle===vehicle);
  el.innerHTML = `<h2>Casi con guasto</h2>` + list.map(c=>
    `<button class="caso-btn" data-case="${c.id}"><b>${c.titolo}</b><small>${c.segnalazione}</small></button>`
  ).join('') + `<div id="caseDetail"></div>`;
  $all('.caso-btn', el).forEach(b=> b.addEventListener('click', ()=> selectCase(b.dataset.case)));
  if (activeCaseId && findCase(activeCaseId)?.vehicle===vehicle) renderCaseDetail(); else { activeCaseId=null; clearFault(); }
}

function clearFault(){
  state.car.toe.fl=0; state.car.toe.fr=0; state.car.travel.rl=0;
  state.moto.sagExcessM=0; state.moto.reboundFaultMult=1;
}

function selectCase(id){
  clearFault();
  activeCaseId = id; correctionAmount = 0;
  const c = findCase(id);
  c.apply(state[vehicle]);
  renderCaseDetail();
}

function renderCaseDetail(){
  const c = findCase(activeCaseId);
  $('#caseDetail').innerHTML = `
    <h2>${c.titolo}</h2>
    <p><b>Segnalazione:</b> ${c.segnalazione}</p>
    <p><b>Comportamento visibile:</b> ${c.comportamentoVisibile}</p>
    <p><b>Misure alterate:</b> ${c.misureAlterate}</p>
    <p><b>Causa:</b> ${c.causa}</p>
    <p><b>Correzione:</b> ${c.correzioneTesto}</p>
    <p><b>Spiegazione:</b> ${c.spiegazione}</p>
    <p class="note">${c.suggerimento}</p>
    <label class="slider-row"><span>Correzione applicata</span><span class="v" id="corrv">0%</span></label>
    <input type="range" id="corr" min="0" max="100" step="5" value="0">`;
  $('#corr').addEventListener('input', e=>{
    correctionAmount = parseFloat(e.target.value)/100;
    $('#corrv').textContent = e.target.value+'%';
    c.correct(state[vehicle], correctionAmount);
  });
}

// --- Pannello Verifica (3 prove) -----------------------------------------------
function renderTest(){
  const el = $('#panelTest');
  if (vehicle==='car'){
    el.innerHTML = `
      <h2>Frenata</h2>
      ${sliderRow('bk_decel','Decelerazione',0.2,1.0,0.05,0.8,' g')}
      <button class="main" id="runFrenataAuto">Esegui frenata</button>
      <div id="outFrenataAuto"></div>
      <h2>Curva a raggio costante</h2>
      ${sliderRow('cv_speed','Velocità',10,40,1,25,' m/s')}
      ${sliderRow('cv_r','Raggio curva',20,120,5,60,' m')}
      ${sliderRow('cv_roll','Antirollio davanti',0.3,0.8,0.05,0.55,'')}
      <button class="main" id="runCurvaAuto">Esegui curva</button>
      <div id="outCurvaAuto"></div>
      <h2>Dosso</h2>
      <button class="main" id="runDossoAuto">Esegui dosso</button>
      <canvas class="chart" id="chartDossoAuto"></canvas>
      <div id="outDossoAuto"></div>`;
    $('#runFrenataAuto').addEventListener('click', ()=>{
      const r = T.testFrenataAuto({decel_g: parseFloat($('#bk_decel').value)});
      $('#outFrenataAuto').innerHTML = `<div class="cmp">
        <div class="h">Asse</div><div class="h">Prima → Dopo</div>
        <div>Anteriore</div><div>${r.Wf0.toFixed(0)} N → ${r.Wf1.toFixed(0)} N</div>
        <div>Posteriore</div><div>${r.Wr0.toFixed(0)} N → ${r.Wr1.toFixed(0)} N</div>
        </div><p class="note">Trasferimento di carico ΔFz = ${r.dFz.toFixed(0)} N (massa×decelerazione×baricentro/passo).</p>`;
    });
    $('#runCurvaAuto').addEventListener('click', ()=>{
      const r = T.testCurvaAuto({speed: parseFloat($('#cv_speed').value), radius: parseFloat($('#cv_r').value), rollFrontShare: parseFloat($('#cv_roll').value)});
      $('#outCurvaAuto').innerHTML = `<p><b>Esito: ${r.esito}</b> — gradiente K = ${r.K.toFixed(3)} °/g, sterzo necessario ${r.steerDeg.toFixed(2)}°, accelerazione laterale ${(r.ay/9.81).toFixed(2)} g.</p>
        <p class="note">Più rigidezza antirollio davanti (cursore a destra) sposta il comportamento verso il sottosterzo: provalo spostando il cursore e rieseguendo.</p>`;
    });
    $('#runDossoAuto').addEventListener('click', ()=>{
      const r = T.testDossoAuto({});
      T.drawTrace($('#chartDossoAuto'), r.trace);
      $('#outDossoAuto').innerHTML = `<p class="note">Escursione della sospensione nel tempo durante il passaggio sul dosso (arancio). Torna verso lo zero: nessun impacchettamento in condizioni normali.</p>`;
    });
    liveLabels(el);
  } else {
    el.innerHTML = `
      <h2>Frenata</h2>
      ${sliderRow('mbk_decel','Decelerazione',0.3,1.0,0.05,0.8,' g')}
      <button class="main" id="runFrenataMoto">Esegui frenata</button>
      <div id="outFrenataMoto"></div>
      <h2>Curva a raggio costante</h2>
      ${sliderRow('mcv_speed','Velocità',8,30,1,15,' m/s')}
      ${sliderRow('mcv_r','Raggio curva',10,60,2,30,' m')}
      <button class="main" id="runCurvaMoto">Esegui curva</button>
      <div id="outCurvaMoto"></div>
      <h2>Dosso ripetuto</h2>
      <button class="main" id="runDossoMoto">Esegui dosso ripetuto</button>
      <canvas class="chart" id="chartDossoMoto"></canvas>
      <div id="outDossoMoto"></div>`;
    $('#runFrenataMoto').addEventListener('click', ()=>{
      const r = T.testFrenataMoto({decel_g: parseFloat($('#mbk_decel').value)});
      $('#outFrenataMoto').innerHTML = `<p>Affondamento forcella stimato: <b>${(r.diveApproxM*1000).toFixed(0)} mm</b>. Avancorsa: ${(r.trail0*1000).toFixed(0)} mm → ${(r.trailAfterApprox*1000).toFixed(0)} mm.</p>
        <p class="note">In frenata forte la forcella si affonda e l'avancorsa si riduce: lo sterzo diventa un po' più "diretto" e meno stabile.</p>`;
    });
    $('#runCurvaMoto').addEventListener('click', ()=>{
      const r = T.testCurvaMoto({speed: parseFloat($('#mcv_speed').value), radius: parseFloat($('#mcv_r').value), sagExcessM: state.moto.sagExcessM});
      $('#outCurvaMoto').innerHTML = `<p>Piega teorica: <b>${r.leanTheo.toFixed(1)}°</b> — piega da modello: <b>${r.leanMod.toFixed(1)}°</b> — piega massima disponibile: <b>${r.leanMaxDisponibile.toFixed(1)}°</b></p>
        <p class="${r.tocca?'note':'note'}" style="color:${r.tocca?'var(--bad)':'var(--good)'}">${r.tocca ? 'A questa velocità e raggio qualcosa tocca per terra prima di raggiungere la piega necessaria.' : 'La piega necessaria resta entro il limite disponibile.'}</p>`;
    });
    $('#runDossoMoto').addEventListener('click', ()=>{
      const r = T.testDossoMoto({reboundFaultMult: state.moto.reboundFaultMult});
      T.drawTrace($('#chartDossoMoto'), r.trace);
      $('#outDossoMoto').innerHTML = `<p class="${r.impacchetta?'note':'note'}" style="color:${r.impacchetta?'var(--bad)':'var(--good)'}">${r.impacchetta ? 'La sospensione si sta impacchettando: non torna al livello di partenza tra un colpo e l\'altro.' : 'La sospensione recupera normalmente tra un colpo e l\'altro.'}</p>`;
    });
    liveLabels(el);
  }
}

function renderPanels(){
  renderExplore();
  renderGuided();
  renderTest();
}
renderPanels();

// --- Ciclo di aggiornamento -------------------------------------------------
onFrame(()=>{
  if (vehicle==='car'){
    const data = car.update(state.car);
    if (view==='bench') renderBench(data);
  } else {
    moto.update(state.moto);
  }
});

$('#load').hidden = true;
