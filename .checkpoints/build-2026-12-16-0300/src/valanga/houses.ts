// Houses placed from the editor: each one is generated from a seed, so the same number always gives the
// same house. Four kinds: a small shack, a cottage, a farmhouse with two rooms and a log cabin with a porch.
// They stand on a stone footing that follows the slope, keep the snow out, open their roof when you walk
// in like the valley's own huts, and can hold crates to search.
import * as THREE from 'three';
import { heightAt, floors, placeGround } from './terrain';
import { mulberry32 } from './util';
import { pbr, addSnowCover } from './materials';
import { addBox, Box } from './collide';
import { buildings, Building, boxMesh, wall, gableRoof, cloneHide, Opening } from './world';
import { spawnContainer, Container, containers } from './entities';
import { LOOTS } from './custom';

export const HOUSE_KINDS = ['Baracca', 'Casetta', 'Casolare', 'Baita'];
let M: { siding: THREE.MeshStandardMaterial[]; plank: THREE.MeshStandardMaterial; roof: THREE.Material[]; stone: THREE.Material; metal: THREE.Material; fabric: THREE.Material; log: THREE.Material } | null = null;
function mats() {
  if (M) return M;
  const siding = [0xb0a090, 0x8a7460, 0x9aa0a6, 0x7a5a48, 0xc8b8a0].map((t) => pbr('woodsiding006', 0.5, { tint: t }));
  const plank = pbr('planks025c', 0.5, { tint: 0xffffff, metal: 0 }); plank.emissive = new THREE.Color(0x1a1208);
  const roof = [0x7a6a58, 0x5a4a40, 0x6a6a70].map((t) => addSnowCover(pbr('planks025c', 0.5, { tint: t, metal: 0 }), 0.95));
  M = {
    siding, plank, roof,
    stone: addSnowCover(pbr('rock022', 1.0, { tint: 0x9a9690 }), 0.5),
    metal: new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: 0.6, metalness: 0.8 }),
    fabric: new THREE.MeshStandardMaterial({ color: 0x5b4a3a, roughness: 1 }),
    log: addSnowCover(pbr('bark014', 1, { tint: 0x9a8a70 }), 0.6),
  };
  return M;
}
export interface House { b: Building; cols: Box[]; floor: (typeof floors)[number]; crates: Container[]; w: number; d: number }
export interface HouseOpts { kind: number; seed: number; crates: boolean; loot: string }

/** build a house centred on (x, z), turned by rot quarter turns */
export function buildHouse(scene: THREE.Scene, x: number, z: number, rot: number, o: HouseOpts): House {
  const R = mulberry32(o.seed * 7919 + o.kind * 131 + 17);
  const m = mats();
  const kind = Math.max(0, Math.min(3, Math.round(o.kind)));
  const W = [4.4, 6.2, 9.5, 8.5][kind] + R() * [1.2, 1.4, 2.5, 1.5][kind];
  const D = [3.6, 5.0, 7.0, 6.5][kind] + R() * [0.8, 1.0, 1.2, 1.0][kind];
  const H = [2.3, 2.5, 2.8, 2.6][kind] + R() * 0.2;
  const q = ((Math.round(rot) % 4) + 4) % 4, ang = q * Math.PI / 2, ca = Math.round(Math.cos(ang)), sa = Math.round(Math.sin(ang));
  const toW = (lx: number, lz: number) => ({ x: x + lx * ca + lz * sa, z: z - lx * sa + lz * ca });
  const wW = q % 2 ? D : W, wD = q % 2 ? W : D;
  // the footing: the floor sits on the highest ground under the house, the stone goes down to the lowest
  let hi = -1e9, lo = 1e9;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    const px = x - wW / 2 - 0.3 + (wW + 0.6) * i / 4, pz = z - wD / 2 - 0.3 + (wD + 0.6) * j / 4;
    hi = Math.max(hi, placeGround(px, pz)); lo = Math.min(lo, heightAt(px, pz));
  }
  const g = new THREE.Group(); g.position.set(x, hi + 0.1, z); g.rotation.y = ang; scene.add(g);
  const b: Building = { name: 'house', group: g, minX: x - wW / 2, maxX: x + wW / 2, minZ: z - wD / 2, maxZ: z + wD / 2, hideMats: [], inside: false, windows: [], shelter: 0.85, lights: [] };
  buildings.push(b);
  const o0 = g.position;
  const siding = m.siding[Math.floor(R() * m.siding.length)];
  const up = cloneHide(siding, b);
  const foot = hi - lo + 0.45;
  boxMesh(W + 0.5, foot, D + 0.5, m.stone, 0, -foot / 2 + 0.02, 0, g, o0);
  boxMesh(W + 0.3, 0.25, D + 0.3, m.plank, 0, 0.05, 0, g, o0);
  // walls: one door on the front, windows scattered, a second room in the bigger houses
  const door = (len: number): Opening => ({ at: len * (0.3 + R() * 0.4), w: kind === 0 ? 1.0 : 1.1, door: true });
  const wins = (len: number, n: number): Opening[] => { const out: Opening[] = []; for (let i = 0; i < n; i++) out.push({ at: len * ((i + 0.5) / n) + (R() - 0.5) * 0.4, w: 0.8 + R() * 0.3 }); return out; };
  const nw = (len: number) => Math.max(0, Math.floor(len / 3.2) - (R() < 0.3 ? 1 : 0));
  const front = door(W);
  const fw = wins(W, nw(W)).filter((w) => Math.abs(w.at - front.at) > 1.3);
  const segs: [number, number, number, number, Opening[]][] = [
    [-W / 2, D / 2, W / 2, D / 2, [front, ...fw]],
    [-W / 2, -D / 2, W / 2, -D / 2, wins(W, nw(W))],
    [-W / 2, -D / 2, -W / 2, D / 2, wins(D, nw(D))],
    [W / 2, -D / 2, W / 2, D / 2, wins(D, nw(D))],
  ];
  if (kind >= 2) { const ix = (R() - 0.5) * W * 0.3; segs.push([ix, -D / 2, ix, D / 2, [{ at: D * (0.35 + R() * 0.3), w: 1.0, door: true }]]); }
  for (const sg of segs) wall(b, sg[0], sg[1], sg[2], sg[3], sg[4], siding, up, H, o0);
  gableRoof(b, W, D, H, 0.42 + R() * 0.18, cloneHide(m.roof[Math.floor(R() * m.roof.length)], b), up, o0);
  // colliders: the wall pieces between the doors, turned with the house
  const cols: Box[] = [];
  const addRect = (lx: number, lz: number, w: number, d: number) => { const c = toW(lx, lz); cols.push(addBox(c.x, c.z, q % 2 ? d : w, q % 2 ? w : d)); };
  for (const [ax, az, bx, bz, ops] of segs) {
    const alongX = az === bz, len = alongX ? Math.abs(bx - ax) : Math.abs(bz - az), s0 = alongX ? Math.min(ax, bx) : Math.min(az, bz);
    const holes = ops.filter((p) => p.door).map((p) => ({ a: p.at - p.w / 2, b: p.at + p.w / 2 })).sort((p, r) => p.a - r.a);
    let cur = 0; const pieces: [number, number][] = [];
    for (const h of holes) { if (h.a > cur) pieces.push([cur, h.a]); cur = h.b; }
    if (cur < len) pieces.push([cur, len]);
    for (const [a, bb] of pieces) { const c = s0 + (a + bb) / 2; if (alongX) addRect(c, az, bb - a, 0.3); else addRect(ax, c, 0.3, bb - a); }
  }
  // inside
  const fur = (kindF: string, lx: number, lz: number, r = 0) => {
    const f = new THREE.Group(); f.position.set(lx, 0.17, lz); f.rotation.y = r; g.add(f);
    const wp = new THREE.Vector3(lx, 0, lz).add(o0);
    if (kindF === 'table') { boxMesh(1.4, 0.08, 0.8, m.plank, 0, 0.76, 0, f, wp); for (const [a, c] of [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]]) boxMesh(0.08, 0.74, 0.08, m.plank, a, 0.37, c, f, wp); addRect(lx, lz, 1.3, 0.7); }
    else if (kindF === 'bed') { boxMesh(1.0, 0.35, 2.0, m.plank, 0, 0.18, 0, f, wp); boxMesh(0.9, 0.15, 1.9, m.fabric, 0, 0.42, 0, f, wp); addRect(lx, lz, 0.95, 1.95); }
    else if (kindF === 'stove') { boxMesh(0.8, 0.9, 0.7, m.metal, 0, 0.45, 0, f, wp); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, H, 8), m.metal); p.position.set(0, 0.9 + H / 2 - 0.1, -0.15); f.add(p); addRect(lx, lz, 0.8, 0.7); }
    else if (kindF === 'shelf') { for (let i = 0; i < 4; i++) boxMesh(1.3, 0.05, 0.35, m.plank, 0, 0.3 + i * 0.5, 0, f, wp); addRect(lx, lz, 1.3, 0.35); }
  };
  fur('bed', -W / 2 + 0.75, -D / 2 + 1.25);
  fur('table', W * 0.12, -D * 0.05);
  if (kind >= 1) fur('stove', W / 2 - 0.7, -D / 2 + 0.6);
  if (kind >= 1 && R() < 0.7) fur('shelf', -W * 0.1, -D / 2 + 0.35);
  if (kind >= 2) fur('bed', W / 2 - 0.75, D / 2 - 1.4);
  if (kind >= 1) { // chimney
    const cx = W / 2 - 0.7, cz = -D / 2 + 0.6;
    boxMesh(0.7, 1.6, 0.7, cloneHide(m.stone, b), cx, H + 1.3, cz, g, o0);
  }
  if (kind === 3) { // porch and woodpile
    boxMesh(W, 0.2, 1.6, m.plank, 0, 0.05, D / 2 + 0.85, g, o0);
    for (let i = 0; i < 9; i++) {
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.3, 8), m.log);
      lg.rotation.z = Math.PI / 2; lg.position.set(-W / 2 - 0.8, 0.18 + Math.floor(i / 3) * 0.3, -1 + (i % 3) * 0.34 + (Math.floor(i / 3) % 2) * 0.17); lg.castShadow = true; g.add(lg);
    }
    addRect(-W / 2 - 0.8, -0.6, 1.4, 1.2);
  }
  g.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  const floor = { minX: b.minX + 0.15, maxX: b.maxX - 0.15, minZ: b.minZ + 0.15, maxZ: b.maxZ - 0.15, y: o0.y + 0.17 };
  floors.push(floor);
  // crates to search
  const crates: Container[] = [];
  if (o.crates) {
    const n = kind === 0 ? 1 : kind === 1 ? 1 + (R() < 0.5 ? 1 : 0) : 2;
    const spots: [number, number][] = [[W / 2 - 0.6, D / 2 - 0.6], [-W / 2 + 0.6, D / 2 - 0.6]];
    for (let i = 0; i < n; i++) {
      const c = toW(spots[i][0], spots[i][1]);
      const ct = spawnContainer('ent', c.x, c.z, ang);
      ct.obj.position.y = floor.y + 0.02;
      const pool = LOOTS[o.loot] ?? LOOTS.mix;
      const k = 2 + Math.floor(R() * 3);
      for (let j = 0; j < k; j++) { const id = pool[Math.floor(R() * pool.length)]; ct.grid.add(id, 1 + Math.floor(R() * 2)); }
      crates.push(ct);
    }
  }
  return { b, cols, floor, crates, w: wW, d: wD };
}
export function removeHouse(h: House) {
  h.b.group.removeFromParent();
  for (const c of h.cols) c.active = false;
  const i = buildings.indexOf(h.b); if (i >= 0) buildings.splice(i, 1);
  const f = floors.indexOf(h.floor); if (f >= 0) floors.splice(f, 1);
  for (const c of h.crates) { c.obj.removeFromParent(); if (c.col) c.col.active = false; const k = containers.indexOf(c); if (k >= 0) containers.splice(k, 1); }
}
