// Painted roads (mud, gravel, asphalt): written into the terrain's road mask, which thins the snow there
// (the snow blanket, footprints and walking speed all read it), gives the verges dry grass, and hides
// bushes and grass tufts that would stand in the middle of the road. Nothing is lifted or sunk: the ground
// itself never moves, only the snow on top of it.
import * as THREE from 'three';
import { RS, roadData, roadTex, roadU, WORLD, heightAt, onRiver, allocRoads, loadRoadTextures, roadAt, waterDepth, liftAt } from './terrain';
import { level, RoadStroke } from './leveldata';
import { layers, vegAssets } from './world';
import { pickups, logs } from './entities';
import { refreshSnowArea, surfaceY } from './snowlayer';
import { wakeLog } from './physics';
import { mulberry32, smooth, fbm, clamp } from './util';

export const ROAD_TYPES = ['Fango', 'Ghiaia', 'Asfalto'];
export const ROAD_SHAPES = ['Nastro', 'Tondo', 'Ovale', 'Frastagliato', 'Chiazze', 'Cresta', 'Solchi'];
const VERGE = 3.2; // metres of dry grass beyond the road edge
const EDGE = 0.9; // soft edge half width
const shapeOf = (r: RoadStroke) => r.sh ?? 0;
/** 1 is the old full road. Lower values stay just visible instead of vanishing in the snow mix. */
function visGain(r: RoadStroke) {
  const a = r.a;
  if (a == null || a >= 0.999) return 1;
  const v = clamp(a, 0, 1);
  return 0.34 + v * 0.66;
}
function shapeReach(r: RoadStroke) {
  const hw = r.w / 2, sh = shapeOf(r);
  if (sh === 2) return hw * 1.8;
  if (sh === 5) return hw * 1.6;
  if (sh === 4) return hw * 1.35;
  return hw + EDGE;
}

type Box = { x0: number; z0: number; x1: number; z1: number };
const texOf = (x: number) => ((x + WORLD) / (WORLD * 2)) * RS - 0.5; // world -> texel centre coords
const worldOf = (i: number) => ((i + 0.5) / RS) * WORLD * 2 - WORLD;

function strokeBox(r: RoadStroke, from = 0, to = r.p.length): Box {
  const pad = shapeReach(r) + (r.g ? VERGE : 0) + 1;
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (let k = from; k < to; k += 2) { x0 = Math.min(x0, r.p[k]); x1 = Math.max(x1, r.p[k]); z0 = Math.min(z0, r.p[k + 1]); z1 = Math.max(z1, r.p[k + 1]); }
  return { x0: x0 - pad, z0: z0 - pad, x1: x1 + pad, z1: z1 + pad };
}
const join = (a: Box | null, b: Box): Box => (a ? { x0: Math.min(a.x0, b.x0), z0: Math.min(a.z0, b.z0), x1: Math.max(a.x1, b.x1), z1: Math.max(a.z1, b.z1) } : { ...b });
const overlaps = (a: Box, b: Box) => a.x0 <= b.x1 && a.x1 >= b.x0 && a.z0 <= b.z1 && a.z1 >= b.z0;

/** draw one segment (or a dot) of a road into the mask, limited to the clip box */
function rasterSeg(r: RoadStroke, ax: number, az: number, bx: number, bz: number, clip: Box) {
  const hw = r.w / 2, reach = shapeReach(r) + (r.g ? VERGE : 0);
  const i0 = Math.max(0, Math.floor(texOf(Math.max(Math.min(ax, bx) - reach, clip.x0)))), i1 = Math.min(RS - 1, Math.ceil(texOf(Math.min(Math.max(ax, bx) + reach, clip.x1))));
  const j0 = Math.max(0, Math.floor(texOf(Math.max(Math.min(az, bz) - reach, clip.z0)))), j1 = Math.min(RS - 1, Math.ceil(texOf(Math.min(Math.max(az, bz) + reach, clip.z1))));
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, L = Math.sqrt(L2) || 1;
  const ux = L2 > 1e-6 ? dx / L : 1, uz = L2 > 1e-6 ? dz / L : 0, px = -uz, pz = ux;
  const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
  const ch = r.t, sh = shapeOf(r), gain = visGain(r);
  const seed = ((Math.round(ax * 10) * 13) ^ (Math.round(az * 10) * 7) ^ (sh * 17)) || 1;
  for (let j = j0; j <= j1; j++) {
    const wz = worldOf(j);
    for (let i = i0; i <= i1; i++) {
      const wx = worldOf(i);
      let u = L2 > 1e-6 ? ((wx - ax) * dx + (wz - az) * dz) / L2 : 0;
      u = u < 0 ? 0 : u > 1 ? 1 : u;
      const ox = wx - ax - dx * u, oz = wz - az - dz * u;
      const d = Math.hypot(ox, oz);
      if (d > reach) continue;
      const along = (wx - mx) * ux + (wz - mz) * uz;
      const side = (wx - mx) * px + (wz - mz) * pz;
      let cover = 0;
      if (sh === 0) cover = smooth(hw + EDGE, hw - EDGE, d);
      else if (sh === 1) cover = smooth(hw * 1.02, hw * 0.5, d);
      else if (sh === 2) {
        const e = Math.hypot(along / (hw * 1.65), side / (hw * 0.62));
        cover = e >= 1 ? 0 : 1 - smooth(0.42, 1, e);
      } else if (sh === 3) {
        const jag = fbm(wx * 0.41 + seed * 0.01, wz * 0.41, 3);
        const rr = hw * (0.48 + 0.7 * clamp(jag + 0.35, 0, 1));
        cover = smooth(rr + 0.35, rr * 0.45, d);
      } else if (sh === 4) {
        for (let n = 0; n < 6; n++) {
          const h1 = Math.abs(Math.sin(seed * 12.9 + n * 19.1));
          const h2 = Math.abs(Math.sin(seed * 4.3 + n * 7.7));
          const h3 = Math.abs(Math.sin(seed * 8.1 + n * 3.3));
          const bx0 = (h1 - 0.5) * hw * 1.1, bz0 = (h2 - 0.5) * hw * 1.1;
          const br = hw * (0.22 + h3 * 0.38);
          const bd = Math.hypot(ox - bx0, oz - bz0);
          if (bd < br) cover = Math.max(cover, 1 - smooth(br * 0.2, br, bd));
        }
      } else if (sh === 5) {
        const rad = side >= 0 ? hw * 1.4 : hw * 0.4;
        cover = smooth(rad + 0.3, rad * 0.35, Math.abs(side)) * smooth(L * 0.5 + hw * 0.15, L * 0.5 - hw * 0.2, Math.abs(along));
      } else {
        const lane = Math.abs(Math.abs(side) - hw * 0.42);
        cover = smooth(0.55, 0.1, lane) * smooth(L * 0.5 + 0.4, L * 0.5 - 0.15, Math.abs(along));
      }
      if (cover <= 0.004) continue;
      const k = (j * RS + i) * 4;
      const w = Math.round(cover * gain * 255);
      if (w > roadData[k + ch]) roadData[k + ch] = w;
      if (r.g && sh !== 6) {
        const v = Math.round(smooth(hw + EDGE + VERGE, hw + EDGE * 0.3 + VERGE * 0.45, d) * 255);
        if (v > roadData[k + 3]) roadData[k + 3] = v;
      }
    }
  }
}
function rasterStroke(r: RoadStroke, clip: Box, from = 0) {
  const p = r.p;
  if (p.length === 2) { rasterSeg(r, p[0], p[1], p[0], p[1], clip); return; }
  for (let k = Math.max(0, from); k + 3 < p.length; k += 2) {
    const sb = { x0: Math.min(p[k], p[k + 2]) - r.w - VERGE - 2, x1: Math.max(p[k], p[k + 2]) + r.w + VERGE + 2, z0: Math.min(p[k + 1], p[k + 3]) - r.w - VERGE - 2, z1: Math.max(p[k + 1], p[k + 3]) + r.w + VERGE + 2 };
    if (overlaps(sb, clip)) rasterSeg(r, p[k], p[k + 1], p[k + 2], p[k + 3], clip);
  }
}
/** send the changed rows of the mask to the GPU */
function upload(b: Box | null) {
  if (!b) { roadTex.clearUpdateRanges(); roadTex.needsUpdate = true; return; }
  const i0 = Math.max(0, Math.floor(texOf(b.x0)) - 1), i1 = Math.min(RS - 1, Math.ceil(texOf(b.x1)) + 1);
  const j0 = Math.max(0, Math.floor(texOf(b.z0)) - 1), j1 = Math.min(RS - 1, Math.ceil(texOf(b.z1)) + 1);
  if (i1 < i0 || j1 < j0) return;
  for (let j = j0; j <= j1; j++) roadTex.addUpdateRange((j * RS + i0) * 4, (i1 - i0 + 1) * 4);
  roadTex.needsUpdate = true;
}
/** redraw every road that touches the box (after erasing or undoing) */
function redrawBox(b: Box) {
  const i0 = Math.max(0, Math.floor(texOf(b.x0))), i1 = Math.min(RS - 1, Math.ceil(texOf(b.x1)));
  const j0 = Math.max(0, Math.floor(texOf(b.z0))), j1 = Math.min(RS - 1, Math.ceil(texOf(b.z1)));
  for (let j = j0; j <= j1; j++) roadData.fill(0, (j * RS + i0) * 4, (j * RS + i1 + 1) * 4);
  const clip = { x0: worldOf(i0) - 0.01, x1: worldOf(i1) + 0.01, z0: worldOf(j0) - 0.01, z1: worldOf(j1) + 0.01 };
  for (const r of level.roads) if (overlaps(strokeBox(r), clip)) rasterStroke(r, clip);
}

// ---- at boot, right after the heights: the mask must exist before snow, vegetation and pickups read it
export function initRoadMask() {
  allocRoads();
  const all = { x0: -WORLD, z0: -WORLD, x1: WORLD, z1: WORLD };
  for (const r of level.roads) rasterStroke(r, all);
  roadU.uRoadOn.value = 1;
  upload(null);
  loadRoadTextures();
}

// ---- dry grass along the verges, and no bushes or tufts on the roads
let verge: THREE.InstancedMesh | null = null;
let sceneRef: THREE.Scene;
const VMAX = 24000;
export function buildVerges() {
  if (!verge) {
    verge = new THREE.InstancedMesh(vegAssets.grassGeo, vegAssets.grassMat, VMAX);
    verge.castShadow = false; verge.receiveShadow = true; verge.frustumCulled = false;
    sceneRef.add(verge);
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let n = 0;
  level.roads.forEach((r, ri) => {
    if (!r.g) return;
    const R = mulberry32(1013 + ri * 7919);
    const p = r.p;
    for (let k = 0; k + 3 < p.length && n < VMAX; k += 2) {
      const ax = p[k], az = p[k + 1], dx = p[k + 2] - ax, dz = p[k + 3] - az, L = Math.hypot(dx, dz);
      if (L < 0.01) continue;
      const nx = -dz / L, nz = dx / L;
      for (let t = 0; t < L && n < VMAX; t += 0.55 + R() * 0.5) {
        for (const side of [-1, 1]) {
          if (R() < 0.28) continue;
          const off = r.w / 2 + 0.2 + Math.pow(R(), 1.6) * VERGE * 0.85;
          const x = ax + dx * (t / L) + nx * off * side + (R() - 0.5) * 0.4, z = az + dz * (t / L) + nz * off * side + (R() - 0.5) * 0.4;
          if (roadAt(x, z)[0] > 0.18 || onRiver(x, z) || waterDepth(x, z) > 0.02 || liftAt(x, z) > 0.6) continue;
          const sc = 0.45 + R() * 0.6;
          q.setFromAxisAngle(up, R() * 6.28);
          s.set(sc, sc * (0.8 + R() * 0.5), sc);
          v.set(x, heightAt(x, z) - 0.04, z);
          verge!.setMatrixAt(n++, m.compose(v, q, s));
          if (n >= VMAX) break;
        }
      }
    }
  });
  verge.count = n;
  verge.instanceMatrix.needsUpdate = true;
  verge.computeBoundingSphere();
}
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const roadHid = new Set<string>();
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
/** bushes and grass tufts standing on a road are tucked away; they come back if the road is erased */
export function plantsInBox(b: Box | null) {
  layers.plants.forEach((c, pi) => {
    const li = 3 + pi;
    for (const [k, list] of c.buckets) {
      const im = c.meshes.get(k); if (!im) continue;
      let changed = false;
      for (let i = 0; i < list.length; i++) {
        const key = `${li}|${k}|${i}`;
        const e = level.props.edits.find((x) => x.l === li && x.k === k && x.i === i);
        if (e?.del) continue;
        const o = list[i].elements;
        const x = e?.p ? e.p[0] : o[12], z = e?.p ? e.p[2] : o[14];
        if (b && (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1)) continue;
        const on = roadAt(x, z)[0] > 0.3 || waterDepth(x, z) > 0.03 || liftAt(x, z) > 0.6 || (pi === 0 && (waterDepth(x + 0.5, z) > 0.03 || waterDepth(x - 0.5, z) > 0.03 || waterDepth(x, z + 0.5) > 0.03 || waterDepth(x, z - 0.5) > 0.03));
        const hid = roadHid.has(key);
        if (on && !hid) { im.setMatrixAt(i, ZERO); roadHid.add(key); changed = true; }
        else if (!on && hid) {
          list[i].decompose(_p, _q, _s);
          if (e?.p) _p.fromArray(e.p); if (e?.q) _q.fromArray(e.q); if (e?.s) _s.fromArray(e.s);
          im.setMatrixAt(i, _m.compose(_p, _q, _s)); roadHid.delete(key); changed = true;
        }
      }
      if (changed) im.instanceMatrix.needsUpdate = true;
    }
  });
}
/** things lying on the snow follow it down to the road (or back up) */
export function settle(b: Box) {
  const inside = (x: number, z: number) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
  for (const pk of pickups) if (inside(pk.pos.x, pk.pos.z)) { pk.obj.position.y = surfaceY(pk.pos.x, pk.pos.z) - 0.04; pk.glow.position.y = pk.obj.position.y + 0.3; }
  for (const l of logs) if (l.state === 'ground' && inside(l.pos.x, l.pos.z)) wakeLog(l); // it falls or is lifted onto the new surface
}
/** after the vegetation exists */
export function initRoadWorld(scene: THREE.Scene) {
  sceneRef = scene;
  plantsInBox(null);
  buildVerges();
}

// ---- editing
let onChange: (() => void) | null = null;
export function onRoadsChanged(f: () => void) { onChange = f; }
function afterChange(b: Box, final: boolean) {
  upload(b);
  refreshSnowArea(b.x0, b.z0, b.x1, b.z1);
  plantsInBox(b);
  settle(b);
  if (final) { buildVerges(); onChange?.(); }
}
let cur: RoadStroke | null = null;
let pend: Box | null = null;
export function beginRoad(t: number, w: number, g: boolean, x: number, z: number, sh = 0, a = 1) {
  cur = { t, w: +w.toFixed(2), g, sh: Math.max(0, Math.min(6, sh | 0)), a: +clamp(a, 0, 1).toFixed(3), p: [+x.toFixed(2), +z.toFixed(2)] };
  level.roads.push(cur);
  const b = strokeBox(cur);
  rasterStroke(cur, b);
  afterChange(b, false);
}
/** extend the road being drawn; points are kept a short step apart so the eraser can cut anywhere */
export function extendRoad(x: number, z: number) {
  if (!cur) return;
  const p = cur.p, lx = p[p.length - 2], lz = p[p.length - 1];
  const step = Math.max(0.8, Math.min(3, cur.w * 0.3));
  const d = Math.hypot(x - lx, z - lz);
  if (d < step) return;
  const from = p.length - 2;
  const n = Math.floor(d / step);
  for (let i = 1; i <= n; i++) p.push(+(lx + ((x - lx) * i) / n).toFixed(2), +(lz + ((z - lz) * i) / n).toFixed(2));
  const b = strokeBox(cur, from);
  rasterStroke(cur, b, from);
  pend = join(pend, b);
  afterChange(b, false);
}
export function endRoad() {
  if (!cur) return;
  cur = null;
  const b = pend; pend = null;
  afterChange(b ?? { x0: 0, z0: 0, x1: 0, z1: 0 }, true);
}
/** cut every road inside a circle */
export function eraseRoads(x: number, z: number, rad: number) {
  let box: Box | null = null;
  const out: RoadStroke[] = [];
  for (const r of level.roads) {
    let hit = false;
    for (let k = 0; k < r.p.length; k += 2) if (Math.hypot(r.p[k] - x, r.p[k + 1] - z) < rad + r.w * 0.15) { hit = true; break; }
    if (!hit) { out.push(r); continue; }
    box = join(box, strokeBox(r));
    let piece: number[] = [];
    for (let k = 0; k < r.p.length; k += 2) {
      if (Math.hypot(r.p[k] - x, r.p[k + 1] - z) < rad + r.w * 0.15) { if (piece.length >= 4) out.push({ ...r, p: piece }); piece = []; }
      else piece.push(r.p[k], r.p[k + 1]);
    }
    if (piece.length >= 4) out.push({ ...r, p: piece });
  }
  if (!box) return false;
  level.roads.length = 0;
  level.roads.push(...out);
  redrawBox(box);
  afterChange(box, true);
  return true;
}
export function undoRoad() {
  const r = level.roads.pop(); if (!r) return false;
  const b = strokeBox(r);
  redrawBox(b);
  afterChange(b, true);
  return true;
}
export function clearRoads() {
  if (!level.roads.length) return false;
  let b: Box | null = null;
  for (const r of level.roads) b = join(b, strokeBox(r));
  level.roads.length = 0;
  redrawBox(b!);
  afterChange(b!, true);
  return true;
}
/** cursor footprint of the road brush, turned with the view */
export function roadOutline(sh: number, w: number, yaw: number, cx: number, cz: number, n: number, out: (i: number, x: number, z: number) => void) {
  const hw = w / 2, c = Math.cos(yaw), s = Math.sin(yaw);
  const put = (i: number, lx: number, lz: number) => out(i, cx + lx * c - lz * s, cz + lx * s + lz * c);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t);
    if (sh === 2) put(i, ct * hw * 1.65, st * hw * 0.62);
    else if (sh === 3) put(i, ct * hw * (0.7 + 0.45 * (0.5 + 0.5 * Math.sin(t * 5 + cx))), st * hw * (0.7 + 0.45 * (0.5 + 0.5 * Math.sin(t * 5 + cx))));
    else if (sh === 4) put(i, ct * hw * (0.55 + 0.5 * Math.abs(Math.sin(t * 3))), st * hw * (0.55 + 0.5 * Math.abs(Math.sin(t * 3))));
    else if (sh === 5) put(i, ct * hw * 0.9, st * (st >= 0 ? hw * 1.4 : hw * 0.4));
    else if (sh === 6) put(i, ct * hw * 0.85, st * hw * 0.85);
    else put(i, ct * hw, st * hw);
  }
}
