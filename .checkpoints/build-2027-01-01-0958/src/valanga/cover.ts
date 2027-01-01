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
function wallT(ax: number, ay: number, az: number, bx: number, by: number, bz: number, minRise = 0) {
  let best: number | null = null;
  for (const w of level.walls) {
    if (w.deck) continue;
    if (minRise > 0 && w.h < minRise) continue;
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
/** how far the solid rises above the snow. Rocks use their real radius, not the tall vision cylinder. */
function colRise(c: Col) {
  if (c.kind === 'b') {
    if (c.maxY > 40) return 99;
    return c.maxY - heightAt((c.minX + c.maxX) * 0.5, (c.minZ + c.maxZ) * 0.5);
  }
  if (c.kind === 'p') return c.y1 - heightAt((c.minX + c.maxX) * 0.5, (c.minZ + c.maxZ) * 0.5);
  if (c.tag === 'tree') return 10;
  if (c.tag === 'rock') return Math.max(0.2, c.r * 1.15);
  if (c.tag === 'wolf' || c.tag === 'fire') return 0;
  return 2.4;
}

/** first solid between the two points. t is 0 at the start and 1 at the end. ground=false skips snow ridges so an aim beam is not eaten by the slope.
 *  minRise drops anything shorter than that above the snow (fallen logs, stumps, low stones) so a chest-high shot passes over them. */
export function clipShot(ax: number, ay: number, az: number, bx: number, by: number, bz: number, tMin = 0.05, tMax = 0.93, ground = true, minRise = 0): ShotHit | null {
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
    if (minRise > 0 && colRise(c) < minRise) continue;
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
      const top = minRise > 0 && c.tag === 'rock' ? colRise(c) : cylTop(c);
      if (y < gy - 0.25 || y > gy + top) continue;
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
  if (ground) for (let s = 1; s < ridge; s++) {
    const t = s / ridge;
    const y = ay + dy * t;
    if (heightAt(ax + dx * t, az + dz * t) > y + 0.55 && (best == null || t < best)) best = t;
  }
  const slab = wallT(ax, ay, az, bx, by, bz, minRise);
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
/** vision only: a prop taller than a metre hides the player. Anything shorter does not. */
export function visionClear(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  return !clipShot(ax, ay, az, bx, by, bz, 0.04, 0.96, true, 1.01);
}

/** how far a vision ray travels before a wall, rock or trunk. */
export function visionReach(x: number, y: number, z: number, dx: number, dz: number, reach: number) {
  const hit = clipShot(x, y, z, x + dx * reach, y, z + dz * reach, 0.02, 1);
  return hit ? Math.max(0.35, hit.t * reach) : reach;
}

function hitKind(x: number, y: number, z: number): 'snow' | 'stone' | 'metal' {
  query(x, z, 1.15, _cols);
  for (const c of _cols) {
    const tag = (c.tag || '').toLowerCase();
    if (/metal|scrap|iron|barrel|lamiera/.test(tag)) return 'metal';
  }
  if (y <= heightAt(x, z) + 0.42) return 'snow';
  return 'stone';
}

/** dust, chips or a snow puff. Body hits stay on the blood already spawned by the shot. */
export function bulletImpact(x: number, y: number, z: number, kind?: 'snow' | 'stone' | 'metal' | 'body') {
  const k = kind ?? hitKind(x, y, z);
  if (k === 'body') return;
  if (k === 'snow') {
    for (let i = 0; i < 8; i++) G.smoke.emit({
      x, y, z,
      vx: (Math.random() - 0.5) * 1.1,
      vy: 0.35 + Math.random() * 0.9,
      vz: (Math.random() - 0.5) * 1.1,
      grav: 2.2,
      max: 0.55,
      s0: 0.08, s1: 0.42,
      r: 0.94, g: 0.96, b: 1, a: 0.55, drag: 1.6,
    });
    return;
  }
  const metal = k === 'metal';
  for (let i = 0; i < (metal ? 4 : 7); i++) G.smoke.emit({
    x, y, z,
    vx: (Math.random() - 0.5) * 1.6,
    vy: 0.25 + Math.random() * 1.1,
    vz: (Math.random() - 0.5) * 1.6,
    grav: 4,
    max: 0.4,
    s0: 0.05, s1: metal ? 0.16 : 0.26,
    r: metal ? 0.72 : 0.62, g: metal ? 0.7 : 0.58, b: metal ? 0.64 : 0.52, a: 0.65, drag: 1.5,
  });
  for (let i = 0; i < (metal ? 6 : 3); i++) G.add.emit({
    x, y, z,
    vx: (Math.random() - 0.5) * (metal ? 4.5 : 2.4),
    vy: Math.random() * (metal ? 2.4 : 1.4),
    vz: (Math.random() - 0.5) * (metal ? 4.5 : 2.4),
    max: metal ? 0.09 : 0.14, s0: metal ? 0.22 : 0.16, s1: 0.03,
    r: metal ? 1 : 0.75, g: metal ? 0.82 : 0.7, b: metal ? 0.45 : 0.55, a: 1, drag: 3,
  });
}

const TRACER_N = 12;
const tracers: { line: THREE.Line; life: number }[] = [];
/** a thin streak from the muzzle to the real hit. Recycled, never left in the scene. */
export function shotTracer(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  if (!G.scene) return;
  let slot = tracers.find((t) => t.life <= 0);
  if (!slot) {
    if (tracers.length >= TRACER_N) slot = tracers[0];
    else {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const mat = new THREE.LineBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.9, depthWrite: false });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      line.renderOrder = 6;
      G.scene.add(line);
      slot = { line, life: 0 };
      tracers.push(slot);
    }
  }
  const pos = slot.line.geometry.getAttribute('position') as THREE.BufferAttribute;
  pos.setXYZ(0, x0, y0, z0);
  pos.setXYZ(1, x1, y1, z1);
  pos.needsUpdate = true;
  slot.line.geometry.computeBoundingSphere();
  slot.line.visible = true;
  (slot.line.material as THREE.LineBasicMaterial).opacity = 0.9;
  slot.life = 0.065;
}
export function updateTracers(dt: number) {
  for (const t of tracers) {
    if (t.life <= 0) continue;
    t.life -= dt;
    const m = t.line.material as THREE.LineBasicMaterial;
    m.opacity = Math.max(0, t.life / 0.065) * 0.9;
    if (t.life <= 0) t.line.visible = false;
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

const _push: Col[] = [];
export function pushOffTrunks(p: { x: number; z: number }, radius = 0.35) {
  query(p.x, p.z, radius + 1.4, _push);
  for (const c of _push) {
    if (c.kind !== 'c' || c.tag !== 'tree' || !c.active) continue;
    const dx = p.x - c.x, dz = p.z - c.z;
    const need = c.r + radius;
    const d = Math.hypot(dx, dz);
    if (d >= need) continue;
    if (d > 1e-4) { p.x = c.x + (dx / d) * (need + 0.02); p.z = c.z + (dz / d) * (need + 0.02); }
    else { p.x = c.x + need + 0.02; }
  }
}

/** pockets and, if the option is on, the safe side of nearby trunks. Rays only on the closest few. */
function gatherSpots(rx: number, rz: number, px: number, pz: number, sides: boolean): CoverSpot[] {
  const out: CoverSpot[] = [];
  for (const z of level.covers ?? []) {
    const a = axes(z);
    const x = z.x - a.nx * z.d * 0.22;
    const zz = z.z - a.nz * z.d * 0.22;
    const side = sides ? Math.min(z.w * 0.38, z.w * 0.5 - 0.25) : 0;
    const s = spotOf(z.id, x, zz, x + a.rx * side, zz + a.rz * side, x - a.rx * side, zz - a.rz * side, a.nx, a.nz, rx, rz);
    if (s.d <= 42) out.push(s);
  }
  if (treeOn) {
    const toX = px - rx, toZ = pz - rz;
    for (const t of trees) {
      if (!t.alive || !t.col?.active) continue;
      const ddx = t.x - rx, ddz = t.z - rz;
      if (ddx * ddx + ddz * ddz > 42 * 42) continue;
      if (ddx * toX + ddz * toZ < 0) continue;
      const dx = px - t.x, dz = pz - t.z;
      const len = Math.hypot(dx, dz) || 1;
      const dirx = dx / len, dirz = dz / len;
      const gap = t.col.r + 0.6;
      const x = t.x - dirx * gap, zz = t.z - dirz * gap;
      const pxr = -dirz, pzr = dirx;
      const side = sides ? Math.max(0.45, t.col.r) : 0;
      out.push(spotOf('tree:' + t.x.toFixed(1) + ':' + t.z.toFixed(1), x, zz, x + pxr * side, zz + pzr * side, x - pxr * side, zz - pzr * side, dirx, dirz, rx, rz));
    }
  }
  out.sort((a, b) => a.d - b.d);
  return out;
}

/** the nearest pocket that actually stops a shot. At most a handful of rays. */
function firstBlocked(spots: CoverSpot[], px: number, pz: number, skip?: string, maxRays = 6): CoverSpot | null {
  let rays = 0;
  for (const s of spots) {
    if (skip && s.id === skip) continue;
    if (!coverFaces(s, px, pz)) continue;
    if (rays >= maxRays) break;
    rays++;
    if (blocksShot(s, px, pz)) return s;
  }
  return null;
}

export function bestCover(rx: number, rz: number, px: number, pz: number): CoverSpot | null {
  return firstBlocked(gatherSpots(rx, rz, px, pz, true), px, pz);
}

export function secondCover(rx: number, rz: number, px: number, pz: number, skip: string | undefined): CoverSpot | null {
  return firstBlocked(gatherSpots(rx, rz, px, pz, false), px, pz, skip);
}

/** a legal pocket that is closer to the player than the one already held, so an axe raider can bound in */
export function advanceCover(rx: number, rz: number, px: number, pz: number, cur: CoverSpot): CoverSpot | null {
  const curP = Math.hypot(cur.x - px, cur.z - pz);
  const spots = gatherSpots(rx, rz, px, pz, true);
  let rays = 0;
  let best: CoverSpot | null = null;
  let bestP = curP - 1.15;
  for (const s of spots) {
    if (s.id === cur.id || s.d > 34 || !coverFaces(s, px, pz)) continue;
    const pd = Math.hypot(s.x - px, s.z - pz);
    if (pd >= bestP) continue;
    if (rays >= 6) break;
    rays++;
    if (!blocksShot(s, px, pz)) continue;
    best = s;
    bestP = pd;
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
