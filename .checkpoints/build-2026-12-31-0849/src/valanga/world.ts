import * as THREE from 'three';
import { heightAt, POI, PLAY, MAPK, flatTargets, sharedUniforms, tex, HUTS, nearWater } from './terrain';
import { level } from './leveldata';
import { mulberry32, fbm, smooth } from './util';
import { pbr, boxUV, addSnowCover, canvasTex } from './materials';
import { addCircle as addCircleRaw, addBox as addBoxRaw, moveCircle, moveBox, Circle, Box } from './collide';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { propParts, propLodParts } from './models';
import { applyFoliageWind, attachFoliageShadow } from './foliagewind';

const R = mulberry32(777);
const CH = 60;
function bindLeafDepth(mesh: THREE.InstancedMesh, mats: THREE.Material | THREE.Material[]) {
  if (attachFoliageShadow(mesh)) return;
  const list = Array.isArray(mats) ? mats : [mats];
  const leaf = list.find((m) => m.userData?.leafDepth);
  const depth = leaf?.userData?.leafDepth as THREE.MeshDepthMaterial | undefined;
  if (!depth) return;
  mesh.customDepthMaterial = depth;
  mesh.onBeforeShadow = (_r, _o, _c, _sc, _g, depthMaterial, group) => {
    const index = (group as { materialIndex?: number } | null)?.materialIndex ?? 0;
    const custom = list[index]?.userData?.leafDepth as THREE.MeshDepthMaterial | undefined;
    if (!(depthMaterial instanceof THREE.MeshDepthMaterial)) return;
    depthMaterial.map = custom?.map ?? null;
    depthMaterial.alphaMap = custom?.alphaMap ?? null;
    depthMaterial.alphaTest = custom?.alphaTest ?? 0;
  };
}
/** Instances bucketed into world chunks so off-screen chunks are frustum culled. */
export class Chunked {
  buckets = new Map<string, THREE.Matrix4[]>();
  meshes = new Map<string, THREE.InstancedMesh>();
  /** optional lighter geometry for chunks far from the player: shares the instances of the full one */
  lod: THREE.BufferGeometry | null = null;
  /** shadow pass material (trees: the same wind sway as the drawn tree) */
  depthMat: THREE.Material | null = null;
  lodMeshes: { hi: THREE.InstancedMesh; lo: THREE.InstancedMesh; cx: number; cz: number }[] = [];
  constructor(public geo: THREE.BufferGeometry, public mat: THREE.Material | THREE.Material[], public shadow = true, public ch = CH) {}
  add(m: THREE.Matrix4) {
    const p = new THREE.Vector3().setFromMatrixPosition(m);
    const k = Math.floor(p.x / this.ch) + ',' + Math.floor(p.z / this.ch);
    let b = this.buckets.get(k);
    if (!b) this.buckets.set(k, (b = []));
    b.push(m);
    return { k, i: b.length - 1 };
  }
  build(parent: THREE.Object3D) {
    for (const [k, list] of this.buckets) {
      const im = new THREE.InstancedMesh(this.geo, this.mat, list.length);
      list.forEach((m, i) => im.setMatrixAt(i, m));
      im.castShadow = this.shadow;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      parent.add(im);
      this.meshes.set(k, im);
      if (this.depthMat) im.customDepthMaterial = this.depthMat;
      bindLeafDepth(im, this.mat);
      if (this.lod) {
        // the full model stays in `meshes` (every edit goes through it); the light copy reads the very same matrices
        const lo = new THREE.InstancedMesh(this.lod, this.mat, list.length);
        lo.instanceMatrix = im.instanceMatrix;
        lo.castShadow = this.shadow; lo.receiveShadow = true;
        if (this.depthMat) lo.customDepthMaterial = this.depthMat;
        bindLeafDepth(lo, this.mat);
        lo.computeBoundingSphere(); lo.visible = false;
        parent.add(lo);
        const [ix, iz] = k.split(',').map(Number);
        this.lodMeshes.push({ hi: im, lo, cx: (ix + 0.5) * this.ch, cz: (iz + 0.5) * this.ch });
      }
    }
  }
  /** full model before the chunk reaches the screen, light model only once it has left */
  updateLod(fr: THREE.Frustum | null) {
    const sph = Chunked.sph;
    for (const e of this.lodMeshes) {
      if (!fr) {
        if (!e.hi.visible) { e.hi.visible = true; e.lo.visible = false; }
        continue;
      }
      // Larger sphere turns the full pine on while the chunk is still off-screen.
      // The smaller one turns it off only after the chunk has left, so the horizon does not flicker.
      const on = e.hi.visible;
      sph.center.set(e.cx, 9, e.cz);
      sph.radius = treeLodRadius(this.ch, on);
      const framed = fr.intersectsSphere(sph);
      if (framed === on) continue;
      e.hi.visible = framed;
      e.lo.visible = !framed;
    }
  }
  private static sph = new THREE.Sphere();
  hide(ref: { k: string; i: number }) {
    const im = this.meshes.get(ref.k);
    if (!im) return;
    im.setMatrixAt(ref.i, new THREE.Matrix4().makeScale(0, 0, 0));
    im.instanceMatrix.needsUpdate = true;
  }
}

/** The sphere has to cover the chunk and the crown, or a reduced pine shows at the edge of the screen. */
export function treeLodCover(ch: number) {
  return ch * 0.72 + 8;
}
/** Full detail turns on while the chunk is still off-screen, and stays on until the crown has left. */
export function treeLodRadius(ch: number, hiOn: boolean) {
  const cover = treeLodCover(ch);
  return hiOn ? cover : cover + 18;
}

// ---------- pine tree geometry ----------
function pineFoliage(height: number, tiers: number, seed: number) {
  const r = mulberry32(seed);
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const snow = [0.82, 0.86, 0.92], green = [0.04, 0.085, 0.055], dark = [0.015, 0.035, 0.022];
  const push = (x: number, y: number, z: number, c: number[]) => { pos.push(x, y, z); col.push(c[0], c[1], c[2]); return pos.length / 3 - 1; };
  const mix = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (let t = 0; t < tiers; t++) {
    const f = t / tiers;
    const y0 = height * (0.14 + f * 0.74);
    const rad = (height * 0.2) * Math.pow(1 - f, 0.9) + 0.25;
    const th = height * 0.2;
    const S = 18;
    const top = push(0, y0 + th, 0, snow);
    const bot = push(0, y0 + th * 0.15, 0, dark);
    const mid: number[] = [], rim: number[] = [];
    const rot = r() * 6.28;
    for (let s = 0; s < S; s++) {
      const a = rot + (s / S) * Math.PI * 2;
      const tip = s % 2 === 0;
      const rr = rad * (tip ? 1 : 0.68) * (0.85 + r() * 0.3);
      const droop = tip ? -0.45 - r() * 0.25 : 0.0;
      mid.push(push(Math.cos(a) * rr * 0.55, y0 + th * 0.45 + (r() - 0.5) * 0.1, Math.sin(a) * rr * 0.55, r() < 0.4 ? mix(snow, green, r() * 0.3) : mix(green, snow, r() * 0.2)));
      rim.push(push(Math.cos(a) * rr, y0 + droop, Math.sin(a) * rr, tip ? mix(green, snow, r() * 0.35) : mix(green, snow, r() * 0.15)));
    }
    for (let s = 0; s < S; s++) {
      const n = (s + 1) % S;
      idx.push(top, mid[n], mid[s]);
      idx.push(mid[s], mid[n], rim[n], mid[s], rim[n], rim[s]);
      idx.push(bot, rim[s], rim[n]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** how a tree leans and flutters in the wind (needs `transformed`, uTime, uWindV, uWindT); the sun's shadow uses the same code so shadows move with the trees.
 *  The trunk bends as a real curve from the roots (a rotation, so it keeps its length). The crown is late,
 *  so a gust arrives and the top whips past. Each side of the crown then swings on its own. */
const WIND_VS = `#ifdef USE_INSTANCING
vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
vec3 wl = transpose(mat3(instanceMatrix)) * uWindV / max(1e-4, dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz));
#else
vec3 ip = vec3(0.0);
vec3 wl = uWindV;
#endif
float ws = length(uWindV);
vec2 wdir = uWindV.xz / max(ws, 0.001);
float along = ip.x * wdir.x + ip.z * wdir.y;
float power = clamp(length(wl.xz), 0.0, 1.15);
vec2 ld = wl.xz / max(power, 1e-4);
float ny = clamp(transformed.y / 10.0, 0.0, 1.0);
float curve = ny * ny;
float arm = length(transformed.xz);
float armN = smoothstep(0.1, 1.7, arm);
float sector = atan(transformed.x, transformed.z);
// a gust rolls from tree to tree, pushes, then lets go
float gust = 0.62 + 0.38 * sin(uWindT * 0.48 + along * 0.08);
float lean = sin(uWindT * 0.78 + along * 0.06) * 0.7 + sin(uWindT * 0.31 + along * 0.035 + 1.2) * 0.3;
float late = sin(uWindT * 0.78 + along * 0.06 - 1.15);
vec3 p = transformed;
// one side of the crown moves before the other, on an arc, so the branches stay whole
float bph = sector * 1.25 + along * 0.5 + ny * 1.6;
float flap = sin(uWindT * 1.35 + bph) * 0.68 + sin(uWindT * 2.55 + bph * 1.35) * 0.32;
float yaw = flap * power * 0.28 * armN * smoothstep(0.22, 0.72, ny) * gust;
float cy = cos(yaw), sy = sin(yaw);
p.xz = vec2(p.x * cy - p.z * sy, p.x * sy + p.z * cy);
float bow = flap * power * armN * curve;
p.xz += ld * bow * 0.85;
p.y -= bow * bow * 0.22;
// the trunk itself curves downwind from the roots; the top is a beat behind and overshoots
float ang = (lean * 0.2 + late * 0.09 * ny) * power * curve * gust;
vec3 axis = vec3(-ld.y, 0.0, ld.x);
float c = cos(ang), s = sin(ang);
transformed = p * c + cross(axis, p) * s + axis * dot(axis, p) * (1.0 - c);
`;
export function windDepthMaterial() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = sharedUniforms.uTime; sh.uniforms.uWindV = sharedUniforms.uWindV; sh.uniforms.uWindT = sharedUniforms.uWindT;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWindT; uniform vec3 uWindV;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${WIND_VS}`);
  };
  m.customProgramCacheKey = () => 'windDepth5';
  return m;
}
function foliageMaterial(base?: THREE.MeshStandardMaterial) {
  let m: THREE.MeshStandardMaterial;
  if (base) { m = base.clone(); m.metalness = 0; m.roughness = 1; m.envMapIntensity = 0.6; } else m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, sharedUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWindT; uniform vec3 uWindV; varying vec3 vFP; varying vec3 vWP;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${WIND_VS}
vFP = position * 3.0 + ip;
#ifdef USE_INSTANCING
vWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vFP; varying vec3 vWP; uniform float uTime; uniform vec3 uSunCol; uniform vec3 uPlayerP;
float fh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float nn = fh(floor(vFP * 2.5)); float nn2 = fh(floor(vFP * 7.0));
diffuseColor.rgb *= ${base ? '0.92 + nn * 0.1' : '0.78 + nn * 0.3 + nn2 * 0.15'};`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float isSnow = smoothstep(0.55, 0.8, diffuseColor.r);
totalEmissiveRadiance += uSunCol * step(0.985, fh(floor(vFP * 9.0))) * isSnow * (0.5 + 0.5 * sin(uTime * 4.0 + nn * 40.0)) * 0.7;`);
  };
  m.customProgramCacheKey = () => (base ? 'pineWind5' : 'pineWind5v');
  return m;
}

export interface Tree { x: number; z: number; s: number; hp: number; maxHp: number; alive: boolean; dead: boolean; kind?: 'poplar'; col: Circle; refs: { c: Chunked; r: { k: string; i: number } }[]; h: number }
export const trees: Tree[] = [];
const treeLods: Chunked[] = [];
const treeLodFrustum = new THREE.Frustum();
const treeLodProj = new THREE.Matrix4();
/** trees the camera frames stay the authored model; the rest use the light copy */
export function updateTreeLod(cam?: THREE.Camera) {
  const fr = cam ? treeLodFrustum.setFromProjectionMatrix(treeLodProj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)) : null;
  for (const c of treeLods) c.updateLod(fr);
}
export let stumpMesh: THREE.InstancedMesh;
let stumpCount = 0;
/** whole layers the editor can clear */
export const layers = { rocks: [] as Chunked[], plants: [] as Chunked[], rockCols: [] as Circle[], rockColAt: new Map<string, Circle>() };
export const vegAssets = {} as { grassGeo: THREE.BufferGeometry; grassMat: THREE.Material; bushGeo: THREE.BufferGeometry; bushMat: THREE.Material };
export const treeAssets = {} as {
  foliage: THREE.BufferGeometry; trunk: THREE.BufferGeometry; dead: THREE.BufferGeometry;
  poplar: THREE.BufferGeometry;
  fMat: THREE.Material | THREE.Material[]; bMat: THREE.Material; dMat: THREE.Material | THREE.Material[];
  pMat: THREE.Material | THREE.Material[];
  /** trunk and crown kept apart so a felled tree can show the bole above the snow */
  pineTrunk?: THREE.BufferGeometry; pineLeaf?: THREE.BufferGeometry;
  pineTrunkMat?: THREE.Material; pineLeafMat?: THREE.Material;
  popTrunk?: THREE.BufferGeometry; popLeaf?: THREE.BufferGeometry;
  popTrunkMat?: THREE.Material; popLeafMat?: THREE.Material;
};

function clearOfPOI(x: number, z: number, pad: number) {
  for (const f of flatTargets) if (Math.hypot(x - f.x, z - f.z) < f.r * 0.62 + pad) return false;
  if (nearWater(x, z, 3)) return false;
  return true;
}
export function pathDist(x: number, z: number) {
  // a trail winding from the avalanche site down to the vehicle and the mine
  const b = z / MAPK;
  const px = MAPK * (10 + Math.sin(b * 0.03) * 16 - Math.max(0, -b - 40) * 0.9);
  return Math.abs(x - px);
}

function rockGeo(seed: number) {
  const r = mulberry32(seed);
  const g0 = new THREE.IcosahedronGeometry(1, 4);
  g0.deleteAttribute('normal'); g0.deleteAttribute('uv');
  const g = mergeVertices(g0);
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const p = g.attributes.position as THREE.BufferAttribute;
  const ox = r() * 10, oz = r() * 10, sy = 0.55 + r() * 0.3;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    const n = 1 + fbm(v.x * 1.3 + ox, v.z * 1.3 + oz + v.y, 4) * 0.7 + (r() - 0.5) * 0.04;
    v.multiplyScalar(n);
    v.y *= sy;
    if (v.y < -0.2) v.y = -0.2 + (v.y + 0.2) * 0.3;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.6 + p.getZ(i) * 0.3, p.getY(i) * 0.6 + p.getZ(i) * 0.25);
  return g;
}

export const rocksList: { x: number; z: number; r: number }[] = [];
export const grassSpots: { x: number; z: number }[] = [];

function packParts(parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[] | undefined): { geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[] } | null {
  if (!parts?.length) return null;
  if (parts.length === 1) return { geo: parts[0].geo, mat: parts[0].mat };
  const geo = mergeGeometries(parts.map((p) => p.geo), true);
  if (!geo) return { geo: parts[0].geo, mat: parts[0].mat };
  return { geo, mat: parts.map((p) => p.mat) };
}

/** the part that reaches the ground is the bole; the other is the crown */
function splitBole(parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[] | undefined, kind: 'pine' | 'pop') {
  if (!parts || parts.length < 2) return;
  const ymin = (g: THREE.BufferGeometry) => { if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox?.min.y ?? 0; };
  let trunk = parts[0], leaf = parts[1];
  if (ymin(leaf.geo) < ymin(trunk.geo)) { const s = trunk; trunk = leaf; leaf = s; }
  if (kind === 'pine') {
    treeAssets.pineTrunk = trunk.geo; treeAssets.pineTrunkMat = trunk.mat;
    treeAssets.pineLeaf = leaf.geo; treeAssets.pineLeafMat = leaf.mat;
  } else {
    treeAssets.popTrunk = trunk.geo; treeAssets.popTrunkMat = trunk.mat;
    treeAssets.popLeaf = leaf.geo; treeAssets.popLeafMat = leaf.mat;
  }
}

export function buildVegetation(scene: THREE.Scene) {
  const pine = packParts(propParts.pine);
  const pineLo = packParts(propLodParts.pine);
  const deadPine = packParts(propParts.deadpine);
  const deadLo = packParts(propLodParts.deadpine);
  const fol = pine ? pine.geo : pineFoliage(10, 8, 5);
  const fMat: THREE.Material | THREE.Material[] = pine ? pine.mat : foliageMaterial();
  const noTrunk = new THREE.BufferGeometry(); noTrunk.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  const bMat = addSnowCover(pbr('bark014', 1, { tint: 0x9a8c7a }), 0.25);
  const deadGeo = deadPine ? deadPine.geo : noTrunk;
  const deadMat = deadPine ? deadPine.mat : bMat;
  applyFoliageWind(fMat, 'pine', fol);
  applyFoliageWind(deadMat, 'dead', deadGeo);
  splitBole(propParts.pine, 'pine');
  treeAssets.foliage = fol; treeAssets.trunk = noTrunk; treeAssets.fMat = fMat; treeAssets.bMat = bMat; treeAssets.dMat = deadMat;
  const cF = new Chunked(fol, fMat, true, 30);
  if (pineLo && pineLo.geo !== fol) { cF.lod = pineLo.geo; treeLods.push(cF); }
  const cD = new Chunked(deadGeo, deadMat, true, 30);
  if (deadLo && deadLo.geo !== deadGeo) { cD.lod = deadLo.geo; treeLods.push(cD); }
  treeAssets.dead = deadGeo;
  const pm = !!pine;
  // the old bare-branch dead tree drew 14 random numbers before the forest; keep them so every pine stays where it was
  for (let i = 0; i < 14; i++) R();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let tries = 0;
  const K2 = MAPK * MAPK, TREE_MAX = Math.min(40000, Math.round(6200 * K2));
  while (trees.length < TREE_MAX && tries++ < 110000 * K2) {
    const x = (R() * 2 - 1) * 330 * MAPK, z = (R() * 2 - 1) * 330 * MAPK;
    const r = Math.hypot(x, z);
    if (r > 335 * MAPK) continue;
    const dens = fbm(x * 0.012 / Math.sqrt(MAPK) + 3, z * 0.012 / Math.sqrt(MAPK) - 7, 3) + 0.15 + (r > PLAY ? 0.25 : 0);
    if (R() > smooth(-0.1, 0.25, dens)) continue;
    if (!clearOfPOI(x, z, 3)) continue;
    if (pathDist(x, z) < 3 && r < PLAY) continue;
    const h = heightAt(x, z);
    if (h > 70) continue;
    let ok = true;
    for (let k = trees.length - 1; k >= Math.max(0, trees.length - 60); k--) {
      const t = trees[k];
      if (Math.abs(t.x - x) < 2.4 && Math.abs(t.z - z) < 2.4) { ok = false; break; }
    }
    if (!ok) continue;
    // some trees much taller, some small: the size also varies with where they stand
    const hv = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, hf = hv - Math.floor(hv);
    const sc = (0.45 + R() * 0.55) * (pm ? 0.72 + 0.62 * hf : 1);
    const isDead = R() < 0.06;
    q.setFromAxisAngle(up, R() * 6.28);
    const wk = pm ? 0.88 : 1;
    s.set(sc * wk * (0.9 + R() * 0.2), sc, sc * wk * (0.9 + R() * 0.2));
    v.set(x, h - 0.15, z);
    m.compose(v, q, s);
    const refs: Tree['refs'] = [];
    if (isDead) refs.push({ c: cD, r: cD.add(m.clone()) });
    else refs.push({ c: cF, r: cF.add(m.clone()) });
    const col = addCircle(x, z, 0.35 * sc + 0.1, 'tree');
    const tr: Tree = { x, z, s: sc, hp: 5, maxHp: 5, alive: true, dead: isDead, col, refs, h };
    col.ref = tr;
    trees.push(tr);
  }
  cF.build(scene); cD.build(scene);
  // stumps (filled as trees are felled)
  const sg = new THREE.CylinderGeometry(0.25, 0.32, 0.5, 9);
  sg.translate(0, 0.2, 0);
  const sMat = addSnowCover(pbr('bark014', 1, { tint: 0xb09a80 }), 0.4);
  stumpMesh = new THREE.InstancedMesh(sg, sMat, 300);
  stumpMesh.count = 0;
  stumpMesh.castShadow = true;
  stumpMesh.frustumCulled = false;
  scene.add(stumpMesh);

  // rocks
  const rMat = addSnowCover(pbr('rock022', 0.8, { tint: 0xc8c8c8 }), 0.55);
  const rGeos = [rockGeo(1), rockGeo(2), rockGeo(3)];
  const cR = rGeos.map((g) => new Chunked(g, rMat));
  for (let i = 0; i < Math.min(8000, 1300 * MAPK * MAPK); i++) {
    const x = (R() * 2 - 1) * 320 * MAPK, z = (R() * 2 - 1) * 320 * MAPK;
    if (Math.hypot(x, z) > 325 * MAPK || !clearOfPOI(x, z, 2)) continue;
    const big = R() < 0.25;
    const sc = big ? 1.6 + R() * 2.5 : 0.35 + R() * 0.9;
    const h = heightAt(x, z);
    q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.3, R() * 6.28, (R() - 0.5) * 0.3));
    s.set(sc * (0.8 + R() * 0.5), sc, sc * (0.8 + R() * 0.5));
    v.set(x, h - sc * 0.15, z);
    m.compose(v, q, s);
    const rf = cR[i % 3].add(m.clone());
    if (sc > 0.6) { const rc = addCircle(x, z, sc * 0.85, 'rock'); layers.rockCols.push(rc); layers.rockColAt.set(`${i % 3}|${rf.k}|${rf.i}`, rc); }
    rocksList.push({ x, z, r: sc });
  }
  // rock clusters along the mountain foot (cliffs)
  for (let i = 0; i < 400 * MAPK; i++) {
    const a = R() * Math.PI * 2, rr = (212 + R() * 90) * MAPK;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (!clearOfPOI(x, z, 8)) continue;
    const sc = 3 + R() * 6;
    q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.6, R() * 6.28, (R() - 0.5) * 0.6));
    s.set(sc, sc * (0.7 + R() * 0.6), sc);
    v.set(x, heightAt(x, z) - sc * 0.2, z);
    m.compose(v, q, s);
    const rf = cR[i % 3].add(m.clone());
    const rc = addCircle(x, z, sc * 0.8, 'rock'); layers.rockCols.push(rc); layers.rockColAt.set(`${i % 3}|${rf.k}|${rf.i}`, rc);
  }
  cR.forEach((c) => c.build(scene));
  layers.rocks.push(...cR);

  // snowy bushes
  const bushParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const b = new THREE.IcosahedronGeometry(0.35 + R() * 0.25, 1);
    const p = b.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * (0.8 + R() * 0.5), p.getY(k) * (0.7 + R() * 0.5), p.getZ(k) * (0.8 + R() * 0.5));
    b.translate((R() - 0.5) * 0.9, 0.25 + R() * 0.3, (R() - 0.5) * 0.9);
    bushParts.push(b.toNonIndexed());
  }
  const bushGeo = mergeGeos(bushParts);
  bushGeo.computeVertexNormals();
  const bCol: number[] = [];
  const bp = bushGeo.attributes.position as THREE.BufferAttribute, bn = bushGeo.attributes.normal as THREE.BufferAttribute;
  for (let k = 0; k < bp.count; k++) {
    const sn = bn.getY(k) > 0.25 + R() * 0.3 ? 1 : 0;
    const c = sn ? [0.85, 0.88, 0.93] : [0.12 + R() * 0.05, 0.13, 0.08];
    bCol.push(c[0], c[1], c[2]);
  }
  bushGeo.setAttribute('color', new THREE.Float32BufferAttribute(bCol, 3));
  const bushPack = packParts(propParts.bush);
  const bushMat: THREE.Material | THREE.Material[] = bushPack ? bushPack.mat : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  const bushGeoLive = bushPack ? bushPack.geo : bushGeo;
  applyFoliageWind(bushMat, 'bush', bushGeoLive);
  const cB = new Chunked(bushGeoLive, bushMat);
  // dry grass tufts
  const grassTex = canvasTex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    for (let i = 0; i < 70; i++) {
      const x = 20 + Math.random() * 88, h = 50 + Math.random() * 70, lean = (Math.random() - 0.5) * 40;
      g.strokeStyle = `rgb(${120 + Math.random() * 60},${110 + Math.random() * 50},${70 + Math.random() * 30})`;
      g.lineWidth = 1 + Math.random() * 1.5;
      g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + lean * 0.3, 128 - h * 0.6, x + lean, 128 - h); g.stroke();
    }
  });
  const gq = new THREE.PlaneGeometry(1.2, 0.9);
  gq.translate(0, 0.42, 0);
  const gq2 = gq.clone().rotateY(Math.PI / 2), gq3 = gq.clone().rotateY(Math.PI / 4);
  const grassGeo = mergeGeos([gq, gq2, gq3]);
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });
  // the tufts bend with the wind: the tips swing more than the base, each tuft a little out of step
  grassMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = sharedUniforms.uTime; sh.uniforms.uWindV = sharedUniforms.uWindV; sh.uniforms.uWindT = sharedUniforms.uWindT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWindT; uniform vec3 uWindV;')
      .replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
mvPosition = instanceMatrix * mvPosition;
vec2 origin = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
#else
vec2 origin = mvPosition.xz;
#endif
{
  float hg = clamp(position.y * 1.2, 0.0, 1.15);
  float h2 = hg * hg;
  float ws = length(uWindV.xz);
  vec2 wd = uWindV.xz / max(ws, 0.001);
  float along = dot(mvPosition.xz, wd);
  float env = clamp(0.46 + 0.36 * sin(uWindT * 0.7 + along * 0.22) + 0.16 * sin(uWindT * 0.3 + along * 0.09 + 1.4), 0.18, 1.2);
  float ph = along * 0.9 + origin.x * 0.33 + origin.y * 0.27;
  float sway = sin(uWindT * 1.35 + ph);
  float rustle = sin(uWindT * 5.2 + ph * 2.6 + position.x * 4.0);
  float amp = ws * 0.42 * env;
  vec2 bend = wd * amp * (0.7 + 0.4 * sway) * h2;
  bend += vec2(-wd.y, wd.x) * (sin(uWindT * 2.5 + ph * 1.5) * 0.05 + rustle * 0.16 * h2 * hg) * ws * h2;
  float twist = (sway * 0.2 + rustle * 0.28 * hg) * hg * ws;
  float s = sin(twist), c = cos(twist);
  vec2 rel = mvPosition.xz - origin;
  mvPosition.x = origin.x + rel.x * c - rel.y * s;
  mvPosition.z = origin.y + rel.x * s + rel.y * c;
  mvPosition.xz += bend;
  mvPosition.y -= dot(bend, bend) * (0.5 + h2);
}
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`);
  };
  grassMat.customProgramCacheKey = () => 'grassWind3';
  vegAssets.grassGeo = grassGeo; vegAssets.grassMat = grassMat; vegAssets.bushGeo = bushGeoLive; vegAssets.bushMat = Array.isArray(bushMat) ? bushMat[0] : bushMat;
  const cG = new Chunked(grassGeo, grassMat, false);
  for (let i = 0; i < Math.min(16000, 2600 * MAPK * MAPK); i++) {
    const x = (R() * 2 - 1) * 200 * MAPK, z = (R() * 2 - 1) * 200 * MAPK;
    if (Math.hypot(x, z) > 205 * MAPK || !clearOfPOI(x, z, 1)) continue;
    const h = heightAt(x, z);
    q.setFromAxisAngle(up, R() * 6.28);
    const isBush = R() < 0.4;
    const sc = isBush ? 0.7 + R() * 1.0 : 0.6 + R() * 0.7;
    s.set(sc, sc * (isBush ? 0.8 : 1), sc);
    v.set(x, h - 0.05, z);
    m.compose(v, q, s);
    if (isBush) { /* the old angular bushes are gone from the map (the random draws stay, so the tufts keep their places) */ }
    else {
      if (fbm(x * 0.05, z * 0.05, 2) < -0.05) continue;
      cG.add(m.clone());
      grassSpots.push({ x, z });
    }
  }
  cG.build(scene);
  layers.plants.push(cB, cG);
  // bushes sit in clearings, off the path and off the water, in loose patches
  {
    const Rb = mulberry32(90210);
    const cell = 8;
    const occ = new Set<number>();
    const ck = (x: number, z: number) => (Math.floor(x / cell) + 5000) * 20000 + Math.floor(z / cell) + 5000;
    for (const t of trees) if (t.alive) occ.add(ck(t.x, t.z));
    const max = Math.round(820 * MAPK * MAPK);
    let n = 0, guard = 0;
    while (n < max && guard++ < 50000 * MAPK) {
      const x = (Rb() * 2 - 1) * 280 * MAPK, z = (Rb() * 2 - 1) * 280 * MAPK;
      if (Math.hypot(x, z) > 275 * MAPK) continue;
      if (!clearOfPOI(x, z, 6) || nearWater(x, z, 5) || pathDist(x, z) < 4) continue;
      const h = heightAt(x, z);
      if (h < 0.35 || h > 24) continue;
      if (Math.abs(heightAt(x + 2, z) - h) + Math.abs(heightAt(x, z + 2) - h) > 1.5) continue;
      const key = ck(x, z);
      if (occ.has(key) || occ.has(key + 1) || occ.has(key - 1) || occ.has(key + 20000) || occ.has(key - 20000)) continue;
      const dens = fbm(x * 0.018 + 12, z * 0.018 - 4, 3);
      if (Rb() > smooth(-0.05, 0.42, dens)) continue;
      const sc = 0.7 + Rb() * 0.85;
      q.setFromAxisAngle(up, Rb() * 6.28);
      s.set(sc * (0.85 + Rb() * 0.3), sc, sc * (0.85 + Rb() * 0.3));
      v.set(x, h - 0.02, z);
      m.compose(v, q, s);
      cB.add(m.clone());
      occ.add(key);
      n++;
    }
    cB.build(scene);
  }
}

/** indices of the trees the player has cut down (kept in the saved game) */
export const felledIdx = new Set<number>();
export function felled(t: Tree) {
  { const i = trees.indexOf(t); if (i >= 0) felledIdx.add(i); }
  t.alive = false;
  t.col.active = false;
  for (const r of t.refs) r.c.hide(r.r);
  if (stumpCount < 300) {
    stumpMesh.setMatrixAt(stumpCount++, new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.h - 0.1, t.z), new THREE.Quaternion(), new THREE.Vector3(t.s, t.s, t.s)));
    stumpMesh.count = stumpCount;
    stumpMesh.instanceMatrix.needsUpdate = true;
  }
}

export function mergeGeos(list: THREE.BufferGeometry[]) {
  // minimal merge: position/normal/uv(/color) non-indexed
  const geos = list.map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0;
  for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of geos) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array as Float32Array, o * 2);
    o += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}

// ---------------- Buildings with cutaway ----------------
export interface Building {
  name: string; group: THREE.Group; minX: number; maxX: number; minZ: number; maxZ: number;
  hideMats: THREE.Material[]; inside: boolean; windows: { p: THREE.Vector3; n: THREE.Vector3; w: number; h: number }[];
  shelter: number; // 0..1 wind protection
  lights: THREE.Vector3[];
  /** light positions in the group's own space, filled when the site closes */
  lightOff?: THREE.Vector3[];
}
export const buildings: Building[] = [];

export interface MapSite {
  id: string; name: string; obj: THREE.Object3D; building?: Building;
  cols: { c: Circle; lx: number; lz: number; r0: number }[];
  boxes: { b: Box; lx: number; lz: number; hw: number; hd: number }[];
  /** floor rectangle in the group's own space, so moving it does not swallow the rocks around it */
  floor?: { minX: number; maxX: number; minZ: number; maxZ: number };
}
export const sites: MapSite[] = [];
let site: MapSite | null = null;
const _sv = new THREE.Vector3();
function closeSite() {
  if (!site?.building) { site = null; return; }
  const o = site.obj.position;
  site.building.lightOff = site.building.lights.map((v) => new THREE.Vector3(v.x - o.x, v.y - o.y, v.z - o.z));
  site = null;
}
function beginSite(id: string, name: string, obj: THREE.Object3D, building?: Building) {
  closeSite();
  site = { id, name, obj, building, cols: [], boxes: [] };
  if (building) site.floor = {
    minX: building.minX - obj.position.x, maxX: building.maxX - obj.position.x,
    minZ: building.minZ - obj.position.z, maxZ: building.maxZ - obj.position.z,
  };
  sites.push(site);
}
/** move circles, walls and the lights with the group */
export function syncSite(s: MapSite) {
  const o = s.obj;
  const on = o.visible;
  const scx = Math.abs(o.scale.x) || 1, scz = Math.abs(o.scale.z) || 1, sc = Math.max(scx, scz);
  for (const col of s.cols) {
    _sv.set(col.lx * scx, 0, col.lz * scz).applyQuaternion(o.quaternion).add(o.position);
    moveCircle(col.c, _sv.x, _sv.z, col.r0 * sc);
    col.c.active = on;
  }
  for (const bx of s.boxes) {
    const pts = [[bx.lx - bx.hw, bx.lz - bx.hd], [bx.lx + bx.hw, bx.lz - bx.hd], [bx.lx - bx.hw, bx.lz + bx.hd], [bx.lx + bx.hw, bx.lz + bx.hd]];
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const [x, z] of pts) {
      _sv.set(x * scx, 0, z * scz).applyQuaternion(o.quaternion).add(o.position);
      minX = Math.min(minX, _sv.x); maxX = Math.max(maxX, _sv.x); minZ = Math.min(minZ, _sv.z); maxZ = Math.max(maxZ, _sv.z);
    }
    moveBox(bx.b, minX, maxX, minZ, maxZ);
    bx.b.active = on;
  }
  const b = s.building;
  if (!b) return;
  if (!on) {
    b.minX = 1; b.maxX = -1; b.minZ = 1; b.maxZ = -1; b.inside = false;
    for (const l of b.lights) l.y = -400;
    return;
  }
  const f = s.floor;
  if (f) {
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const [x, z] of [[f.minX, f.minZ], [f.maxX, f.minZ], [f.minX, f.maxZ], [f.maxX, f.maxZ]]) {
      _sv.set(x * scx, 0, z * scz).applyQuaternion(o.quaternion).add(o.position);
      minX = Math.min(minX, _sv.x); maxX = Math.max(maxX, _sv.x); minZ = Math.min(minZ, _sv.z); maxZ = Math.max(maxZ, _sv.z);
    }
    b.minX = minX; b.maxX = maxX; b.minZ = minZ; b.maxZ = maxZ;
  }
  if (b.lightOff) for (let i = 0; i < b.lightOff.length; i++) {
    const l = b.lights[i]; if (!l) continue;
    l.copy(b.lightOff[i]).multiply(o.scale).applyQuaternion(o.quaternion).add(o.position);
  }
}
export function applySiteEdits() {
  for (const e of level.sites) {
    const s = sites.find((x) => x.id === e.id); if (!s) continue;
    if (e.del) { s.obj.visible = false; syncSite(s); continue; }
    if (e.p) s.obj.position.fromArray(e.p as [number, number, number]);
    if (e.q) s.obj.quaternion.fromArray(e.q as [number, number, number, number]);
    if (e.s) s.obj.scale.fromArray(e.s as [number, number, number]);
    syncSite(s);
  }
}
function addCircle(x: number, z: number, r: number, tag?: string, ref?: unknown) {
  const c = addCircleRaw(x, z, r, tag, ref);
  if (site) site.cols.push({ c, lx: x - site.obj.position.x, lz: z - site.obj.position.z, r0: r });
  return c;
}
function addBox(cx: number, cz: number, w: number, d: number, maxY = 99, tag?: string) {
  const b = addBoxRaw(cx, cz, w, d, maxY, tag);
  if (site) site.boxes.push({ b, lx: cx - site.obj.position.x, lz: cz - site.obj.position.z, hw: w / 2, hd: d / 2 });
  return b;
}
export function cloneHide(m: THREE.Material, b: Building) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  b.hideMats.push(c);
  return c;
}
export function setCutaway(b: Building, on: boolean) {
  if (b.inside === on) return;
  b.inside = on;
  for (const m of b.hideMats) { m.colorWrite = !on; m.depthWrite = !on; m.needsUpdate = false; }
}

export function boxMesh(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D, world: THREE.Vector3) {
  const g = new THREE.BoxGeometry(w, h, d);
  boxUV(g, x + world.x, y + world.y, z + world.z);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

export interface Opening { at: number; w: number; door?: boolean }
/** axis aligned wall from (ax,az) to (bx,bz) in building-local space */
export function wall(b: Building, ax: number, az: number, bx: number, bz: number, ops: Opening[], mat: THREE.Material, upMat: THREE.Material, H: number, origin: THREE.Vector3, outward?: THREE.Vector3) {
  const alongX = az === bz;
  const len = alongX ? Math.abs(bx - ax) : Math.abs(bz - az);
  const s0 = alongX ? Math.min(ax, bx) : Math.min(az, bz);
  const T = 0.24, SPLIT = 1.0;
  const segs = (holes: { a: number; b: number }[]) => {
    const out: { a: number; b: number }[] = [];
    let cur = 0;
    holes.sort((p, q) => p.a - q.a).forEach((h) => { if (h.a > cur) out.push({ a: cur, b: h.a }); cur = Math.max(cur, h.b); });
    if (cur < len) out.push({ a: cur, b: len });
    return out;
  };
  const put = (a: number, bb: number, y0: number, y1: number, m: THREE.Material) => {
    if (bb - a < 0.01 || y1 - y0 < 0.01) return;
    const c = s0 + (a + bb) / 2, L = bb - a + (alongX ? 0 : 0);
    if (alongX) boxMesh(L, y1 - y0, T, m, c, (y0 + y1) / 2, az, b.group, origin);
    else boxMesh(T, y1 - y0, L, m, ax, (y0 + y1) / 2, c, b.group, origin);
  };
  const doors = ops.filter((o) => o.door).map((o) => ({ a: o.at - o.w / 2, b: o.at + o.w / 2 }));
  const wins = ops.filter((o) => !o.door).map((o) => ({ a: o.at - o.w / 2, b: o.at + o.w / 2 }));
  for (const sgm of segs([...doors])) put(sgm.a, sgm.b, 0, SPLIT, mat);
  for (const sgm of segs([...doors, ...wins])) put(sgm.a, sgm.b, SPLIT, H, upMat);
  for (const d of doors) put(d.a, d.b, 2.1, H, upMat);
  for (const w of wins) {
    put(w.a, w.b, 1.85, H, upMat);
    // window frame + cold glass
    const c = s0 + (w.a + w.b) / 2;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w.b - w.a, 0.85), new THREE.MeshStandardMaterial({ color: 0x4a6070, roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.35 }));
    glass.position.set(alongX ? c : ax, 1.42, alongX ? az : c);
    if (!alongX) glass.rotation.y = Math.PI / 2;
    b.group.add(glass);
    b.hideMats.push(glass.material as THREE.Material);
    if (outward) {
      const p = new THREE.Vector3(alongX ? c : ax, 1.42, alongX ? az : c).add(origin);
      b.windows.push({ p, n: outward.clone(), w: w.b - w.a, h: 0.85 });
    }
  }
}

export function gableRoof(b: Building, w: number, d: number, H: number, pitch: number, mat: THREE.Material, gableMat: THREE.Material, origin: THREE.Vector3) {
  const half = d / 2 + 0.5;
  const rise = Math.tan(pitch) * (d / 2);
  const slab = half / Math.cos(pitch);
  for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(w + 1.0, 0.18, slab);
    const uvA = g.attributes.uv as THREE.BufferAttribute, pA = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pA.count; i++) uvA.setXY(i, pA.getX(i), pA.getZ(i));
    const m = new THREE.Mesh(g, mat);
    m.position.set(0, H + rise / 2 + 0.05, (s * slab * Math.cos(pitch)) / 2);
    m.rotation.x = s * pitch;
    m.castShadow = true; m.receiveShadow = true;
    b.group.add(m);
  }
  // gable triangles
  const shape = new THREE.Shape();
  shape.moveTo(-d / 2, 0); shape.lineTo(d / 2, 0); shape.lineTo(0, rise); shape.closePath();
  const tg = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false });
  const uvT = tg.attributes.uv as THREE.BufferAttribute, pT = tg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pT.count; i++) uvT.setXY(i, pT.getX(i) * 0.5, pT.getY(i) * 0.5);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(tg, gableMat);
    m.rotation.y = Math.PI / 2;
    m.position.set(s * (w / 2) - 0.1, H, 0);
    m.castShadow = true;
    b.group.add(m);
  }
  void origin;
}

function newBuilding(name: string, cx: number, cz: number, w: number, d: number, scene: THREE.Scene, shelter = 0.85, label?: string): Building {
  const g = new THREE.Group();
  const y = heightAt(cx, cz);
  g.position.set(cx, y, cz);
  scene.add(g);
  const b: Building = { name, group: g, minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, hideMats: [], inside: false, windows: [], shelter, lights: [] };
  buildings.push(b);
  const title = label ?? (name === 'cabin' ? 'Casa' : name === 'shack' ? 'Baracca del cacciatore' : name === 'mine' ? 'Miniera' : name === 'cave' ? 'Grotta' : 'Baracca');
  beginSite(name + ':' + buildings.length, title, g, b);
  return b;
}
function wallCols(b: Building, cx: number, cz: number, segs: [number, number, number, number, Opening[]][]) {
  for (const [ax, az, bx, bz, ops] of segs) {
    const alongX = az === bz;
    const len = alongX ? Math.abs(bx - ax) : Math.abs(bz - az);
    const s0 = alongX ? Math.min(ax, bx) : Math.min(az, bz);
    let cur = 0;
    const holes = ops.filter((o) => o.door).map((o) => ({ a: o.at - o.w / 2, b: o.at + o.w / 2 })).sort((p, q) => p.a - q.a);
    const pieces: [number, number][] = [];
    for (const h of holes) { if (h.a > cur) pieces.push([cur, h.a]); cur = h.b; }
    if (cur < len) pieces.push([cur, len]);
    for (const [a, bb] of pieces) {
      const c = s0 + (a + bb) / 2;
      if (alongX) addBox(cx + c, cz + az, bb - a, 0.3);
      else addBox(cx + ax, cz + c, 0.3, bb - a);
    }
  }
  void b;
}

export interface Spot { x: number; z: number; y: number; kind: string; rot?: number; id?: string; site?: string; lx?: number; ly?: number; lz?: number; lrot?: number }
export const spots: Spot[] = [];
let crateN = 0, fireN = 0;
const _spot = new THREE.Vector3(), _spotE = new THREE.Euler();
/** a crate remembers where it sat inside its house, so moving the house takes the crate with it */
function addSpot(s: Spot) {
  if (s.kind.startsWith('crate:')) {
    s.id = 'cassa:' + (crateN++);
    if (site) {
      const o = site.obj;
      _spot.set(s.x, s.y, s.z).sub(o.position).applyQuaternion(o.quaternion.clone().invert()).divide(o.scale);
      s.lx = _spot.x; s.ly = _spot.y; s.lz = _spot.z;
      s.lrot = (s.rot ?? 0) - _spotE.setFromQuaternion(o.quaternion, 'YXZ').y;
      s.site = site.id;
    }
  } else if (s.kind.startsWith('campfire')) s.id = 'falo:' + (fireN++);
  spots.push(s);
}
/** where a spot stands now: inside a moved house, or where it was built */
export function spotPose(s: Spot): { x: number; y: number; z: number; rot: number } | null {
  if (s.site != null && s.lx != null && s.ly != null && s.lz != null) {
    const home = sites.find((x) => x.id === s.site);
    if (!home || !home.obj.visible) return null;
    const o = home.obj;
    _spot.set(s.lx, s.ly, s.lz).multiply(o.scale).applyQuaternion(o.quaternion).add(o.position);
    return { x: _spot.x, y: _spot.y, z: _spot.z, rot: (s.lrot ?? 0) + _spotE.setFromQuaternion(o.quaternion, 'YXZ').y };
  }
  return { x: s.x, y: s.y, z: s.z, rot: s.rot ?? 0 };
}

function furniture(b: Building, origin: THREE.Vector3, plank: THREE.Material, list: [string, number, number, number?][]) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: 0.6, metalness: 0.8 });
  const fabric = new THREE.MeshStandardMaterial({ color: 0x5b4a3a, roughness: 1 });
  for (const [kind, x, z, rot = 0] of list) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    b.group.add(g);
    const wp = new THREE.Vector3(x, 0, z).add(origin);
    if (kind === 'table') {
      boxMesh(1.6, 0.08, 0.9, plank, 0, 0.78, 0, g, wp);
      for (const [lx, lz] of [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]]) boxMesh(0.08, 0.76, 0.08, plank, lx, 0.38, lz, g, wp);
      boxMesh(0.5, 0.06, 0.5, plank, 0, 0.45, 0.8, g, wp); boxMesh(0.5, 0.06, 0.5, plank, 0, 0.45, -0.8, g, wp);
      addBox(wp.x, wp.z, 1.4, 0.8);
    } else if (kind === 'bed') {
      boxMesh(1.0, 0.35, 2.0, plank, 0, 0.2, 0, g, wp);
      boxMesh(0.9, 0.15, 1.9, fabric, 0, 0.45, 0, g, wp);
      addBox(wp.x, wp.z, rot ? 2 : 1, rot ? 1 : 2);
    } else if (kind === 'stove') {
      boxMesh(0.8, 0.9, 0.7, metal, 0, 0.45, 0, g, wp);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.2, 8), metal);
      pipe.position.set(0, 2.0, -0.15); g.add(pipe);
      addBox(wp.x, wp.z, 0.8, 0.7);
      addSpot({ x: wp.x, z: wp.z, y: wp.y + 1, kind: 'stove' });
    } else if (kind === 'shelf') {
      for (let i = 0; i < 4; i++) boxMesh(1.4, 0.05, 0.4, plank, 0, 0.3 + i * 0.5, 0, g, wp);
      boxMesh(0.05, 1.9, 0.4, plank, -0.7, 0.95, 0, g, wp); boxMesh(0.05, 1.9, 0.4, plank, 0.7, 0.95, 0, g, wp);
      addBox(wp.x, wp.z, rot ? 0.4 : 1.4, rot ? 1.4 : 0.4);
    } else if (kind === 'crate') {
      addSpot({ x: wp.x, z: wp.z, y: wp.y, kind: 'crate:' + b.name, rot });
    }
  }
}

export function buildStructures(scene: THREE.Scene) {
  const siding = pbr('woodsiding006', 0.5, { tint: 0xb0a090 });
  const plank = pbr('planks025c', 0.5, { tint: 0xffffff, metal: 0 });
  plank.emissive = new THREE.Color(0x1a1208);
  const roofMat = addSnowCover(pbr('planks025c', 0.5, { tint: 0x7a6a58, metal: 0 }), 0.95);
  const rockM = addSnowCover(pbr('rock022', 0.4, { tint: 0xb0b0b0 }), 0.45);
  const stone = addSnowCover(pbr('rock022', 1.0, { tint: 0x9a9690 }), 0.6);

  // ---- abandoned cabin ----
  {
    const { x: cx, z: cz } = POI.cabin;
    const W = 9, D = 7, H = 2.7;
    const b = newBuilding('cabin', cx, cz, W, D, scene);
    const o = b.group.position;
    const up = cloneHide(siding, b);
    boxMesh(W + 0.3, 0.25, D + 0.3, plank, 0, 0.05, 0, b.group, o);
    const segs: [number, number, number, number, Opening[]][] = [
      [-W / 2, D / 2, W / 2, D / 2, [{ at: 1.0, w: 1.0 }, { at: 3.3, w: 1.1, door: true }, { at: 7.4, w: 1.0 }]],
      [-W / 2, -D / 2, W / 2, -D / 2, [{ at: 2.2, w: 1.0 }, { at: 6.8, w: 1.0 }]],
      [-W / 2, -D / 2, -W / 2, D / 2, [{ at: 3.5, w: 1.0 }]],
      [W / 2, -D / 2, W / 2, D / 2, [{ at: 2.0, w: 1.0 }]],
      [1.5, -D / 2, 1.5, D / 2, [{ at: 4.6, w: 1.0, door: true }]],
    ];
    const outN = [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0), undefined];
    segs.forEach((sg, i) => wall(b, sg[0], sg[1], sg[2], sg[3], sg[4], siding, up, H, o, outN[i]));
    wallCols(b, cx, cz, segs);
    gableRoof(b, W, D, H, 0.55, cloneHide(roofMat, b), up, o);
    // chimney
    boxMesh(0.8, 2.6, 0.8, cloneHide(stone, b), -3.2, H + 0.9, -1.4, b.group, o);
    addSpot({ x: cx - 3.2, z: cz - 1.4, y: o.y + H + 2.4, kind: 'chimney' });
    furniture(b, o, plank, [['stove', -3.4, -2.6], ['table', -1.6, -0.4], ['shelf', -0.2, -3.1], ['bed', 3.4, -2.0], ['crate', 3.6, 2.3], ['crate', -4.0, 2.5]]);
    // porch + woodpile
    boxMesh(W, 0.2, 1.8, plank, 0, 0.05, D / 2 + 0.95, b.group, o);
    const logMat = addSnowCover(pbr('bark014', 1, { tint: 0x9a8a70 }), 0.6);
    for (let i = 0; i < 9; i++) {
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.4, 8), logMat);
      lg.rotation.z = Math.PI / 2;
      lg.position.set(W / 2 + 0.9, 0.18 + Math.floor(i / 3) * 0.3, -1 + (i % 3) * 0.34 + (Math.floor(i / 3) % 2) * 0.17);
      lg.castShadow = true;
      b.group.add(lg);
    }
    addBox(cx + W / 2 + 0.9, cz - 0.6, 1.5, 1.2);
    addSpot({ x: cx + 1.5, z: cz + D / 2 + 3.5, y: o.y, kind: 'campfire' });
  }
  // ---- hunter shack ----
  {
    const { x: cx, z: cz } = POI.shack;
    const W = 5.5, D = 4.5, H = 2.5;
    const b = newBuilding('shack', cx, cz, W, D, scene);
    const o = b.group.position;
    const up = cloneHide(siding, b);
    boxMesh(W + 0.3, 0.25, D + 0.3, plank, 0, 0.05, 0, b.group, o);
    const segs: [number, number, number, number, Opening[]][] = [
      [-W / 2, D / 2, W / 2, D / 2, [{ at: 1.3, w: 1.1, door: true }, { at: 4.0, w: 0.9 }]],
      [-W / 2, -D / 2, W / 2, -D / 2, []],
      [-W / 2, -D / 2, -W / 2, D / 2, [{ at: 2.2, w: 0.9 }]],
      [W / 2, -D / 2, W / 2, D / 2, [{ at: 2.2, w: 0.9 }]],
    ];
    const outN = [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0)];
    segs.forEach((sg, i) => wall(b, sg[0], sg[1], sg[2], sg[3], sg[4], siding, up, H, o, outN[i]));
    wallCols(b, cx, cz, segs);
    gableRoof(b, W, D, H, 0.5, cloneHide(roofMat, b), up, o);
    furniture(b, o, plank, [['bed', 1.9, -1.0], ['table', -1.2, -1.4], ['crate', -2.0, 1.4], ['crate', 2.0, 1.5]]);
    // drying rack outside
    for (const dx of [-1.2, 1.2]) boxMesh(0.1, 2, 0.1, plank, dx + 4.5, 1, 1, b.group, o);
    boxMesh(2.6, 0.08, 0.08, plank, 4.5, 1.9, 1, b.group, o);
    addBox(cx + 4.5, cz + 1, 2.6, 0.4);
  }
  // ---- small abandoned huts scattered across the valley ----
  HUTS.forEach((hu, n) => {
    const { x: cx, z: cz, w: W, d: D } = hu;
    const H = 2.3;
    const b = newBuilding('hut', cx, cz, W, D, scene, 0.8, 'Baracca ' + (n + 1));
    const o = b.group.position;
    const up = cloneHide(siding, b);
    boxMesh(W + 0.3, 0.25, D + 0.3, plank, 0, 0.05, 0, b.group, o);
    // the door faces a different side on each hut
    const side = n % 4;
    const door = (len: number): Opening[] => [{ at: len * 0.35, w: 1.0, door: true }];
    const win = (len: number): Opening[] => (n % 2 ? [{ at: len * 0.6, w: 0.8 }] : []);
    const segs: [number, number, number, number, Opening[]][] = [
      [-W / 2, D / 2, W / 2, D / 2, side === 0 ? door(W) : win(W)],
      [-W / 2, -D / 2, W / 2, -D / 2, side === 1 ? door(W) : []],
      [-W / 2, -D / 2, -W / 2, D / 2, side === 2 ? door(D) : win(D)],
      [W / 2, -D / 2, W / 2, D / 2, side === 3 ? door(D) : []],
    ];
    const outN = [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0)];
    segs.forEach((sg, i) => wall(b, sg[0], sg[1], sg[2], sg[3], sg[4], siding, up, H, o, outN[i]));
    wallCols(b, cx, cz, segs);
    gableRoof(b, W, D, H, 0.45, cloneHide(roofMat, b), up, o);
    const cx2 = side === 3 ? -W / 2 + 0.8 : W / 2 - 0.8;
    furniture(b, o, plank, n % 3 === 0 ? [['crate', cx2, -D / 2 + 0.7], ['table', 0, 0.2]] : [['crate', cx2, D / 2 - 0.7], ['bed', -W / 2 + 1.1, -0.4]]);
  });
  // ---- mine (rock tunnel) ----
  {
    const { x: cx, z: cz } = POI.mine;
    const W = 9, D = 24, H = 3.6;
    const b = newBuilding('mine', cx, cz - 4, W, D, scene, 0.95);
    const o = b.group.position;
    const rockUp = cloneHide(rockM, b);
    const timber = pbr('planks025c', 0.5, { tint: 0x6a5440, metal: 0 });
    boxMesh(W, 0.2, D, rockM, 0, -0.05, 0, b.group, o);
    // thick walls
    const segs: [number, number, number, number, Opening[]][] = [
      [-W / 2, D / 2, W / 2, D / 2, [{ at: 4.5, w: 3.2, door: true }]],
      [-W / 2, -D / 2, W / 2, -D / 2, []],
      [-W / 2, -D / 2, -W / 2, D / 2, []],
      [W / 2, -D / 2, W / 2, D / 2, []],
      [-W / 2, 0, -0.5, 0, []],
      [2.2, 0, W / 2, 0, []],
    ];
    for (const [ax, az, bx, bz, ops] of segs) {
      const alongX = az === bz;
      // build as thick rock pieces
      const len = alongX ? Math.abs(bx - ax) : Math.abs(bz - az);
      const s0 = alongX ? Math.min(ax, bx) : Math.min(az, bz);
      const holes = ops.map((op) => ({ a: op.at - op.w / 2, b: op.at + op.w / 2 }));
      let cur = 0;
      const pieces: [number, number][] = [];
      for (const h of holes) { pieces.push([cur, h.a]); cur = h.b; }
      pieces.push([cur, len]);
      for (const [a, bb] of pieces) {
        if (bb - a < 0.05) continue;
        const c = s0 + (a + bb) / 2;
        const T = 1.4;
        if (alongX) { boxMesh(bb - a, 1.0, T, rockM, c, 0.5, az, b.group, o); boxMesh(bb - a, H - 1.0, T, rockUp, c, (H + 1.0) / 2, az, b.group, o); addBox(cx + c, o.z + az, bb - a, T); }
        else { boxMesh(T, 1.0, bb - a, rockM, ax, 0.5, c, b.group, o); boxMesh(T, H - 1.0, bb - a, rockUp, ax, (H + 1.0) / 2, c, b.group, o); addBox(cx + ax, o.z + c, T, bb - a); }
      }
    }
    // roof slab covered in snow
    boxMesh(W + 2.4, 1.2, D + 2.4, cloneHide(rockM, b), 0, H + 0.55, 0, b.group, o);
    // timber supports + rails
    for (let z = D / 2 - 2; z > -D / 2 + 1; z -= 3.2) {
      boxMesh(0.25, H, 0.25, timber, -W / 2 + 0.85, H / 2, z, b.group, o);
      boxMesh(0.25, H, 0.25, timber, W / 2 - 0.85, H / 2, z, b.group, o);
      boxMesh(W - 1.4, 0.25, 0.3, cloneHide(timber, b), 0, H - 0.1, z, b.group, o);
      b.lights.push(new THREE.Vector3(cx - W / 2 + 1.1, o.y + 2.0, o.z + z));
    }
    const rail = new THREE.MeshStandardMaterial({ color: 0x5a4a40, metalness: 0.9, roughness: 0.45 });
    for (const dx of [-0.5, 0.5]) boxMesh(0.07, 0.07, D + 6, rail, dx + 1, 0.12, 3, b.group, o);
    // headframe tower outside entrance
    const tw = new THREE.Group(); tw.position.set(6.5, 0, D / 2 + 3); b.group.add(tw);
    const two = new THREE.Vector3().copy(o).add(tw.position);
    for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) boxMesh(0.25, 9, 0.25, timber, x * 0.7, 4.5, z * 0.7, tw, two);
    for (let yy = 1.5; yy < 9; yy += 2.2) { boxMesh(2.2, 0.15, 0.15, timber, 0, yy, -0.84, tw, two); boxMesh(2.2, 0.15, 0.15, timber, 0, yy, 0.84, tw, two); boxMesh(0.15, 0.15, 2.2, timber, -0.84, yy, 0, tw, two); boxMesh(0.15, 0.15, 2.2, timber, 0.84, yy, 0, tw, two); }
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 6, 20), rail); wheel.position.set(0, 9.2, 0); tw.add(wheel);
    addBox(cx + 6.5, o.z + D / 2 + 3, 2, 2);
    b.lights.push(new THREE.Vector3(cx + 2.5, o.y + 2.6, o.z + D / 2 + 1.2), new THREE.Vector3(cx - 2.5, o.y + 2.6, o.z + D / 2 + 1.2));
    furniture(b, o, timber, [['crate', -3, -10], ['crate', 3, -9], ['crate', -3, 9.5], ['crate', 3.2, 3]]);
    // boulders around
    const rg = rockGeo(9);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, rr = 9 + R() * 4;
      const x = Math.cos(a) * (W / 2 + 3 + R() * 2), z = Math.sin(a) * (D / 2 + 2 + R() * 2);
      if (z > D / 2 - 1 && Math.abs(x) < 4) continue;
      const m = new THREE.Mesh(rg, rockM);
      const sc = 2 + R() * 2.5; m.scale.set(sc, sc * 1.3, sc);
      m.position.set(x, 0.5, z); m.rotation.y = R() * 6; m.castShadow = true; m.receiveShadow = true;
      b.group.add(m);
      addCircle(o.x + x, o.z + z, sc * 0.8);
      void rr;
    }
  }
  // ---- bear cave ----
  {
    const { x: cx, z: cz } = POI.cave;
    const b = newBuilding('cave', cx, cz, 11, 11, scene, 0.9);
    const o = b.group.position;
    const rg = rockGeo(21), rg2 = rockGeo(22);
    const rockUp = cloneHide(rockM, b);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      if (Math.abs(a - 0) < 0.45 || Math.abs(a - Math.PI * 2) < 0.45) continue; // opening east
      const x = Math.cos(a) * 6.2, z = Math.sin(a) * 6.2;
      const low = new THREE.Mesh(rg, rockM); low.scale.set(2.4, 1.6, 2.4); low.position.set(x, 0.6, z); low.castShadow = true; low.receiveShadow = true; b.group.add(low);
      const hi = new THREE.Mesh(rg2, rockUp); hi.scale.set(2.3, 2.2, 2.3); hi.position.set(x * 0.95, 2.6, z * 0.95); hi.castShadow = true; b.group.add(hi);
      addCircle(o.x + x, o.z + z, 2.0);
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(7.8, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), rockUp);
    dome.scale.set(1, 0.55, 1); dome.position.y = 2.6; dome.castShadow = true; b.group.add(dome);
    boxMesh(11, 0.2, 11, rockM, 0, -0.05, 0, b.group, o);
    addSpot({ x: cx - 2, z: cz + 1, y: o.y, kind: 'crate:cave' });
    addSpot({ x: cx - 1, z: cz - 1, y: o.y, kind: 'bearden' });
  }
  // ---- raider camp ----
  {
    const { x: cx, z: cz } = POI.camp;
    const y = heightAt(cx, cz);
    const canvas = addSnowCover(new THREE.MeshStandardMaterial({ color: 0x5c5546, roughness: 1, side: THREE.DoubleSide }), 0.7);
    const shape = new THREE.Shape(); shape.moveTo(-1.6, 0); shape.lineTo(1.6, 0); shape.lineTo(0, 2.0); shape.closePath();
    const tg = new THREE.ExtrudeGeometry(shape, { depth: 3.2, bevelEnabled: false }); tg.translate(0, 0, -1.6);
    const tents = [[-5, -3, 0.4], [4, -5, -0.6], [-1, 5, 1.7]];
    tents.forEach((tn, i) => {
      const tx = tn[0], tz = tn[1], rot = tn[2];
      const g = new THREE.Group();
      g.position.set(cx + tx, y, cz + tz);
      g.rotation.y = rot;
      scene.add(g);
      const m = new THREE.Mesh(tg, canvas); m.castShadow = true; m.receiveShadow = true; g.add(m);
      beginSite('tent:' + (i + 1), 'Tenda ' + (i + 1), g);
      addCircle(cx + tx, cz + tz, 1.7);
      closeSite();
    });
    addSpot({ x: cx, z: cz, y, kind: 'campfire:raider' });
    addSpot({ x: cx + 3, z: cz + 2.5, y, kind: 'crate:camp' });
    addSpot({ x: cx - 3.5, z: cz + 1.5, y, kind: 'crate:camp' });
    addSpot({ x: cx - 1, z: cz - 6, y, kind: 'crate:camp' });
    const logMat = addSnowCover(pbr('bark014', 1, { tint: 0x9a8a70 }), 0.5);
    const logsG = new THREE.Group(); logsG.position.set(cx, y, cz); scene.add(logsG);
    beginSite('camp:logs', 'Legna del campo', logsG);
    for (const [lx, lz, r] of [[2.2, 0, 0], [-2.2, 0.3, 0.2], [0, -2.3, 1.5]]) {
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.8, 8), logMat);
      lg.rotation.set(0, r, Math.PI / 2); lg.position.set(lx, 0.2, lz); lg.castShadow = true; logsG.add(lg);
    }
    closeSite();
    const barrel = addSnowCover(new THREE.MeshStandardMaterial({ color: 0x4a3a2c, metalness: 0.7, roughness: 0.6 }), 0.7);
    const barrels = new THREE.Group(); barrels.position.set(cx, y, cz); scene.add(barrels);
    beginSite('camp:barrels', 'Botti del campo', barrels);
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.95, 12), barrel);
      m.position.set(6 + i * 0.75, 0.47, 3); m.castShadow = true; barrels.add(m);
    }
    addBox(cx + 6.75, cz + 3, 2.4, 0.8);
    closeSite();
  }
  applySiteEdits();
  void tex;
}
