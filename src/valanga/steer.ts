// Shared horizontal steering for every animal and raider.
// XZ never shrinks because of a slope normal. Y is applied afterwards.
import * as THREE from 'three';
import { heightAt, floorAt, terrainFaceAt, PLAY } from './terrain';
import { surfaceY } from './snowlayer';
import { caveGround } from './caves';
import { rampZone, rampCarriageY, rampEscape } from './ramp';
import { deckAt, wallAxes, WALL_THICK } from './rockwall';
import { level } from './leveldata';
import { forEachCol, type Col } from './collide';
import { logs } from './entities';
import { props } from './custom';
import { navFlowAt, navLineBlocked, steerNav, NAV_FAR, type NavKind } from './nav';

const REACH = 3.2;
const SIDE_DEG = 80;
const SIDE_HOLD = 1.1;
const STUCK_T = 0.35;
const STUCK_M = 0.12;
const CELL = 8;

export interface BridgeSpan {
  id: string;
  x: number;
  z: number;
  yaw: number;
  length: number;
  width: number;
  y: number;
  repaired: boolean;
}

interface Circ { t: 'c'; x: number; z: number; r: number; ok: () => boolean }
interface Obb { t: 'b'; cx: number; cz: number; hx: number; hz: number; c: number; s: number; ok: () => boolean }
type Obs = Circ | Obb;

interface Mem {
  side: number;
  sideT: number;
  winT: number;
  winM: number;
  wishX: number;
  wishZ: number;
}

const bridges: BridgeSpan[] = [];
const obs: Obs[] = [];
const buckets = new Map<number, number[]>();
const _n = new THREE.Vector3();
const _p = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const mem = new WeakMap<object, Mem>();

function slot(who: object): Mem {
  let s = mem.get(who);
  if (!s) {
    s = { side: 0, sideT: 0, winT: 0, winM: 0, wishX: 0, wishZ: 1 };
    mem.set(who, s);
  }
  return s;
}

function key(i: number, j: number) { return (i + 1000) * 4000 + (j + 1000); }

/** three.js yaw: local +X maps to (cos, -sin) on the ground */
function yawAxes(yaw: number) {
  return { c: Math.cos(yaw), s: -Math.sin(yaw) };
}

function addObs(o: Obs) {
  const i = obs.length;
  obs.push(o);
  let x0: number, x1: number, z0: number, z1: number;
  if (o.t === 'c') { x0 = o.x - o.r; x1 = o.x + o.r; z0 = o.z - o.r; z1 = o.z + o.r; }
  else {
    const ext = Math.hypot(o.hx, o.hz);
    x0 = o.cx - ext; x1 = o.cx + ext; z0 = o.cz - ext; z1 = o.cz + ext;
  }
  for (let ix = Math.floor(x0 / CELL); ix <= Math.floor(x1 / CELL); ix++) {
    for (let iz = Math.floor(z0 / CELL); iz <= Math.floor(z1 / CELL); iz++) {
      const k = key(ix, iz);
      let a = buckets.get(k);
      if (!a) buckets.set(k, (a = []));
      a.push(i);
    }
  }
}

function near(x: number, z: number, r: number, fn: (o: Obs) => void) {
  const seen = new Set<number>();
  for (let ix = Math.floor((x - r) / CELL); ix <= Math.floor((x + r) / CELL); ix++) {
    for (let iz = Math.floor((z - r) / CELL); iz <= Math.floor((z + r) / CELL); iz++) {
      const a = buckets.get(key(ix, iz));
      if (!a) continue;
      for (const i of a) {
        if (seen.has(i)) continue;
        seen.add(i);
        const o = obs[i];
        if (o.ok()) fn(o);
      }
    }
  }
}

/** overlap against the baked footprint. `pad` is agentRadius + 0.35. */
function overlap(px: number, pz: number, pad: number): { nx: number; nz: number; pen: number } | null {
  let best: { nx: number; nz: number; pen: number } | null = null;
  near(px, pz, pad + 8, (o) => {
    if (o.t === 'c') {
      const dx = px - o.x, dz = pz - o.z;
      const d = Math.hypot(dx, dz);
      const m = o.r + pad;
      if (d >= m) return;
      const pen = m - d;
      const nx = d > 1e-5 ? dx / d : 1;
      const nz = d > 1e-5 ? dz / d : 0;
      if (!best || pen > best.pen) best = { nx, nz, pen };
      return;
    }
    const dx = px - o.cx, dz = pz - o.cz;
    const lx = dx * o.c + dz * o.s;
    const lz = -dx * o.s + dz * o.c;
    const hx = o.hx + pad, hz = o.hz + pad;
    if (Math.abs(lx) >= hx || Math.abs(lz) >= hz) return;
    const penX = hx - Math.abs(lx);
    const penZ = hz - Math.abs(lz);
    let nx: number, nz: number, pen: number;
    if (penZ <= penX) {
      const sgn = lz >= 0 ? 1 : -1;
      nx = -o.s * sgn; nz = o.c * sgn; pen = penZ;
    } else {
      const sgn = lx >= 0 ? 1 : -1;
      nx = o.c * sgn; nz = o.s * sgn; pen = penX;
    }
    if (!best || pen > best.pen) best = { nx, nz, pen };
  });
  return best;
}

function blockedPoint(kind: NavKind, x0: number, z0: number, px: number, pz: number, pad: number) {
  if (rampZone(px, pz) === 'bank') return true;
  if (navLineBlocked(kind, x0, z0, px, pz)) return true;
  return overlap(px, pz, pad) !== null;
}

function rayBlocked(kind: NavKind, x: number, z: number, dx: number, dz: number, reach: number, pad: number) {
  const n = Math.max(1, Math.ceil(reach / 0.4));
  for (let i = 1; i <= n; i++) {
    const t = reach * i / n;
    if (blockedPoint(kind, x, z, x + dx * t, z + dz * t, pad)) return true;
  }
  return false;
}

function rot(x: number, z: number, deg: number) {
  const a = deg * Math.PI / 180;
  const c = Math.cos(a), s = Math.sin(a);
  return { x: x * c + z * s, z: z * c - x * s };
}

function unit(x: number, z: number) {
  const l = Math.hypot(x, z);
  if (l < 1e-6) return { x: 0, z: 1 };
  return { x: x / l, z: z / l };
}

/** first free whisker, closest to `ref`. A ± pair keeps the side with the shorter BFS. */
function whisker(kind: NavKind, x: number, z: number, refX: number, refZ: number, pad: number) {
  const pairs = [[0], [28, -28], [58, -58]];
  for (const pair of pairs) {
    const open: { x: number; z: number; d: number }[] = [];
    for (const deg of pair) {
      const u = unit(rot(refX, refZ, deg).x, rot(refX, refZ, deg).z);
      if (rayBlocked(kind, x, z, u.x, u.z, REACH, pad)) continue;
      const flow = navFlowAt(kind, x + u.x * 2, z + u.z * 2);
      open.push({ x: u.x, z: u.z, d: flow.dist });
    }
    if (!open.length) continue;
    open.sort((a, b) => a.d - b.d);
    return open[0];
  }
  const hit = overlap(x + refX * 0.8, z + refZ * 0.8, pad) ?? overlap(x, z, pad);
  if (hit) {
    const t1 = unit(-hit.nz, hit.nx);
    const t2 = { x: -t1.x, z: -t1.z };
    const score = (d: { x: number; z: number }) => {
      if (rayBlocked(kind, x, z, d.x, d.z, 1.2, pad)) return 1e9;
      const flow = navFlowAt(kind, x + d.x * 1.25, z + d.z * 1.25);
      return flow.dist - (d.x * refX + d.z * refZ) * 0.01;
    };
    const a = score(t1), b = score(t2);
    if (a < 1e8 || b < 1e8) return a <= b ? t1 : t2;
  }
  const esc = rampZone(x, z) === 'bank' ? rampEscape(x, z) : null;
  if (esc) return unit(esc.x, esc.z);
  return unit(refX, refZ);
}

function stampCol(c: Col) {
  if (c.kind === 'c') {
    if (c.tag !== 'tree' && c.tag !== 'rock' && c.tag !== 'prop' && c.tag !== 'shack') return;
    if (c.r < 0.05) return;
    const col = c;
    addObs({ t: 'c', x: col.x, z: col.z, r: col.r, ok: () => col.active });
    return;
  }
  if (c.kind === 'b') {
    const box = c;
    if (box.tag && box.tag !== 'prop' && box.tag !== 'shack' && box.tag !== 'wall') return;
    const hx = (box.maxX - box.minX) * 0.5;
    const hz = (box.maxZ - box.minZ) * 0.5;
    if (hx < 0.08 && hz < 0.08) return;
    addObs({
      t: 'b', cx: (box.minX + box.maxX) * 0.5, cz: (box.minZ + box.maxZ) * 0.5,
      hx, hz, c: 1, s: 0, ok: () => box.active,
    });
    return;
  }
  const poly = c;
  if (poly.tag && poly.tag !== 'prop') return;
  const hx = (poly.maxX - poly.minX) * 0.5 - 1.5;
  const hz = (poly.maxZ - poly.minZ) * 0.5 - 1.5;
  if (hx < 0.2 || hz < 0.2) return;
  addObs({
    t: 'b', cx: (poly.minX + poly.maxX) * 0.5, cz: (poly.minZ + poly.maxZ) * 0.5,
    hx, hz, c: 1, s: 0, ok: () => poly.active,
  });
}

function stampInstances() {
  for (const pr of props) {
    if (pr.taken || pr.place.noCol || !pr.def.opts.solid) continue;
    if (pr.col || pr.extra.length) continue;
    pr.obj.updateMatrixWorld(true);
    pr.obj.traverse((o) => {
      const im = o as THREE.InstancedMesh;
      if (!im.isInstancedMesh) return;
      for (let i = 0; i < im.count; i++) {
        im.getMatrixAt(i, _m);
        _m.premultiply(im.matrixWorld);
        _m.decompose(_p, _q, _s);
        const r = Math.max(0.2, Math.max(Math.abs(_s.x), Math.abs(_s.z)) * 0.35);
        addObs({ t: 'c', x: _p.x, z: _p.z, r, ok: () => !pr.taken && !!pr.obj.parent });
      }
    });
  }
}

function obbAt(x: number, z: number, yaw: number, hx: number, hz: number, ok: () => boolean) {
  const a = yawAxes(yaw);
  addObs({ t: 'b', cx: x, cz: z, hx, hz, c: a.c, s: a.s, ok });
}

/** deck height of a repaired bridge span, else a finished support deck */
export function walkableBridgeDeck(x: number, z: number): number | null {
  let best: number | null = null;
  for (const s of bridges) {
    if (!s.repaired) continue;
    const a = yawAxes(s.yaw);
    const dx = x - s.x, dz = z - s.z;
    const lx = dx * a.c + dz * a.s;
    const lz = -dx * a.s + dz * a.c;
    if (Math.abs(lx) > s.length * 0.5 || Math.abs(lz) > s.width * 0.5) continue;
    if (best === null || s.y > best) best = s.y;
  }
  const slab = deckAt(x, z);
  if (slab !== null && (best === null || slab > best)) best = slab;
  return best;
}

/**
 * Walkable height at (x, z): solid terrain, the ramp carriageway, repaired bridge
 * decks and house floors. hintY stops a body under a deck from being yanked onto it.
 */
export function getWalkableSurfaceY(x: number, z: number, hintY?: number): number {
  const cave = caveGround(x, z);
  if (cave !== null) return cave;
  let solid = heightAt(x, z);
  if (terrainFaceAt(x, z, _n, _p)) solid = Math.max(solid, _p.y);
  let y = Math.max(solid, surfaceY(x, z));
  const road = rampCarriageY(x, z);
  if (road !== null) y = Math.max(y, road);
  const take = (support: number) => {
    if (!isFinite(support)) return;
    if (hintY == null) {
      if (support >= y - 0.25 && support < y + 3) y = Math.max(y, support);
      return;
    }
    if (support <= hintY + 0.9 && support >= hintY - 4) y = Math.max(y, support);
  };
  const deck = walkableBridgeDeck(x, z);
  if (deck !== null) take(deck);
  const fl = floorAt(x, z);
  if (fl > -1e8) take(fl);
  if (y < solid) y = solid;
  return y;
}

export function syncBridgeSpans(list: BridgeSpan[]) {
  bridges.length = 0;
  for (const s of list) bridges.push({ ...s });
  agentSteer.rebuild();
}

/** a repaired span becomes walkable and drops out of the obstacle map */
export function repairBridge(id: string) {
  const s = bridges.find((b) => b.id === id);
  if (!s || s.repaired) return false;
  s.repaired = true;
  agentSteer.rebuild();
  return true;
}

export interface SteerStep {
  kind: NavKind;
  heading: number;
  wishSpeed: number;
  dt: number;
  radius: number;
  footOffset: number;
  extraY?: number;
  airborne?: boolean;
  pressing: boolean;
  /** whiskers fan around the flow when this chase is already detouring a red cell */
  followFlow?: boolean;
  backpedal?: boolean;
}

function settleY(pos: { x: number; y: number; z: number }, dt: number, footOffset: number, extraY: number, airborne: boolean) {
  const ground = getWalkableSurfaceY(pos.x, pos.z, pos.y) + footOffset;
  const target = ground + extraY;
  if (airborne || extraY > 0.02) { pos.y = target; return; }
  pos.y += (target - pos.y) * (1 - Math.exp(-dt * 14));
  if (pos.y < ground - 0.001) pos.y = ground;
}

export function settleAgentY(pos: { x: number; y: number; z: number }, dt: number, footOffset: number, extraY = 0, airborne = false) {
  settleY(pos, dt, footOffset, extraY, airborne);
}

export class AgentSteeringController {
  /** trees, logs, snowy rocks, F9 props, walls, shack pieces, unfinished bridge spans */
  rebuild() {
    obs.length = 0;
    buckets.clear();
    forEachCol(stampCol);
    for (const l of logs) {
      if (l.state !== 'ground') continue;
      const sc = Math.abs(l.obj.scale.x) || 1;
      obbAt(l.pos.x, l.pos.z, l.obj.rotation.y, 1.2 * sc, Math.max(0.22, 0.28 * sc), () => l.state === 'ground');
    }
    for (const w of level.walls) {
      if (w.deck) continue;
      const a = wallAxes(w);
      const len = Math.hypot(a.rx, a.rz) || 1;
      const cx = w.x + a.ux * w.h * 0.5;
      const cz = w.z + a.uz * w.h * 0.5;
      addObs({
        t: 'b', cx, cz,
        hx: w.w * 0.5,
        hz: Math.max(WALL_THICK * 0.5, WALL_THICK),
        c: a.rx / len, s: a.rz / len,
        ok: () => true,
      });
    }
    for (const s of bridges) {
      if (s.repaired) continue;
      obbAt(s.x, s.z, s.yaw, Math.max(0.3, s.length * 0.5), Math.max(0.3, s.width * 0.5), () => true);
    }
    stampInstances();
  }

  /**
   * Move on the horizontal plane at the full wish speed. The slope normal is not
   * applied. Y is then eased onto the walkable surface plus footOffset.
   */
  step(who: object, opt: SteerStep): { heading: number } {
    const s = slot(who);
    const pos = (who as { pos: { x: number; y: number; z: number } }).pos;
    let hx = Math.sin(opt.heading), hz = Math.cos(opt.heading);
    if (opt.backpedal) { hx = -hx; hz = -hz; }
    const wish = unit(hx, hz);
    let refX = wish.x, refZ = wish.z;
    if (opt.followFlow) {
      const flow = navFlowAt(opt.kind, pos.x, pos.z);
      if (flow.dist < NAV_FAR && (flow.x !== 0 || flow.z !== 0)) { refX = flow.x; refZ = flow.z; }
    }
    s.wishX = refX;
    s.wishZ = refZ;
    if (s.sideT > 0 && s.side !== 0) {
      s.sideT = Math.max(0, s.sideT - opt.dt);
      if (s.sideT <= 0) s.side = 0;
      else {
        const turned = unit(rot(refX, refZ, s.side * SIDE_DEG).x, rot(refX, refZ, s.side * SIDE_DEG).z);
        refX = turned.x; refZ = turned.z;
      }
    }
    const pad = opt.radius + 0.35;
    const stepLen = Math.max(0, opt.wishSpeed) * opt.dt;
    const ox = pos.x, oz = pos.z;
    let face = opt.heading;
    if (stepLen > 1e-5) {
      const dir = whisker(opt.kind, pos.x, pos.z, refX, refZ, pad);
      let nx = pos.x + dir.x * stepLen;
      let nz = pos.z + dir.z * stepLen;
      if (blockedPoint(opt.kind, pos.x, pos.z, nx, nz, pad)) {
        const slide = unit(-dir.z, dir.x);
        const alt = whisker(opt.kind, pos.x, pos.z, slide.x, slide.z, pad);
        nx = pos.x + alt.x * stepLen;
        nz = pos.z + alt.z * stepLen;
        if (blockedPoint(opt.kind, pos.x, pos.z, nx, nz, pad)) { nx = pos.x; nz = pos.z; }
      }
      const nav = steerNav(opt.kind, pos.x, pos.z, nx, nz);
      nx = nav.x; nz = nav.z;
      if (rampZone(nx, nz) === 'bank') {
        const esc = rampEscape(nx, nz);
        if (esc) { nx += esc.x; nz += esc.z; }
        if (rampZone(nx, nz) === 'bank') { nx = pos.x; nz = pos.z; }
      }
      const rr = Math.hypot(nx, nz);
      if (rr > PLAY) { nx *= PLAY / rr; nz *= PLAY / rr; }
      pos.x = nx;
      pos.z = nz;
      const mx = pos.x - ox, mz = pos.z - oz;
      if (!opt.backpedal && mx * mx + mz * mz > 1e-8) face = Math.atan2(mx, mz);
    }
    settleY(pos, opt.dt, opt.footOffset, opt.extraY ?? 0, !!opt.airborne);
    return { heading: face };
  }

  /**
   * Real travel over 0.35 s. Under 0.12 m, yaw ±80° toward the shorter BFS side
   * and keep that side for 1.1 s. idle means the body did not actually move.
   */
  commit(who: object, kind: NavKind, ox: number, oz: number, dt: number, pressing: boolean, radius: number): { actual: number; idle: boolean; heading: number | null } {
    const pos = (who as { pos: { x: number; y: number; z: number } }).pos;
    const s = slot(who);
    let heading: number | null = null;
    if (!pressing) {
      s.winT = 0; s.winM = 0;
    } else {
      const moved = Math.hypot(pos.x - ox, pos.z - oz);
      s.winT += dt;
      s.winM += moved;
      if (s.winT >= STUCK_T) {
        if (s.winM < STUCK_M && s.sideT <= 0) {
          const pad = radius + 0.35;
          const left = rot(s.wishX, s.wishZ, SIDE_DEG);
          const right = rot(s.wishX, s.wishZ, -SIDE_DEG);
          const distOf = (d: { x: number; z: number }) => {
            const u = unit(d.x, d.z);
            const px = pos.x + u.x * 1.25, pz = pos.z + u.z * 1.25;
            if (blockedPoint(kind, pos.x, pos.z, px, pz, pad)) return NAV_FAR;
            return navFlowAt(kind, px, pz).dist;
          };
          const dl = distOf(left), dr = distOf(right);
          s.side = dl <= dr ? 1 : -1;
          s.sideT = SIDE_HOLD;
          const u = unit((s.side > 0 ? left : right).x, (s.side > 0 ? left : right).z);
          const nx = pos.x + u.x * STUCK_M, nz = pos.z + u.z * STUCK_M;
          if (!blockedPoint(kind, pos.x, pos.z, nx, nz, pad)) {
            const nav = steerNav(kind, pos.x, pos.z, nx, nz);
            if (rampZone(nav.x, nav.z) !== 'bank') {
              pos.x = nav.x; pos.z = nav.z;
              heading = Math.atan2(u.x, u.z);
            }
          }
        }
        s.winT = 0;
        s.winM = 0;
      }
    }
    const moved = Math.hypot(pos.x - ox, pos.z - oz);
    const actual = dt > 1e-4 ? moved / dt : 0;
    return { actual, idle: pressing && actual < 0.22, heading };
  }
}

export const agentSteer = new AgentSteeringController();
