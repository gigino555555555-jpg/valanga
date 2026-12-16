// Dry grass painted with the editor brush. Five curved cards, not a flat cross.
// The brush (size, density, scale), the strokes and Salva il mondo are unchanged.

import * as THREE from 'three';
import { level, type GrassStroke } from './leveldata';
import { heightAt, waterDepth, sharedUniforms } from './terrain';
import { surfaceY } from './snowlayer';
import { G } from './state';
import { P } from './player';
import { animals } from './actors';

const MAX = 14000;
const SINK = 0.04;
const STEP = 0.65;

interface Tuft { x: number; z: number; yaw: number; sx: number; sy: number }
const tufts: Tuft[] = [];
const buckets = new Map<string, number[]>();
let mesh: THREE.InstancedMesh | null = null;
let cur: GrassStroke | null = null;
let batch = false;

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
const _tilt = new THREE.Quaternion(), _yaw = new THREE.Quaternion(), _n = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);
const TINTS = [new THREE.Color('#b89b6a'), new THREE.Color('#9e8458'), new THREE.Color('#c7b086')];
const STAGE = [
  { amp: 0.05, freq: 0.85, frost: 0.18 },
  { amp: 0.12, freq: 1.35, frost: 0.4 },
  { amp: 0.28, freq: 2.1, frost: 0.65 },
  { amp: 0.52, freq: 3.15, frost: 0.95 },
];
const windU = {
  uTime: sharedUniforms.uTime,
  uWindDirection: { value: new THREE.Vector2(1, 0.2).normalize() },
  uWindAmp: { value: STAGE[0].amp },
  uWindFreq: { value: STAGE[0].freq },
  uFrost: { value: STAGE[0].frost },
};
const push = new Float32Array(MAX * 2);
const vel = new Float32Array(MAX * 2);
const live = new Set<number>();
let pushAttr: THREE.InstancedBufferAttribute | null = null;

function hash(x: number, z: number) {
  let n = Math.imul(Math.floor(x * 100) | 0, 374761393) ^ Math.imul(Math.floor(z * 100) | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function cell(x: number, z: number) { return `${Math.floor(x / 0.8)},${Math.floor(z / 0.8)}`; }
function bucketAdd(i: number) {
  const k = cell(tufts[i].x, tufts[i].z);
  const list = buckets.get(k); if (list) list.push(i); else buckets.set(k, [i]);
}
function crowded(x: number, z: number, d: number) {
  const ix = Math.floor(x / 0.8), iz = Math.floor(z / 0.8), r = Math.ceil(d / 0.8), d2 = d * d;
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const list = buckets.get(`${ix + dx},${iz + dz}`); if (!list) continue;
    for (const i of list) { const t = tufts[i]; if ((t.x - x) ** 2 + (t.z - z) ** 2 < d2) return true; }
  }
  return false;
}
function rebucket() {
  buckets.clear();
  for (let i = 0; i < tufts.length; i++) bucketAdd(i);
}
function groundQuat(x: number, z: number, yaw: number) {
  const e = 0.8;
  const hx = heightAt(x + e, z) - heightAt(x - e, z);
  const hz = heightAt(x, z + e) - heightAt(x, z - e);
  _n.set(-hx * 0.35, e * 2, -hz * 0.35).normalize();
  _tilt.setFromUnitVectors(up, _n);
  _yaw.setFromAxisAngle(up, yaw);
  _q.copy(_tilt).multiply(_yaw);
}
function clearBend() {
  push.fill(0); vel.fill(0); live.clear();
  if (pushAttr) { (pushAttr.array as Float32Array).fill(0); pushAttr.needsUpdate = true; }
}

/** five curved cards. Irregular yaw, lean and a tip arch so the top view is not a cross. */
function tuftGeometry() {
  const angles = [0, 74, 141, 218, 289].map((d) => d * Math.PI / 180);
  const SY = 4, SX = 2, W = 1.2, H = 1.35;
  const cols = SX + 1, rows = SY + 1, per = cols * rows;
  const pos = new Float32Array(angles.length * per * 3);
  const uv = new Float32Array(angles.length * per * 2);
  const nor = new Float32Array(angles.length * per * 3);
  const idx: number[] = [];
  let v = 0;
  for (const a of angles) {
    const ox = Math.cos(a), oz = Math.sin(a);
    const tx = -oz, tz = ox;
    const base = v;
    for (let iy = 0; iy < rows; iy++) {
      const t = iy / SY;
      const lean = t * 0.06 + t * t * 0.24;
      const half = W * 0.5 * (1 - t * 0.22);
      const dLean = 0.06 + 2 * t * 0.24;
      let nx = -tz, ny = dLean, nz = tx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      for (let ix = 0; ix < cols; ix++) {
        const u = ix / SX;
        const across = (u - 0.5) * 2 * half;
        const o = (base + iy * cols + ix) * 3;
        pos[o] = tx * across + ox * lean;
        pos[o + 1] = t * H;
        pos[o + 2] = tz * across + oz * lean;
        const ou = (base + iy * cols + ix) * 2;
        uv[ou] = u; uv[ou + 1] = t;
        nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz;
      }
    }
    for (let iy = 0; iy < SY; iy++) for (let ix = 0; ix < SX; ix++) {
      const a0 = base + iy * cols + ix;
      idx.push(a0, a0 + cols, a0 + 1, a0 + 1, a0 + cols, a0 + cols + 1);
    }
    v += per;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  pushAttr = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2);
  pushAttr.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aPush', pushAttr);
  return g;
}

function upload(from: number) {
  if (!mesh || batch) return;
  if (from === 0) clearBend();
  for (let i = from; i < tufts.length; i++) {
    const t = tufts[i];
    const wet = waterDepth(t.x, t.z) > 0.18;
    groundQuat(t.x, t.z, t.yaw);
    _s.set(wet ? 0 : t.sx, wet ? 0 : t.sy, wet ? 0 : t.sx);
    _v.set(t.x, surfaceY(t.x, t.z) - SINK, t.z);
    mesh.setMatrixAt(i, _m.compose(_v, _q, _s));
    mesh.setColorAt(i, TINTS[(hash(t.x + 9, t.z + 2) * TINTS.length) | 0]);
  }
  mesh.count = tufts.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  if (tufts.length) mesh.computeBoundingSphere();
}

function paintDisc(cx: number, cz: number, r: number, density: number, scale: number) {
  const spacing = Math.max(0.22, scale * (2.15 - density * 1.5));
  const x0 = cx - r, z0 = cz - r;
  let added = 0;
  for (let z = z0; z <= cz + r; z += spacing) for (let x = x0; x <= cx + r; x += spacing) {
    const jx = x + (hash(x, z) - 0.5) * spacing * 0.65;
    const jz = z + (hash(z + 4, x) - 0.5) * spacing * 0.65;
    if ((jx - cx) ** 2 + (jz - cz) ** 2 > r * r) continue;
    if (waterDepth(jx, jz) > 0.15 || heightAt(jx, jz) > 70) continue;
    if (crowded(jx, jz, spacing * 0.62)) continue;
    if (tufts.length >= MAX) { upload(tufts.length - added); return; }
    tufts.push({
      x: jx, z: jz,
      yaw: hash(jx + 3, jz) * Math.PI * 2,
      sx: scale * (0.72 + hash(jx + 1, jz) * 0.66),
      sy: scale * (0.72 + hash(jx, jz + 5) * 0.66),
    });
    bucketAdd(tufts.length - 1);
    added++;
  }
  if (added) upload(tufts.length - added);
}
function eraseDisc(cx: number, cz: number, r: number) {
  const r2 = r * r;
  const next = tufts.filter((t) => (t.x - cx) ** 2 + (t.z - cz) ** 2 > r2);
  if (next.length === tufts.length) return;
  tufts.length = 0;
  for (const t of next) tufts.push(t);
  rebucket();
  upload(0);
}

export function initGrass(scene: THREE.Scene) {
  const geo = tuftGeometry();
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  const base = import.meta.env.BASE_URL || '/';
  const tex = loader.load(`${base}${base.endsWith('/') ? '' : '/'}erba_secca.png`);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = G.renderer?.capabilities?.getMaxAnisotropy?.() || 8;
  const mat = new THREE.MeshStandardMaterial({
    map: tex, alphaTest: 0.42, side: THREE.DoubleSide, depthWrite: true, roughness: 1, metalness: 0, vertexColors: true,
  });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, windU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime; uniform vec2 uWindDirection; uniform float uWindAmp; uniform float uWindFreq;
attribute vec2 aPush;
varying float vH;`)
      .replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
mvPosition = instanceMatrix * mvPosition;
#endif
vec3 worldPos = (modelMatrix * mvPosition).xyz;
vH = uv.y;
{
  float bend = uv.y * uv.y;
  float along = dot(worldPos.xz, uWindDirection);
  float gust = sin(uTime * uWindFreq + along * 0.42) * 0.65 + sin(uTime * uWindFreq * 0.41 + along * 0.15) * 0.35;
  float flutter = sin(uTime * uWindFreq * 3.4 + along * 1.8) * pow(max(uv.y, 0.0), 2.5);
  vec2 side = vec2(-uWindDirection.y, uWindDirection.x);
  vec2 off = uWindDirection * gust * uWindAmp * bend;
  off += side * flutter * uWindAmp * 0.55;
  off += aPush * bend;
  worldPos.x += off.x;
  worldPos.z += off.y;
  worldPos.y -= dot(off, off) * 0.28 * bend;
}
mvPosition = viewMatrix * vec4(worldPos, 1.0);
gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uFrost;
varying float vH;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  float shade = 1.0 - smoothstep(0.0, 0.35, vH);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.36, 0.40, 0.46), shade);
  float tip = smoothstep(0.72, 0.96, vH);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 0.96), tip * uFrost);
}`);
  };
  mat.customProgramCacheKey = () => 'dryGrassCurve1';
  mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.count = 0; mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
  scene.add(mesh);
  rebuildGrass();
}

function apply(st: GrassStroke, x: number, z: number) {
  if (st.e) eraseDisc(x, z, st.r); else paintDisc(x, z, st.r, st.d, st.sc);
}
export function beginGrass(x: number, z: number, r: number, d: number, sc: number, erase: boolean) {
  cur = { r: +r.toFixed(2), d: +d.toFixed(3), sc: +sc.toFixed(3), e: erase ? 1 : 0, p: [+x.toFixed(2), +z.toFixed(2)] };
  level.grass.push(cur);
  apply(cur, cur.p[0], cur.p[1]);
}
export function extendGrass(x: number, z: number) {
  if (!cur) return;
  const p = cur.p, lx = p[p.length - 2], lz = p[p.length - 1];
  const step = Math.max(0.55, cur.r * 0.34), dist = Math.hypot(x - lx, z - lz);
  if (dist < step) return;
  const n = Math.floor(dist / step);
  for (let i = 1; i <= n; i++) {
    const px = +(lx + ((x - lx) * i) / n).toFixed(2), pz = +(lz + ((z - lz) * i) / n).toFixed(2);
    p.push(px, pz); apply(cur, px, pz);
  }
}
export function endGrass() { cur = null; }
export function undoGrass() {
  if (!level.grass.length) return false;
  level.grass.pop(); cur = null; rebuildGrass(); return true;
}
export function clearGrass() {
  if (!level.grass.length) return false;
  level.grass.length = 0; cur = null; rebuildGrass(); return true;
}
export function rebuildGrass() {
  if (!mesh) return;
  batch = true;
  tufts.length = 0; buckets.clear();
  for (const st of level.grass) for (let k = 0; k < st.p.length; k += 2) apply(st, st.p[k], st.p[k + 1]);
  batch = false;
  upload(0);
}
/** the ground moved: sit the painted tufts back on it, and hide any that fell in the water */
export function settleGrass(b: { x0: number; z0: number; x1: number; z1: number } | null) {
  if (!mesh || !tufts.length) return;
  if (!b) { upload(0); return; }
  for (let i = 0; i < tufts.length; i++) {
    const t = tufts[i];
    if (t.x < b.x0 || t.x > b.x1 || t.z < b.z0 || t.z > b.z1) continue;
    const wet = waterDepth(t.x, t.z) > 0.18;
    groundQuat(t.x, t.z, t.yaw);
    _s.set(wet ? 0 : t.sx, wet ? 0 : t.sy, wet ? 0 : t.sx);
    _v.set(t.x, surfaceY(t.x, t.z) - SINK, t.z);
    mesh.setMatrixAt(i, _m.compose(_v, _q, _s));
  }
  mesh.instanceMatrix.needsUpdate = true;
}

/** gusts follow the wind gauge. A step within 0.65 m bends the tips away, then the tuft springs back. */
export function updateGrass(dt: number) {
  if (!mesh || !pushAttr || !tufts.length) return;
  const stepDt = Math.min(0.05, Math.max(0, dt));
  const s = Math.min(1, G.windVec.length() / 7);
  const stage = s > 0.75 ? 3 : s > 0.45 ? 2 : s > 0.2 ? 1 : 0;
  const tgt = STAGE[stage];
  const ease = 1 - Math.exp(-stepDt * 1.6);
  windU.uWindAmp.value += (tgt.amp - windU.uWindAmp.value) * ease;
  windU.uWindFreq.value += (tgt.freq - windU.uWindFreq.value) * ease;
  windU.uFrost.value += (tgt.frost - windU.uFrost.value) * ease;
  const dir = G.windDir;
  const len = Math.hypot(dir.x, dir.z) || 1;
  windU.uWindDirection.value.set(dir.x / len, dir.z / len);

  const want = new Map<number, { x: number; z: number }>();
  const stamp = (x: number, z: number) => {
    const ix = Math.floor(x / 0.8), iz = Math.floor(z / 0.8), R2 = STEP * STEP;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const list = buckets.get(`${ix + dx},${iz + dz}`);
      if (!list) continue;
      for (const i of list) {
        const t = tufts[i];
        const dxs = t.x - x, dzs = t.z - z, d2 = dxs * dxs + dzs * dzs;
        if (d2 >= R2 || d2 < 1e-8) continue;
        const dist = Math.sqrt(d2), mag = (1 - dist / STEP) * 0.42;
        const nx = dxs / dist * mag, nz = dzs / dist * mag;
        const prev = want.get(i);
        if (!prev || nx * nx + nz * nz > prev.x * prev.x + prev.z * prev.z) want.set(i, { x: nx, z: nz });
        live.add(i);
      }
    }
  };
  if (P.obj) stamp(P.pos.x, P.pos.z);
  for (const a of animals) if (a && !a.dead && a.pos) stamp(a.pos.x, a.pos.z);
  if (!live.size) return;
  const arr = pushAttr.array as Float32Array;
  const K = 42, C = 8.5;
  for (const i of [...live]) {
    const goal = want.get(i);
    const tx = goal ? goal.x : 0, tz = goal ? goal.z : 0;
    const o = i * 2;
    const ax = (tx - push[o]) * K - vel[o] * C;
    const az = (tz - push[o + 1]) * K - vel[o + 1] * C;
    vel[o] += ax * stepDt; vel[o + 1] += az * stepDt;
    push[o] += vel[o] * stepDt; push[o + 1] += vel[o + 1] * stepDt;
    arr[o] = push[o]; arr[o + 1] = push[o + 1];
    if (!goal && push[o] * push[o] + push[o + 1] * push[o + 1] < 1e-6 && vel[o] * vel[o] + vel[o + 1] * vel[o + 1] < 1e-6) {
      live.delete(i);
      push[o] = push[o + 1] = vel[o] = vel[o + 1] = arr[o] = arr[o + 1] = 0;
    }
  }
  pushAttr.needsUpdate = true;
}
