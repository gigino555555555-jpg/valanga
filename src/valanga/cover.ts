// Combat cover: editor volumes, static poses with two-bone IK, tree slots for raiders only,
// and the shot test that asks whether a standing trunk is actually between the two bodies.
import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { level, type CoverZone, type CoverPose, type CoverPoseName, type CoverBook } from './leveldata';
import { findBone, spawnChar } from './models';
import { trees, buildings, layers } from './world';
import { wallAxes } from './rockwall';
import { heightAt } from './terrain';
import { navForbiddenAt, navMouths } from './nav';

export type { CoverZone, CoverPoseName };

const KEY = 'valanga_tree_cover';
export function treeCoverOn() {
  try { return localStorage.getItem(KEY) !== '0'; } catch { return true; }
}
export function setTreeCover(on: boolean) {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private mode */ }
}

export const BONES: { id: string; it: string }[] = [
  { id: 'Hips', it: 'Bacino' },
  { id: 'Spine', it: 'Busto' },
  { id: 'Chest', it: 'Petto' },
  { id: 'UpperChest', it: 'Petto alto' },
  { id: 'Neck', it: 'Collo' },
  { id: 'Head', it: 'Testa' },
  { id: 'RightShoulder', it: 'Spalla dx' },
  { id: 'RightUpperArm', it: 'Braccio dx' },
  { id: 'RightLowerArm', it: 'Avambraccio dx' },
  { id: 'RightHand', it: 'Mano dx' },
  { id: 'LeftShoulder', it: 'Spalla sx' },
  { id: 'LeftUpperArm', it: 'Braccio sx' },
  { id: 'LeftLowerArm', it: 'Avambraccio sx' },
  { id: 'LeftHand', it: 'Mano sx' },
  { id: 'RightUpperLeg', it: 'Coscia dx' },
  { id: 'RightLowerLeg', it: 'Ginocchio dx' },
  { id: 'RightFoot', it: 'Piede dx' },
  { id: 'LeftUpperLeg', it: 'Coscia sx' },
  { id: 'LeftLowerLeg', it: 'Ginocchio sx' },
  { id: 'LeftFoot', it: 'Piede sx' },
];
const TORSO = ['Hips', 'Spine', 'Chest', 'UpperChest', 'Neck', 'Head'];
const POSE_NAMES: CoverPoseName[] = ['crouch', 'leanL', 'leanR'];

const _e = new THREE.Euler();
const _q = new THREE.Quaternion();
const _ax = new THREE.Vector3();
const _ay = new THREE.Vector3();
const _az = new THREE.Vector3();
const _pa = new THREE.Vector3();
const _pb = new THREE.Vector3();
const _pc = new THREE.Vector3();
const _pd = new THREE.Vector3();
const _qa = new THREE.Quaternion();
const _qb = new THREE.Quaternion();
const _qc = new THREE.Quaternion();

function axes(z: CoverZone) {
  _e.set(z.rx || 0, z.yaw || 0, z.rz || 0, 'YXZ');
  _q.setFromEuler(_e);
  _ax.set(1, 0, 0).applyQuaternion(_q);
  _ay.set(0, 1, 0).applyQuaternion(_q);
  _az.set(0, 0, 1).applyQuaternion(_q);
  return { rx: _ax.x, ry: _ax.y, rz: _ax.z, ux: _ay.x, uy: _ay.y, uz: _ay.z, nx: _az.x, ny: _az.y, nz: _az.z };
}
function poseMesh(z: CoverZone, obj: THREE.Object3D) {
  const a = axes(z);
  obj.position.set(z.x + a.ux * z.h * 0.5, z.y + a.uy * z.h * 0.5, z.z + a.uz * z.h * 0.5);
  obj.rotation.set(z.rx || 0, z.yaw || 0, z.rz || 0, 'YXZ');
  obj.scale.set(Math.max(0.05, z.w), Math.max(0.05, z.h), Math.max(0.05, z.d));
  const nose = obj.getObjectByName('nose');
  if (nose) nose.scale.set(1 / obj.scale.x, 1 / obj.scale.y, 1 / obj.scale.z);
  obj.visible = editorOn;
}
function inside(z: CoverZone, x: number, y: number, zz: number) {
  const a = axes(z);
  const cx = z.x + a.ux * z.h * 0.5, cy = z.y + a.uy * z.h * 0.5, cz = z.z + a.uz * z.h * 0.5;
  const dx = x - cx, dy = y - cy, dz = zz - cz;
  const lx = dx * a.rx + dy * a.ry + dz * a.rz;
  const ly = dx * a.ux + dy * a.uy + dz * a.uz;
  const lz = dx * a.nx + dy * a.ny + dz * a.nz;
  return Math.abs(lx) <= z.w * 0.5 + 0.04 && Math.abs(ly) <= z.h * 0.5 + 0.2 && Math.abs(lz) <= Math.max(0.05, z.d) * 0.5 + 0.04;
}
function localU(z: CoverZone, x: number, zz: number) {
  const a = axes(z);
  const cx = z.x + a.ux * z.h * 0.5, cz = z.z + a.uz * z.h * 0.5;
  const lx = (x - cx) * a.rx + (zz - cz) * a.rz;
  return (lx / Math.max(0.2, z.w)) + 0.5;
}

const meshes = new Map<string, THREE.Group>();
let root: THREE.Group | null = null;
let editorOn = false;
const slabMat = new THREE.MeshBasicMaterial({ color: 0x4aa3ff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
const edgeMat = new THREE.LineBasicMaterial({ color: 0xd6ecff });

function build(z: CoverZone) {
  if (!root) return;
  let obj = meshes.get(z.id);
  if (!obj) {
    obj = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), slabMat);
    box.name = 'cover';
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), edgeMat);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 5), new THREE.MeshBasicMaterial({ color: 0xffe08a, depthTest: false }));
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 0.55;
    nose.name = 'nose';
    obj.add(box, edges, nose);
    root.add(obj);
    meshes.set(z.id, obj);
  }
  poseMesh(z, obj);
}
export function initCovers(scene: THREE.Scene) {
  root = new THREE.Group();
  root.name = 'covers';
  scene.add(root);
  if (!level.covers) level.covers = [];
  if (!level.coverPoses) level.coverPoses = { hero: { crouch: {}, leanL: {}, leanR: {} }, raider: { crouch: {}, leanL: {}, leanR: {} } };
  for (const z of level.covers) build(z);
}
export function setCoverEditor(on: boolean) {
  editorOn = on;
  for (const m of meshes.values()) m.visible = on;
  if (!on) hidePose();
}
export function syncCover(z: CoverZone) { build(z); }
export function coverObject(z: CoverZone) { return meshes.get(z.id) ?? null; }
export function addCover(x: number, zz: number, yaw: number, w = 3.2, h = 2, d = 1.4): CoverZone {
  if (!level.covers) level.covers = [];
  const y = heightAt(x, zz);
  const z: CoverZone = {
    id: 'cv' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
    x: +x.toFixed(2), y: +y.toFixed(2), z: +zz.toFixed(2), yaw, rx: 0, rz: 0, w, h, d,
    leanL: true, leanR: true, rise: true,
  };
  level.covers.push(z);
  build(z);
  return z;
}
export function removeCover(z: CoverZone) {
  const i = level.covers?.indexOf(z) ?? -1;
  if (i >= 0) level.covers.splice(i, 1);
  const m = meshes.get(z.id);
  if (m) { m.removeFromParent(); meshes.delete(z.id); }
}
export function coverAt(x: number, y: number, z: number): CoverZone | null {
  for (const s of level.covers ?? []) {
    if (inside(s, x, y + 0.4, z) || inside(s, x, y + 1.2, z)) return s;
  }
  return null;
}

export interface Spot { kind: 'zone' | 'tree'; x: number; z: number; yaw: number; zone?: CoverZone; tree?: number }
const RAIDER_R = 0.35;

function treeSlot(i: number, px: number, pz: number): Spot | null {
  const t = trees[i];
  if (!t || !t.alive || !t.col?.active) return null;
  const dx = px - t.x, dz = pz - t.z;
  const L = Math.hypot(dx, dz) || 1;
  const ux = dx / L, uz = dz / L;
  const gap = (t.col.r || 0.4) + RAIDER_R + 0.25;
  return { kind: 'tree', x: t.x - ux * gap, z: t.z - uz * gap, yaw: Math.atan2(ux, uz), tree: i };
}
export function treePeek(i: number, px: number, pz: number, side: number): { x: number; z: number } | null {
  const slot = treeSlot(i, px, pz);
  const t = trees[i];
  if (!slot || !t) return null;
  const dx = px - t.x, dz = pz - t.z;
  const L = Math.hypot(dx, dz) || 1;
  const rx = dz / L, rz = -dx / L;
  const reach = (t.col.r || 0.4) + 0.75;
  return { x: slot.x + rx * side * reach, z: slot.z + rz * side * reach };
}
function zonePoint(z: CoverZone, u: number): Spot {
  const a = axes(z);
  const cx = z.x + a.ux * z.h * 0.5, cz = z.z + a.uz * z.h * 0.5;
  const lx = (u - 0.5) * z.w;
  return { kind: 'zone', x: cx + a.rx * lx, z: cz + a.rz * lx, yaw: Math.atan2(a.nx, a.nz), zone: z };
}
export function coverSpots(px: number, pz: number, allowTrees: boolean): Spot[] {
  const out: Spot[] = [];
  for (const z of level.covers ?? []) out.push(zonePoint(z, 0.5));
  if (allowTrees) {
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      if (!t.alive) continue;
      if (Math.hypot(t.x - px, t.z - pz) > 48) continue;
      const s = treeSlot(i, px, pz);
      if (s) out.push(s);
    }
  }
  return out;
}
export function nearestSpot(x: number, z: number, px: number, pz: number, skipTree = -1): Spot | null {
  let best: Spot | null = null, bd = 1e9;
  for (const s of coverSpots(px, pz, treeCoverOn())) {
    if (s.kind === 'tree' && s.tree === skipTree) continue;
    const d = Math.hypot(s.x - x, s.z - z);
    const side = Math.abs((s.x - px) * (z - pz) - (s.z - pz) * (x - px));
    const score = d + side * 0.02;
    if (score < bd) { bd = score; best = s; }
  }
  return best;
}
export function refreshSpot(kind: string, tree: number, zone: CoverZone | null, px: number, pz: number): Spot | null {
  if (kind === 'tree') return treeSlot(tree, px, pz);
  if (kind === 'zone' && zone) return zonePoint(zone, 0.5);
  return null;
}
export function spotBand(s: Spot, which: 'L' | 'R' | 'C'): Spot {
  if (s.kind !== 'zone' || !s.zone) return s;
  const u = which === 'L' ? 0.14 : which === 'R' ? 0.86 : 0.5;
  return zonePoint(s.zone, u);
}
export function pushOffTrunks(pos: { x: number; z: number }, radius = RAIDER_R) {
  if (!treeCoverOn()) return;
  for (const t of trees) {
    if (!t.alive || !t.col?.active) continue;
    const dx = pos.x - t.x, dz = pos.z - t.z;
    const d = Math.hypot(dx, dz) || 0.0001;
    const min = (t.col.r || 0.4) + radius;
    if (d < min) { pos.x += (dx / d) * (min - d); pos.z += (dz / d) * (min - d); }
  }
}

/** entry of a standing trunk along the segment, before the body at the end. null if the trunk is not in front. */
export function trunkHit(ax: number, az: number, bx: number, bz: number): { x: number; z: number; t: number } | null {
  const dx = bx - ax, dz = bz - az;
  const a = dx * dx + dz * dz;
  if (a < 1e-6) return null;
  let best = 1.05, hx = 0, hz = 0;
  for (const t of trees) {
    if (!t.alive || !t.col?.active) continue;
    const r = t.col.r || 0.4;
    const ox = ax - t.x, oz = az - t.z;
    const b = 2 * (ox * dx + oz * dz);
    const c = ox * ox + oz * oz - r * r;
    const disc = b * b - 4 * a * c;
    if (disc < 0) continue;
    const s = Math.sqrt(disc);
    const t0 = (-b - s) / (2 * a);
    if (t0 <= 0.02 || t0 >= 0.92 || t0 >= best) continue;
    best = t0; hx = ax + dx * t0; hz = az + dz * t0;
  }
  return best < 1 ? { x: hx, z: hz, t: best } : null;
}
export function trunkBlocks(ax: number, az: number, bx: number, bz: number) {
  return !!trunkHit(ax, az, bx, bz);
}

function solidAt(x: number, z: number) {
  for (const c of layers.rockCols) {
    if (!c.active) continue;
    if (Math.hypot(x - c.x, z - c.z) < c.r) return true;
  }
  for (const b of buildings) {
    if (b.name === 'cave') continue;
    if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) return true;
  }
  for (const w of level.walls) {
    if (w.deck) continue;
    const a = wallAxes(w);
    const rx = a.rx, rz = a.rz, nx = a.nx, nz = a.nz;
    const dx = x - w.x, dz = z - w.z;
    const lx = dx * rx + dz * rz;
    const lz = dx * nx + dz * nz;
    if (Math.abs(lx) <= w.w * 0.5 && Math.abs(lz) <= 0.45) return true;
  }
  return false;
}
/** cone is cut by rocks, walls and buildings. Trunks do not clip the cone; they only stop bullets. */
export function visionClear(ax: number, az: number, bx: number, bz: number) {
  const L = Math.hypot(bx - ax, bz - az);
  const n = Math.max(1, Math.ceil(L / 0.7));
  for (let s = 1; s < n; s++) {
    if (solidAt(ax + (bx - ax) * s / n, az + (bz - az) * s / n)) return false;
  }
  return true;
}
const CONE = 68 * Math.PI / 180;
export const VISION = 13;
export function inVision(x: number, z: number, heading: number, px: number, pz: number) {
  const dx = px - x, dz = pz - z;
  const d = Math.hypot(dx, dz);
  if (d > VISION || d < 0.25) return false;
  let a = Math.atan2(dx, dz) - heading;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  if (Math.abs(a) > CONE * 0.5) return false;
  return visionClear(x, z, px, pz);
}
export function visionReach(x: number, z: number, heading: number, ang: number) {
  const a = heading + ang;
  let reach = VISION;
  for (let d = 0.8; d <= VISION; d += 0.8) {
    const px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
    if (!visionClear(x, z, px, pz)) { reach = Math.max(0.4, d - 0.5); break; }
  }
  return { x: x + Math.sin(a) * reach, z: z + Math.cos(a) * reach };
}

let mouthCache: { x: number; z: number }[] = [];
let mouthAt = -1;
export function raidMouths(px: number, pz: number, t: number) {
  if (!navForbiddenAt('raider', px, pz)) { mouthCache = []; return mouthCache; }
  if (t - mouthAt > 0.45) { mouthAt = t; mouthCache = navMouths(px, pz, 22); }
  return mouthCache;
}
export function nearestHide(x: number, z: number) {
  let bx = x, bz = z, bd = 1e9;
  const consider = (sx: number, sz: number) => {
    const d = Math.hypot(sx - x, sz - z);
    if (d < bd) { bd = d; bx = sx; bz = sz; }
  };
  for (const s of level.shelters ?? []) consider(s.x, s.z);
  for (const s of level.covers ?? []) consider(s.x, s.z);
  if (bd > 80) { bx = x; bz = z; }
  return { x: bx, z: bz, far: bd };
}

function book(): CoverBook {
  if (!level.coverPoses) level.coverPoses = { hero: { crouch: {}, leanL: {}, leanR: {} }, raider: { crouch: {}, leanL: {}, leanR: {} } };
  return level.coverPoses;
}
function savedPose(who: 'hero' | 'raider', name: CoverPoseName): CoverPose {
  return book()[who][name] || {};
}
const _fq = new THREE.Quaternion();
const _eq = new THREE.Euler();
function fallback(name: CoverPoseName, bone: string, w: number, q: THREE.Quaternion) {
  let x = 0, y = 0, zz = 0;
  if (name === 'crouch') {
    if (bone === 'Hips') x = 0.42;
    else if (bone === 'Spine') x = 0.28;
    else if (bone === 'Chest') x = 0.12;
  } else {
    const s = name === 'leanL' ? 1 : -1;
    if (bone === 'Spine') zz = 0.38 * s;
    else if (bone === 'Chest') zz = 0.22 * s;
    else if (bone === 'Hips') y = 0.18 * s;
  }
  if (!x && !y && !zz) return;
  _eq.set(x, y, zz);
  const extra = new THREE.Quaternion().setFromEuler(_eq);
  const aim = q.clone().multiply(extra);
  q.slerp(aim, w);
}
/** upper body only. Legs stay on the clip. Arms stay on the saved weapon grip. */
export function applyCoverPose(model: THREE.Object3D, who: 'hero' | 'raider', name: CoverPoseName, w: number, moving: boolean) {
  if (w < 0.001) return;
  const pose = savedPose(who, name);
  const keys = Object.keys(pose);
  const use = moving ? TORSO.filter((n) => n !== 'Hips') : TORSO;
  for (const n of use) {
    const b = findBone(model, n);
    if (!b) continue;
    const src = pose[n];
    if (src) {
      _fq.set(src.q[0] || 0, src.q[1] || 0, src.q[2] || 0, src.q[3] ?? 1);
      b.quaternion.slerp(_fq, w);
      if (!moving && n === 'Hips' && src.p) b.position.lerp(_pd.set(src.p[0], src.p[1], src.p[2]), w);
    } else if (!keys.length) fallback(name, n, w, b.quaternion);
  }
}

let pw = 0;
let pname: CoverPoseName | null = null;
export function tickPlayerCover(model: THREE.Object3D, x: number, y: number, z: number, aiming: boolean, moving: boolean, dt: number) {
  const zone = coverAt(x, y, z);
  let want: CoverPoseName | null = null;
  if (zone) {
    if (!aiming) want = 'crouch';
    else {
      const u = localU(zone, x, z);
      if (u < 0.28 && zone.leanL !== false) want = 'leanL';
      else if (u > 0.72 && zone.leanR !== false) want = 'leanR';
      else if (u >= 0.28 && u <= 0.72 && zone.rise !== false) want = null;
      else want = 'crouch';
    }
  }
  if (want !== pname) { pname = want; }
  const target = want ? 1 : 0;
  const step = dt <= 0 ? 1 : dt / 0.18;
  pw += Math.max(-step, Math.min(step, target - pw));
  if (pw < 0.001 || !pname) return;
  applyCoverPose(model, 'hero', pname, pw, moving);
}

// ---------- static pose editor ----------
let poseScene: THREE.Scene | null = null;
let poseCam: THREE.Camera | null = null;
let poseDom: HTMLElement | null = null;
let boneTc: TransformControls | null = null;
const dummies: Partial<Record<'hero' | 'raider', THREE.Object3D>> = {};
const rests: Partial<Record<'hero' | 'raider', Record<string, { q: THREE.Quaternion; p?: THREE.Vector3 }>>> = {};
let who: 'hero' | 'raider' = 'hero';
let pose: CoverPoseName = 'crouch';
let boneId = 'Hips';
let ikFeet = true;
let shown = false;
let clipboard: CoverPose | null = null;
const markers = new THREE.Group();
const markerMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, depthTest: false });
const markerSel = new THREE.MeshBasicMaterial({ color: 0x7ec8ff, depthTest: false });
const pins: Record<string, THREE.Vector3> = { LeftFoot: new THREE.Vector3(), RightFoot: new THREE.Vector3() };
const pivot = new THREE.Object3D();
const grabP = new THREE.Vector3();
const grabQ = new THREE.Quaternion();
const _pt = new THREE.Vector2();

function dummyOf(name: 'hero' | 'raider') {
  let o = dummies[name];
  if (o) return o;
  o = spawnChar(name === 'hero' ? 'hero' : 'raider');
  o.name = 'cover-pose-' + name;
  o.visible = false;
  o.traverse((n) => { const m = n as THREE.Mesh; if (m.isMesh) m.frustumCulled = false; });
  poseScene?.add(o);
  dummies[name] = o;
  const rest: Record<string, { q: THREE.Quaternion; p?: THREE.Vector3 }> = {};
  for (const b of BONES) {
    const bone = findBone(o, b.id);
    if (!bone) continue;
    rest[b.id] = { q: bone.quaternion.clone(), p: b.id === 'Hips' ? bone.position.clone() : undefined };
  }
  rests[name] = rest;
  return o;
}
function activeDummy() { return shown ? dummies[who] ?? null : null; }

function pointBone(bone: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
  if (from.lengthSq() < 1e-8 || to.lengthSq() < 1e-8 || !bone.parent) return;
  _qa.setFromUnitVectors(_pb.copy(from).normalize(), _pc.copy(to).normalize());
  bone.parent.getWorldQuaternion(_qb);
  bone.getWorldQuaternion(_qc);
  _qc.premultiply(_qa);
  bone.quaternion.copy(_qb.invert()).multiply(_qc);
}
function ikChain(model: THREE.Object3D, upper: string, lower: string, end: string, target: THREE.Vector3, pole: THREE.Vector3) {
  const A = findBone(model, upper), B = findBone(model, lower), C = findBone(model, end);
  if (!A || !B || !C) return;
  model.updateMatrixWorld(true);
  A.getWorldPosition(_pa); B.getWorldPosition(_pb); C.getWorldPosition(_pc);
  const len1 = Math.max(0.05, _pa.distanceTo(_pb));
  const len2 = Math.max(0.05, _pb.distanceTo(_pc));
  _pd.copy(target);
  const span = _pa.distanceTo(_pd);
  const max = len1 + len2 - 0.001;
  const min = Math.abs(len1 - len2) + 0.001;
  if (span > max) _pd.sub(_pa).setLength(max).add(_pa);
  else if (span < min) _pd.sub(_pa).setLength(min).add(_pa);
  const dist = _pa.distanceTo(_pd);
  _ax.copy(_pd).sub(_pa).normalize();
  const cos = THREE.MathUtils.clamp((len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist), -1, 1);
  const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
  _ay.copy(pole);
  if (_ay.lengthSq() < 1e-6) _ay.set(0, 0, 1);
  _ay.addScaledVector(_ax, -_ay.dot(_ax));
  if (_ay.lengthSq() < 1e-6) _ay.set(0, 1, 0).addScaledVector(_ax, -_ax.y);
  _ay.normalize();
  _pb.copy(_pa).addScaledVector(_ax, cos * len1).addScaledVector(_ay, sin * len1);
  A.getWorldPosition(_pa); B.getWorldPosition(_pc);
  pointBone(A, _pc.sub(_pa), _pb.clone().sub(_pa));
  model.updateMatrixWorld(true);
  B.getWorldPosition(_pa); C.getWorldPosition(_pc);
  pointBone(B, _pc.sub(_pa), _pd.clone().sub(_pa));
}
function plantFeet(model: THREE.Object3D) {
  if (!ikFeet) return;
  model.updateMatrixWorld(true);
  const fwd = _ax.set(0, 0, 1).applyQuaternion(model.getWorldQuaternion(_qa));
  const up = _ay.set(0, 1, 0);
  for (const side of ['Left', 'Right'] as const) {
    const pin = pins[side + 'Foot'];
    const pole = _az.copy(fwd).addScaledVector(up, 0.15);
    ikChain(model, side + 'UpperLeg', side + 'LowerLeg', side + 'Foot', pin, pole);
  }
}
function capturePins(model: THREE.Object3D) {
  model.updateMatrixWorld(true);
  const gy = model.position.y;
  for (const side of ['Left', 'Right'] as const) {
    const b = findBone(model, side + 'Foot');
    if (!b) continue;
    b.getWorldPosition(pins[side + 'Foot']);
    pins[side + 'Foot'].y = gy;
  }
}
function writePose() {
  const model = activeDummy();
  if (!model) return;
  const dst: CoverPose = {};
  for (const b of BONES) {
    const bone = findBone(model, b.id);
    if (!bone) continue;
    const rec: { q: number[]; p?: number[] } = { q: [bone.quaternion.x, bone.quaternion.y, bone.quaternion.z, bone.quaternion.w] };
    if (b.id === 'Hips') rec.p = [bone.position.x, bone.position.y, bone.position.z];
    dst[b.id] = rec;
  }
  book()[who][pose] = dst;
}
function applyStored() {
  const model = activeDummy();
  if (!model) return;
  const rest = rests[who] || {};
  for (const b of BONES) {
    const bone = findBone(model, b.id);
    const r = rest[b.id];
    if (!bone || !r) continue;
    bone.quaternion.copy(r.q);
    if (r.p) bone.position.copy(r.p);
  }
  const src = savedPose(who, pose);
  for (const n of Object.keys(src)) {
    const bone = findBone(model, n);
    const s = src[n];
    if (!bone || !s) continue;
    bone.quaternion.set(s.q[0] || 0, s.q[1] || 0, s.q[2] || 0, s.q[3] ?? 1);
    if (n === 'Hips' && s.p) bone.position.set(s.p[0], s.p[1], s.p[2]);
  }
  capturePins(model);
  plantFeet(model);
  writePose();
}
function snapPivot() {
  const model = activeDummy();
  const bone = model && findBone(model, boneId);
  if (!bone) return;
  bone.getWorldPosition(pivot.position);
  bone.getWorldQuaternion(pivot.quaternion);
  grabP.copy(pivot.position);
  grabQ.copy(pivot.quaternion);
}
function onPivot() {
  const model = activeDummy();
  const bone = model && findBone(model, boneId);
  if (!model || !bone) return;
  const end = boneId === 'LeftHand' || boneId === 'RightHand' || boneId === 'LeftFoot' || boneId === 'RightFoot';
  if (pivot.userData.mode === 'translate') {
    const d = _pd.copy(pivot.position).sub(grabP);
    if (boneId === 'Hips') {
      bone.parent?.getWorldQuaternion(_qb);
      bone.position.add(d.applyQuaternion(_qb.invert()));
    } else if (end) {
      if (boneId.endsWith('Foot')) {
        pins[boneId].copy(pivot.position);
        pins[boneId].y = model.position.y;
        const side = boneId.startsWith('Left') ? 'Left' : 'Right';
        const pole = _ax.set(0, 0, 1).applyQuaternion(model.getWorldQuaternion(_qa));
        ikChain(model, side + 'UpperLeg', side + 'LowerLeg', side + 'Foot', pins[boneId], pole);
      } else {
        const side = boneId.startsWith('Left') ? 'Left' : 'Right';
        const pole = _ax.set(0, -0.3, -1).applyQuaternion(model.getWorldQuaternion(_qa));
        ikChain(model, side + 'UpperArm', side + 'LowerArm', side + 'Hand', pivot.position, pole);
      }
    }
  } else if (pivot.userData.mode !== 'scale') {
    _qa.copy(grabQ).invert().multiply(pivot.quaternion);
    if (bone.parent) {
      bone.parent.getWorldQuaternion(_qb);
      _qc.copy(_qb).invert().multiply(_qa).multiply(_qb);
      bone.quaternion.premultiply(_qc);
    }
  }
  grabP.copy(pivot.position);
  grabQ.copy(pivot.quaternion);
  if (ikFeet && boneId !== 'LeftFoot' && boneId !== 'RightFoot') plantFeet(model);
  writePose();
}
export function initCoverEditor(scene: THREE.Scene, camera: THREE.Camera, canvas: HTMLElement) {
  poseScene = scene; poseCam = camera; poseDom = canvas;
  scene.add(markers);
  scene.add(pivot);
  markers.visible = false;
  boneTc = new TransformControls(camera, canvas);
  boneTc.setSize(0.55);
  boneTc.addEventListener('objectChange', onPivot);
  scene.add(boneTc.getHelper());
  boneTc.getHelper().visible = false;
  for (const b of BONES) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), markerMat.clone());
    m.name = b.id;
    m.renderOrder = 20;
    m.frustumCulled = false;
    markers.add(m);
  }
}
export function setCoverGizmoMode(m: 'translate' | 'rotate' | 'scale') {
  pivot.userData.mode = m;
  boneTc?.setMode(m);
}
export function coverGizmoActive() {
  return !!(shown && boneTc && (boneTc.dragging || boneTc.axis));
}
export function coverBoneNow() { return boneId; }
/** True when this press is on the bone gizmo, so the volume gizmo and the camera stay put. */
export function coverClaimPointer(clientX: number, clientY: number, dom: HTMLElement): boolean {
  if (!shown || !boneTc || !poseCam) return false;
  const rect = dom.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return false;
  (boneTc.pointerHover as unknown as (p: THREE.Vector2) => void)(_pt.set(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1,
  ));
  return boneTc.axis !== null;
}
export function showCoverPose(at: THREE.Vector3, face: number) {
  shown = true;
  for (const k of ['hero', 'raider'] as const) {
    const o = dummyOf(k);
    o.visible = k === who;
    if (k === who) {
      o.position.set(at.x, heightAt(at.x, at.z), at.z);
      o.rotation.set(0, face, 0);
    }
  }
  markers.visible = true;
  applyStored();
  selectCoverBone(boneId);
}
export function hidePose() {
  shown = false;
  markers.visible = false;
  for (const o of Object.values(dummies)) if (o) o.visible = false;
  boneTc?.detach();
  if (boneTc) boneTc.getHelper().visible = false;
}
export function setCoverWho(next: 'hero' | 'raider', at: THREE.Vector3, face: number) {
  who = next;
  if (shown) showCoverPose(at, face);
}
export function setCoverPoseName(next: CoverPoseName, at: THREE.Vector3, face: number) {
  if (!POSE_NAMES.includes(next)) return;
  pose = next;
  if (shown) showCoverPose(at, face);
}
export function coverPoseName() { return pose; }
export function selectCoverBone(id: string) {
  if (!BONES.some((b) => b.id === id)) return;
  boneId = id;
  const end = id === 'Hips' || id.endsWith('Hand') || id.endsWith('Foot');
  setCoverGizmoMode(end ? 'translate' : 'rotate');
  const model = activeDummy();
  const bone = model && findBone(model, id);
  if (!bone || !boneTc) return;
  snapPivot();
  boneTc.attach(pivot);
  boneTc.getHelper().visible = true;
  paintMarkers();
}
export function copyCoverPose() {
  clipboard = JSON.parse(JSON.stringify(savedPose(who, pose)));
}
export function pasteCoverPose() {
  if (!clipboard) return false;
  book()[who][pose] = JSON.parse(JSON.stringify(clipboard));
  applyStored();
  return true;
}
export function resetCoverBone() {
  const model = activeDummy();
  const rest = rests[who]?.[boneId];
  const bone = model && findBone(model, boneId);
  if (!bone || !rest) return;
  bone.quaternion.copy(rest.q);
  if (rest.p) bone.position.copy(rest.p);
  if (ikFeet) { capturePins(model!); plantFeet(model!); }
  writePose();
  snapPivot();
}
export function setCoverIk(on: boolean) {
  ikFeet = on;
  const model = activeDummy();
  if (model && on) { capturePins(model); plantFeet(model); writePose(); }
}
export function coverIk() { return ikFeet; }
function paintMarkers() {
  const model = activeDummy();
  if (!model) return;
  model.updateMatrixWorld(true);
  for (const m of markers.children) {
    const bone = findBone(model, m.name);
    const mesh = m as THREE.Mesh;
    if (!bone) { mesh.visible = false; continue; }
    mesh.visible = true;
    bone.getWorldPosition(mesh.position);
    (mesh.material as THREE.MeshBasicMaterial).color.set(m.name === boneId ? 0x7ec8ff : 0xffe08a);
  }
}
export function stepCoverPose(x: number, z: number, hold = false) {
  if (!shown) return;
  const model = activeDummy();
  const dragging = hold || !!(boneTc && boneTc.dragging);
  if (model && !dragging) {
    const ny = heightAt(x, z);
    const dx = x - model.position.x, dy = ny - model.position.y, dz = z - model.position.z;
    if (dx * dx + dy * dy + dz * dz > 1e-6) {
      model.position.set(x, ny, z);
      pins.LeftFoot.x += dx; pins.LeftFoot.y = ny; pins.LeftFoot.z += dz;
      pins.RightFoot.x += dx; pins.RightFoot.y = ny; pins.RightFoot.z += dz;
      model.updateMatrixWorld(true);
      snapPivot();
    }
  }
  paintMarkers();
}
export function coverClick(cx: number, cy: number, camera: THREE.Camera, dom: HTMLElement) {
  if (!shown) return false;
  const rect = dom.getBoundingClientRect();
  if (rect.width < 1) return false;
  let best = '', bd = 18;
  const p = _pd;
  for (const m of markers.children) {
    if (!m.visible) continue;
    p.copy(m.position).project(camera);
    if (p.z > 1) continue;
    const sx = (p.x * 0.5 + 0.5) * rect.width + rect.left;
    const sy = (-p.y * 0.5 + 0.5) * rect.height + rect.top;
    const d = Math.hypot(sx - cx, sy - cy);
    if (d < bd) { bd = d; best = m.name; }
  }
  if (!best) return false;
  selectCoverBone(best);
  return true;
}
export function coverBoneLabel(id: string) {
  return BONES.find((b) => b.id === id)?.it ?? id;
}
