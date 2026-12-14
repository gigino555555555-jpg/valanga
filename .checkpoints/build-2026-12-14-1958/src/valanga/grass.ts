// Dry grass painted with the editor brush: four crossed cards of the tuft photo,
// bending in the wind the same way the valley's own grass does.
// Tips take the same grainy nevischio as the pine leaves. The wind bend is unchanged.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { level, type GrassStroke } from './leveldata';
import { heightAt, waterDepth, sharedUniforms } from './terrain';
import { surfaceY } from './snowlayer';

const MAX = 14000;
const W = 1.5, H = 1.5 * (663 / 768);

interface Tuft { x: number; z: number; yaw: number; sx: number; sy: number }
const tufts: Tuft[] = [];
const buckets = new Map<string, number[]>();
let mesh: THREE.InstancedMesh | null = null;
let cur: GrassStroke | null = null;
let batch = false;

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);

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

function upload(from: number) {
  if (!mesh || batch) return;
  for (let i = from; i < tufts.length; i++) {
    const t = tufts[i];
    const wet = waterDepth(t.x, t.z) > 0.18;
    _q.setFromAxisAngle(up, t.yaw);
    _s.set(wet ? 0 : t.sx, wet ? 0 : t.sy, wet ? 0 : t.sx);
    _v.set(t.x, surfaceY(t.x, t.z) - 0.02, t.z);
    mesh.setMatrixAt(i, _m.compose(_v, _q, _s));
  }
  mesh.count = tufts.length;
  mesh.instanceMatrix.needsUpdate = true;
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
      sx: scale * (0.92 + hash(jx + 1, jz) * 0.16),
      sy: scale * (0.86 + hash(jx, jz + 5) * 0.28),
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
  const base = new THREE.PlaneGeometry(W, H);
  base.translate(0, H / 2, 0);
  const parts = [0, 1, 2, 3].map((i) => base.clone().rotateY(i * Math.PI / 4));
  const geo = mergeGeometries(parts, false)!;
  const tex = new THREE.TextureLoader().load('assets/materials/drygrass.png');
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.06, side: THREE.DoubleSide, roughness: 1, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = sharedUniforms.uTime; sh.uniforms.uWindV = sharedUniforms.uWindV; sh.uniforms.uWindT = sharedUniforms.uWindT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWindT; uniform vec3 uWindV;\nvarying vec3 vGrassW;\nvarying float vGrassH;')
      .replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
mvPosition = instanceMatrix * mvPosition;
vec2 origin = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
#else
vec2 origin = mvPosition.xz;
#endif
vGrassW = (modelMatrix * mvPosition).xyz;
vGrassH = clamp(position.y / ${H.toFixed(6)}, 0.0, 1.0);
{
  float hg = clamp(position.y * 0.78, 0.0, 1.15);
  float h2 = hg * hg;
  float ws = length(uWindV.xz);
  vec2 wd = uWindV.xz / max(ws, 0.001);
  float along = dot(mvPosition.xz, wd);
  float env = clamp(0.46 + 0.36 * sin(uWindT * 0.7 + along * 0.22) + 0.16 * sin(uWindT * 0.3 + along * 0.09 + 1.4), 0.18, 1.2);
  float ph = along * 0.9 + origin.x * 0.33 + origin.y * 0.27;
  float sway = sin(uWindT * 1.35 + ph);
  float rustle = sin(uWindT * 5.2 + ph * 2.6 + position.x * 4.0);
  float amp = ws * 0.62 * env;
  vec2 bend = wd * amp * (0.7 + 0.42 * sway) * h2;
  bend += vec2(-wd.y, wd.x) * (sin(uWindT * 2.5 + ph * 1.5) * 0.06 + rustle * 0.22 * h2 * hg) * ws * h2;
  float twist = (sway * 0.28 + rustle * 0.4 * hg) * hg * (0.25 + ws);
  float s = sin(twist), c = cos(twist);
  vec2 rel = mvPosition.xz - origin;
  mvPosition.x = origin.x + rel.x * c - rel.y * s;
  mvPosition.z = origin.y + rel.x * s + rel.y * c;
  mvPosition.xz += bend;
  mvPosition.y -= dot(bend, bend) * (0.45 + h2);
}
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uTime;
varying vec3 vGrassW;
varying float vGrassH;
float dgHash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float dgNoise(vec3 p){
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = dgHash(i);
  float n100 = dgHash(i + vec3(1.0, 0.0, 0.0));
  float n010 = dgHash(i + vec3(0.0, 1.0, 0.0));
  float n110 = dgHash(i + vec3(1.0, 1.0, 0.0));
  float n001 = dgHash(i + vec3(0.0, 0.0, 1.0));
  float n101 = dgHash(i + vec3(1.0, 0.0, 1.0));
  float n011 = dgHash(i + vec3(0.0, 1.0, 1.0));
  float n111 = dgHash(i + vec3(1.0, 1.0, 1.0));
  return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y), mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  float h = clamp(vGrassH, 0.0, 1.0);
  float jag = dgNoise(vGrassW * 7.5) * 0.62 + dgNoise(vGrassW * 21.0) * 0.38;
  float up = h + (jag - 0.48) * 0.34;
  float snow = smoothstep(0.35, 0.85, up);
  snow *= smoothstep(0.22, 0.58, h * 0.75 + jag * 0.45);
  vec3 snowC = vec3(0.78, 0.87, 0.96) * (0.90 + jag * 0.16);
  diffuseColor.rgb = mix(diffuseColor.rgb, snowC, snow * 0.94);
  roughnessFactor = mix(roughnessFactor, 0.85, snow);
  float glint = smoothstep(0.78, 0.96, jag) * snow;
  float tw = 0.7 + 0.3 * sin(uTime * 2.2 + jag * 36.0);
  totalEmissiveRadiance += vec3(0.50, 0.64, 0.80) * glint * 0.26 * tw;
}`);
  };
  mat.customProgramCacheKey = () => 'dryGrassSnow1';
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
    _q.setFromAxisAngle(up, t.yaw);
    _s.set(wet ? 0 : t.sx, wet ? 0 : t.sy, wet ? 0 : t.sx);
    _v.set(t.x, surfaceY(t.x, t.z) - 0.02, t.z);
    mesh.setMatrixAt(i, _m.compose(_v, _q, _s));
  }
  mesh.instanceMatrix.needsUpdate = true;
}
