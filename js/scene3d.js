// Scena 3D: renderer, camera, luci, controlli orbit, ciclo di rendering.
// Qualità ridotta automaticamente se il frame rate scende (computer scolastici poco potenti).
import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';

export function buildScene(canvas){
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2b2f32);
  scene.fog = new THREE.Fog(0x2b2f32, 14, 40);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 100);
  camera.position.set(4.2, 2.4, 5.2);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const hemi = new THREE.HemisphereLight(0xcfd8dc, 0x14161a, 0.55);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(5, 8, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -6; sun.shadow.camera.right = 6;
  sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6;
  sun.shadow.camera.far = 20;
  sun.shadow.bias = -0.0015;
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({color:0x2a2e30, roughness:0.95}));
  ground.rotation.x = -Math.PI/2;
  ground.receiveShadow = true;
  scene.add(ground);

  // griglia leggera per percepire il movimento del veicolo
  const grid = new THREE.GridHelper(60, 60, 0x454b4f, 0x3a3f42);
  grid.position.y = 0.002;
  scene.add(grid);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.5, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.4;
  controls.maxDistance = 20;
  controls.maxPolarAngle = Math.PI*0.49;

  function resize(){
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  // adattamento qualità: se i frame sono lenti per ~1s, riduci pixel ratio e disattiva le ombre
  let frames = 0, acc = 0, degraded = false;
  function qualityCheck(dt){
    frames++; acc += dt;
    if (acc > 1){
      const fps = frames/acc;
      if (fps < 35 && !degraded){
        degraded = true;
        renderer.setPixelRatio(1);
        renderer.shadowMap.enabled = false;
        sun.castShadow = false;
      }
      frames = 0; acc = 0;
    }
  }

  const listeners = [];
  function onFrame(fn){ listeners.push(fn); }

  const clock = new THREE.Clock();
  function loop(){
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    qualityCheck(dt);
    controls.update();
    for (const fn of listeners) fn(dt);
    renderer.render(scene, camera);
  }
  loop();

  return {renderer, scene, camera, controls, onFrame};
}
