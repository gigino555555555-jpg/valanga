import * as THREE from 'three';
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh';
import { fbm, noise2, smooth, clamp, lerp } from './util';

// The valley is designed at scale 1; the editor can stretch it (MAPK) to make the world much larger.
// Features (mountain ring, lakes, places) move apart; buildings, river width and snow stay real size.
export let MAPK = 1;
export let WORLD = 400; // half extent of terrain mesh
export let PLAY = 250; // playable radius
/** Hard stop at the foothills. The old player ring (0.78×PLAY) cut the valley off while the peaks were still far ahead. */
export function mapEdge() { return 305 * MAPK; }
// A closed valley ringed by peaks: frozen lake to the north, a river winding south out of it,
// a small pond in the south-west, caves in the rock walls and huts scattered across the clearings.
export const POI = {
  start: { x: 6, z: 178 },
  cabin: { x: -52, z: 74 },
  vehicle: { x: 40, z: 38 },
  shack: { x: 138, z: -22 },
  camp: { x: -126, z: -58 },
  mine: { x: -108, z: -172 },
  cave: { x: -204, z: 14 },
};
/** small abandoned huts spread across the valley (one crate each) */
export const HUTS: { x: number; z: number; w: number; d: number }[] = [
  { x: -158, z: 132, w: 4.6, d: 4 }, { x: 154, z: 118, w: 5, d: 4.2 }, { x: 8, z: -66, w: 4.4, d: 3.8 },
  { x: 176, z: -112, w: 4.8, d: 4 }, { x: -46, z: -116, w: 4.2, d: 3.6 }, { x: -96, z: 18, w: 4.4, d: 3.8 },
  { x: 84, z: 182, w: 4.6, d: 4 },
];
export const LAKES = [{ x: 58, z: -138, r: 42 }, { x: -104, z: 128, r: 17 }];
let RIVER_Z0 = -102; // the river leaves the big lake here and runs south
export function riverX(z: number) {
  const b = z / MAPK;
  return MAPK * (70 + 25 * Math.sin(b * 0.016 + 0.6) + 8 * Math.sin(b * 0.045));
}
let FLAT: { x: number; z: number; r: number; h?: number }[] = [
  { ...POI.cabin, r: 18 }, { ...POI.vehicle, r: 9 }, { ...POI.shack, r: 13 }, { ...POI.camp, r: 16 },
  { ...POI.mine, r: 20 }, { ...POI.cave, r: 15 }, { ...POI.start, r: 10 },
  ...HUTS.map((h) => ({ x: h.x, z: h.z, r: 9 })),
];

function lakeDist(x: number, z: number) {
  let m = 1e9;
  for (const l of LAKES) {
    // slightly irregular shore
    const a = Math.atan2(z - l.z, x - l.x);
    const rr = l.r * (1 + 0.14 * Math.sin(a * 3 + l.x) + 0.08 * Math.sin(a * 5 + l.z));
    m = Math.min(m, Math.hypot(x - l.x, z - l.z) - rr);
  }
  return m; // < 0 inside a lake
}
function hill(x: number, z: number, cx: number, cz: number, r: number, h: number) {
  // a rocky knoll: peaked, lumpy, never a flat-topped plateau
  const d = Math.hypot(x - cx, z - cz) * (1 + fbm(x * 0.05 + cx, z * 0.05 + cz, 2) * 0.9);
  const t = smooth(r, 0, d);
  return t * t * h * (0.85 + fbm(x * 0.06 - cz, z * 0.06 + cx, 3) * 0.9);
}
function rawHeight(wx: number, wz: number) {
  // shape in design space (scale 1)
  const x = wx / MAPK, z = wz / MAPK;
  const r = Math.hypot(x * 0.95, z);
  let h = fbm(x * 0.009, z * 0.009, 4) * 10 + fbm(x * 0.04, z * 0.04, 2) * 1.4;
  // valley floor tilts gently down to the south
  h += z * 0.025;
  // ring of jagged peaks
  const m = smooth(205, 320, r);
  const ridge = 1 - Math.abs(noise2(x * 0.016, z * 0.016) * 2);
  h += m * (60 + ridge * 48 + fbm(x * 0.025, z * 0.025, 3) * 30);
  // rocky spurs reaching into the valley (they split it into clearings)
  h += hill(x, z, -62, -78, 40, 24) + hill(x, z, 132, 54, 34, 18) + hill(x, z, -168, -96, 46, 30)
    + hill(x, z, 186, -40, 44, 26) + hill(x, z, -20, -196, 50, 34) + hill(x, z, -190, 84, 38, 22);
  // the slope the avalanche came down (south, behind the start)
  h += smooth(195, 260, z) * smooth(95, 0, Math.abs(x - 6)) * 34;
  // hill behind the mine
  const dm = Math.hypot(x - POI.mine.x / MAPK, (z - POI.mine.z / MAPK + 22) * 0.8);
  h += smooth(44, 8, dm) * 20;
  // frozen lakes sit in shallow basins
  const ld = lakeDist(wx, wz);
  h -= smooth(14, -4, ld) * 2.4;
  // river bed (only below the lake outflow)
  const dx = wx - riverX(wz);
  h -= 2.6 * Math.exp(-(dx * dx) / (2 * 5.5 * 5.5)) * smooth(RIVER_Z0 - 6, RIVER_Z0 + 8, wz);
  return h;
}
// height field cache for fast lookups
let N = 801, CELL = (WORLD * 2) / (N - 1);
let H = new Float32Array(N * N);
export const flatTargets = FLAT.map((f) => ({ ...f, h: 0 }));
/** stretch the valley by k (1 = as designed). Call before buildHeights. */
export function setMapScale(k: number) {
  k = clamp(k || 1, 1, 4);
  if (k === MAPK) return;
  const f = k / MAPK;
  MAPK = k; WORLD = 400 * k; PLAY = 250 * k; RIVER_Z0 = -102 * k;
  for (const p of Object.values(POI)) { p.x *= f; p.z *= f; }
  for (const h of HUTS) { h.x *= f; h.z *= f; }
  for (const l of LAKES) { l.x *= f; l.z *= f; l.r *= f; }
  FLAT = FLAT.map((t) => ({ ...t, x: t.x * f, z: t.z * f }));
  flatTargets.length = 0;
  for (const t of FLAT) flatTargets.push({ ...t, h: 0 });
  N = Math.round(800 * Math.sqrt(k)) + 1; CELL = (WORLD * 2) / (N - 1);
  H = new Float32Array(N * N);
}
export function buildHeights() {
  for (const f of flatTargets) f.h = rawHeight(f.x, f.z);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = -WORLD + i * CELL, z = -WORLD + j * CELL;
      let h = rawHeight(x, z);
      for (const f of flatTargets) {
        const d = Math.hypot(x - f.x, z - f.z);
        if (d < f.r * 1.8) h = lerp(f.h, h, smooth(f.r * 0.7, f.r * 1.8, d));
      }
      H[j * N + i] = h;
    }
  // lakes: a level sheet of ice; the bed below it is kept under the ice
  lakeLv.length = 0;
  for (const l of LAKES) {
    let sum = 0, n = 0;
    for (let a = 0; a < 24; a++) for (const f of [0, 0.4, 0.75]) { const x = l.x + Math.cos(a) * l.r * f, z = l.z + Math.sin(a) * l.r * f; sum += heightAt(x, z); n++; }
    const lv = sum / n + 0.15;
    lakeLv.push(lv);
    const R = l.r * 1.4;
    for (let j = Math.floor((l.z - R + WORLD) / CELL); j <= Math.ceil((l.z + R + WORLD) / CELL); j++)
      for (let i = Math.floor((l.x - R + WORLD) / CELL); i <= Math.ceil((l.x + R + WORLD) / CELL); i++) {
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        const x = -WORLD + i * CELL, z = -WORLD + j * CELL;
        const ld = lakeDist(x, z);
        if (ld < 1.5) H[j * N + i] = Math.min(H[j * N + i], lv - 0.3 * smooth(1.5, -1, ld));
      }
  }
}
const lakeLv: number[] = [];
// ---- sculpted ground: H = H0 (generated) + DL (the creator's brush); WL = water level per cell (-1e9 = dry)
let H0 = new Float32Array(1);
export let DL = new Float32Array(1);
export let WL = new Float32Array(1);
export function grid() { return { N, CELL, WORLD, H, H0 }; }
export function initSculpt() { H0 = H.slice(); DL = new Float32Array(N * N); WL = new Float32Array(N * N).fill(-1e9); }
/** metres the brush lifted (or sank, negative) the ground here */
export function liftAt(x: number, z: number) {
  const fx = clamp((x + WORLD) / CELL, 0, N - 1.001), fz = clamp((z + WORLD) / CELL, 0, N - 1.001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  if (DL.length < N * N) return 0;
  return lerp(lerp(DL[j * N + i], DL[j * N + i + 1], u), lerp(DL[(j + 1) * N + i], DL[(j + 1) * N + i + 1], u), v);
}
/** depth of a dug pond's water here (0 on dry ground) */
export function waterDepth(x: number, z: number) {
  if (WL.length < N * N) return 0;
  const i = clamp(Math.round((x + WORLD) / CELL), 0, N - 1), j = clamp(Math.round((z + WORLD) / CELL), 0, N - 1);
  const w = WL[j * N + i];
  return w < -1e8 ? 0 : Math.max(0, w - heightAt(x, z));
}
/** the pond surface height, or -1e9 where the ground is dry */
export function waterSurface(x: number, z: number) {
  if (WL.length < N * N) return -1e9;
  const i = clamp(Math.round((x + WORLD) / CELL), 0, N - 1), j = clamp(Math.round((z + WORLD) / CELL), 0, N - 1);
  const w = WL[j * N + i];
  return w < -1e8 ? -1e9 : w;
}
/** where a placed object sits: on the pond, or on the ground (raised rock included) */
export function placeGround(x: number, z: number) {
  const bed = heightAt(x, z);
  const w = waterSurface(x, z);
  return w > bed + 0.04 ? w : bed;
}
// ---- painted roads: an RGBA mask over the whole terrain (R mud, G gravel, B asphalt, A grassy verge)
export let RS = 2; // mask texels per side
export let roadData = new Uint8Array(RS * RS * 4);
export const roadTex = new THREE.DataTexture(roadData, RS, RS, THREE.RGBAFormat, THREE.UnsignedByteType);
export const roadU = { uRoad: { value: roadTex }, uRoadXf: { value: new THREE.Vector2(400, 1 / 800) }, uRoadOn: { value: 0 } };
export function allocRoads() {
  RS = Math.min(2048, Math.round((WORLD * 2) / 0.5));
  roadData = new Uint8Array(RS * RS * 4);
  roadTex.image = { data: roadData, width: RS, height: RS } as unknown as typeof roadTex.image;
  roadTex.magFilter = THREE.LinearFilter; roadTex.minFilter = THREE.LinearFilter; roadTex.generateMipmaps = false;
  roadTex.wrapS = roadTex.wrapT = THREE.ClampToEdgeWrapping;
  roadTex.needsUpdate = true;
  roadU.uRoadXf.value.set(WORLD, 1 / (WORLD * 2));
}
const _rd = [0, 0];
/** [road 0..1, verge 0..1] at a point, bilinear */
export function roadAt(x: number, z: number, out = _rd) {
  if (!roadU.uRoadOn.value) { out[0] = 0; out[1] = 0; return out; }
  const fx = clamp(((x + WORLD) / (WORLD * 2)) * RS - 0.5, 0, RS - 1.001), fz = clamp(((z + WORLD) / (WORLD * 2)) * RS - 0.5, 0, RS - 1.001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const k0 = (j * RS + i) * 4, k1 = k0 + 4, k2 = k0 + RS * 4, k3 = k2 + 4;
  const D = roadData;
  const rd = (k: number) => Math.max(D[k], D[k + 1], D[k + 2]);
  out[0] = lerp(lerp(rd(k0), rd(k1), u), lerp(rd(k2), rd(k3), u), v) / 255;
  out[1] = lerp(lerp(D[k0 + 3], D[k1 + 3], u), lerp(D[k2 + 3], D[k3 + 3], u), v) / 255;
  return out;
}
export function heightAt(x: number, z: number) {
  const fx = clamp((x + WORLD) / CELL, 0, N - 1.001), fz = clamp((z + WORLD) / CELL, 0, N - 1.001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const a = H[j * N + i], b = H[j * N + i + 1], c = H[(j + 1) * N + i], d = H[(j + 1) * N + i + 1];
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
const _n = new THREE.Vector3();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3();
/** the terrain-mesh triangle under (x, z): geometric face normal and the point on that face */
export function terrainFaceAt(x: number, z: number, outN: THREE.Vector3, outP: THREE.Vector3): boolean {
  const g = terrainGeo, S = terrainSegs;
  if (!g || S < 1) {
    outP.set(x, heightAt(x, z), z);
    normalAt(x, z, outN);
    return true;
  }
  const u = (x + WORLD) / (WORLD * 2) * S, v = (z + WORLD) / (WORLD * 2) * S;
  if (u < 0 || v < 0 || u >= S || v >= S) return false;
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
  const G = S + 1;
  const ia = i + G * j, ib = i + G * (j + 1), ic = i + 1 + G * (j + 1), id = i + 1 + G * j;
  const pos = g.attributes.position as THREE.BufferAttribute;
  const [i0, i1, i2] = fu + fv <= 1 ? [ia, ib, id] : [ib, ic, id];
  _a.set(pos.getX(i0), pos.getY(i0), pos.getZ(i0));
  _b.set(pos.getX(i1), pos.getY(i1), pos.getZ(i1));
  _c.set(pos.getX(i2), pos.getY(i2), pos.getZ(i2));
  _e1.subVectors(_b, _a); _e2.subVectors(_c, _a);
  outN.crossVectors(_e1, _e2);
  if (outN.y < 0) outN.negate();
  const len = outN.length();
  if (len < 1e-8) return false;
  outN.multiplyScalar(1 / len);
  const ny = outN.y;
  const y = Math.abs(ny) < 1e-6 ? _a.y : _a.y - (outN.x * (x - _a.x) + outN.z * (z - _a.z)) / ny;
  outP.set(x, y, z);
  return true;
}
export function normalAt(x: number, z: number, out = _n) {
  const e = 0.8;
  const hx = heightAt(x + e, z) - heightAt(x - e, z), hz = heightAt(x, z + e) - heightAt(x, z - e);
  return out.set(-hx, 2 * e, -hz).normalize();
}
/** on the ice of the river or a lake (slippery, no snow) */
export function onRiver(x: number, z: number) {
  return (z > RIVER_Z0 && Math.abs(x - riverX(z)) < 5.2) || lakeDist(x, z) < -1;
}
export function nearWater(x: number, z: number, pad: number) {
  return (z > RIVER_Z0 - pad && Math.abs(x - riverX(z)) < 5.2 + pad) || lakeDist(x, z) < pad;
}
export function lakeLevel(i: number) { return lakeLv[i] ?? 0; }
function clearing(x: number, z: number) {
  let k = 1;
  for (const f of flatTargets) { const d = Math.hypot(x - f.x, z - f.z); k = Math.min(k, smooth(f.r * 0.55, f.r * 1.05, d)); }
  return k;
}
/** wooden floors of the houses placed in the editor: the snow stops at their walls and you walk on the boards */
export const floors: { minX: number; maxX: number; minZ: number; maxZ: number; y: number }[] = [];
export function floorAt(x: number, z: number) {
  let y = -1e9;
  for (const f of floors) if (x > f.minX && x < f.maxX && z > f.minZ && z < f.maxZ && f.y > y) y = f.y;
  return y;
}
const inFloor = (x: number, z: number) => { for (const f of floors) if (x > f.minX - 0.4 && x < f.maxX + 0.4 && z > f.minZ - 0.4 && z < f.maxZ + 0.4) return true; return false; };
/** continuous snow thickness in metres, before anything painted in the editor */
export function snowBase(x: number, z: number) {
  const n = fbm(x * 0.03 + 50, z * 0.03 - 20, 3) + (heightAt(x, z) > 8 ? 0.12 : 0) + fbm(x * 0.15, z * 0.15, 2) * 0.05;
  // wind drifts: patches where the snow piles up past the knees
  const dn = fbm(x * 0.02 - 31.7, z * 0.02 + 77.3, 3) + fbm(x * 0.09 + 5, z * 0.09 - 9, 2) * 0.06;
  let t = 0.05 + smooth(-0.15, 0.2, n) * 0.33 + smooth(0.075, 0.15, dn) * 0.6;
  if (DL.length > 1) {
    const lf = liftAt(x, z);
    if (lf > 0.2) t *= 1 - smooth(0.3, 2.4, lf) * 0.85; // raised rock sheds its snow
    if (lf < -0.2 && waterDepth(x, z) > 0.02) return 0;
  }
  if (roadU.uRoadOn.value) {
    // roads keep only a thin, patchy film (it never piles up again); the verge has a light cover the dry grass pokes through
    const r = roadAt(x, z);
    const road = smooth(0.25, 0.7, r[0]), verge = r[1] * (1 - road);
    const film = 0.012 + Math.max(0, fbm(x * 0.21 + 3.1, z * 0.21 - 7.7, 2)) * 0.03;
    t = t * (1 - road) + film * road;
    t = t * (1 - verge * 0.75) + verge * 0.75 * Math.min(t, 0.05 + film);
  }
  if (floors.length && inFloor(x, z)) return 0;
  return onRiver(x, z) ? 0 : t * clearing(x, z);
}
let paintAdd = (_x: number, _z: number) => 0;
/** editor snow brush: extra metres on top of the generated cover. Never moves the ground. */
export function bindSnowPaint(fn: (x: number, z: number) => number) { paintAdd = fn; }
/** continuous snow thickness in metres (0.05 light .. 0.38 deep, up to ~0.95 in wind drifts, plus painted snow) */
export function snowThick(x: number, z: number) {
  const t = snowBase(x, z) + paintAdd(x, z);
  return t > 0 ? t : 0;
}
/** 0 light, 1 packed, 2 deep */
export function snowDepth(x: number, z: number) {
  const t = snowThick(x, z);
  return t > 0.26 ? 2 : t > 0.13 ? 1 : 0;
}

const texLoader = new THREE.TextureLoader();
export function tex(url: string, srgb = false, rep = true) {
  const t = texLoader.load(url);
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// road/verge PBR sets packed as layers of two array textures (colour; normal xy + roughness)
const blankArr = () => { const t = new THREE.DataArrayTexture(new Uint8Array(4 * 4).fill(128), 1, 1, 4); t.needsUpdate = true; return t; };
const blankNoise = new THREE.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1); blankNoise.needsUpdate = true;
export const roadArrU = { uGArr: { value: blankArr() }, uNArr: { value: blankArr() }, uNoise: { value: blankNoise as THREE.Texture } };
function loadArr(url: string, srgb: boolean, key: 'uGArr' | 'uNArr') {
  const img = new Image();
  img.onload = () => {
    const W = img.width, L = 4, Hh = img.height / L;
    const c = document.createElement('canvas'); c.width = W; c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0);
    const d = new Uint8Array(g.getImageData(0, 0, W, img.height).data.buffer);
    const t = new THREE.DataArrayTexture(d, W, Hh, L);
    t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    roadArrU[key].value = t;
  };
  img.src = url;
}
export function loadRoadTextures() {
  loadArr('assets/materials/roadpack/color.jpg', true, 'uGArr');
  loadArr('assets/materials/roadpack/normal_rough.jpg', false, 'uNArr');
  roadArrU.uNoise.value = tex('assets/materials/roadpack/noise.png');
}
export const sharedUniforms = {
  uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.5, 0.7, 0.3) },
  uSunCol: { value: new THREE.Color(1, 1, 1) },
  uPlayerP: { value: new THREE.Vector3() },
  uWindV: { value: new THREE.Vector3() }, // wind direction * strength (0..~1.3 with gusts)
  uWindT: { value: 0 }, // wind clock: runs slow when the gauge says Calmo, full speed in a blizzard
};

export const CAVE_MAX = 128;
const _caveA = Array.from({ length: CAVE_MAX }, () => new THREE.Vector4());
const _caveB = Array.from({ length: CAVE_MAX }, () => new THREE.Vector4());
export const caveU = {
  uCaveA: { value: _caveA },
  uCaveB: { value: _caveB },
  uCaveN: { value: 0 },
  uCaveBox: { value: new THREE.Vector4() },
  uCaveY: { value: new THREE.Vector2() },
};
/** holes the cave brush cut. Each dab is a horizontal cylinder: A = mouth xyz + radius, B = inward xz + depth. */
export function uploadCaves(dabs: { x: number; y: number; z: number; r: number; ix: number; iz: number; d: number }[]) {
  const n = Math.min(CAVE_MAX, dabs.length);
  let minx = 1e9, minz = 1e9, maxx = -1e9, maxz = -1e9, miny = 1e9, maxy = -1e9;
  for (let i = 0; i < n; i++) {
    const c = dabs[i];
    _caveA[i].set(c.x, c.y, c.z, c.r);
    _caveB[i].set(c.ix, c.iz, c.d, 0);
    const R = c.r + 2;
    minx = Math.min(minx, c.x - R, c.x + c.ix * c.d - R);
    maxx = Math.max(maxx, c.x + R, c.x + c.ix * c.d + R);
    minz = Math.min(minz, c.z - R, c.z + c.iz * c.d - R);
    maxz = Math.max(maxz, c.z + R, c.z + c.iz * c.d + R);
    miny = Math.min(miny, c.y - R);
    maxy = Math.max(maxy, c.y + R);
  }
  caveU.uCaveN.value = n;
  if (n === 0) { caveU.uCaveBox.value.set(0, 0, 0, 0); caveU.uCaveY.value.set(0, 0); }
  else { caveU.uCaveBox.value.set(minx, minz, maxx, maxz); caveU.uCaveY.value.set(miny, maxy); }
}

let terrainGeo: THREE.BufferGeometry | null = null, terrainSegs = 0;
export let terrainMesh: THREE.Mesh | null = null;
type BvhGeo = THREE.BufferGeometry & { boundsTree?: { refit: () => void }; computeBoundsTree?: () => void };
const _bvhProto = THREE.BufferGeometry.prototype as BvhGeo;
if (!_bvhProto.computeBoundsTree) {
  _bvhProto.computeBoundsTree = computeBoundsTree;
  (_bvhProto as BvhGeo & { disposeBoundsTree?: typeof disposeBoundsTree }).disposeBoundsTree = disposeBoundsTree;
  THREE.Mesh.prototype.raycast = acceleratedRaycast;
}
function terrainBvh(g: THREE.BufferGeometry, rebuild: boolean) {
  const geo = g as BvhGeo;
  try {
    if (!geo.boundsTree && geo.computeBoundsTree) geo.computeBoundsTree();
    else if (rebuild && geo.boundsTree) geo.boundsTree.refit();
  } catch { /* the mesh still raycasts without a tree */ }
}
/** the ground under (x0..x1, z0..z1) was sculpted: move the terrain mesh there */
export function refreshTerrainArea(x0: number, z0: number, x1: number, z1: number) {
  const g = terrainGeo; if (!g) return;
  const S = terrainSegs, step = (WORLD * 2) / S;
  const p = g.attributes.position as THREE.BufferAttribute, nm = g.attributes.normal as THREE.BufferAttribute, lf = g.attributes.aLift as THREE.BufferAttribute;
  const i0 = Math.max(0, Math.floor((x0 + WORLD) / step) - 1), i1 = Math.min(S, Math.ceil((x1 + WORLD) / step) + 1);
  const j0 = Math.max(0, Math.floor((z0 + WORLD) / step) - 1), j1 = Math.min(S, Math.ceil((z1 + WORLD) / step) + 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j * (S + 1) + i, x = p.getX(k), z = p.getZ(k);
    p.setY(k, heightAt(x, z)); lf.setX(k, liftAt(x, z)); (g.attributes.aThick as THREE.BufferAttribute).setX(k, snowThick(x, z));
    const hx = heightAt(x + step, z) - heightAt(x - step, z), hz = heightAt(x, z + step) - heightAt(x, z - step);
    _n.set(-hx, 2 * step, -hz).normalize(); nm.setXYZ(k, _n.x, _n.y, _n.z);
  }
  p.needsUpdate = true; nm.needsUpdate = true; lf.needsUpdate = true; g.attributes.aThick.needsUpdate = true;
  g.computeBoundingSphere();
  terrainBvh(g, true);
}
/** the snow cover changed (roads, houses, sculpting): update how thin it is, which decides where the grass shows */
export function refreshTerrainThick(x0 = -1e9, z0 = -1e9, x1 = 1e9, z1 = 1e9) {
  const g = terrainGeo; if (!g) return;
  const S = terrainSegs, step = (WORLD * 2) / S;
  const a = g.attributes.aThick as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute;
  const i0 = Math.max(0, Math.floor((x0 + WORLD) / step) - 1), i1 = Math.min(S, Math.ceil((x1 + WORLD) / step) + 1);
  const j0 = Math.max(0, Math.floor((z0 + WORLD) / step) - 1), j1 = Math.min(S, Math.ceil((z1 + WORLD) / step) + 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * (S + 1) + i; a.setX(k, snowThick(p.getX(k), p.getZ(k))); }
  a.needsUpdate = true;
}
export function makeTerrain() {
  // one vertex per height cell, capped, so a mountain sculpted in the editor is already the mesh — nothing refines it later
  const segs = Math.max(2, Math.min(N - 1, 1024));
  const geo = new THREE.PlaneGeometry(WORLD * 2, WORLD * 2, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const lift = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { p.setY(i, heightAt(p.getX(i), p.getZ(i))); lift[i] = liftAt(p.getX(i), p.getZ(i)); }
  geo.setAttribute('aLift', new THREE.BufferAttribute(lift, 1));
  geo.setAttribute('aThick', new THREE.BufferAttribute(new Float32Array(p.count).fill(0.3), 1));
  geo.computeVertexNormals();
  terrainGeo = geo; terrainSegs = segs;
  const tm = terrainMaterial('');
  tm.polygonOffset = true; tm.polygonOffsetFactor = 2; tm.polygonOffsetUnits = 2;
  const mesh = new THREE.Mesh(geo, tm);
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  terrainMesh = mesh;
  terrainBvh(geo, false);
  return mesh;
}
/** snow/rock terrain material; vtx = extra vertex code injected after begin_vertex (deformable snow layer) */
export function terrainMaterial(vtx: string, vtxPars = '', extraU: Record<string, THREE.IUniform> = {}, fragPars = '', fragNormal = '', fragColor = '') {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0 });
  const U = {
    sColor: { value: tex('assets/materials/snowfull/color.jpg', true) },
    sNormal: { value: tex('assets/materials/snowfull/normal_rough.jpg') },
    tColor: { value: tex('assets/materials/snowthin/color.jpg', true) },
    tNormal: { value: tex('assets/materials/snowthin/normal_rough.jpg') },
    sAO: { value: tex('assets/materials/snow008a/ao.jpg') },
    rColor: { value: tex('assets/materials/userrock/color.jpg', true) },
    rNormal: { value: tex('assets/materials/userrock/normal_height.png') },
    ...sharedUniforms, ...roadU, ...roadArrU, ...caveU,
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, extraU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec3 vWN; varying float vBaseNY; varying float vDig; attribute float aLift; varying float vLift; varying float vThick;\n' + (vtx ? '' : 'attribute float aThick;\n') + vtxPars)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat baseNY = normalize(mat3(modelMatrix) * objectNormal).y; float digAmt = 0.0;\n' + vtx)
      .replace('#include <begin_vertex>', vtx ? '#include <begin_vertex>\ntransformed.y += snowDispY;' : '#include <begin_vertex>')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed,1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal); vBaseNY = baseNY; vDig = digAmt; vLift = aLift; vThick = ' + (vtx ? 'aSnow.x' : 'aThick') + ';');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vWPos; varying vec3 vWN; varying float vBaseNY; varying float vDig; varying float vLift; varying float vThick;
uniform sampler2D sColor, sNormal, tColor, tNormal, sAO, rColor, rNormal;
uniform sampler2D uRoad; uniform vec2 uRoadXf; uniform float uRoadOn;
uniform mediump sampler2DArray uGArr, uNArr; uniform sampler2D uNoise;
uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunCol;
uniform vec4 uCaveA[128]; uniform vec4 uCaveB[128]; uniform float uCaveN; uniform vec4 uCaveBox; uniform vec2 uCaveY;
bool caveCut(){
  if (uCaveN < 0.5) return false;
  if (vWPos.x < uCaveBox.x || vWPos.x > uCaveBox.z || vWPos.z < uCaveBox.y || vWPos.z > uCaveBox.w) return false;
  if (vWPos.y < uCaveY.x || vWPos.y > uCaveY.y) return false;
  for (int i = 0; i < 128; i++) {
    if (float(i) >= uCaveN) break;
    vec4 a = uCaveA[i];
    vec4 b = uCaveB[i];
    float along = (vWPos.x - a.x) * b.x + (vWPos.z - a.z) * b.y;
    if (along < -0.22 || along > b.z + 0.18) continue;
    float side = (vWPos.x - a.x) * (-b.y) + (vWPos.z - a.z) * b.x;
    float dy = vWPos.y - a.y;
    float rr = a.w + 0.12;
    if (side * side + dy * dy < rr * rr) return true;
  }
  return false;
}
${fragPars}
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
// painted ground: weights of mud, gravel, asphalt, dry-grass verge; ragged natural edges
vec4 roadW; float roadK, vergeK, snowFilm;
void roadSample(){
  roadW = vec4(0.0); roadK = 0.0; vergeK = 0.0; snowFilm = 0.0;
  if (uRoadOn < 0.5) return;
  vec4 nz = texture2D(uNoise, vWPos.xz / 23.0);
  vec4 nz2 = texture2D(uNoise, vWPos.xz / 6.7 + 0.37);
  // the mask is coarse (half-metre texels): four taps and a gentle warp give soft, irregular edges with no blocks
  vec2 c = (vWPos.xz + (nz2.rg - 0.5) * 1.1 + uRoadXf.x) * uRoadXf.y;
  float o = 0.33 * uRoadXf.y;
  vec4 m = (texture2D(uRoad, c + vec2(o, o)) + texture2D(uRoad, c + vec2(-o, o)) + texture2D(uRoad, c + vec2(o, -o)) + texture2D(uRoad, c + vec2(-o, -o))) * 0.25;
  float rr = max(m.r, max(m.g, m.b));
  if (rr + m.a < 0.004) return;
  roadK = smoothstep(0.28, 0.68, rr + (nz2.b - 0.5) * 0.3);
  roadW.rgb = m.rgb / max(rr, 0.001);
  vergeK = smoothstep(0.06, 0.5, m.a + (nz2.a - 0.5) * 0.36) * (1.0 - roadK);
  // a thin, broken film of old snow on the road, thicker toward the shoulders
  float patchy = smoothstep(0.62, 0.84, nz.r * 0.55 + nz2.b * 0.3 + nz.a * 0.15);
  snowFilm = clamp(patchy * 0.8 + smoothstep(0.9, 0.35, roadK) * 0.85, 0.0, 1.0);
}
// rock: triplanar (top + two sides), each projection with a few steps of parallax so the stone has real depth
const float RS_ = 4.0; // metres per tile
vec2 rPom(vec2 uv, vec2 vt, float vn){
  vec2 dir = vt / max(vn, 0.35) * (0.07 / RS_);
  float dl = 1.0 / 6.0; vec2 duv = dir * dl; float cur = 0.0;
  float h = 1.0 - texture2D(rNormal, uv).a;
  for (int i = 0; i < 6; i++) { if (cur >= h) break; uv -= duv; h = 1.0 - texture2D(rNormal, uv).a; cur += dl; }
  return uv;
}
vec3 rockWN; float rockAO;
vec3 rockTri(vec3 n){
  vec3 w = pow(abs(n), vec3(4.0)); w /= (w.x + w.y + w.z);
  vec3 V = normalize(cameraPosition - vWPos);
  vec3 col = vec3(0.0); vec3 wn = vec3(0.0); rockAO = 0.0;
  if (w.x > 0.02) { vec2 uv = rPom(vWPos.zy / RS_, V.zy, abs(V.x)); vec4 t = texture2D(rNormal, uv); vec2 d = (t.xy * 2.0 - 1.0) * 1.5;
    col += texture2D(rColor, uv).rgb * w.x; wn += normalize(vec3(n.x, n.y + d.y, n.z + d.x)) * w.x; rockAO += t.a * w.x; }
  if (w.y > 0.02) { vec2 uv = rPom(vWPos.xz / RS_ + 0.31, V.xz, abs(V.y)); vec4 t = texture2D(rNormal, uv); vec2 d = (t.xy * 2.0 - 1.0) * 1.5;
    col += texture2D(rColor, uv).rgb * w.y; wn += normalize(vec3(n.x + d.x, n.y, n.z + d.y)) * w.y; rockAO += t.a * w.y; }
  if (w.z > 0.02) { vec2 uv = rPom(vWPos.xy / RS_ + 0.67, V.xy, abs(V.z)); vec4 t = texture2D(rNormal, uv); vec2 d = (t.xy * 2.0 - 1.0) * 1.5;
    col += texture2D(rColor, uv).rgb * w.z; wn += normalize(vec3(n.x + d.x, n.y + d.y, n.z)) * w.z; rockAO += t.a * w.z; }
  rockWN = normalize(wn);
  return col;
}
float rockMix(){ float n = h21(floor(vWPos.xz*0.5))*0.0; return smoothstep(0.80, 0.60, vBaseNY + n); } // rock only on steep ground, never on walls dug in the snow
`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (caveCut()) discard;')
      .replace('#include <map_fragment>', `
vec2 uvS = vWPos.xz / 2.6;
vec2 uvT = vWPos.xz / 2.2 + 0.19;
vec3 fullC = texture2D(sColor, uvS).rgb * 0.62 + texture2D(sColor, vWPos.xz / 11.3 + 0.37).rgb * 0.30;
vec3 thinC = texture2D(tColor, uvT).rgb * 0.68 + texture2D(tColor, vWPos.xz / 9.1 + 0.53).rgb * 0.24;
// where the snow is thin the grass shows through (the pale tufts of snow hold on longest); deep snow is the full, smooth texture
float snowK = smoothstep(0.08, 0.2, vThick + (dot(thinC, vec3(0.33)) - 0.55) * 0.12);
vec3 snowC = mix(thinC, fullC, snowK);
snowC *= vec3(0.96, 0.99, 1.06);
vec3 ax = abs(vWN);
float rk = rockMix();
// raised ground comes out of the snow: the higher it goes, the more bare rock; flat ledges keep some snow
{
  float lr = smoothstep(0.25, 2.2, vLift);
  float capN = texture2D(uNoise, vWPos.xz / 9.0).g * 0.6 + texture2D(uNoise, vWPos.xz / 2.3).b * 0.4;
  float cap = smoothstep(0.8, 0.95, normalize(vWN).y) * smoothstep(0.45, 0.7, capN) * (1.0 - smoothstep(2.0, 12.0, vLift) * 0.75);
  rk = max(rk, lr * (1.0 - cap));
}
#ifdef USE_SNOWBLANKET
rk *= 1.0 - smoothstep(0.03, 0.16, vPaint);
#endif
vec3 rockC = vec3(0.5); rockWN = normalize(vWN); rockAO = 0.5;
if (rk > 0.004) rockC = rockTri(normalize(vWN)) * (0.72 + rockAO * 0.45);
// old snow / dirty patches on the valley floor
float patchN = texture2D(sAO, vWPos.xz / 41.0).r;
snowC *= mix(0.86, 1.04, patchN);
roadSample();
vec3 baseC = mix(snowC, rockC * 0.9, rk);
float gRough = 0.0;
if (roadK + vergeK > 0.001) {
  vec2 guv = vWPos.xz;
  vec3 cM = texture(uGArr, vec3(guv / 2.0, 0.0)).rgb, cG = texture(uGArr, vec3(guv / 6.0, 1.0)).rgb, cA = texture(uGArr, vec3(guv / 3.0, 2.0)).rgb;
  vec3 cV = texture(uGArr, vec3(guv / 3.0, 3.0)).rgb;
  // break up the tiling with a second, larger sample
  cM *= 0.85 + 0.3 * texture(uGArr, vec3(guv / 11.0 + 0.3, 0.0)).g;
  cA *= 0.9 + 0.2 * texture(uGArr, vec3(guv / 17.0 + 0.6, 2.0)).g;
  vec3 rc = (cM * roadW.r * vec3(0.78, 0.74, 0.7) + cG * roadW.g + cA * roadW.b * 0.82) / max(roadW.r + roadW.g + roadW.b, 0.001);
  // cold, damp ground: a touch darker and bluer than in the sun of summer
  rc *= vec3(0.86, 0.88, 0.94);
  vec4 nzv = texture2D(uNoise, vWPos.xz / 5.1 + 0.71);
  vec3 vc = mix(cV * vec3(0.95, 0.9, 0.8), snowC, smoothstep(0.5, 0.78, nzv.g * 0.7 + nzv.b * 0.3) * 0.8 + 0.08);
  vec3 ground = mix(vc, rc, roadK);
  // wet slush where the road meets the snow
  float slush = smoothstep(0.0, 0.5, roadK) * smoothstep(1.0, 0.6, roadK);
  ground = mix(ground, ground * 0.7 + vec3(0.05, 0.06, 0.08), slush * 0.6);
  float film = snowFilm * roadK;
  ground = mix(ground, snowC * 0.92, film * 0.85);
  baseC = mix(baseC, ground, clamp(roadK + vergeK, 0.0, 1.0) * (1.0 - rk * 0.8));
  gRough = clamp(roadK + vergeK, 0.0, 1.0) * (1.0 - rk * 0.8);
}
diffuseColor.rgb *= baseC;
// dug trenches: shaded, slightly blue compacted snow
diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.68, 0.8), smoothstep(0.03, 0.55, vDig));
${fragColor}
`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(mix(texture2D(tNormal, uvT).b, texture2D(sNormal, uvS).b, snowK) * 0.5 + 0.42, 0.9, rk);
if (gRough > 0.0) {
  vec2 guv = vWPos.xz;
  float rM = texture(uNArr, vec3(guv / 2.0, 0.0)).b, rG = texture(uNArr, vec3(guv / 6.0, 1.0)).b, rA = texture(uNArr, vec3(guv / 3.0, 2.0)).b, rV = texture(uNArr, vec3(guv / 3.0, 3.0)).b;
  float rr2 = (rM * 0.75 * roadW.r + rG * roadW.g + rA * 0.85 * roadW.b) / max(roadW.r + roadW.g + roadW.b, 0.001);
  float rg = mix(rV, rr2, roadK);
  rg = mix(rg, 0.75, snowFilm * roadK * 0.8);
  roughnessFactor = mix(roughnessFactor, rg, gRough);
}`)
      .replace('#include <normal_fragment_maps>', `
{
  vec3 nws = normalize(vWN);
  ${fragNormal}
  vec2 nxy = mix(texture2D(tNormal, uvT).rg, texture2D(sNormal, uvS).rg, snowK) * 2.0 - 1.0;
  vec3 tn = vec3(nxy, sqrt(max(0.05, 1.0 - dot(nxy, nxy))));
  tn = normalize(tn * vec3(1.3, 1.3, 1.0));
  if (gRough > 0.0) {
    vec2 guv = vWPos.xz;
    vec2 nM = texture(uNArr, vec3(guv / 2.0, 0.0)).rg, nG = texture(uNArr, vec3(guv / 6.0, 1.0)).rg, nA = texture(uNArr, vec3(guv / 3.0, 2.0)).rg, nV = texture(uNArr, vec3(guv / 3.0, 3.0)).rg;
    vec2 nr = (nM * roadW.r + nG * roadW.g + nA * roadW.b) / max(roadW.r + roadW.g + roadW.b, 0.001);
    vec2 n2 = mix(nV, nr, roadK) * 2.0 - 1.0;
    n2 *= mix(1.6, 0.6, snowFilm * roadK);
    vec3 gn = normalize(vec3(n2, sqrt(max(0.05, 1.0 - dot(n2, n2)))));
    tn = normalize(mix(tn, gn, gRough));
  }
  vec3 T = normalize(vec3(1.0, 0.0, 0.0) - nws * nws.x);
  vec3 B = normalize(cross(T, nws)) * -1.0;
  vec3 pn = normalize(T * tn.x + B * tn.y + nws * tn.z);
  pn = normalize(mix(pn, rockWN, rk));
  normal = normalize((viewMatrix * vec4(pn, 0.0)).xyz);
}
`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  vec3 V = normalize(cameraPosition - vWPos);
  vec3 Hh = normalize(V + normalize(uSunDir));
  vec2 cell = floor(vWPos.xz * 22.0);
  float g = h21(cell);
  float tw = 0.5 + 0.5 * sin(uTime * 3.0 + g * 60.0 + dot(V.xz, vec2(9.0)));
  float glint = step(0.985, g) * tw * (1.0 - rk) * (1.0 - gRough * (1.0 - snowFilm * 0.6));
  vec2 f = fract(vWPos.xz * 22.0) - 0.5; glint *= smoothstep(0.25, 0.0, length(f));
  float sp = pow(max(dot(normalize(vWN), Hh), 0.0), 6.0);
  totalEmissiveRadiance += uSunCol * glint * (0.4 + sp * 3.0);
}
`);
  };
  mat.customProgramCacheKey = () => 'terrain6paint_' + vtx.length + '_' + fragNormal.length;
  return mat;
}

/** one tile of the ice cracks is about 3.5 m, on the river and on every lake */
const ICE_TILE = 3.5;
let iceMat: THREE.MeshPhysicalMaterial | null = null;
let iceEnvTex: THREE.Texture | null = null;
/** day/night sky probe used only by the frozen river and lakes */
export function setIceEnvironment(tex: THREE.Texture) {
  iceEnvTex = tex;
  if (iceMat) { iceMat.envMap = tex; iceMat.needsUpdate = true; }
}
function stampWorldUv(geo: THREE.BufferGeometry) {
  const pos = geo.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i); uv[i * 2 + 1] = pos.getZ(i); }
  const a = new THREE.Float32BufferAttribute(uv, 2);
  geo.setAttribute('uv', a);
  geo.setAttribute('uv2', a.clone());
}
function frozenIceMaterial() {
  if (iceMat) return iceMat;
  const tile = (t: THREE.Texture) => { t.repeat.set(1 / ICE_TILE, 1 / ICE_TILE); return t; };
  const color = tile(tex('assets/materials/ice/color.png', true));
  const normal = tile(tex('assets/materials/ice/normal.png'));
  const rough = tile(tex('assets/materials/ice/roughness.png'));
  const depth = tile(tex('assets/materials/ice/depth.png'));
  const m = new THREE.MeshPhysicalMaterial({
    map: color,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.6, 1.6),
    roughnessMap: rough,
    roughness: 0.25,
    metalness: 0.08,
    aoMap: depth,
    aoMapIntensity: 0.65,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    clearcoatNormalMap: normal,
    clearcoatNormalScale: new THREE.Vector2(1.6, 1.6),
    envMapIntensity: 1.8,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uIceDepth = { value: depth };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uIceDepth;')
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  vec3 vd = normalize(vViewPosition);
  vec2 shift = vd.xy / max(abs(vd.z), 0.4) * 0.032;
  float h0 = texture2D(uIceDepth, vMapUv).r;
  float h1 = texture2D(uIceDepth, vMapUv + shift * (0.4 + h0)).r;
  float thick = clamp(h0 - h1, 0.0, 1.0);
  float cavity = smoothstep(0.72, 0.12, h0);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.50, 0.68, 0.76), thick * 0.9 + cavity * 0.22);
}
`);
  };
  m.customProgramCacheKey = () => 'frozenIce1';
  if (iceEnvTex) m.envMap = iceEnvTex;
  iceMat = m;
  return m;
}

/** Frozen river: a translucent ice ribbon following the river bed. */
export function makeRiver() {
  const pts: number[] = [], uvs: number[] = [], idx: number[] = [];
  const zs = Math.round(260 * MAPK), w = 5.6;
  let k = 0;
  for (let i = 0; i <= zs; i++) {
    const z = RIVER_Z0 - 4 + (i / zs) * (WORLD * 0.8 - RIVER_Z0);
    const x = riverX(z);
    const iceY = heightAt(x, z) + 0.95;
    for (let s = -1; s <= 1; s += 2) {
      pts.push(x + s * w, iceY, z);
      uvs.push(x + s * w, z);
    }
    if (i > 0) idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    k += 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  stampWorldUv(geo);
  const mat = frozenIceMaterial();
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  m.renderOrder = 5;
  const grp = new THREE.Group();
  grp.add(m);
  // frozen lakes: irregular discs of the same ice, frosted toward the shore
  LAKES.forEach((l, li) => {
    const seg = 72, lp: number[] = [l.x, 0, l.z], lu: number[] = [0.5, 0], li2: number[] = [];
    for (let a = 0; a <= seg; a++) {
      const t = (a / seg) * Math.PI * 2;
      const rr = l.r * (1 + 0.14 * Math.sin(t * 3 + l.x) + 0.08 * Math.sin(t * 5 + l.z)) + 0.8;
      for (const f of [0.55, 0.85, 1]) { lp.push(l.x + Math.cos(t) * rr * f, 0, l.z + Math.sin(t) * rr * f); lu.push(0.5 - 0.5 * f + (f === 1 ? 0 : 0.02), 0); }
    }
    // centre fan + two rings
    for (let a = 0; a < seg; a++) {
      const b0 = 1 + a * 3, b1 = 1 + (a + 1) * 3;
      li2.push(0, b1, b0);
      for (let r = 0; r < 2; r++) li2.push(b0 + r, b1 + r, b0 + r + 1, b0 + r + 1, b1 + r, b1 + r + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(lu, 2));
    g.setIndex(li2);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } g.computeVertexNormals(); }
    stampWorldUv(g);
    const lm = new THREE.Mesh(g, mat);
    lm.position.y = lakeLevel(li);
    lm.receiveShadow = true; lm.renderOrder = 5;
    grp.add(lm);
  });
  return grp;
}
