// Campfire placement from crafting. Ghost follows the mouse, close to the player.
// Left click or E lights it (the usual minigame). Right click cancels back to crafting.
import * as THREE from 'three';
import { G, notify } from './state';
import { P } from './player';
import { inp } from './input';
import { heightAt, waterDepth } from './terrain';
import { makeFireMesh } from './models';
import { fires } from './entities';
import { huts, hutDist } from './build';
import { blizzardLocksWeather } from './blizzard';

const MAX = 2.4;
const MIN = 0.8;

let cost: Record<string, number> | null = null;
let onLight: ((x: number, z: number) => void) | null = null;
let ghost: THREE.Object3D | null = null;
let mats: THREE.MeshBasicMaterial[] = [];
const _ndc = new THREE.Vector2();
const _ray = new THREE.Raycaster();

export function firePlacing() { return !!cost; }

function hasCost() {
  if (!cost) return false;
  for (const k in cost) if (G.inv.count(k) < cost[k]) return false;
  return true;
}

function paint(ok: boolean) {
  const c = ok ? 0x3dff7a : 0xe0604a;
  for (const m of mats) m.color.set(c);
}

function adopt(mesh: THREE.Object3D) {
  mesh.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = false;
    m.receiveShadow = false;
    const g = new THREE.MeshBasicMaterial({
      color: 0x3dff7a, transparent: true, opacity: 0.42, depthWrite: false, fog: false, side: THREE.DoubleSide,
    });
    mats.push(g);
    m.material = g;
  });
}

function makeGhost() {
  mats = [];
  const root = new THREE.Group();
  const mesh = makeFireMesh();
  if (mesh) {
    adopt(mesh);
    root.add(mesh);
  } else {
    const g = new THREE.MeshBasicMaterial({
      color: 0x3dff7a, transparent: true, opacity: 0.42, depthWrite: false, fog: false,
    });
    mats.push(g);
    const fallback = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.72, 0.45, 10), g);
    fallback.position.y = 0.22;
    root.add(fallback);
  }
  ghost = root;
  G.scene.add(root);
}

function clearGhost() {
  if (ghost) ghost.removeFromParent();
  for (const m of mats) m.dispose();
  ghost = null;
  mats = [];
}

export function stopFirePlace(backToCraft: boolean) {
  if (!cost) return;
  cost = null;
  onLight = null;
  clearGhost();
  if (backToCraft) window.dispatchEvent(new CustomEvent('openCraft'));
}

function mouseGround(): { x: number; z: number } | null {
  const canvas = G.renderer?.domElement;
  if (!canvas || !G.camera || !inp.mouse.has) return null;
  const r = canvas.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return null;
  _ndc.set(((inp.mouse.x - r.left) / r.width) * 2 - 1, -((inp.mouse.y - r.top) / r.height) * 2 + 1);
  _ray.setFromCamera(_ndc, G.camera);
  const dir = _ray.ray.direction;
  if (Math.abs(dir.y) < 1e-4) return null;
  const t = (P.pos.y - _ray.ray.origin.y) / dir.y;
  if (t < 0) return null;
  return { x: _ray.ray.origin.x + dir.x * t, z: _ray.ray.origin.z + dir.z * t };
}

function aimSpot() {
  let x = P.pos.x + Math.sin(P.heading) * 1.6;
  let z = P.pos.z + Math.cos(P.heading) * 1.6;
  const hit = mouseGround();
  if (hit) { x = hit.x; z = hit.z; }
  let dx = x - P.pos.x, dz = z - P.pos.z;
  let d = Math.hypot(dx, dz);
  if (d < 1e-3) { dx = Math.sin(P.heading); dz = Math.cos(P.heading); d = 1; }
  const c = Math.min(MAX, Math.max(MIN, d));
  return { x: P.pos.x + (dx / d) * c, z: P.pos.z + (dz / d) * c };
}

function spotProblem(x: number, z: number) {
  if (!hasCost()) return 'Ti mancano i materiali.';
  if (P.inCar || G.insideB) return 'Il falò si accende solo all\'aperto.';
  if (waterDepth(x, z) > 0.08) return 'Non sull\'acqua.';
  if (huts.some((h) => hutDist(h, x, z) < 0.7)) return 'Accendi il fuoco fuori dalla baracca, vicino all\'ingresso.';
  if (fires.some((f) => Math.hypot(f.pos.x - x, f.pos.z - z) < 1.25)) return 'C\'è già un falò qui.';
  return '';
}

export function startFirePlacing(needs: Record<string, number>, light: (x: number, z: number) => void) {
  if (cost) return false;
  if (P.inCar || G.insideB) return false;
  cost = needs;
  onLight = light;
  makeGhost();
  notify('Punta il falò col mouse. Tasto sinistro o E piazza, tasto destro annulla.', 'info');
  return true;
}

/** click is the mouse edge this frame, already filtered off the interface */
export function updateFirePlace(click: 'left' | 'right' | null) {
  if (!cost || !ghost) return { prompt: '', prompt2: '' };
  if (P.inCar) { stopFirePlace(false); return { prompt: '', prompt2: '' }; }
  const s = aimSpot();
  const y = heightAt(s.x, s.z);
  ghost.position.set(s.x, y, s.z);
  const why = spotProblem(s.x, s.z);
  paint(!why);
  if (click === 'right') {
    stopFirePlace(true);
    return { prompt: '', prompt2: '' };
  }
  if (click === 'left') {
    if (blizzardLocksWeather()) notify('Non puoi accendere il falò durante la Bufera', 'bad');
    else if (why) notify(why, 'bad');
    else if (onLight) {
      const light = onLight;
      cost = null;
      onLight = null;
      clearGhost();
      light(s.x, s.z);
      return { prompt: '', prompt2: '' };
    }
  }
  return {
    prompt: 'Tasto sinistro o E: piazza il falò',
    prompt2: why || 'Tasto destro: torna al crafting',
  };
}
