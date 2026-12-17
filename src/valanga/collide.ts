// Spatial hash of static colliders (circles + axis aligned boxes).
export interface Circle { kind: 'c'; x: number; z: number; r: number; tag?: string; ref?: unknown; active: boolean }
export interface Box { kind: 'b'; minX: number; maxX: number; minZ: number; maxZ: number; maxY: number; tag?: string; active: boolean }
export interface Poly { kind: 'p'; minX: number; maxX: number; minZ: number; maxZ: number; data: Float32Array; n: number; tag?: string; active: boolean }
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
/** triangles already in world space: 9 floats each, x z x z x z minY maxY ny */
export function addPoly(data: Float32Array, n: number, tag?: string) {
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (let i = 0; i < n; i++) {
    const o = i * 9;
    for (let k = 0; k < 6; k += 2) {
      const x = data[o + k], z = data[o + k + 1];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
  }
  if (!isFinite(minX)) { minX = maxX = minZ = maxZ = 0; }
  minX -= 1.5; maxX += 1.5; minZ -= 1.5; maxZ += 1.5;
  return addCol({ kind: 'p', minX, maxX, minZ, maxZ, data, n, tag, active: true }) as Poly;
}
/** closest point on a triangle, then push the circle out. Returns whether it touched. */
function pushTri(p: { x: number; z: number }, r: number, ax: number, az: number, bx: number, bz: number, cx: number, cz: number) {
  const abx = bx - ax, abz = bz - az, acx = cx - ax, acz = cz - az;
  const apx = p.x - ax, apz = p.z - az;
  const d1 = abx * apx + abz * apz, d2 = acx * apx + acz * apz;
  let qx = ax, qz = az;
  if (d1 <= 0 && d2 <= 0) { qx = ax; qz = az; }
  else {
    const bpx = p.x - bx, bpz = p.z - bz;
    const d3 = abx * bpx + abz * bpz, d4 = acx * bpx + acz * bpz;
    const vc = d1 * d4 - d3 * d2;
    if (d3 >= 0 && d4 <= d3) { qx = bx; qz = bz; }
    else if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); qx = ax + abx * v; qz = az + abz * v; }
    else {
      const cpx = p.x - cx, cpz = p.z - cz;
      const d5 = abx * cpx + abz * cpz, d6 = acx * cpx + acz * cpz;
      const vb = d5 * d2 - d1 * d6;
      const va = d3 * d6 - d5 * d4;
      if (d6 >= 0 && d5 <= d6) { qx = cx; qz = cz; }
      else if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = ax + acx * w; qz = az + acz * w; }
      else if (va <= 0 && d4 >= d3 && d5 >= d6) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); qx = bx + (cx - bx) * w; qz = bz + (cz - bz) * w; }
      else { const den = va + vb + vc || 1; const v = vb / den, w = vc / den; qx = ax + abx * v + acx * w; qz = az + abz * v + acz * w; }
    }
  }
  let dx = p.x - qx, dz = p.z - qz, dist = Math.hypot(dx, dz);
  if (dist >= r) return false;
  if (dist > 1e-5) { p.x = qx + (dx / dist) * r; p.z = qz + (dz / dist) * r; return true; }
  // the centre sits on the triangle: leave through the nearest edge
  const edges: [number, number, number, number][] = [[ax, az, bx, bz], [bx, bz, cx, cz], [cx, cz, ax, az]];
  let best = 1e9, ex = 1, ez = 0, px = ax, pz = az;
  for (const [x0, z0, x1, z1] of edges) {
    const ux = x1 - x0, uz = z1 - z0, L2 = ux * ux + uz * uz || 1e-9;
    const t = Math.max(0, Math.min(1, ((p.x - x0) * ux + (p.z - z0) * uz) / L2));
    const x = x0 + ux * t, z = z0 + uz * t, d = Math.hypot(p.x - x, p.z - z);
    if (d < best) { best = d; px = x; pz = z; const L = Math.hypot(ux, uz) || 1; ex = -uz / L; ez = ux / L; }
  }
  const mx = (ax + bx + cx) / 3, mz = (az + bz + cz) / 3;
  if ((mx - px) * ex + (mz - pz) * ez > 0) { ex = -ex; ez = -ez; }
  p.x = px + ex * r; p.z = pz + ez * r;
  return true;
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
  query(p.x, p.z, r + 1, tmp);
  for (const c of tmp) {
    if (c.kind === 'c') {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = r + c.r;
      if (d < m) {
        hit = true;
        if (d > 1e-5) { p.x = c.x + (dx / d) * m; p.z = c.z + (dz / d) * m; }
        else { p.x = c.x + m; p.z = c.z; }
      }
    } else if (c.kind === 'p') {
      const y = p.y, head = (y ?? 0) + 1.75;
      for (let i = 0; i < c.n; i++) {
        const o = i * 9;
        const minY = c.data[o + 6], maxY = c.data[o + 7];
        if (y != null && (head < minY - 0.05 || y > maxY + 0.3)) continue;
        // a floor (normal pointing up): stand on it, don't get shoved off the polygon
        if (y != null && c.data[o + 8] > 0.62 && y >= minY - 0.28) continue;
        if (pushTri(p, r, c.data[o], c.data[o + 1], c.data[o + 2], c.data[o + 3], c.data[o + 4], c.data[o + 5])) hit = true;
      }
    } else {
      const qx = Math.max(c.minX, Math.min(p.x, c.maxX)), qz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
      const dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
      if (d < r) {
        hit = true;
        if (d > 1e-5) { p.x = qx + (dx / d) * r; p.z = qz + (dz / d) * r; }
        else {
          // inside the box: push out along the smallest axis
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

/** segment blocked test (line of sight) against boxes only */
export function blocked(ax: number, az: number, bx: number, bz: number) {
  const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.7);
  for (let s = 1; s < steps; s++) {
    const x = ax + ((bx - ax) * s) / steps, z = az + ((bz - az) * s) / steps;
    query(x, z, 0.1, tmp);
    for (const c of tmp) if (c.kind === 'b' && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return true;
  }
  return false;
}
