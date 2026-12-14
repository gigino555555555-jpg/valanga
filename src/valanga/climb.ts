// Smooth climb slabs. Up the face is the wall tangent, never world up. Gravity stays off until the mantle has carried you past the top.
import * as THREE from 'three';
import { G } from './state';
import { heightAt, terrainMesh } from './terrain';
import { faceNear, climbableWalls, meshFor, wallAxes, WALL_THICK, deckAt, crestNear, lipFace, type FaceHit } from './rockwall';
import { startRagdoll, stepRagdoll, restoreRagdoll, ragdollFocus, ragdollAnchor, resyncRagdoll } from './ragdoll';

const UP = 'arrampicata su';
const UP_FB = 'ClimbUp';

type Mode = 'ground' | 'attach' | 'climb' | 'mantle' | 'ragdoll';
let mode: Mode = 'ground';
let face: FaceHit | null = null;
let t = 0;
let probeT = 0;
let moving = false;
let handed = false;
let clip = UP;
let grabbed: THREE.Object3D | null = null;
let cu = 0;
let cv = 0;
const NY_MIN = -0.35;
const NY_MAX = 0.72;

const from = new THREE.Vector3();
const fromQ = new THREE.Quaternion();
const goal = new THREE.Vector3();
const goalQ = new THREE.Quaternion();
const surf = new THREE.Vector3();
const normal = new THREE.Vector3();
const up = new THREE.Vector3();
const right = new THREE.Vector3();
const ledgeFrom = new THREE.Vector3();
const ledgeTo = new THREE.Vector3();
const ledgeQ0 = new THREE.Quaternion();
const ledgeQ1 = new THREE.Quaternion();

const caster = new THREE.Raycaster() as THREE.Raycaster & { firstHitOnly: boolean };
caster.firstHitOnly = true;
const rayO = new THREE.Vector3();
const rayD = new THREE.Vector3();
const hitN = new THREE.Vector3();
const look = new THREE.Vector3();
const tmp = new THREE.Vector3();
const upRef = new THREE.Vector3(0, 1, 0);
const mat = new THREE.Matrix4();
const euler = new THREE.Euler();
const crawl = new THREE.Vector3();
let topY = 0;

export function climbMode() { return mode; }

let pendingFall = 0;
export function takeClimbFall() {
  const d = pendingFall;
  pendingFall = 0;
  return d;
}

let lastId = '';
let lastNx = 0, lastNy = 0, lastNz = 1;

export function offerDown(x: number, y: number, z: number) {
  if (mode !== 'ground') return null;
  const slab = deckAt(x, z);
  if (slab === null || slab > y + 0.6 || y - slab > 1.25) return null;
  const hit = lipFace(x, y, z, lastId, lastNx, lastNy, lastNz);
  return hit;
}

export function offerCrest(x: number, y: number, z: number) {
  if (mode !== 'ground') return null;
  return crestNear(x, y, z);
}

export function offerFace(x: number, y: number, z: number, yaw = 0) {
  if (mode !== 'ground') return null;
  const walls = climbableWalls();
  const py = y + 1.05;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const facing = castList(walls, x, py, z, fx, 0, fz, 1.45);
  const faced = facing ? faceFromHit(facing, rayD.set(fx, 0, fz)) : null;
  if (faced) return faced;
  const near = faceNear(x, py, z, 1.35);
  if (near && near.ny <= NY_MAX && near.ny >= NY_MIN) {
    const into = castList(walls, x - near.nx * 0.2, py - near.ny * 0.2, z - near.nz * 0.2, -near.nx, -near.ny, -near.nz, 1.8);
    const stuck = into ? faceFromHit(into, rayD.set(-near.nx, -near.ny, -near.nz)) : null;
    if (stuck) return stuck;
    return { ...near, mesh: meshFor(near.wall) };
  }
  return null;
}

function nameOf(P: any, a: string, b: string) {
  return P.anim?.acts?.[a] ? a : b;
}
function hideGear(P: any) {
  if (P.axe) P.axe.visible = false;
  if (P.rifle) P.rifle.visible = false;
  if (P.bow) P.bow.visible = false;
  if (P.arrow) P.arrow.visible = false;
  if (P.torch) P.torch.visible = false;
}
function showGear(P: any) {
  if (P.axe) P.axe.visible = G.held === 'axe';
  if (P.rifle) P.rifle.visible = G.held === 'rifle';
  if (P.bow) P.bow.visible = G.held === 'bow';
  if (P.arrow) P.arrow.visible = G.held === 'bow' && G.inv.count('arrow') > 0;
  if (P.torch) P.torch.visible = !!G.torchLit;
}

function castList(list: THREE.Object3D[], ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number) {
  if (!list.length) return null;
  rayO.set(ox, oy, oz);
  rayD.set(dx, dy, dz);
  const len = rayD.length() || 1;
  rayD.multiplyScalar(1 / len);
  caster.set(rayO, rayD);
  caster.far = far;
  caster.near = 0.02;
  const hits = caster.intersectObjects(list, false);
  return hits.length ? hits[0] : null;
}
function faceFromHit(hit: THREE.Intersection, rayDir: THREE.Vector3): FaceHit | null {
  outwardOf(hit, rayDir);
  if (hitN.y > NY_MAX || hitN.y < NY_MIN) return null;
  const mesh = hit.object as THREE.Mesh;
  const wall = (mesh.userData?.wall ?? null) as FaceHit['wall'] | null;
  if (!wall) return { wall: { id: '', x: 0, y: 0, z: 0, yaw: 0, rx: 0, rz: 0, w: 0, h: 0 }, nx: hitN.x, ny: hitN.y, nz: hitN.z, u: 0, v: 0, dist: hit.distance, mesh };
  return { wall, mesh, nx: hitN.x, ny: hitN.y, nz: hitN.z, u: 0, v: 0, dist: hit.distance };
}
function outwardOf(hit: THREE.Intersection, rayDir: THREE.Vector3) {
  if (!hit.face) return hitN.copy(rayDir).multiplyScalar(-1);
  hitN.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).normalize();
  if (hitN.dot(rayDir) > 0) hitN.negate();
  return hitN;
}
function basis() {
  up.set(0, 1, 0).projectOnPlane(normal);
  if (up.lengthSq() < 1e-6) up.set(0, 0, 1);
  else up.normalize();
  right.crossVectors(up, normal);
  if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
  else right.normalize();
}
function flatten(P: any, yaw: number) {
  P.heading = yaw;
  P.obj.rotation.set(0, yaw, 0);
  P.obj.position.copy(P.pos);
  if (P.model) { P.model.rotation.x = 0; P.model.rotation.z = 0; }
}
/** back on the snow: upright, yaw only, climb vectors cleared */
function land(P: any, yaw: number) {
  flatten(P, yaw);
  P.speed = 0;
  P.turnV = 0;
  P.angVel = 0;
  normal.set(0, 1, 0);
  up.set(0, 1, 0);
  right.set(1, 0, 0);
  face = null;
  grabbed = null;
  moving = false;
  mode = 'ground';
  showGear(P);
}
function awayYaw() {
  const h = Math.hypot(normal.x, normal.z);
  return h > 0.15 ? Math.atan2(normal.x / h, normal.z / h) : heading;
}
function yawOf(n: THREE.Vector3) {
  const x = -n.x, z = -n.z;
  const h = Math.hypot(x, z);
  return h < 0.15 ? PHeadingFallback() : Math.atan2(x / h, z / h);
}
let heading = 0;
function PHeadingFallback() { return heading; }

function play(P: any, key: string, paused: boolean, scale: number, once: boolean) {
  const anim = P.anim; if (!anim) return;
  if (anim.holdClip !== key) anim.crossFadeLocked(key, once ? 0.25 : 0.25, paused, scale, once);
  else anim.driveLocked(key, paused, scale);
}

export function climbStart(hit: FaceHit, P: any) {
  if (mode !== 'ground' || !hit?.wall?.id) return;
  if (hit.ny > NY_MAX || hit.ny < NY_MIN) return;
  face = hit;
  grabbed = hit.mesh ?? meshFor(hit.wall);
  heading = P.heading;
  normal.set(hit.nx, hit.ny, hit.nz).normalize();
  basis();
  readUV(P.pos);
  const half = Math.max(0.2, hit.wall.w * 0.5 - 0.12);
  cu = Math.max(-half, Math.min(half, cu));
  cv = Math.max(0.25, Math.min(hit.wall.h - 0.35, Math.max(cv, hit.v || 0)));
  stick();
  lastId = hit.wall.id;
  lastNx = normal.x;
  lastNy = normal.y;
  lastNz = normal.z;
  from.copy(P.pos);
  fromQ.setFromEuler(euler.set(0, P.heading, 0));
  heading = yawOf(normal);
  P.heading = heading;
  P.speed = 0;
  t = 0;
  probeT = 0;
  handed = false;
  moving = false;
  clip = nameOf(P, UP, UP_FB);
  mode = 'attach';
  hideGear(P);
  play(P, clip, true, 0, false);
}

function snapOff(P: any) {
  const yaw = awayYaw();
  const x = P.pos.x + normal.x * 0.75;
  const z = P.pos.z + normal.z * 0.75;
  const gy = groundY(x, z);
  const drop = P.pos.y - Math.min(gy, P.pos.y);
  pendingFall = Math.max(pendingFall, drop);
  P.pos.set(x, gy <= P.pos.y + 0.25 ? gy : P.pos.y, z);
  const idle = P.anim?.acts?.Idle ? 'Idle' : clip;
  P.anim?.crossFadeLocked(idle, 0.25, false, 1, false);
  if (P.anim) P.anim.holdRelease = true;
  land(P, yaw);
}

function release(P: any, wipe: boolean, st?: { stamina: number }) {
  const ok = P.model && startRagdoll(P.model, normal.x, normal.y, normal.z);
  if (!ok) { snapOff(P); return; }
  P.anim.halt();
  mode = 'ragdoll';
  if (wipe && st) st.stamina = 0;
}

export function edgeDrop(P: any, vx: number, vz: number, ox: number, oz: number) {
  if (mode !== 'ground' || !P?.model) return false;
  const ol = Math.hypot(ox, oz) || 1;
  const sl = Math.hypot(vx, vz);
  const fx = sl > 0.05 ? vx / sl : ox / ol;
  const fz = sl > 0.05 ? vz / sl : oz / ol;
  const ix = fx * Math.max(sl, 0.45) + (ox / ol) * 0.35;
  const iz = fz * Math.max(sl, 0.45) + (oz / ol) * 0.35;
  const ok = startRagdoll(P.model, ix, -0.2, iz, true);
  if (!ok) return false;
  P.anim?.halt();
  pendingFall = Math.max(pendingFall, 2.4);
  mode = 'ragdoll';
  return true;
}

export function climbDrop(P: any) {
  if (mode === 'ground' || mode === 'ragdoll' || mode === 'mantle') return;
  const ground = heightAt(P.pos.x, P.pos.z);
  if (P.pos.y - ground > 2.5) { release(P, false); return; }
  snapOff(P);
}

function fallOff(P: any, st: { stamina: number }) {
  release(P, true, st);
}

function wallOf() {
  return face?.wall?.id ? face.wall : null;
}
function readUV(p: THREE.Vector3) {
  const w = wallOf();
  if (!w) return;
  const a = wallAxes(w);
  const dx = p.x - w.x, dy = p.y - w.y, dz = p.z - w.z;
  cu = dx * a.rx + dy * a.ry + dz * a.rz;
  cv = dx * a.ux + dy * a.uy + dz * a.uz;
}
function writeFace() {
  const w = wallOf();
  if (!w) return;
  const a = wallAxes(w);
  surf.set(w.x, w.y, w.z);
  surf.addScaledVector(tmp.set(a.rx, a.ry, a.rz), cu);
  surf.addScaledVector(tmp.set(a.ux, a.uy, a.uz), cv);
  surf.addScaledVector(normal, WALL_THICK * 0.5);
}
function orientGoal() {
  look.copy(normal);
  if (Math.abs(normal.y) > 0.92) upRef.set(0, 0, 1); else upRef.set(0, 1, 0);
  mat.lookAt(tmp.set(0, 0, 0), look, upRef);
  goalQ.setFromRotationMatrix(mat);
}
/** root sits 0.48 off the front face. A hit on the top cap is ignored so the body cannot fall into the slab. */
function stick() {
  const w = wallOf();
  if (!w || !grabbed) return false;
  writeFace();
  const hit = castList([grabbed], surf.x + normal.x, surf.y + normal.y, surf.z + normal.z, -normal.x, -normal.y, -normal.z, 2.4);
  let px = surf.x, py = surf.y, pz = surf.z;
  if (hit?.face) {
    outwardOf(hit, rayD);
    if (hitN.dot(normal) > 0.82) { px = hit.point.x; py = hit.point.y; pz = hit.point.z; }
  }
  goal.set(px, py, pz).addScaledVector(normal, 0.48);
  orientGoal();
  return true;
}
function groundY(x: number, z: number) {
  let y = heightAt(x, z);
  if (terrainMesh) {
    const hit = castList([terrainMesh], x, Math.max(y, 8) + 30, z, 0, -1, 0, 80);
    if (hit) y = hit.point.y;
  }
  const slab = deckAt(x, z);
  if (slab !== null && slab > y) y = slab;
  return y;
}
function topLip() {
  const w = wallOf()!;
  const a = wallAxes(w);
  tmp.set(w.x, w.y, w.z);
  tmp.addScaledVector(look.set(a.rx, a.ry, a.rz), cu);
  tmp.addScaledVector(look.set(a.ux, a.uy, a.uz), w.h);
  tmp.addScaledVector(normal, WALL_THICK * 0.5);
  return tmp;
}

function beginMantle(P: any) {
  mode = 'mantle';
  t = 0;
  handed = false;
  stick();
  ledgeFrom.copy(P.pos);
  ledgeQ0.copy(P.obj.quaternion);
  const lip = topLip();
  const lx = lip.x, lz = lip.z;
  crawl.set(-normal.x, 0, -normal.z);
  if (crawl.lengthSq() < 1e-4) crawl.set(0, 0, 1);
  else crawl.normalize();
  topY = groundY(lx - normal.x * 1.6, lz - normal.z * 1.6);
  ledgeTo.set(lx + crawl.x * 0.6, topY + 0.35, lz + crawl.z * 0.6);
  from.set(ledgeTo.x + crawl.x * 1.0, topY + 0.35, ledgeTo.z + crawl.z * 1.0);
  heading = yawOf(normal);
  P.heading = heading;
  euler.set(82 * Math.PI / 180, heading, 0, 'YXZ');
  ledgeQ1.setFromEuler(euler);
  euler.set(0, heading, 0, 'YXZ');
  goalQ.setFromEuler(euler);
  const key = nameOf(P, UP, UP_FB);
  clip = key;
  play(P, key, false, 1.3, false);
}

function smooth01(u: number) {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
}

function slide(dt: number, mx: number, my: number): boolean | 'crest' | 'bottom' {
  const w = wallOf();
  if (!w) return false;
  basis();
  let along = 0, side = 0;
  if (my > 0.2) along = 1.15;
  else if (my < -0.2) along = -0.95;
  if (mx > 0.2) side = 0.85;
  else if (mx < -0.2) side = -0.85;
  if (along === 0 && side === 0) return false;
  const a = wallAxes(w);
  const ru = a.rx, rv = a.ry, rw = a.rz;
  const uu = a.ux, uv = a.uy, uw = a.uz;
  const du = (up.x * ru + up.y * rv + up.z * rw) * along + (right.x * ru + right.y * rv + right.z * rw) * side;
  const dv = (up.x * uu + up.y * uv + up.z * uw) * along + (right.x * uu + right.y * uv + right.z * uw) * side;
  const nu = cu + du * dt;
  const nv = cv + dv * dt;
  if (nv >= w.h - 0.16 && my > 0.2) {
    cv = Math.min(w.h - 0.02, Math.max(cv, w.h - 0.2));
    stick();
    return 'crest';
  }
  const half = Math.max(0.15, w.w * 0.5 - 0.1);
  cu = Math.max(-half, Math.min(half, nu));
  if (nv <= 0.06 && my < -0.2) return 'bottom';
  cv = Math.max(0.05, Math.min(w.h - 0.08, nv));
  stick();
  return true;
}

export function updateClimb(dt: number, mv: { x: number; y: number }, P: any, st: { stamina: number }): boolean {
  if (mode === 'ground') return false;
  hideGear(P);
  heading = P.heading;
  if (mode === 'ragdoll') {
    const r = stepRagdoll(dt);
    const f = ragdollFocus();
    const k = 1 - Math.exp(-dt * 5);
    P.pos.x += (f.x - P.pos.x) * k;
    P.pos.y += (f.y - P.pos.y) * k;
    P.pos.z += (f.z - P.pos.z) * k;
    P.obj.position.copy(P.pos);
    resyncRagdoll();
    if (r.done) {
      const a = ragdollAnchor();
      restoreRagdoll();
      P.anim.frozen = false;
      if (P.anim.mixer) P.anim.mixer.timeScale = 1;
      P.pos.set(a.x, heightAt(a.x, a.z), a.z);
      P.obj.position.copy(P.pos);
      P.obj.quaternion.setFromEuler(euler.set(0, P.heading, 0));
      P.anim.play('Idle', 0.3);
      st.stamina = Math.max(st.stamina, 12);
      pendingFall = Math.max(pendingFall, r.impact);
      land(P, P.heading);
      return false;
    }
    return true;
  }
  if (mode === 'attach') {
    t += dt;
    const k = Math.min(1, t / 0.3);
    const e = 1 - (1 - k) * (1 - k);
    P.pos.lerpVectors(from, goal, e);
    P.obj.quaternion.copy(fromQ).slerp(goalQ, e);
    P.obj.position.copy(P.pos);
    if (k >= 1) {
      mode = 'climb';
      P.pos.copy(goal);
      P.obj.quaternion.copy(goalQ);
      P.obj.position.copy(P.pos);
      const upN = nameOf(P, UP, UP_FB);
      clip = upN;
      play(P, upN, true, 0, false);
    }
    return true;
  }
  if (mode === 'climb') {
    const stepped = slide(dt, mv.x, mv.y);
    if (stepped === 'crest') { beginMantle(P); return true; }
    if (stepped === 'bottom') { climbDrop(P); return false; }
    moving = stepped === true;
    st.stamina = Math.max(0, st.stamina - dt * (moving ? 16 : 6));
    if (st.stamina <= 0) { fallOff(P, st); return true; }
    const upN = nameOf(P, UP, UP_FB);
    let paused = true, scale = 1;
    if (mv.y > 0.2) { paused = false; scale = 1; }
    else if (mv.y < -0.2) { paused = false; scale = -1; }
    else if (Math.abs(mv.x) > 0.2) { paused = false; scale = 0.6; }
    clip = upN;
    play(P, upN, paused, scale, false);
    const k = 1 - Math.exp(-dt * 16);
    P.pos.lerp(goal, k);
    P.obj.quaternion.slerp(goalQ, k);
    P.obj.position.copy(P.pos);
    P.heading = yawOf(normal);
    return true;
  }
  const upN = nameOf(P, UP, UP_FB);
  t += dt;
  const ease = (u: number) => smooth01(u);
  if (t < 0.5) {
    play(P, upN, false, 1.3, false);
    const e = ease(t / 0.5);
    P.pos.lerpVectors(ledgeFrom, ledgeTo, e);
    P.obj.quaternion.copy(ledgeQ0).slerp(ledgeQ1, e);
  } else if (t < 1.05) {
    play(P, upN, false, 1.15, false);
    const e = ease((t - 0.5) / 0.55);
    P.pos.lerpVectors(ledgeTo, from, e);
    P.pos.y = groundY(P.pos.x, P.pos.z) + 0.35;
    P.obj.quaternion.copy(ledgeQ1);
  } else {
    const e = ease((t - 1.05) / 0.35);
    P.pos.x = from.x;
    P.pos.z = from.z;
    const gy = groundY(from.x, from.z);
    P.pos.y = gy + 0.35 * (1 - e);
    P.obj.quaternion.copy(ledgeQ1).slerp(goalQ, e);
    if (!handed) {
      handed = true;
      const step = Math.hypot(mv.x, mv.y) > 0.1 && P.anim?.acts?.Walk ? 'Walk' : 'Idle';
      P.anim?.crossFadeLocked(step, 0.25, false, 1, false);
      if (P.anim) P.anim.holdRelease = true;
    }
  }
  P.obj.position.copy(P.pos);
  P.heading = heading;
  if (t < 1.4) return true;
  const gy = groundY(from.x, from.z);
  P.pos.set(from.x, gy, from.z);
  P.obj.position.copy(P.pos);
  if (!handed) {
    const step = Math.hypot(mv.x, mv.y) > 0.1 && P.anim?.acts?.Walk ? 'Walk' : 'Idle';
    P.anim?.crossFadeLocked(step, 0.25, false, 1, false);
    if (P.anim) P.anim.holdRelease = true;
  }
  land(P, heading);
  return false;
}
