// Blood on the snow: drops along the trail of whoever is bleeding and a pool where a body lies.
// One instanced mesh of flat splats; the oldest are reused, and they slowly fade under the falling snow.
import * as THREE from 'three';
import { surfaceY } from './snowlayer';

const MAX = 900;
let mesh: THREE.InstancedMesh | null = null;
let next = 0;
const born = new Float32Array(MAX).fill(-1e9);
const size = new Float32Array(MAX);
const pos = new Float32Array(MAX * 3);
const rot = new Float32Array(MAX);
let now = 0;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

export function initBlood(scene: THREE.Scene) {
  // an irregular splat: a disc with a ragged edge
  const g = new THREE.CircleGeometry(0.5, 14);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 1; i < p.count; i++) { const k = 0.7 + Math.random() * 0.45; p.setXY(i, p.getX(i) * k, p.getY(i) * k); }
  g.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: 0x5a0606, roughness: 0.35, metalness: 0, transparent: true, opacity: 0.88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  mesh = new THREE.InstancedMesh(g, mat, MAX);
  mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.renderOrder = 2;
  scene.add(mesh);
}
function put(i: number, s: number) {
  _p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  _q.setFromAxisAngle(up, rot[i]);
  _s.set(s, 1, s * (0.7 + ((i * 37) % 10) / 30));
  mesh!.setMatrixAt(i, _m.compose(_p, _q, _s));
}
/** a splat of blood on the snow (size in metres) */
export function bloodDrop(x: number, z: number, s = 0.12) {
  if (!mesh) return;
  const i = next; next = (next + 1) % MAX;
  pos[i * 3] = x; pos[i * 3 + 1] = surfaceY(x, z) + 0.015; pos[i * 3 + 2] = z;
  rot[i] = Math.random() * 6.28; size[i] = s; born[i] = now;
  put(i, s);
  mesh.count = Math.max(mesh.count, i + 1);
  mesh.instanceMatrix.needsUpdate = true;
}
/** a wide pool where a body lies, spreading for a few seconds */
const pools: { x: number; z: number; t: number; max: number; i: number }[] = [];
export function bloodPool(x: number, z: number, max = 0.9) {
  if (!mesh) return;
  bloodDrop(x, z, 0.05);
  pools.push({ x, z, t: 0, max, i: (next + MAX - 1) % MAX });
}
let acc = 0;
export function updateBlood(dt: number) {
  if (!mesh) return;
  now += dt;
  for (let k = pools.length - 1; k >= 0; k--) {
    const pl = pools[k]; pl.t += dt;
    const s = pl.max * Math.min(1, pl.t / 6);
    size[pl.i] = s; put(pl.i, s); mesh.instanceMatrix.needsUpdate = true;
    if (pl.t > 6) pools.splice(k, 1);
  }
  // fresh snow slowly covers old blood
  acc += dt;
  if (acc < 2) return;
  acc = 0;
  let ch = false;
  for (let i = 0; i < mesh.count; i++) {
    const age = now - born[i];
    if (age < 400 || size[i] <= 0) continue;
    const s = size[i] * Math.max(0, 1 - (age - 400) / 300);
    if (s < 0.01) { size[i] = 0; _m.makeScale(0, 0, 0); mesh.setMatrixAt(i, _m); } else put(i, s);
    ch = true;
  }
  if (ch) mesh.instanceMatrix.needsUpdate = true;
}
