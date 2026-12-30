// Studio Pose & Animazioni.
// Library lives on level.customLibrary (Salva il mondo). It never writes gear.json.
//
// In game, after the mixer has updated:
//   playCustomLibrary(entity, 'scaldare_mani', target)
//   stopCustomLibrary(entity)
// entity is the player `P` or a raider: it needs `.anim` and `.obj` or `.model`.
// The blend runs inside Anim.afterMix, so it always happens after mixer.update.
// Weight goes 0→1 with smoothstep on fadeIn and 1→0 on fadeOut. It never snaps on.
import * as THREE from 'three';
import { level, type CustomClip, type CustomFrame } from './leveldata';
import { findBone, type Anim } from './models';

export const STUDIO_BONES = ['Hips', 'Spine', 'Chest', 'UpperChest', 'Neck', 'Head', 'LeftShoulder', 'RightShoulder', 'LeftUpperArm', 'RightUpperArm', 'LeftLowerArm', 'RightLowerArm', 'LeftHand', 'RightHand', 'LeftUpperLeg', 'RightUpperLeg', 'LeftLowerLeg', 'RightLowerLeg', 'LeftFoot', 'RightFoot'] as const;
export const BONE_LABEL: Record<string, string> = {
  Hips: 'Bacino', Spine: 'Busto', Chest: 'Petto', UpperChest: 'Petto alto', Neck: 'Collo', Head: 'Testa',
  RightShoulder: 'Spalla dx', RightUpperArm: 'Braccio dx', RightLowerArm: 'Avambraccio dx', RightHand: 'Mano dx',
  LeftShoulder: 'Spalla sx', LeftUpperArm: 'Braccio sx', LeftLowerArm: 'Avambraccio sx', LeftHand: 'Mano sx',
  RightUpperLeg: 'Coscia dx', RightLowerLeg: 'Ginocchio dx', RightFoot: 'Piede dx',
  LeftUpperLeg: 'Coscia sx', LeftLowerLeg: 'Ginocchio sx', LeftFoot: 'Piede sx',
};
const UPPER = new Set(['Spine', 'Chest', 'UpperChest', 'Neck', 'Head', 'LeftShoulder', 'RightShoulder', 'LeftUpperArm', 'RightUpperArm', 'LeftLowerArm', 'RightLowerArm', 'LeftHand', 'RightHand']);
const OPP: Record<string, string> = {
  LeftShoulder: 'RightShoulder', RightShoulder: 'LeftShoulder',
  LeftUpperArm: 'RightUpperArm', RightUpperArm: 'LeftUpperArm',
  LeftLowerArm: 'RightLowerArm', RightLowerArm: 'LeftLowerArm',
  LeftHand: 'RightHand', RightHand: 'LeftHand',
  LeftUpperLeg: 'RightUpperLeg', RightUpperLeg: 'LeftUpperLeg',
  LeftLowerLeg: 'RightLowerLeg', RightLowerLeg: 'LeftLowerLeg',
  LeftFoot: 'RightFoot', RightFoot: 'LeftFoot',
};

export function library(): CustomClip[] {
  if (!level.customLibrary) level.customLibrary = [];
  return level.customLibrary;
}
export function clipByName(name: string) {
  return library().find((c) => c.name === name) ?? null;
}
export function blankClip(target: 'hero' | 'raider', category: 'pose' | 'anim'): CustomClip {
  return {
    name: '',
    target,
    category,
    bodyMask: 'full',
    facingMode: 'keep',
    facingYawOffset: 0,
    loop: category === 'anim',
    duration: 1.2,
    speed: 1,
    fadeIn: 0.35,
    fadeOut: 0.35,
    frames: [{ time: 0, bones: {} }],
    footIk: true,
  };
}
export function saveClip(clip: CustomClip): string | null {
  const name = clip.name.trim().slice(0, 48);
  if (!name) return null;
  const next = normalize({ ...clip, name });
  const list = library();
  const i = list.findIndex((c) => c.name === name);
  if (i >= 0) list[i] = next;
  else list.push(next);
  return name;
}
export function deleteClip(name: string) {
  if (!level.customLibrary) return false;
  const n = level.customLibrary.length;
  level.customLibrary = level.customLibrary.filter((c) => c.name !== name);
  return level.customLibrary.length !== n;
}
export function duplicateClip(name: string) {
  const src = clipByName(name);
  if (!src) return null;
  let copy = name + '_copia';
  let k = 2;
  while (clipByName(copy)) copy = name + '_copia' + k++;
  const next = normalize({ ...JSON.parse(JSON.stringify(src)), name: copy });
  library().push(next);
  return next;
}

function normalize(clip: CustomClip): CustomClip {
  const frames = clip.frames.map((f) => ({ time: Math.max(0, Math.min(clip.duration, f.time)), bones: { ...f.bones } })).sort((a, b) => a.time - b.time);
  if (clip.category === 'pose') return { ...clip, loop: false, frames: [{ time: 0, bones: frames[0]?.bones ?? {} }] };
  if (!frames.length) frames.push({ time: 0, bones: {} });
  return { ...clip, frames };
}

export function captureBones(model: THREE.Object3D): Record<string, [number, number, number, number]> {
  const bones: Record<string, [number, number, number, number]> = {};
  for (const n of STUDIO_BONES) {
    const b = findBone(model, n);
    if (!b) continue;
    const q = b.quaternion;
    bones[n] = [round(q.x), round(q.y), round(q.z), round(q.w)];
  }
  return bones;
}
const round = (n: number) => Math.round(n * 10000) / 10000;

export function sampleFrame(clip: CustomClip, time: number): Record<string, [number, number, number, number]> {
  const frames = clip.frames;
  if (!frames.length) return {};
  if (clip.category === 'pose' || frames.length === 1) return frames[0].bones;
  const dur = Math.max(0.2, clip.duration);
  let t = clip.loop ? ((time % dur) + dur) % dur : Math.min(dur, Math.max(0, time));
  let a = frames[0], b = frames[frames.length - 1];
  for (let i = 0; i < frames.length; i++) {
    if (frames[i].time <= t) a = frames[i];
    if (frames[i].time >= t) { b = frames[i]; break; }
  }
  if (a === b || Math.abs(b.time - a.time) < 1e-4) return a.bones;
  const u = (t - a.time) / (b.time - a.time);
  const names = new Set([...Object.keys(a.bones), ...Object.keys(b.bones)]);
  const out: Record<string, [number, number, number, number]> = {};
  for (const n of names) {
    const qa = a.bones[n] ?? b.bones[n];
    const qb = b.bones[n] ?? a.bones[n];
    if (!qa || !qb) continue;
    _qa.set(qa[0], qa[1], qa[2], qa[3]);
    _qb.set(qb[0], qb[1], qb[2], qb[3]);
    if (_qa.dot(_qb) < 0) _qb.set(-qb[0], -qb[1], -qb[2], -qb[3]);
    _qa.slerp(_qb, u);
    out[n] = [round(_qa.x), round(_qa.y), round(_qa.z), round(_qa.w)];
  }
  return out;
}

const _qa = new THREE.Quaternion();
const _qb = new THREE.Quaternion();
const _qc = new THREE.Quaternion();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _v5 = new THREE.Vector3();

function masked(clip: CustomClip, bone: string) {
  if (clip.bodyMask === 'full') return true;
  return UPPER.has(bone);
}
/** slerp each saved bone from whatever the mixer just wrote toward the library pose. */
export function blendLibraryPose(model: THREE.Object3D, clip: CustomClip, time: number, weight: number) {
  const w = weight < 0 ? 0 : weight > 1 ? 1 : weight;
  const shaped = w * w * (3 - 2 * w);
  if (shaped <= 0.0001) return;
  const pose = sampleFrame(clip, time);
  for (const n in pose) {
    if (!masked(clip, n)) continue;
    const b = findBone(model, n);
    const q = pose[n];
    if (!b || !q) continue;
    _qb.set(q[0], q[1], q[2], q[3]).normalize();
    if (b.quaternion.dot(_qb) < 0) _qb.set(-_qb.x, -_qb.y, -_qb.z, -_qb.w);
    b.quaternion.slerp(_qb, shaped);
  }
}

export interface FootPlant { upper: string; lower: string; foot: string; pos: THREE.Vector3; quat: THREE.Quaternion }
export function capturePlants(model: THREE.Object3D): FootPlant[] {
  model.updateWorldMatrix(true, true);
  const legs: [string, string, string][] = [['LeftUpperLeg', 'LeftLowerLeg', 'LeftFoot'], ['RightUpperLeg', 'RightLowerLeg', 'RightFoot']];
  const out: FootPlant[] = [];
  for (const [upper, lower, foot] of legs) {
    const f = findBone(model, foot);
    if (!f || !findBone(model, upper) || !findBone(model, lower)) continue;
    out.push({ upper, lower, foot, pos: f.getWorldPosition(new THREE.Vector3()), quat: f.getWorldQuaternion(new THREE.Quaternion()) });
  }
  return out;
}
/** Two-bone IK. Feet stay on the planted spot (their height when the pose started). */
export function solveFootIk(model: THREE.Object3D, plants: FootPlant[]) {
  model.updateWorldMatrix(true, false);
  const fwd = _v5.set(0, 0, 1).applyQuaternion(model.getWorldQuaternion(_qc)).setY(0);
  if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, 1);
  fwd.normalize();
  for (const p of plants) {
    const upper = findBone(model, p.upper);
    const lower = findBone(model, p.lower);
    const foot = findBone(model, p.foot);
    if (!upper || !lower || !foot) continue;
    upper.updateWorldMatrix(true, true);
    const hip = upper.getWorldPosition(_v1);
    const knee = lower.getWorldPosition(_v2);
    const end = foot.getWorldPosition(_v3);
    const a = Math.max(0.05, hip.distanceTo(knee));
    const b = Math.max(0.05, knee.distanceTo(end));
    const target = p.pos;
    const dist = Math.min(a + b - 0.004, Math.max(Math.abs(a - b) + 0.004, hip.distanceTo(target)));
    const dir = _v4.copy(target).sub(hip);
    if (dir.lengthSq() < 1e-6) dir.set(0, -1, 0);
    dir.normalize();
    const pole = hip.clone().addScaledVector(fwd, 0.45).add(new THREE.Vector3(0, 0.15, 0));
    const side = _v2.copy(pole).sub(hip).cross(dir);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    const bend = _v3.crossVectors(dir, side).normalize();
    const cos = THREE.MathUtils.clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1);
    const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    const kneePos = hip.clone().addScaledVector(dir, cos * a).addScaledVector(bend, sin * a);
    swingBone(upper, kneePos);
    upper.updateWorldMatrix(true, true);
    swingBone(lower, target);
    lower.updateWorldMatrix(true, true);
    const parent = foot.parent;
    if (!parent) continue;
    parent.updateWorldMatrix(true, false);
    parent.getWorldQuaternion(_qa);
    foot.quaternion.copy(_qa.invert()).multiply(p.quat);
  }
}
function swingBone(bone: THREE.Object3D, worldPoint: THREE.Vector3) {
  const parent = bone.parent;
  if (!parent) return;
  bone.updateWorldMatrix(true, false);
  parent.updateWorldMatrix(true, false);
  const origin = bone.getWorldPosition(_v1);
  const desired = worldPoint.clone().sub(origin);
  if (desired.lengthSq() < 1e-8) return;
  desired.normalize();
  bone.getWorldQuaternion(_qb);
  const current = _v2.set(0, 1, 0).applyQuaternion(_qb).normalize();
  if (current.dot(desired) > 0.9995) return;
  _qc.setFromUnitVectors(current, desired);
  _qb.premultiply(_qc);
  parent.getWorldQuaternion(_qa);
  bone.quaternion.copy(_qa.invert()).multiply(_qb).normalize();
}

export function mirrorEuler(q: THREE.Quaternion) {
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  e.y = -e.y;
  e.z = -e.z;
  return new THREE.Quaternion().setFromEuler(e);
}

interface Run {
  clip: CustomClip;
  model: THREE.Object3D;
  anim: Anim;
  yawObj: THREE.Object3D;
  target: THREE.Vector3 | THREE.Object3D | null;
  weight: number;
  phase: 'in' | 'hold' | 'out';
  time: number;
  fadeOut: number;
  prev: (() => void) | null;
  clock: number;
  plants: FootPlant[] | null;
}
const runs = new WeakMap<object, Run>();

function hostOf(entity: object) {
  const e = entity as { obj?: THREE.Object3D | null; model?: THREE.Object3D | null; anim?: Anim | null };
  const model = (e.model as THREE.Object3D | null) || (e.obj as THREE.Object3D | null) || null;
  const anim = e.anim ?? null;
  const yawObj = (e.obj as THREE.Object3D | null) || model;
  return { model, anim, yawObj };
}
function keyOf(entity: object) {
  return hostOf(entity).model ?? entity;
}
function startRun(entity: object, clip: CustomClip, targetPos?: THREE.Vector3 | THREE.Object3D | null) {
  const { model, anim, yawObj } = hostOf(entity);
  if (!model || !anim || !yawObj) return false;
  stopCustomLibrary(entity, 0);
  const prev = anim.afterMix;
  const run: Run = {
    clip: normalize(JSON.parse(JSON.stringify(clip)) as CustomClip),
    model, anim, yawObj,
    target: targetPos ?? null,
    weight: 0,
    phase: 'in',
    time: 0,
    fadeOut: clip.fadeOut,
    prev: prev,
    clock: performance.now(),
    plants: clip.footIk !== false && clip.bodyMask === 'full' ? capturePlants(model) : null,
  };
  runs.set(model, run);
  anim.afterMix = () => stepRun(model, run);
  return true;
}
function stepRun(key: object, run: Run) {
  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0, (now - run.clock) / 1000));
  run.clock = now;
  const fadeIn = Math.max(0.15, run.clip.fadeIn);
  if (run.phase === 'in') {
    run.weight = Math.min(1, run.weight + dt / fadeIn);
    if (run.weight >= 1) run.phase = 'hold';
  } else if (run.phase === 'out') {
    run.weight = Math.max(0, run.weight - dt / Math.max(0.15, run.fadeOut));
  }
  if (run.phase !== 'out') {
    run.time += dt * Math.max(0.25, run.clip.speed);
    if (run.clip.category === 'anim' && !run.clip.loop && run.time >= run.clip.duration) run.phase = 'out';
  }
  blendLibraryPose(run.model, run.clip, run.clip.category === 'pose' ? 0 : run.time, run.weight);
  if (run.plants && run.clip.bodyMask === 'full') solveFootIk(run.model, run.plants);
  faceTarget(run, dt);
  if (run.phase === 'out' && run.weight <= 0.001) {
    run.anim.afterMix = run.prev;
    runs.delete(key);
    return;
  }
  run.prev?.();
}
function faceTarget(run: Run, dt: number) {
  if (run.clip.facingMode === 'keep' || !run.target) return;
  const t = run.target instanceof THREE.Object3D ? run.target.getWorldPosition(_v1) : _v1.copy(run.target);
  const p = run.yawObj.getWorldPosition(_v2);
  const dx = t.x - p.x, dz = t.z - p.z;
  if (dx * dx + dz * dz < 0.04) return;
  let want = Math.atan2(dx, dz) + THREE.MathUtils.degToRad(run.clip.facingYawOffset);
  if (run.clip.facingMode === 'backToTarget') want += Math.PI;
  const cur = run.yawObj.rotation.y;
  let d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
  const step = 8 * dt;
  if (Math.abs(d) > step) d = Math.sign(d) * step;
  run.yawObj.rotation.y = cur + d;
}

/** Play a saved clip by name. targetPos is optional: a point or an object to face. */
export function playCustomLibrary(entity: object, name: string, targetPos?: THREE.Vector3 | THREE.Object3D | null) {
  const clip = clipByName(name);
  if (!clip) return false;
  return startRun(entity, clip, targetPos);
}
/** Preview a clip that may not be saved yet. Same fade as playCustomLibrary. */
export function previewCustomClip(entity: object, clip: CustomClip, targetPos?: THREE.Vector3 | THREE.Object3D | null) {
  if (!clip.frames.length) return false;
  return startRun(entity, clip, targetPos);
}
/** Fade back to the locomotion clip. customFadeOut overrides the saved fade. */
export function stopCustomLibrary(entity: object, customFadeOut?: number) {
  const key = keyOf(entity);
  const run = runs.get(key);
  if (!run) return;
  if (customFadeOut === 0) {
    run.anim.afterMix = run.prev;
    runs.delete(key);
    return;
  }
  if (typeof customFadeOut === 'number') run.fadeOut = Math.min(1.2, Math.max(0.15, customFadeOut));
  run.phase = 'out';
}
export function customRun(entity: object) { return runs.get(keyOf(entity)) ?? null; }

export function putBone(frame: CustomFrame, name: string, q: THREE.Quaternion) {
  frame.bones[name] = [round(q.x), round(q.y), round(q.z), round(q.w)];
}
export function nearestFrame(clip: CustomClip, time: number) {
  if (clip.category === 'pose') return clip.frames[0];
  let best = clip.frames[0];
  let d = Infinity;
  for (const f of clip.frames) {
    const dd = Math.abs(f.time - time);
    if (dd < d) { d = dd; best = f; }
  }
  return d <= 0.05 ? best : null;
}
