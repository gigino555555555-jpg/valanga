// The player's axe, placed once in the editor. Until it is picked up the valley stays out of reach.
import * as THREE from 'three';
import { G } from './state';
import { level } from './leveldata';
import { surfaceY } from './snowlayer';
import { makeAxeMesh } from './models';
import { attachXray } from './xray';

let obj: THREE.Group | null = null;

export function axeObject() { return obj; }
export function axeWaiting() {
  return !!level.axe && !G.flags.gotAxe && G.inv.count('axe') === 0;
}
export function axePoint(): { x: number; z: number } | null {
  return axeWaiting() && level.axe ? { x: level.axe.x, z: level.axe.z } : null;
}
export function nearAxe(x: number, z: number) {
  const a = level.axe;
  return !!a && axeWaiting() && Math.hypot(a.x - x, a.z - z) < 1.7;
}

function lay(x: number, z: number, h: number) {
  if (!obj) return;
  obj.position.set(x, surfaceY(x, z) + 0.04, z);
  obj.rotation.order = 'YXZ';
  obj.rotation.set(Math.PI / 2, h, 0);
}
export function initWorldAxe(scene: THREE.Scene) {
  obj = new THREE.Group();
  const model = makeAxeMesh('ground');
  if (model) obj.add(model);
  else {
    const wood = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.75 });
    const metal = new THREE.MeshStandardMaterial({ color: 0xc5c8ce, metalness: 0.8, roughness: 0.32 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.62, 6), wood);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.035), metal);
    head.position.set(0, 0.28, 0.03);
    obj.add(handle, head);
  }
  obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  attachXray(obj, 'loot');
  scene.add(obj);
  syncAxe(false);
}
export function syncAxe(editor: boolean) {
  if (!obj) return;
  const a = level.axe;
  if (!a) { obj.visible = false; return; }
  lay(a.x, a.z, a.h);
  obj.visible = editor || axeWaiting();
}
export function moveAxe(x: number, z: number, h: number) {
  level.axe = { x: +x.toFixed(2), z: +z.toFixed(2), h };
  lay(x, z, h);
  if (obj) obj.visible = true;
}
export function clearAxe() {
  level.axe = null;
  if (obj) obj.visible = false;
}
