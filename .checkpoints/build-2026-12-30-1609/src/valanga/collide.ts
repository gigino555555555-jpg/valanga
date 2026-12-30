// Spatial hash of static colliders: circles, boxes, and the real triangles of scene props.
import { heightAt } from './terrain';
import { level } from './leveldata';
import { wallAxes, WALL_THICK } from './rockwall';
export interface Circle { kind: 'c'; x: number; z: number; r: number; tag?: string; ref?: unknown; active: boolean }
export interface Box { kind: 'b'; minX: number; maxX: number; minZ: number; maxZ: number; maxY: number; tag?: string; active: boolean }
export interface Poly {
  kind: 'p';
  minX: number; maxX: number; minZ: number; maxZ: number;
  tris: Float32Array; n: number;
  bmin: Float32Array; bmax: Float32Array;
  left: Int32Array; right: Int32Array;
  start: Int32Array; count: Int32Array;
  idx: Uint32Array; nn: number;
  y0: number; y1: number;
  tag?: string; active: boolean;
}
export type Col = Circle | Box | Poly;
const CELL = 8;
const grid = new Map<number, Col[]>();
const key = (i: number, j: number) => (i + 1000) * 4000 + (j + 1000);
function cellsFor(c: Col, cb: (k: number) => void) {
  let x0, x1, z0, z1;
  if (c.kind === 'c') { x0 = c.x - c.r; x1 = c.x + c.r; z0 = c.z - c.r; z1 = c.z + c.r; }
  else { x0 = c.minX; x1 = c.maxX; z0 = c.minZ; z1 = c.maxZ; }
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
    for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) cb(key(i, j));
}
export function addCol(c: Col) {
  cellsFor(c, (k) => {
    let a = grid.get(k);
    if (!a) grid.set(k, (a = []));
    a.push(c);
  });
  return c;
}
export function addCircle(x: number, z: number, r: number, tag?: string, ref?: unknown) {
  return addCol({ kind: 'c', x, z, r, tag, ref, active: true }) as Circle;
}
/** a crate (or anything else) that slid: take it out of the old cells and put it in the new ones */
export function moveCircle(c: Circle, x: number, z: number, r = c.r) {
  if (c.x === x && c.z === z && c.r === r) return;
  cellsFor(c, (k) => {
    const a = grid.get(k); if (!a) return;
    const i = a.indexOf(c); if (i >= 0) a.splice(i, 1);
  });
  c.x = x; c.z = z; c.r = r;
  cellsFor(c, (k) => {
    let a = grid.get(k);
    if (!a) grid.set(k, (a = []));
    a.push(c);
  });
}
/** world-space triangles, 9 floats each: ax ay az bx by bz cx cy cz. Not a box. */
export function addPoly(tris: Float32Array, n: number, tag?: string) {
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9, y0 = 1e9, y1 = -1e9;
  const use = Math.max(0, Math.min(n, Math.floor(tris.length / 9)));
  for (let i = 0; i < use; i++) {
    const o = i * 9;
    for (let k = 0; k < 9; k += 3) {
      const x = tris[o + k], y = tris[o + k + 1], z = tris[o + k + 2];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  if (!isFinite(minX)) { minX = maxX = minZ = maxZ = y0 = y1 = 0; }
  const tree = buildBvh(tris, use);
  return addCol({
    kind: 'p', minX, maxX, minZ, maxZ, tris, n: use,
    bmin: tree.bmin, bmax: tree.bmax, left: tree.left, right: tree.right,
    start: tree.start, count: tree.count, idx: tree.idx, nn: tree.nn,
    y0, y1, tag, active: true,
  }) as Poly;
}
function buildBvh(tris: Float32Array, n: number) {
  const idx = new Uint32Array(Math.max(0, n));
  for (let i = 0; i < n; i++) idx[i] = i;
  const cap = Math.max(1, n * 2 + 2);
  const bmin = new Float32Array(cap * 3), bmax = new Float32Array(cap * 3);
  const left = new Int32Array(cap), right = new Int32Array(cap), start = new Int32Array(cap), count = new Int32Array(cap);
  let nn = 0;
  const cen = (t: number, a: number) => (tris[t * 9 + a] + tris[t * 9 + 3 + a] + tris[t * 9 + 6 + a]) / 3;
  const bounds = (s: number, c: number, node: number) => {
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < c; i++) {
      const t = idx[s + i] * 9;
      for (let k = 0; k < 9; k += 3) {
        const x = tris[t + k], y = tris[t + k + 1], z = tris[t + k + 2];
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
    }
    const o = node * 3;
    bmin[o] = x0; bmin[o + 1] = y0; bmin[o + 2] = z0;
    bmax[o] = x1; bmax[o + 1] = y1; bmax[o + 2] = z1;
  };
  const rec = (s: number, c: number, depth: number): number => {
    const node = nn++;
    if (c <= 0) { count[node] = 0; left[node] = right[node] = -1; return node; }
    bounds(s, c, node);
    if (c <= 8 || depth > 18) { start[node] = s; count[node] = c; left[node] = right[node] = -1; return node; }
    const o = node * 3;
    const ax = bmax[o] - bmin[o], ay = bmax[o + 1] - bmin[o + 1], az = bmax[o + 2] - bmin[o + 2];
    const axis = ax >= ay && ax >= az ? 0 : ay >= az ? 1 : 2;
    const slice = Array.from(idx.subarray(s, s + c));
    slice.sort((a, b) => cen(a, axis) - cen(b, axis));
    idx.set(slice, s);
    const mid = c >> 1;
    count[node] = 0; start[node] = 0;
    left[node] = rec(s, mid, depth + 1);
    right[node] = rec(s + mid, c - mid, depth + 1);
    return node;
  };
  if (n > 0) rec(0, n, 0);
  return { bmin, bmax, left, right, start, count, idx, nn };
}
function closestOnTri(px: number, py: number, pz: number, tris: Float32Array, t: number) {
  const i = t * 9;
  const ax = tris[i], ay = tris[i + 1], az = tris[i + 2];
  const bx = tris[i + 3], by = tris[i + 4], bz = tris[i + 5];
  const cx = tris[i + 6], cy = tris[i + 7], cz = tris[i + 8];
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const acx = cx - ax, acy = cy - ay, acz = cz - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return { x: ax, y: ay, z: az };
  const bpx = px - bx, bpy = py - by, bpz = pz - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return { x: bx, y: by, z: bz };
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return { x: ax + abx * v, y: ay + aby * v, z: az + abz * v }; }
  const cpx = px - cx, cpy = py - cy, cpz = pz - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return { x: cx, y: cy, z: cz };
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return { x: ax + acx * w, y: ay + acy * w, z: az + acz * w }; }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) {
    const w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
    return { x: bx + (cx - bx) * w, y: by + (cy - by) * w, z: bz + (cz - bz) * w };
  }
  const den = 1 / (va + vb + vc);
  const v = vb * den, w = vc * den;
  return { x: ax + abx * v + acx * w, y: ay + aby * v + acy * w, z: az + abz * v + acz * w };
}
function sphereNode(c: Poly, node: number, x: number, y: number, z: number, r2: number) {
  const i = node * 3;
  const qx = Math.max(c.bmin[i], Math.min(x, c.bmax[i]));
  const qy = Math.max(c.bmin[i + 1], Math.min(y, c.bmax[i + 1]));
  const qz = Math.max(c.bmin[i + 2], Math.min(z, c.bmax[i + 2]));
  const dx = x - qx, dy = y - qy, dz = z - qz;
  return dx * dx + dy * dy + dz * dz <= r2;
}
interface Shove { nx: number; nz: number; pen: number }
/** nearest triangle under a body sample. A floor does not shove the body sideways. */
function deepest(c: Poly, x: number, y: number, z: number, r: number): Shove | null {
  if (c.nn < 1 || c.n < 1) return null;
  const r2 = r * r;
  const stack = [0];
  let best: Shove | null = null;
  while (stack.length) {
    const node = stack.pop()!;
    if (node < 0 || !sphereNode(c, node, x, y, z, r2)) continue;
    const cnt = c.count[node];
    if (cnt > 0) {
      const s = c.start[node];
      for (let k = 0; k < cnt; k++) {
        const q = closestOnTri(x, y, z, c.tris, c.idx[s + k]);
        const dx = x - q.x, dy = y - q.y, dz = z - q.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= r2 || d2 < 1e-8) continue;
        const horiz = Math.hypot(dx, dz);
        if (horiz < 0.045 && Math.abs(dy) > horiz) continue;
        const pen = r - horiz;
        if (pen <= 0) continue;
        const nx = horiz > 1e-5 ? dx / horiz : 1;
        const nz = horiz > 1e-5 ? dz / horiz : 0;
        if (!best || pen > best.pen) best = { nx, nz, pen };
      }
    } else {
      if (c.left[node] >= 0) stack.push(c.left[node]);
      if (c.right[node] >= 0) stack.push(c.right[node]);
    }
  }
  return best;
}
/** shove a circle out of the mesh itself. A hole between polygons stays open. */
function pushPoly(p: { x: number; z: number; y?: number }, r: number, c: Poly): boolean {
  if (!c.active || c.n < 1) return false;
  const feet = p.y;
  if (feet != null && (feet > c.y1 + 0.15 || feet + 1.8 < c.y0 - 0.2)) return false;
  const base = feet ?? c.y0;
  let hit = false;
  for (let pass = 0; pass < 2; pass++) {
    for (const hy of feet != null ? [0.38, 0.95, 1.5] : [0.35, 0.9]) {
      const s = deepest(c, p.x, base + hy, p.z, r);
      if (!s) continue;
      p.x += s.nx * (s.pen + 0.01);
      p.z += s.nz * (s.pen + 0.01);
      hit = true;
    }
  }
  return hit;
}
/** how far a standing body overlaps this prop. Used by steering, so agents follow the mesh. */
export function polyShove(c: Poly, x: number, z: number, r: number, feet: number): Shove | null {
  if (!c.active || c.n < 1) return null;
  if (x < c.minX - r || x > c.maxX + r || z < c.minZ - r || z > c.maxZ + r) return null;
  if (feet > c.y1 + 0.15 || feet + 1.8 < c.y0 - 0.2) return null;
  let best: Shove | null = null;
  for (const hy of [0.4, 1.05]) {
    const s = deepest(c, x, feet + hy, z, r);
    if (s && (!best || s.pen > best.pen)) best = s;
  }
  return best;
}
function rayTri(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, tris: Float32Array, t: number): number | null {
  const i = t * 9;
  const ax = tris[i], ay = tris[i + 1], az = tris[i + 2];
  const e1x = tris[i + 3] - ax, e1y = tris[i + 4] - ay, e1z = tris[i + 5] - az;
  const e2x = tris[i + 6] - ax, e2y = tris[i + 7] - ay, e2z = tris[i + 8] - az;
  const pvx = dy * e2z - dz * e2y, pvy = dz * e2x - dx * e2z, pvz = dx * e2y - dy * e2x;
  const det = e1x * pvx + e1y * pvy + e1z * pvz;
  if (det > -1e-8 && det < 1e-8) return null;
  const inv = 1 / det;
  const tx = ox - ax, ty = oy - ay, tz = oz - az;
  const u = (tx * pvx + ty * pvy + tz * pvz) * inv;
  if (u < 0 || u > 1) return null;
  const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
  const v = (dx * qx + dy * qy + dz * qz) * inv;
  if (v < 0 || u + v > 1) return null;
  const dist = (e2x * qx + e2y * qy + e2z * qz) * inv;
  if (dist < 0 || dist > 1) return null;
  return dist;
}
function rayNode(c: Poly, node: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number) {
  const i = node * 3;
  let t0 = 0, t1 = 1;
  const slab = (mn: number, mx: number, o: number, d: number) => {
    if (Math.abs(d) < 1e-8) return o >= mn - 1e-3 && o <= mx + 1e-3;
    let a = (mn - 1e-3 - o) / d, b = (mx + 1e-3 - o) / d;
    if (a > b) { const s = a; a = b; b = s; }
    if (a > t0) t0 = a;
    if (b < t1) t1 = b;
    return t0 <= t1;
  };
  return slab(c.bmin[i], c.bmax[i], ox, dx)
    && slab(c.bmin[i + 1], c.bmax[i + 1], oy, dy)
    && slab(c.bmin[i + 2], c.bmax[i + 2], oz, dz);
}
/** first hit on the real triangles, 0 at the start and 1 at the end. Both sides count. */
export function shotPoly(c: Poly, ax: number, ay: number, az: number, bx: number, by: number, bz: number): number | null {
  if (!c.active || c.n < 1 || c.nn < 1) return null;
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const stack = [0];
  let best: number | null = null;
  while (stack.length) {
    const node = stack.pop()!;
    if (node < 0 || !rayNode(c, node, ax, ay, az, dx, dy, dz)) continue;
    const cnt = c.count[node];
    if (cnt > 0) {
      const s = c.start[node];
      for (let k = 0; k < cnt; k++) {
        const dist = rayTri(ax, ay, az, dx, dy, dz, c.tris, c.idx[s + k]);
        if (dist == null) continue;
        if (best == null || dist < best) best = dist;
      }
    } else {
      if (c.left[node] >= 0) stack.push(c.left[node]);
      if (c.right[node] >= 0) stack.push(c.right[node]);
    }
  }
  return best;
}
function polyBlocksSegment(c: Poly, ax: number, az: number, bx: number, bz: number) {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 1e-4) return false;
  for (const h of [0.28, 0.85, 1.4]) {
    const y = c.y0 + h;
    if (y > c.y1 + 0.08) continue;
    const t = shotPoly(c, ax, y, az, bx, y, bz);
    if (t == null) continue;
    const d = t * len;
    if (d > 0.12 && d < len - 0.08) return true;
  }
  return false;
}
export function addBox(cx: number, cz: number, w: number, d: number, maxY = 99, tag?: string) {
  return addCol({ kind: 'b', minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, maxY, tag, active: true }) as Box;
}
/** a wall the editor slid or turned: take it out of the old cells and put the new footprint in */
export function moveBox(b: Box, minX: number, maxX: number, minZ: number, maxZ: number) {
  cellsFor(b, (k) => {
    const a = grid.get(k); if (!a) return;
    const i = a.indexOf(b); if (i >= 0) a.splice(i, 1);
  });
  b.minX = minX; b.maxX = maxX; b.minZ = minZ; b.maxZ = maxZ;
  cellsFor(b, (k) => {
    let a = grid.get(k);
    if (!a) grid.set(k, (a = []));
    a.push(b);
  });
}
const seen = new Set<Col>();
export function query(x: number, z: number, r: number, out: Col[] = []) {
  out.length = 0; seen.clear();
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
    for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
      const a = grid.get(key(i, j));
      if (!a) continue;
      for (const c of a) if (c.active && !seen.has(c)) { seen.add(c); out.push(c); }
    }
  return out;
}
const tmp: Col[] = [];
/** pushes a circle (x,z,r) out of colliders; returns corrected position + whether it hit */
export function resolve(p: { x: number; z: number; y?: number }, r: number): boolean {
  let hit = false;
  query(p.x, p.z, r + 1.2, tmp);
  for (const c of tmp) {
    if (c.kind === 'c') {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = r + c.r;
      if (d < m) {
        hit = true;
        if (d > 1e-5) { p.x = c.x + (dx / d) * m; p.z = c.z + (dz / d) * m; }
        else { p.x = c.x + m; p.z = c.z; }
      }
    } else if (c.kind === 'p') {
      if (pushPoly(p, r, c)) hit = true;
    } else {
      const qx = Math.max(c.minX, Math.min(p.x, c.maxX)), qz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
      const dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
      if (d < r) {
        hit = true;
        if (d > 1e-5) { p.x = qx + (dx / d) * r; p.z = qz + (dz / d) * r; }
        else {
          const l = p.x - c.minX, rr = c.maxX - p.x, t = p.z - c.minZ, b = c.maxZ - p.z, m = Math.min(l, rr, t, b);
          if (m === l) p.x = c.minX - r; else if (m === rr) p.x = c.maxX + r; else if (m === t) p.z = c.minZ - r; else p.z = c.maxZ + r;
        }
      }
    }
  }
  return hit;
}
/** every active collider once. Safe for a full obstacle rebuild. */
export function forEachCol(fn: (c: Col) => void) {
  const seen = new Set<Col>();
  for (const list of grid.values()) {
    for (const c of list) {
      if (!c.active || seen.has(c)) continue;
      seen.add(c);
      fn(c);
    }
  }
}

const polySeen = new Set<Poly>();
/** segment blocked by a box or by the real triangles of a scene prop */
export function blocked(ax: number, az: number, bx: number, bz: number) {
  const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.7));
  polySeen.clear();
  for (let s = 0; s <= steps; s++) {
    const x = ax + ((bx - ax) * s) / steps, z = az + ((bz - az) * s) / steps;
    query(x, z, 1.15, tmp);
    for (const c of tmp) {
      if (c.kind === 'b' && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return true;
      if (c.kind === 'p' && !polySeen.has(c)) {
        polySeen.add(c);
        if (polyBlocksSegment(c, ax, az, bx, bz)) return true;
      }
    }
  }
  return false;
}
const blockSeen = new Set<Poly>();
/** first wall, rock, tree or scene prop the segment actually crosses. Null when the way is open. */
export function blockingCol(ax: number, az: number, bx: number, bz: number): Col | null {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.25) return null;
  const steps = Math.max(1, Math.ceil(len / 0.55));
  let best: Col | null = null;
  let bestD = 1e9;
  blockSeen.clear();
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    query(x, z, 1.35, tmp);
    for (const c of tmp) {
      let hit = false;
      if (c.kind === 'b') hit = segHitsAabb(ax, az, bx, bz, c.minX, c.maxX, c.minZ, c.maxZ);
      else if (c.kind === 'c') hit = c.r >= 0.4 && Math.hypot(x - c.x, z - c.z) < c.r + 0.2;
      else if (!blockSeen.has(c)) {
        blockSeen.add(c);
        hit = polyBlocksSegment(c, ax, az, bx, bz);
      }
      if (!hit) continue;
      const d = t * len;
      if (d < bestD) { bestD = d; best = c; }
    }
  }
  return best;
}
function segHitsAabb(ax: number, az: number, bx: number, bz: number, minX: number, maxX: number, minZ: number, maxZ: number) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  const p = [-dx, dx, -dz, dz];
  const q = [ax - minX, maxX - ax, az - minZ, maxZ - az];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-8) { if (q[i] < 0) return false; continue; }
    const t = q[i] / p[i];
    if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
    else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return t0 <= t1 && t1 >= 0 && t0 <= 1;
}

export interface BallHit { x: number; y: number; z: number; t: number }

const _shotCols: Col[] = [];
const _shotSeen = new Set<Col>();

function slabT(ax: number, ay: number, az: number, bx: number, by: number, bz: number, minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number) {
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
function circleT(ax: number, az: number, bx: number, bz: number, cx: number, cz: number, r: number) {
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
  return t >= 0 && t <= 1 ? t : null;
}
/** highest solid point of this prop around the impact, not the whole bounding box and not a foot circle stretched upward. */
function localTop(c: Col, x: number, z: number, yHit: number) {
  if (c.kind === 'b') return c.maxY > 40 ? yHit + 20 : c.maxY;
  if (c.kind === 'c') {
    const gy = heightAt(c.x, c.z);
    if (c.tag === 'tree') return gy + 9;
    if (c.tag === 'rock') return gy + Math.max(0.2, c.r * 1.15);
    return gy;
  }
  const tris = c.tris;
  let top = yHit;
  const R = 0.55;
  for (let i = 0; i < c.n; i++) {
    const o = i * 9;
    const ax = tris[o], ay = tris[o + 1], az = tris[o + 2];
    const bx = tris[o + 3], by = tris[o + 4], bz = tris[o + 5];
    const cx = tris[o + 6], cy = tris[o + 7], cz = tris[o + 8];
    if (x < Math.min(ax, bx, cx) - R || x > Math.max(ax, bx, cx) + R) continue;
    if (z < Math.min(az, bz, cz) - R || z > Math.max(az, bz, cz) + R) continue;
    const y = Math.max(ay, by, cy);
    if (y > top) top = y;
  }
  return top;
}
function keepTall(top: number, x: number, z: number, minRise: number) {
  return top - heightAt(x, z) >= minRise;
}
function wallShot(ax: number, ay: number, az: number, bx: number, by: number, bz: number, minRise: number) {
  let best: number | null = null;
  for (const w of level.walls) {
    if (w.deck || w.h < minRise) continue;
    const a = wallAxes(w);
    const cx = w.x + a.ux * w.h * 0.5, cy = w.y + a.uy * w.h * 0.5, cz = w.z + a.uz * w.h * 0.5;
    const into = (x: number, y: number, z: number) => ({
      x: (x - cx) * a.rx + (y - cy) * a.ux + (z - cz) * a.nx,
      y: (x - cx) * a.ry + (y - cy) * a.uy + (z - cz) * a.ny,
      z: (x - cx) * a.rz + (y - cy) * a.uz + (z - cz) * a.nz,
    });
    const A = into(ax, ay, az), B = into(bx, by, bz);
    const hx = w.w * 0.5, hy = w.h * 0.5, hz = Math.max(WALL_THICK * 0.5, 0.2);
    const t = slabT(A.x, A.y, A.z, B.x, B.y, B.z, -hx, -hy, -hz, hx, hy, hz);
    if (t != null && (best == null || t < best)) best = t;
  }
  return best;
}
/** First solid a chest-high shot actually meets. Foot circles and props shorter than minRise above the snow under the impact are ignored, so a fallen log does not stop the round. */
export function ballisticHit(ax: number, ay: number, az: number, bx: number, by: number, bz: number, tMin = 0.05, tMax = 0.93, minRise = 0.95): BallHit | null {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const len = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(len / 0.85));
  _shotSeen.clear();
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    query(ax + dx * t, az + dz * t, 1.35, _shotCols);
    for (const c of _shotCols) if (c.active) _shotSeen.add(c);
  }
  let best: number | null = null;
  const take = (t: number) => { if (best == null || t < best) best = t; };
  for (const c of _shotSeen) {
    if (c.kind === 'c') {
      if (c.tag === 'fire' || c.tag === 'wolf' || c.r < 0.18) continue;
      if (c.tag !== 'tree' && c.tag !== 'rock') continue;
      if (c.tag === 'tree') {
        const ref = c.ref as { alive?: boolean } | undefined;
        if (ref && ref.alive === false) continue;
      }
      const t = circleT(ax, az, bx, bz, c.x, c.z, c.r);
      if (t == null) continue;
      const y = ay + dy * t;
      const top = localTop(c, c.x, c.z, y);
      const gy = heightAt(c.x, c.z);
      if (y < gy - 0.25 || y > top) continue;
      if (!keepTall(top, ax + dx * t, az + dz * t, minRise)) continue;
      take(t);
    } else if (c.kind === 'b') {
      const gy = heightAt((c.minX + c.maxX) * 0.5, (c.minZ + c.maxZ) * 0.5);
      const minY = c.maxY > 40 ? gy - 2 : gy - 0.4;
      const t = slabT(ax, ay, az, bx, by, bz, c.minX, minY, c.minZ, c.maxX, c.maxY, c.maxZ);
      if (t == null) continue;
      const x = ax + dx * t, z = az + dz * t;
      if (!keepTall(localTop(c, x, z, ay + dy * t), x, z, minRise)) continue;
      take(t);
    } else {
      const t = shotPoly(c, ax, ay, az, bx, by, bz);
      if (t == null) continue;
      const x = ax + dx * t, y = ay + dy * t, z = az + dz * t;
      if (!keepTall(localTop(c, x, z, y), x, z, minRise)) continue;
      take(t);
    }
  }
  const ridge = Math.max(4, Math.ceil(len / 0.9));
  for (let s = 1; s < ridge; s++) {
    const t = s / ridge;
    const y = ay + dy * t;
    const x = ax + dx * t, z = az + dz * t;
    if (heightAt(x, z) > y + 0.55 && (best == null || t < best)) best = t;
  }
  const slab = wallShot(ax, ay, az, bx, by, bz, minRise);
  if (slab != null && (best == null || slab < best)) best = slab;
  if (best == null) return null;
  const span = Math.max(len, 0.01);
  const nearM = best <= 0.0008 ? 0 : Math.min(0.12, tMin * span);
  const farM = tMax >= 0.995 ? Math.min(0.05, span * 0.02) : Math.min(0.28, Math.max(0.12, (1 - tMax) * span));
  const dist = best * span;
  if (dist < nearM || dist > span - farM) return null;
  return { x: ax + dx * best, y: ay + dy * best, z: az + dz * best, t: best };
}
