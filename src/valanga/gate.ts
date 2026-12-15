// Invisible barriers. The editor shows a slab; the game does not.
// Player and vehicle stop on the face. A message, if one was written, appears a few millimetres before contact.
import * as THREE from 'three';
import { level, type GateWall } from './leveldata';

export type { GateWall };

const meshes = new Map<string, THREE.Group>();
let root: THREE.Group | null = null;
let editorOn = false;
let line = '';

const slabMat = new THREE.MeshBasicMaterial({
  color: 0x7ec8ff, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide,
});
const edgeMat = new THREE.LineBasicMaterial({ color: 0xd7f2ff });

const _e = new THREE.Euler();
const _q = new THREE.Quaternion();
const _ax = new THREE.Vector3();
const _ay = new THREE.Vector3();
const _az = new THREE.Vector3();

function axes(g: GateWall) {
  _e.set(g.rx || 0, g.yaw || 0, g.rz || 0, 'YXZ');
  _q.setFromEuler(_e);
  _ax.set(1, 0, 0).applyQuaternion(_q);
  _ay.set(0, 1, 0).applyQuaternion(_q);
  _az.set(0, 0, 1).applyQuaternion(_q);
  return { rx: _ax.x, ry: _ax.y, rz: _ax.z, ux: _ay.x, uy: _ay.y, uz: _ay.z, nx: _az.x, ny: _az.y, nz: _az.z };
}

export function beginGateFrame() { line = ''; }
export function gateLine() { return line; }
function note(g: GateWall, gap: number) {
  if (gap > 0.008 || !g.msgOn || !g.msg?.trim() || line) return;
  line = g.msg.trim();
}

function pose(g: GateWall, obj: THREE.Object3D) {
  const a = axes(g);
  obj.position.set(g.x + a.ux * g.h * 0.5, g.y + a.uy * g.h * 0.5, g.z + a.uz * g.h * 0.5);
  obj.rotation.set(g.rx || 0, g.yaw || 0, g.rz || 0, 'YXZ');
  obj.scale.set(Math.max(0.05, g.w), Math.max(0.05, g.h), Math.max(0.05, g.d));
  obj.visible = editorOn;
}

function build(g: GateWall) {
  if (!root) return;
  let obj = meshes.get(g.id);
  if (!obj) {
    obj = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), slabMat);
    box.name = 'gate';
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), edgeMat);
    obj.add(box, edges);
    root.add(obj);
    meshes.set(g.id, obj);
  }
  pose(g, obj);
}

export function initGates(scene: THREE.Scene) {
  root = new THREE.Group();
  root.name = 'gates';
  scene.add(root);
  if (!level.gates) level.gates = [];
  for (const g of level.gates) build(g);
}
export function setGateEditor(on: boolean) {
  editorOn = on;
  for (const m of meshes.values()) m.visible = on;
}
export function syncGate(g: GateWall) { build(g); }
export function gateObject(g: GateWall) { return meshes.get(g.id) ?? null; }

export function addGate(x: number, z: number, yaw: number, w: number, h: number, d: number): GateWall {
  if (!level.gates) level.gates = [];
  const g: GateWall = {
    id: 'g' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
    x: +x.toFixed(2), y: 0, z: +z.toFixed(2), yaw, rx: 0, rz: 0,
    w, h, d,
  };
  level.gates.push(g);
  build(g);
  return g;
}
export function removeGate(g: GateWall) {
  const i = level.gates?.indexOf(g) ?? -1;
  if (i >= 0) level.gates.splice(i, 1);
  const m = meshes.get(g.id);
  if (m) { m.removeFromParent(); meshes.delete(g.id); }
}

/** one point against every barrier. radius is how far the body sticks out from the point. */
export function pushGatePoint(x: number, y: number, z: number, radius: number): { x: number; z: number; nx: number; nz: number; hit: boolean } {
  let nx = 0, nz = 0, hit = false, best = 0;
  const list = level.gates;
  if (!list?.length) return { x, z, nx, nz, hit };
  for (let pass = 0; pass < 2; pass++) {
    for (const g of list) {
      const a = axes(g);
      const cx = g.x + a.ux * g.h * 0.5, cy = g.y + a.uy * g.h * 0.5, cz = g.z + a.uz * g.h * 0.5;
      const dx = x - cx, dy = y - cy, dz = z - cz;
      const lx = dx * a.rx + dy * a.ry + dz * a.rz;
      const ly = dx * a.ux + dy * a.uy + dz * a.uz;
      const lz = dx * a.nx + dy * a.ny + dz * a.nz;
      const hx = g.w * 0.5, hy = g.h * 0.5, hz = Math.max(0.02, g.d * 0.5);
      const penY = hy - Math.abs(ly);
      if (penY <= 0) continue;
      const qx = Math.max(-hx, Math.min(lx, hx));
      const qz = Math.max(-hz, Math.min(lz, hz));
      const ex = lx - qx, ez = lz - qz;
      const dist = Math.hypot(ex, ez);
      const gap = dist - radius;
      note(g, gap);
      if (gap >= 0) continue;
      let ux: number, uz: number, pen: number;
      if (dist > 1e-5) { ux = ex / dist; uz = ez / dist; pen = -gap; }
      else {
        const L = hx + lx, R = hx - lx, N = hz + lz, F = hz - lz, m = Math.min(L, R, N, F);
        pen = m + radius;
        if (m === L) { ux = -1; uz = 0; }
        else if (m === R) { ux = 1; uz = 0; }
        else if (m === N) { ux = 0; uz = -1; }
        else { ux = 0; uz = 1; }
      }
      const wx = a.rx * ux + a.nx * uz, wz = a.rz * ux + a.nz * uz;
      x += wx * pen; z += wz * pen;
      hit = true;
      if (pen > best) { best = pen; nx = wx; nz = wz; }
    }
  }
  return { x, z, nx, nz, hit };
}

/** Stop a rigid move on the face, so a fast step cannot jump through a thin wall. */
export function holdGateBody(
  from: { x: number; y: number; z: number }[],
  to: { x: number; y: number; z: number }[],
  radius: number,
): { dx: number; dz: number; nx: number; nz: number; hit: boolean } {
  let dx = 0, dz = 0, nx = 0, nz = 0, hit = false;
  if (!level.gates?.length || !from.length || from.length !== to.length) return { dx, dz, nx, nz, hit };
  const travel = Math.hypot(to[0].x - from[0].x, to[0].z - from[0].z);
  if (travel < 1e-6) return { dx, dz, nx, nz, hit };
  let tHit = 1;
  let hnx = 0, hnz = 0;
  let wall: GateWall | null = null;
  for (let i = 0; i < from.length; i++) {
    const a0 = from[i], a1 = to[i];
    for (const g of level.gates) {
      const hitT = enterGate(g, a0.x, a0.y, a0.z, a1.x, a1.y, a1.z, radius);
      if (!hitT || hitT.t <= 0 || hitT.t >= tHit) continue;
      tHit = hitT.t; hnx = hitT.nx; hnz = hitT.nz; hit = true;
      wall = g;
    }
  }
  if (!hit || !wall) return { dx, dz, nx, nz, hit };
  note(wall, 0);
  const eps = Math.min(0.002, travel * 0.25) / travel;
  const back = 1 - Math.max(0, tHit - eps);
  dx = (from[0].x - to[0].x) * back;
  dz = (from[0].z - to[0].z) * back;
  return { dx, dz, nx: hnx, nz: hnz, hit: true };
}

/** earliest entry of a segment into the wall, expanded by radius. null if it only starts already inside. */
function enterGate(g: GateWall, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, radius: number): { t: number; nx: number; nz: number } | null {
  const a = axes(g);
  const cx = g.x + a.ux * g.h * 0.5, cy = g.y + a.uy * g.h * 0.5, cz = g.z + a.uz * g.h * 0.5;
  const loc = (x: number, y: number, z: number) => {
    const dx = x - cx, dy = y - cy, dz = z - cz;
    return {
      x: dx * a.rx + dy * a.ry + dz * a.rz,
      y: dx * a.ux + dy * a.uy + dz * a.uz,
      z: dx * a.nx + dy * a.ny + dz * a.nz,
    };
  };
  const p0 = loc(x0, y0, z0);
  const p1 = loc(x1, y1, z1);
  const hx = g.w * 0.5 + radius;
  const hy = g.h * 0.5;
  const hz = Math.max(0.02, g.d * 0.5) + radius;
  const dx = p1.x - p0.x, dy = p1.y - p0.y, dz = p1.z - p0.z;
  let t0 = 0, t1 = 1, enx = 0, enz = 0;
  const clip = (p: number, q: number, lnx: number, lnz: number) => {
    if (Math.abs(p) < 1e-9) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) { t0 = r; enx = lnx; enz = lnz; }
    } else if (r < t0) return false;
    else if (r < t1) t1 = r;
    return true;
  };
  if (!clip(-dx, p0.x + hx, -1, 0)) return null;
  if (!clip(dx, hx - p0.x, 1, 0)) return null;
  if (!clip(-dy, p0.y + hy, 0, 0)) return null;
  if (!clip(dy, hy - p0.y, 0, 0)) return null;
  if (!clip(-dz, p0.z + hz, 0, -1)) return null;
  if (!clip(dz, hz - p0.z, 0, 1)) return null;
  if (t0 > t1 || t0 <= 0 || t0 >= 1) return null;
  const wx = a.rx * enx + a.nx * enz;
  const wz = a.rz * enx + a.nz * enz;
  const len = Math.hypot(wx, wz) || 1;
  return { t: t0, nx: wx / len, nz: wz / len };
}
export function pushGateBody(pts: { x: number; y: number; z: number }[], radius: number): { dx: number; dz: number; nx: number; nz: number; hit: boolean } {
  let dx = 0, dz = 0, nx = 0, nz = 0, hit = false, best = 0;
  if (!level.gates?.length || !pts.length) return { dx, dz, nx, nz, hit };
  const loc = pts.map((p) => ({ x: p.x, y: p.y, z: p.z }));
  for (let pass = 0; pass < 2; pass++) {
    for (const p of loc) {
      const beforeX = p.x, beforeZ = p.z;
      const hit1 = pushGatePoint(p.x, p.y, p.z, radius);
      const mx = hit1.x - beforeX, mz = hit1.z - beforeZ;
      if (!hit1.hit || (mx === 0 && mz === 0)) continue;
      for (const o of loc) { o.x += mx; o.z += mz; }
      dx += mx; dz += mz;
      hit = true;
      const pen = Math.hypot(mx, mz);
      if (pen > best) { best = pen; nx = hit1.nx; nz = hit1.nz; }
    }
  }
  return { dx, dz, nx, nz, hit };
}
