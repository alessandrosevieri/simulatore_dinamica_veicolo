// Materiali riutilizzabili per auto e moto. Nessuna texture esterna: solo colori e rugosità/metallicità PBR.
import * as THREE from 'three';

export function buildMaterials(){
  return {
    bodyPaint: new THREE.MeshPhysicalMaterial({color:0x2e5aa8, metalness:0.6, roughness:0.35, clearcoat:0.6, clearcoatRoughness:0.25}),
    bodyPaintMoto: new THREE.MeshPhysicalMaterial({color:0xaa2222, metalness:0.5, roughness:0.4, clearcoat:0.5}),
    chassis: new THREE.MeshStandardMaterial({color:0x3a3f42, metalness:0.7, roughness:0.45}),
    aluminium: new THREE.MeshStandardMaterial({color:0xc9ccce, metalness:0.9, roughness:0.3}),
    steel: new THREE.MeshStandardMaterial({color:0x8a8e90, metalness:0.85, roughness:0.4}),
    blackPlastic: new THREE.MeshStandardMaterial({color:0x141617, metalness:0.1, roughness:0.75}),
    rubber: new THREE.MeshStandardMaterial({color:0x1a1a1a, metalness:0.0, roughness:0.95}),
    rim: new THREE.MeshStandardMaterial({color:0xdedede, metalness:0.9, roughness:0.25}),
    glass: new THREE.MeshPhysicalMaterial({color:0x9fc7d9, metalness:0, roughness:0.05, transparent:true, opacity:0.35, transmission:0.6}),
    springSteel: new THREE.MeshStandardMaterial({color:0xf2c14e, metalness:0.8, roughness:0.35}),
    damperBody: new THREE.MeshStandardMaterial({color:0x222426, metalness:0.6, roughness:0.4}),
    damperFork: new THREE.MeshStandardMaterial({color:0x1b1d1e, metalness:0.7, roughness:0.3}),
    forkTube: new THREE.MeshStandardMaterial({color:0xe9e9e9, metalness:0.95, roughness:0.15}),
    ground: new THREE.MeshStandardMaterial({color:0x2a2e30, metalness:0.0, roughness:0.95}),
    axisLine: new THREE.LineBasicMaterial({color:0xf29a2e}),
    arcGood: new THREE.LineBasicMaterial({color:0x66c28a}),
    arcBad: new THREE.LineBasicMaterial({color:0xff7d6b}),
  };
}
