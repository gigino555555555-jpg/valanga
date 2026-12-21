// Horizontal caves cut into editor-sculpted mountains. The height field is not touched:
// the mountain stays, a hole is opened in its face, and a rock tube lets the player walk in.
import * as THREE from 'three';
import { heightAt, liftAt, terrainFaceAt, tex, uploadCaves, CAVE_MAX } from './terrain';
import { level, type CaveStroke } from './leveldata';

export interface CaveFace {
  x: number; y: number; z: number;
  ix: number; iz: number;
  nx: number; ny: number; nz: number;
}

interface Dab {
  x: number; y: number; z: number;
  ix: number; iz: number;
  nx: number; ny: number; nz: number;
  r: number; d: number;
}

const STRIDE = 10;
const _n = new THREE.Vector3();
const _p = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _fwd = new THREE.Vector3(0, 0, 1);
const _axis = new THREE.Vector3();
const _pos = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _m = new THREE.Matrix4();

let flat: Dab[] = [];
let cur: CaveStroke | null = null;
let tube: THREE.InstancedMesh | null = null;
let cap: THREE.InstancedMesh | null = null;
let mouthA: THREE.InstancedBufferAttribute | null = null;
let noutA: THREE.InstancedBufferAttribute | null = null;

/** a steep face of a mountain the editor raised, or null on valley floor and on generated peaks */
export function caveFace(x: number, z: number): CaveFace | null {
  if (liftAt(x, z) < 1.1) return null;
  if (!terrainFaceAt(x, z, _n, _p)) return null;
  if (_n.y > 0.74) return null;
  const h = Math.hypot(_n.x, _n.z);
  if (h < 0.28) return null;
  return {
    x: _p.x, y: _p.y, z: _p.z,
    ix: -_n.x / h, iz: -_n.z / h,
    nx: _n.x, ny: _n.y, nz: _n.z,
  };
}

function fitDepth(f: CaveFace, r: number, want: number) {
  const ceil = f.y + r * 0.82;
  const max = Math.max(1.5, Math.min(24, want));
  let ok = 1.5;
  for (let t = 1.4; t <= max; t += 0.65) {
    const h = heightAt(f.x + f.ix * t, f.z + f.iz * t);
    if (h < ceil + 0.4) break;
    if (h < f.y + 0.5) break;
    ok = t;
  }
  return +Math.min(max, ok).toFixed(2);
}

function readStroke(st: CaveStroke, into: Dab[]) {
  const p = st.p;
  for (let i = 0; i + STRIDE - 1 < p.length; i += STRIDE) {
    into.push({
      x: p[i], y: p[i + 1], z: p[i + 2],
      ix: p[i + 3], iz: p[i + 4],
      nx: p[i + 5], ny: p[i + 6], nz: p[i + 7],
      r: p[i + 8], d: p[i + 9],
    });
  }
}

function rebuildFlat() {
  flat = [];
  for (const st of level.caves) readStroke(st, flat);
}

function pushDab(st: CaveStroke, f: CaveFace, r: number, depth: number) {
  const rr = +Math.max(1.2, Math.min(10, r)).toFixed(2);
  const d = fitDepth(f, rr, depth);
  st.p.push(
    +f.x.toFixed(2), +f.y.toFixed(2), +f.z.toFixed(2),
    +f.ix.toFixed(4), +f.iz.toFixed(4),
    +f.nx.toFixed(4), +f.ny.toFixed(4), +f.nz.toFixed(4),
    rr, d,
  );
}

export function caveCount() { return flat.length; }

export function beginCave(x: number, z: number, r: number, depth: number) {
  const f = caveFace(x, z);
  if (!f) return false;
  if (flat.length >= CAVE_MAX) return false;
  cur = { p: [] };
  level.caves.push(cur);
  pushDab(cur, f, r, depth);
  syncCaves();
  return true;
}

export function extendCave(x: number, z: number, r: number, depth: number) {
  if (!cur || !cur.p.length) return;
  if (flat.length >= CAVE_MAX) return;
  const p = cur.p;
  const lx = p[p.length - STRIDE], lz = p[p.length - STRIDE + 2];
  const step = Math.max(0.55, r * 0.42);
  const dist = Math.hypot(x - lx, z - lz);
  if (dist < step) return;
  const n = Math.min(8, Math.floor(dist / step));
  let extra = 0;
  for (let i = 1; i <= n; i++) {
    if (flat.length + extra >= CAVE_MAX) break;
    const px = lx + ((x - lx) * i) / n, pz = lz + ((z - lz) * i) / n;
    const f = caveFace(px, pz);
    if (!f) continue;
    pushDab(cur, f, r, depth);
    extra++;
  }
  if (extra) syncCaves();
}

export function endCave() { cur = null; }

export function undoCave() {
  cur = null;
  if (!level.caves.length) return false;
  level.caves.pop();
  syncCaves();
  return true;
}

export function clearCaves() {
  cur = null;
  if (!level.caves.length) return false;
  level.caves.length = 0;
  syncCaves();
  return true;
}

function project(d: Dab, x: number, z: number) {
  const dx = x - d.x, dz = z - d.z;
  return { along: dx * d.ix + dz * d.iz, side: dx * -d.iz + dz * d.ix };
}

/** stand in a cave: the opened face, or a body already inside the tube. Does not move the height field. */
export function caveSettle(x: number, y: number, z: number, radius: number): { x: number; z: number; floor: number; inside: boolean } {
  let best = -1;
  let bestScore = 1e9;
  for (let i = 0; i < flat.length; i++) {
    const d = flat[i];
    const { along, side } = project(d, x, z);
    if (along < -0.35 || along > d.d + 0.08) continue;
    if (Math.abs(side) > d.r + 0.25) continue;
    const floor = d.y - d.r * 0.68;
    const span = Math.sqrt(Math.max(0, d.r * d.r - Math.min(side * side, d.r * d.r)));
    const ceil = d.y + span;
    const bodyIn = along >= -0.15 && along <= d.d && Math.abs(side) <= d.r * 0.98 && y >= floor - 0.6 && y <= ceil + 0.3;
    const hy = heightAt(x, z);
    const dy = hy - d.y;
    const surfaceOpen = along >= -0.02 && along <= d.d - 0.05 && side * side + dy * dy <= (d.r + 0.2) * (d.r + 0.2) && hy >= floor - 0.35 && hy <= ceil + 0.55;
    const apron = along >= -Math.min(1.35, d.r * 0.5) && along < 0.25 && Math.abs(side) < d.r * 0.75 && y >= floor - 0.9 && y <= d.y + d.r * 0.45;
    if (!bodyIn && !surfaceOpen && !apron) continue;
    const score = Math.abs(side) + Math.abs(y - floor) * 0.12 + (bodyIn ? 0 : surfaceOpen ? 2 : 4);
    if (score < bestScore) { bestScore = score; best = i; }
  }
  if (best < 0) return { x, z, floor: 0, inside: false };
  const d = flat[best];
  let { along, side } = project(d, x, z);
  const lim = Math.max(0.28, d.r * 0.86 - radius);
  if (along > 0.02 && Math.abs(side) > lim) side = Math.sign(side || 1) * lim;
  if (along > d.d - 0.22) along = d.d - 0.22;
  const nx = d.x + d.ix * Math.max(0, along) + (-d.iz) * side;
  const nz = d.z + d.iz * Math.max(0, along) + d.ix * side;
  let floor = d.y - d.r * 0.68;
  const hy = heightAt(x, z);
  const dy = hy - d.y;
  const onShell = side * side + dy * dy < (d.r + 0.25) * (d.r + 0.25);
  if (!onShell && along < 0.85 && hy < floor + 1.7 && hy > floor - 2.2) {
    const t = Math.max(0, Math.min(1, (along + 0.2) / 0.9));
    floor = hy * (1 - t) + floor * t;
  }
  const clampXZ = along > 0.04;
  return { x: clampXZ ? nx : x, z: clampXZ ? nz : z, floor, inside: true };
}

/** the slope here is a cave mouth, so the player is not stopped as if it were solid rock */
export function caveOpen(x: number, y: number, z: number) {
  return caveSettle(x, y, z, 0.3).inside;
}

/** where the mountain surface itself was opened. Null on the crest above a tunnel. */
export function caveGround(x: number, z: number): number | null {
  const s = caveSettle(x, heightAt(x, z), z, 0.25);
  return s.inside ? s.floor : null;
}

function makeTubeMat() {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xb1a79b, roughness: 0.94, metalness: 0,
    map: tex('assets/materials/userrock/color.jpg', true),
    side: THREE.BackSide, emissive: 0x3a332c, emissiveIntensity: 0.42,
  });
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -2;
  mat.polygonOffsetUnits = -2;
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aMouth;\nattribute vec3 aNout;\nvarying vec3 vMouth;\nvarying vec3 vNout;\nvarying vec3 vCaveW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMouth = aMouth;\nvNout = aNout;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
vec4 caveWP = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
caveWP = instanceMatrix * caveWP;
#endif
vCaveW = (modelMatrix * caveWP).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMouth;\nvarying vec3 vNout;\nvarying vec3 vCaveW;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (dot(vCaveW - vMouth, normalize(vNout)) > 0.07) discard;');
  };
  mat.customProgramCacheKey = () => 'cave-tube1';
  return mat;
}

export function initCaves(scene: THREE.Scene) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true);
  mouthA = new THREE.InstancedBufferAttribute(new Float32Array(CAVE_MAX * 3), 3);
  noutA = new THREE.InstancedBufferAttribute(new Float32Array(CAVE_MAX * 3), 3);
  geo.setAttribute('aMouth', mouthA);
  geo.setAttribute('aNout', noutA);
  tube = new THREE.InstancedMesh(geo, makeTubeMat(), CAVE_MAX);
  tube.count = 0;
  tube.frustumCulled = false;
  tube.receiveShadow = true;
  tube.name = 'caves';
  const cg = new THREE.CircleGeometry(1, 20);
  const cm = new THREE.MeshStandardMaterial({
    color: 0x8d847c, roughness: 0.96, metalness: 0,
    map: tex('assets/materials/userrock/color.jpg', true),
    side: THREE.FrontSide, emissive: 0x2c261f, emissiveIntensity: 0.5,
  });
  cap = new THREE.InstancedMesh(cg, cm, CAVE_MAX);
  cap.count = 0;
  cap.frustumCulled = false;
  cap.receiveShadow = true;
  const g = new THREE.Group();
  g.name = 'caves';
  g.add(tube);
  g.add(cap);
  scene.add(g);
  syncCaves();
}

export function syncCaves() {
  rebuildFlat();
  const n = Math.min(CAVE_MAX, flat.length);
  uploadCaves(flat);
  if (tube && mouthA && noutA) {
    for (let i = 0; i < n; i++) {
      const d = flat[i];
      _axis.set(d.ix, 0, d.iz);
      _pos.set(d.x + d.ix * d.d * 0.5, d.y, d.z + d.iz * d.d * 0.5);
      _q.setFromUnitVectors(_up, _axis);
      _s.set(d.r * 1.05, Math.max(0.4, d.d), d.r * 1.05);
      tube.setMatrixAt(i, _m.compose(_pos, _q, _s));
      mouthA.setXYZ(i, d.x, d.y, d.z);
      noutA.setXYZ(i, d.nx, d.ny, d.nz);
    }
    tube.count = n;
    tube.visible = n > 0;
    tube.instanceMatrix.needsUpdate = true;
    mouthA.needsUpdate = true;
    noutA.needsUpdate = true;
  }
  if (cap) {
    for (let i = 0; i < n; i++) {
      const d = flat[i];
      _axis.set(-d.ix, 0, -d.iz);
      _pos.set(d.x + d.ix * (d.d - 0.06), d.y, d.z + d.iz * (d.d - 0.06));
      _q.setFromUnitVectors(_fwd, _axis);
      _s.set(d.r * 0.98, d.r * 0.98, 1);
      cap.setMatrixAt(i, _m.compose(_pos, _q, _s));
    }
    cap.count = n;
    cap.visible = n > 0;
    cap.instanceMatrix.needsUpdate = true;
  }
}
