// Shared horizontal steering for every animal and raider.
// XZ never shrinks because of a slope normal. Y is applied afterwards.
import * as THREE from 'three';
import { heightAt, floorAt, terrainFaceAt, PLAY } from './terrain';
import { surfaceY } from './snowlayer';
import { caveGround } from './caves';
import { rampZone, rampCarriageY, rampEscape } from './ramp';
import { deckAt, wallAxes, WALL_THICK } from './rockwall';
import { level } from './leveldata';
import { forEachCol, resolve, polyShove, type Col, type Poly } from './collide';
import { logs } from './entities';
import { props, bindPropSteer } from './custom';
import { navFlowAt, navLineBlocked, steerNav, NAV_FAR, type NavKind } from './nav';
import { angleDiff } from './util';

const REACH = 3.2;
const SIDE_DEG = 80;
const SIDE_HOLD = 1.1;
const STUCK_T = 0.35;
const STUCK_M = 0.12;
const CELL = 8;
const FAN = [0, 32, -32, 64, -64, 96, -96];
const SIDE_LOCK = 0.45;
const HARD_BLOCK = 0.8;
const DIR_RATE = 6;
const MAX_TURN = 4.2;
const MIN_YAW_MOVE = 0.03;
const IDLE_SPEED = 0.12;
const GAIT_HOLD = 0.25;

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
interface PolyObs { t: 'p'; poly: Poly; ok: () => boolean }
type Obs = Circ | Obb | PolyObs;

interface Mem {
  side: number;
  sideT: number;
  winT: number;
  winM: number;
  wishX: number;
  wishZ: number;
  chosenSteerAngle: number;
  steerSideLockTimer: number;
  smX: number;
  smZ: number;
  yaw: number;
  yawReady: boolean;
  smSpeed: number;
  latchedIdle: boolean;
  gaitT: number;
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
    s = {
      side: 0, sideT: 0, winT: 0, winM: 0, wishX: 0, wishZ: 1,
      chosenSteerAngle: 0, steerSideLockTimer: 0,
      smX: 0, smZ: 1, yaw: 0, yawReady: false,
      smSpeed: 0, latchedIdle: true, gaitT: 0,
    };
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
  else if (o.t === 'p') { x0 = o.poly.minX; x1 = o.poly.maxX; z0 = o.poly.minZ; z1 = o.poly.maxZ; }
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
  let feet = NaN;
  const ground = () => (Number.isNaN(feet) ? (feet = heightAt(px, pz)) : feet);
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
    if (o.t === 'p') {
      const hit = polyShove(o.poly, px, pz, pad, ground());
      if (hit && (!best || hit.pen > best.pen)) best = hit;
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

function localOf(o: Obb, x: number, z: number) {
  const dx = x - o.cx, dz = z - o.cz;
  return { x: dx * o.c + dz * o.s, z: -dx * o.s + dz * o.c };
}
function worldOf(o: Obb, lx: number, lz: number) {
  return { x: o.cx + lx * o.c - lz * o.s, z: o.cz + lx * o.s + lz * o.c };
}
function slabT(ax: number, az: number, bx: number, bz: number, minX: number, maxX: number, minZ: number, maxZ: number) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  const p = [-dx, dx, -dz, dz];
  const q = [ax - minX, maxX - ax, az - minZ, maxZ - az];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-8) { if (q[i] < 0) return null; continue; }
    const t = q[i] / p[i];
    if (p[i] < 0) { if (t > t1) return null; if (t > t0) t0 = t; }
    else { if (t < t0) return null; if (t < t1) t1 = t; }
  }
  if (t0 > t1 || t1 < 0 || t0 > 1) return null;
  return Math.max(0, t0);
}
/** point just past the near end of the wall, rock or prop that crosses the segment. */
export function steerAround(ax: number, az: number, gx: number, gz: number): { x: number; z: number } | null {
  const len = Math.hypot(gx - ax, gz - az);
  if (len < 1.3) return null;
  let hit: Obs | null = null;
  let hitT = 1e9;
  for (const o of obs) {
    if (!o.ok()) continue;
    let t: number | null = null;
    if (o.t === 'b') {
      const a = localOf(o, ax, az), b = localOf(o, gx, gz);
      t = slabT(a.x, a.z, b.x, b.z, -o.hx, o.hx, -o.hz, o.hz);
    } else if (o.t === 'c') {
      const dx = gx - ax, dz = gz - az;
      const fx = ax - o.x, fz = az - o.z;
      const A = dx * dx + dz * dz, B = 2 * (fx * dx + fz * dz), C = fx * fx + fz * fz - (o.r + 0.3) * (o.r + 0.3);
      const disc = B * B - 4 * A * C;
      if (disc >= 0 && A > 1e-6) {
        const t0 = (-B - Math.sqrt(disc)) / (2 * A);
        t = t0 >= 0 && t0 <= 1 ? t0 : null;
      }
    } else {
      t = slabT(ax, az, gx, gz, o.poly.minX, o.poly.maxX, o.poly.minZ, o.poly.maxZ);
    }
    if (t != null && t < hitT) { hitT = t; hit = o; }
  }
  if (!hit || hitT > 0.92) return null;
  const pad = 2.4;
  const outward = 2.8;
  const pts: { x: number; z: number }[] = [];
  const clears = (p: { x: number; z: number }) => {
    if (hit!.t === 'b') {
      const a = localOf(hit!, p.x, p.z), b = localOf(hit!, gx, gz);
      if (slabT(a.x, a.z, b.x, b.z, -hit!.hx, hit!.hx, -hit!.hz, hit!.hz) != null) return false;
    } else if (hit!.t === 'c') {
      const dx = gx - p.x, dz = gz - p.z;
      const fx = p.x - hit!.x, fz = p.z - hit!.z;
      const A = dx * dx + dz * dz, B = 2 * (fx * dx + fz * dz), C = fx * fx + fz * fz - (hit!.r + 0.45) * (hit!.r + 0.45);
      const disc = B * B - 4 * A * C;
      if (disc >= 0 && A > 1e-6) {
        const t0 = (-B - Math.sqrt(disc)) / (2 * A);
        if (t0 >= 0 && t0 <= 1) return false;
      }
    }
    return true;
  };
  if (hit.t === 'b') {
    const a = localOf(hit, ax, az);
    const side = a.z >= 0 ? 1 : -1;
    const out = hit.hz + outward;
    pts.push(
      worldOf(hit, hit.hx + pad, side * out),
      worldOf(hit, -(hit.hx + pad), side * out),
      worldOf(hit, hit.hx + pad, -side * out),
      worldOf(hit, -(hit.hx + pad), -side * out),
    );
  } else if (hit.t === 'c') {
    const dx = ax - hit.x, dz = az - hit.z, d = Math.hypot(dx, dz) || 1;
    const nx = dx / d, nz = dz / d, rr = hit.r + pad + 0.8;
    pts.push({ x: hit.x + nz * rr, z: hit.z - nx * rr }, { x: hit.x - nz * rr, z: hit.z + nx * rr });
  } else {
    const p = hit.poly;
    const sideX = ax < (p.minX + p.maxX) * 0.5 ? -1 : 1;
    const sideZ = az < (p.minZ + p.maxZ) * 0.5 ? -1 : 1;
    pts.push(
      { x: p.minX - pad, z: p.minZ + sideZ * outward },
      { x: p.maxX + pad, z: p.minZ + sideZ * outward },
      { x: p.minX + sideX * outward, z: p.minZ - pad },
      { x: p.maxX + sideX * outward, z: p.maxZ + pad },
    );
  }
  let best: { x: number; z: number } | null = null;
  let cost = 1e9;
  for (const p of pts) {
    if (!clears(p)) continue;
    const c = Math.hypot(p.x - ax, p.z - az) + Math.hypot(gx - p.x, gz - p.z);
    if (c < cost) { cost = c; best = p; }
  }
  return best;
}

function blockedPoint(kind: NavKind, x0: number, z0: number, px: number, pz: number, pad: number) {
  if (rampZone(px, pz) === 'bank') return true;
  if (navLineBlocked(kind, x0, z0, px, pz)) return true;
  return overlap(px, pz, pad) !== null;
}

function rayClear(kind: NavKind, x: number, z: number, dx: number, dz: number, reach: number, pad: number) {
  const n = Math.max(1, Math.ceil(reach / 0.4));
  const step = reach / n;
  for (let i = 1; i <= n; i++) {
    const t = step * i;
    if (blockedPoint(kind, x, z, x + dx * t, z + dz * t, pad)) return step * (i - 1);
  }
  return reach;
}

function rayBlocked(kind: NavKind, x: number, z: number, dx: number, dz: number, reach: number, pad: number) {
  return rayClear(kind, x, z, dx, dz, reach, pad) < reach - 1e-3;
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

function signDeg(deg: number) {
  return deg > 1 ? 1 : deg < -1 ? -1 : 0;
}

/** signed degrees from ref to dir, matching rot() */
function relDeg(refX: number, refZ: number, dx: number, dz: number) {
  return Math.atan2(dx * refZ - dz * refX, refX * dx + refZ * dz) * 180 / Math.PI;
}

function remember(who: object, s: Mem) {
  const e = who as { chosenSteerAngle?: number; steerSideLockTimer?: number };
  e.chosenSteerAngle = s.chosenSteerAngle;
  e.steerSideLockTimer = s.steerSideLockTimer;
}

/**
 * Free whisker closest to the flow, with a continuity bonus on the previous
 * angle and a 0.45 s ban on flipping left/right. A hard block under 0.8 m
 * may flip immediately.
 */
function pickDir(who: object, s: Mem, kind: NavKind, x: number, z: number, refX: number, refZ: number, pad: number) {
  const prev = s.chosenSteerAngle;
  const prevSgn = signDeg(prev);
  const prevU = unit(rot(refX, refZ, prev).x, rot(refX, refZ, prev).z);
  const hard = rayClear(kind, x, z, prevU.x, prevU.z, HARD_BLOCK, pad) < HARD_BLOCK - 1e-4;
  const locked = s.steerSideLockTimer > 0 && prevSgn !== 0 && !hard;
  const box: { best: { x: number; z: number; deg: number; score: number; flow: number } | null } = { best: null };
  const consider = (deg: number, allowFlip: boolean) => {
    const sgn = signDeg(deg);
    if (!allowFlip && locked && sgn !== 0 && sgn !== prevSgn) return;
    const u = unit(rot(refX, refZ, deg).x, rot(refX, refZ, deg).z);
    if (rayBlocked(kind, x, z, u.x, u.z, REACH, pad)) return;
    const flow = navFlowAt(kind, x + u.x * 2, z + u.z * 2).dist;
    let score = Math.abs(deg);
    if (Math.abs(deg - prev) < 0.51) score -= 22;
    else if (sgn !== 0 && sgn === prevSgn) score -= 10;
    const cur = box.best;
    if (!cur || score < cur.score - 1e-6 || (Math.abs(score - cur.score) <= 1e-6 && flow < cur.flow)) {
      box.best = { x: u.x, z: u.z, deg, score, flow };
    }
  };
  for (const deg of FAN) consider(deg, false);
  if (!box.best && !locked) for (const deg of FAN) consider(deg, true);
  let dir = unit(refX, refZ);
  let chosen = prev;
  if (box.best) {
    dir = { x: box.best.x, z: box.best.z };
    chosen = box.best.deg;
  } else {
    const hit = overlap(x + refX * 0.8, z + refZ * 0.8, pad) ?? overlap(x, z, pad);
    if (hit) {
      const t1 = unit(-hit.nz, hit.nx);
      const t2 = { x: -t1.x, z: -t1.z };
      const score = (d: { x: number; z: number }) => {
        if (rayBlocked(kind, x, z, d.x, d.z, 1.2, pad)) return 1e9;
        const flow = navFlowAt(kind, x + d.x * 1.25, z + d.z * 1.25);
        const bonus = signDeg(relDeg(refX, refZ, d.x, d.z)) === prevSgn ? 0.5 : 0;
        return flow.dist - (d.x * refX + d.z * refZ) * 0.01 - bonus;
      };
      const a = score(t1), b = score(t2);
      if (a < 1e8 || b < 1e8) {
        let pick = a <= b ? t1 : t2;
        if (locked) {
          const keep = signDeg(relDeg(refX, refZ, t1.x, t1.z)) === prevSgn ? t1 : t2;
          const other = keep === t1 ? t2 : t1;
          pick = score(keep) < 1e8 ? keep : other;
        }
        dir = pick;
        chosen = relDeg(refX, refZ, dir.x, dir.z);
      }
    } else {
      const esc = rampZone(x, z) === 'bank' ? rampEscape(x, z) : null;
      if (esc) {
        dir = unit(esc.x, esc.z);
        chosen = relDeg(refX, refZ, dir.x, dir.z);
      }
    }
    if (locked && signDeg(chosen) !== 0 && signDeg(chosen) !== prevSgn) {
      const u = unit(rot(refX, refZ, prevSgn * 58).x, rot(refX, refZ, prevSgn * 58).z);
      dir = u;
      chosen = prevSgn * 58;
    }
  }
  const nextSgn = signDeg(chosen);
  if (nextSgn !== 0 && nextSgn !== prevSgn) s.steerSideLockTimer = SIDE_LOCK;
  s.chosenSteerAngle = chosen;
  remember(who, s);
  return dir;
}

const IDLE_NAME = /idle|stand|breath/i;
/** first clip whose name contains idle, stand or breath */
export function matchIdleClip(names: Iterable<string> | null | undefined): string | null {
  if (!names) return null;
  for (const n of names) if (IDLE_NAME.test(n)) return n;
  return null;
}

/** no idle clip in the glb: hold the current action on frame 0 instead of flickering the run */
export function pinIdleFrame(action: { time: number; timeScale: number; setEffectiveTimeScale?: (n: number) => void } | null | undefined) {
  if (!action) return;
  action.time = 0;
  action.timeScale = 0.08;
  action.setEffectiveTimeScale?.(0.08);
}

function blendDir(s: Mem, x: number, z: number, dt: number) {
  const k = 1 - Math.exp(-DIR_RATE * dt);
  s.smX += (x - s.smX) * k;
  s.smZ += (z - s.smZ) * k;
  const u = unit(s.smX, s.smZ);
  s.smX = u.x;
  s.smZ = u.z;
  return Math.atan2(u.x, u.z);
}

function limitYaw(cur: number, target: number, dt: number) {
  const d = angleDiff(cur, target);
  const max = MAX_TURN * dt;
  if (d > max) return cur + max;
  if (d < -max) return cur - max;
  return cur + d;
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
  if (poly.n < 1) return;
  addObs({ t: 'p', poly, ok: () => poly.active });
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
    s.steerSideLockTimer = Math.max(0, s.steerSideLockTimer - opt.dt);
    if (stepLen > 1e-5) {
      const dir = pickDir(who, s, opt.kind, pos.x, pos.z, refX, refZ, pad);
      let nx = pos.x + dir.x * stepLen;
      let nz = pos.z + dir.z * stepLen;
      if (blockedPoint(opt.kind, pos.x, pos.z, nx, nz, pad)) {
        const sgn = signDeg(s.chosenSteerAngle) || 1;
        const slide = sgn >= 0 ? unit(dir.z, -dir.x) : unit(-dir.z, dir.x);
        nx = pos.x + slide.x * stepLen;
        nz = pos.z + slide.z * stepLen;
        if (blockedPoint(opt.kind, pos.x, pos.z, nx, nz, pad)) { nx = pos.x; nz = pos.z; }
      }
      const keptX = nx, keptZ = nz;
      const nav = steerNav(opt.kind, pos.x, pos.z, nx, nz);
      // a green cell does not cancel a wall or a prop: the baked footprint wins
      if (overlap(nav.x, nav.z, pad)) {
        nx = keptX; nz = keptZ;
        if (overlap(nx, nz, pad)) { nx = pos.x; nz = pos.z; }
      } else {
        nx = nav.x; nz = nav.z;
      }
      if (rampZone(nx, nz) === 'bank') {
        const esc = rampEscape(nx, nz);
        if (esc) { nx += esc.x; nz += esc.z; }
        if (rampZone(nx, nz) === 'bank') { nx = pos.x; nz = pos.z; }
      }
      const rr = Math.hypot(nx, nz);
      if (rr > PLAY) { nx *= PLAY / rr; nz *= PLAY / rr; }
      pos.x = nx;
      pos.z = nz;
      const body = { x: pos.x, z: pos.z, y: pos.y };
      if (resolve(body, opt.radius)) { pos.x = body.x; pos.z = body.z; }
    }
    if (!s.yawReady) {
      s.yaw = opt.heading;
      s.smX = Math.sin(opt.heading);
      s.smZ = Math.cos(opt.heading);
      s.yawReady = true;
    }
    const movedLen = Math.hypot(pos.x - ox, pos.z - oz);
    if (opt.backpedal || !opt.pressing) {
      s.yaw = limitYaw(s.yaw, opt.heading, opt.dt);
      blendDir(s, Math.sin(opt.heading), Math.cos(opt.heading), opt.dt);
    } else if (movedLen >= MIN_YAW_MOVE) {
      const inv = 1 / movedLen;
      const face = blendDir(s, (pos.x - ox) * inv, (pos.z - oz) * inv, opt.dt);
      s.yaw = limitYaw(s.yaw, face, opt.dt);
    }
    remember(who, s);
    settleY(pos, opt.dt, opt.footOffset, opt.extraY ?? 0, !!opt.airborne);
    return { heading: s.yaw };
  }

  /**
   * Real travel over 0.35 s. Under 0.12 m, yaw ±80° toward the shorter BFS side
   * and keep that side for 1.1 s. idle is latched for 0.25 s so the gait cannot flicker.
   */
  commit(who: object, kind: NavKind, ox: number, oz: number, dt: number, pressing: boolean, radius: number): { actual: number; idle: boolean; heading: number | null } {
    const pos = (who as { pos: { x: number; y: number; z: number } }).pos;
    const s = slot(who);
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
            }
          }
        }
        s.winT = 0;
        s.winM = 0;
      }
    }
    const moved = Math.hypot(pos.x - ox, pos.z - oz);
    const raw = dt > 1e-4 ? moved / dt : 0;
    s.smSpeed += (raw - s.smSpeed) * (1 - Math.exp(-DIR_RATE * dt));
    const wantIdle = s.smSpeed < IDLE_SPEED;
    if (wantIdle === s.latchedIdle) s.gaitT = 0;
    else {
      s.gaitT += dt;
      if (s.gaitT >= GAIT_HOLD) { s.latchedIdle = wantIdle; s.gaitT = 0; }
    }
    return { actual: s.smSpeed, idle: s.latchedIdle, heading: null };
  }
}

export const agentSteer = new AgentSteeringController();
bindPropSteer(() => agentSteer.rebuild());
