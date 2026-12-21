// GPU wind + snow on living pines, dead pines and bushes.
// One shared program. Per-material uniforms (uSwayScale, uFlutterScale, …)
// so a felled copy can freeze at 0 without touching the standing forest.
// Grass (valley tufts and the editor brush) is a different shader — leave it alone.
import * as THREE from 'three';
import { sharedUniforms } from './terrain';

export const foliageUniforms = {
  uTime: sharedUniforms.uTime,
  uWindStrength: { value: 0.12 },
  uWindDirection: { value: new THREE.Vector2(0.92, 0.38).normalize() },
  uGustStrength: { value: 0.15 },
};

interface LocalWind {
  uSwayScale: { value: number };
  uFlutterScale: { value: number };
  uFreq: { value: number };
  uSnow: { value: number };
  uWhite: { value: number };
  uCrouch: { value: number };
  uMinY: { value: number };
  uMaxY: { value: number };
}

const VERT_HEAD = `
uniform float uTime;
uniform float uWindStrength;
uniform vec2 uWindDirection;
uniform float uGustStrength;
uniform float uSwayScale;
uniform float uFlutterScale;
uniform float uFreq;
uniform float uCrouch;
uniform float uMinY;
uniform float uMaxY;
varying vec3 vFolN;
varying vec3 vFolP;
`;

const DEPTH_HEAD = `
uniform float uTime;
uniform float uWindStrength;
uniform vec2 uWindDirection;
uniform float uGustStrength;
uniform float uSwayScale;
uniform float uFlutterScale;
uniform float uFreq;
uniform float uCrouch;
uniform float uMinY;
uniform float uMaxY;
`;

const VERT_MOTION = `
  mat4 folM = modelMatrix;
  #ifdef USE_INSTANCING
  folM = modelMatrix * instanceMatrix;
  #endif
  vec3 folOrg = folM[3].xyz;
  mat3 folR = mat3(folM);
  vec3 ax = folR[0];
  vec3 az = folR[2];
  float lx = length(ax);
  float lz = length(az);
  ax = lx > 1e-5 ? ax / lx : vec3(1.0, 0.0, 0.0);
  az = lz > 1e-5 ? az / lz : vec3(0.0, 0.0, 1.0);
  vec3 folW = vec3(uWindDirection.x, 0.0, uWindDirection.y);
  vec2 ld = vec2(dot(ax, folW), dot(az, folW));
  float ldL = length(ld);
  ld = ldL > 1e-4 ? ld / ldL : vec2(1.0, 0.0);
  float seed = fract(sin(dot(folOrg.xz, vec2(127.1, 311.7))) * 43758.5453);
  float wob = (seed - 0.5) * 0.7;
  float wc = cos(wob), ws = sin(wob);
  ld = vec2(ld.x * wc - ld.y * ws, ld.x * ws + ld.y * wc);
  float phase = folOrg.x * 0.17 + folOrg.z * 0.13 + seed * 6.28318;
  float freq = max(uFreq, 0.2) * (0.78 + seed * 0.44);
  float gust = 0.62 + 0.38 * sin(uTime * 0.52 * freq + phase * 0.23);
  gust += uGustStrength * 0.22 * sin(uTime * 1.65 * freq + phase * 0.91);
  gust = clamp(gust, 0.15, 1.65);
  float sway = sin(uTime * 0.82 * freq + phase) * 0.7 + sin(uTime * 0.31 * freq + phase * 0.47 + 1.2) * 0.3;
  float ang = sway * uWindStrength * uSwayScale * (0.42 + 0.58 * gust) * (0.36 + seed * 0.28);
  float span = max(0.001, uMaxY - uMinY);
  float h = clamp((position.y - uMinY) / span, 0.0, 1.0);
  float h2 = h * h;
  vec2 push = ld * sin(ang) * span * h2;
  transformed.xz += push;
  transformed.y -= (1.0 - cos(ang)) * span * h2 * 0.72;
  transformed.y -= h2 * uWindStrength * uCrouch * gust * span * 0.16;
  float arm = length(position.xz);
  float fl = sin(uTime * 6.4 * freq + phase * 2.2 + position.y * 1.5 + arm * 2.4) * 0.65
           + sin(uTime * 9.8 * freq + phase * 1.3 + position.x * 2.7 + position.z * 2.1) * 0.35;
  float fAmp = uFlutterScale * uWindStrength * (0.35 + 0.65 * gust) * h2 * (0.045 + 0.22 * smoothstep(0.02, 1.5, arm));
  transformed.xz += ld * fl * fAmp;
  transformed.xz += vec2(-ld.y, ld.x) * fl * fAmp * 0.35;
  transformed.y += fl * fAmp * 0.2;
`;

const VERT_BODY = `
{
${VERT_MOTION}
  vec3 wn = folR * normal;
  float wnl = length(wn);
  vFolN = wnl > 1e-5 ? wn / wnl : vec3(0.0, 1.0, 0.0);
  vFolP = (folM * vec4(position, 1.0)).xyz;
}
`;

const FRAG_HEAD = `
uniform float uSnow;
uniform float uWhite;
uniform float uTime;
varying vec3 vFolN;
varying vec3 vFolP;
float folHash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float folNoise(vec3 p){
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = folHash(i);
  float n100 = folHash(i + vec3(1.0, 0.0, 0.0));
  float n010 = folHash(i + vec3(0.0, 1.0, 0.0));
  float n110 = folHash(i + vec3(1.0, 1.0, 0.0));
  float n001 = folHash(i + vec3(0.0, 0.0, 1.0));
  float n101 = folHash(i + vec3(1.0, 0.0, 1.0));
  float n011 = folHash(i + vec3(0.0, 1.0, 1.0));
  float n111 = folHash(i + vec3(1.0, 1.0, 1.0));
  return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y), mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
}
`;

const FRAG_BODY = `
if (uWhite > 0.5) {
  diffuseColor.rgb = vec3(0.96, 0.985, 1.0);
}
if (uSnow > 0.5) {
  vec3 fn = normalize(vFolN);
  float jag = folNoise(vFolP * 7.5) * 0.62 + folNoise(vFolP * 21.0) * 0.38;
  float up = fn.y + (jag - 0.48) * 0.34;
  float snow = smoothstep(0.35, 0.85, up);
  snow *= smoothstep(0.22, 0.58, fn.y * 0.75 + jag * 0.45);
  vec3 snowC = vec3(0.78, 0.87, 0.96) * (0.90 + jag * 0.16);
  diffuseColor.rgb = mix(diffuseColor.rgb, snowC, snow * 0.94);
  roughnessFactor = mix(roughnessFactor, 0.85, snow);
  float glint = smoothstep(0.78, 0.96, jag) * snow;
  float tw = 0.7 + 0.3 * sin(uTime * 2.2 + jag * 36.0);
  totalEmissiveRadiance += vec3(0.50, 0.64, 0.80) * glint * 0.26 * tw;
}
`;

function isLeaves(name: string, index: number, count: number) {
  const n = name.toLowerCase();
  if (/leaf|leave|frond|foglie|needle/.test(n)) return true;
  if (/branch|bark|trunk|wood|ramo/.test(n)) return false;
  return count === 1 || index === count - 1;
}

function profile(kind: 'pine' | 'dead' | 'bush', name: string, index: number, count: number) {
  const leaves = isLeaves(name, index, count);
  if (kind === 'dead') return { sway: 0.25, flutter: 0.05, freq: 1, snow: 0, white: 0, crouch: 0 };
  if (kind === 'bush') return { sway: 0.65, flutter: leaves ? 0.55 : 0.1, freq: 2.2, snow: leaves ? 1 : 0, white: 0, crouch: 1 };
  return { sway: 1, flutter: leaves ? 1 : 0, freq: 1, snow: leaves ? 1 : 0, white: leaves ? 1 : 0, crouch: 0 };
}

function dress(mat: THREE.MeshStandardMaterial, local: LocalWind) {
  mat.userData.foliageWind = local;
  mat.onBeforeCompile = function (this: THREE.Material, sh: { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string }) {
    const u = (this.userData.foliageWind as LocalWind) || local;
    Object.assign(sh.uniforms, foliageUniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_BODY}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${FRAG_BODY}`);
  };
  mat.customProgramCacheKey = () => 'foliageWind3';
}

/** Bend living pines, stiffen dead ones, shiver bushes. Snow only on leaves. */
export function applyFoliageWind(mat: THREE.Material | THREE.Material[], kind: 'pine' | 'dead' | 'bush', geo: THREE.BufferGeometry) {
  if (!geo.boundingBox) geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const minY = bb ? bb.min.y : 0;
  const maxY = bb ? Math.max(bb.max.y, bb.min.y + 0.2) : 1;
  const list = Array.isArray(mat) ? mat : [mat];
  list.forEach((m, i) => {
    if (!(m instanceof THREE.MeshStandardMaterial)) return;
    const p = profile(kind, m.name || '', i, list.length);
    dress(m, {
      uSwayScale: { value: p.sway },
      uFlutterScale: { value: p.flutter },
      uFreq: { value: p.freq },
      uSnow: { value: p.snow },
      uWhite: { value: p.white },
      uCrouch: { value: p.crouch },
      uMinY: { value: minY },
      uMaxY: { value: maxY },
    });
  });
}

const stillCache = new WeakMap<THREE.Material, THREE.Material>();

/** Same look, but this copy does not move. Shared by every felled / downed tree. */
export function stillFoliage(src: THREE.Material | THREE.Material[]): THREE.Material | THREE.Material[] {
  const one = (m: THREE.Material) => {
    const hit = stillCache.get(m);
    if (hit) return hit;
    const c = m.clone();
    const wind = m.userData.foliageWind as LocalWind | undefined;
    if (wind && m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) {
      c.userData.foliageWind = {
        uSwayScale: { value: 0 },
        uFlutterScale: { value: 0 },
        uFreq: { value: wind.uFreq.value },
        uSnow: { value: wind.uSnow.value },
        uWhite: { value: wind.uWhite?.value ?? 0 },
        uCrouch: { value: 0 },
        uMinY: { value: wind.uMinY.value },
        uMaxY: { value: wind.uMaxY.value },
      };
      c.onBeforeCompile = m.onBeforeCompile;
      c.customProgramCacheKey = () => 'foliageWind3';
    }
    stillCache.set(m, c);
    return c;
  };
  return Array.isArray(src) ? src.map(one) : one(src);
}

const depthSlot: LocalWind = {
  uSwayScale: { value: 1 },
  uFlutterScale: { value: 1 },
  uFreq: { value: 1 },
  uSnow: { value: 0 },
  uWhite: { value: 0 },
  uCrouch: { value: 0 },
  uMinY: { value: 0 },
  uMaxY: { value: 1 },
};
let foliageDepth: THREE.MeshDepthMaterial | null = null;
function depthMaterial() {
  if (foliageDepth) return foliageDepth;
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, foliageUniforms, depthSlot);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${DEPTH_HEAD}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n{${VERT_MOTION}}`);
  };
  m.customProgramCacheKey = () => 'foliageDepthWind1';
  foliageDepth = m;
  return m;
}
function copyWind(src: LocalWind | undefined) {
  const s = depthSlot;
  if (!src) {
    s.uSwayScale.value = 0; s.uFlutterScale.value = 0; s.uCrouch.value = 0;
    return;
  }
  s.uSwayScale.value = src.uSwayScale.value;
  s.uFlutterScale.value = src.uFlutterScale.value;
  s.uFreq.value = src.uFreq.value;
  s.uCrouch.value = src.uCrouch.value;
  s.uMinY.value = src.uMinY.value;
  s.uMaxY.value = src.uMaxY.value;
}

/** The sun's shadow pass bends with the same wind as the drawn tree, one pose per instance. */
export function attachFoliageShadow(mesh: THREE.Mesh) {
  const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  if (!list.some((m) => m?.userData?.foliageWind)) return false;
  mesh.customDepthMaterial = depthMaterial();
  mesh.onBeforeShadow = (_r, _o, _c, _sc, _g, depthPass, group) => {
    const index = (group as unknown as { materialIndex?: number } | null)?.materialIndex ?? 0;
    const src = list[index];
    copyWind(src?.userData?.foliageWind as LocalWind | undefined);
    if (!(depthPass instanceof THREE.MeshDepthMaterial)) return;
    const cut = src?.userData?.leafDepth as THREE.MeshDepthMaterial | undefined;
    if (!cut) return;
    depthPass.map = cut.map ?? depthPass.map;
    depthPass.alphaMap = cut.alphaMap ?? null;
    depthPass.alphaTest = cut.alphaTest ?? 0;
  };
  return true;
}

/** Gauge stages: Calmo 0.12, Fresco 0.35, Forte 0.70, Bufera 1.15. Weather wind already eases. */
function stageTarget(wind: number) {
  const w = Math.max(0, wind);
  if (w <= 0.12) {
    const t = w / 0.12;
    return { strength: 0.05 + 0.07 * t, gust: 0.06 + 0.1 * t };
  }
  if (w <= 0.3) {
    const t = (w - 0.12) / 0.18;
    return { strength: 0.12 + (0.35 - 0.12) * t, gust: 0.16 + (0.4 - 0.16) * t };
  }
  if (w <= 0.85) {
    const t = (w - 0.3) / 0.55;
    return { strength: 0.35 + (0.7 - 0.35) * t, gust: 0.4 + (0.78 - 0.4) * t };
  }
  const t = Math.min(1, (w - 0.85) / 0.15);
  return { strength: 0.7 + (1.15 - 0.7) * t, gust: 0.78 + (1 - 0.78) * t };
}

const _dir = { x: 0.92, z: 0.38 };

export function updateFoliageWind(dt: number, wind: number, dir: THREE.Vector3) {
  const tgt = stageTarget(wind);
  const k = 1 - Math.exp(-Math.max(0, dt) * 1.8);
  const U = foliageUniforms;
  U.uWindStrength.value += (tgt.strength - U.uWindStrength.value) * k;
  U.uGustStrength.value += (tgt.gust - U.uGustStrength.value) * k;
  _dir.x += (dir.x - _dir.x) * k;
  _dir.z += (dir.z - _dir.z) * k;
  const len = Math.hypot(_dir.x, _dir.z) || 1;
  U.uWindDirection.value.set(_dir.x / len, _dir.z / len);
}
