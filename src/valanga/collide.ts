// Spatial hash of static colliders (circles + axis aligned boxes).
export interface Circle { kind: 'c'; x: number; z: number; r: number; tag?: string; ref?: unknown; active: boolean }
export interface Box { kind: 'b'; minX: number; maxX: number; minZ: number; maxZ: number; maxY: number; tag?: string; active: boolean }
export type Col = Circle | Box;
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
export function resolve(p: { x: number; z: number }, r: number): boolean {
  let hit = false;
  query(p.x, p.z, r + 1, tmp);
  for (const c of tmp) {
    if (c.kind === 'c') {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = r + c.r;
      if (d < m && d > 1e-5) { p.x = c.x + (dx / d) * m; p.z = c.z + (dz / d) * m; hit = true; }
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
