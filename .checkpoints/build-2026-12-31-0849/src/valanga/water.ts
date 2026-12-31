// Water in the hollows dug with the editor: a physical surface (depth colour, fresnel, sun and moon
// glints, a live mirror) plus wakes from whatever moves through it.
import * as THREE from 'three';
import { grid, WL, sharedUniforms, roadArrU, waterDepth, waterSurface } from './terrain';
import { G } from './state';
import { level, type WaterBody } from './leveldata';
import { env } from './env';

let group: THREE.Group;
let mat: THREE.MeshStandardMaterial;
// the ripples drift with the wind: their offset is summed up frame by frame, so a gust changes their
// speed, never their position (multiplying wind by the clock made the whole surface jump as one block)
const flowU = { uFlow: { value: new THREE.Vector2() }, uWindS: { value: 0.3 } };
const skyU = {
  uMoonDir: { value: new THREE.Vector3(0.2, 0.4, 0.1) },
  uMoonCol: { value: new THREE.Color(0.45, 0.55, 0.75) },
  uSky: { value: new THREE.Color(0.55, 0.68, 0.8) },
};
const RIP = 16;
const RIP_FREQ = 7.5, RIP_SPEED = 5.2, RIP_DECAY = 0.42, RIP_FADE = 0.48, RIP_LIFE = 6.5;
const WAVE_AMP = 0.012;
// x, z, startTime, intensity (metres). Intensity stays small: the ring is a normal, not a raised mesh.
const ripU = Array.from({ length: RIP }, () => new THREE.Vector4(0, 0, -100, 0));
const reflOn = { value: 0 };
const uRes = { value: new THREE.Vector2(1, 1) };
const uReflect = { value: null as THREE.Texture | null };
{
  const blank = new THREE.DataTexture(new Uint8Array([20, 40, 48, 255]), 1, 1);
  blank.needsUpdate = true;
  blank.colorSpace = THREE.LinearSRGBColorSpace;
  uReflect.value = blank;
}
const ripGlsl = `
uniform vec4 uRip[${RIP}];
float ripH(vec2 p) {
  float h = 0.0;
  for (int i = 0; i < ${RIP}; i++) {
    float age = uTime - uRip[i].z;
    float amp = uRip[i].w;
    float live = step(0.0, age) * step(age, ${RIP_LIFE.toFixed(1)}) * step(0.0008, amp);
    float dist = length(p - uRip[i].xy);
    float phase = dist * ${RIP_FREQ.toFixed(1)} - age * ${RIP_SPEED.toFixed(1)};
    float env = exp(-dist * ${RIP_DECAY.toFixed(2)}) * exp(-age * ${RIP_FADE.toFixed(2)});
    h += sin(phase) * env * amp * live;
  }
  return h;
}
vec2 ripS(vec2 p) {
  vec2 g = vec2(0.0);
  for (int i = 0; i < ${RIP}; i++) {
    float age = uTime - uRip[i].z;
    float amp = uRip[i].w;
    float live = step(0.0, age) * step(age, ${RIP_LIFE.toFixed(1)}) * step(0.0008, amp);
    vec2 dlt = p - uRip[i].xy;
    float dist = length(dlt);
    float distS = max(dist, 0.05);
    float phase = dist * ${RIP_FREQ.toFixed(1)} - age * ${RIP_SPEED.toFixed(1)};
    float env = exp(-dist * ${RIP_DECAY.toFixed(2)}) * exp(-age * ${RIP_FADE.toFixed(2)});
    float dh = env * amp * (${RIP_FREQ.toFixed(1)} * cos(phase) - ${RIP_DECAY.toFixed(2)} * sin(phase));
    g += (dlt / distS) * dh * live * smoothstep(0.0, 0.06, dist);
  }
  return g;
}
float ripFoam(vec2 p) {
  float f = 0.0;
  for (int i = 0; i < ${RIP}; i++) {
    float age = uTime - uRip[i].z;
    float amp = uRip[i].w;
    float live = step(0.0, age) * step(age, ${RIP_LIFE.toFixed(1)}) * step(0.02, amp);
    float dist = length(p - uRip[i].xy);
    float phase = dist * ${RIP_FREQ.toFixed(1)} - age * ${RIP_SPEED.toFixed(1)};
    float env = exp(-dist * ${RIP_DECAY.toFixed(2)}) * exp(-age * ${RIP_FADE.toFixed(2)});
    f += smoothstep(0.62, 0.96, sin(phase)) * env * smoothstep(0.022, 0.04, amp) * live;
  }
  return clamp(f, 0.0, 1.0);
}`;
/** an impact on the pond. Close fresh wakes are strengthened instead of stacked. */
export function ripple(x: number, z: number, amp: number) {
  if (!(amp > 0) || waterSurface(x, z) < -1e8) return;
  const now = sharedUniforms.uTime.value;
  const h = Math.min(0.042, 0.0035 + amp * 0.12);
  for (const r of ripU) {
    const age = now - r.z;
    if (age >= 0 && age < 0.18 && (r.x - x) * (r.x - x) + (r.y - z) * (r.y - z) < 0.28) {
      r.w = Math.min(0.042, Math.max(r.w, h));
      return;
    }
  }
  let slot = ripU[0];
  for (const r of ripU) if (r.z < slot.z) slot = r;
  slot.set(x, z, now, h);
}
/** swell plus the live wakes, in metres — the same curve the shader displaces */
export function getWaveHeightAt(x: number, z: number, time?: number) {
  const t = time ?? sharedUniforms.uTime.value;
  const a = 0.5 + flowU.uWindS.value * 0.8;
  const shore = Math.min(1, Math.max(0, waterDepth(x, z)) / 0.5);
  const wv = Math.sin(x * 1.7 + t * 2.6) * 0.32 + Math.sin(z * 2.15 - t * 3.1) * 0.24 + Math.sin((x + z) * 3.6 + t * 4.2) * 0.1;
  let h = wv * WAVE_AMP * a * shore;
  for (const r of ripU) {
    const age = t - r.z;
    if (age < 0 || age > RIP_LIFE || r.w < 0.0008) continue;
    const dist = Math.hypot(x - r.x, z - r.y);
    const phase = dist * RIP_FREQ - age * RIP_SPEED;
    const env = Math.exp(-dist * RIP_DECAY) * Math.exp(-age * RIP_FADE);
    h += Math.sin(phase) * env * r.w;
  }
  return h;
}
export function waveY(x: number, z: number) { return getWaveHeightAt(x, z); }
/** white foam kicked up where something hits or pushes the surface */
export function splash(x: number, y: number, z: number, n: number, power: number) {
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * 6.2832;
    const sp = 0.35 + Math.random() * power;
    G.smoke.emit({
      x: x + Math.cos(ang) * 0.12, y: y + 0.03, z: z + Math.sin(ang) * 0.12,
      vx: Math.cos(ang) * sp, vy: 0.55 + Math.random() * (0.7 + power * 0.45), vz: Math.sin(ang) * sp,
      grav: 8, max: 0.4 + Math.random() * 0.3, s0: 0.055, s1: 0.018,
      r: 0.93, g: 0.97, b: 1, a: 0.88, drag: 0.5,
    });
  }
}
export function updateWater(dt: number) {
  const W = sharedUniforms.uWindV.value;
  const k = Math.min(1, dt * 0.8);
  flowU.uWindS.value += (Math.min(1.3, Math.hypot(W.x, W.z)) - flowU.uWindS.value) * k;
  const f = flowU.uFlow.value;
  f.x += (W.x * 0.11 + 0.034) * dt; f.y += (W.z * 0.11 + 0.026) * dt;
  if (Math.abs(f.x) > 512) f.x %= 512; if (Math.abs(f.y) > 512) f.y %= 512;
  skyU.uMoonDir.value.copy(env.moonDir);
  skyU.uMoonCol.value.copy(env.moonCol);
  skyU.uSky.value.copy(env.fogCol);
}

function material() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0.0, transparent: true, depthWrite: false, envMapIntensity: 2.6 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: sharedUniforms.uTime, uWindV: sharedUniforms.uWindV, uSunDir: sharedUniforms.uSunDir, uSunCol: sharedUniforms.uSunCol, uNoise: roadArrU.uNoise, uRip: { value: ripU }, uReflect, uReflOn: reflOn, uRes, ...flowU, ...skyU });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float aDepth; varying float vDepth; varying vec3 vWP; uniform float uTime; uniform vec3 uWindV; uniform float uWindS;\n${ripGlsl}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
  float a = 0.5 + uWindS * 0.8;
  float wv = sin(wp.x * 1.7 + uTime * 2.6) * 0.32 + sin(wp.z * 2.15 - uTime * 3.1) * 0.24 + sin((wp.x + wp.z) * 3.6 + uTime * 4.2) * 0.1;
  transformed.y += wv * 0.012 * a * smoothstep(0.0, 0.5, aDepth);
  transformed.y += ripH(wp.xz) * 0.22;
}`)
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vDepth = aDepth;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying float vDepth; varying vec3 vWP; uniform float uTime; uniform vec3 uWindV; uniform vec2 uFlow; uniform float uWindS; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform sampler2D uNoise;
uniform sampler2D uReflect; uniform float uReflOn; uniform vec2 uRes; uniform vec3 uMoonDir; uniform vec3 uMoonCol; uniform vec3 uSky;
${ripGlsl}
vec2 slope(vec2 uv, float e) {
  float c = texture2D(uNoise, uv).r;
  return vec2(texture2D(uNoise, uv + vec2(e, 0.0)).r - c, texture2D(uNoise, uv + vec2(0.0, e)).r - c) / e;
}`)
      .replace('#include <map_fragment>', `
float dpt = max(vDepth, 0.0);
// volume gradient: light only in the upper skin, dark toward the bed. The bed itself stays hidden.
vec3 topC = vec3(0.055, 0.15, 0.18);
vec3 midC = vec3(0.015, 0.055, 0.09);
vec3 botC = vec3(0.002, 0.01, 0.028);
float skin = exp(-dpt * 0.85);
vec3 wc = mix(botC, midC, skin);
wc = mix(wc, topC, skin * skin);
vec3 eye = normalize(cameraPosition - vWP);
float column = dpt / max(eye.y, 0.2);
wc = mix(wc, botC, (1.0 - exp(-column * 0.35)) * 0.45);
float fn = texture2D(uNoise, vWP.xz / 3.0 + vec2(uTime * 0.02, -uTime * 0.015)).b;
float shore = smoothstep(0.16, 0.0, dpt) * smoothstep(0.38, 0.72, fn + sin(uTime * 1.7 + dpt * 30.0) * 0.08);
float foam = clamp(shore * 0.8 + ripFoam(vWP.xz), 0.0, 1.0);
wc = mix(wc, vec3(0.78, 0.86, 0.9), foam * 0.42);
diffuseColor.rgb = wc;
diffuseColor.a = smoothstep(0.0, 0.06, dpt);
`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.02, 0.28, foam);')
      .replace('#include <normal_fragment_maps>', `
{
  // two layers of ripples drifting with the wind, plus fine chop
  // three layers of ripples at different sizes, each drifting its own way so no single pattern slides as a sheet
  vec2 f = uFlow;
  vec2 s1 = slope(vWP.xz / 6.5 + f * 0.22, 1.0 / 512.0) * 0.012;
  vec2 s2 = slope(vWP.xz / 2.2 + vec2(-f.y, f.x) * 0.55 + 0.21, 1.0 / 512.0) * 0.01;
  vec2 s3 = slope(vWP.xz / 0.85 + vec2(f.x, -f.y) * 1.3 + 0.37 + uTime * vec2(0.04, -0.033), 1.0 / 512.0) * 0.007;
  vec2 s4 = slope(vWP.xz / 0.28 + f * 2.4 + uTime * vec2(-0.07, 0.08), 1.0 / 512.0) * 0.0045;
  vec2 sl = (s1 + s2 + s3 + s4) * (0.7 + uWindS * 0.55);
  sl += ripS(vWP.xz) * 1.25;
  float ax = 0.5 + uWindS * 0.8;
  float sh = smoothstep(0.0, 0.5, dpt);
  float wx = cos(vWP.x * 1.7 + uTime * 2.6) * 0.32 * 1.7 + cos((vWP.x + vWP.z) * 3.6 + uTime * 4.2) * 0.1 * 3.6;
  float wz = cos(vWP.z * 2.15 - uTime * 3.1) * 0.24 * 2.15 + cos((vWP.x + vWP.z) * 3.6 + uTime * 4.2) * 0.1 * 3.6;
  sl += vec2(wx, wz) * 0.012 * ax * sh;
  vec3 wn = normalize(vec3(-sl.x, 1.0, -sl.y));
  normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  // sparkle of the low sun on the ripples
  vec3 V = normalize(cameraPosition - vWP);
  vec3 Nw = normalize((inverse(viewMatrix) * vec4(normal, 0.0)).xyz);
  vec3 Hh = normalize(V + normalize(uSunDir));
  float nh = max(dot(Nw, Hh), 0.0);
  float sp = pow(nh, 420.0) * 5.0 + pow(nh, 48.0) * 0.42;
  vec3 Hm = normalize(V + normalize(uMoonDir));
  float mh = max(dot(Nw, Hm), 0.0);
  float moon = pow(mh, 220.0) * 2.2 + pow(mh, 40.0) * 0.2;
  // twinkling points of light on the wave crests
  float tw = texture2D(uNoise, vWP.xz / 0.8 + uFlow * 2.3 + uTime * vec2(0.031, -0.027)).b;
  float spark = smoothstep(0.86, 0.95, tw) * pow(nh, 14.0) * 3.0;
  float fr = pow(1.0 - max(dot(Nw, V), 0.0), 4.0);
  vec2 uv = gl_FragCoord.xy / uRes + vec2(Nw.x, Nw.z) * 0.11;
  vec3 refl = texture2D(uReflect, clamp(uv, 0.002, 0.998)).rgb;
  float mir = (0.22 + 0.78 * fr) * uReflOn;
  vec3 sky = mix(uSky, vec3(0.62, 0.74, 0.86), 0.35);
  diffuseColor.rgb = mix(diffuseColor.rgb, sky, fr * 0.16 * (1.0 - mir));
  diffuseColor.rgb = mix(diffuseColor.rgb, refl, mir * 0.85);
  totalEmissiveRadiance += uSunCol * (sp + spark) * (1.0 - foam) * (1.0 - mir * 0.7);
  totalEmissiveRadiance += uMoonCol * moon * (1.0 - foam) * (1.0 - mir * 0.45);
  diffuseColor.a = min(1.0, diffuseColor.a + fr * 0.05 + mir * 0.06);
}`);
  };
  m.customProgramCacheKey = () => 'pondwater7';
  return m;
}

export function initWater(scene: THREE.Scene) {
  group = new THREE.Group();
  group.name = 'ponds';
  scene.add(group);
  mat = material();
  rebuildWater();
}
/** one mesh per patch of water cells (rebuilt after every sculpt stroke) */
export function rebuildWater() {
  if (!group) return;
  for (const c of [...group.children]) { (c as THREE.Mesh).geometry.dispose(); group.remove(c); }
  const { N, CELL, WORLD, H } = grid();
  // tiles of 64 cells keep each mesh small and frustum-cullable
  const T = 64;
  for (let tj = 0; tj < N - 1; tj += T) for (let ti = 0; ti < N - 1; ti += T) {
    const pos: number[] = [], dep: number[] = [], idx: number[] = [];
    const vid = new Map<number, number>();
    const v = (i: number, j: number, lv: number) => {
      const k = j * N + i; let id = vid.get(k);
      if (id === undefined) { id = pos.length / 3; vid.set(k, id); pos.push(-WORLD + i * CELL, lv, -WORLD + j * CELL); dep.push(lv - H[k]); }
      return id;
    };
    for (let j = tj; j < Math.min(tj + T, N - 1); j++) for (let i = ti; i < Math.min(ti + T, N - 1); i++) {
      const a = WL[j * N + i], b = WL[j * N + i + 1], c = WL[(j + 1) * N + i], d = WL[(j + 1) * N + i + 1];
      const lv = Math.max(a, b, c, d);
      if (lv < -1e8) continue;
      // only cells where some corner is under water
      if (Math.min(H[j * N + i], H[j * N + i + 1], H[(j + 1) * N + i], H[(j + 1) * N + i + 1]) > lv) continue;
      const p0 = v(i, j, lv), p1 = v(i + 1, j, lv), p2 = v(i, j + 1, lv), p3 = v(i + 1, j + 1, lv);
      idx.push(p0, p2, p1, p1, p2, p3);
    }
    if (!idx.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aDepth', new THREE.Float32BufferAttribute(dep, 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true; m.renderOrder = 2;
    m.frustumCulled = false;
    group.add(m);
  }
}

/** write every pond's surface and Box3 into the map JSON (rebuilt whenever the editor digs) */
export function recordPonds() {
  const { N, CELL, WORLD, H } = grid();
  if (WL.length < N * N) { level.waters = []; return; }
  const seen = new Uint8Array(N * N);
  const bodies: WaterBody[] = [];
  const q: number[] = [];
  for (let s = 0; s < N * N; s++) {
    if (seen[s] || WL[s] < -1e8) continue;
    const y = WL[s];
    let minX = 1e9, minZ = 1e9, maxX = -1e9, maxZ = -1e9, bottom = 1e9;
    q.length = 0; q.push(s); seen[s] = 1;
    for (let qi = 0; qi < q.length; qi++) {
      const k = q[qi];
      const i = k % N, j = (k / N) | 0;
      const x = -WORLD + i * CELL, z = -WORLD + j * CELL;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      if (H[k] < bottom) bottom = H[k];
      const nb = [i > 0 ? k - 1 : -1, i < N - 1 ? k + 1 : -1, j > 0 ? k - N : -1, j < N - 1 ? k + N : -1];
      for (const n of nb) {
        if (n < 0 || seen[n] || WL[n] < -1e8 || Math.abs(WL[n] - y) > 0.08) continue;
        seen[n] = 1; q.push(n);
      }
    }
    const r = (n: number) => Math.round(n * 100) / 100;
    bodies.push({ waterLevel: r(y), min: [r(minX), r(bottom), r(minZ)], max: [r(maxX), r(y), r(maxZ)] });
  }
  level.waters = bodies;
}

function pondNear(x: number, z: number) {
  let best = 1e9, y = 0;
  for (let r = 0; r <= 28; r += 4) {
    const n = r === 0 ? 1 : 8;
    for (let a = 0; a < n; a++) {
      const px = x + Math.cos(a / n * 6.2832) * r, pz = z + Math.sin(a / n * 6.2832) * r;
      const s = waterSurface(px, pz);
      if (s < -1e8 || waterDepth(px, pz) < 0.08) continue;
      const d = Math.hypot(px - x, pz - z);
      if (d < best) { best = d; y = s; }
    }
  }
  return best < 1e8 ? y : null;
}

let mirror: THREE.PerspectiveCamera | null = null;
let rt: THREE.WebGLRenderTarget | null = null;
const _up = new THREE.Vector3(0, 1, 0);
const _look = new THREE.Vector3();
const _plane = new THREE.Plane();
const _clip = new THREE.Vector4();
const _q = new THREE.Vector4();

let reflTick = 0;
/** mirror the world across the nearest pond, once a frame. Skipped when no water is close. */
export function renderReflection(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, focus: THREE.Vector3) {
  const pr = renderer.getPixelRatio();
  uRes.value.set(renderer.domElement.width / pr, renderer.domElement.height / pr);
  const y = G.quality === 0 ? null : pondNear(focus.x, focus.z);
  if (y == null || !group) { reflOn.value = 0; return; }
  // the pond is far from the camera: reuse the last mirror on odd frames
  if (rt && (reflTick++ & 1)) { reflOn.value = 1; return; }
  if (!rt) {
    const s = G.quality > 1 ? 640 : 384;
    rt = new THREE.WebGLRenderTarget(s, s, { type: THREE.HalfFloatType, depthBuffer: true });
    rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
    rt.texture.generateMipmaps = false;
    rt.texture.minFilter = THREE.LinearFilter;
    rt.texture.magFilter = THREE.LinearFilter;
    uReflect.value = rt.texture;
  }
  if (!mirror) mirror = new THREE.PerspectiveCamera();
  mirror.fov = camera.fov; mirror.aspect = camera.aspect; mirror.near = camera.near; mirror.far = camera.far;
  mirror.updateProjectionMatrix();
  mirror.position.set(camera.position.x, 2 * y - camera.position.y, camera.position.z);
  _look.set(focus.x, 2 * y - focus.y, focus.z);
  mirror.up.set(0, -1, 0);
  mirror.lookAt(_look);
  mirror.updateMatrixWorld();
  // tilt the near plane onto the water so the underside of the ground is never drawn
  _plane.set(_up, -y).applyMatrix4(mirror.matrixWorldInverse);
  _clip.set(_plane.normal.x, _plane.normal.y, _plane.normal.z, _plane.constant);
  const pe = mirror.projectionMatrix.elements;
  _q.set((Math.sign(_clip.x) + pe[8]) / pe[0], (Math.sign(_clip.y) + pe[9]) / pe[5], -1, (1 + pe[10]) / pe[14]);
  _clip.multiplyScalar(2 / _clip.dot(_q));
  pe[2] = _clip.x; pe[6] = _clip.y; pe[10] = _clip.z + 1; pe[14] = _clip.w;
  const prevTarget = renderer.getRenderTarget();
  const prevShadow = renderer.shadowMap.autoUpdate;
  group.visible = false;
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(rt);
  renderer.clear();
  renderer.render(scene, mirror);
  renderer.setRenderTarget(prevTarget);
  renderer.shadowMap.autoUpdate = prevShadow;
  group.visible = true;
  reflOn.value = 1;
}
