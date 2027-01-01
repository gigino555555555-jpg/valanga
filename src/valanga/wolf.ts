import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { G } from './state';
import { gltfs } from './models';
import { normalAt, PLAY, snowThick } from './terrain';
import { navLineBlocked, navFlowAt, navMayChase, navShoreDir, NAV_FAR } from './nav';
import { settleAgentY } from './steer';
import { addCircle, moveCircle } from './collide';
import { angleDiff, clamp } from './util';
import { sfx } from './audio';
import { stampOval, trailAt, tossClumps } from './snowlayer';
import { fires, type Fire } from './entities';
import { cookFire } from './cook';
import { gameDelta } from './time';
import type { Animal } from './actors';
import { faunaSuspended } from './blizzard';

/** feet of the Meshy wolf sit at about y = -0.65; the rig faces +Z */
const FOOT = 0.65;
const FADE = 0.18;
const CLIPS = [
  'wolf_idle1', 'wolf_idle2',
  'wolf_walk_fight_forward', 'wolf_walk_fight_back', 'wolf_run_fight_forward',
  'wolf_jump_start', 'wolf_jump_loop', 'wolf_jump_end',
  'wolf_hurt', 'wolf_dead',
] as const;
const ONCE = new Set(['wolf_dead', 'wolf_hurt', 'wolf_jump_start', 'wolf_jump_loop', 'wolf_jump_end']);
const WALK_MS = 1.45;
const RUN_MS = 5.2;
const LEAP_START = 0.27;
const LEAP_AIR = 0.27;
const LEAP_END = 0.67;
const LEAP_AIR_AT = LEAP_START + LEAP_AIR;
const LEAP_TOTAL = LEAP_AIR_AT + LEAP_END;
const SIEGE_LIMIT = 3600;
const FIRE_KEEP = 2.2;

const _up = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
const _pq = new THREE.Quaternion();
const _hip = new THREE.Vector3();

interface Focus {
  pos: THREE.Vector3;
  inCar: boolean;
  torch: boolean;
  heading: number;
  hurt: (d: number, cause: string) => void;
  dmg: number;
}
interface Camp { x: number; z: number; r: number; d: number }
interface Leap { ox: number; oz: number; tx: number; tz: number; hit: boolean }

export class WolfAnim {
  mixer: THREE.AnimationMixer;
  acts: Partial<Record<string, THREE.AnimationAction>> = {};
  cur = '';
  constructor(root: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.mixer = new THREE.AnimationMixer(root);
    for (const name of CLIPS) {
      const clip = THREE.AnimationClip.findByName(clips, name);
      if (!clip) continue;
      const act = this.mixer.clipAction(clip);
      act.enabled = true;
      act.setEffectiveWeight(0);
      act.play();
      this.acts[name] = act;
    }
    const idle = this.acts.wolf_idle1;
    if (idle) {
      idle.setEffectiveWeight(1);
      idle.time = Math.random() * idle.getClip().duration;
      this.cur = 'wolf_idle1';
    }
  }
  play(name: string, fade = FADE) {
    if (name === this.cur) return;
    const next = this.acts[name];
    if (!next) return;
    const once = ONCE.has(name);
    next.reset();
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    next.enabled = true;
    next.setEffectiveWeight(1);
    next.play();
    const prev = this.acts[this.cur];
    if (prev && prev !== next) prev.crossFadeTo(next, fade, false);
    else next.fadeIn(fade);
    this.cur = name;
  }
  /** paws match the real clip cadence: walk 1.45 m/s, run 5.2 m/s */
  pace(speed: number) {
    const a = this.acts[this.cur];
    if (!a) return;
    const run = this.cur.includes('run');
    const walk = this.cur.includes('walk');
    const nom = run ? RUN_MS : walk ? WALK_MS : 0;
    a.setEffectiveTimeScale(nom > 0 ? clamp(speed / nom, 0.82, 1.25) : 1);
  }
  update(dt: number) { this.mixer.update(dt); }
}

export function buildWolf(): { obj: THREE.Group; wanim: WolfAnim } | null {
  const g = gltfs.wolf;
  if (!g?.scene) return null;
  const model = SkeletonUtils.clone(g.scene);
  const drop: THREE.Object3D[] = [];
  model.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; }
    if ((o as THREE.Light).isLight || (o as THREE.Camera).isCamera) drop.push(o);
  });
  for (const o of drop) o.parent?.remove(o);
  model.position.y = FOOT;
  const obj = new THREE.Group();
  obj.add(model);
  return { obj, wanim: new WolfAnim(model, g.animations) };
}

export function armWolf(a: Animal) {
  a.col = addCircle(a.pos.x, a.pos.z, 0.5, 'wolf', a);
}

let packAttack: Animal | null = null;
let packCd = 4.5;
let lastAttacker: Animal | null = null;
let ringSpin = 0;
let campLock: { x: number; z: number } | null = null;
let campHeld = false;
let siegeT = 0;
let huntBan = 0;
let returnCamp: { x: number; z: number } | null = null;

function attackCd() { return 4.5 + Math.random() * 1.5; }
function engaged(a: Animal) {
  return a.state === 'stalk' || a.state === 'attack' || a.state === 'leap';
}
function release(a: Animal | null, cd: number | false) {
  if (!a || packAttack !== a) return;
  packAttack = null;
  lastAttacker = a;
  if (cd !== false) packCd = Math.max(packCd, cd);
}
function inAir(a: Animal) {
  return a.state === 'leap' && (a.hop ?? 0) >= LEAP_START && (a.hop ?? 0) < LEAP_AIR_AT;
}
function living(all: Animal[]) {
  const out: Animal[] = [];
  for (const w of all) if (w.type === 'wolf' && !w.dead && w.wanim) out.push(w);
  return out;
}

export function noteWolfDeath(a: Animal) {
  a.speed = 0; a.hop = 0; a.atk = undefined; a.state = 'dead';
  if (a.col) a.col.active = false;
  if (packAttack === a) release(a, attackCd());
  a.wanim?.play('wolf_dead', 0.12);
}
export function dropWolf(a: Animal) {
  if (a.col) a.col.active = false;
  if (packAttack === a) release(a, false);
}
/** 0.45s hurt clip, then the pack AI resumes. Never a stuck pose. */
export function noteWolfHit(a: Animal) {
  if (a.dead || a.state === 'dead') return;
  if (engaged(a) || packAttack === a) release(a, attackCd());
  a.state = 'hurt';
  a.timer = 0.45;
  a.hop = 0;
  a.atk = undefined;
  a.speed = 0;
  a.wanim?.play('wolf_hurt', 0.06);
}
export function wolfHuntPaused() { return huntBan > 0; }
export function takeWolfReturn(): { x: number; z: number } | null {
  if (huntBan > 0 || !returnCamp) return null;
  const c = returnCamp;
  returnCamp = null;
  return c;
}

function slerpYaw(from: number, to: number, dt: number, k: number) {
  return from + angleDiff(from, to) * (1 - Math.exp(-dt * k));
}
function yawOf(x: number, z: number) { return Math.atan2(x, z); }
function blaze(f: Fire) {
  if (f.fuel <= 0) return 0;
  return f.raider ? 1 : Math.min(1, f.fuel / 0.22);
}
function meatNear() {
  return (G.inv?.count?.('raw') ?? 0) > 0 || !!cookFire();
}
function facingDot(a: Animal, focus: { pos: THREE.Vector3; heading: number }) {
  const dx = a.pos.x - focus.pos.x, dz = a.pos.z - focus.pos.z;
  const d = Math.hypot(dx, dz) || 1;
  return { d, dot: (dx / d) * Math.sin(focus.heading) + (dz / d) * Math.cos(focus.heading) };
}
function segmentNear(x: number, z: number, tx: number, tz: number, cx: number, cz: number, keep: number) {
  const vx = tx - x, vz = tz - z;
  const l2 = vx * vx + vz * vz;
  let t = 0;
  if (l2 > 1e-6) t = ((cx - x) * vx + (cz - z) * vz) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x + vx * t - cx, z + vz * t - cz) < keep;
}
function ringTangent(x: number, z: number, cx: number, cz: number, want: number) {
  const dx = x - cx, dz = z - cz;
  const r = Math.hypot(dx, dz) || 1;
  const ang = Math.atan2(dx, dz);
  const turn = Math.atan2(Math.sin(want - ang), Math.cos(want - ang));
  const sign = turn >= 0 ? 1 : -1;
  return Math.atan2((dz / r) * sign, -(dx / r) * sign);
}
function leapArc(t: number) {
  if (t < LEAP_START) return Math.sin((t / LEAP_START) * Math.PI) * 0.18;
  if (t < LEAP_AIR_AT) return Math.sin(((t - LEAP_START) / LEAP_AIR) * Math.PI) * 1.35;
  const u = clamp((t - LEAP_AIR_AT) / (LEAP_END * 0.45), 0, 1);
  return (1 - u) * 0.22;
}
function holdClip(a: Animal) {
  return ((a.idleN ?? 0) & 1) ? 'wolf_idle2' : 'wolf_idle1';
}
function activeCamp(px: number, pz: number): Camp | null {
  let locked: Camp | null = null;
  let nearest: Camp | null = null;
  for (const f of fires) {
    const k = blaze(f);
    if (k <= 0) continue;
    const r = 7.5 * k;
    const d = Math.hypot(f.pos.x - px, f.pos.z - pz);
    const c: Camp = { x: f.pos.x, z: f.pos.z, r, d };
    if (!nearest || d < nearest.d) nearest = c;
    if (campLock && Math.hypot(f.pos.x - campLock.x, f.pos.z - campLock.z) < 2) locked = c;
  }
  if (locked && locked.d < locked.r + 9) return locked;
  if (nearest && nearest.d < nearest.r + 5.5) return nearest;
  return null;
}
function orderLeave(all: Animal[], camp: Camp) {
  huntBan = (2 + Math.random()) * 3600;
  siegeT = 0;
  campLock = null;
  returnCamp = { x: camp.x, z: camp.z };
  const wolves = living(all);
  const base = Math.random() * Math.PI * 2;
  let i = 0;
  for (const w of wolves) {
    if (inAir(w)) continue;
    const ang = base + (i / Math.max(1, wolves.length)) * Math.PI * 2;
    let x = camp.x + Math.sin(ang) * (36 + Math.random() * 4);
    let z = camp.z + Math.cos(ang) * (36 + Math.random() * 4);
    const rr = Math.hypot(x, z);
    if (rr > PLAY - 6) { x *= (PLAY - 6) / rr; z *= (PLAY - 6) / rr; }
    w.tx = x; w.tz = z;
    w.state = 'LEAVE_CAMP';
    w.timer = 45;
    w.atk = undefined;
    if (packAttack === w) release(w, false);
    i++;
  }
}

/** slots on a fan 2.2m ahead of the player, so a sprint is cut off at the flanks */
function ringPoint(a: Animal, all: Animal[], focus: { pos: THREE.Vector3; heading: number }, fire: boolean) {
  const pack = living(all);
  const n = Math.max(1, pack.length);
  let i = pack.indexOf(a);
  if (i < 0) i = 0;
  const ang = (i / n) * Math.PI * 2 + ringSpin;
  const rad = fire ? 8.2 : 6.5 + (i % 4) * 0.433;
  const cx = focus.pos.x + Math.sin(focus.heading) * 2.2;
  const cz = focus.pos.z + Math.cos(focus.heading) * 2.2;
  return { ang, rad, x: cx + Math.sin(ang) * rad, z: cz + Math.cos(ang) * rad, cx, cz };
}

export function directPack(dt: number, all: Animal[], focus: { pos: THREE.Vector3; heading: number; torch: boolean; inCar: boolean }) {
  ringSpin += dt * 0.12;
  if (packCd > 0) packCd -= dt;
  if (huntBan > 0) huntBan = Math.max(0, huntBan - gameDelta(dt));
  if (faunaSuspended()) { if (packAttack) release(packAttack, false); return; }
  if (focus.inCar) { if (packAttack) release(packAttack, attackCd()); return; }
  if (huntBan > 0) {
    campLock = null; campHeld = false;
    if (packAttack && !inAir(packAttack)) release(packAttack, false);
    return;
  }
  const camp = activeCamp(focus.pos.x, focus.pos.z);
  campLock = camp ? { x: camp.x, z: camp.z } : null;
  if (camp) {
    campHeld = true;
    if (packAttack && !inAir(packAttack)) release(packAttack, false);
    if (living(all).length) siegeT += gameDelta(dt);
    if (siegeT >= SIEGE_LIMIT) orderLeave(all, camp);
    return;
  }
  if (campHeld) {
    campHeld = false;
    siegeT = 0;
    packCd = 0;
    let pick: Animal | null = null, best = 22;
    for (const w of living(all)) {
      if (w.state === 'flee' || w.state === 'LEAVE_CAMP' || w.state === 'hurt' || inAir(w)) continue;
      const d = Math.hypot(w.pos.x - focus.pos.x, w.pos.z - focus.pos.z);
      if (d < best) { pick = w; best = d; }
    }
    if (pick) {
      packAttack = pick;
      pick.state = 'attack';
      pick.timer = 3.2;
      pick.hop = 0;
      pick.atk = undefined;
      sfx.wolfAttack();
    }
    return;
  }
  if (packAttack && (packAttack.dead || !engaged(packAttack))) {
    packAttack = null;
    packCd = Math.max(packCd, attackCd());
  }
  if (packAttack || packCd > 0) return;
  const smell = meatNear();
  let best: Animal | null = null, bestD = smell ? 18 : 12;
  let solo: Animal | null = null, soloD = bestD;
  for (const w of living(all)) {
    if (w.state === 'retreat' || w.state === 'flee' || w.state === 'hurt' || w.state === 'LEAVE_CAMP' || w.state === 'back') continue;
    if (w.zone && !navMayChase('fauna', w.pos.x, w.pos.z, focus.pos.x, focus.pos.z)) continue;
    const { d, dot } = facingDot(w, focus);
    if (focus.torch && d < 12 && dot > 0.45) continue;
    if (navLineBlocked('fauna', w.pos.x, w.pos.z, focus.pos.x, focus.pos.z)) continue;
    if (w === lastAttacker) { if (d < soloD) { solo = w; soloD = d; } continue; }
    if (d < bestD) { best = w; bestD = d; }
  }
  const pick = best ?? solo;
  if (!pick) return;
  packAttack = pick;
  pick.state = 'stalk';
  pick.timer = 0.8;
  pick.hop = 0;
  pick.atk = undefined;
  pick.speed = 0;
}

function blocked(ox: number, oz: number, nx: number, nz: number) {
  return Math.hypot(nx - ox, nz - oz) > 1e-4 && navLineBlocked('fauna', ox, oz, nx, nz);
}
/** hard cap at 6.2 m/s, and never a step that enters a red cell */
function commitStep(a: Animal, ox: number, oz: number, dt: number) {
  if (!Number.isFinite(a.pos.x) || !Number.isFinite(a.pos.z)) { a.pos.x = ox; a.pos.z = oz; return; }
  const maxStep = 6.2 * Math.min(Math.max(dt, 0), 0.05);
  let dx = a.pos.x - ox, dz = a.pos.z - oz;
  let len = Math.hypot(dx, dz);
  if (len > maxStep && len > 1e-8) {
    const s = maxStep / len;
    dx *= s; dz *= s; len = maxStep;
    a.pos.x = ox + dx; a.pos.z = oz + dz;
  }
  if (blocked(ox, oz, a.pos.x, a.pos.z)) {
    a.pos.x = ox; a.pos.z = oz;
    const shore = navShoreDir('fauna', ox, oz);
    if (shore && shore.dist < NAV_FAR && (shore.x !== 0 || shore.z !== 0) && len > 1e-4) {
      const nx = ox + shore.x * len, nz = oz + shore.z * len;
      if (!blocked(ox, oz, nx, nz)) { a.pos.x = nx; a.pos.z = nz; }
    }
  }
  const rr = Math.hypot(a.pos.x, a.pos.z);
  if (rr > PLAY - 1) {
    const k = (PLAY - 1) / rr;
    const nx = a.pos.x * k, nz = a.pos.z * k;
    if (!blocked(ox, oz, nx, nz)) { a.pos.x = nx; a.pos.z = nz; }
    else { a.pos.x = ox; a.pos.z = oz; }
  }
}
function separate(a: Animal, all: Animal[]) {
  if ((a.speed ?? 0) < 0.2 || a.state === 'stalk_hold' || a.state === 'hurt' || a.state === 'stalk') return;
  for (const o of all) {
    if (o === a || o.dead || o.type !== 'wolf') continue;
    const ox = a.pos.x - o.pos.x, oz = a.pos.z - o.pos.z;
    const d = Math.hypot(ox, oz);
    if (d < 1.65 && d > 0.05) {
      a.pos.x += (ox / d) * (1.65 - d) * 0.4;
      a.pos.z += (oz / d) * (1.65 - d) * 0.4;
    }
  }
}
function pushOffFires(a: Animal) {
  if (inAir(a)) return;
  for (const f of fires) {
    if (f.fuel <= 0) continue;
    const dx = a.pos.x - f.pos.x, dz = a.pos.z - f.pos.z;
    const d = Math.hypot(dx, dz);
    if (d >= FIRE_KEEP) continue;
    const l = d > 0.05 ? d : 1;
    a.pos.x = f.pos.x + (d > 0.05 ? dx / l : 1) * FIRE_KEEP;
    a.pos.z = f.pos.z + (d > 0.05 ? dz / l : 0) * FIRE_KEEP;
  }
}
function faceMove(a: Animal, face: number, speed: number, back: boolean, ox: number, oz: number, dt: number) {
  a.heading = slerpYaw(a.heading, face, dt, speed > 3 ? 7 : 4.5);
  a.speed = speed;
  if (speed < 0.05) { a.pos.x = ox; a.pos.z = oz; return; }
  const dir = back ? -1 : 1;
  const step = speed * dt;
  a.pos.x = ox + Math.sin(a.heading) * step * dir;
  a.pos.z = oz + Math.cos(a.heading) * step * dir;
}
function lookAtPlayer(root: THREE.Object3D, heading: number, px: number, pz: number, x: number, z: number) {
  const face = yawOf(px - x, pz - z);
  const look = clamp(angleDiff(heading, face), -1.15, 1.15);
  const yawBone = (name: string, ang: number) => {
    const b = root.getObjectByName(name);
    if (!b?.parent || Math.abs(ang) < 1e-3) return;
    b.parent.getWorldQuaternion(_pq);
    _q.setFromAxisAngle(_up, ang);
    const inv = _pq.clone().invert();
    b.quaternion.premultiply(inv.multiply(_q).multiply(_pq));
  };
  yawBone('neck_01', look * 0.62);
  root.updateMatrixWorld(true);
  yawBone('head', look * 0.42);
}

interface SnowStep { side: number; hop: number; hit: boolean; toss: number }
const snowStep = new WeakMap<Animal, SnowStep>();
function wolfSnow(a: Animal, clip: string, moved: number, dt: number, dist: number) {
  if (a.dead) return;
  let m = snowStep.get(a);
  if (!m) { m = { side: 0, hop: 0, hit: false, toss: 0 }; snowStep.set(a, m); }
  const hop = a.hop ?? 0;
  const bone = (a.obj.userData.hips as THREE.Object3D | undefined) ?? a.obj.getObjectByName('hips');
  let bx = a.pos.x, bz = a.pos.z;
  if (bone) { a.obj.userData.hips = bone; bone.getWorldPosition(_hip); bx = _hip.x; bz = _hip.z; }
  const landAt = a.state === 'leap' ? LEAP_AIR_AT + LEAP_END * 0.35 : -1;
  if (landAt > 0 && clip === 'wolf_jump_end' && !m.hit && m.hop < landAt && hop >= landAt) {
    m.hit = true;
    stampOval(bx, bz, a.heading, 0.58, 0.46, 1);
  }
  if (a.state !== 'leap') m.hit = false;
  m.hop = hop;
  if (dist > 30 || (a.state === 'leap' && hop > LEAP_START && hop < LEAP_AIR_AT)) return;
  const ax = bx + Math.sin(a.heading) * 0.35, az = bz + Math.cos(a.heading) * 0.35;
  const eff = snowThick(ax, az) * (1 - trailAt(ax, az) * 0.85);
  const speed = dt > 1e-4 ? moved / dt : a.speed;
  if (eff > 0.22 && speed > 0.2) {
    stampOval(bx, bz, a.heading, 0.22, Math.max(0.2, moved * 0.55 + 0.12), Math.min(1, speed / 1.4));
    if (speed > 2.3 && dist < 36) {
      m.toss += moved;
      if (m.toss > 0.5) { m.toss = 0; m.side ^= 1; tossClumps(bx, bz, a.heading, 1, 0.7, m.side ? 1 : -1); }
    }
  }
}

/**
 * One attacker, a fan of flank slots, and a hard stop on red ground.
 */
export function stepWolf(a: Animal, dt: number, focus: Focus, dist: number, dx: number, dz: number, _fire: boolean, all: Animal[]) {
  const w = a.wanim as WolfAnim | undefined;
  if (!w || a.dead) return;
  const ox = a.pos.x, oz = a.pos.z;
  if (a.timer > 0) a.timer = Math.max(0, a.timer - dt);
  const smell = meatNear();
  const hunt = huntBan <= 0 && (a.pack != null || dist < (smell ? 52 : 34) || focus.inCar);
  const camp = huntBan > 0 ? null : activeCamp(focus.pos.x, focus.pos.z);
  const { dot } = facingDot(a, focus);
  const toward = yawOf(dx, dz);

  if (a.state === 'hurt') {
    if (a.timer <= 0) { a.state = 'circle'; a.timer = 1.2; a.speed = 0; }
  } else if (faunaSuspended()) {
    if (packAttack === a) release(a, false);
    a.state = 'flee'; a.atk = undefined;
  } else if (focus.inCar && !inAir(a)) {
    if (engaged(a)) release(a, attackCd());
    a.state = 'flee'; a.atk = undefined;
  } else if (a.state === 'flee' && a.timer > 30 && !focus.inCar) {
    a.state = 'circle'; a.timer = 1.2;
  } else if (!inAir(a) && a.state !== 'hurt' && a.state !== 'LEAVE_CAMP' && focus.torch && !focus.inCar && dot > 0.45 && dist < 12) {
    if (engaged(a) || packAttack === a) release(a, attackCd());
    if (a.state !== 'retreat') sfx.growl();
    a.state = 'retreat'; a.atk = undefined; a.hop = 0;
  } else if (a.state === 'retreat') {
    a.state = 'circle'; a.timer = 1.2;
  } else if (camp && hunt && !inAir(a)) {
    if (engaged(a) || packAttack === a) release(a, false);
    a.atk = undefined;
    if (a.state !== 'CAMPFIRE_PATROL') { a.state = 'CAMPFIRE_PATROL'; a.timer = 2.4 + Math.random(); a.guard = 0; }
  } else if (!camp && a.state === 'CAMPFIRE_PATROL') {
    a.state = hunt ? 'circle' : 'idle';
    a.timer = 1.2;
  }

  let clip = 'wolf_idle1';
  let speed = 0;
  let face = a.heading;
  let back = false;
  let arc = 0;
  const slot = ringPoint(a, all, focus, !!camp);

  if (a.state === 'hurt') {
    clip = 'wolf_hurt'; speed = 0; face = toward;
  } else if (a.state === 'leap' && a.atk) {
    const atk = a.atk as Leap;
    const trail = navLineBlocked('fauna', atk.ox, atk.oz, atk.tx, atk.tz);
    a.hop = (a.hop ?? 0) + dt;
    const t = a.hop;
    const arrive = LEAP_AIR_AT + LEAP_END * 0.35;
    const k = clamp(t / arrive, 0, 1);
    const e = k * k * (3 - 2 * k);
    const nx = atk.ox + (atk.tx - atk.ox) * e;
    const nz = atk.oz + (atk.tz - atk.oz) * e;
    if (trail || blocked(ox, oz, nx, nz)) {
      release(a, attackCd());
      a.state = 'circle'; a.atk = undefined; a.hop = 0; a.timer = 1.2;
      a.pos.x = ox; a.pos.z = oz;
      clip = 'wolf_walk_fight_forward'; speed = WALK_MS;
    } else {
      a.pos.x = nx; a.pos.z = nz;
      arc = leapArc(t);
      face = toward;
      clip = t < LEAP_START ? 'wolf_jump_start' : t < LEAP_AIR_AT ? 'wolf_jump_loop' : 'wolf_jump_end';
      speed = 5.5;
      if (!atk.hit && t >= LEAP_AIR_AT) {
        atk.hit = true;
        if (Math.hypot(focus.pos.x - a.pos.x, focus.pos.z - a.pos.z) < 1.65 && !focus.inCar) {
          focus.hurt(focus.dmg, 'Sbranato dai lupi');
          sfx.wolfAttack();
        }
      }
      if (t >= LEAP_TOTAL) {
        release(a, attackCd());
        a.state = 'back'; a.timer = 1.2; a.hop = 0; a.atk = undefined;
        clip = 'wolf_walk_fight_back'; speed = WALK_MS; back = true; arc = 0;
      }
    }
  } else if (a.state === 'stalk') {
    clip = 'wolf_idle2'; speed = 0; face = toward;
    if (a.timer <= 0) {
      if (navLineBlocked('fauna', a.pos.x, a.pos.z, focus.pos.x, focus.pos.z)) {
        release(a, attackCd()); a.state = 'circle'; a.timer = 1.4;
      } else {
        a.state = 'attack'; a.timer = 3.2; sfx.wolfAttack();
      }
    }
  } else if (a.state === 'attack') {
    clip = 'wolf_run_fight_forward'; speed = 5.5; face = toward;
    const wall = navLineBlocked('fauna', a.pos.x, a.pos.z, focus.pos.x, focus.pos.z);
    if (wall || a.timer <= 0) {
      release(a, attackCd()); a.state = 'circle'; a.timer = 1.4;
      clip = 'wolf_walk_fight_forward'; speed = WALK_MS;
    } else if (dist <= 3.2) {
      if (navLineBlocked('fauna', a.pos.x, a.pos.z, focus.pos.x, focus.pos.z)) {
        release(a, attackCd()); a.state = 'circle'; a.timer = 1.4;
        clip = 'wolf_walk_fight_forward'; speed = WALK_MS;
      } else {
        a.state = 'leap'; a.hop = 0;
        a.atk = { ox: a.pos.x, oz: a.pos.z, tx: focus.pos.x, tz: focus.pos.z, hit: false };
        clip = 'wolf_jump_start'; speed = 5.5;
      }
    }
  } else if (a.state === 'back') {
    clip = 'wolf_walk_fight_back'; speed = WALK_MS; back = true; face = toward;
    if (a.timer <= 0 || dist > 9.5) { a.state = 'circle'; a.timer = 2.5 + Math.random() * 1.5; back = false; }
  } else if (a.state === 'retreat') {
    clip = 'wolf_walk_fight_back'; speed = WALK_MS; back = true; face = toward;
  } else if (a.state === 'flee') {
    clip = 'wolf_run_fight_forward'; speed = RUN_MS;
    face = yawOf(-dx, -dz);
    const ax = a.pos.x - dx, az = a.pos.z - dz;
    if (navLineBlocked('fauna', a.pos.x, a.pos.z, ax, az)) {
      const flow = navFlowAt('fauna', a.pos.x, a.pos.z);
      if ((flow.x !== 0 || flow.z !== 0) && flow.dist < NAV_FAR) face = yawOf(flow.x, flow.z);
    }
    if (!faunaSuspended() && !focus.inCar && a.timer <= 0) { a.state = 'circle'; a.timer = 1.4; }
  } else if (a.state === 'LEAVE_CAMP') {
    clip = 'wolf_walk_fight_forward'; speed = 1.65;
    face = yawOf(a.tx - a.pos.x, a.tz - a.pos.z);
    if (Math.hypot(a.tx - a.pos.x, a.tz - a.pos.z) < 2.2 || a.timer <= 0) { a.state = 'idle'; a.timer = 3; speed = 0; }
  } else if (a.state === 'CAMPFIRE_PATROL' && camp) {
    const targetR = camp.r + 1.2;
    if (!Number.isFinite(a.orbit)) a.orbit = Math.atan2(a.pos.x - camp.x, a.pos.z - camp.z);
    const here = Math.hypot(a.pos.x - camp.x, a.pos.z - camp.z);
    if (a.guard) {
      if (a.timer > 0 && here < targetR + 1.6) {
        clip = 'wolf_idle2'; speed = 0; face = toward;
      } else {
        a.guard = 0;
        a.timer = 2.6 + Math.random() * 1.4;
      }
    }
    if (!a.guard) {
      a.orbit += (WALK_MS / targetR) * dt;
      const tx = camp.x + Math.sin(a.orbit) * targetR;
      const tz = camp.z + Math.cos(a.orbit) * targetR;
      const far = here > targetR + 3.5;
      speed = far ? RUN_MS : WALK_MS;
      clip = far ? 'wolf_run_fight_forward' : 'wolf_walk_fight_forward';
      face = yawOf(tx - a.pos.x, tz - a.pos.z);
      if (a.timer <= 0 && here < targetR + 1.4) { a.guard = 1; a.timer = 1.8 + Math.random() * 1.2; clip = 'wolf_idle2'; speed = 0; face = toward; }
    }
  } else if (a.beacon && !engaged(a) && a.state !== 'stalk_hold' && a.state !== 'back') {
    const bx = a.beacon.x - a.pos.x, bz = a.beacon.z - a.pos.z;
    const bd = Math.hypot(bx, bz);
    clip = 'wolf_run_fight_forward'; speed = RUN_MS; face = yawOf(bx, bz);
    if (bd < 3 || navLineBlocked('fauna', a.pos.x, a.pos.z, a.beacon.x, a.beacon.z)) a.beacon = null;
  } else if (a.zone && !navMayChase('fauna', a.pos.x, a.pos.z, focus.pos.x, focus.pos.z) && a.state !== 'stalk_hold') {
    clip = 'wolf_walk_fight_forward'; speed = WALK_MS;
    face = yawOf(a.home.x - a.pos.x, a.home.z - a.pos.z);
    if (Math.hypot(a.home.x - a.pos.x, a.home.z - a.pos.z) < 2) { speed = 0; clip = 'wolf_idle1'; }
  } else if (!hunt) {
    if (a.timer <= 0) {
      if (a.state === 'walk') { a.state = 'idle'; a.timer = 2 + Math.random() * 2; }
      else {
        a.state = 'walk'; a.timer = 3 + Math.random() * 3;
        const ang = Math.random() * Math.PI * 2;
        a.tx = a.home.x + Math.cos(ang) * 8; a.tz = a.home.z + Math.sin(ang) * 8;
      }
    }
    if (a.state === 'walk') {
      clip = 'wolf_walk_fight_forward'; speed = WALK_MS;
      face = yawOf(a.tx - a.pos.x, a.tz - a.pos.z);
      if (Math.hypot(a.tx - a.pos.x, a.tz - a.pos.z) < 1.1) a.timer = 0;
    } else { clip = holdClip(a); speed = 0; }
  } else if (a.state === 'stalk_hold') {
    clip = holdClip(a); speed = 0; face = toward;
    if (a.timer <= 0) { a.state = 'circle'; a.timer = 2.5 + Math.random() * 1.5; }
  } else {
    const to = Math.hypot(slot.x - a.pos.x, slot.z - a.pos.z);
    if (a.state !== 'circle' && a.state !== 'approach') a.state = 'circle';
    if (to > 1.8 && !(a.lap && to < 2.6)) {
      a.lap = 0;
      const cut = segmentNear(a.pos.x, a.pos.z, slot.x, slot.z, focus.pos.x, focus.pos.z, 2.2);
      face = cut ? ringTangent(a.pos.x, a.pos.z, slot.cx, slot.cz, slot.ang) : yawOf(slot.x - a.pos.x, slot.z - a.pos.z);
      speed = to > 4 ? RUN_MS : WALK_MS;
      clip = speed > 3 ? 'wolf_run_fight_forward' : 'wolf_walk_fight_forward';
    } else {
      if (!a.lap) { a.lap = 1; a.timer = 2.5 + Math.random() * 1.5; }
      a.state = 'circle';
      face = ringTangent(a.pos.x, a.pos.z, slot.cx, slot.cz, slot.ang);
      speed = WALK_MS;
      clip = 'wolf_walk_fight_forward';
      if (a.timer <= 0 && to < 1.2 && packAttack !== a) {
        a.state = 'stalk_hold';
        a.lap = 0;
        a.timer = 1.8 + Math.random() * 1.2;
        a.idleN = ((a.idleN ?? 0) + 1) | 0;
        clip = holdClip(a);
        speed = 0;
        face = toward;
        sfx.growl();
      }
    }
  }

  const leaping = a.state === 'leap' && !!a.atk;
  if (!leaping) faceMove(a, face, speed, back, ox, oz, dt);
  else {
    a.heading = slerpYaw(a.heading, face, dt, 8);
    a.speed = speed;
  }
  if (!leaping) {
    separate(a, all);
    pushOffFires(a);
  }
  commitStep(a, ox, oz, dt);
  if (a.col) { a.col.active = true; moveCircle(a.col, a.pos.x, a.pos.z); }
  const flying = a.state === 'leap' && (a.hop ?? 0) < LEAP_AIR_AT && (a.hop ?? 0) >= LEAP_START;
  settleAgentY(a.pos, dt, 0, arc, flying);
  const n = normalAt(a.pos.x, a.pos.z);
  a.obj.rotation.z = 0;
  a.obj.rotation.y = a.heading;
  a.obj.rotation.x = a.state === 'leap' ? 0 : clamp(-(n.z * Math.cos(a.heading) + n.x * Math.sin(a.heading)) * 0.55, -0.28, 0.28);
  w.play(clip, a.state === 'leap' || a.state === 'hurt' ? 0.08 : FADE);
  if (a.state === 'leap' || a.state === 'hurt') {
    const act = w.acts[w.cur];
    if (act) act.setEffectiveTimeScale(1);
  } else w.pace(a.speed);
  w.update(dt);
  a.obj.updateMatrixWorld(true);
  if (a.state !== 'leap') lookAtPlayer(a.obj, a.heading, focus.pos.x, focus.pos.z, a.pos.x, a.pos.z);
  if ((a.state === 'circle' || a.state === 'CAMPFIRE_PATROL' || a.state === 'stalk_hold') && hunt) sfx.wolfCircle();
  wolfSnow(a, clip, Math.hypot(a.pos.x - ox, a.pos.z - oz), dt, dist);
}
