// Explorable buildings: one mesh, no split roof. A triangle collider (doors stay open)
// and a cutaway shader that drops the roof and the wall facing the camera.
// Every GLB the creator hands over and calls a building goes in BUILDING_LIB
// (group Hangar, Warehouse or Case), file under assets/models/buildings/.
// Placement always sets explorable: same trimesh collision and the same roof/front-wall cutaway. No box collider.
import * as THREE from 'three';
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh';
import type { Prop } from './custom';
import { props } from './custom';

const _geo = THREE.BufferGeometry.prototype as THREE.BufferGeometry & {
  computeBoundsTree?: typeof computeBoundsTree;
  disposeBoundsTree?: typeof disposeBoundsTree;
};
if (!_geo.computeBoundsTree) {
  _geo.computeBoundsTree = computeBoundsTree;
  _geo.disposeBoundsTree = disposeBoundsTree;
  THREE.Mesh.prototype.raycast = acceleratedRaycast;
}

export const BUILDING_LIB: { id: string; name: string; file: string; group: 'Hangar' | 'Warehouse' | 'Case'; height: number }[] = [
  { id: 'bldg_hangar', name: 'Hangar', file: 'assets/models/buildings/hangar.glb', group: 'Hangar', height: 6 },
  { id: 'bldg_hangar_bianco', name: 'Hangar bianco', file: 'assets/models/buildings/hangar_bianco.glb', group: 'Hangar', height: 6 },
];
export const BUILDING_GROUPS = ['Hangar', 'Warehouse', 'Case'] as const;

export let editorInterior = false;
export const cutCam = new THREE.Vector3();

interface CutU {
  uPlayerPos: { value: THREE.Vector3 };
  uCameraPos: { value: THREE.Vector3 };
  uCutHeight: { value: number };
  uIsInside: { value: number };
  uEditorCut: { value: number };
  uGhost: { value: number };
}
interface TriMesh {
  pos: Float32Array;
  n: number;
  min: Float32Array; max: Float32Array;
  left: Int32Array; right: Int32Array;
  start: Int32Array; count: Int32Array;
  nn: number;
}
const meshOf = new WeakMap<Prop, TriMesh>();
const cutOf = new WeakMap<Prop, CutU>();
const matsOf = new WeakMap<Prop, THREE.Material[]>();
const bvhCache = new Map<string, TriMesh>();
/** 1 while the player is inside or next to an explorable building: the camera pulls in */
export let buildingZoom = false;

const _inv = new THREE.Matrix4();
const _wm = new THREE.Matrix4();
const _lp = new THREE.Vector3();
const _wp = new THREE.Vector3();
const _n = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _box = new THREE.Box3();
const _c0 = new THREE.Vector3();
const _c1 = new THREE.Vector3();

function cutUniforms(): CutU {
  return {
    uPlayerPos: { value: new THREE.Vector3() },
    uCameraPos: { value: new THREE.Vector3() },
    uCutHeight: { value: 0 },
    uIsInside: { value: 0 },
    uEditorCut: { value: 0 },
    uGhost: { value: 0 },
  };
}

function installCut(mat: THREE.Material, u: CutU) {
  const m = mat as THREE.MeshStandardMaterial;
  if ((m.userData as { bcut?: boolean }).bcut) return;
  (m.userData as { bcut?: boolean }).bcut = true;
  const prev = m.onBeforeCompile;
  const prevKey = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    shader.uniforms.uPlayerPos = u.uPlayerPos;
    shader.uniforms.uCameraPos = u.uCameraPos;
    shader.uniforms.uCutHeight = u.uCutHeight;
    shader.uniforms.uIsInside = u.uIsInside;
    shader.uniforms.uEditorCut = u.uEditorCut;
    shader.uniforms.uGhost = u.uGhost;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCutW;\nvarying vec3 vCutN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCutW = (modelMatrix * vec4(position, 1.0)).xyz;\nvCutN = normalize(mat3(modelMatrix) * normal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vCutW; varying vec3 vCutN;
uniform vec3 uPlayerPos; uniform vec3 uCameraPos; uniform float uCutHeight; uniform float uIsInside; uniform float uEditorCut; uniform float uGhost;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (uIsInside > 0.5 && vCutW.y > uCutHeight) {
  if (uEditorCut > 0.5) discard;
  vec2 toCam = uCameraPos.xz - uPlayerPos.xz;
  vec2 toF = vCutW.xz - uPlayerPos.xz;
  float cam2 = max(dot(toCam, toCam), 1e-4);
  float facing = dot(normalize(toF + vec2(1e-4)), normalize(toCam + vec2(1e-4)));
  if (vCutN.y > 0.35 || (facing > 0.2 && dot(toF, toCam) < cam2)) discard;
}`);
  };
  m.customProgramCacheKey = () => (prevKey ? prevKey() : '') + '|bcut3';
  m.needsUpdate = true;
}

/** local bounds of the centred model (base on y = 0), in world space */
export function buildingBox(pr: Prop, out = _box) {
  const sx = pr.size.x, sy = pr.size.y, sz = pr.size.z;
  _c0.set(-sx * 0.5, 0, -sz * 0.5);
  _c1.set(sx * 0.5, sy, sz * 0.5);
  pr.obj.updateMatrixWorld(true);
  return out.set(_c0, _c1).applyMatrix4(pr.obj.matrixWorld);
}

const worldBoxes = new WeakMap<Prop, THREE.Box3>();
function worldBox(pr: Prop) {
  let b = worldBoxes.get(pr);
  if (!b) { b = new THREE.Box3(); worldBoxes.set(pr, b); buildingBox(pr, b); }
  return b;
}
function inExpanded(pr: Prop, x: number, y: number, z: number, pad: number) {
  const b = worldBox(pr);
  return x >= b.min.x - pad && x <= b.max.x + pad && y >= b.min.y - pad && y <= b.max.y + pad && z >= b.min.z - pad && z <= b.max.z + pad;
}

function insideBox(pr: Prop, x: number, y: number, z: number) {
  const b = worldBox(pr);
  return x > b.min.x + 0.2 && x < b.max.x - 0.2 && z > b.min.z + 0.2 && z < b.max.z - 0.2 && y > b.min.y - 0.35 && y < b.max.y - 0.15;
}
function deepInside(pr: Prop, x: number, y: number, z: number) {
  const b = worldBox(pr);
  return x > b.min.x + 0.8 && x < b.max.x - 0.8 && z > b.min.z + 0.8 && z < b.max.z - 0.8 && y > b.min.y - 0.35 && y < b.max.y - 0.15;
}

const slideH = new WeakMap<Prop, number>();
const leaveHold = new WeakMap<Prop, number>();

export function refreshBuildingCut(pr: Prop) {
  if (pr.place.explorable) syncCut(pr, 0, 0, 0);
  syncBuildingCollision();
}
export function setEditorInterior(on: boolean) {
  editorInterior = on;
  for (const pr of props) if (pr.place.explorable) syncCut(pr, 0, 0, 0);
}

function syncCut(pr: Prop, x: number, y: number, z: number, dt = 0, inside = false) {
  const u = cutOf.get(pr); if (!u) return;
  u.uGhost.value = 0;
  u.uPlayerPos.value.set(x, y, z);
  u.uCameraPos.value.copy(cutCam);
  if (editorInterior) {
    u.uIsInside.value = 1;
    u.uEditorCut.value = 1;
    u.uCutHeight.value = pr.obj.position.y + 1.8;
    slideH.set(pr, pr.obj.position.y + 1.8);
    return;
  }
  const top = worldBox(pr).max.y + 0.6;
  const open = y + 1.7;
  const target = inside ? open : top;
  let h = slideH.get(pr);
  if (h === undefined || dt <= 0) h = target;
  else h += (target - h) * (1 - Math.exp(-dt * 9));
  slideH.set(pr, h);
  const cut = inside || h < top - 0.2;
  u.uIsInside.value = cut ? 1 : 0;
  u.uEditorCut.value = 0;
  u.uCutHeight.value = h;
}

let roofAcc = 0;
const roofMem = new WeakMap<Prop, boolean>();

export function updateBuildingCuts(x: number, y: number, z: number, dt = 0) {
  roofAcc += Math.max(0, dt);
  const probe = roofAcc >= 0.1;
  if (probe) roofAcc = 0;
  buildingZoom = false;
  for (const pr of props) if (pr.place.explorable) {
    const near = inExpanded(pr, x, y, z, 1.5);
    let roof = false;
    if (near && (probe || !roofMem.has(pr))) {
      roof = roofAbove(pr, x, y, z);
      roofMem.set(pr, roof);
    } else if (near) roof = roofMem.get(pr) ?? false;
    const inside = stayInside(pr, x, y, z, dt, roof);
    syncCut(pr, x, y, z, dt, inside);
    if (inside) buildingZoom = true;
  }
}

export function explorableHere(x: number, y: number, z: number): Prop | null {
  for (const pr of props) if (pr.place.explorable && insideBox(pr, x, y, z)) return pr;
  return null;
}

function bakeTris(root: THREE.Object3D): Float32Array {
  root.updateMatrixWorld(true);
  let count = 0;
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry?.attributes.position) return;
    count += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3;
  });
  const cell = count > 200000 ? 0.28 : count > 50000 ? 0.14 : 0;
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const v = new THREE.Vector3();
  const tmp = new Float32Array(9);
  const keep = new Map<string, { a: number; f: Float32Array }>();
  const push = (ia: number, ib: number, ic: number, pos: THREE.BufferAttribute, mw: THREE.Matrix4) => {
    v.fromBufferAttribute(pos, ia).applyMatrix4(mw); tmp[0] = v.x; tmp[1] = v.y; tmp[2] = v.z;
    v.fromBufferAttribute(pos, ib).applyMatrix4(mw); tmp[3] = v.x; tmp[4] = v.y; tmp[5] = v.z;
    v.fromBufferAttribute(pos, ic).applyMatrix4(mw); tmp[6] = v.x; tmp[7] = v.y; tmp[8] = v.z;
    const ax = tmp[3] - tmp[0], ay = tmp[4] - tmp[1], az = tmp[5] - tmp[2];
    const bx = tmp[6] - tmp[0], by = tmp[7] - tmp[1], bz = tmp[8] - tmp[2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const area = nx * nx + ny * ny + nz * nz;
    if (area < 1e-8) return;
    if (!cell) {
      const f = new Float32Array(9); f.set(tmp);
      keep.set(String(keep.size), { a: area, f });
      return;
    }
    const mx = (tmp[0] + tmp[3] + tmp[6]) / 3, my = (tmp[1] + tmp[4] + tmp[7]) / 3, mz = (tmp[2] + tmp[5] + tmp[8]) / 3;
    const dir = Math.abs(ny) >= Math.abs(nx) && Math.abs(ny) >= Math.abs(nz) ? (ny >= 0 ? 0 : 1) : Math.abs(nx) >= Math.abs(nz) ? (nx >= 0 ? 2 : 3) : (nz >= 0 ? 4 : 5);
    const key = `${Math.round(mx / cell)},${Math.round(my / cell)},${Math.round(mz / cell)},${dir}`;
    const prev = keep.get(key);
    if (prev && prev.a >= area) return;
    const f = prev?.f ?? new Float32Array(9);
    f.set(tmp);
    keep.set(key, { a: area, f });
  };
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry?.attributes.position) return;
    const pos = m.geometry.attributes.position as THREE.BufferAttribute;
    const index = m.geometry.index;
    const mw = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    if (index) for (let i = 0; i < index.count; i += 3) push(index.getX(i), index.getX(i + 1), index.getX(i + 2), pos, mw);
    else for (let i = 0; i < pos.count; i += 3) push(i, i + 1, i + 2, pos, mw);
  });
  const out = new Float32Array(keep.size * 9);
  let k = 0;
  for (const v of keep.values()) { out.set(v.f, k); k += 9; }
  return out;
}

function buildBvh(pos: Float32Array): TriMesh {
  const n = pos.length / 9;
  const idx = new Uint32Array(n);
  for (let i = 0; i < n; i++) idx[i] = i;
  const cap = n * 2 + 2;
  const min = new Float32Array(cap * 3), max = new Float32Array(cap * 3);
  const left = new Int32Array(cap), right = new Int32Array(cap), start = new Int32Array(cap), count = new Int32Array(cap);
  let nn = 0;
  const cen = (t: number, a: number) => (pos[t * 9 + a] + pos[t * 9 + 3 + a] + pos[t * 9 + 6 + a]) / 3;
  const bounds = (s: number, c: number, node: number) => {
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < c; i++) {
      const t = idx[s + i] * 9;
      for (let k = 0; k < 9; k += 3) {
        const x = pos[t + k], y = pos[t + k + 1], z = pos[t + k + 2];
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
    }
    min[node * 3] = x0; min[node * 3 + 1] = y0; min[node * 3 + 2] = z0;
    max[node * 3] = x1; max[node * 3 + 1] = y1; max[node * 3 + 2] = z1;
  };
  const rec = (s: number, c: number, depth: number): number => {
    const node = nn++;
    bounds(s, c, node);
    if (c <= 8 || depth > 20) { start[node] = s; count[node] = c; left[node] = right[node] = -1; return node; }
    const ax = max[node * 3] - min[node * 3], ay = max[node * 3 + 1] - min[node * 3 + 1], az = max[node * 3 + 2] - min[node * 3 + 2];
    const axis = ax >= ay && ax >= az ? 0 : ay >= az ? 1 : 2;
    const slice = Array.from(idx.subarray(s, s + c));
    slice.sort((a, b) => cen(a, axis) - cen(b, axis));
    idx.set(slice, s);
    const mid = c >> 1;
    count[node] = 0; start[node] = 0;
    left[node] = rec(s, mid, depth + 1);
    right[node] = rec(s + mid, c - mid, depth + 1);
    return node;
  };
  rec(0, n, 0);
  const mesh: TriMesh = { pos, n, min, max, left, right, start, count, nn };
  (mesh as TriMesh & { idx: Uint32Array }).idx = idx;
  return mesh;
}

function triIndex(mesh: TriMesh) { return (mesh as TriMesh & { idx: Uint32Array }).idx; }

function ensureMesh(pr: Prop): TriMesh | null {
  let m = meshOf.get(pr);
  if (m) return m;
  const key = pr.def.id + '|' + pr.def.opts.height;
  const hit = bvhCache.get(key);
  if (hit) { meshOf.set(pr, hit); return hit; }
  const pos = bakeTris(pr.obj);
  if (pos.length < 9) return null;
  m = buildBvh(pos);
  bvhCache.set(key, m);
  meshOf.set(pr, m);
  return m;
}

/** clone materials and build the triangle collider. Safe to call again. */
export function attachExplorable(pr: Prop) {
  pr.place.explorable = true;
  let u = cutOf.get(pr);
  if (!u) { u = cutUniforms(); cutOf.set(pr, u); }
  const mats: THREE.Material[] = [];
  pr.obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const next = list.map((mat) => {
      if ((mat.userData as { bcut?: boolean }).bcut) { installCut(mat, u!); mats.push(mat); return mat; }
      const c = mat.clone();
      c.transparent = true;
      c.depthWrite = true;
      installCut(c, u!);
      mats.push(c);
      return c;
    });
    mesh.material = Array.isArray(mesh.material) ? next : next[0];
  });
  matsOf.set(pr, mats);
  ensureMesh(pr);
  if (editorInterior) syncCut(pr, 0, 0, 0);
  syncBuildingCollision();
}

export function detachExplorable(pr: Prop) {
  pr.place.explorable = false;
  const u = cutOf.get(pr);
  if (u) { u.uIsInside.value = 0; u.uEditorCut.value = 0; }
  syncBuildingCollision();
}

function toLocal(pr: Prop, x: number, y: number, z: number) {
  pr.obj.updateMatrixWorld();
  _inv.copy(pr.obj.matrixWorld).invert();
  return _lp.set(x, y, z).applyMatrix4(_inv);
}

function sphereHitNode(mesh: TriMesh, node: number, x: number, y: number, z: number, r: number) {
  const i = node * 3;
  const qx = Math.max(mesh.min[i], Math.min(x, mesh.max[i]));
  const qy = Math.max(mesh.min[i + 1], Math.min(y, mesh.max[i + 1]));
  const qz = Math.max(mesh.min[i + 2], Math.min(z, mesh.max[i + 2]));
  return (x - qx) ** 2 + (y - qy) ** 2 + (z - qz) ** 2 <= r * r;
}

function closestOnTri(px: number, py: number, pz: number, pos: Float32Array, t: number) {
  const i = t * 9;
  const ax = pos[i], ay = pos[i + 1], az = pos[i + 2];
  const bx = pos[i + 3], by = pos[i + 4], bz = pos[i + 5];
  const cx = pos[i + 6], cy = pos[i + 7], cz = pos[i + 8];
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const acx = cx - ax, acy = cy - ay, acz = cz - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return { x: ax, y: ay, z: az };
  const bpx = px - bx, bpy = py - by, bpz = pz - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return { x: bx, y: by, z: bz };
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return { x: ax + abx * v, y: ay + aby * v, z: az + abz * v }; }
  const cpx = px - cx, cpy = py - cy, cpz = pz - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return { x: cx, y: cy, z: cz };
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return { x: ax + acx * w, y: ay + acy * w, z: az + acz * w }; }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
    return { x: bx + (cx - bx) * w, y: by + (cy - by) * w, z: bz + (cz - bz) * w };
  }
  const den = 1 / (va + vb + vc);
  const v = vb * den, w = vc * den;
  return { x: ax + abx * v + acx * w, y: ay + aby * v + acy * w, z: az + abz * v + acz * w };
}

/** push a walking circle out of walls. Floors are ignored here. */
export function pushBuildings(p: { x: number; z: number }, r: number, feet: number) {
  for (const pr of props) {
    if (!pr.place.explorable) continue;
    const mesh = meshOf.get(pr) ?? ensureMesh(pr);
    if (!mesh) continue;
    const b = buildingBox(pr);
    if (p.x < b.min.x - r || p.x > b.max.x + r || p.z < b.min.z - r || p.z > b.max.z + r) continue;
    const idx = triIndex(mesh);
    const sc = Math.max(0.2, (Math.abs(pr.obj.scale.x) + Math.abs(pr.obj.scale.y) + Math.abs(pr.obj.scale.z)) / 3);
    const lr = r / sc;
    for (let pass = 0; pass < 3; pass++) {
      for (const hy of [0.4, 1.0, 1.55]) {
        const lp = toLocal(pr, p.x, feet + hy, p.z);
        const stack = [0];
        while (stack.length) {
          const node = stack.pop()!;
          if (!sphereHitNode(mesh, node, lp.x, lp.y, lp.z, lr)) continue;
          if (mesh.count[node] > 0) {
            for (let k = 0; k < mesh.count[node]; k++) {
              const t = idx[mesh.start[node] + k];
              const q = closestOnTri(lp.x, lp.y, lp.z, mesh.pos, t);
              const dx = lp.x - q.x, dy = lp.y - q.y, dz = lp.z - q.z;
              const d2 = dx * dx + dy * dy + dz * dz;
              if (d2 >= lr * lr || d2 < 1e-8) continue;
              const horiz = Math.hypot(dx, dz);
              if (horiz < 0.05 && Math.abs(dy) > horiz) continue;
              const d = Math.sqrt(d2);
              const push = (lr - d) * sc;
              const nx = dx / d, nz = dz / d;
              _n.set(nx, 0, nz).transformDirection(pr.obj.matrixWorld);
              const h = Math.hypot(_n.x, _n.z) || 1;
              p.x += (_n.x / h) * push; p.z += (_n.z / h) * push;
              toLocal(pr, p.x, feet + hy, p.z);
            }
          } else {
            if (mesh.left[node] >= 0) stack.push(mesh.left[node]);
            if (mesh.right[node] >= 0) stack.push(mesh.right[node]);
          }
        }
      }
    }
  }
}

function rayTri(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, pos: Float32Array, t: number): number | null {
  const i = t * 9;
  const ax = pos[i], ay = pos[i + 1], az = pos[i + 2];
  const e1x = pos[i + 3] - ax, e1y = pos[i + 4] - ay, e1z = pos[i + 5] - az;
  const e2x = pos[i + 6] - ax, e2y = pos[i + 7] - ay, e2z = pos[i + 8] - az;
  const pvx = dy * e2z - dz * e2y, pvy = dz * e2x - dx * e2z, pvz = dx * e2y - dy * e2x;
  const det = e1x * pvx + e1y * pvy + e1z * pvz;
  if (det > -1e-7 && det < 1e-7) return null;
  const inv = 1 / det;
  const tx = ox - ax, ty = oy - ay, tz = oz - az;
  const u = (tx * pvx + ty * pvy + tz * pvz) * inv;
  if (u < 0 || u > 1) return null;
  const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
  const v = (dx * qx + dy * qy + dz * qz) * inv;
  if (v < 0 || u + v > 1) return null;
  const dist = (e2x * qx + e2y * qy + e2z * qz) * inv;
  if (dist < 0) return null;
  const ny = e1z * e2x - e1x * e2z;
  const nx = e1y * e2z - e1z * e2y, nz = e1x * e2y - e1y * e2x;
  _n.set(nx, ny, nz).transformDirection(_wm);
  if (_n.y < 0.55) return null;
  return dist;
}

function rayHitsNode(mesh: TriMesh, node: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number) {
  const i = node * 3;
  let t0 = 0, t1 = max;
  const slab = (mn: number, mx: number, o: number, d: number) => {
    if (Math.abs(d) < 1e-8) return o >= mn && o <= mx;
    let ta = (mn - o) / d, tb = (mx - o) / d;
    if (ta > tb) { const s = ta; ta = tb; tb = s; }
    if (ta > t0) t0 = ta;
    if (tb < t1) t1 = tb;
    return t0 <= t1;
  };
  return slab(mesh.min[i], mesh.max[i], ox, dx)
    && slab(mesh.min[i + 1], mesh.max[i + 1], oy, dy)
    && slab(mesh.min[i + 2], mesh.max[i + 2], oz, dz)
    && t1 >= 0;
}

/** world Y of the floor under a point, or null. Only hits within a step of the feet. */
export function buildingFloor(x: number, z: number, feet: number): number | null {
  let best: number | null = null;
  for (const pr of props) {
    if (!pr.place.explorable) continue;
    const mesh = meshOf.get(pr) ?? ensureMesh(pr); if (!mesh) continue;
    const b = buildingBox(pr);
    if (x < b.min.x || x > b.max.x || z < b.min.z || z > b.max.z) continue;
    _wm.copy(pr.obj.matrixWorld);
    const lp = toLocal(pr, x, feet + 0.7, z);
    _dir.set(0, -1, 0).transformDirection(_inv);
    const idx = triIndex(mesh);
    const stack = [0];
    while (stack.length) {
      const node = stack.pop()!;
      if (!rayHitsNode(mesh, node, lp.x, lp.y, lp.z, _dir.x, _dir.y, _dir.z, 3)) continue;
      if (mesh.count[node] > 0) {
        for (let k = 0; k < mesh.count[node]; k++) {
          const dist = rayTri(lp.x, lp.y, lp.z, _dir.x, _dir.y, _dir.z, mesh.pos, idx[mesh.start[node] + k]);
          if (dist === null || dist > 2.2) continue;
          _wp.set(lp.x + _dir.x * dist, lp.y + _dir.y * dist, lp.z + _dir.z * dist).applyMatrix4(_wm);
          if (_wp.y > feet + 0.5 || _wp.y < feet - 0.9) continue;
          if (best === null || _wp.y > best) best = _wp.y;
        }
      } else {
        if (mesh.left[node] >= 0) stack.push(mesh.left[node]);
        if (mesh.right[node] >= 0) stack.push(mesh.right[node]);
      }
    }
  }
  return best;
}

/** world meshes of every explorable building. Raycasts for the grounded body read this list. */
export const buildingCollisionMeshes: THREE.Mesh[] = [];
const meshesOf = new WeakMap<Prop, THREE.Mesh[]>();
const _near: THREE.Mesh[] = [];
const _ray = new THREE.Raycaster() as THREE.Raycaster & { firstHitOnly: boolean };
const _ro = new THREE.Vector3();
const _rd = new THREE.Vector3();
const _wn = new THREE.Vector3();
const _roofMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
const _savedMat: (THREE.Material | THREE.Material[])[] = [];

export function syncBuildingCollision() {
  buildingCollisionMeshes.length = 0;
  for (const pr of props) {
    if (!pr.place.explorable || !pr.obj.parent) continue;
    pr.obj.updateMatrixWorld(true);
    let box = worldBoxes.get(pr);
    if (!box) { box = new THREE.Box3(); worldBoxes.set(pr, box); }
    buildingBox(pr, box);
    const list: THREE.Mesh[] = [];
    meshesOf.set(pr, list);
    pr.obj.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry) return;
      const g = mesh.geometry as THREE.BufferGeometry & { boundsTree?: unknown; computeBoundsTree?: () => void };
      if (!g.boundingBox) g.computeBoundingBox();
      if (!g.boundsTree && g.computeBoundsTree) {
        try { g.computeBoundsTree(); } catch { /* plain raycast if the tree cannot be built */ }
      }
      (mesh.userData as { bldgPr?: Prop }).bldgPr = pr;
      list.push(mesh);
      buildingCollisionMeshes.push(mesh);
    });
  }
}

function meshesNear(x: number, y: number, z: number, pad: number) {
  _near.length = 0;
  for (const pr of props) {
    if (!pr.place.explorable || !inExpanded(pr, x, y, z, pad)) continue;
    const list = meshesOf.get(pr);
    if (!list) continue;
    for (let i = 0; i < list.length; i++) _near.push(list[i]);
  }
  return _near;
}

/** true only with a ceiling above the head. Called at most 10 times a second. */
function roofAbove(pr: Prop, x: number, y: number, z: number) {
  const meshes = meshesOf.get(pr);
  if (!meshes || !meshes.length) return false;
  _savedMat.length = 0;
  for (let i = 0; i < meshes.length; i++) {
    _savedMat.push(meshes[i].material);
    meshes[i].material = _roofMat;
  }
  _ro.set(x, y + 0.5, z);
  _rd.set(0, 1, 0);
  _ray.set(_ro, _rd);
  _ray.near = 0;
  _ray.far = 12;
  _ray.firstHitOnly = true;
  const hits = _ray.intersectObjects(meshes, false);
  for (let i = 0; i < meshes.length; i++) meshes[i].material = _savedMat[i];
  return hits.length > 0 && hits[0].point.y >= y + 1.35;
}

function stayInside(pr: Prop, x: number, y: number, z: number, dt: number, roof: boolean) {
  const raw = roof || deepInside(pr, x, y, z);
  if (raw) { leaveHold.set(pr, 0.25); return true; }
  const left = (leaveHold.get(pr) ?? 0) - Math.max(0, dt);
  if (left > 0) { leaveHold.set(pr, left); return true; }
  leaveHold.set(pr, 0);
  return false;
}

/** drop the part of a horizontal step that would enter a wall. Open doors have no triangles, so they stay open. */
export function clipBuildingMove(x: number, y: number, z: number, dx: number, dz: number) {
  const len = Math.hypot(dx, dz);
  if (len < 1e-4 || !buildingCollisionMeshes.length) return { x: dx, z: dz };
  const list = meshesNear(x, y, z, 1.5);
  if (!list.length) return { x: dx, z: dz };
  let vx = dx, vz = dz;
  const base = Math.atan2(dx, dz);
  const angs = [0, 0.698132, -0.698132];
  _ray.firstHitOnly = true;
  _ro.set(x, y + 0.8, z);
  for (let ai = 0; ai < 3; ai++) {
    const ang = base + angs[ai];
    _rd.set(Math.sin(ang), 0, Math.cos(ang));
    _ray.set(_ro, _rd);
    _ray.near = 0;
    _ray.far = 0.55;
    _ray.firstHitOnly = true;
    const hits = _ray.intersectObjects(list, false);
    const hit = hits[0];
    if (!hit?.face) continue;
    _wn.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
    if (Math.abs(_wn.y) > 0.45) continue;
    _wn.y = 0;
    if (_wn.lengthSq() < 1e-6) continue;
    _wn.normalize();
    if (_wn.dot(_rd) > 0) _wn.negate();
    const into = vx * _wn.x + vz * _wn.z;
    if (into < 0) { vx -= _wn.x * into; vz -= _wn.z * into; }
  }
  return { x: vx, z: vz };
}

/** floor / ramp / step under the body, or null. Ignores walls. */
export function buildingWalkY(x: number, y: number, z: number): number | null {
  if (!buildingCollisionMeshes.length) return null;
  const list = meshesNear(x, y, z, 1.5);
  if (!list.length) return null;
  _ro.set(x, y + 1, z);
  _rd.set(0, -1, 0);
  _ray.set(_ro, _rd);
  _ray.near = 0;
  _ray.far = 1.8;
  _ray.firstHitOnly = true;
  const hit = _ray.intersectObjects(list, false)[0];
  if (!hit?.face) return null;
  _wn.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
  if (_wn.y < 0.35) return null;
  if (hit.point.y > y + 0.55) return null;
  return hit.point.y;
}
