// The creator's own .glb models placed on the map from the editor: each has options
// (solid, pickable, searchable container, pushable physics, house whose roof opens when you step in).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { G } from './state';
import { heightAt, snowThick, waterDepth, placeGround } from './terrain';
import { addCircle, resolve, addPoly } from './collide';
import { surfaceY, stampOval } from './snowlayer';
import type { Tree } from './world';
import { addBox, Col } from './collide';
import { containers, Container } from './entities';
import { ITEMS, Grid } from './items';
import { mulberry32 } from './util';
import { level, ModelDef, ModelPlace } from './leveldata';
import { attachExplorable, updateBuildingCuts, syncBuildingCollision } from './buildings';
import { collisionOf, EDITOR_ASSETS } from './mapassets';
import { simplifyGeometry } from './models';

export interface Prop {
  place: ModelPlace; def: ModelDef; obj: THREE.Group; size: THREE.Vector3;
  col: Col | null; extra: Col[]; shape: { x: number; z: number; r: number }[] | null; vel: THREE.Vector3; roofs: THREE.Object3D[]; walls: THREE.Mesh[]; mats: THREE.Material[];
  ghost: number; taken: boolean; cont?: Container; plane: THREE.Plane;
  vy: number; awake: boolean; still: number; lastStamp: THREE.Vector3; treeRef?: Tree & { prop: Prop };
  far?: { hi: THREE.Mesh; lo: THREE.Mesh }[];
}
export const props: Prop[] = [];
/** placed models the player has picked up (kept in the saved game) */
export const takenPlaces = new Set<string>();
let sceneRef: THREE.Scene;
const gl = new GLTFLoader();
gl.setDRACOLoader(new DRACOLoader().setDecoderPath('decoders/draco/'));
const templates = new Map<string, Promise<{ root: THREE.Group; size: THREE.Vector3; shape: { x: number; z: number; r: number }[] | null } | null>>();
const tplKey = (d: ModelDef) => d.id + '|' + d.opts.height;

// ---- models dropped in from the creator's own computer stay in this browser (IndexedDB)
function idb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open('valanga_models', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('f');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
export async function saveLocal(id: string, buf: ArrayBuffer) {
  const db = await idb();
  await new Promise<void>((res, rej) => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put(buf, id); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
}
export async function readLocal(id: string): Promise<ArrayBuffer | null> {
  try {
    const db = await idb();
    return await new Promise((res) => { const q = db.transaction('f').objectStore('f').get(id); q.onsuccess = () => res((q.result as ArrayBuffer) ?? null); q.onerror = () => res(null); });
  } catch { return null; }
}
export async function dropLocal(id: string) {
  try { const db = await idb(); db.transaction('f', 'readwrite').objectStore('f').delete(id); } catch { /* nothing to drop */ }
}

async function loadGltf(d: ModelDef) {
  if (d.file.startsWith('local:')) {
    const buf = await readLocal(d.file.slice(6));
    if (!buf) return null;
    return await gl.parseAsync(buf, '');
  }
  return await gl.loadAsync(d.file);
}
// ---- collision that follows the model's real outline (not its bounding rectangle): a few circles packed inside the footprint
function hull2(pts: number[]) {
  const P: [number, number][] = []; for (let i = 0; i < pts.length; i += 2) P.push([pts[i], pts[i + 1]]);
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: [number, number][] = [], up: [number, number][] = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  lo.pop(); up.pop();
  return lo.concat(up);
}
function footShape(root: THREE.Group): { x: number; z: number; r: number }[] | null {
  root.updateMatrixWorld(true);
  const pts: number[] = [], v = new THREE.Vector3();
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry.attributes.position) return;
    const a = m.geometry.attributes.position, step = Math.max(1, Math.floor(a.count / 6000));
    for (let i = 0; i < a.count; i += step) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); if (v.y > 0.1) pts.push(v.x, v.z); }
  });
  if (pts.length < 12) return null;
  const h = hull2(pts); if (h.length < 3) return null;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of h) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  if (x1 - x0 > 9 || z1 - z0 > 9) return null; // big buildings keep their box
  // distance from a point to the hull's edge (positive inside)
  const dist = (x: number, z: number) => {
    let d = 1e9;
    for (let i = 0; i < h.length; i++) {
      const a = h[i], b = h[(i + 1) % h.length], ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2));
      const side = ex * (z - a[1]) - ez * (x - a[0]); // hull is counter-clockwise: inside is positive
      const dd = Math.hypot(x - (a[0] + ex * t), z - (a[1] + ez * t));
      if (side < 0) return -dd;
      d = Math.min(d, dd);
    }
    return d;
  };
  const step = Math.max(0.05, Math.min(x1 - x0, z1 - z0) / 18);
  const cand: { x: number; z: number; d: number }[] = [];
  for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step) { const d = dist(x, z); if (d > 0.02) cand.push({ x, z, d }); }
  const out: { x: number; z: number; r: number }[] = [];
  const minR = Math.max(0.07, Math.min(x1 - x0, z1 - z0) * 0.035);
  for (let n = 0; n < 40; n++) {
    let best: (typeof cand)[number] | null = null, bs = 0;
    for (const c of cand) {
      // the biggest circle that still fits inside the outline (it may overlap the circles already placed)
      let free = c.d, covered = false;
      for (const o of out) if (Math.hypot(c.x - o.x, c.z - o.z) < o.r * 0.45) { covered = true; break; }
      if (covered) continue;
      if (free > bs) { bs = free; best = c; }
    }
    if (!best || bs < minR) break;
    out.push({ x: best.x, z: best.z, r: bs + 0.04 });
  }
  return out.length ? out : null;
}
/** the model with its base on y = 0, centred, and resized to the wanted height */
function template(d: ModelDef) {
  const k = tplKey(d);
  let p = templates.get(k);
  if (!p) {
    p = loadGltf(d).then((g) => {
      if (!g) return null;
      const inner = g.scene;
      let b = new THREE.Box3().setFromObject(inner);
      const sz = b.getSize(new THREE.Vector3());
      let f = 1;
      if (d.opts.height > 0 && sz.y > 0.0001) f = d.opts.height / sz.y;
      else if (sz.y > 60 || sz.y < 0.05) f = 1 / Math.max(0.0001, sz.y); // wrong units: bring it to about a metre
      inner.scale.multiplyScalar(f);
      inner.updateMatrixWorld(true);
      b = new THREE.Box3().setFromObject(inner);
      const c = b.getCenter(new THREE.Vector3());
      inner.position.set(inner.position.x - c.x, inner.position.y - b.min.y, inner.position.z - c.z);
      const root = new THREE.Group(); root.add(inner);
      root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      return { root, size: b.getSize(new THREE.Vector3()), shape: footShape(root) };
    }).catch(() => null);
    templates.set(k, p);
  }
  return p;
}
export const defOf = (id: string) => level.models.defs.find((x) => x.id === id);
export function forgetTemplates(id: string) { for (const k of [...templates.keys()]) if (k.startsWith(id + '|')) templates.delete(k); }

export const LOOTS: Record<string, string[]> = {
  mix: ['can', 'bandage', 'cloth', 'wire', 'scrap', 'stick', 'firewood', 'water', 'herb', 'rope'],
  cibo: ['can', 'can', 'water', 'tea', 'herb'],
  medicine: ['bandage', 'bandage', 'herb', 'cloth', 'tea'],
  attrezzi: ['wire', 'scrap', 'parts', 'kit', 'ammo', 'battery'],
  materiali: ['cloth', 'stick', 'firewood', 'scrap', 'wire', 'stone', 'rope'],
};
export const LOOT_NAMES: Record<string, string> = { mix: 'Misto', cibo: 'Cibo e acqua', medicine: 'Medicine', attrezzi: 'Attrezzi e ricambi', materiali: 'Materiali' };

export function itemIdOf(d: ModelDef) { return 'm_' + d.id; }
function registerItem(d: ModelDef) {
  if (!d.opts.pickable) return;
  ITEMS[itemIdOf(d)] = { id: itemIdOf(d), name: d.name, w: 2, h: 2, stack: 1, color: '#8a7a60', icon: '📦', desc: 'Un oggetto che hai trovato.' };
}

const ROOF = /roof|tetto|soffitt|ceiling|copertura/i, WALL = /wall|parete|muro|muri/i;
function footprint(pr: Prop) {
  const e = new THREE.Euler().setFromQuaternion(pr.obj.quaternion, 'YXZ');
  const sx = pr.size.x * pr.obj.scale.x, sz = pr.size.z * pr.obj.scale.z;
  const c = Math.abs(Math.cos(e.y)), s = Math.abs(Math.sin(e.y));
  return { hx: (c * sx + s * sz) / 2, hz: (s * sx + c * sz) / 2, top: pr.size.y * pr.obj.scale.y };
}
const NO_POLY = new Set(EDITOR_ASSETS.filter((a) => !a.poly).map((a) => a.id));
export function placeKey(p: ModelPlace) {
  return `${p.id}@${(p.p[0] ?? 0).toFixed(2)},${(p.p[2] ?? 0).toFixed(2)}`;
}
export function wantsContainer(pr: Prop) {
  if (pr.place.pickup === true) return false;
  if (pr.place.container === true) return true;
  if (pr.place.container === false) return false;
  return !!pr.def.opts.container;
}
/** map props use the mesh itself. Pines and dead trees placed with + Abete / + Albero secco keep the trunk circle.
 *  A crate with physics keeps one circle, because the mesh has to move with it. */
function wantsPoly(pr: Prop) {
  if (pr.place.noCol || pr.taken || !pr.obj.parent || pr.place.explorable) return false;
  if (pr.def.opts.tree || pr.def.opts.physics || pr.place.physics) return false;
  if (NO_POLY.has(pr.def.id)) return false;
  if ((pr.def.id === 'lib_cassa' || pr.def.id === 'lib_casse') && !pr.def.opts.solid) return false;
  return pr.def.id.startsWith('lib_') || pr.def.id.startsWith('ed_');
}
function bakePoly(pr: Prop, local: Float32Array) {
  pr.obj.updateMatrixWorld(true);
  const e = pr.obj.matrixWorld.elements;
  const n = Math.floor(local.length / 9);
  const data = new Float32Array(n * 9);
  const tx = (x: number, y: number, z: number) => [
    e[0] * x + e[4] * y + e[8] * z + e[12],
    e[1] * x + e[5] * y + e[9] * z + e[13],
    e[2] * x + e[6] * y + e[10] * z + e[14],
  ];
  let w = 0;
  for (let i = 0; i < n; i++) {
    const s = i * 9;
    const a = tx(local[s], local[s + 1], local[s + 2]);
    const b = tx(local[s + 3], local[s + 4], local[s + 5]);
    const c = tx(local[s + 6], local[s + 7], local[s + 8]);
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
    const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    if (nx * nx + ny * ny + nz * nz < 1e-10) continue;
    const o = w * 9;
    data[o] = a[0]; data[o + 1] = a[1]; data[o + 2] = a[2];
    data[o + 3] = b[0]; data[o + 4] = b[1]; data[o + 5] = b[2];
    data[o + 6] = c[0]; data[o + 7] = c[1]; data[o + 8] = c[2];
    w++;
  }
  return addPoly(w === n ? data : data.subarray(0, w * 9), w, 'prop');
}
export function refreshCol(pr: Prop) {
  dropCols(pr);
  const o = pr.def.opts;
  if (o.tree && !pr.taken && pr.obj.parent) {
    // a tree to fell: a trunk the axe can find, like the forest's own trees
    const top = pr.size.y * pr.obj.scale.y, s = Math.max(0.4, Math.min(2.5, top / 9));
    const p = pr.obj.position;
    const hp0 = Math.round(3 + s * 3);
    const t = pr.treeRef ?? ({ hp: hp0, maxHp: hp0, alive: true, dead: false, refs: [], prop: pr } as unknown as Tree & { prop: Prop });
    if (!t.maxHp) t.maxHp = Math.max(t.hp, hp0);
    t.x = p.x; t.z = p.z; t.h = p.y + 0.1; t.s = s;
    t.col = addCircle(p.x, p.z, 0.3 * s + 0.15, 'tree', t);
    pr.treeRef = t; pr.col = t.col;
    pokeSteer();
    return;
  }
  if (pr.place.explorable || pr.place.noCol || !pr.obj.parent || pr.taken) { bindCratePhysics(pr); pokeSteer(); return; }
  if (wantsPoly(pr)) {
    const local = collisionOf(pr.def.id);
    if (local && local.length >= 9) { pr.col = bakePoly(pr, local); pokeSteer(); return; }
  }
  // a loose crate has to slide, so it keeps one circle. A static crate already used its triangles above.
  if (pr.def.id === 'lib_cassa' || pr.def.id === 'lib_casse') {
    if (!o.solid) { bindCratePhysics(pr); pokeSteer(); return; }
    const p = pr.obj.position;
    const hx = pr.size.x * Math.abs(pr.obj.scale.x) * 0.5;
    const hz = pr.size.z * Math.abs(pr.obj.scale.z) * 0.5;
    pr.col = addCircle(p.x, p.z, Math.max(0.22, Math.hypot(hx, hz) * 0.55), 'prop');
    bindCratePhysics(pr);
    pokeSteer();
    return;
  }
  if (!o.solid || o.physics || o.pickable || pr.taken || !pr.obj.parent) { pokeSteer(); return; }
  if (pr.shape && !o.house) {
    const e = new THREE.Euler().setFromQuaternion(pr.obj.quaternion, 'YXZ'), c = Math.cos(e.y), sn = Math.sin(e.y);
    const sx = pr.obj.scale.x, sz = pr.obj.scale.z, k = Math.sqrt(sx * sz), top = pr.obj.position.y + pr.size.y * pr.obj.scale.y;
    for (const q of pr.shape) {
      const lx = q.x * sx, lz = q.z * sz; // turned by the model's yaw (three.js: x' = x cos + z sin, z' = -x sin + z cos)
      pr.extra.push(addCircle(pr.obj.position.x + lx * c + lz * sn, pr.obj.position.z - lx * sn + lz * c, q.r * k, 'prop'));
    }
    pr.col = pr.extra[0] ?? null;
    pokeSteer();
    return;
  }
  const f = footprint(pr);
  pr.col = addBox(pr.obj.position.x, pr.obj.position.z, f.hx * 2, f.hz * 2, pr.obj.position.y + f.top, 'prop');
  pokeSteer();
}

/** Abeti stay on the forest buttons. These are the trees loaded from the map tab. */
function isMapTree(def: ModelDef) {
  if (def.opts.tree) return true;
  return /pioppo|morto|abete|albero|(^|_)pino/i.test(def.id + ' ' + def.name);
}
const farGeo = new Map<string, Promise<THREE.BufferGeometry>>();
function lowGeo(g: THREE.BufferGeometry) {
  let p = farGeo.get(g.uuid);
  if (!p) { p = simplifyGeometry(g, 1400, 0.14); farGeo.set(g.uuid, p); }
  return p;
}
/** A lighter twin, hidden while the authored mesh is in frame. */
async function attachFarTrees(pr: Prop) {
  const meshes: THREE.Mesh[] = [];
  pr.obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) meshes.push(m); });
  const pairs: { hi: THREE.Mesh; lo: THREE.Mesh }[] = [];
  for (const m of meshes) {
    const g = await lowGeo(m.geometry);
    if (g === m.geometry) continue;
    const lo = new THREE.Mesh(g, m.material);
    lo.castShadow = m.castShadow; lo.receiveShadow = m.receiveShadow;
    lo.position.copy(m.position); lo.quaternion.copy(m.quaternion); lo.scale.copy(m.scale);
    lo.visible = false;
    m.parent?.add(lo);
    pairs.push({ hi: m, lo });
  }
  if (pairs.length) pr.far = pairs;
}
const _propFr = new THREE.Frustum();
const _propFm = new THREE.Matrix4();
const _propSph = new THREE.Sphere();
/** Authored mesh in the camera, the light copy only once the tree is outside it. */
export function updatePropLods(cam: THREE.Camera) {
  _propFm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  _propFr.setFromProjectionMatrix(_propFm);
  for (let i = 0; i < props.length; i++) {
    const far = props[i].far;
    if (!far) continue;
    for (let k = 0; k < far.length; k++) {
      const pair = far[k];
      pair.hi.updateWorldMatrix(true, false);
      if (!pair.hi.geometry.boundingSphere) pair.hi.geometry.computeBoundingSphere();
      _propSph.copy(pair.hi.geometry.boundingSphere!).applyMatrix4(pair.hi.matrixWorld);
      const inCamera = _propFr.intersectsSphere(_propSph);
      _propSph.radius += 14;
      const hi = inCamera || _propFr.intersectsSphere(_propSph);
      if (pair.hi.visible !== hi) { pair.hi.visible = hi; pair.lo.visible = !hi; }
    }
  }
}

export async function spawnProp(place: ModelPlace): Promise<Prop | null> {
  const def = defOf(place.id);
  if (!def) return null;
  const t = await template(def);
  if (!t) return null;
  registerItem(def);
  const obj = skClone(t.root) as THREE.Group;
  obj.position.set(place.p[0] ?? 0, place.p[1] ?? placeGround(place.p[0] ?? 0, place.p[2] ?? 0), place.p[2] ?? 0); obj.quaternion.fromArray(place.q); obj.scale.fromArray(place.s);
  const pr: Prop = { place, def, obj, size: t.size.clone(), col: null, extra: [], shape: t.shape, vel: new THREE.Vector3(), roofs: [], walls: [], mats: [], ghost: 0, taken: false, plane: new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), vy: 0, awake: true, still: 0, lastStamp: new THREE.Vector3(1e9, 0, 0) };
  if (isMapTree(def)) await attachFarTrees(pr);
  if (def.opts.house) {
    // own materials, so opening one house never changes another
    obj.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone();
      for (const x of Array.isArray(m.material) ? m.material : [m.material]) {
        pr.mats.push(x); x.clipShadows = true;
        x.transparent = true; x.opacity = 1;
      }
      if (ROOF.test(o.name) || ROOF.test(o.parent?.name ?? '')) pr.roofs.push(o); else if (WALL.test(o.name) || WALL.test(o.parent?.name ?? '')) pr.walls.push(m);
    });
    G.renderer.localClippingEnabled = true;
    if (pr.roofs.length === 0 && pr.walls.length === 0) {
      pr.plane.constant = 1e6;
      for (const x of pr.mats) x.clippingPlanes = [pr.plane];
    }
  }
  sceneRef.add(obj);
  props.push(pr);
  if (place.explorable) attachExplorable(pr);
  syncPropRole(pr);
  return pr;
}
export function syncPropRole(pr: Prop) {
  if (pr.cont) {
    const i = containers.indexOf(pr.cont);
    if (i >= 0) containers.splice(i, 1);
    pr.cont = undefined;
  }
  if (wantsContainer(pr)) {
    const rnd = mulberry32(Math.floor(Math.abs((pr.place.p[0] ?? 0) * 31 + (pr.place.p[2] ?? 0) * 17)) + 7);
    const grid = new Grid(6, 5, pr.def.name);
    let ids: string[] = [];
    if (pr.place.random) {
      const all = Object.keys(ITEMS);
      const n = 2 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) ids.push(all[Math.floor(rnd() * all.length)]);
    } else if (pr.place.lootItems?.length) ids = pr.place.lootItems.filter((id) => !!ITEMS[id]);
    else {
      const pool = LOOTS[pr.def.opts.loot] ?? LOOTS.mix;
      const n = 2 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) ids.push(pool[Math.floor(rnd() * pool.length)]);
    }
    for (const id of ids) if (ITEMS[id]) grid.add(id, 1);
    pr.cont = { name: 'model', grid, obj: pr.obj, pos: pr.obj.position, looted: false, loose: false, state: 'ground' };
    containers.push(pr.cont);
  }
  refreshCol(pr);
}
/** "+ Cassa" with Ha fisica: shove, carry and load like a valley crate. Does not rebuild the loot. */
export function bindCratePhysics(pr: Prop) {
  const c = pr.cont;
  if (!c || pr.def.id !== 'lib_cassa') return;
  const on = pr.place.physics === true;
  c.loose = on;
  c.locked = false;
  if (on && pr.col && pr.col.kind === 'c') c.col = pr.col;
  else c.col = undefined;
}
export function dropCols(pr: Prop) { if (pr.col) pr.col.active = false; for (const c of pr.extra) c.active = false; pr.extra = []; pr.col = null; }
let steerKick: (() => void) | null = null;
let steerTimer = 0;
/** agents rebuild their obstacle map after a prop is placed, moved or removed */
export function bindPropSteer(fn: () => void) { steerKick = fn; }
function pokeSteer() {
  if (!steerKick) return;
  window.clearTimeout(steerTimer);
  steerTimer = window.setTimeout(() => steerKick?.(), 60);
}
export function removeProp(pr: Prop) {
  pr.obj.removeFromParent();
  dropCols(pr);
  if (pr.cont) { const i = containers.indexOf(pr.cont); if (i >= 0) containers.splice(i, 1); }
  const i = props.indexOf(pr); if (i >= 0) props.splice(i, 1);
  if (pr.place.explorable) syncBuildingCollision();
  pokeSteer();
}
/** the player takes a pickable model: it leaves the map and goes into the backpack */
export function takeProp(pr: Prop): number {
  const left = G.inv.add(itemIdOf(pr.def), 1);
  if (left === 1) return 0;
  pr.taken = true;
  takenPlaces.add(pr.place.id);
  removeProp(pr);
  return 1;
}
export async function initProps(scene: THREE.Scene) {
  sceneRef = scene;
  for (const d of level.models.defs) registerItem(d);
  await Promise.all(level.models.placed.map((p) => spawnProp(p)));
}

/** per frame: pushable things give way, houses open their roof when the player is inside */
export function updateProps(dt: number, px: number, pz: number, py: number) {
  updateBuildingCuts(px, py, pz, dt);
  if (dt <= 0) return;
  for (const pr of props) {
    const o = pr.def.opts;
    if (o.physics && !pr.taken && !o.tree) {
      const p = pr.obj.position;
      if (Math.abs(p.x - px) > 45 || Math.abs(p.z - pz) > 45) continue;
      const f = footprint(pr);
      const rad = Math.max(0.25, Math.max(f.hx, f.hz) * 0.85);
      // the player shoves it
      const dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz);
      if (d < rad + 0.4 && d > 0.001) { const k = (rad + 0.4 - d) * 7; pr.vel.x += (dx / d) * k * dt * 6; pr.vel.z += (dz / d) * k * dt * 6; pr.awake = true; pr.still = 0; }
      if (!pr.awake) continue;
      // it sits a little into the snow, deeper where it has pressed its bed
      const th = snowThick(p.x, p.z);
      const rest = Math.max(placeGround(p.x, p.z), surfaceY(p.x, p.z) - Math.min(0.12, th * 0.3));
      pr.vy -= 9.8 * dt; p.y += pr.vy * dt;
      let grounded = false;
      if (p.y <= rest) { p.y = rest; pr.vy = pr.vy < -2 ? -pr.vy * 0.15 : 0; grounded = true; }
      if (grounded) {
        // steep ground: it slides down; snow and water slow it
        const e = 0.6;
        const gx = (heightAt(p.x + e, p.z) - heightAt(p.x - e, p.z)) / (2 * e), gz = (heightAt(p.x, p.z + e) - heightAt(p.x, p.z - e)) / (2 * e);
        if (Math.hypot(gx, gz) > 0.2) { pr.vel.x -= gx * 9.8 * 0.45 * dt; pr.vel.z -= gz * 9.8 * 0.45 * dt; }
        const drag = 1.6 + th * 8 + (waterDepth(p.x, p.z) > 0.1 ? 2.5 : 0);
        pr.vel.x *= Math.exp(-drag * dt); pr.vel.z *= Math.exp(-drag * dt);
      }
      const sp = Math.hypot(pr.vel.x, pr.vel.z);
      if (sp > 5) { pr.vel.x *= 5 / sp; pr.vel.z *= 5 / sp; }
      p.x += pr.vel.x * dt; p.z += pr.vel.z * dt;
      const q = { x: p.x, z: p.z };
      if (resolve(q, rad)) {
        const cx = q.x - p.x, cz = q.z - p.z, L = Math.hypot(cx, cz) || 1, vn = (pr.vel.x * cx + pr.vel.z * cz) / L;
        if (vn < 0) { pr.vel.x -= (cx / L) * vn * 1.3; pr.vel.z -= (cz / L) * vn * 1.3; }
        p.x = q.x; p.z = q.z;
      }
      if (sp > 0.05) pr.obj.rotation.y += (pr.vel.x * 0.4 - pr.vel.z * 0.2) * dt * 0.3;
      // it ploughs a furrow where it slides
      if (grounded && Math.hypot(p.x - pr.lastStamp.x, p.z - pr.lastStamp.z) > 0.2) {
        stampOval(p.x, p.z, sp > 0.05 ? Math.atan2(pr.vel.x, pr.vel.z) : 0, Math.max(f.hx, f.hz) * 0.8, Math.max(f.hx, f.hz) * 0.9, 0.55);
        pr.lastStamp.copy(p);
      }
      pr.still = grounded && sp < 0.05 ? pr.still + dt : 0;
      if (pr.still > 0.6) { pr.awake = false; pr.vel.set(0, 0, 0); }
    }
    if (o.house) {
      const f = footprint(pr);
      const p = pr.obj.position;
      const inside = Math.abs(px - p.x) < f.hx - 0.25 && Math.abs(pz - p.z) < f.hz - 0.25 && py < p.y + f.top + 0.5 && py > p.y - 1;
      const was = pr.ghost;
      pr.ghost += ((inside ? 1 : 0) - pr.ghost) * Math.min(1, dt * 6);
      if (Math.abs(pr.ghost - (inside ? 1 : 0)) < 0.01) pr.ghost = inside ? 1 : 0;
      if (pr.ghost === was) continue;
      const named = pr.roofs.length > 0 || pr.walls.length > 0;
      for (const r of pr.roofs) r.visible = pr.ghost < 0.5;
      for (const w of pr.walls) for (const m of Array.isArray(w.material) ? w.material : [w.material]) { m.opacity = 1 - 0.85 * pr.ghost; m.depthWrite = pr.ghost < 0.5; }
      if (!named) pr.plane.constant = pr.ghost > 0.02 ? p.y + o.cut : 1e6;
    }
  }
}
