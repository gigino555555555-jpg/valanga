// Shelter volumes. The editor shows a translucent box; the game does not.
// Walking in can block a blizzard, warm or chill, and optionally pull the camera close.
import * as THREE from 'three';
import { G, notify, STAMINA_MAX } from './state';
import { level, type ShelterZone } from './leveldata';
import { clamp } from './util';

export type { ShelterZone };

const meshes = new Map<string, THREE.Group>();
let root: THREE.Group | null = null;
let editorOn = false;
let zoomOn = false;
let cover = false;
let insideId = '';

const slabMat = new THREE.MeshBasicMaterial({
  color: 0x7ec8a0, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide,
});
const edgeMat = new THREE.LineBasicMaterial({ color: 0xb7ffe4 });

const _e = new THREE.Euler();
const _q = new THREE.Quaternion();
const _ax = new THREE.Vector3();
const _ay = new THREE.Vector3();
const _az = new THREE.Vector3();

function axes(s: ShelterZone) {
  _e.set(s.rx || 0, s.yaw || 0, s.rz || 0, 'YXZ');
  _q.setFromEuler(_e);
  _ax.set(1, 0, 0).applyQuaternion(_q);
  _ay.set(0, 1, 0).applyQuaternion(_q);
  _az.set(0, 0, 1).applyQuaternion(_q);
  return { rx: _ax.x, ry: _ax.y, rz: _ax.z, ux: _ay.x, uy: _ay.y, uz: _ay.z, nx: _az.x, ny: _az.y, nz: _az.z };
}

function pose(s: ShelterZone, obj: THREE.Object3D) {
  const a = axes(s);
  obj.position.set(s.x + a.ux * s.h * 0.5, s.y + a.uy * s.h * 0.5, s.z + a.uz * s.h * 0.5);
  obj.rotation.set(s.rx || 0, s.yaw || 0, s.rz || 0, 'YXZ');
  obj.scale.set(Math.max(0.05, s.w), Math.max(0.05, s.h), Math.max(0.05, s.d));
  obj.visible = editorOn;
}

function build(s: ShelterZone) {
  if (!root) return;
  let obj = meshes.get(s.id);
  if (!obj) {
    obj = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), slabMat);
    box.name = 'shelter';
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), edgeMat);
    obj.add(box, edges);
    root.add(obj);
    meshes.set(s.id, obj);
  }
  pose(s, obj);
}

function inside(s: ShelterZone, x: number, y: number, z: number) {
  const a = axes(s);
  const cx = s.x + a.ux * s.h * 0.5, cy = s.y + a.uy * s.h * 0.5, cz = s.z + a.uz * s.h * 0.5;
  const dx = x - cx, dy = y - cy, dz = z - cz;
  const lx = dx * a.rx + dy * a.ry + dz * a.rz;
  const ly = dx * a.ux + dy * a.uy + dz * a.uz;
  const lz = dx * a.nx + dy * a.ny + dz * a.nz;
  return Math.abs(lx) <= s.w * 0.5 + 0.04 && Math.abs(ly) <= s.h * 0.5 + 0.06 && Math.abs(lz) <= Math.max(0.05, s.d) * 0.5 + 0.04;
}

const extraShelters: ShelterZone[] = [];

export function shelterAt(x: number, y: number, z: number): ShelterZone | null {
  const lists = [extraShelters, level.shelters];
  for (const list of lists) {
    if (!list?.length) continue;
    for (const s of list) {
      if (inside(s, x, y + 0.3, z) || inside(s, x, y + 1.05, z) || inside(s, x, y + 1.55, z)) return s;
    }
  }
  return null;
}

/** a finished shack registers its shelter here. It is not written into the map file. */
export function mountRuntimeShelter(s: ShelterZone) {
  const i = extraShelters.findIndex((x) => x.id === s.id);
  if (i >= 0) extraShelters[i] = s;
  else extraShelters.push(s);
}
export function clearRuntimeShelter(id: string) {
  const i = extraShelters.findIndex((x) => x.id === id);
  if (i >= 0) extraShelters.splice(i, 1);
}

export function initShelters(scene: THREE.Scene) {
  root = new THREE.Group();
  root.name = 'shelters';
  scene.add(root);
  if (!level.shelters) level.shelters = [];
  for (const s of level.shelters) build(s);
}
export function setShelterEditor(on: boolean) {
  editorOn = on;
  for (const m of meshes.values()) m.visible = on;
}
export function syncShelter(s: ShelterZone) { build(s); }
export function shelterObject(s: ShelterZone) { return meshes.get(s.id) ?? null; }

export function addShelter(x: number, z: number, yaw: number, w: number, h: number, d: number): ShelterZone {
  if (!level.shelters) level.shelters = [];
  const s: ShelterZone = {
    id: 's' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
    x: +x.toFixed(2), y: 0, z: +z.toFixed(2), yaw, rx: 0, rz: 0, w, h, d,
    cave: false, storm: true, tempOn: false, temp: 0, stamOn: false, stam: 0, hpOn: false, hp: 0, zoom: false,
  };
  level.shelters.push(s);
  build(s);
  return s;
}
export function removeShelter(s: ShelterZone) {
  const i = level.shelters?.indexOf(s) ?? -1;
  if (i >= 0) level.shelters.splice(i, 1);
  const m = meshes.get(s.id);
  if (m) { m.removeFromParent(); meshes.delete(s.id); }
}

/** true while the player stands in a zone whose blizzard cover is on */
export function shelterProtects() { return cover; }
/** a point sits in a shelter that blocks the blizzard (shack or a placed zone) */
export function shelterCovers(x: number, y: number, z: number) {
  const s = shelterAt(x, y, z);
  return !!s && s.storm !== false;
}
/** a lit fire keeps burning in a blizzard only while it stands inside a shelter zone */
export function shelterKeepsFire(x: number, y: number, z: number) {
  return !!shelterAt(x, y, z);
}
/** true while the current zone asked for the close camera */
export function shelterZoomNow() { return zoomOn; }

/** per-second mods are on top of normal exposure. returns a death cause, or null */
export function updateShelters(dt: number, x: number, y: number, z: number): string | null {
  const s = G.mode === 'play' ? shelterAt(x, y, z) : null;
  zoomOn = !!s?.zoom;
  cover = !!s && s.storm !== false;
  if (!s) { insideId = ''; return null; }
  if (s.id !== insideId) {
    insideId = s.id;
    const shack = s.id.startsWith('shack');
    notify(s.cave ? 'Sei entrato in una grotta: sei al riparo dalle intemperie' : shack ? 'Sei al riparo: la tua temperatura scenderà più lentamente.' : 'Sei in una zona riparata', 'good');
  }
  const st = G.stats;
  if (s.tempOn) {
    let t = s.temp || 0;
    if (t < 0 && s.id.startsWith('shack') && G.nearFire > 0.25) t = 0;
    st.warmth = clamp(st.warmth + t * dt, 0, 100);
  }
  if (s.stamOn) st.stamina = clamp(st.stamina + (s.stam || 0) * dt, 0, STAMINA_MAX);
  if (s.hpOn) {
    st.hp = clamp(st.hp + (s.hp || 0) * dt, 0, 100);
    if (st.hp <= 0 && (s.hp || 0) < 0) return 'Zona riparo';
  }
  return null;
}
