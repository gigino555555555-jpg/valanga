// Climb fall. Eleven Rapier bodies, started from the live climb pose (no T-pose).
// Capsules do not collide with each other. They hit a local heightfield and the rock walls.
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { heightAt } from './terrain';
import { level } from './leveldata';
import { wallAxes, WALL_THICK, forEachFill, ejectFill } from './rockwall';

const NAMES = [
  'Hips', 'UpperChest', 'Head',
  'LeftUpperArm', 'LeftLowerArm', 'RightUpperArm', 'RightLowerArm',
  'LeftUpperLeg', 'LeftLowerLeg', 'RightUpperLeg', 'RightLowerLeg',
] as const;

type Part = { r: number; h: number; mass: number; ball?: boolean; hinge?: boolean };
const PART: Record<string, Part> = {
  Hips: { r: 0.13, h: 0.1, mass: 14 },
  UpperChest: { r: 0.15, h: 0.16, mass: 16 },
  Head: { r: 0.11, h: 0, mass: 4.5, ball: true },
  LeftUpperArm: { r: 0.05, h: 0.1, mass: 2.5 },
  RightUpperArm: { r: 0.05, h: 0.1, mass: 2.5 },
  LeftLowerArm: { r: 0.045, h: 0.1, mass: 1.6, hinge: true },
  RightLowerArm: { r: 0.045, h: 0.1, mass: 1.6, hinge: true },
  LeftUpperLeg: { r: 0.075, h: 0.18, mass: 6 },
  RightUpperLeg: { r: 0.075, h: 0.18, mass: 6 },
  LeftLowerLeg: { r: 0.06, h: 0.18, mass: 3.5, hinge: true },
  RightLowerLeg: { r: 0.06, h: 0.18, mass: 3.5, hinge: true },
};

const LINKS: [string, string][] = [
  ['Hips', 'UpperChest'],
  ['UpperChest', 'Head'],
  ['UpperChest', 'LeftUpperArm'],
  ['LeftUpperArm', 'LeftLowerArm'],
  ['UpperChest', 'RightUpperArm'],
  ['RightUpperArm', 'RightLowerArm'],
  ['Hips', 'LeftUpperLeg'],
  ['LeftUpperLeg', 'LeftLowerLeg'],
  ['Hips', 'RightUpperLeg'],
  ['RightUpperLeg', 'RightLowerLeg'],
];

/** bone the capsule should point toward. Missing tip falls back to the bone's +Y. */
const TIP: Record<string, string> = {
  Hips: 'Spine', UpperChest: 'Neck', Head: 'HeadTop',
  LeftUpperArm: 'LeftLowerArm', LeftLowerArm: 'LeftHand',
  RightUpperArm: 'RightLowerArm', RightLowerArm: 'RightHand',
  LeftUpperLeg: 'LeftLowerLeg', LeftLowerLeg: 'LeftFoot',
  RightUpperLeg: 'RightLowerLeg', RightLowerLeg: 'RightFoot',
};
/** swing past the detach pose, radians. Hinges use the revolute limits instead. */
const CONE: Record<string, number> = {
  UpperChest: 0.9, Head: 0.75,
  LeftUpperArm: 1.7, RightUpperArm: 1.7,
  LeftUpperLeg: 1.35, RightUpperLeg: 1.35,
};

type Piece = {
  name: string;
  bone: THREE.Object3D;
  body: RAPIER.RigidBody;
  restPos: THREE.Vector3;
  restQuat: THREE.Quaternion;
  rotOffset: THREE.Quaternion;
};
type Link = { a: Piece; b: Piece; rest: THREE.Quaternion; cone: number };

const GROUND = (1 << 16) | 0xffff;
const LIMB = (2 << 16) | 1;
const GRID = 32;

let ready = false;
let booting: Promise<void> | null = null;
let world: RAPIER.World | null = null;
let pieces: Piece[] = [];
let links: Link[] = [];
let live = false;
let time = 0;
let calm = 0;
let soaked = false;
const origin = new THREE.Vector3();
const safe = new THREE.Vector3();
const _pose = new THREE.Vector3();
const _pq = new THREE.Quaternion();
const _cq = new THREE.Quaternion();
const _bodyQ = new THREE.Quaternion();
const _qRel = new THREE.Quaternion();
const _delta = new THREE.Quaternion();
const _out = new THREE.Quaternion();
const _focus = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _hint = new THREE.Vector3();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const _cross = new THREE.Vector3();
const heights = new Float32Array((GRID + 1) * (GRID + 1));

export function bootRagdoll() {
  if (ready) return Promise.resolve();
  if (!booting) booting = RAPIER.init().then(() => { ready = true; }).catch(() => { booting = null; });
  return booting;
}
bootRagdoll();

function findBone(root: THREE.Object3D, name: string) {
  let b: THREE.Object3D | undefined;
  root.traverse((o) => { if (!b && o.name === name) b = o; });
  return b;
}

function shapeOf(p: Part) {
  const vol = p.ball
    ? (4 / 3) * Math.PI * p.r ** 3
    : Math.PI * p.r * p.r * (2 * p.h) + (4 / 3) * Math.PI * p.r ** 3;
  const desc = p.ball
    ? RAPIER.ColliderDesc.ball(p.r)
    : RAPIER.ColliderDesc.capsule(p.h, p.r).setTranslation(0, p.h, 0);
  return desc.setFriction(0.9).setRestitution(0.02).setDensity(p.mass / Math.max(1e-4, vol)).setCollisionGroups(LIMB);
}

function boneDir(bone: THREE.Object3D, name: string) {
  const tip = findBone(bone, TIP[name] ?? '');
  bone.getWorldPosition(_pose);
  if (tip && tip !== bone) {
    tip.getWorldPosition(_dir);
    _dir.sub(_pose);
    if (_dir.lengthSq() > 1e-6) return _dir.normalize();
  }
  bone.getWorldQuaternion(_bodyQ);
  return _dir.set(0, 1, 0).applyQuaternion(_bodyQ).normalize();
}

function basisQuat(dir: THREE.Vector3, hint: THREE.Vector3, out: THREE.Quaternion) {
  _y.copy(dir).normalize();
  _x.copy(hint).addScaledVector(_y, -_y.dot(hint));
  if (_x.lengthSq() < 1e-8) {
    _hint.set(Math.abs(_y.y) < 0.9 ? 0 : 1, Math.abs(_y.y) < 0.9 ? 1 : 0, 0);
    _x.crossVectors(_hint, _y);
  }
  _x.normalize();
  _z.crossVectors(_x, _y).normalize();
  _out.identity();
  const m = _basis.makeBasis(_x, _y, _z);
  return out.setFromRotationMatrix(m);
}
const _basis = new THREE.Matrix4();

function addGround(x: number, y: number, z: number) {
  if (!world) return;
  const n = GRID;
  const span = 48;
  const x0 = x - span * 0.5;
  const z0 = z - span * 0.5;
  try {
    for (let j = 0; j <= n; j++) {
      for (let i = 0; i <= n; i++) {
        // Rapier stores the grid so column j runs along local X and row i along local Z.
        heights[j * (n + 1) + i] = heightAt(x0 + (j / n) * span, z0 + (i / n) * span);
      }
    }
    const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, 0, z));
    world.createCollider(
      RAPIER.ColliderDesc.heightfield(n, n, heights, { x: span, y: 1, z: span })
        .setFriction(0.9).setRestitution(0).setCollisionGroups(GROUND),
      fixed,
    );
  } catch {
    const gy = heightAt(x, z);
    const pad = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, gy - 0.25, z));
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(span * 0.5, 0.25, span * 0.5)
        .setFriction(0.9).setRestitution(0).setCollisionGroups(GROUND),
      pad,
    );
  }
  for (const w of level.walls) {
    const a = wallAxes(w);
    const dx = x - w.x, dy = y - w.y, dz = z - w.z;
    const lx = dx * a.rx + dy * a.ry + dz * a.rz;
    const ly = dx * a.ux + dy * a.uy + dz * a.uz;
    const lz = dx * a.nx + dy * a.ny + dz * a.nz;
    const cx = Math.max(-w.w * 0.5, Math.min(w.w * 0.5, lx));
    const cy = Math.max(0, Math.min(w.h, ly));
    const cz = Math.max(-WALL_THICK * 0.5, Math.min(WALL_THICK * 0.5, lz));
    if ((lx - cx) ** 2 + (ly - cy) ** 2 + (lz - cz) ** 2 > 196) continue;
    const desc = RAPIER.RigidBodyDesc.fixed().setTranslation(
      w.x + a.ux * w.h * 0.5,
      w.y + a.uy * w.h * 0.5,
      w.z + a.uz * w.h * 0.5,
    );
    const e = new THREE.Euler(w.rx || 0, w.yaw || 0, w.rz || 0, 'YXZ');
    const q = new THREE.Quaternion().setFromEuler(e);
    desc.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
    const body = world.createRigidBody(desc);
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(Math.max(0.2, w.w) * 0.5, Math.max(0.2, w.h) * 0.5, WALL_THICK * 0.5)
        .setFriction(0.9).setRestitution(0).setCollisionGroups(GROUND),
      body,
    );
  }
  const basis = new THREE.Matrix4();
  const bq = new THREE.Quaternion();
  const bx = new THREE.Vector3();
  const by = new THREE.Vector3(0, 1, 0);
  const bz = new THREE.Vector3();
  forEachFill((f) => {
    if (!world) return;
    bx.set(f.c, 0, f.s);
    bz.set(-f.s, 0, f.c);
    bq.setFromRotationMatrix(basis.makeBasis(bx, by, bz));
    const desc = RAPIER.RigidBodyDesc.fixed().setTranslation(f.cx, f.cy, f.cz);
    desc.setRotation({ x: bq.x, y: bq.y, z: bq.z, w: bq.w });
    const solid = world.createRigidBody(desc);
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(Math.max(0.25, f.hx), Math.max(0.25, f.hy), Math.max(0.25, f.hz))
        .setFriction(0.85).setRestitution(0.04).setCollisionGroups(GROUND),
      solid,
    );
  });
}

function clampCones() {
  for (const link of links) {
    if (link.cone <= 0) continue;
    const aq = link.a.body.rotation();
    const bq = link.b.body.rotation();
    _pq.set(aq.x, aq.y, aq.z, aq.w);
    _cq.set(bq.x, bq.y, bq.z, bq.w);
    _qRel.copy(_pq).invert().multiply(_cq);
    _delta.copy(link.rest).invert().multiply(_qRel);
    if (_delta.w < 0) _delta.set(-_delta.x, -_delta.y, -_delta.z, -_delta.w);
    const ang = 2 * Math.acos(Math.min(1, Math.max(-1, _delta.w)));
    if (ang <= link.cone + 0.2) continue;
    const av = link.b.body.angvel();
    link.b.body.setAngvel({ x: av.x * 0.35, y: av.y * 0.35, z: av.z * 0.35 }, true);
  }
}

function capSpeed(body: RAPIER.RigidBody) {
  const v = body.linvel();
  const sp = Math.hypot(v.x, v.y, v.z);
  if (sp > 8) body.setLinvel({ x: v.x / sp * 8, y: v.y / sp * 8, z: v.z / sp * 8 }, true);
  const w = body.angvel();
  const aw = Math.hypot(w.x, w.y, w.z);
  if (aw > 6) body.setAngvel({ x: w.x / aw * 6, y: w.y / aw * 6, z: w.z / aw * 6 }, true);
}

function syncBones() {
  for (const p of pieces) {
    const bone = p.bone;
    const parent = bone.parent;
    if (!parent) continue;
    const t = p.body.translation();
    const rq = p.body.rotation();
    parent.updateWorldMatrix(true, false);
    _pose.set(t.x, t.y, t.z);
    parent.worldToLocal(_pose);
    bone.position.copy(_pose);
    parent.getWorldQuaternion(_pq);
    _bodyQ.set(rq.x, rq.y, rq.z, rq.w);
    bone.quaternion.copy(_pq).invert().multiply(_bodyQ).multiply(p.rotOffset);
    bone.quaternion.normalize();
    bone.updateMatrix();
  }
}

export function resyncRagdoll() { if (live) syncBones(); }

export function ragdollFocus() {
  const h = pieces[0];
  if (!h || h.name !== 'Hips') return _focus.set(0, 0, 0);
  const t = h.body.translation();
  return _focus.set(t.x, t.y, t.z);
}

export function ragdollAnchor() { return safe; }

export function restoreRagdoll() {
  for (const p of pieces) {
    p.bone.position.copy(p.restPos);
    p.bone.quaternion.copy(p.restQuat);
  }
  if (pieces[0]?.bone.parent) pieces[0].bone.parent.updateWorldMatrix(true, true);
  pieces = [];
  links = [];
  if (world) { world.free(); world = null; }
  live = false;
}

export function startRagdoll(root: THREE.Object3D, nx: number, ny: number, nz: number, edge = false) {
  if (!ready) { bootRagdoll(); return false; }
  restoreRagdoll();
  root.updateMatrixWorld(true);
  const nl = Math.hypot(nx, ny, nz) || 1;
  const ix = edge ? nx : nx / nl, iy = edge ? ny : ny / nl, iz = edge ? nz : nz / nl;
  world = new RAPIER.World({ x: 0, y: -14, z: 0 });
  world.numSolverIterations = 6;
  world.integrationParameters.allowedLinearError = 0.03;
  const found = new Map<string, { bone: THREE.Object3D; dir: THREE.Vector3; quat: THREE.Quaternion }>();
  for (const name of NAMES) {
    const bone = findBone(root, name);
    if (!bone?.parent || !PART[name]) { restoreRagdoll(); return false; }
    const dir = boneDir(bone, name).clone();
    found.set(name, { bone, dir, quat: new THREE.Quaternion(0, 0, 0, 0) });
  }
  for (const [pa, ch] of LINKS) {
    const spec = PART[ch];
    if (!spec.hinge) continue;
    const A = found.get(pa)!;
    const B = found.get(ch)!;
    _cross.crossVectors(A.dir, B.dir);
    if (_cross.lengthSq() < 0.006) {
      A.bone.getWorldQuaternion(_bodyQ);
      _cross.set(1, 0, 0).applyQuaternion(_bodyQ);
      _hint.crossVectors(A.dir, B.dir);
      if (_cross.dot(_hint) < 0) _cross.negate();
    } else _cross.normalize();
    basisQuat(A.dir, _cross, A.quat);
    basisQuat(B.dir, _cross, B.quat);
  }
  const made: Piece[] = [];
  const byName = new Map<string, Piece>();
  for (const name of NAMES) {
    const spec = PART[name];
    const rec = found.get(name)!;
    const bone = rec.bone;
    if (rec.quat.lengthSq() < 0.5) {
      bone.getWorldQuaternion(_bodyQ);
      _hint.set(1, 0, 0).applyQuaternion(_bodyQ);
      basisQuat(rec.dir, _hint, rec.quat);
    }
    bone.getWorldPosition(_pose);
    if (!edge) {
      _pose.x += ix * 0.42;
      _pose.y += iy * 0.42;
      _pose.z += iz * 0.42;
    }
    const q = rec.quat;
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(_pose.x, _pose.y, _pose.z)
        .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
        .setLinearDamping(0.08)
        .setAngularDamping(0.45)
        .setCcdEnabled(true)
        .setAdditionalSolverIterations(1),
    );
    world.createCollider(shapeOf(spec), body);
    const parent = bone.parent!;
    parent.getWorldQuaternion(_pq);
    // bone.local = inv(parentWorld) * bodyWorld * rotOffset  ⇒  rotOffset = inv(body) * parent * local
    _bodyQ.copy(q);
    const piece: Piece = {
      name, bone, body,
      restPos: bone.position.clone(),
      restQuat: bone.quaternion.clone(),
      rotOffset: _bodyQ.clone().invert().multiply(_pq).multiply(bone.quaternion),
    };
    made.push(piece);
    byName.set(name, piece);
  }
  const madeLinks: Link[] = [];
  for (const [pa, ch] of LINKS) {
    const A = byName.get(pa);
    const B = byName.get(ch);
    if (!A || !B) { restoreRagdoll(); return false; }
    const bt = B.body.translation();
    const at = A.body.translation();
    const aq = A.body.rotation();
    _bodyQ.set(aq.x, aq.y, aq.z, aq.w).invert();
    _pose.set(bt.x - at.x, bt.y - at.y, bt.z - at.z).applyQuaternion(_bodyQ);
    const spec = PART[ch];
    const anchor = { x: _pose.x, y: _pose.y, z: _pose.z };
    const data = spec.hinge
      ? RAPIER.JointData.revolute(anchor, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })
      : RAPIER.JointData.spherical(anchor, { x: 0, y: 0, z: 0 });
    const joint = world.createImpulseJoint(data, A.body, B.body, true);
    if (spec.hinge && joint) {
      const Ad = found.get(pa)!.dir;
      const Bd = found.get(ch)!.dir;
      _x.set(1, 0, 0).applyQuaternion(found.get(ch)!.quat);
      const flex = Math.abs(Math.atan2(_cross.crossVectors(Ad, Bd).dot(_x), Ad.dot(Bd)));
      (joint as RAPIER.RevoluteImpulseJoint).setLimits(-0.3, Math.min(2.7, Math.max(2.15, flex + 0.2)));
    }
    const bq = B.body.rotation();
    const pq = A.body.rotation();
    _pq.set(pq.x, pq.y, pq.z, pq.w);
    _cq.set(bq.x, bq.y, bq.z, bq.w);
    madeLinks.push({
      a: A, b: B,
      rest: _pq.clone().invert().multiply(_cq),
      cone: spec.hinge ? 0 : (CONE[ch] ?? 1.2),
    });
  }
  const hips = byName.get('Hips');
  const chest = byName.get('UpperChest');
  if (!hips || !chest) { restoreRagdoll(); return false; }
  const ht = hips.body.translation();
  addGround(ht.x, ht.y, ht.z);
  const rnd = (n: number) => (Math.random() * 2 - 1) * n;
  const flail = (bx: number, by: number, bz: number, px: number, pz: number, hip: number) => {
    for (const p of made) {
      const limb = p.name !== 'Hips' && p.name !== 'UpperChest' && p.name !== 'Head';
      const lower = p.name.endsWith('LowerArm') || p.name.endsWith('LowerLeg');
      const m = PART[p.name].mass;
      p.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
      p.body.setGravityScale(1, true);
      p.body.setLinvel({
        x: bx + (limb ? rnd(1.8) : 0),
        y: by + (limb ? rnd(1.3) : 0),
        z: bz + (limb ? rnd(1.8) : 0),
      }, true);
      const pitch = p.name === 'Hips' ? hip : p.name === 'UpperChest' ? hip * 0.75 : rnd(4.5);
      p.body.setAngvel({
        x: px * pitch + (limb ? rnd(2.6) : 0),
        y: limb ? rnd(3.2) : rnd(0.5),
        z: pz * pitch + (limb ? rnd(2.6) : 0),
      }, true);
      if (limb) {
        p.body.applyImpulse({ x: rnd(m * 1.6), y: rnd(m * 1.3) + m * 0.4, z: rnd(m * 1.6) }, true);
        p.body.applyTorqueImpulse({ x: rnd(m * 0.7), y: rnd(m * 0.7), z: rnd(m * 0.7) }, true);
      }
      if (lower) {
        const rq = p.body.rotation();
        _bodyQ.set(rq.x, rq.y, rq.z, rq.w);
        _x.set(1, 0, 0).applyQuaternion(_bodyQ);
        const kick = (0.6 + Math.random() * 0.9) * m * (Math.random() < 0.5 ? 1 : -1);
        p.body.applyTorqueImpulse({ x: _x.x * kick, y: _x.y * kick, z: _x.z * kick }, true);
      }
      p.body.wakeUp();
    }
  };
  if (edge) {
    const hl = Math.hypot(ix, iz) || 1;
    flail(ix, iy, iz, iz / hl, -ix / hl, 2.8);
  } else {
    _y.set(0, 1, 0).addScaledVector(_dir.set(ix, iy, iz), -iy);
    if (_y.lengthSq() < 1e-6) _y.set(0, 0, 1);
    else _y.normalize();
    _x.crossVectors(_y, _dir.set(ix, iy, iz));
    if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0);
    else _x.normalize();
    flail(ix * 2.2, iy * 2.2 - 1.5, iz * 2.2, _x.x, _x.z, 3.2);
  }
  pieces = made;
  links = madeLinks;
  live = true;
  time = 0;
  calm = 0;
  soaked = false;
  origin.set(ht.x, ht.y, ht.z);
  safe.copy(origin);
  syncBones();
  return true;
}

export function stepRagdoll(dt: number): { done: boolean; impact: number } {
  if (!live || !world) return { done: false, impact: 0 };
  const step = Math.min(Math.max(dt, 0), 0.05);
  if (step <= 0) return { done: false, impact: 0 };
  const sub = 2;
  world.timestep = step / sub;
  for (let i = 0; i < sub; i++) {
    world.step();
    for (const p of pieces) capSpeed(p.body);
  }
  for (const p of pieces) {
    const t = p.body.translation();
    const out = ejectFill(t.x, t.y, t.z, 0.16);
    if (!out) continue;
    if (time < 0.18 && Math.abs(out.y) > Math.hypot(out.x, out.z)) continue;
    const len = Math.hypot(out.x, out.y, out.z) || 1;
    p.body.setTranslation({ x: t.x + out.x, y: t.y + out.y, z: t.z + out.z }, true);
    const lv = p.body.linvel();
    const vn = (lv.x * out.x + lv.y * out.y + lv.z * out.z) / len;
    if (vn < 0) {
      p.body.setLinvel({
        x: lv.x - (vn * out.x) / len,
        y: lv.y - (vn * out.y) / len,
        z: lv.z - (vn * out.z) / len,
      }, true);
    }
  }
  clampCones();
  time += step;
  const hips = pieces[0];
  const t = hips.body.translation();
  const v = hips.body.linvel();
  const w = hips.body.angvel();
  const sp = Math.hypot(v.x, v.y, v.z);
  const ang = Math.hypot(w.x, w.y, w.z);
  _focus.set(t.x, t.y, t.z);
  const gy = heightAt(Number.isFinite(t.x) ? t.x : origin.x, Number.isFinite(t.z) ? t.z : origin.z);
  if (!soaked && time > 0.4 && t.y < gy + 0.55 && v.y < -2) {
    soaked = true;
    for (const p of pieces) {
      const lv = p.body.linvel();
      const av = p.body.angvel();
      p.body.setLinvel({ x: lv.x * 0.28, y: Math.max(-1.2, lv.y * 0.12), z: lv.z * 0.28 }, true);
      p.body.setAngvel({ x: av.x * 0.2, y: av.y * 0.2, z: av.z * 0.2 }, true);
      p.body.setLinearDamping(2.4);
      p.body.setAngularDamping(6);
    }
  }
  if (Number.isFinite(t.x) && _focus.distanceTo(origin) < 22 && sp < 9) safe.copy(_focus);
  const air = t.y > gy + 0.7;
  if (sp < 0.35 && ang < 1.2 && !air) calm += step;
  else calm *= 0.55;
  syncBones();
  const blown = !Number.isFinite(t.x) || _focus.distanceTo(origin) > 22;
  const done = blown || (time > 0.55 && (calm > 0.4 || time > 4.2));
  const impact = done && time > 0.15 ? Math.max(0, origin.y - gy) : 0;
  return { done, impact };
}
