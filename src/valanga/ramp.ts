// Walkable mountain ramps. The centre roadway is a smooth grade from A to B.
// The two rock banks blend back to the ground that was already there and stay blocked.
import * as THREE from 'three';
import { grid, DL, flatTargets, terrainFaceAt } from './terrain';
import { level, type RampStroke } from './leveldata';
import { clamp, fbm, smooth } from './util';

export const RAMP_MAX_SLOPE = 38 * Math.PI / 180;
const SLOPE_LIMIT = Math.tan(RAMP_MAX_SLOPE);
/** mesh normals read a little steeper than the analytic grade, so the walk test has a small grace */
export const RAMP_WALK_NY = Math.cos(RAMP_MAX_SLOPE) - 0.02;

type Box = { x0: number; z0: number; x1: number; z1: number };
type Hit = { kind: 'road' | 'bank'; nx: number; nz: number; d: number; half: number; reach: number };

export function rampTooSteep(ax: number, az: number, bx: number, bz: number, ya: number, yb: number) {
  const L = Math.hypot(bx - ax, bz - az);
  // smoothstep peaks at 1.5× the chord, so the middle of a green preview stays within 38°
  return L > 0.05 && Math.abs(yb - ya) / L > SLOPE_LIMIT / 1.5;
}
/** an entrance or exit blend. Round and rocky shoulders are smoothstep (peak 1.5×); square is linear. */
export function rampBlendSteep(drop: number, run: number, shaped: boolean) {
  const k = shaped ? 1.5 : 1;
  return run > 0.05 && Math.abs(drop) * k / run > SLOPE_LIMIT;
}

export function rampBox(r: RampStroke): Box {
  const pad = r.w * 0.5 + r.bank + 2;
  return {
    x0: Math.min(r.ax, r.bx) - pad, z0: Math.min(r.az, r.bz) - pad,
    x1: Math.max(r.ax, r.bx) + pad, z1: Math.max(r.az, r.bz) + pad,
  };
}

function sample(r: RampStroke, x: number, z: number) {
  const dx = r.bx - r.ax, dz = r.bz - r.az;
  const L2 = dx * dx + dz * dz;
  const L = Math.sqrt(L2) || 1;
  const ux = dx / L, uz = dz / L;
  const along = (x - r.ax) * ux + (z - r.az) * uz;
  const ox = x - r.ax - ux * along, oz = z - r.az - uz * along;
  const side = Math.hypot(ox, oz) || 0;
  const extra = along < 0 ? -along : along > L ? along - L : 0;
  const t = clamp(along / L, 0, 1);
  const k = t * t * (3 - 2 * t);
  const half = r.w * 0.5;
  let edge = half;
  if (r.s === 1) edge *= 0.86 + 0.28 * fbm(x * 0.17 + 2.2, z * 0.17 - 1.4, 3);
  const dUse = r.s === 2 ? Math.max(side, extra) : Math.hypot(side, extra);
  return { side, extra, k, edge, dUse, ox, oz };
}

function protectAt(x: number, z: number) {
  let p = 1;
  for (const f of flatTargets) p = Math.min(p, smooth(f.r * 0.7, f.r * 1.15, Math.hypot(x - f.x, z - f.z)));
  return p;
}

function hitAt(r: RampStroke, x: number, z: number): Hit | null {
  if (protectAt(x, z) <= 0) return null;
  const s = sample(r, x, z);
  if (s.dUse > s.edge + r.bank) return null;
  // the whole centre strip is the road, including the mouths. Only the flanks are banks.
  const road = s.side <= s.edge + 0.05;
  const len = s.side || 1;
  const outX = s.ox / len, outZ = s.oz / len;
  const towardRoad = s.dUse - s.edge <= r.bank * 0.5;
  return { kind: road ? 'road' : 'bank', nx: outX * (towardRoad ? -1 : 1), nz: outZ * (towardRoad ? -1 : 1), d: s.side, half: s.edge, reach: s.edge + r.bank };
}

/** 'road' on the carriageway, 'bank' on either scarp, null everywhere else. A road wins over a bank. */
export function rampZone(x: number, z: number): 'road' | 'bank' | null {
  let bank = false;
  for (const r of level.ramps ?? []) {
    const h = hitAt(r, x, z);
    if (!h) continue;
    if (h.kind === 'road') return 'road';
    bank = true;
  }
  return bank ? 'bank' : null;
}

const _faceN = new THREE.Vector3();
const _faceP = new THREE.Vector3();
/** height of the walkable carriageway, or null off the road. Banks are not included. */
export function rampCarriageY(x: number, z: number): number | null {
  let y: number | null = null;
  for (const r of level.ramps ?? []) {
    const h = hitAt(r, x, z);
    if (!h || h.kind !== 'road') continue;
    const s = sample(r, x, z);
    const roadY = r.ya + (r.yb - r.ya) * s.k;
    if (y === null || roadY > y) y = roadY;
  }
  return y;
}

/** a blocked scarp, or a carriageway steeper than 38°. */
export function rampClosed(x: number, z: number) {
  const zone = rampZone(x, z);
  if (zone === 'bank') return true;
  if (zone !== 'road') return false;
  if (!terrainFaceAt(x, z, _faceN, _faceP)) return false;
  return _faceN.y < RAMP_WALK_NY;
}

/** a short step off a blocked bank: inward onto the road, or outward onto the valley */
export function rampEscape(x: number, z: number): { x: number; z: number } | null {
  for (const r of level.ramps ?? []) {
    const h = hitAt(r, x, z);
    if (!h || h.kind !== 'bank') continue;
    const len = Math.hypot(h.nx, h.nz) || 1;
    return { x: (h.nx / len) * 0.55, z: (h.nz / len) * 0.55 };
  }
  return null;
}

/** write every ramp that touches the box onto the lift grid. Sculpt must already be in DL. */
export function stampRamps(clip?: Box) {
  const list = level.ramps ?? [];
  if (!list.length || DL.length < 2) return;
  const { N, CELL, WORLD, H0 } = grid();
  for (const r of list) {
    const b = rampBox(r);
    if (clip && (b.x0 > clip.x1 || b.x1 < clip.x0 || b.z0 > clip.z1 || b.z1 < clip.z0)) continue;
    const x0 = clip ? Math.max(b.x0, clip.x0) : b.x0, x1 = clip ? Math.min(b.x1, clip.x1) : b.x1;
    const z0 = clip ? Math.max(b.z0, clip.z0) : b.z0, z1 = clip ? Math.min(b.z1, clip.z1) : b.z1;
    const i0 = Math.max(0, Math.floor((x0 + WORLD) / CELL)), i1 = Math.min(N - 1, Math.ceil((x1 + WORLD) / CELL));
    const j0 = Math.max(0, Math.floor((z0 + WORLD) / CELL)), j1 = Math.min(N - 1, Math.ceil((z1 + WORLD) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const wx = -WORLD + i * CELL, wz = -WORLD + j * CELL;
      const s = sample(r, wx, wz);
      if (s.dUse > s.edge + r.bank) continue;
      const k = j * N + i;
      const pre = H0[k] + DL[k];
      const roadY = r.ya + (r.yb - r.ya) * s.k;
      let u = clamp((s.dUse - s.edge) / Math.max(0.2, r.bank), 0, 1);
      if (r.s !== 2) u = smooth(0, 1, u);
      if (r.s === 1 && u > 0) u = clamp(u + (fbm(wx * 0.23, wz * 0.23, 2) - 0.35) * 0.22, 0, 1);
      let surface = roadY + (pre - roadY) * u;
      if (r.s === 1 && u > 0.05) surface += (fbm(wx * 0.41 + 4, wz * 0.41, 2) - 0.4) * 0.55 * (1 - u);
      const keep = protectAt(wx, wz);
      if (keep < 1) surface = pre + (surface - pre) * keep;
      DL[k] = surface - H0[k];
    }
  }
}

/** editor footprint: a closed ribbon around the roadway and its banks */
export function rampOutline(ax: number, az: number, bx: number, bz: number, w: number, bank: number, n: number, out: (i: number, x: number, z: number) => void) {
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 0.001;
  const ux = dx / L, uz = dz / L, px = -uz, pz = ux;
  const half = w * 0.5 + bank;
  const sideN = Math.max(2, Math.floor(n * 0.35));
  const capN = Math.max(2, Math.floor((n - sideN * 2) / 2));
  let i = 0;
  const put = (x: number, z: number) => { if (i < n) out(i++, x, z); };
  for (let k = 0; k <= sideN; k++) { const t = k / sideN; put(ax + dx * t + px * half, az + dz * t + pz * half); }
  for (let k = 1; k <= capN; k++) {
    const a = (k / capN) * Math.PI;
    put(bx + ux * Math.sin(a) * half + px * Math.cos(a) * half, bz + uz * Math.sin(a) * half + pz * Math.cos(a) * half);
  }
  for (let k = sideN; k >= 0; k--) { const t = k / sideN; put(ax + dx * t - px * half, az + dz * t - pz * half); }
  for (let k = 1; k < capN && i < n; k++) {
    const a = (k / capN) * Math.PI;
    put(ax - ux * Math.sin(a) * half - px * Math.cos(a) * half, az - uz * Math.sin(a) * half - pz * Math.cos(a) * half);
  }
  const last = i - 1;
  for (; i < n; i++) out(i, ax, az);
  return last;
}
