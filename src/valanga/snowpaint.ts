// Editor snow brush. It only changes the snow thickness the game already reads
// (snowThick). The ground mesh, the dig stamps and the snow shaders stay as they are.
import { G } from './state';
import { snowBase, bindSnowPaint } from './terrain';
import { refreshSnowArea, focusSnow } from './snowlayer';
import { level, type SnowStroke } from './leveldata';
import { fbm, clamp } from './util';

export const SNOW_SHAPES = ['Tondo', 'Frastagliato', 'Cresta ventata', 'Spruzzo / Zolle'];
const CELL = 0.1;
const CS = 32;
const chunks = new Map<number, Float32Array>();

function keyOf(cx: number, cz: number) { return (cx + 200000) * 400003 + (cz + 200000); }
function cell(i: number, j: number) {
  const cx = Math.floor(i / CS), cz = Math.floor(j / CS);
  const key = keyOf(cx, cz);
  let c = chunks.get(key);
  if (!c) { c = new Float32Array(CS * CS); chunks.set(key, c); }
  return { c, k: (j - cz * CS) * CS + (i - cx * CS) };
}
function peek(i: number, j: number) {
  const cx = Math.floor(i / CS), cz = Math.floor(j / CS);
  const c = chunks.get(keyOf(cx, cz));
  if (!c) return 0;
  const lx = i - cx * CS, lz = j - cz * CS;
  if (lx < 0 || lz < 0 || lx >= CS || lz >= CS) return 0;
  return c[lz * CS + lx];
}
/** extra metres painted on top of the generated snow. Negative digs the cover back toward bare ground. */
export function snowPaintAt(x: number, z: number) {
  const fx = x / CELL, fz = z / CELL;
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const a = peek(i, j), b = peek(i + 1, j), c = peek(i, j + 1), d = peek(i + 1, j + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function ss(e0: number, e1: number, x: number) {
  const t = x <= e0 ? 0 : x >= e1 ? 1 : (x - e0) / (e1 - e0);
  return t * t * (3 - 2 * t);
}
/** 0..1 brush weight. Stable for a stroke: the seed and the wind angle do not change while you drag. */
export function snowFalloff(st: Pick<SnowStroke, 'sh' | 'w' | 'a' | 'seed'>, dx: number, dz: number, wx: number, wz: number) {
  const r = Math.max(0.005, st.w * 0.5);
  if (st.sh === 1) {
    const ang = Math.atan2(dz, dx);
    const jag = fbm(Math.cos(ang) * 1.7 + wx * 0.37, Math.sin(ang) * 1.7 + wz * 0.37, 3)
      + fbm(Math.cos(ang * 3) * 0.8 + wx * 0.91, Math.sin(ang * 3) * 0.8 + wz * 0.91, 2) * 0.45;
    const rr = r * (0.62 + 0.5 * clamp(jag + 0.35, 0, 1));
    return 1 - ss(rr * 0.35, rr, Math.hypot(dx, dz));
  }
  if (st.sh === 2) {
    const c = Math.cos(st.a), s = Math.sin(st.a);
    const along = dx * c + dz * s, side = dx * -s + dz * c;
    const e = Math.hypot(along / (r * 1.45), side / (r * 0.46));
    if (e >= 1) return 0;
    return along >= 0 ? 1 - ss(0.62, 1, e) : 1 - ss(0.05, 1, e);
  }
  if (st.sh === 3) {
    let m = 0;
    for (let i = 0; i < 7; i++) {
      const a = hash(st.seed + i * 19.1) * Math.PI * 2;
      const rad = hash(st.seed + i * 7.3) * r * 0.78;
      const br = r * (0.16 + hash(st.seed + i * 3.1) * 0.28);
      const d = Math.hypot(dx - Math.cos(a) * rad, dz - Math.sin(a) * rad);
      if (d < br) m = Math.max(m, 1 - ss(br * 0.15, br, d));
    }
    return m;
  }
  return 1 - ss(r * 0.15, r, Math.hypot(dx, dz));
}
function reach(st: SnowStroke) {
  const r = st.w * 0.5;
  return r * (st.sh === 2 ? 1.7 : st.sh === 3 ? 1.15 : 1.25) + CELL;
}

const touch = new Map<number, { before: number; peak: number }>();
function dab(st: SnowStroke, x: number, z: number) {
  const R = reach(st);
  const i0 = Math.floor((x - R) / CELL), i1 = Math.ceil((x + R) / CELL);
  const j0 = Math.floor((z - R) / CELL), j1 = Math.ceil((z + R) / CELL);
  let wrote = false;
  const put = (i: number, j: number, f: number) => {
    if (f <= 0.004) return;
    wrote = true;
    const slot = cell(i, j);
    const id = (i + 2000000) * 4000003 + (j + 2000000);
    let t = touch.get(id);
    if (!t) { t = { before: slot.c[slot.k], peak: 0 }; touch.set(id, t); }
    if (f <= t.peak) return;
    t.peak = f;
    const wx = i * CELL, wz = j * CELL;
    const base = snowBase(wx, wz);
    const amt = st.h * t.peak;
    // the painted metres stay. A high pile is not flattened, and it is not tied to a cap that reshapes it.
    if (!st.e) slot.c[slot.k] = Math.min(48, Math.max(0, base + t.before) + amt) - base;
    else {
      let total = Math.max(0, base + t.before - amt);
      if (total < 0.03) total *= total / 0.03;
      slot.c[slot.k] = total - base;
    }
  };
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const wx = i * CELL, wz = j * CELL;
    put(i, j, snowFalloff(st, wx - x, wz - z, wx, wz));
  }
  // a brush thinner than one cell still has to land on the ground under the cursor
  if (!wrote) put(Math.round(x / CELL), Math.round(z / CELL), snowFalloff(st, 0, 0, x, z));
  return { x0: x - R, z0: z - R, x1: x + R, z1: z + R };
}
function show(b: { x0: number; z0: number; x1: number; z1: number }) {
  focusSnow((b.x0 + b.x1) * 0.5, (b.z0 + b.z1) * 0.5);
  refreshSnowArea(b.x0, b.z0, b.x1, b.z1, false);
}

let cur: SnowStroke | null = null;
let tip: { x: number; z: number } | null = null;
function ensureSnow() { if (!level.snow) level.snow = []; }
export function beginSnow(sh: number, w: number, h: number, erase: boolean, x: number, z: number) {
  ensureSnow();
  const wind = Math.atan2(G.windDir.z, G.windDir.x);
  touch.clear();
  const px = +x.toFixed(2), pz = +z.toFixed(2);
  cur = {
    sh: Math.max(0, Math.min(3, sh | 0)), w: +w.toFixed(2), h: +h.toFixed(2), e: erase ? 1 : 0, a: +wind.toFixed(4),
    seed: (Math.abs(Math.sin(px * 12.9898 + pz * 78.233)) * 43758 | 0) || 1,
    p: [px, pz],
  };
  tip = { x: px, z: pz };
  level.snow.push(cur);
  show(dab(cur, px, pz));
}
export function extendSnow(x: number, z: number) {
  if (!cur) return;
  tip = { x, z };
  const p = cur.p, lx = p[p.length - 2], lz = p[p.length - 1];
  const step = Math.max(CELL, cur.w * (cur.sh === 3 ? 0.14 : 0.22)), dist = Math.hypot(x - lx, z - lz);
  if (dist < step) return;
  const n = Math.floor(dist / step);
  let b = { x0: x, z0: z, x1: x, z1: z };
  for (let i = 1; i <= n; i++) {
    const px = +(lx + ((x - lx) * i) / n).toFixed(2), pz = +(lz + ((z - lz) * i) / n).toFixed(2);
    p.push(px, pz);
    const d = dab(cur, px, pz);
    b = { x0: Math.min(b.x0, d.x0), z0: Math.min(b.z0, d.z0), x1: Math.max(b.x1, d.x1), z1: Math.max(b.z1, d.z1) };
  }
  show(b);
}
export function endSnow() {
  if (cur && tip) {
    const p = cur.p, lx = p[p.length - 2], lz = p[p.length - 1];
    if (Math.hypot(tip.x - lx, tip.z - lz) > 0.02) {
      const px = +tip.x.toFixed(2), pz = +tip.z.toFixed(2);
      p.push(px, pz);
      show(dab(cur, px, pz));
    }
  }
  cur = null; tip = null; touch.clear();
}
export function snowStrokeNow() { return cur ? { a: cur.a, seed: cur.seed, e: cur.e } : null; }

function replayAll() {
  chunks.clear();
  for (const st of level.snow) {
    touch.clear();
    for (let k = 0; k < st.p.length; k += 2) dab(st, st.p[k], st.p[k + 1]);
  }
  touch.clear();
}
export function undoSnow() {
  ensureSnow();
  if (!level.snow.length) return false;
  level.snow.pop(); cur = null; tip = null; touch.clear(); replayAll();
  refreshSnowArea(-1e9, -1e9, 1e9, 1e9, false);
  return true;
}
export function clearSnow() {
  ensureSnow();
  if (!level.snow.length) return false;
  level.snow.length = 0; cur = null; tip = null; touch.clear(); chunks.clear();
  refreshSnowArea(-1e9, -1e9, 1e9, 1e9, false);
  return true;
}
/** cursor ring in the shape that will actually be painted. frozen keeps the stroke from shimmering while you drag. */
export function snowOutline(sh: number, w: number, cx: number, cz: number, n: number, out: (i: number, x: number, z: number) => void, frozen?: { a: number; seed: number }) {
  const st = {
    sh, w,
    a: frozen ? frozen.a : Math.atan2(G.windDir.z, G.windDir.x),
    seed: frozen ? frozen.seed : (((Math.round(cx) * 13 + Math.round(cz) * 7) >>> 0) || 1),
  };
  const r = Math.max(0.01, w * 0.5) * (sh === 2 ? 1.55 : sh === 1 ? 1.22 : sh === 3 ? 1.35 : 1.05);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    let hit = 0;
    for (let k = 12; k >= 1; k--) {
      const m = r * (k / 12);
      if (snowFalloff(st, dx * m, dz * m, cx + dx * m, cz + dz * m) > 0.12) { hit = m; break; }
    }
    if (hit > 0) {
      let lo = Math.max(0, hit - r / 12), hi = Math.min(r, hit + r / 12);
      for (let k = 0; k < 5; k++) {
        const m = (lo + hi) * 0.5;
        if (snowFalloff(st, dx * m, dz * m, cx + dx * m, cz + dz * m) > 0.12) lo = m; else hi = m;
      }
      hit = lo;
    }
    out(i, cx + dx * hit, cz + dz * hit);
  }
}
export function initSnowPaint() {
  bindSnowPaint(snowPaintAt);
  ensureSnow();
  if (level.snow.length) replayAll();
}
bindSnowPaint(snowPaintAt);
