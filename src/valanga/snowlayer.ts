import * as THREE from 'three';
import { heightAt, snowThick, terrainMaterial, roadAt, liftAt, refreshTerrainThick, onRiver, waterDepth, floors, flatTargets, grid, bindSnowField, groundEdgeMask } from './terrain';
import { Tracks } from './fx';
import { smooth, clamp, noise2 } from './util';
import { G } from './state';
import { gameDelta } from './time';

// One world-fixed snow field. It is filled during LOADING and never recentered:
// footprints only edit texels, and snowfall eases those texels back to the baked snow.
const N = 1024;
const SEG = 192;
const data = new Uint8Array(N * N);
const val = new Float32Array(N * N); // shown press: -0.35 berm .. 1 dug. 0 is undisturbed.
const snow = new Float32Array(N * N); // current cover, metres
const baseSnowData = new Float32Array(N * N);
const activeTrackTexels = new Set<number>();
const tex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.UnsignedByteType);
tex.magFilter = THREE.LinearFilter;
tex.minFilter = THREE.LinearFilter;
tex.generateMipmaps = false;
tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
tex.needsUpdate = true;
let minX = -400, minZ = -400, span = 800;
let mesh: THREE.Mesh;
let geo: THREE.PlaneGeometry;
let dirty = false;
let sinceUp = 0;
let snowReady = false;
export const persistent: { x: number; z: number; r: number }[] = [];

const IRR = 2.399963229728653;
function fbmRot(x: number, y: number) {
  let s = 0, a = 0.55, f = 1;
  for (let o = 0; o < 4; o++) {
    const ang = o * IRR, c = Math.cos(ang), sn = Math.sin(ang);
    const rx = x * c - y * sn, ry = x * sn + y * c;
    s += a * noise2(rx * f, ry * f);
    f *= 2.07;
    a *= 0.5;
  }
  return s;
}
/** domain-warped gradient noise: wind-stretched ridges, broken hollows, tight clumps */
function organicSnow(x: number, z: number) {
  const q = fbmRot(x * 0.0075, z * 0.0075);
  const r = fbmRot(x * 0.0075 + 5.2, z * 0.0075 - 2.4);
  const wx = x + q * 26, wz = z + r * 11;
  const n = fbmRot(wx * 0.016, wz * 0.05);
  const drift = fbmRot(wx * 0.009 - 4.2, wz * 0.011 + 8.1);
  const micro = fbmRot(wx * 0.12 + 19, wz * 0.15 - 7);
  let t = 0.05 + smooth(-0.22, 0.28, n) * 0.32 + smooth(0.05, 0.22, drift) * 0.48 + micro * 0.045;
  if (heightAt(x, z) > 8) t += 0.1;
  let clear = 1;
  for (const f of flatTargets) {
    const d = Math.hypot(x - f.x, z - f.z);
    clear = Math.min(clear, smooth(f.r * 0.55, f.r * 1.05, d));
  }
  return t * clear;
}
function hardSkip(x: number, z: number) {
  if (onRiver(x, z)) return true;
  if (waterDepth(x, z) > 0.03) return true;
  for (const f of floors) if (x > f.minX - 0.85 && x < f.maxX + 0.85 && z > f.minZ - 0.85 && z < f.maxZ + 0.85) return true;
  return false;
}
function gaussK() {
  const s = 1.05;
  const raw = [0, 1, 2].map((d) => Math.exp(-0.5 * (d / s) * (d / s)));
  const sum = raw[0] + 2 * raw[1] + 2 * raw[2];
  return raw.map((v) => v / sum);
}
const GK = gaussK();
function blurAxis(src: Float32Array, dst: Float32Array, horizontal: boolean) {
  const k0 = GK[0], k1 = GK[1], k2 = GK[2];
  for (let j = 0; j < N; j++) {
    const row = j * N;
    for (let i = 0; i < N; i++) {
      let acc = 0;
      for (let d = -2; d <= 2; d++) {
        const w = d === 0 ? k0 : Math.abs(d) === 1 ? k1 : k2;
        const ii = horizontal ? Math.max(0, Math.min(N - 1, i + d)) : i;
        const jj = horizontal ? j : Math.max(0, Math.min(N - 1, j + d));
        acc += src[jj * N + ii] * w;
      }
      dst[row + i] = acc;
    }
  }
}
function blur5(field: Float32Array, tmp: Float32Array) {
  blurAxis(field, tmp, true);
  blurAxis(tmp, field, false);
}
function smoothEdges(field: Float32Array, tmp: Float32Array) {
  const wts = [1, 2, 1, 2, 4, 2, 1, 2, 1];
  tmp.set(field);
  for (let j = 1; j < N - 1; j++) {
    for (let i = 1; i < N - 1; i++) {
      const x = minX + (i + 0.5) / N * span, z = minZ + (j + 0.5) / N * span;
      const m = groundEdgeMask(x, z);
      if (m < 0.04) continue;
      let acc = 0, n = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) acc += tmp[(j + dj) * N + (i + di)] * wts[n++];
      const k = j * N + i;
      field[k] = tmp[k] * (1 - m) + (acc / 16) * m;
    }
  }
}
function sanitize(v: number) {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 0.95 ? 0.95 : v;
}
function frame() { return new Promise((r) => requestAnimationFrame(() => r(null))); }

/** fill the world snow once. Call from LOADING, after roads and houses exist. */
export async function prepareSnowField(onProgress?: (f: number) => void) {
  const { WORLD } = grid();
  minX = -WORLD; minZ = -WORLD; span = WORLD * 2;
  const tmp = new Float32Array(N * N);
  for (let j = 0; j < N; j++) {
    const z = minZ + (j + 0.5) / N * span;
    const row = j * N;
    for (let i = 0; i < N; i++) {
      const x = minX + (i + 0.5) / N * span;
      let t = 0;
      if (!hardSkip(x, z)) {
        t = organicSnow(x, z);
        const rd = roadAt(x, z);
        if (rd[0] > 0.2) {
          const road = smooth(0.25, 0.7, rd[0]);
          t = t * (1 - road) + 0.015 * road;
        }
      }
      tmp[row + i] = sanitize(t);
    }
    if ((j & 31) === 0) { onProgress?.(j / N * 0.62); await frame(); }
  }
  blur5(tmp, baseSnowData);
  onProgress?.(0.72); await frame();
  blur5(tmp, baseSnowData);
  onProgress?.(0.82); await frame();
  smoothEdges(tmp, baseSnowData);
  for (let j = 0; j < N; j++) {
    const z = minZ + (j + 0.5) / N * span;
    const row = j * N;
    for (let i = 0; i < N; i++) {
      const x = minX + (i + 0.5) / N * span;
      const t = hardSkip(x, z) ? 0 : sanitize(tmp[row + i]);
      baseSnowData[row + i] = t;
      snow[row + i] = t;
    }
  }
  val.fill(0);
  const neutral = Math.round((0.35 / 1.35) * 255);
  data.fill(neutral);
  activeTrackTexels.clear();
  tex.needsUpdate = true;
  bindSnowField((x, z) => sample(baseSnowData, x, z));
  snowReady = true;
  bakeMesh();
  onProgress?.(1);
}

export function makeSnowLayer(scene: THREE.Scene) {
  const { WORLD } = grid();
  minX = -WORLD; minZ = -WORLD; span = WORLD * 2;
  const S = span;
  geo = new THREE.PlaneGeometry(S, S, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  geo.setAttribute('aLift', new THREE.BufferAttribute(new Float32Array((SEG + 1) * (SEG + 1)), 1));
  geo.setAttribute('aSnow', new THREE.BufferAttribute(new Float32Array((SEG + 1) * (SEG + 1) * 3), 3));
  const mat = terrainMaterial(`
    vec2 tuv = position.xz / ${S.toFixed(1)} + 0.5;
    float tr = texture2D(uTrail, tuv).r * 1.35 - 0.35;
    float th = aSnow.x * aSnow.y;
    // prints show even in ankle-deep snow: a step always sinks at least a few centimetres
    float pd = max(th, 0.065 * (1.0 - aSnow.z)) * 0.92; // on a road a step only presses the thin film
    float berm = max(-tr, 0.0);
    float snowDispY = 0.03 + th - pd * tr + berm * pd * 0.42;
    vTUV = tuv; vPD = min(pd, 0.3);
  `, 'uniform sampler2D uTrail; attribute vec3 aSnow; varying vec2 vTUV; varying float vPD;', { uTrail: { value: tex }, uTexel: { value: 1 / N } },
  'uniform sampler2D uTrail; uniform float uTexel; varying vec2 vTUV; varying float vPD;',
  `{ // per-pixel slope of the dug snow: crisp boot prints, paw prints, ruts and berms
    float e = uTexel;
    float gx = (texture2D(uTrail, vTUV + vec2(e, 0.0)).r - texture2D(uTrail, vTUV - vec2(e, 0.0)).r) * 1.35;
    float gz = (texture2D(uTrail, vTUV + vec2(0.0, e)).r - texture2D(uTrail, vTUV - vec2(0.0, e)).r) * 1.35;
    float k = 2.4 * vPD / (2.0 * e * ${S.toFixed(1)});
    nws = normalize(nws + vec3(gx * k, 0.0, gz * k));
  }`,
  `{ // pressed snow is compacted and sits in its own shade (reads in sun and under the trees alike); berms catch light
    float trf = texture2D(uTrail, vTUV).r * 1.35 - 0.35;
    float dd = max(trf, 0.0) * vPD;
    vec3 shade = mix(vec3(0.84, 0.88, 0.95), vec3(0.52, 0.6, 0.76), smoothstep(0.02, 0.3, dd));
    diffuseColor.rgb *= mix(vec3(1.0), shade, smoothstep(0.03, 0.25, trf) * (1.0 - roadK * 0.85));
    diffuseColor.rgb *= 1.0 + max(-trf, 0.0) * 0.48 * (1.0 - roadK);
  }`);
  mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  scene.add(mesh);
  bakeMesh();
  makeClumps(scene);
  Tracks.surface = (x: number, z: number) => { const th = sample(baseSnowData, x, z); const press = pressDepth(x, z, th) * trailAt(x, z); return heightAt(x, z) + 0.03 + th - Math.min(0.22, press) + 0.01; };
}
function bakeMesh() {
  if (!geo) return;
  const p = geo.attributes.position as THREE.BufferAttribute;
  const a = geo.attributes.aSnow as THREE.BufferAttribute;
  const lf = geo.attributes.aLift as THREE.BufferAttribute;
  const half = span * 0.5;
  for (let i = 0; i < p.count; i++) {
    const wx = p.getX(i), wz = p.getZ(i);
    p.setY(i, heightAt(wx, wz));
    lf.setX(i, liftAt(wx, wz));
    const edge = smooth(half, half - 12, Math.max(Math.abs(wx), Math.abs(wz)));
    a.setXYZ(i, snowReady ? sample(baseSnowData, wx, wz) : 0.2, edge, roadAt(wx, wz)[0]);
  }
  p.needsUpdate = true; a.needsUpdate = true; lf.needsUpdate = true;
  geo.computeVertexNormals();
}
function sample(arr: Float32Array, x: number, z: number) {
  if (!span) return 0;
  const fx = ((x - minX) / span) * N - 0.5, fz = ((z - minZ) / span) * N - 0.5;
  if (fx < 0 || fz < 0 || fx >= N - 1 || fz >= N - 1) return 0;
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const k = j * N + i;
  const a = arr[k], b = arr[k + 1], c = arr[k + N], d = arr[k + N + 1];
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}
function texIndex(i: number, j: number) {
  if (i < 0 || j < 0 || i >= N || j >= N) return -1;
  return j * N + i;
}
function texelCenter(i: number, j: number) {
  return [minX + (i + 0.5) / N * span, minZ + (j + 0.5) / N * span] as const;
}
export function trailAt(x: number, z: number) {
  const t = sample(val, x, z);
  return t > 0 ? t : 0;
}
function pressDepth(x: number, z: number, th: number) { return Math.max(th, 0.065 * (1 - roadAt(x, z)[0])) * 0.92; }
export function surfaceY(x: number, z: number) {
  const th = snowThick(x, z);
  return heightAt(x, z) + 0.03 + th - pressDepth(x, z, th) * trailAt(x, z);
}
/** the ground changed under the blanket (a road was painted): rebuild its depth in that box */
export function refreshSnowArea(x0: number, z0: number, x1: number, z1: number, ground = false) {
  refreshTerrainThick(x0, z0, x1, z1);
  if (!geo) return;
  const a = geo.attributes.aSnow as THREE.BufferAttribute, p = geo.attributes.position as THREE.BufferAttribute, lfa = geo.attributes.aLift as THREE.BufferAttribute;
  const half = span * 0.5;
  for (let i = 0; i < p.count; i++) {
    const wx = p.getX(i), wz = p.getZ(i);
    if (wx < x0 || wx > x1 || wz < z0 || wz > z1) continue;
    const edge = smooth(half, half - 12, Math.max(Math.abs(wx), Math.abs(wz)));
    a.setXYZ(i, snowThick(wx, wz), edge, roadAt(wx, wz)[0]);
    if (ground) { p.setY(i, heightAt(wx, wz)); lfa.setX(i, liftAt(wx, wz)); }
  }
  a.needsUpdate = true;
  if (ground) { p.needsUpdate = true; lfa.needsUpdate = true; geo.computeVertexNormals(); }
}
/** the field is the whole valley, so the camera no longer drags a patch */
export function focusSnow(_cx: number, _cz: number) { void _cx; void _cz; }

function writeByte(k: number) {
  const v = val[k];
  data[k] = v <= -0.35 ? 0 : v >= 1 ? 255 : ((v + 0.35) / 1.35) * 255;
}
function digAt(k: number, depth: number) {
  const base = baseSnowData[k];
  const left = base * (1 - depth);
  if (!(left < snow[k])) {
    const press = base > 0.025 ? (base - snow[k]) / base : 0;
    if (press <= val[k]) return;
  } else snow[k] = left;
  const press = base > 0.025 ? Math.min(1, (base - snow[k]) / base) : depth;
  if (press > val[k]) val[k] = press;
  writeByte(k);
  activeTrackTexels.add(k);
  dirty = true;
}
function bermAt(k: number, lip: number) {
  if (!(lip < val[k]) || val[k] > 0.18) return;
  val[k] = lip;
  writeByte(k);
  activeTrackTexels.add(k);
  dirty = true;
}
function quintic(t: number) {
  const x = t < 0 ? 0 : t > 1 ? 1 : t;
  return x * x * x * (x * (x * 6 - 15) + 10);
}
function range(x0: number, z0: number, x1: number, z1: number, pad: number) {
  const u0 = Math.max(0, Math.floor(((Math.min(x0, x1) - pad - minX) / span) * N));
  const u1 = Math.min(N - 1, Math.ceil(((Math.max(x0, x1) + pad - minX) / span) * N));
  const v0 = Math.max(0, Math.floor(((Math.min(z0, z1) - pad - minZ) / span) * N));
  const v1 = Math.min(N - 1, Math.ceil(((Math.max(z0, z1) + pad - minZ) / span) * N));
  return { u0, u1, v0, v1 };
}
function distSeg(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const abx = bx - ax, abz = bz - az, ab2 = abx * abx + abz * abz;
  let t = ab2 < 1e-8 ? 0 : ((px - ax) * abx + (pz - az) * abz) / ab2;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}
function paint(u0: number, u1: number, v0: number, v1: number, falloff: (wx: number, wz: number) => number, amount: number, berm: boolean, flank: number) {
  for (let j = v0; j <= v1; j++) for (let i = u0; i <= u1; i++) {
    const [wx, wz] = texelCenter(i, j);
    const e = falloff(wx, wz);
    const k = texIndex(i, j);
    if (k < 0) continue;
    if (e < 1) digAt(k, amount * (1 - quintic(e)));
    else if (berm && e < 1 + flank) {
      const d = (e - 1) / flank;
      const lip = -0.35 * Math.sin(Math.min(1, d) * Math.PI) * amount * (1 - quintic(d));
      bermAt(k, lip);
    }
  }
}
/** press the snow: r radius in metres, amount 0..1; berm adds a ridge around it. */
export function stamp(x: number, z: number, r: number, amount = 1, berm = true) {
  stampSegment(x, z, x, z, r, amount, berm);
}
/** an oval press (boot sole, body). The rim fades with a quintic, not a hard circle. */
export function stampOval(x: number, z: number, h: number, hw: number, hl: number, amount = 1, berm = true, _instant = false) {
  void _instant;
  const texel = span / N;
  hw = Math.max(texel * 0.72, hw); hl = Math.max(texel * 0.72, hl);
  const flank = berm ? 0.9 : 0;
  const R = Math.max(hw, hl) * (1 + flank);
  const rg = range(x, z, x, z, R);
  const sh = Math.sin(h), ch = Math.cos(h);
  paint(rg.u0, rg.u1, rg.v0, rg.v1, (wx, wz) => {
    const dx = wx - x, dz = wz - z;
    const lf = dx * sh + dz * ch, ls = dx * ch - dz * sh;
    return Math.hypot(lf / hl, ls / hw);
  }, amount, berm, flank);
}
/** continuous rut from the last point to this one. A capsule, so a fast step leaves no dots. */
export function stampSegment(x0: number, z0: number, x1: number, z1: number, radius: number, amount = 1, berm = true) {
  radius = Math.max(span / N * 0.72, radius);
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len > 40) { stampOval(x1, z1, 0, radius, radius, amount, berm); return; }
  const flank = berm ? 0.85 : 0;
  const rg = range(x0, z0, x1, z1, radius * (1 + flank));
  paint(rg.u0, rg.u1, rg.v0, rg.v1, (wx, wz) => distSeg(wx, wz, x0, z0, x1, z1) / radius, amount, berm, flank);
}
function heldOpen(k: number) {
  if (!persistent.length) return false;
  const i = k % N, j = (k / N) | 0;
  const [x, z] = texelCenter(i, j);
  for (const p of persistent) if ((x - p.x) * (x - p.x) + (z - p.z) * (z - p.z) < p.r * p.r) return true;
  return false;
}
function coverRate() {
  const s = G.weather?.snow || 0, w = G.weather?.wind || 0;
  // Calmo barely dusts, Fresco slow, Forte steady, Bufera fills a print in a few seconds
  return 0.00002 + s * 0.0009 + w * s * 0.00028;
}
export function updateSnowLayer(dt: number, _cx: number, _cz: number, _refill: number) {
  void _cx; void _cz; void _refill;
  for (const p of persistent) stamp(p.x, p.z, p.r, 1, false);
  const step = coverRate() * gameDelta(dt);
  if (step > 0 && activeTrackTexels.size) {
    const drop: number[] = [];
    for (const k of activeTrackTexels) {
      if (heldOpen(k)) continue;
      const base = baseSnowData[k];
      if (snow[k] < base - 1e-4) {
        snow[k] = Math.min(base, snow[k] + step * Math.max(0.05, base));
        val[k] = base > 0.025 ? Math.max(0, (base - snow[k]) / base) : 0;
      } else if (val[k] < 0) val[k] = Math.min(0, val[k] + step * 0.6);
      else { snow[k] = base; val[k] = 0; }
      writeByte(k);
      dirty = true;
      if (Math.abs(snow[k] - base) < 1e-3 && Math.abs(val[k]) < 0.012) {
        snow[k] = base; val[k] = 0; writeByte(k); drop.push(k);
      }
    }
    for (const k of drop) activeTrackTexels.delete(k);
  }
  sinceUp += dt;
  if (dirty && sinceUp >= 0.033) {
    tex.needsUpdate = true;
    dirty = false;
    sinceUp = 0;
  }
  updateClumps(dt);
}

// ---- snow clods thrown to the side of a boot, a paw or a dragged log ----
const CLUMPS = 180;
interface Clump {
  on: number; x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  life: number; max: number; sc: number; fade: number;
  landed: number; spin: number; rx: number; rz: number;
}
const clumps: Clump[] = [];
let clumpMesh: THREE.InstancedMesh | null = null;
let clumpFade: THREE.InstancedBufferAttribute | null = null;
const _cM = new THREE.Matrix4();
const _cP = new THREE.Vector3();
const _cQ = new THREE.Quaternion();
const _cS = new THREE.Vector3();
const _cE = new THREE.Euler();

function clumpGeo() {
  const g = new THREE.IcosahedronGeometry(0.085, 1);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 0.66 + Math.abs(Math.sin(x * 47.2 + z * 19.4) * Math.cos(y * 28.1 + x * 9.7)) * 0.7;
    p.setXYZ(i, x * n * 1.25, y * n * 0.58, z * n * 0.92);
  }
  g.computeVertexNormals();
  return g;
}
function makeClumps(scene: THREE.Scene) {
  for (let i = 0; i < CLUMPS; i++) clumps.push({ on: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, sc: 1, fade: 0, landed: 0, spin: 0, rx: 0, rz: 0 });
  const g = clumpGeo();
  clumpFade = new THREE.InstancedBufferAttribute(new Float32Array(CLUMPS), 1);
  clumpFade.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aFade', clumpFade);
  const mat = new THREE.MeshStandardMaterial({ color: 0xe7eef6, roughness: 0.9, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFade;\nvarying float vClumpFade;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvClumpFade = aFade;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vClumpFade;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        if (vClumpFade < 0.985) {
          float bayer = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
          if (bayer > vClumpFade) discard;
        }`);
  };
  mat.customProgramCacheKey = () => 'snowClump1';
  clumpMesh = new THREE.InstancedMesh(g, mat, CLUMPS);
  clumpMesh.count = 0;
  clumpMesh.frustumCulled = false;
  clumpMesh.castShadow = false;
  clumpMesh.receiveShadow = true;
  scene.add(clumpMesh);
}
function takeClump() {
  for (const c of clumps) if (!c.on) return c;
  let best = clumps[0];
  for (const c of clumps) if (c.life / c.max > best.life / best.max) best = c;
  return best;
}
/** throw n irregular clods sideways off a track. side: 1 right, -1 left, 0 either. */
export function tossClumps(x: number, z: number, heading: number, n = 1, power = 1, side = 0) {
  if (!clumpMesh) return;
  const th = snowThick(x, z);
  if (th < 0.1 || roadAt(x, z)[0] > 0.62) return;
  const fx = Math.sin(heading), fz = Math.cos(heading);
  for (let i = 0; i < n; i++) {
    const c = takeClump();
    const s = side === 0 ? (Math.random() < 0.5 ? 1 : -1) : side;
    const rx = Math.cos(heading) * s, rz = -Math.sin(heading) * s;
    const sp = (0.85 + Math.random() * 1.15) * power;
    c.on = 1;
    c.x = x + rx * (0.08 + Math.random() * 0.1);
    c.z = z + rz * (0.08 + Math.random() * 0.1);
    c.y = surfaceY(c.x, c.z) + 0.04;
    c.vx = rx * sp + fx * (0.15 + Math.random() * 0.45) * power;
    c.vz = rz * sp + fz * (0.15 + Math.random() * 0.45) * power;
    c.vy = (1.15 + Math.random() * 1.05) * Math.min(1.35, 0.55 + power * 0.55);
    c.life = 0;
    c.max = 2.3 + Math.random() * 1.4;
    c.sc = (0.5 + Math.random() * 0.75) * (0.75 + Math.min(0.45, th));
    c.fade = 1;
    c.landed = 0;
    c.spin = Math.random() * 6.28;
    c.rx = (Math.random() - 0.5) * 9;
    c.rz = (Math.random() - 0.5) * 9;
  }
}
function updateClumps(dt: number) {
  const mesh = clumpMesh, fade = clumpFade;
  if (!mesh || !fade || dt <= 0) return;
  let n = 0;
  for (const c of clumps) {
    if (!c.on) continue;
    c.life += dt;
    if (c.life >= c.max) { c.on = 0; continue; }
    if (!c.landed) {
      c.vy -= 8.2 * dt;
      c.vx *= Math.exp(-dt * 0.45);
      c.vz *= Math.exp(-dt * 0.45);
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      const floor = surfaceY(c.x, c.z) + c.sc * 0.035;
      if (c.y <= floor) { c.y = floor; c.vy = 0; c.vx *= 0.25; c.vz *= 0.25; c.landed = 1; }
    } else {
      c.vx *= Math.exp(-dt * 8);
      c.vz *= Math.exp(-dt * 8);
      c.x += c.vx * dt; c.z += c.vz * dt;
      c.y = surfaceY(c.x, c.z) + c.sc * 0.03;
    }
    const t = c.life / c.max;
    c.fade = t > 0.7 ? Math.max(0, 1 - (t - 0.7) / 0.3) : 1;
    if (c.landed && t > 0.7) c.y -= (1 - c.fade) * 0.05;
    _cE.set(c.rx * c.life, c.spin + c.life * 0.6, c.rz * c.life);
    _cQ.setFromEuler(_cE);
    _cS.set(c.sc, c.sc * (c.landed ? 0.82 : 1), c.sc);
    _cP.set(c.x, c.y, c.z);
    mesh.setMatrixAt(n, _cM.compose(_cP, _cQ, _cS));
    fade.setX(n, c.fade);
    n++;
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  fade.needsUpdate = true;
}
