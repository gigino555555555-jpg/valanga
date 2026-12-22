// Ground sculpting from the editor: raise (bare rock comes out of the snow) or dig (water fills the hole).
// Strokes are kept as brush dabs and replayed at boot, before anything is placed, so the world is built
// on the sculpted ground. While editing, everything standing in the changed area is moved with the ground.
import * as THREE from 'three';
import { grid, DL, WL, flatTargets, heightAt, refreshTerrainArea, initSculpt, liftAt, waterDepth, placeGround } from './terrain';
import { level, SculptStroke } from './leveldata';
import { fbm, smooth } from './util';
import { trees, layers, stumpMesh, Tree, sites, syncSite, type MapSite } from './world';
import { pickups, logs, containers, fires, Pickup, Log, Container, followSite } from './entities';
import { wakeLog } from './physics';
import { surfaceY } from './snowlayer';
import { props, refreshCol, Prop } from './custom';
import { syncWall } from './rockwall';
import { live, moveEnt } from './spawns';
import { refreshSnowArea } from './snowlayer';
import { plantsInBox, settle, buildVerges } from './roads';
import { rebuildWater, recordPonds } from './water';
import { settleGrass } from './grass';
import { stampRamps, rampBox } from './ramp';

export const SHAPES = ['Tondo', 'Roccioso', 'Squadrato'];
type Box = { x0: number; z0: number; x1: number; z1: number };

/** brush strength 0..1 at offset (dx, dz) from a dab */
function falloff(st: SculptStroke, dx: number, dz: number, wx: number, wz: number) {
  const r = st.r;
  if (st.s === 2) {
    const c = Math.cos(st.a), s = Math.sin(st.a);
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    return smooth(r, r * 0.86, Math.max(Math.abs(lx), Math.abs(lz)));
  }
  const d = Math.hypot(dx, dz);
  if (st.s === 1) {
    // rocky: ragged outline, uneven top and little ledges
    const rr = r * (0.82 + 0.4 * fbm(wx * 0.11 + 3.7, wz * 0.11 - 1.3, 3));
    let f = smooth(rr, rr * 0.4, d) * (0.82 + 0.36 * fbm(wx * 0.35 - 9, wz * 0.35 + 4, 2));
    const k = f * 4, fl = Math.floor(k);
    f = f * 0.35 + ((fl + smooth(0.55, 0.9, k - fl)) / 4) * 0.65;
    return Math.max(0, Math.min(1.15, f));
  }
  return smooth(r, r * 0.3, d);
}
/** houses, huts, camps and the start keep their flat ground */
function protect(x: number, z: number) {
  let p = 1;
  for (const f of flatTargets) p = Math.min(p, smooth(f.r * 0.7, f.r * 1.15, Math.hypot(x - f.x, z - f.z)));
  return p;
}
function dabBox(st: SculptStroke, x: number, z: number): Box { const R = st.r * (st.s === 2 ? 1.45 : 1.3) + 1; return { x0: x - R, z0: z - R, x1: x + R, z1: z + R }; }
const join = (a: Box | null, b: Box): Box => (a ? { x0: Math.min(a.x0, b.x0), z0: Math.min(a.z0, b.z0), x1: Math.max(a.x1, b.x1), z1: Math.max(a.z1, b.z1) } : { ...b });
function strokeBox(st: SculptStroke) { let b: Box | null = null; for (let k = 0; k < st.p.length; k += 2) b = join(b, dabBox(st, st.p[k], st.p[k + 1])); return b!; }

/** write one dab into the lift grid (raising keeps the highest, digging the deepest) */
function dab(st: SculptStroke, x: number, z: number, clip?: Box) {
  const { N, CELL, WORLD } = grid();
  let b = dabBox(st, x, z);
  if (clip) b = { x0: Math.max(b.x0, clip.x0), z0: Math.max(b.z0, clip.z0), x1: Math.min(b.x1, clip.x1), z1: Math.min(b.z1, clip.z1) };
  const i0 = Math.max(0, Math.ceil((b.x0 + WORLD) / CELL)), i1 = Math.min(N - 1, Math.floor((b.x1 + WORLD) / CELL));
  const j0 = Math.max(0, Math.ceil((b.z0 + WORLD) / CELL)), j1 = Math.min(N - 1, Math.floor((b.z1 + WORLD) / CELL));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const wx = -WORLD + i * CELL, wz = -WORLD + j * CELL;
    const f = falloff(st, wx - x, wz - z, wx, wz);
    if (f <= 0) continue;
    const v = st.h * f * protect(wx, wz), k = j * N + i;
    if (st.h > 0) { if (v > DL[k]) DL[k] = v; } else if (v < DL[k]) DL[k] = v;
  }
}
/** H = generated ground + lift, inside the box */
function bake(b: Box) {
  const { N, CELL, WORLD, H, H0 } = grid();
  const i0 = Math.max(0, Math.floor((b.x0 + WORLD) / CELL)), i1 = Math.min(N - 1, Math.ceil((b.x1 + WORLD) / CELL));
  const j0 = Math.max(0, Math.floor((b.z0 + WORLD) / CELL)), j1 = Math.min(N - 1, Math.ceil((b.z1 + WORLD) / CELL));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * N + i; H[k] = H0[k] + DL[k]; }
}
/** redo every stroke touching the box (undo, clear) */
function replay(b: Box) {
  const { N, CELL, WORLD } = grid();
  const i0 = Math.max(0, Math.floor((b.x0 + WORLD) / CELL)), i1 = Math.min(N - 1, Math.ceil((b.x1 + WORLD) / CELL));
  const j0 = Math.max(0, Math.floor((b.z0 + WORLD) / CELL)), j1 = Math.min(N - 1, Math.ceil((b.z1 + WORLD) / CELL));
  for (let j = j0; j <= j1; j++) DL.fill(0, j * N + i0, j * N + i1 + 1);
  const clip = { x0: -WORLD + i0 * CELL - 0.01, x1: -WORLD + i1 * CELL + 0.01, z0: -WORLD + j0 * CELL - 0.01, z1: -WORLD + j1 * CELL + 0.01 };
  for (const st of level.sculpt) for (let k = 0; k < st.p.length; k += 2) {
    const db = dabBox(st, st.p[k], st.p[k + 1]);
    if (db.x0 <= clip.x1 && db.x1 >= clip.x0 && db.z0 <= clip.z1 && db.z1 >= clip.z0) dab(st, st.p[k], st.p[k + 1], clip);
  }
  stampRamps(clip);
  bake(b);
}

/** ponds: every dug hollow fills with water up to its lowest rim */
export function computeWater() {
  const { N, H, H0 } = grid();
  WL.fill(-1e9);
  const seen = new Uint8Array(N * N);
  const q: number[] = [];
  for (let s = 0; s < N * N; s++) {
    if (seen[s] || DL[s] > -0.35) continue;
    // the dug hollow
    const comp: number[] = []; q.length = 0; q.push(s); seen[s] = 1;
    while (q.length) {
      const k = q.pop()!; comp.push(k);
      const i = k % N, j = (k / N) | 0;
      for (const n of [i > 0 ? k - 1 : -1, i < N - 1 ? k + 1 : -1, j > 0 ? k - N : -1, j < N - 1 ? k + N : -1]) if (n >= 0 && !seen[n] && DL[n] < -0.12) { seen[n] = 1; q.push(n); }
    }
    // lowest point of its rim, and its bottom
    let rim = 1e9, bottom = 1e9, top0 = -1e9;
    const inC = new Set(comp);
    for (const k of comp) {
      bottom = Math.min(bottom, H[k]); top0 = Math.max(top0, H0[k]);
      const i = k % N;
      for (const n of [i > 0 ? k - 1 : -1, i < N - 1 ? k + 1 : -1, k - N, k + N]) if (n >= 0 && n < N * N && !inC.has(n)) rim = Math.min(rim, H[n]);
    }
    const lv = Math.min(rim - 0.12, top0 - 0.1);
    if (lv < bottom + 0.15) continue; // it drains away down the slope
    // fill: cells of the hollow (and a ring around it) that lie below the water line
    for (const k of comp) if (H[k] < lv + 0.4) WL[k] = lv;
    for (let pass = 0; pass < 2; pass++) for (const k of comp) {
      const i = k % N;
      for (const n of [i > 0 ? k - 1 : -1, i < N - 1 ? k + 1 : -1, k - N, k + N]) if (n >= 0 && n < N * N && WL[n] < -1e8 && H[n] < lv + 0.5) WL[n] = lv;
    }
  }
  recordPonds();
}

/** at boot, right after the heights. Yields so the loading bar can paint while the strokes are replayed. */
export async function initSculptBoot(onProgress?: (f: number) => void) {
  initSculpt();
  const { WORLD } = grid();
  const strokes = level.sculpt;
  const n = Math.max(1, strokes.length);
  for (let i = 0; i < strokes.length; i++) {
    const st = strokes[i];
    for (let k = 0; k < st.p.length; k += 2) dab(st, st.p[k], st.p[k + 1]);
    if ((i & 3) === 3) {
      onProgress?.(i / n);
      await new Promise((r) => requestAnimationFrame(r));
    }
  }
  if (strokes.length) bake({ x0: -WORLD, z0: -WORLD, x1: WORLD, z1: WORLD });
  if (level.ramps?.length) {
    stampRamps();
    bake({ x0: -WORLD, z0: -WORLD, x1: WORLD, z1: WORLD });
  }
  computeWater();
  onProgress?.(1);
}

// ---- keeping the world on the ground while sculpting
const _m = new THREE.Matrix4();
type Snap = { y0: number; x: number; z: number; set: (dy: number) => void };
// offset from the rock top or the pond surface, captured once per stroke before the ground moves
const clingSeen = new Set<object>();
const clings: { x: number; z: number; off: number; set: (y: number) => void }[] = [];
function rememberCling(key: object, x: number, z: number, y: number, set: (y: number) => void) {
  if (clingSeen.has(key)) return;
  clingSeen.add(key);
  clings.push({ x, z, off: y - placeGround(x, z), set });
}
function applyClings() {
  for (const c of clings) c.set(placeGround(c.x, c.z) + c.off);
  clings.length = 0; clingSeen.clear();
}
function clearClings() { clings.length = 0; clingSeen.clear(); }
function writeFixtureY(id: string | undefined, y: number, locked: boolean) {
  if (!locked || !id || !level.fixtures) return;
  const fe = level.fixtures.find((e) => e.id === id);
  if (fe?.p) fe.p[1] = +y.toFixed(3);
}
/** a house the creator moved keeps its crates glued to it */
function glueSite(s: MapSite) {
  syncSite(s);
  followSite(s.id);
  const ed = level.sites.find((x) => x.id === s.id);
  if (ed?.p) ed.p[1] = +s.obj.position.y.toFixed(3);
  for (const c of containers) {
    if (c.siteId !== s.id || c.locked || c.state !== 'ground' || !c.editId) continue;
    const fe = level.fixtures?.find((e) => e.id === c.editId);
    if (!fe?.p) continue;
    fe.p[0] = +c.obj.position.x.toFixed(3); fe.p[1] = +c.obj.position.y.toFixed(3); fe.p[2] = +c.obj.position.z.toFixed(3);
  }
}
function gather(b: Box): Snap[] {
  const out: Snap[] = [];
  const inside = (x: number, z: number) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
  const add = (x: number, z: number, set: (dy: number) => void) => { if (inside(x, z)) out.push({ x, z, y0: heightAt(x, z), set }); };
  for (const t of trees) {
    if (!t.alive) continue;
    add(t.x, t.z, (dy) => {
      t.h += dy;
      for (const a of level.trees.added) if (a.p[1] != null && Math.abs((a.p[0] ?? 0) - t.x) < 0.02 && Math.abs((a.p[2] ?? 0) - t.z) < 0.02) a.p[1] = +((a.p[1] as number) + dy).toFixed(3);
      for (const e of level.trees.edits) if (e.p && Math.abs(e.p[0] - t.x) < 0.02 && Math.abs(e.p[2] - t.z) < 0.02) e.p[1] = +(e.p[1] + dy).toFixed(3);
      for (const r of t.refs) { const im = r.c.meshes.get(r.r.k); if (!im) continue; im.getMatrixAt(r.r.i, _m); _m.elements[13] += dy; im.setMatrixAt(r.r.i, _m); im.instanceMatrix.needsUpdate = true; }
    });
    if (addedTree(t) && inside(t.x, t.z)) {
      const y0 = t.h;
      rememberCling(t, t.x, t.z, y0, (ny) => {
        const dy = ny - t.h;
        if (Math.abs(dy) < 1e-4) return;
        t.h = ny;
        for (const a of level.trees.added) if (Math.abs((a.p[0] ?? 0) - t.x) < 0.2 && Math.abs((a.p[2] ?? 0) - t.z) < 0.2) a.p[1] = +ny.toFixed(3);
        for (const r of t.refs) { const im = r.c.meshes.get(r.r.k); if (!im) continue; im.getMatrixAt(r.r.i, _m); _m.elements[13] += dy; im.setMatrixAt(r.r.i, _m); im.instanceMatrix.needsUpdate = true; }
      });
    }
  }
  [...layers.rocks, ...layers.plants].forEach((c, li) => {
    for (const [k, list] of c.buckets) {
      const im = c.meshes.get(k); if (!im) continue;
      list.forEach((o, i) => {
        const e = o.elements, x = e[12], z = e[14], y = e[13];
        add(x, z, (dy) => {
          o.elements[13] += dy;
          im.getMatrixAt(i, _m); if (_m.elements[0] !== 0 || _m.elements[5] !== 0) { _m.elements[13] += dy; im.setMatrixAt(i, _m); }
          im.instanceMatrix.needsUpdate = true;
          const ed = level.props.edits.find((q) => q.l === li && q.k === k && q.i === i); if (ed?.p) ed.p[1] = +(ed.p[1] + dy).toFixed(3);
        });
        if (!addedInst(li, x, z) || !inside(x, z)) return;
        rememberCling(o, x, z, y, (ny) => {
          o.elements[13] = ny;
          im.getMatrixAt(i, _m);
          if (_m.elements[0] !== 0 || _m.elements[5] !== 0) { _m.elements[13] = ny; im.setMatrixAt(i, _m); im.instanceMatrix.needsUpdate = true; }
          for (const a of level.props.added ?? []) if (!a.del && a.l === li && Math.abs(a.p[0] - x) < 0.2 && Math.abs(a.p[2] - z) < 0.2) a.p[1] = +ny.toFixed(3);
        });
      });
    }
  });
  for (let i = 0; i < stumpMesh.count; i++) { stumpMesh.getMatrixAt(i, _m); const e = _m.elements; add(e[12], e[14], (dy) => { stumpMesh.getMatrixAt(i, _m); _m.elements[13] += dy; stumpMesh.setMatrixAt(i, _m); stumpMesh.instanceMatrix.needsUpdate = true; }); }
  for (const c of containers) {
    if (c.name !== 'model') add(c.pos.x, c.pos.z, (dy) => { c.obj.position.y += dy; if (c.pos !== c.obj.position) c.pos.y += dy; });
    if (c.name === 'model' || !placedCrate(c) || !inside(c.pos.x, c.pos.z)) continue;
    const y = c.obj.position.y;
    rememberCling(c, c.pos.x, c.pos.z, y, (ny) => {
      c.obj.position.y = ny; if (c.pos !== c.obj.position) c.pos.y = ny;
      writeFixtureY(c.editId, ny, !!c.locked);
    });
  }
  for (const f of fires) {
    add(f.pos.x, f.pos.z, (dy) => { f.obj.position.y += dy; if (f.pos !== f.obj.position) f.pos.y += dy; if (f.light.pos !== f.pos && f.light.pos !== f.obj.position) f.light.pos.y += dy; });
    if ((!f.locked && !f.editId?.startsWith('copia:')) || !inside(f.pos.x, f.pos.z)) continue;
    const y = f.obj.position.y;
    rememberCling(f, f.pos.x, f.pos.z, y, (ny) => {
      f.obj.position.y = ny;
      if (f.pos !== f.obj.position) f.pos.y = ny;
      if (f.light.pos !== f.pos && f.light.pos !== f.obj.position) f.light.pos.y = ny + 0.9;
      writeFixtureY(f.editId, ny, !!f.locked);
    });
  }
  for (const pr of props) {
    add(pr.obj.position.x, pr.obj.position.z, (dy) => { pr.obj.position.y += dy; pr.place.p[1] = pr.obj.position.y; refreshCol(pr); });
    if (!inside(pr.obj.position.x, pr.obj.position.z)) continue;
    const y = pr.obj.position.y, x = pr.obj.position.x, z = pr.obj.position.z;
    rememberCling(pr, x, z, y, (ny) => { pr.obj.position.y = ny; pr.place.p[1] = +ny.toFixed(3); refreshCol(pr); });
  }
  for (const l of logs) if (l.placed && l.state === 'ground') {
    add(l.pos.x, l.pos.z, (dy) => { l.obj.position.y += dy; });
    if (!inside(l.pos.x, l.pos.z)) continue;
    const y = l.obj.position.y;
    rememberCling(l, l.pos.x, l.pos.z, y, (ny) => { l.obj.position.y = ny; });
  }
  for (const p of pickups) if (p.placed) {
    add(p.pos.x, p.pos.z, (dy) => { p.obj.position.y += dy; p.glow.position.y += dy; });
    if (!inside(p.pos.x, p.pos.z)) continue;
    const y = p.obj.position.y;
    rememberCling(p, p.pos.x, p.pos.z, y, (ny) => { p.obj.position.y = ny; p.glow.position.y = ny + 0.3; });
  }
  for (const s of sites) {
    if (!s.obj.visible) continue;
    const ed = level.sites.find((x) => x.id === s.id);
    if (!ed || ed.del || !ed.p) continue;
    const x = s.obj.position.x, z = s.obj.position.z, y = s.obj.position.y;
    add(x, z, (dy) => { s.obj.position.y += dy; glueSite(s); });
    if (inside(x, z)) rememberCling(s, x, z, y, (ny) => { s.obj.position.y = ny; glueSite(s); });
  }
  for (const w of level.walls) {
    const y = w.y;
    add(w.x, w.z, (dy) => { w.y = +(w.y + dy).toFixed(3); syncWall(w); });
    if (inside(w.x, w.z)) rememberCling(w, w.x, w.z, y, (ny) => { w.y = +ny.toFixed(3); syncWall(w); });
  }
  for (const e of level.ents) {
    const x = e.p[0], z = e.p[2];
    if (!inside(x, z)) continue;
    const L = live.get(e.id), house = L?.house;
    if (house) {
      const hy = house.b.group.position.y;
      add(x, z, (dy) => { house.b.group.position.y += dy; });
      rememberCling(house, x, z, hy, (ny) => { house.b.group.position.y = ny; });
    }
    const base = e.p[1] || placeGround(x, z);
    rememberCling(e, x, z, base, (ny) => { e.p[1] = +ny.toFixed(3); moveEnt(e); });
    add(x, z, (dy) => { e.p[1] = +((e.p[1] || base) + dy).toFixed(3); moveEnt(e); });
  }
  return out;
}
function after(b: Box, snaps: Snap[]) {
  bake(b);
  for (const s of snaps) { const dy = heightAt(s.x, s.z) - s.y0; if (Math.abs(dy) > 1e-4) s.set(dy); }
  refreshTerrainArea(b.x0, b.z0, b.x1, b.z1);
  refreshSnowArea(b.x0 - 1, b.z0 - 1, b.x1 + 1, b.z1 + 1, true);
  settle(b);
  treesInBox(b);
}

// ---- ponds and bare rock clear what the valley already had (trees, rocks, bushes, stumps,
// pickups, logs, crates). Anything the creator added afterwards stays where they put it,
// and comes back if a pond or a rock that had swallowed an old one is undone.
const LIFT_MAX = 0.6, WATER_MAX = 0.03;
const blockedPt = (x: number, z: number) => liftAt(x, z) > LIFT_MAX || waterDepth(x, z) > WATER_MAX;
/** is this spot (with this footprint radius) in water or on raised rock? */
export function sculptBlocked(x: number, z: number, r = 0) {
  if (blockedPt(x, z)) return true;
  if (r < 0.3) return false;
  const d = r * 0.7;
  return blockedPt(x + d, z) || blockedPt(x - d, z) || blockedPt(x, z + d) || blockedPt(x, z - d);
}
const sculptHid = new Map<Tree, { ms: THREE.Matrix4[]; g0: number }>();
const rockHid = new Set<string>();
const stumpHid = new Map<number, { m: THREE.Matrix4; g0: number }>();
const pickHid: Pickup[] = [], logHid: Log[] = [], contHid: Container[] = [], propHid: Prop[] = [];
const hidG0 = new WeakMap<object, number>(); // ground height when it was taken away
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
function addedTree(t: Tree) {
  for (const a of level.trees.added) if (Math.abs((a.p[0] ?? 0) - t.x) < 0.2 && Math.abs((a.p[2] ?? 0) - t.z) < 0.2) return true;
  return false;
}
function addedInst(li: number, x: number, z: number) {
  for (const a of level.props.added ?? []) if (!a.del && a.l === li && Math.abs(a.p[0] - x) < 0.2 && Math.abs(a.p[2] - z) < 0.2) return true;
  return false;
}
/** a crate the creator added, moved, or that belongs to a house still standing */
function placedCrate(c: Container) {
  if (c.name === 'model') return false;
  if (c.locked || c.editId?.startsWith('copia:')) return true;
  if (c.siteId && sites.some((s) => s.id === c.siteId && s.obj.visible)) return true;
  return c.name === 'ent' && !c.siteId;
}
export function treesInBox(b: Box | null) {
  const out = (x: number, z: number) => !!b && (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1);
  // trees that were already in the valley. Ones added in the editor stay.
  for (const t of trees) {
    if (out(t.x, t.z)) continue;
    const hid = sculptHid.get(t);
    if (addedTree(t)) {
      if (hid) {
        t.refs.forEach((r, i) => { const im = r.c.meshes.get(r.r.k); if (!im) return; im.setMatrixAt(r.r.i, hid.ms[i]); im.instanceMatrix.needsUpdate = true; });
        t.alive = true; t.col.active = true; sculptHid.delete(t);
      }
      continue;
    }
    const blocked = sculptBlocked(t.x, t.z, 0.4 * t.s);
    if (blocked && !hid && t.alive) {
      const ms = t.refs.map((r) => { const m = new THREE.Matrix4(); r.c.meshes.get(r.r.k)?.getMatrixAt(r.r.i, m); return m; });
      sculptHid.set(t, { ms, g0: heightAt(t.x, t.z) });
      for (const r of t.refs) r.c.hide(r.r);
      t.alive = false; t.col.active = false;
    } else if (!blocked && hid) {
      const dy = heightAt(t.x, t.z) - hid.g0;
      t.refs.forEach((r, i) => { const im = r.c.meshes.get(r.r.k); if (!im) return; const m = hid.ms[i]; m.elements[13] += dy; im.setMatrixAt(r.r.i, m); im.instanceMatrix.needsUpdate = true; });
      t.h += dy; t.alive = true; t.col.active = true;
      sculptHid.delete(t);
    }
  }
  // the valley's rocks. Copies the creator added stay.
  layers.rocks.forEach((c, li) => {
    for (const [k, list] of c.buckets) {
      const im = c.meshes.get(k); if (!im) continue;
      let changed = false;
      for (let i = 0; i < list.length; i++) {
        const e = level.props.edits.find((x) => x.l === li && x.k === k && x.i === i);
        if (e?.del) continue;
        const o = list[i].elements;
        const x = e?.p ? e.p[0] : o[12], z = e?.p ? e.p[2] : o[14];
        if (out(x, z)) continue;
        const key = `${li}|${k}|${i}`;
        const r = e?.s ? Math.max(e.s[0], e.s[2]) : Math.max(Math.hypot(o[0], o[1], o[2]), Math.hypot(o[8], o[9], o[10]));
        const blocked = sculptBlocked(x, z, r * 0.8);
        const hid = rockHid.has(key), col = layers.rockColAt.get(key);
        if (addedInst(li, x, z)) {
          if (hid) { list[i].decompose(_p, _q, _s); if (e?.p) _p.fromArray(e.p); if (e?.q) _q.fromArray(e.q); if (e?.s) _s.fromArray(e.s); im.setMatrixAt(i, _m.compose(_p, _q, _s)); rockHid.delete(key); if (col) col.active = true; changed = true; }
          continue;
        }
        if (blocked && !hid) { im.setMatrixAt(i, ZERO); rockHid.add(key); if (col) col.active = false; changed = true; }
        else if (!blocked && hid) {
          list[i].decompose(_p, _q, _s);
          if (e?.p) _p.fromArray(e.p); if (e?.q) _q.fromArray(e.q); if (e?.s) _s.fromArray(e.s);
          im.setMatrixAt(i, _m.compose(_p, _q, _s)); rockHid.delete(key); if (col) col.active = true; changed = true;
        }
      }
      if (changed) im.instanceMatrix.needsUpdate = true;
    }
  });
  // bushes (the first plant layer). Grass stays. Bushes the creator added stay too.
  const bushLi = layers.rocks.length;
  const bush = layers.plants[0];
  if (bush) {
    for (const [k, list] of bush.buckets) {
      const im = bush.meshes.get(k); if (!im) continue;
      let changed = false;
      for (let i = 0; i < list.length; i++) {
        const e = level.props.edits.find((x) => x.l === bushLi && x.k === k && x.i === i);
        if (e?.del) continue;
        const o = list[i].elements;
        const x = e?.p ? e.p[0] : o[12], z = e?.p ? e.p[2] : o[14];
        if (out(x, z)) continue;
        const key = `bush|${k}|${i}`;
        const blocked = sculptBlocked(x, z, 0.7);
        const hid = rockHid.has(key);
        if (addedInst(bushLi, x, z)) {
          if (hid) { list[i].decompose(_p, _q, _s); if (e?.p) _p.fromArray(e.p); if (e?.q) _q.fromArray(e.q); if (e?.s) _s.fromArray(e.s); im.setMatrixAt(i, _m.compose(_p, _q, _s)); rockHid.delete(key); changed = true; }
          continue;
        }
        if (blocked && !hid) { im.setMatrixAt(i, ZERO); rockHid.add(key); changed = true; }
        else if (!blocked && hid) {
          list[i].decompose(_p, _q, _s);
          if (e?.p) _p.fromArray(e.p); if (e?.q) _q.fromArray(e.q); if (e?.s) _s.fromArray(e.s);
          im.setMatrixAt(i, _m.compose(_p, _q, _s)); rockHid.delete(key); changed = true;
        }
      }
      if (changed) im.instanceMatrix.needsUpdate = true;
    }
  }
  // stumps
  let sch = false;
  for (let i = 0; i < stumpMesh.count; i++) {
    const hid = stumpHid.get(i);
    let x: number, z: number;
    if (hid) { x = hid.m.elements[12]; z = hid.m.elements[14]; } else { stumpMesh.getMatrixAt(i, _m); x = _m.elements[12]; z = _m.elements[14]; if (_m.elements[0] === 0) continue; }
    if (out(x, z)) continue;
    const blocked = sculptBlocked(x, z);
    if (blocked && !hid) { stumpHid.set(i, { m: _m.clone(), g0: heightAt(x, z) }); stumpMesh.setMatrixAt(i, ZERO); sch = true; }
    else if (!blocked && hid) { hid.m.elements[13] += heightAt(x, z) - hid.g0; stumpMesh.setMatrixAt(i, hid.m); stumpHid.delete(i); sch = true; }
  }
  if (sch) stumpMesh.instanceMatrix.needsUpdate = true;
  // things to pick up that were already lying in the valley
  for (const p of [...pickHid]) if (p.placed) { pickHid.splice(pickHid.indexOf(p), 1); if (!pickups.includes(p)) pickups.push(p); p.obj.visible = true; p.glow.visible = true; }
  for (const p of [...pickups]) if (!p.placed && !out(p.pos.x, p.pos.z) && sculptBlocked(p.pos.x, p.pos.z)) { pickups.splice(pickups.indexOf(p), 1); p.obj.visible = false; p.glow.visible = false; pickHid.push(p); }
  for (const p of [...pickHid]) if (!out(p.pos.x, p.pos.z) && !sculptBlocked(p.pos.x, p.pos.z)) {
    pickHid.splice(pickHid.indexOf(p), 1); pickups.push(p); p.obj.visible = true; p.glow.visible = true;
    p.obj.position.y = surfaceY(p.pos.x, p.pos.z) - 0.04; p.glow.position.y = p.obj.position.y + 0.3;
  }
  // logs that were already on the ground
  for (const l of [...logHid]) if (l.placed) { logHid.splice(logHid.indexOf(l), 1); if (!logs.includes(l)) logs.push(l); l.obj.visible = true; }
  for (const l of [...logs]) if (l.state === 'ground' && !l.placed && !out(l.pos.x, l.pos.z) && sculptBlocked(l.pos.x, l.pos.z, 1)) { logs.splice(logs.indexOf(l), 1); l.obj.visible = false; logHid.push(l); }
  for (const l of [...logHid]) if (!out(l.pos.x, l.pos.z) && !sculptBlocked(l.pos.x, l.pos.z, 1)) {
    logHid.splice(logHid.indexOf(l), 1); logs.push(l); l.obj.visible = true; l.obj.position.y = surfaceY(l.pos.x, l.pos.z) + 0.6; wakeLog(l);
  }
  // crates that were already in the valley (not the ones inside a placed model, and not ones the creator added)
  const propConts = new Set(props.map((pr) => pr.cont).concat(propHid.map((pr) => pr.cont)));
  for (const c of [...contHid]) if (placedCrate(c)) { contHid.splice(contHid.indexOf(c), 1); if (!containers.includes(c)) containers.push(c); c.obj.visible = true; }
  for (const c of [...containers]) if (!propConts.has(c) && !placedCrate(c) && !out(c.pos.x, c.pos.z) && sculptBlocked(c.pos.x, c.pos.z, 0.5)) { containers.splice(containers.indexOf(c), 1); c.obj.visible = false; hidG0.set(c, heightAt(c.pos.x, c.pos.z)); contHid.push(c); }
  for (const c of [...contHid]) if (!out(c.pos.x, c.pos.z) && !sculptBlocked(c.pos.x, c.pos.z, 0.5)) { contHid.splice(contHid.indexOf(c), 1); containers.push(c); c.obj.visible = true;
    const dy = heightAt(c.pos.x, c.pos.z) - (hidG0.get(c) ?? heightAt(c.pos.x, c.pos.z)); c.obj.position.y += dy; if (c.pos !== c.obj.position) c.pos.y += dy;
  }
  // models, crates and the rest placed from the editor stay on the rock or in the water
  for (const pr of [...propHid]) {
    if (!level.models.placed.includes(pr.place)) { propHid.splice(propHid.indexOf(pr), 1); pr.obj.removeFromParent(); continue; }
    propHid.splice(propHid.indexOf(pr), 1); props.push(pr); pr.obj.visible = true; pr.awake = true; pr.still = 0;
    if (pr.cont && !containers.includes(pr.cont)) containers.push(pr.cont);
    refreshCol(pr);
  }
}

// ---- editing
let cur: SculptStroke | null = null, pend: Box | null = null;
let onChange: (() => void) | null = null;
export function onSculptChanged(f: () => void) { onChange = f; }
function finish(b: Box | null) {
  computeWater();
  rebuildWater();
  applyClings();
  if (b) { plantsInBox(b); treesInBox(b); settle(b); settleGrass(b); refreshSnowArea(b.x0, b.z0, b.x1, b.z1, true); }
  buildVerges();
  onChange?.();
}
function put(st: SculptStroke, x: number, z: number) {
  const b = dabBox(st, x, z);
  const snaps = gather(b);
  dab(st, x, z);
  after(b, snaps);
  pend = join(pend, b);
}
export function beginSculpt(s: number, r: number, h: number, a: number, x: number, z: number) {
  cur = { s, r: +r.toFixed(2), h: +h.toFixed(2), a: +a.toFixed(3), p: [+x.toFixed(2), +z.toFixed(2)] };
  level.sculpt.push(cur);
  pend = null;
  clearClings();
  put(cur, x, z);
}
export function extendSculpt(x: number, z: number) {
  if (!cur) return;
  const p = cur.p, lx = p[p.length - 2], lz = p[p.length - 1];
  const step = Math.max(0.7, cur.r * 0.3), d = Math.hypot(x - lx, z - lz);
  if (d < step) return;
  const n = Math.floor(d / step);
  for (let i = 1; i <= n; i++) {
    const px = +(lx + ((x - lx) * i) / n).toFixed(2), pz = +(lz + ((z - lz) * i) / n).toFixed(2);
    p.push(px, pz); put(cur, px, pz);
  }
}
export function endSculpt() { if (!cur) return; cur = null; const b = pend; pend = null; finish(b); }
function redo(b: Box) { clearClings(); const snaps = gather(b); replay(b); after(b, snaps); finish(b); }
export function undoSculpt() { const st = level.sculpt.pop(); if (!st) return false; redo(strokeBox(st)); return true; }
export function placeRamp(ax: number, az: number, bx: number, bz: number, w: number, bank: number, shape: number, h: number, snap: boolean) {
  const L = Math.hypot(bx - ax, bz - az);
  if (L < 1.2) return false;
  const gA = heightAt(ax, az), gB = heightAt(bx, bz);
  const ya = snap ? gA : gA + h;
  const yb = snap ? gA + h : gB + h;
  const stroke = {
    s: Math.max(0, Math.min(2, shape | 0)),
    w: +w.toFixed(2), bank: +bank.toFixed(2), h: +h.toFixed(2), snap: snap ? 1 : 0,
    ya: +ya.toFixed(3), yb: +yb.toFixed(3),
    ax: +ax.toFixed(2), az: +az.toFixed(2), bx: +bx.toFixed(2), bz: +bz.toFixed(2),
  };
  (level.ramps ??= []).push(stroke);
  redo(rampBox(stroke));
  return true;
}
export function undoRamp() {
  if (!level.ramps?.length) return false;
  const r = level.ramps.pop(); if (!r) return false;
  redo(rampBox(r));
  return true;
}
export function clearSculpt() {
  if (!level.sculpt.length && !(level.ramps?.length)) return false;
  let b: Box | null = null;
  for (const st of level.sculpt) b = join(b, strokeBox(st));
  for (const r of level.ramps ?? []) b = join(b, rampBox(r));
  level.sculpt.length = 0;
  if (level.ramps) level.ramps.length = 0;
  redo(b ?? { x0: 0, z0: 0, x1: 0, z1: 0 });
  return true;
}
/** brush outline for the editor cursor: radius per angle (round/rocky) or a square */
export function brushOutline(s: number, r: number, a: number, cx: number, cz: number, n: number, out: (i: number, x: number, z: number) => void) {
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    let rr = r;
    if (s === 2) { const c = Math.abs(Math.cos(t - a)), sn = Math.abs(Math.sin(t - a)); rr = r / Math.max(c, sn); }
    else if (s === 1) rr = r * (0.82 + 0.4 * fbm((cx + Math.cos(t) * r) * 0.11 + 3.7, (cz + Math.sin(t) * r) * 0.11 - 1.3, 3));
    out(i, cx + Math.cos(t) * rr, cz + Math.sin(t) * rr);
  }
}
