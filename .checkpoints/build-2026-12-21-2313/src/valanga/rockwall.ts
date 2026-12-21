// Vertical climb walls. A flat rectangle, rock texture darker in the middle.
// The sculpted mountains are not climbable: only these faces are.
import * as THREE from 'three';
import { level, type RockWall } from './leveldata';
import { heightAt, tex, placeGround } from './terrain';

export const WALL_THICK = 0.42;
export type { RockWall };

const meshes = new Map<string, THREE.Mesh>();
let root: THREE.Group | null = null;

const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0 });
rockMat.map = tex('assets/materials/userrock/color.jpg', true, true);
rockMat.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec2 aCenter;\nvarying vec2 vCenter;')
    .replace('#include <uv_vertex>', '#include <uv_vertex>\nvCenter = aCenter;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vCenter;')
    .replace('#include <map_fragment>', `#include <map_fragment>
      float dx = abs(vCenter.x - 0.5);
      float dy = abs(vCenter.y - 0.5);
      float edge = smoothstep(0.05, 0.46, max(dx, dy));
      diffuseColor.rgb *= mix(0.38, 1.0, edge);
    `);
};
rockMat.customProgramCacheKey = () => 'rockwall-dark';

export interface WallAxes {
  rx: number; ry: number; rz: number;
  ux: number; uy: number; uz: number;
  nx: number; ny: number; nz: number;
}

const _e = new THREE.Euler();
const _wq = new THREE.Quaternion();
const _ax = new THREE.Vector3();
const _ay = new THREE.Vector3();
const _az = new THREE.Vector3();

/** local X (width), Y (up the face), Z (front). Numbers are copied, safe to keep. */
export function wallAxes(w: RockWall): WallAxes {
  _e.set(w.rx || 0, w.yaw || 0, w.rz || 0, 'YXZ');
  _wq.setFromEuler(_e);
  _ax.set(1, 0, 0).applyQuaternion(_wq);
  _ay.set(0, 1, 0).applyQuaternion(_wq);
  _az.set(0, 0, 1).applyQuaternion(_wq);
  return {
    rx: _ax.x, ry: _ax.y, rz: _ax.z,
    ux: _ay.x, uy: _ay.y, uz: _ay.z,
    nx: _az.x, ny: _az.y, nz: _az.z,
  };
}

export interface FaceHit { wall: RockWall; nx: number; ny: number; nz: number; u: number; v: number; dist: number; mesh?: THREE.Object3D | null }

/** nearest outside face of a rock wall, or null. Floors and ceilings are not climbed. */
export function faceNear(px: number, py: number, pz: number, reach: number): FaceHit | null {
  let best: FaceHit | null = null;
  for (const w of level.walls) {
    const a = wallAxes(w);
    const dx = px - w.x, dy = py - w.y, dz = pz - w.z;
    const lx = dx * a.rx + dy * a.ry + dz * a.rz;
    const ly = dx * a.ux + dy * a.uy + dz * a.uz;
    const lz = dx * a.nx + dy * a.ny + dz * a.nz;
    if (Math.abs(lx) > w.w * 0.5 + 0.4) continue;
    if (ly < -0.35 || ly > w.h + 0.45) continue;
    if (w.deck) continue;
    const side = lz >= 0 ? 1 : -1;
    const dist = Math.abs(lz) - WALL_THICK * 0.5;
    if (dist > reach || dist < -0.35) continue;
    const ny = a.ny * side;
    if (ny > 0.72 || ny < -0.35) continue;
    const hit: FaceHit = { wall: w, nx: a.nx * side, ny, nz: a.nz * side, u: lx, v: ly, dist };
    if (!best || dist < best.dist) best = hit;
  }
  return best;
}

/** at the top lip of a climbable wall, so the player can climb down. Not while standing on a support deck. */
export function crestNear(x: number, y: number, z: number): FaceHit | null {
  const slab = deckAt(x, z);
  if (slab !== null && slab <= y + 0.55 && y - slab < 1.2) return null;
  let best: FaceHit | null = null;
  for (const w of level.walls) {
    if (w.deck) continue;
    const a = wallAxes(w);
    for (const side of [1, -1]) {
      const ny = a.ny * side;
      if (ny > 0.72 || ny < -0.35) continue;
      const nx = a.nx * side, nz = a.nz * side;
      const topx = w.x + a.ux * w.h + nx * WALL_THICK * 0.5;
      const topy = w.y + a.uy * w.h + ny * WALL_THICK * 0.5;
      const topz = w.z + a.uz * w.h + nz * WALL_THICK * 0.5;
      const dx = x - topx, dy = y - topy, dz = z - topz;
      const along = dx * a.rx + dy * a.ry + dz * a.rz;
      if (Math.abs(along) > w.w * 0.5 + 0.7) continue;
      const out = dx * nx + dy * ny + dz * nz;
      if (out < -0.35 || out > 1.15) continue;
      if (dy > 1.2 || dy < -0.85) continue;
      const dist = Math.hypot(along, out, dy);
      if (best && dist >= best.dist) continue;
      best = { wall: w, nx, ny, nz, u: along, v: Math.max(0.45, w.h - 0.4), dist, mesh: meshFor(w) };
    }
  }
  return best;
}

/** near the top of a climbable wall, from either side. Prefer the wall the player last climbed. */
export function lipFace(x: number, y: number, z: number, preferId = '', pnx = 0, pny = 0, pnz = 0): FaceHit | null {
  let preferred: FaceHit | null = null;
  let preferredD = 1e9;
  let best: FaceHit | null = null;
  let bestD = 1e9;
  for (const w of level.walls) {
    if (w.deck) continue;
    const a = wallAxes(w);
    for (const side of [1, -1]) {
      const ny = a.ny * side;
      if (ny > 0.72 || ny < -0.35) continue;
      const nx = a.nx * side, nz = a.nz * side;
      const topx = w.x + a.ux * w.h + nx * WALL_THICK * 0.5;
      const topy = w.y + a.uy * w.h + ny * WALL_THICK * 0.5;
      const topz = w.z + a.uz * w.h + nz * WALL_THICK * 0.5;
      const dx = x - topx, dy = y - topy, dz = z - topz;
      const along = dx * a.rx + dy * a.ry + dz * a.rz;
      if (Math.abs(along) > w.w * 0.5 + 0.8) continue;
      const ex = dx - a.rx * along, ey = dy - a.ry * along, ez = dz - a.rz * along;
      const dist = Math.hypot(ex, ey, ez);
      if (dist > 2.6 || Math.abs(dy) > 2.3) continue;
      const hit: FaceHit = {
        wall: w, nx, ny, nz, u: along, v: Math.max(0.45, w.h - 0.45), dist, mesh: meshFor(w),
      };
      const remembered = !!preferId && w.id === preferId && (pnx * nx + pny * ny + pnz * nz) > 0.4;
      if (remembered && dist < preferredD) { preferred = hit; preferredD = dist; }
      if (dist < bestD) { best = hit; bestD = dist; }
    }
  }
  return preferred ?? best;
}

/** keep a walking body from passing through a wall. Skipped while climbing. */
export function pushOutOfWalls(x: number, z: number, y: number, radius = 0.36) {
  const cy = y + 0.9;
  for (let pass = 0; pass < 2; pass++) {
    for (const w of level.walls) {
      if (w.deck) continue;
      const a = wallAxes(w);
      const dx = x - w.x, dy = cy - w.y, dz = z - w.z;
      const lx = dx * a.rx + dy * a.ry + dz * a.rz;
      const ly = dx * a.ux + dy * a.uy + dz * a.uz;
      const lz = dx * a.nx + dy * a.ny + dz * a.nz;
      const hx = w.w * 0.5, hy = w.h * 0.5, hz = WALL_THICK * 0.5;
      const lyC = ly - hy;
      if (Math.abs(lx) > hx + radius || Math.abs(lz) > hz + radius) continue;
      if (lyC > hy + 0.2 || lyC < -hy - 0.45) continue;
      if (ly >= w.h - 0.08 && Math.abs(lx) <= hx + 0.2 && Math.abs(lz) <= hz + 0.22) continue;
      const penX = hx + radius - Math.abs(lx);
      const penZ = hz + radius - Math.abs(lz);
      if (penZ <= penX) {
        const s = lz >= 0 ? 1 : -1;
        x += a.nx * s * penZ;
        z += a.nz * s * penZ;
      } else {
        const s = lx >= 0 ? 1 : -1;
        x += a.rx * s * penX;
        z += a.rz * s * penX;
      }
    }
  }
  return { x, z };
}

function hitUpFace(x: number, z: number, ox: number, oy: number, oz: number, nx: number, ny: number, nz: number, ax: number, ay: number, az: number, halfA: number, bx: number, by: number, bz: number, halfB: number) {
  if (ny < 0.35) return null;
  const t = (ox * nx + oy * ny + oz * nz - x * nx - z * nz) / ny;
  const dx = x - ox, dy = t - oy, dz = z - oz;
  const la = dx * ax + dy * ay + dz * az;
  const lb = dx * bx + dy * by + dz * bz;
  if (Math.abs(la) > halfA || Math.abs(lb) > halfB) return null;
  return t;
}

/** ray against the wall box. Distance along the ray, or null. A start inside the box counts as a hit. */
export function rayBox(w: RockWall, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): number | null {
  const a = wallAxes(w);
  const cx = w.x + a.ux * w.h * 0.5, cy = w.y + a.uy * w.h * 0.5, cz = w.z + a.uz * w.h * 0.5;
  let t0 = 0, t1 = max;
  const axes: [number, number, number, number][] = [
    [a.rx, a.ry, a.rz, w.w * 0.5],
    [a.ux, a.uy, a.uz, w.h * 0.5],
    [a.nx, a.ny, a.nz, WALL_THICK * 0.5],
  ];
  for (const [ax, ay, az, h] of axes) {
    const o = (ox - cx) * ax + (oy - cy) * ay + (oz - cz) * az;
    const d = dx * ax + dy * ay + dz * az;
    if (Math.abs(d) < 1e-8) { if (Math.abs(o) > h) return null; continue; }
    let ta = (-h - o) / d, tb = (h - o) / d;
    if (ta > tb) { const s = ta; ta = tb; tb = s; }
    if (ta > t0) t0 = ta;
    if (tb < t1) t1 = tb;
    if (t0 > t1) return null;
  }
  if (t1 < 0 || t0 > max) return null;
  return t0 >= 0 ? t0 : t1;
}
/** world Y where a downward ray hits this wall, or null */
export function rayDownY(x: number, z: number, y0: number, w: RockWall): number | null {
  const t = rayBox(w, x, y0, z, 0, -1, 0, y0 + 8);
  if (t === null || t <= 0) return null;
  return y0 - t;
}
export function deckAt(x: number, z: number): number | null {
  let best: number | null = null;
  for (const w of level.walls) {
    if (!w.deck) continue;
    const a = wallAxes(w);
    for (const side of [1, -1]) {
      const ny = a.ny * side;
      if (ny < 0.72) continue;
      const off = side * WALL_THICK * 0.5;
      const t = hitUpFace(
        x, z,
        w.x + a.nx * off + a.ux * w.h * 0.5, w.y + a.ny * off + a.uy * w.h * 0.5, w.z + a.nz * off + a.uz * w.h * 0.5,
        a.nx * side, ny, a.nz * side,
        a.rx, a.ry, a.rz, w.w * 0.5 + 0.06,
        a.ux, a.uy, a.uz, w.h * 0.5 + 0.06,
      );
      if (t !== null && (best === null || t > best)) best = t;
    }
  }
  return best;
}

export interface Fill {
  cx: number; cy: number; cz: number;
  hx: number; hy: number; hz: number;
  c: number; s: number;
  top: number; bot: number;
}
const _fill: Fill = { cx: 0, cy: 0, cz: 0, hx: 0, hy: 0, hz: 0, c: 1, s: 0, top: 0, bot: 0 };

function fillOf(w: RockWall, out: Fill): boolean {
  const a = wallAxes(w);
  const cx = w.x + a.ux * w.h * 0.5;
  const cy = w.y + a.uy * w.h * 0.5;
  const cz = w.z + a.uz * w.h * 0.5;
  const top = cy + Math.abs(a.uy) * w.h * 0.5 + Math.abs(a.ny) * WALL_THICK * 0.5 + Math.abs(a.ry) * w.w * 0.5;
  let rx = a.rx, rz = a.rz;
  let len = Math.hypot(rx, rz);
  if (len < 0.25) { rx = a.ux; rz = a.uz; len = Math.hypot(rx, rz); }
  if (len < 0.2) { rx = 1; rz = 0; len = 1; }
  out.c = rx / len;
  out.s = rz / len;
  out.hx = w.w * 0.5 + (w.deck ? 0.42 : 0.3);
  out.hz = w.deck
    ? w.h * 0.5 + 0.42
    : Math.max(WALL_THICK * 0.5 + 0.45, Math.hypot(a.ux, a.uz) * w.h * 0.5 + Math.hypot(a.nx, a.nz) * WALL_THICK * 0.5);
  out.cx = cx;
  out.cz = cz;
  out.top = top;
  out.bot = top - 25;
  out.hy = 12.5;
  out.cy = top - 12.5;
  return out.hx > 0.05 && out.hz > 0.05;
}

function nearDeck(w: RockWall) {
  if (w.deck) return true;
  for (const d of level.walls) {
    if (!d.deck || d === w) continue;
    const dx = d.x - w.x, dz = d.z - w.z;
    if (dx * dx + dz * dz < 144) return true;
  }
  return false;
}

export function forEachFill(fn: (f: Fill) => void) {
  for (const w of level.walls) {
    if (!nearDeck(w) || !fillOf(w, _fill)) continue;
    fn(_fill);
  }
}

export function pushOutOfFills(x: number, z: number, y: number, radius = 0.34) {
  for (const w of level.walls) {
    if (!nearDeck(w) || !fillOf(w, _fill)) continue;
    const f = _fill;
    if (y > f.top - 0.22 || y < f.bot) continue;
    const dx = x - f.cx, dz = z - f.cz;
    const lx = dx * f.c + dz * f.s;
    const lz = -dx * f.s + dz * f.c;
    if (Math.abs(lx) > f.hx + radius || Math.abs(lz) > f.hz + radius) continue;
    const penX = f.hx + radius - Math.abs(lx);
    const penZ = f.hz + radius - Math.abs(lz);
    if (penZ <= penX) {
      const sgn = lz >= 0 ? 1 : -1;
      x += -f.s * sgn * penZ;
      z += f.c * sgn * penZ;
    } else {
      const sgn = lx >= 0 ? 1 : -1;
      x += f.c * sgn * penX;
      z += f.s * sgn * penX;
    }
  }
  return { x, z };
}

export function ejectFill(x: number, y: number, z: number, pad = 0.14): { x: number; y: number; z: number } | null {
  let bx = 0, by = 0, bz = 0, best = 1e9, hit = false;
  for (const w of level.walls) {
    if (!nearDeck(w) || !fillOf(w, _fill)) continue;
    const f = _fill;
    const dx = x - f.cx, dy = y - f.cy, dz = z - f.cz;
    const lx = dx * f.c + dz * f.s;
    const lz = -dx * f.s + dz * f.c;
    const ax = Math.abs(lx) - f.hx;
    const ay = Math.abs(dy) - f.hy;
    const az = Math.abs(lz) - f.hz;
    if (ax > pad || ay > pad || az > pad) continue;
    const px = pad - ax, py = pad - ay, pz = pad - az;
    let ox = 0, oy = dy >= 0 ? py : -py, oz = 0, dist = py;
    if (px < dist) { dist = px; ox = lx >= 0 ? px : -px; oy = 0; oz = 0; }
    if (pz < dist) { dist = pz; ox = 0; oy = 0; oz = lz >= 0 ? pz : -pz; }
    if (dist >= best) continue;
    best = dist;
    hit = true;
    bx = ox * f.c + oz * -f.s;
    by = oy;
    bz = ox * f.s + oz * f.c;
  }
  return hit ? { x: bx, y: by, z: bz } : null;
}

function tileWall(geo: THREE.BufferGeometry, w: number, h: number) {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  geo.setAttribute('aCenter', uv.clone());
  const tile = 2.15;
  const su = [WALL_THICK / tile, WALL_THICK / tile, w / tile, w / tile, w / tile, w / tile];
  const sv = [h / tile, h / tile, WALL_THICK / tile, WALL_THICK / tile, h / tile, h / tile];
  const n = uv.count / 6;
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < n; i++) {
      const k = f * n + i;
      uv.setXY(k, uv.getX(k) * su[f], uv.getY(k) * sv[f]);
    }
  }
  uv.needsUpdate = true;
}

function buildMesh(w: RockWall) {
  const old = meshes.get(w.id);
  if (old) { old.geometry.dispose(); old.removeFromParent(); }
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.4, w.w), Math.max(0.4, w.h), WALL_THICK), rockMat);
  tileWall(mesh.geometry, Math.max(0.4, w.w), Math.max(0.4, w.h));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = 'rockwall';
  mesh.userData.wall = w;
  const g = mesh.geometry as THREE.BufferGeometry & { boundsTree?: unknown; computeBoundsTree?: () => void };
  if (!g.boundsTree && g.computeBoundsTree) {
    try { g.computeBoundsTree(); } catch { /* box raycast is already cheap */ }
  }
  orientMesh(mesh, w);
  mesh.updateMatrixWorld(true);
  root?.add(mesh);
  meshes.set(w.id, mesh);
  touchWalls();
}

function orientMesh(mesh: THREE.Object3D, w: RockWall) {
  _e.set(w.rx || 0, w.yaw || 0, w.rz || 0, 'YXZ');
  mesh.quaternion.setFromEuler(_e);
  _ax.set(0, Math.max(0.4, w.h) * 0.5, 0).applyQuaternion(mesh.quaternion);
  mesh.position.set(w.x + _ax.x, w.y + _ax.y, w.z + _ax.z);
}

export function initWalls(scene: THREE.Scene) {
  root = new THREE.Group();
  root.name = 'rockwalls';
  scene.add(root);
  for (const w of level.walls) buildMesh(w);
}

const wallList: THREE.Mesh[] = [];
const climbList: THREE.Mesh[] = [];
let wallListDirty = true;
function touchWalls() { wallListDirty = true; }

export function wallMeshes(): THREE.Mesh[] {
  if (!wallListDirty) return wallList;
  wallList.length = 0;
  for (const m of meshes.values()) wallList.push(m);
  wallListDirty = false;
  return wallList;
}
/** every smooth climb face, editor ones included, with a fresh world matrix and a BVH */
export function climbableWalls(): THREE.Mesh[] {
  const list = wallMeshes();
  climbList.length = 0;
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if ((m.userData.wall as RockWall | undefined)?.deck) continue;
    m.updateMatrixWorld(true);
    const g = m.geometry as THREE.BufferGeometry & { boundsTree?: unknown; computeBoundsTree?: () => void };
    if (!g.boundsTree && g.computeBoundsTree) {
      try { g.computeBoundsTree(); } catch { /* the box is still raycastable */ }
    }
    climbList.push(m);
  }
  return climbList;
}
export function meshFor(w: RockWall): THREE.Mesh | null {
  return meshes.get(w.id) ?? null;
}
export function syncWall(w: RockWall) { buildMesh(w); }

export function addWall(x: number, z: number, yaw: number, w: number, h: number, deck = false): RockWall {
  const wall: RockWall = {
    id: (deck ? 'dk' : 'rw') + Date.now().toString(36) + Math.floor(Math.random() * 999),
    x: +x.toFixed(2), y: +placeGround(x, z).toFixed(2), z: +z.toFixed(2),
    yaw, rx: deck ? -Math.PI / 2 : 0, rz: 0, w, h,
    ...(deck ? { deck: true as const } : {}),
  };
  level.walls.push(wall);
  buildMesh(wall);
  return wall;
}

export function removeWall(w: RockWall) {
  const i = level.walls.indexOf(w);
  if (i >= 0) level.walls.splice(i, 1);
  const m = meshes.get(w.id);
  if (m) { m.geometry.dispose(); m.removeFromParent(); meshes.delete(w.id); }
  touchWalls();
}
