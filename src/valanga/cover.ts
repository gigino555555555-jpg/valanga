// Cover pockets for raiders, tree slots, and real hits on walls, rocks and trunks.
// No new poses: raiders stay on their eight clips. Volumes show only while F9 is open.
import * as THREE from 'three';
import { G } from './state';
import { level, type CoverZone } from './leveldata';
import { trees } from './world';
import { heightAt } from './terrain';
import { query, shotPoly, type Col } from './collide';
import { wallAxes, WALL_THICK } from './rockwall';

const TREE_KEY = 'valanga_tree_cover';
let treeOn = true;
try { treeOn = localStorage.getItem(TREE_KEY) !== '0'; } catch { /* private mode */ }

export function treeCoverOn() { return treeOn; }
export function setTreeCover(on: boolean) {
  treeOn = on;
  try { localStorage.setItem(TREE_KEY, on ? '1' : '0'); } catch { /* ignore */ }
}

const meshes = new Map<string, THREE.Group>();
const marks = new Map<string, THREE.Group>();
let root: THREE.Group | null = null;
let editorOn = false;

const slabMat = new THREE.MeshBasicMaterial({ color: 0x4aa0d8, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
const edgeMat = new THREE.LineBasicMaterial({ color: 0xd6ecff });
const faceMat = new THREE.MeshBasicMaterial({ color: 0xffd15a, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
const rightMat = new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide });
const leftMat = new THREE.MeshBasicMaterial({ color: 0x3ee0ff, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide });

const _e = new THREE.Euler();
const _q = new THREE.Quaternion();
const _ax = new THREE.Vector3();
const _ay = new THREE.Vector3();
const _az = new THREE.Vector3();

function axes(s: CoverZone) {
  _e.set(s.rx || 0, s.yaw || 0, s.rz || 0, 'YXZ');
  _q.setFromEuler(_e);
  _ax.set(1, 0, 0).applyQuaternion(_q);
  _ay.set(0, 1, 0).applyQuaternion(_q);
  _az.set(0, 0, 1).applyQuaternion(_q);
  return { rx: _ax.x, ry: _ax.y, rz: _ax.z, ux: _ay.x, uy: _ay.y, uz: _ay.z, nx: _az.x, ny: _az.y, nz: _az.z };
}

function sprite(text: string, color: string) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d')!;
  g.font = '700 34px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 8;
  g.strokeStyle = 'rgba(0,0,0,.75)';
  g.strokeText(text, 128, 34);
  g.fillStyle = color;
  g.fillText(text, 128, 34);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sp.scale.set(1.7, 0.42, 1);
  return sp;
}

function pose(s: CoverZone) {
  const obj = meshes.get(s.id);
  const mk = marks.get(s.id);
  if (!obj || !mk) return;
  const a = axes(s);
  obj.position.set(s.x + a.ux * s.h * 0.5, s.y + a.uy * s.h * 0.5, s.z + a.uz * s.h * 0.5);
  obj.rotation.set(s.rx || 0, s.yaw || 0, s.rz || 0, 'YXZ');
  obj.scale.set(Math.max(0.05, s.w), Math.max(0.05, s.h), Math.max(0.05, s.d));
  obj.visible = editorOn;
  mk.position.copy(obj.position);
  mk.rotation.copy(obj.rotation);
  mk.visible = editorOn;
  const front = mk.getObjectByName('front');
  const right = mk.getObjectByName('right');
  const left = mk.getObjectByName('left');
  if (front) front.position.set(0, 0, s.d * 0.5 + 0.45);
  if (right) right.position.set(s.w * 0.5 + 0.55, 0, 0);
  if (left) left.position.set(-s.w * 0.5 - 0.7, 0, 0);
}

function build(s: CoverZone) {
  if (!root) return;
  let obj = meshes.get(s.id);
  if (!obj) {
    obj = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), slabMat);
    box.name = 'cover';
    box.raycast = () => {};
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), edgeMat);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), faceMat);
    front.position.z = 0.502;
    const right = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), rightMat);
    right.position.x = 0.502; right.rotation.y = Math.PI / 2;
    const left = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), leftMat);
    left.position.x = -0.502; left.rotation.y = -Math.PI / 2;
    obj.add(box, edges, front, right, left);
    root.add(obj);
    meshes.set(s.id, obj);
    const mk = new THREE.Group();
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 8), new THREE.MeshBasicMaterial({ color: 0xffd15a }));
    nose.rotation.x = Math.PI / 2;
    const labF = sprite('DAVANTI', '#ffe08a');
    labF.position.set(0, 0.55, 0.15);
    const gF = new THREE.Group(); gF.name = 'front'; gF.add(nose, labF);
    const labR = sprite('DESTRA', '#ffb07a'); labR.name = 'right';
    const labL = sprite('SINISTRA', '#9aefff'); labL.name = 'left';
    mk.add(gF, labR, labL);
    root.add(mk);
    marks.set(s.id, mk);
  }
  pose(s);
}

export function initCovers(scene: THREE.Scene) {
  root = new THREE.Group();
  root.name = 'covers';
  scene.add(root);
  if (!level.covers) level.covers = [];
  for (const s of level.covers) build(s);
}
export function setCoverEditor(on: boolean) {
  editorOn = on;
  for (const m of meshes.values()) m.visible = on;
  for (const m of marks.values()) m.visible = on;
}
export function syncCover(s: CoverZone) { build(s); }
export function coverObject(s: CoverZone) { return meshes.get(s.id) ?? null; }

export function addCover(x: number, z: number, yaw: number, w: number, h: number, d: number): CoverZone {
  if (!level.covers) level.covers = [];
  const s: CoverZone = {
    id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
    x: +x.toFixed(2), y: 0, z: +z.toFixed(2), yaw, rx: 0, rz: 0, w, h, d,
  };
  level.covers.push(s);
  build(s);
  return s;
}
export function removeCover(s: CoverZone) {
  const i = level.covers?.indexOf(s) ?? -1;
  if (i >= 0) level.covers.splice(i, 1);
  meshes.get(s.id)?.removeFromParent();
  marks.get(s.id)?.removeFromParent();
  meshes.delete(s.id);
  marks.delete(s.id);
}

export interface ShotHit { x: number; y: number; z: number; t: number }

const _cols: Col[] = [];
const _seen = new Set<Col>();

function segAabb(ax: number, ay: number, az: number, bx: number, by: number, bz: number, minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  let t0 = 0, t1 = 1;
  const slab = (p: number, d: number, min: number, max: number) => {
    if (Math.abs(d) < 1e-8) return p >= min && p <= max;
    let a = (min - p) / d, b = (max - p) / d;
    if (a > b) { const s = a; a = b; b = s; }
    if (a > t0) t0 = a;
    if (b < t1) t1 = b;
    return t0 <= t1;
  };
  if (!slab(ax, dx, minX, maxX) || !slab(ay, dy, minY, maxY) || !slab(az, dz, minZ, maxZ)) return null;
  const t = t0 >= 0 ? t0 : t1;
  return t >= 0 && t <= 1 ? t : null;
}
function segCircle(ax: number, az: number, bx: number, bz: number, cx: number, cz: number, r: number) {
  const dx = bx - ax, dz = bz - az;
  const fx = ax - cx, fz = az - cz;
  const a = dx * dx + dz * dz || 1e-8;
  const b = 2 * (fx * dx + fz * dz);
  const c = fx * fx + fz * fz - r * r;
  let disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  disc = Math.sqrt(disc);
  let t = (-b - disc) / (2 * a);
  if (t < 0 || t > 1) t = (-b + disc) / (2 * a);
  if (t < 0 || t > 1) return null;
  return t;
}
function wallT(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  let best: number | null = null;
  for (const w of level.walls) {
    if (w.deck) continue;
    const a = wallAxes(w);
    const cx = w.x + a.ux * w.h * 0.5, cy = w.y + a.uy * w.h * 0.5, cz = w.z + a.uz * w.h * 0.5;
    const into = (x: number, y: number, z: number) => ({
      x: (x - cx) * a.rx + (y - cy) * a.ux + (z - cz) * a.nx,
      y: (x - cx) * a.ry + (y - cy) * a.uy + (z - cz) * a.ny,
      z: (x - cx) * a.rz + (y - cy) * a.uz + (z - cz) * a.nz,
    });
    const A = into(ax, ay, az), B = into(bx, by, bz);
    const hx = w.w * 0.5, hy = w.h * 0.5, hz = Math.max(WALL_THICK * 0.5, 0.2);
    const t = segAabb(A.x, A.y, A.z, B.x, B.y, B.z, -hx, -hy, -hz, hx, hy, hz);
    if (t != null && (best == null || t < best)) best = t;
  }
  return best;
}
function cylTop(c: Col) {
  if (c.kind !== 'c') return 1.4;
  if (c.tag === 'tree') return 10;
  if (c.tag === 'rock') return Math.max(1.3, c.r * 2.2);
  return 1.7;
}

/** first solid between the two points. t is 0 at the start and 1 at the end. */
export function clipShot(ax: number, ay: number, az: number, bx: number, by: number, bz: number, tMin = 0.05, tMax = 0.93): ShotHit | null {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const len = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(len / 0.85));
  _seen.clear();
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    query(ax + dx * t, az + dz * t, 1.35, _cols);
    for (const c of _cols) if (c.active) _seen.add(c);
  }
  let best: number | null = null;
  for (const c of _seen) {
    if (c.kind === 'c') {
      if (c.tag === 'fire' || c.r < 0.18) continue;
      if (c.tag === 'tree') {
        const ref = c.ref as { alive?: boolean } | undefined;
        if (ref && ref.alive === false) continue;
      }
      const t = segCircle(ax, az, bx, bz, c.x, c.z, c.r);
      if (t == null) continue;
      const y = ay + dy * t;
      const gy = heightAt(c.x, c.z);
      if (y < gy - 0.25 || y > gy + cylTop(c)) continue;
      if (best == null || t < best) best = t;
    } else if (c.kind === 'b') {
      const gy = heightAt((c.minX + c.maxX) * 0.5, (c.minZ + c.maxZ) * 0.5);
      const minY = c.maxY > 40 ? gy - 2 : gy - 0.4;
      const t = segAabb(ax, ay, az, bx, by, bz, c.minX, minY, c.minZ, c.maxX, c.maxY, c.maxZ);
      if (t != null && (best == null || t < best)) best = t;
    } else {
      const t = shotPoly(c, ax, ay, az, bx, by, bz);
      if (t != null && (best == null || t < best)) best = t;
    }
  }
  const ridge = Math.max(4, Math.ceil(len / 0.9));
  for (let s = 1; s < ridge; s++) {
    const t = s / ridge;
    const y = ay + dy * t;
    if (heightAt(ax + dx * t, az + dz * t) > y + 0.55 && (best == null || t < best)) best = t;
  }
  const slab = wallT(ax, ay, az, bx, by, bz);
  if (slab != null && (best == null || slab < best)) best = slab;
  if (best == null) return null;
  const span = Math.max(len, 0.01);
  const nearM = best <= 0.0008 ? 0 : Math.min(0.12, tMin * span);
  const farM = tMax >= 0.995 ? Math.min(0.05, span * 0.02) : Math.min(0.28, Math.max(0.12, (1 - tMax) * span));
  const dist = best * span;
  if (dist < nearM || dist > span - farM) return null;
  return { x: ax + dx * best, y: ay + dy * best, z: az + dz * best, t: best };
}

export function losClear(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  return !clipShot(ax, ay, az, bx, by, bz, 0.04, 0.96);
}

/** how far a vision ray travels before a wall, rock or trunk. */
export function visionReach(x: number, y: number, z: number, dx: number, dz: number, reach: number) {
  const hit = clipShot(x, y, z, x + dx * reach, y, z + dz * reach, 0.02, 1);
  return hit ? Math.max(0.35, hit.t * reach) : reach;
}

export function bulletImpact(x: number, y: number, z: number) {
  for (let i = 0; i < 7; i++) G.smoke.emit({
    x, y, z,
    vx: (Math.random() - 0.5) * 2.2,
    vy: 0.4 + Math.random() * 1.6,
    vz: (Math.random() - 0.5) * 2.2,
    grav: 5,
    max: 0.45,
    s0: 0.06, s1: 0.28,
    r: 0.85, g: 0.82, b: 0.75, a: 0.7, drag: 1.4,
  });
  for (let i = 0; i < 5; i++) G.add.emit({
    x, y, z,
    vx: (Math.random() - 0.5) * 3,
    vy: Math.random() * 2,
    vz: (Math.random() - 0.5) * 3,
    max: 0.12, s0: 0.35, s1: 0.05,
    r: 1, g: 0.75, b: 0.35, a: 1, drag: 3,
  });
}

export function pushOffTrunks(p: { x: number; z: number }, radius = 0.35) {
  for (const t of trees) {
    if (!t.alive || !t.col?.active) continue;
    const dx = p.x - t.x, dz = p.z - t.z;
    const need = t.col.r + radius;
    const d = Math.hypot(dx, dz);
    if (d >= need) continue;
    if (d > 1e-4) { p.x = t.x + (dx / d) * (need + 0.02); p.z = t.z + (dz / d) * (need + 0.02); }
    else { p.x = t.x + need + 0.02; }
  }
}

export interface CoverSpot {
  id: string;
  x: number; z: number;
  lx: number; lz: number;
  rx: number; rz: number;
  /** the way the cover faces, on the ground */
  fx: number; fz: number;
  d: number;
}

function spotOf(id: string, x: number, z: number, lx: number, lz: number, rx2: number, rz2: number, fx: number, fz: number, rx: number, rz: number): CoverSpot {
  const fl = Math.hypot(fx, fz) || 1;
  return { id, x, z, lx, lz, rx: rx2, rz: rz2, fx: fx / fl, fz: fz / fl, d: Math.hypot(x - rx, z - rz) };
}

/** the player has to be in front of the cover, not behind it or too far to the side */
export function coverFaces(s: CoverSpot, px: number, pz: number) {
  const dx = px - s.x, dz = pz - s.z;
  const l = Math.hypot(dx, dz) || 1;
  return s.fx * (dx / l) + s.fz * (dz / l) >= 0.35;
}

/** the thing in front of the pocket has to stop a shot. An open flank is not cover. */
function blocksShot(s: CoverSpot, px: number, pz: number) {
  const eye = heightAt(s.x, s.z) + 1.45;
  const py = heightAt(px, pz) + 1.15;
  return !losClear(s.x, eye, s.z, px, py, pz);
}

function usable(s: CoverSpot, px: number, pz: number) {
  return coverFaces(s, px, pz) && blocksShot(s, px, pz);
}

/** pockets and, if the option is on, the safe side of every standing trunk. */
export function bestCover(rx: number, rz: number, px: number, pz: number): CoverSpot | null {
  let best: CoverSpot | null = null;
  const consider = (s: CoverSpot) => {
    if (s.d > 42 || !usable(s, px, pz)) return;
    if (!best || s.d < best.d) best = s;
  };
  for (const z of level.covers ?? []) {
    const a = axes(z);
    const x = z.x - a.nx * z.d * 0.22;
    const zz = z.z - a.nz * z.d * 0.22;
    const side = Math.min(z.w * 0.38, z.w * 0.5 - 0.25);
    consider(spotOf(z.id, x, zz, x + a.rx * side, zz + a.rz * side, x - a.rx * side, zz - a.rz * side, a.nx, a.nz, rx, rz));
  }
  if (treeOn) {
    for (const t of trees) {
      if (!t.alive || !t.col?.active) continue;
      const dx = px - t.x, dz = pz - t.z;
      const len = Math.hypot(dx, dz) || 1;
      const dirx = dx / len, dirz = dz / len;
      const gap = t.col.r + 0.35 + 0.25;
      const x = t.x - dirx * gap, zz = t.z - dirz * gap;
      const pxr = -dirz, pzr = dirx;
      const side = Math.max(0.45, t.col.r);
      consider(spotOf('tree:' + t.x.toFixed(1) + ':' + t.z.toFixed(1), x, zz, x + pxr * side, zz + pzr * side, x - pxr * side, zz - pzr * side, dirx, dirz, rx, rz));
    }
  }
  return best;
}

export function secondCover(rx: number, rz: number, px: number, pz: number, skip: string | undefined): CoverSpot | null {
  const all: CoverSpot[] = [];
  for (const z of level.covers ?? []) {
    const a = axes(z);
    const x = z.x - a.nx * z.d * 0.22;
    const zz = z.z - a.nz * z.d * 0.22;
    const s = spotOf(z.id, x, zz, x, zz, x, zz, a.nx, a.nz, rx, rz);
    if (s.d <= 42 && usable(s, px, pz)) all.push(s);
  }
  if (treeOn) {
    for (const t of trees) {
      if (!t.alive || !t.col?.active) continue;
      const dx = px - t.x, dz = pz - t.z, len = Math.hypot(dx, dz) || 1;
      const x = t.x - (dx / len) * (t.col.r + 0.6), zz = t.z - (dz / len) * (t.col.r + 0.6);
      const s = spotOf('tree:' + t.x.toFixed(1) + ':' + t.z.toFixed(1), x, zz, x, zz, x, zz, dx / len, dz / len, rx, rz);
      if (s.d <= 42 && usable(s, px, pz)) all.push(s);
    }
  }
  all.sort((a, b) => a.d - b.d);
  return all.find((s) => s.id !== skip) ?? null;
}

/** a legal pocket that is closer to the player than the one already held, so an axe raider can bound in */
export function advanceCover(rx: number, rz: number, px: number, pz: number, cur: CoverSpot): CoverSpot | null {
  const curP = Math.hypot(cur.x - px, cur.z - pz);
  let best: CoverSpot | null = null;
  let bestP = curP - 1.15;
  const consider = (s: CoverSpot) => {
    if (s.id === cur.id || s.d > 34 || !usable(s, px, pz)) return;
    const pd = Math.hypot(s.x - px, s.z - pz);
    if (pd < bestP) { bestP = pd; best = s; }
  };
  for (const z of level.covers ?? []) {
    const a = axes(z);
    const x = z.x - a.nx * z.d * 0.22;
    const zz = z.z - a.nz * z.d * 0.22;
    const side = Math.min(z.w * 0.38, z.w * 0.5 - 0.25);
    consider(spotOf(z.id, x, zz, x + a.rx * side, zz + a.rz * side, x - a.rx * side, zz - a.rz * side, a.nx, a.nz, rx, rz));
  }
  if (treeOn) {
    for (const t of trees) {
      if (!t.alive || !t.col?.active) continue;
      const dx = px - t.x, dz = pz - t.z;
      const len = Math.hypot(dx, dz) || 1;
      const dirx = dx / len, dirz = dz / len;
      const gap = t.col.r + 0.6;
      const x = t.x - dirx * gap, zz = t.z - dirz * gap;
      const pxr = -dirz, pzr = dirx;
      const side = Math.max(0.45, t.col.r);
      consider(spotOf('tree:' + t.x.toFixed(1) + ':' + t.z.toFixed(1), x, zz, x + pxr * side, zz + pzr * side, x - pxr * side, zz - pzr * side, dirx, dirz, rx, rz));
    }
  }
  return best;
}

export function atSpot(x: number, z: number, s: CoverSpot, rad = 0.85) {
  return Math.hypot(x - s.x, z - s.z) <= rad;
}

/** a side step that can see the player, or null if both edges are blind. */
export function peekSide(s: CoverSpot, px: number, py: number, pz: number, eye: number) {
  const left = losClear(s.lx, eye, s.lz, px, py, pz);
  const right = losClear(s.rx, eye, s.rz, px, py, pz);
  if (left && !right) return { x: s.lx, z: s.lz };
  if (right && !left) return { x: s.rx, z: s.rz };
  if (left && right) return Math.hypot(s.lx - px, s.lz - pz) < Math.hypot(s.rx - px, s.rz - pz) ? { x: s.rx, z: s.rz } : { x: s.lx, z: s.lz };
  return null;
}
