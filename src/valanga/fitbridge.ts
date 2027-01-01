// Editor and runtime for weapon poses.
// Fucile and ascia of the raiders read and write the same book as the player. The bow stays the player's.
import * as THREE from 'three';
import { G } from './state';
import { customRun } from './customanims';
import { P, enterCar } from './player';
import { findBone, boneFromHero, boneToHero, type Anim } from './models';
import { ARM_BONES, RIFLE_BONES, TORSO_BONES, type RifleGrip, type SwingClip } from './leveldata';
import {
  applyFit, armFrozen, armSides, boneSide, captureBase, clipNames, copyGrip, dominantClip, dropGrip,
  enemyAnim, enemyModel, enemyRoot, enemyWeapon, gearTool, gearWho, gripAt, hideEnemy,
  putGrip, putGripAt, saveGear, showEnemy, useGear, applySwingPose, readColpoSwing, writeSwing, type ArmSide, type FitTool, type FitWho,
} from './gear';

let editing = false;
let preview = false;
let paused = true;
let clip = '';
let colpoGait: 'Idle' | 'Walk' | 'Jog' | 'Sprint' = 'Walk';
let colpoClock = 0;
const COLPO_BONES = [...ARM_BONES, ...TORSO_BONES];
export function colpoTime() { return colpoClock; }
export function colpoDur() { return readColpoSwing().dur || 2; }
export function colpoKeyTimes() { return readColpoSwing().keys.map((k) => k.t); }
function clampClock() {
  colpoClock = Math.min(colpoDur(), Math.max(0, colpoClock));
}
function paintAuthored() {
  const model = fitModel();
  if (model) applySwingPose(model, colpoClock);
  const weapon = fitWeapon();
  if (weapon) weapon.visible = true;
}
export function setColpoTime(t: number) {
  colpoClock = t;
  clampClock();
  paused = true;
  const anim = fitAnim();
  if (!anim || clip !== 'Colpo2') return;
  const leg = colpoLeg(anim);
  if (!leg) return;
  leg.act.paused = true;
  anim.phaseRate = 0;
  anim.update(0);
  paintAuthored();
}
export function setColpoDur(sec: number) {
  const s = readColpoSwing();
  const next = Math.min(5, Math.max(1, Math.round(sec * 10) / 10));
  const scale = s.dur > 0 ? next / s.dur : 1;
  s.dur = next;
  for (const k of s.keys) k.t = Math.round(Math.min(next, Math.max(0, k.t * scale)) * 20) / 20;
  writeSwing(s);
  clampClock();
  if (clip === 'Colpo2') setColpoTime(colpoClock);
}
function keyAt(s: SwingClip, t: number) {
  const stamp = Math.round(Math.min(s.dur, Math.max(0, t)) * 20) / 20;
  let key = s.keys.find((k) => Math.abs(k.t - stamp) < 0.03);
  if (!key) {
    if (s.keys.length >= 32) return null;
    key = { t: stamp, arms: {} };
    s.keys.push(key);
    s.keys.sort((a, b) => a.t - b.t);
  }
  return key;
}
function keyColpoBone(name: string, p: number[], q: number[]) {
  if (!(COLPO_BONES as readonly string[]).includes(name)) return;
  const s = readColpoSwing();
  const key = keyAt(s, colpoClock);
  if (!key) return;
  const r = (n: number) => Math.round(n * 10000) / 10000;
  key.arms[name] = { p: p.map(r), q: q.map(r) };
  writeSwing(s);
}
export function markColpoFrame() {
  const model = fitModel();
  if (!model || clip !== 'Colpo2') return false;
  const s = readColpoSwing();
  const key = keyAt(s, colpoClock);
  if (!key) return false;
  const r = (n: number) => Math.round(n * 10000) / 10000;
  for (const n of COLPO_BONES) {
    const b = findBone(model, n);
    if (!b) continue;
    let p = [b.position.x, b.position.y, b.position.z];
    let qq = [b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w];
    if (gearWho() === 'enemy') {
      const back = boneToHero(n, p, qq);
      if (!back) continue;
      p = back.p; qq = back.q;
    }
    key.arms[n] = { p: p.map(r), q: qq.map(r) };
  }
  writeSwing(s);
  return true;
}
export function deleteColpoFrame() {
  const s = readColpoSwing();
  const t = colpoClock;
  const next = s.keys.filter((k) => Math.abs(k.t - t) >= 0.03);
  if (next.length === s.keys.length) return false;
  s.keys = next;
  writeSwing(s);
  if (clip === 'Colpo2') setColpoTime(colpoClock);
  return true;
}
export function colpoGaitName() { return colpoGait; }
export function setColpoGait(name: string) {
  if (name !== 'Idle' && name !== 'Walk' && name !== 'Jog' && name !== 'Sprint') return;
  colpoGait = name;
  if (clip === 'Colpo2') showRifleClip('Colpo2', paused);
}

function asObj(v: unknown): THREE.Object3D | null {
  return v instanceof THREE.Object3D ? v : null;
}
export function fitWeapon(): THREE.Object3D | null {
  if (gearWho() === 'enemy') return enemyWeapon();
  if (gearTool() === 'axe') return asObj(P.axe);
  if (gearTool() === 'bow') return asObj(P.bow);
  if (gearTool() === 'arrow') return asObj(P.arrow);
  return asObj(P.rifle);
}
export function fitModel(): THREE.Object3D | null {
  return gearWho() === 'enemy' ? enemyModel() : asObj(P.model);
}
export function fitAnim(): Anim | null {
  return gearWho() === 'enemy' ? enemyAnim() : (P.anim instanceof Object ? P.anim as Anim : null);
}
function fitRoot(): THREE.Object3D {
  return gearWho() === 'enemy' ? enemyRoot() : P.obj;
}
export function capturePlayerBases() {
  const rifle = asObj(P.rifle), axe = asObj(P.axe), bow = asObj(P.bow), arrow = asObj(P.arrow);
  if (rifle) captureBase('player', 'rifle', rifle);
  if (axe) captureBase('player', 'axe', axe);
  if (bow) captureBase('player', 'bow', bow);
  if (arrow) captureBase('player', 'arrow', arrow);
}
export function useFit(who: FitWho, tool: FitTool) { useGear(who, tool); }

const boneOk = (name: string) => (RIFLE_BONES as readonly string[]).includes(name);
export function readRifleGrip(): RifleGrip | null {
  const w = fitWeapon();
  if (!w) return null;
  const q = w.quaternion;
  const r = (n: number) => Math.round(n * 10000) / 10000;
  const bone = w.parent?.name && boneOk(w.parent.name) ? w.parent.name : 'RightHand';
  return { bone, p: [r(w.position.x), r(w.position.y), r(w.position.z)], q: [r(q.x), r(q.y), r(q.z), r(q.w)], s: [r(w.scale.x), r(w.scale.y), r(w.scale.z)] };
}
export function rememberRifleGrip(name = clip) {
  if (!editing || !name) return;
  const g = readRifleGrip();
  if (!g) return;
  const prev = gripAt(gearWho(), gearTool(), name);
  const saved = copyGrip(prev);
  if (gearTool() !== 'arrow') {
    const arms = saved.arms;
    if (arms && Object.keys(arms).length) g.arms = arms;
    const sides = armSides(saved);
    if (typeof saved.freezeRight === 'boolean' || typeof saved.freezeLeft === 'boolean') {
      g.freezeRight = sides.right;
      g.freezeLeft = sides.left;
    }
    if (saved.freezeArms || sides.right || sides.left) g.freezeArms = sides.right || sides.left;
    if (saved.freezeBones?.length) g.freezeBones = saved.freezeBones.slice();
  }
  if (typeof saved.yaw === 'number') g.yaw = saved.yaw;
  if (typeof saved.laserH === 'number') g.laserH = saved.laserH;
  if (saved.laserGun) g.laserGun = true;
  if (typeof saved.laserLen === 'number') g.laserLen = saved.laserLen;
  putGrip(name, g);
}
/** horizontal facing of the player, degrees, saved on the bow pose of this clip */
export function poseYawDeg(name = clip): number {
  if (!name) return 0;
  const [pw, pt] = poseSlot();
  return gripAt(pw, pt, name).yaw || 0;
}
export function setPoseYaw(deg: number) {
  if (!clip) return;
  const [pw, pt] = poseSlot();
  const g = copyGrip(gripAt(pw, pt, clip));
  g.yaw = Math.round(deg * 10) / 10;
  writePose(clip, g);
  applyEditorYaw();
}
export function applyEditorYaw() {
  const model = asObj(P.model);
  if (!model) return;
  const bow = gearWho() === 'player' && (gearTool() === 'bow' || gearTool() === 'arrow');
  model.rotation.y = bow && editing ? THREE.MathUtils.degToRad(poseYawDeg()) : 0;
}
/** radians. Used in game so mira and mira con camminata keep the facing saved in the editor. */
export function bowFaceYaw(name: string): number {
  return THREE.MathUtils.degToRad(gripAt('player', 'bow', name).yaw || 0);
}
let copied: RifleGrip | null = null;
/** last pose copied, shared by fucile, ascia, arco, freccia e nemici */
export function copyCurrentPose() {
  rememberRifleGrip();
  if (!clip) return false;
  copied = copyGrip(gripAt(gearWho(), gearTool(), clip));
  return true;
}
export function pasteCurrentPose() {
  if (!copied || !clip) return false;
  const src = copyGrip(copied);
  const keepArms = gearTool() !== 'arrow';
  if (!keepArms) {
    delete src.arms;
    delete src.freezeArms;
    delete src.freezeRight;
    delete src.freezeLeft;
    delete src.freezeBones;
  } else if (!src.arms) {
    const prev = copyGrip(gripAt(gearWho(), gearTool(), clip));
    if (prev.arms) src.arms = prev.arms;
    if (typeof prev.freezeRight === 'boolean') src.freezeRight = prev.freezeRight;
    if (typeof prev.freezeLeft === 'boolean') src.freezeLeft = prev.freezeLeft;
    if (prev.freezeArms) src.freezeArms = true;
    if (prev.freezeBones?.length) src.freezeBones = prev.freezeBones.slice();
  }
  putGrip(clip, src);
  applyRifleGrip(gripAt(gearWho(), gearTool(), clip));
  poseArms(clip);
  parkMate(clip);
  return true;
}
const armRound = (n: number) => Math.round(n * 10000) / 10000;
function poseSlot(): [FitWho, FitTool] {
  const t = gearTool();
  return [gearWho(), t === 'arrow' ? 'bow' : t];
}
function writePose(name: string, g: RifleGrip) {
  const [pw, pt] = poseSlot();
  putGripAt(pw, pt, name, g);
}
export function rememberArmBone(obj: THREE.Object3D) {
  const torso = (TORSO_BONES as readonly string[]).includes(obj.name);
  if (!clip || (!(ARM_BONES as readonly string[]).includes(obj.name) && !torso)) return;
  const [pw, pt] = poseSlot();
  const g = copyGrip(gripAt(pw, pt, clip));
  const q = obj.quaternion;
  let p = [obj.position.x, obj.position.y, obj.position.z];
  let qq = [q.x, q.y, q.z, q.w];
  if (gearWho() === 'enemy') {
    const back = boneToHero(obj.name, p, qq);
    if (back) { p = back.p; qq = back.q; }
  }
  if (clip === 'Colpo2') {
    keyColpoBone(obj.name, p, qq);
    return;
  }
  g.arms = g.arms ?? {};
  g.arms[obj.name] = {
    p: [armRound(p[0]), armRound(p[1]), armRound(p[2])],
    q: [armRound(qq[0]), armRound(qq[1]), armRound(qq[2]), armRound(qq[3])],
  };
  if (!torso) {
    const side = boneSide(obj.name);
    const sides = armSides(g);
    const sideOn = side === 'right' ? sides.right : side === 'left' ? sides.left : false;
    if (!sideOn) {
      const set = new Set(g.freezeBones ?? []);
      set.add(obj.name);
      g.freezeBones = [...set];
    }
  }
  writePose(clip, g);
}
function captureSide(arms: Record<string, { p: number[]; q: number[] }>, side: ArmSide) {
  const model = fitModel();
  if (!model) return;
  const put = (o: THREE.Object3D) => {
    if (!o.name || boneSide(o.name) !== side || !(o as THREE.Bone).isBone) return;
    if (arms[o.name]) return;
    const q = o.quaternion;
    let p = [o.position.x, o.position.y, o.position.z];
    let qq = [q.x, q.y, q.z, q.w];
    if (gearWho() === 'enemy') {
      const back = boneToHero(o.name, p, qq);
      if (!back) return;
      p = back.p; qq = back.q;
    }
    arms[o.name] = {
      p: [armRound(p[0]), armRound(p[1]), armRound(p[2])],
      q: [armRound(qq[0]), armRound(qq[1]), armRound(qq[2]), armRound(qq[3])],
    };
  };
  for (const n of ARM_BONES) {
    if (!n.startsWith(side === 'right' ? 'Right' : 'Left')) continue;
    const b = findBone(model, n);
    if (b) put(b);
  }
  findBone(model, side === 'right' ? 'RightHand' : 'LeftHand')?.traverse((o) => put(o));
}
export function setArmFreeze(side: ArmSide, on: boolean) {
  if (!clip) return;
  const [pw, pt] = poseSlot();
  const g = copyGrip(gripAt(pw, pt, clip));
  const sides = armSides(g);
  sides[side] = on;
  g.freezeRight = sides.right;
  g.freezeLeft = sides.left;
  g.freezeArms = sides.right || sides.left;
  if (on) {
    g.arms = g.arms ?? {};
    captureSide(g.arms, side);
  }
  writePose(clip, g);
}
function captureBone(arms: Record<string, { p: number[]; q: number[] }>, name: string) {
  const model = fitModel();
  if (!model || arms[name]) return;
  const b = findBone(model, name);
  if (!b) return;
  const q = b.quaternion;
  let p = [b.position.x, b.position.y, b.position.z];
  let qq = [q.x, q.y, q.z, q.w];
  if (gearWho() === 'enemy') {
    const back = boneToHero(name, p, qq);
    if (!back) return;
    p = back.p; qq = back.q;
  }
  arms[name] = {
    p: [armRound(p[0]), armRound(p[1]), armRound(p[2])],
    q: [armRound(qq[0]), armRound(qq[1]), armRound(qq[2]), armRound(qq[3])],
  };
}
export function setBoneFreeze(name: string, on: boolean) {
  if (!clip || !(ARM_BONES as readonly string[]).includes(name)) return;
  const [pw, pt] = poseSlot();
  const g = copyGrip(gripAt(pw, pt, clip));
  const set = new Set(g.freezeBones ?? []);
  if (on) {
    set.add(name);
    g.arms = g.arms ?? {};
    captureBone(g.arms, name);
  } else set.delete(name);
  if (set.size) g.freezeBones = [...set];
  else delete g.freezeBones;
  writePose(clip, g);
}
export function boneFreezeState(): string[] {
  if (!clip) return [];
  const [pw, pt] = poseSlot();
  return gripAt(pw, pt, clip).freezeBones?.slice() ?? [];
}
export function rifleArmsFrozen() {
  if (!clip) return false;
  const [pw, pt] = poseSlot();
  const s = armSides(gripAt(pw, pt, clip));
  return s.right || s.left;
}
export function armFreezeState() {
  if (!clip) return { right: false, left: false };
  const [pw, pt] = poseSlot();
  return armSides(gripAt(pw, pt, clip));
}
export function clearArmPose(name = clip) {
  if (!name) return;
  const [pw, pt] = poseSlot();
  const g = copyGrip(gripAt(pw, pt, name));
  delete g.arms;
  g.freezeArms = false;
  g.freezeRight = false;
  g.freezeLeft = false;
  delete g.freezeBones;
  writePose(name, g);
}
function hang(boneName: string, keepWorld: boolean) {
  const w = fitWeapon();
  const model = fitModel();
  if (!w || !model) return;
  const bone = findBone(model, boneOk(boneName) ? boneName : 'RightHand');
  if (!bone || w.parent === bone) return;
  const world = new THREE.Matrix4();
  if (keepWorld) { fitRoot().updateMatrixWorld(true); world.copy(w.matrixWorld); }
  bone.add(w);
  if (keepWorld) {
    bone.updateWorldMatrix(true, false);
    bone.matrixWorld.clone().invert().multiply(world).decompose(w.position, w.quaternion, w.scale);
  }
}
export function applyRifleGrip(g: RifleGrip) {
  const w = fitWeapon();
  if (!w) return;
  hang(g.bone, false);
  w.position.set(g.p[0] || 0, g.p[1] || 0, g.p[2] || 0);
  w.quaternion.set(g.q[0] || 0, g.q[1] || 0, g.q[2] || 0, g.q[3] ?? 1).normalize();
  w.scale.set(g.s[0] || 1, g.s[1] || 1, g.s[2] || 1);
}
export function moveRifleBone(name: string) { hang(name, true); }
export function resetRifleGrip(name = clip) {
  if (!name) return;
  dropGrip(name);
  applyRifleGrip(gripAt(gearWho(), gearTool(), name));
}
/** current clip back to the file: torso, shoulders, arms, hands and the weapon, before any editor pose */
export function resetAnimPose(name = clip) {
  if (!name) return;
  if (gearTool() === 'arrow') {
    const g = copyGrip(gripAt(poseSlot()[0], poseSlot()[1], name));
    delete g.arms;
    g.freezeArms = false;
    g.freezeRight = false;
    g.freezeLeft = false;
    delete g.freezeBones;
    writePose(name, g);
  }
  dropGrip(name);
  applyRifleGrip(gripAt(gearWho(), gearTool(), name));
  resampleClip(name);
  parkMate(name);
}
function resampleClip(name: string) {
  const anim = fitAnim();
  const act = anim?.acts[name];
  if (!anim || !act) return;
  const hold = paused;
  const t0 = act.time;
  const acc0 = anim.acc;
  const dur = Math.max(0.05, act.getClip().duration);
  act.enabled = true;
  act.paused = false;
  if (!act.isScheduled()) act.play();
  anim.phaseRate = 0;
  anim.acc = acc0 + 0.17;
  act.time = (t0 + 0.05) % dur;
  anim.update(0.001);
  anim.phaseRate = 0;
  anim.acc = acc0;
  act.time = t0;
  anim.update(0.001);
  act.paused = hold;
  anim.phaseRate = 0;
}
export async function commitRifleGrips() {
  rememberRifleGrip();
  return saveGear();
}
function poseArms(name: string) {
  const [pw, pt] = poseSlot();
  const g = gripAt(pw, pt, name);
  const model = fitModel();
  if (!g.arms || !model) return;
  for (const bn in g.arms) {
    const torso = (TORSO_BONES as readonly string[]).includes(bn);
    if (!torso && !armFrozen(g, bn)) continue;
    const b = findBone(model, bn);
    const a = g.arms[bn];
    if (!b) continue;
    let px = a.p[0] || 0, py = a.p[1] || 0, pz = a.p[2] || 0;
    let qx = a.q[0] || 0, qy = a.q[1] || 0, qz = a.q[2] || 0, qw = a.q[3] ?? 1;
    if (pw === 'enemy') {
      const m = boneFromHero(bn, [px, py, pz], [qx, qy, qz, qw]);
      px = m.p[0]; py = m.p[1]; pz = m.p[2];
      qx = m.q[0]; qy = m.q[1]; qz = m.q[2]; qw = m.q[3];
    }
    b.quaternion.set(qx, qy, qz, qw);
    b.position.set(px, py, pz);
  }
}
function poseHeldArms(name: string) {
  const [pw, pt] = poseSlot();
  const g = gripAt(pw, pt, name);
  const model = fitModel();
  if (!g.arms || !model) return;
  for (const bn in g.arms) {
    if (!armFrozen(g, bn)) continue;
    const b = findBone(model, bn);
    const a = g.arms[bn];
    if (!b) continue;
    let px = a.p[0] || 0, py = a.p[1] || 0, pz = a.p[2] || 0;
    let qx = a.q[0] || 0, qy = a.q[1] || 0, qz = a.q[2] || 0, qw = a.q[3] ?? 1;
    if (pw === 'enemy') {
      const m = boneFromHero(bn, [px, py, pz], [qx, qy, qz, qw]);
      px = m.p[0]; py = m.p[1]; pz = m.p[2];
      qx = m.q[0]; qy = m.q[1]; qz = m.q[2]; qw = m.q[3];
    }
    b.quaternion.set(qx, qy, qz, qw);
    b.position.set(px, py, pz);
  }
}
function enemyColpoOn() {
  return gearWho() === 'enemy' && gearTool() === 'axe';
}
function showEnemyColpo(anim: Anim, hold: boolean) {
  const idle = anim.acts.Idle;
  const up = anim.upperAct('Axe');
  if (!idle || !up) return false;
  for (const o of anim.ones) o.active = false;
  idle.reset();
  idle.setLoop(THREE.LoopRepeat, Infinity);
  idle.clampWhenFinished = false;
  idle.paused = false;
  idle.timeScale = 1;
  idle.enabled = true;
  up.reset();
  up.setLoop(THREE.LoopRepeat, Infinity);
  up.clampWhenFinished = false;
  up.paused = false;
  up.timeScale = 1;
  up.enabled = true;
  up.play();
  up.setEffectiveWeight(0.985 / 0.015);
  anim.blend({ Idle: 1 }, 0.12);
  anim.phaseRate = 0;
  for (let i = 0; i < 8; i++) anim.update(0.04);
  idle.paused = hold;
  up.paused = hold;
  applyRifleGrip(gripAt(gearWho(), gearTool(), 'Axe'));
  poseHeldArms('Axe');
  applyEditorYaw();
  const w = fitWeapon();
  if (w) w.visible = true;
  return true;
}
export function rifleEditorClip() { return clip; }
export function showRifleClip(name: string, hold: boolean) {
  paused = hold;
  clip = name;
  const anim = fitAnim();
  if (!anim) return false;
  if (name === 'AimWalk') return showAimWalk(anim, hold);
  if (name === 'Colpo2') return showColpo2(anim, hold);
  if (name === 'Axe' && enemyColpoOn()) return showEnemyColpo(anim, hold);
  if (!anim.acts[name]) return false;
  for (const o of anim.ones) o.active = false;
  const act = anim.acts[name];
  act.reset();
  act.setLoop(THREE.LoopRepeat, Infinity);
  act.clampWhenFinished = false;
  act.paused = false;
  act.timeScale = 1;
  act.enabled = true;
  anim.blend({ [name]: 1 }, 0.12);
  for (let i = 0; i < 8; i++) anim.update(0.04);
  act.paused = hold;
  applyRifleGrip(gripAt(gearWho(), gearTool(), name));
  poseArms(name);
  parkMate(name);
  applyEditorYaw();
  const w = fitWeapon();
  if (w) w.visible = true;
  return true;
}
function aimWalkLeg(anim: Anim) {
  if (gearWho() === 'enemy' && anim.acts.NativeWalk) return { key: 'NativeWalk', act: anim.acts.NativeWalk };
  if (anim.acts.Walk) return { key: 'Walk', act: anim.acts.Walk };
  return null;
}
function showAimWalk(anim: Anim, hold: boolean) {
  const leg = aimWalkLeg(anim);
  const aim = anim.acts.Aim;
  if (!leg || !aim) return false;
  const walk = leg.act;
  for (const o of anim.ones) o.active = false;
  for (const a of [walk, aim]) {
    a.reset();
    a.setLoop(THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = false;
    a.paused = false;
    a.timeScale = 1;
    a.enabled = true;
  }
  anim.blend({ [leg.key]: 0.62, Aim: 0.38 }, 0.12);
  for (let i = 0; i < 8; i++) anim.update(0.04);
  walk.paused = hold;
  aim.paused = hold;
  applyRifleGrip(gripAt(gearWho(), gearTool(), 'AimWalk'));
  poseArms('AimWalk');
  parkMate('AimWalk');
  applyEditorYaw();
  const w = fitWeapon();
  if (w) w.visible = true;
  return true;
}
function colpoLeg(anim: Anim) {
  const act = anim.acts[colpoGait];
  if (act) return { key: colpoGait, act };
  if (anim.acts.Walk) return { key: 'Walk' as const, act: anim.acts.Walk };
  if (anim.acts.Idle) return { key: 'Idle' as const, act: anim.acts.Idle };
  return null;
}
function paintColpo() {
  paintAuthored();
}
function showColpo2(anim: Anim, hold: boolean) {
  const leg = colpoLeg(anim);
  if (!leg) return false;
  for (const o of anim.ones) o.active = false;
  const act = leg.act;
  act.reset();
  act.setLoop(THREE.LoopRepeat, Infinity);
  act.clampWhenFinished = false;
  act.paused = false;
  act.timeScale = 1;
  act.enabled = true;
  anim.blend({ [leg.key]: 1 }, 0.12);
  for (let i = 0; i < 8; i++) anim.update(0.04);
  act.paused = hold;
  applyRifleGrip(gripAt(gearWho(), gearTool(), 'Colpo2'));
  paintColpo();
  applyEditorYaw();
  return true;
}
function parkMate(name: string) {
  if (gearTool() !== 'bow' && gearTool() !== 'arrow') return;
  const model = fitModel();
  if (!model) return;
  const otherTool = gearTool() === 'bow' ? 'arrow' as const : 'bow' as const;
  const other = otherTool === 'bow' ? asObj(P.bow) : asObj(P.arrow);
  if (!other) return;
  other.visible = true;
  applyFit(model, other, 'player', otherTool, name, 0, true);
}
export function stepRifleEditor(dt: number) {
  if (!editing || !clip) return false;
  const anim = fitAnim();
  if (!anim) return false;
  if (clip === 'Colpo2') {
    const leg = colpoLeg(anim);
    if (!leg) return false;
    if (paused) return false;
    const act = leg.act;
    act.paused = false;
    const speed = colpoGait === 'Walk' || colpoGait === 'Jog' || colpoGait === 'Sprint';
    if (speed && anim.sync?.includes(leg.key)) {
      const cyc = anim.syncCyc?.[leg.key] ?? 1;
      anim.phaseRate = cyc / Math.max(0.05, act.getClip().duration);
      act.timeScale = 0;
    } else {
      anim.phaseRate = 0;
      act.timeScale = 1;
    }
    const dur = colpoDur();
    colpoClock += dt;
    if (colpoClock > dur) colpoClock = colpoClock % dur;
    anim.update(dt);
    paintAuthored();
    return false;
  }
  if (clip === 'Axe' && enemyColpoOn()) {
    const idle = anim.acts.Idle;
    const up = anim.upperAct('Axe');
    if (!idle || !up) return false;
    const playing = !paused;
    idle.paused = !playing;
    up.paused = !playing;
    anim.phaseRate = 0;
    if (playing) { idle.timeScale = 1; up.timeScale = 1; }
    up.setEffectiveWeight(0.985 / 0.015);
    anim.update(playing ? dt : 0);
    poseHeldArms('Axe');
    const w = fitWeapon();
    if (w) w.visible = true;
    return false;
  }
  if (clip === 'AimWalk') {
    const leg = aimWalkLeg(anim);
    const aim = anim.acts.Aim;
    if (!leg || !aim) return false;
    const walk = leg.act;
    const playing = !paused;
    walk.paused = !playing;
    aim.paused = !playing;
    if (playing && anim.sync?.includes(leg.key)) {
      const cyc = anim.syncCyc?.[leg.key] ?? 1;
      anim.phaseRate = cyc / Math.max(0.05, walk.getClip().duration);
      walk.timeScale = 0;
      aim.timeScale = 1;
    } else {
      anim.phaseRate = 0;
      if (playing) { walk.timeScale = 1; aim.timeScale = 1; }
    }
    anim.update(playing ? dt : 0);
    poseArms(clip);
    const w = fitWeapon();
    if (w) w.visible = true;
    parkMate(clip);
    return false;
  }
  const act = anim.acts[clip];
  if (!act) return false;
  const playing = !paused;
  act.paused = !playing;
  const speed = clip === 'Walk' ? 1.6 : clip === 'Jog' ? 3.2 : clip === 'Sprint' ? 4.8 : 0;
  if (playing && speed && anim.sync?.includes(clip)) {
    const cyc = anim.syncCyc?.[clip] ?? 1;
    anim.phaseRate = cyc / Math.max(0.05, act.getClip().duration);
    act.timeScale = 0;
  } else {
    anim.phaseRate = 0;
    if (playing) act.timeScale = 1;
  }
  anim.update(playing ? dt : 0);
  poseArms(clip);
  const w = fitWeapon();
  if (w) w.visible = true;
  parkMate(clip);
  return false;
}
export function setRiflePaused(on: boolean) { paused = on; }
export function setRifleEditing(on: boolean) {
  editing = on;
  const w = fitWeapon();
  if (on && (gearTool() === 'bow' || gearTool() === 'arrow')) {
    if (P.bow) P.bow.visible = true;
    if (P.arrow) P.arrow.visible = true;
  } else if (on && w) w.visible = true;
}
export function setRiflePreview(on: boolean) { preview = on; }
export function seatForVehicleTest() {
  enterCar();
  return !!P.inCar;
}
function heldVis() {
  const rifle = asObj(P.rifle), axe = asObj(P.axe), bow = asObj(P.bow), arrow = asObj(P.arrow);
  const run = customRun(P);
  const pose = run?.clip.name.trim().toLowerCase() ?? '';
  const crafting = !!P.craftPose || !!P.warmHands || pose === 'crafting oggetto' || pose === 'accensione fuoco' || pose === 'scaldarsi le mani';
  const torch = asObj(P.torch);
  if (crafting) {
    if (rifle) rifle.visible = false;
    if (axe) axe.visible = false;
    if (bow) bow.visible = false;
    if (arrow) arrow.visible = false;
    if (torch) torch.visible = false;
    return { rifle, axe, bow, arrow, rifleOn: false, axeOn: false, bowOn: false };
  }
  const tool = gearTool();
  const rifleOn = !!(rifle && (G.held === 'rifle' || (preview && tool === 'rifle')) && !G.torchLit);
  const axeOn = !!(axe && G.held === 'axe' && !preview && !G.torchLit);
  const bowOn = !!(bow && (G.held === 'bow' || (preview && (tool === 'bow' || tool === 'arrow'))) && !G.torchLit);
  if (rifle) rifle.visible = rifleOn && !bowOn;
  if (axe) axe.visible = axeOn && !bowOn && !rifleOn;
  if (bow) bow.visible = bowOn;
  if (arrow) arrow.visible = bowOn && G.inv.count('arrow') > 0;
  if (torch) torch.visible = !!G.torchLit;
  return { rifle, axe, bow, arrow, rifleOn, axeOn, bowOn };
}
function gearPose(anim: Anim, names: readonly string[], fallback: string) {
  const armed = G.held === 'rifle' || G.held === 'bow' || G.held === 'axe';
  if (G.held === 'rifle' && (P.shotPose ?? 0) > 0) return 'Shoot';
  if (armed && (G.held === 'rifle' || G.held === 'bow') && anim.shotKick() > 0.15) return 'Shoot';
  if (armed && P.aiming) return P.speed > 0.2 ? 'AimWalk' : 'Aim';
  return dominantClip(anim, names, fallback);
}
/** in play, only the weapon in hand uses its own poses. The editor preview is the only exception. */
export function followGear(dt: number) {
  const model = asObj(P.model);
  const anim = P.anim instanceof Object ? P.anim as Anim : null;
  if (editing || !model || !anim || P.dead || P.inCar) return;
  if ((P.shotPose ?? 0) > 0) P.shotPose = Math.max(0, P.shotPose - dt);
  const { rifle, axe, bow, arrow, rifleOn, axeOn, bowOn } = heldVis();
  if (bowOn && bow) {
    const pose = gearPose(anim, ['Idle', 'Walk', 'Jog', 'Sprint', 'Shoot'], 'Idle');
    const kick = pose === 'Shoot';
    applyFit(model, bow, 'player', 'bow', pose, dt, kick);
    if (arrow && arrow.visible) applyFit(model, arrow, 'player', 'arrow', pose, dt, true);
  } else if (rifleOn && rifle) {
    const pose = gearPose(anim, ['Idle', 'Walk', 'Jog', 'Sprint', 'Shoot'], 'Idle');
    applyFit(model, rifle, 'player', 'rifle', pose, dt, false, pose === 'Shoot');
  } else if (axeOn && axe) {
    const pose = anim.holdClip === 'Chop' ? 'Chop' : gearPose(anim, ['Idle', 'Walk', 'Jog', 'Sprint', 'Axe', 'Chop', 'Attack'], 'Idle');
    applyFit(model, axe, 'player', 'axe', pose, dt);
  }
}
export function riflePreviewOn() { return preview; }
/** leaving the editor: the mesh follows the real inventory, unless Prova is on */
export function releaseEditorWeapon() {
  editing = false;
  heldVis();
}
export function placeEnemy(at: THREE.Vector3, heading: number) {
  showEnemy(at, heading);
  const m = asObj(P.model);
  if (m) m.visible = false;
}
export function clearEnemy() {
  hideEnemy();
  const m = asObj(P.model);
  if (m) m.visible = true;
}
