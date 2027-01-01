import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { G } from './state';
import { gltfs } from './models';
import { heightAt, normalAt, PLAY, snowThick } from './terrain';
import { navLineBlocked, navFlowAt, navMayChase, navShoreDir, navRedStuck, NAV_FAR } from './nav';
import { agentSteer, settleAgentY } from './steer';
import { addCircle, moveCircle } from './collide';
import { angleDiff, clamp } from './util';
import { sfx } from './audio';
import { stampOval, trailAt, tossClumps } from './snowlayer';
import { fires, type Fire } from './entities';
import { cookFire } from './cook';
import { gameDelta } from './time';
import type { Animal } from './actors';
import { faunaSuspended } from './blizzard';

/** feet of the Meshy wolf sit at about y = -0.65; the rig faces +Z and is 1.89 long */
const FOOT = 0.65;
const FADE = 0.22;
const CLIPS = [
  'wolf_idle1', 'wolf_walk_fight_forward', 'wolf_walk_fight_back', 'wolf_run_fight_forward',
  'wolf_jump_start', 'wolf_jump_loop', 'wolf_jump_end', 'wolf_dead',
] as const;

const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _qa = new THREE.Quaternion();
const _qb = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
const _pq = new THREE.Quaternion();
const _hip = new THREE.Vector3();

/** one mixer per wolf; clips and geometry stay shared */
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
    if (idle) { idle.setEffectiveWeight(1); idle.time = Math.random() * idle.getClip().duration; this.cur = 'wolf_idle1'; }
  }
  play(name: string, fade = FADE) {
    if (name === this.cur) return;
    const next = this.acts[name];
    if (!next) return;
    const once = name === 'wolf_dead' || name === 'wolf_jump_start' || name === 'wolf_jump_loop' || name === 'wolf_jump_end';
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
  /** keep the paws near the ground speed without restarting the clip */
  pace(speed: number) {
    const a = this.acts[this.cur];
    if (!a) return;
    const nom = this.cur.includes('run') ? 5.1 : this.cur.includes('walk') ? 1.45 : 0;
    a.setEffectiveTimeScale(nom > 0 ? clamp(speed / nom, 0.82, 1.35) : 1);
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

function slerpYaw(from: number, to: number, dt: number, k: number) {
  _e.set(0, from, 0); _qa.setFromEuler(_e);
  _e.set(0, to, 0); _qb.setFromEuler(_e);
  _qa.slerp(_qb, 1 - Math.exp(-dt * k));
  _e.setFromQuaternion(_qa, 'YXZ');
  return _e.y;
}
/** world-up yaw on top of the pose the mixer just wrote */
function yawBone(b: THREE.Object3D | undefined, ang: number) {
  if (!b?.parent || Math.abs(ang) < 1e-3) return;
  b.parent.getWorldQuaternion(_pq);
  _q.setFromAxisAngle(_up, ang);
  const inv = _pq.clone().invert();
  b.quaternion.premultiply(inv.multiply(_q).multiply(_pq));
}
function lookAtPlayer(root: THREE.Object3D, heading: number, px: number, pz: number, x: number, z: number) {
  const face = Math.atan2(px - x, pz - z);
  const look = clamp(angleDiff(heading, face), -1.15, 1.15);
  yawBone(root.getObjectByName('neck_01'), look * 0.62);
  root.updateMatrixWorld(true);
  yawBone(root.getObjectByName('head'), look * 0.42);
}

interface Focus { pos: THREE.Vector3; inCar: boolean; torch: boolean; heading: number; hurt: (d: number, cause: string) => void; dmg: number }

const LEAP_START = 0.27, LEAP_AIR = 0.28, LEAP_END = 0.67;
const LEAP_AIR_AT = LEAP_START + LEAP_AIR;
const LEAP_TOTAL = LEAP_AIR_AT + LEAP_END;
let packAttack: Animal | null = null;
let packCd = 4.5;
let lastAttacker: Animal | null = null;
let ringSpin = 0;

export function armWolf(a: Animal) {
  a.col = addCircle(a.pos.x, a.pos.z, 0.5, 'wolf', a);
}
function inAir(a: Animal) {
  return a.state === 'leap' && (a.hop ?? 0) >= LEAP_START && (a.hop ?? 0) < LEAP_AIR_AT;
}
function release(a: Animal, cd: number | false) {
  if (packAttack !== a) return;
  packAttack = null;
  lastAttacker = a;
  if (cd !== false) packCd = Math.max(packCd, cd);
}
function attackCd() { return 4.5 + Math.random() * 1.5; }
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
export function noteWolfHit(a: Animal) {
  if (inAir(a)) return;
  if (a.state === 'attack' || a.state === 'stalk' || a.state === 'leap' || packAttack === a) release(a, attackCd());
}
/** takeoff, then the arc while jump_loop plays, then down onto the landing clip */
function leapArc(t: number) {
  if (t < LEAP_START) return Math.sin((t / LEAP_START) * Math.PI) * 0.18;
  if (t < LEAP_AIR_AT) return Math.sin(((t - LEAP_START) / LEAP_AIR) * Math.PI) * 1.35;
  const u = clamp((t - LEAP_AIR_AT) / (LEAP_END * 0.4), 0, 1);
  return (1 - u) * 0.22;
}
function facingDot(a: Animal, focus: { pos: THREE.Vector3; heading: number }) {
  const dx = a.pos.x - focus.pos.x, dz = a.pos.z - focus.pos.z;
  const d = Math.hypot(dx, dz) || 1;
  return { d, dot: (dx / d) * Math.sin(focus.heading) + (dz / d) * Math.cos(focus.heading) };
}
/** 1 when the campfire is well fed, falling as the wood burns down */
function meatNear() {
  if ((G.inv?.count?.('raw') ?? 0) > 0) return true;
  return !!cookFire();
}
/** 1 when the campfire is well fed, falling as the wood burns down */
function blaze(f: Fire) {
  if (f.fuel <= 0) return 0;
  return f.raider ? 1 : Math.min(1, f.fuel / 0.22);
}
const FIRE_KEEP = 2.4;
function segmentNear(x: number, z: number, tx: number, tz: number, cx: number, cz: number, keep: number) {
  const vx = tx - x, vz = tz - z;
  const l2 = vx * vx + vz * vz;
  let t = 0;
  if (l2 > 1e-6) t = ((cx - x) * vx + (cz - z) * vz) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x + vx * t - cx, z + vz * t - cz) < keep;
}
function crossesFire(x: number, z: number, tx: number, tz: number) {
  for (const f of fires) {
    if (f.fuel <= 0) continue;
    if (segmentNear(x, z, tx, tz, f.pos.x, f.pos.z, FIRE_KEEP)) return true;
  }
  return false;
}
/** tangent around a center, the way that heads toward `want` */
function ringTangent(x: number, z: number, cx: number, cz: number, want: number) {
  const dx = x - cx, dz = z - cz;
  const r = Math.hypot(dx, dz) || 1;
  const ang = Math.atan2(dx, dz);
  const turn = Math.atan2(Math.sin(want - ang), Math.cos(want - ang));
  const sign = turn >= 0 ? 1 : -1;
  return Math.atan2((dz / r) * sign, -(dx / r) * sign);
}
function pushOffFires(a: Animal) {
  if (inAir(a)) return;
  for (const f of fires) {
    if (f.fuel <= 0) continue;
    const dx = a.pos.x - f.pos.x, dz = a.pos.z - f.pos.z;
    const d = Math.hypot(dx, dz);
    if (d >= FIRE_KEEP) continue;
    const l = d > 0.05 ? d : 1;
    const ox = d > 0.05 ? dx / l : 1;
    const oz = d > 0.05 ? dz / l : 0;
    a.pos.x = f.pos.x + ox * FIRE_KEEP;
    a.pos.z = f.pos.z + oz * FIRE_KEEP;
  }
}
/** lit fire this point is standing in. Radius is ~7.5 m at full burn and shrinks with the wood. */
function fireShelter(x: number, z: number): { x: number; z: number; r: number; d: number } | null {
  let best: { x: number; z: number; r: number; d: number } | null = null;
  for (const f of fires) {
    const k = blaze(f);
    if (k <= 0) continue;
    const r = 7.5 * k;
    const d = Math.hypot(f.pos.x - x, f.pos.z - z);
    if (d >= r) continue;
    if (!best || r - d > best.r - best.d) best = { x: f.pos.x, z: f.pos.z, r, d };
  }
  return best;
}
interface Camp { x: number; z: number; r: number; d: number }
let campLock: { x: number; z: number } | null = null;
let siegeT = 0;
let huntBan = 0;
const SIEGE_LIMIT = 3600;
const patrolPause = new WeakMap<Animal, number>();
/** nearest lit fire. Stick with the one already chosen until the player is well clear of it. */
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
  const wolves = all.filter((w) => w.type === 'wolf' && !w.dead && w.wanim);
  const base = Math.random() * Math.PI * 2;
  let i = 0;
  for (const w of wolves) {
    if (inAir(w)) continue;
    const ang = base + (i / Math.max(1, wolves.length)) * Math.PI * 2;
    const dist = 36 + Math.random() * 4;
    let x = camp.x + Math.sin(ang) * dist;
    let z = camp.z + Math.cos(ang) * dist;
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
let campHeld = false;
let returnCamp: { x: number; z: number } | null = null;
/** true while the pack is away after a siege; natural encounters wait */
export function wolfHuntPaused() { return huntBan > 0; }
/** one chance to come back after the siege cooldown. null if it is not that moment */
export function takeWolfReturn(): { x: number; z: number } | null {
  if (huntBan > 0 || !returnCamp) return null;
  const c = returnCamp;
  returnCamp = null;
  return c;
}
/** one wolf at a time, and never during the shared cooldown. A wolf behind the player stalks instead of pouncing. */
export function directPack(dt: number, all: Animal[], focus: { pos: THREE.Vector3; heading: number; torch: boolean; inCar: boolean }) {
  if (faunaSuspended()) {
    if (packAttack) release(packAttack, false);
    return;
  }
  ringSpin += dt * 0.21;
  if (packCd > 0) packCd -= dt;
  if (huntBan > 0) huntBan = Math.max(0, huntBan - gameDelta(dt));
  if (focus.inCar) { if (packAttack) release(packAttack, attackCd()); return; }
  if (huntBan > 0) {
    campLock = null;
    campHeld = false;
    if (packAttack && !inAir(packAttack)) release(packAttack, false);
    return;
  }
  const camp = activeCamp(focus.pos.x, focus.pos.z);
  campLock = camp ? { x: camp.x, z: camp.z } : null;
  if (camp) {
    campHeld = true;
    if (packAttack && !inAir(packAttack)) release(packAttack, false);
    const watching = all.some((w) => w.type === 'wolf' && !w.dead && w.wanim);
    if (watching) siegeT += gameDelta(dt);
    if (siegeT >= SIEGE_LIMIT) orderLeave(all, camp);
    return;
  }
  if (campHeld) {
    campHeld = false;
    siegeT = 0;
    packCd = 0;
    let pick: Animal | null = null, bestD = meatNear() ? 20 : 22;
    for (const w of all) {
      if (w.type !== 'wolf' || w.dead || !w.wanim || w.state === 'flee' || w.state === 'jump' || w.state === 'LEAVE_CAMP' || inAir(w)) continue;
      const d = Math.hypot(w.pos.x - focus.pos.x, w.pos.z - focus.pos.z);
      if (d < bestD) { pick = w; bestD = d; }
    }
    if (pick) {
      packAttack = pick;
      pick.state = 'attack'; pick.timer = 4.2; pick.hop = 0; pick.atk = undefined;
      sfx.wolfAttack();
      return;
    }
  }
  const engaged = (w: Animal) => w.state === 'attack' || w.state === 'leap' || w.state === 'stalk';
  if (packAttack && (packAttack.dead || !engaged(packAttack))) {
    packAttack = null;
    packCd = Math.max(packCd, attackCd());
  }
  if (packAttack || packCd > 0) return;
  let stalker: Animal | null = null, stalkD = meatNear() ? 12 : 9;
  let best: Animal | null = null, bestD = meatNear() ? 16 : 11;
  let solo: Animal | null = null, soloD = meatNear() ? 16 : 11;
  for (const w of all) {
    if (w.type !== 'wolf' || w.dead || !w.wanim) continue;
    if (w.state === 'retreat' || w.state === 'flee' || w.state === 'jump' || w.state === 'CAMPFIRE_PATROL' || w.state === 'LEAVE_CAMP') continue;
    if ((w.navCool ?? 0) > 0) continue;
    if (w.zone && !navMayChase('fauna', w.pos.x, w.pos.z, focus.pos.x, focus.pos.z)) continue;
    const { d, dot } = facingDot(w, focus);
    if (focus.torch && d < 12 && dot > 0.45) continue;
    if (w === lastAttacker) { if (d < soloD) { solo = w; soloD = d; } continue; }
    if (dot < -0.35 && d < stalkD) { stalker = w; stalkD = d; }
    if (d < bestD) { best = w; bestD = d; }
  }
  const pick = stalker ?? best ?? solo;
  if (!pick) return;
  packAttack = pick;
  if (pick === stalker) {
    pick.state = 'stalk';
    pick.hop = 1.8 + Math.random() * 0.4;
    pick.timer = pick.hop;
  } else {
    pick.state = 'attack';
    pick.timer = 4.2;
    pick.hop = 0;
    sfx.wolfAttack();
  }
}
/** shared orbit: slots stay 5.5–7.5 m out and don't pile on the same angle */
function ringPoint(a: Animal, all: Animal[], focus: THREE.Vector3, fire: boolean) {
  const mates = all.filter((w) => w.type === 'wolf' && !w.dead && (a.pack == null || w.pack === a.pack));
  const n = Math.max(1, mates.length);
  const i = Math.max(0, mates.indexOf(a));
  const ang = ringSpin + (i / n) * Math.PI * 2;
  const rad = clamp((fire ? 7.5 : 5.5) + (i % 4) * 0.55, 5.5, 7.5);
  return { ang, x: focus.x + Math.sin(ang) * rad, z: focus.z + Math.cos(ang) * rad };
}

interface SnowStep { side: number; hop: number; hit: boolean; toss: number }
const snowStep = new WeakMap<Animal, SnowStep>();
function snowOf(a: Animal) {
  let s = snowStep.get(a);
  if (!s) { s = { side: 0, hop: 0, hit: false, toss: 0 }; snowStep.set(a, s); }
  return s;
}
/** hips dropped onto the ground, or the body centre if the bone is missing */
function hipsXZ(a: Animal) {
  const bone = (a.obj.userData.hips as THREE.Object3D | undefined) ?? a.obj.getObjectByName('hips');
  if (bone) { a.obj.userData.hips = bone; bone.getWorldPosition(_hip); return { x: _hip.x, z: _hip.z }; }
  return { x: a.pos.x, z: a.pos.z };
}
const GAIT = new Set(['wolf_walk_fight_forward', 'wolf_walk_fight_back', 'wolf_run_fight_forward']);
/** living wolves press the same snow blanket as the player */
function wolfSnow(a: Animal, clip: string, moved: number, dt: number, dist: number) {
  if (a.dead || a.state === 'dead') return;
  const hop = a.hop ?? 0;
  const lift = a.state === 'leap' ? leapArc(hop) : a.state === 'jump' ? Math.sin(Math.min(1, hop / 1.15) * Math.PI) * 0.9 : 0;
  const m = snowOf(a);
  const landAt = a.state === 'leap' ? LEAP_AIR_AT + LEAP_END * 0.4 : a.state === 'jump' ? 1.15 : -1;
  const b = hipsXZ(a);
  if (landAt > 0 && clip === 'wolf_jump_end' && !m.hit && m.hop < landAt && hop >= landAt) {
    m.hit = true;
    stampOval(b.x, b.z, a.heading, 0.58, 0.46, 1);
    if (dist < 32) G.tracks.add(b.x, b.z, a.heading, 1, 0.7, 0.55, 1);
  }
  if (a.state !== 'leap' && a.state !== 'jump') m.hit = false;
  m.hop = hop;
  if (lift > 0.28 || dist > 30) return;
  const fx = Math.sin(a.heading), fz = Math.cos(a.heading);
  const ax = b.x + fx * 0.35, az = b.z + fz * 0.35;
  const eff = snowThick(ax, az) * (1 - trailAt(ax, az) * 0.85);
  const speed = dt > 1e-4 ? moved / dt : a.speed;
  if (eff > 0.22 && speed > 0.2) {
    const e6 = Math.min(eff, 0.6);
    const width = 0.45 + Math.min(0.1, e6 * 0.16);
    stampOval(b.x, b.z, a.heading, width * 0.5, Math.max(0.2, moved * 0.55 + 0.12), Math.min(1, (eff - 0.15) * 2.4) * Math.min(1, speed / 0.6));
    if (speed > 2.3 && dist < 36) {
      m.toss += moved;
      if (m.toss > 0.5) {
        m.toss = 0;
        m.side ^= 1;
        tossClumps(b.x, b.z, a.heading, 1, 0.7 + Math.min(0.55, speed / 7), m.side ? 1 : -1);
      }
    }
    return;
  }
  if (eff > 0.22 || speed < 0.2 || !GAIT.has(clip)) return;
  const stride = clip === 'wolf_run_fight_forward' ? 0.58 : 0.46;
  a.stepD += moved;
  if (a.stepD < stride) return;
  a.stepD = 0;
  m.side ^= 1;
  const s = m.side ? 1 : -1;
  const px = b.x + Math.cos(a.heading) * 0.18 * s;
  const pz = b.z - Math.sin(a.heading) * 0.18 * s;
  stampOval(px, pz, a.heading, 0.055 + Math.min(eff, 0.2) * 0.05, 0.09, 1);
  G.tracks.add(px, pz, a.heading, 1, 0.24, 0.3, 0.55);
  if (dist < 28 && G.quality > 0) for (let i = 0; i < 2; i++) G.smoke.emit({ x: px, y: a.pos.y + 0.06, z: pz, vx: (Math.random() - 0.5) * 0.7, vy: 0.35 + Math.random() * 0.4, vz: (Math.random() - 0.5) * 0.7, grav: 3, max: 0.45, s0: 0.04, s1: 0.16, r: 0.95, g: 0.97, b: 1, a: 0.32, drag: 1.4 });
}

/** a step that enters a red cell, or a wall too steep to walk */
function stepIntoRed(ox: number, oz: number, nx: number, nz: number) {
  const horiz = Math.hypot(nx - ox, nz - oz);
  if (horiz < 1e-4) return false;
  if (navLineBlocked('fauna', ox, oz, nx, nz)) return true;
  return (heightAt(nx, nz) - heightAt(ox, oz)) / horiz > 0.8;
}
function pushShore(a: Animal) {
  const shore = navShoreDir('fauna', a.pos.x, a.pos.z);
  if (!shore || shore.dist >= NAV_FAR || (shore.x === 0 && shore.z === 0)) return;
  const nx = a.pos.x + shore.x * 0.42;
  const nz = a.pos.z + shore.z * 0.42;
  if (stepIntoRed(a.pos.x, a.pos.z, nx, nz)) return;
  a.pos.x = nx;
  a.pos.z = nz;
}
/** one integration per frame: never faster than 6.5 m/s, and never across a red cell */
function capWolfStep(a: Animal, ox: number, oz: number, dt: number) {
  if (!Number.isFinite(a.pos.x) || !Number.isFinite(a.pos.z)) {
    a.pos.x = ox; a.pos.z = oz;
  }
  const maxStep = 6.5 * Math.min(Math.max(dt, 0), 0.05);
  let dx = a.pos.x - ox, dz = a.pos.z - oz;
  const dist = Math.hypot(dx, dz);
  if (dist > maxStep && dist > 1e-8) {
    const s = maxStep / dist;
    dx *= s; dz *= s;
    a.pos.x = ox + dx;
    a.pos.z = oz + dz;
  }
  if (Math.hypot(a.pos.x - ox, a.pos.z - oz) > 1e-4 && navLineBlocked('fauna', ox, oz, a.pos.x, a.pos.z)) {
    a.pos.x = ox;
    a.pos.z = oz;
    const shore = navShoreDir('fauna', ox, oz);
    if (shore && shore.dist < NAV_FAR && (shore.x !== 0 || shore.z !== 0)) {
      const nx = ox + shore.x * maxStep;
      const nz = oz + shore.z * maxStep;
      if (!navLineBlocked('fauna', ox, oz, nx, nz)) { a.pos.x = nx; a.pos.z = nz; }
    }
  }
}

/**
 * Pack tactics on top of the circle: one attacker, a pounce, the torch, a bite from behind.
 */
export function stepWolf(a: Animal, dt: number, focus: Focus, dist: number, dx: number, dz: number, fire: boolean, all: Animal[]) {
  const w = a.wanim;
  if (!w || a.dead) return;
  const snowX = a.pos.x, snowZ = a.pos.z;
  if ((a.navCool ?? 0) > 0) a.navCool = Math.max(0, a.navCool - dt);
  const smell = meatNear();
  const hunt = huntBan <= 0 && (a.pack != null || dist < (smell ? 52 : 34) || focus.inCar);
  const { dot } = facingDot(a, focus);
  const camp = huntBan > 0 ? null : activeCamp(focus.pos.x, focus.pos.z);
  const pit = fireShelter(a.pos.x, a.pos.z);
  if (faunaSuspended()) {
    if (packAttack === a) release(a, false);
    a.state = 'flee';
    a.timer = 1e6;
    a.atk = undefined;
  } else if (focus.inCar && !inAir(a)) {
    if (a.state === 'attack' || a.state === 'stalk' || a.state === 'leap') release(a, attackCd());
    a.state = 'flee'; a.timer = Math.max(a.timer, 0.35); a.atk = undefined;
  } else if (a.state === 'LEAVE_CAMP') {
    /* keep walking out; the pack timer already blocks a new hunt */
  } else if (camp && hunt && !inAir(a)) {
    if (a.state === 'attack' || a.state === 'stalk' || a.state === 'leap' || packAttack === a) release(a, false);
    a.atk = undefined;
    if (a.state !== 'CAMPFIRE_PATROL') {
      a.state = 'CAMPFIRE_PATROL';
      a.timer = 4.5 + Math.random() * 3.5;
      patrolPause.set(a, 0);
      a.orbit = Math.atan2(a.pos.x - camp.x, a.pos.z - camp.z);
      a.orbitR = Math.hypot(a.pos.x - camp.x, a.pos.z - camp.z);
    }
  } else if (a.state === 'CAMPFIRE_PATROL') {
    a.state = hunt ? 'circle' : 'idle';
    a.timer = 0.8;
  } else if (pit && !inAir(a) && a.state !== 'leap') {
    a.atk = undefined;
    a.state = 'retreat';
    a.hop = 0;
  } else {
    const committed = a.state === 'stalk' || a.state === 'attack';
    const torchSave = focus.torch && !focus.inCar && !inAir(a) && committed && dot > 0.45 && dist < 12;
    const torchFace = focus.torch && !focus.inCar && !inAir(a) && !committed && a.state !== 'leap' && dot > 0.5 && dist < 6;
    if (torchSave) {
      release(a, 4);
      if (a.state !== 'retreat') sfx.growl();
      a.state = 'retreat'; a.hop = 0; a.atk = undefined;
    } else if (torchFace) {
      if (a.state !== 'retreat') sfx.growl();
      a.state = 'retreat'; a.hop = 0; a.atk = undefined;
    }
  }

  const quiet = a.state === 'CAMPFIRE_PATROL' || a.state === 'LEAVE_CAMP' || a.state === 'flee' || a.state === 'retreat' || a.state === 'leap' || a.state === 'jump';
  const wall = hunt && !inAir(a) && navLineBlocked('fauna', a.pos.x, a.pos.z, focus.pos.x, focus.pos.z);
  if (wall && !quiet) {
    if (a.state === 'attack' || a.state === 'stalk') release(a, attackCd());
    if (a.state !== 'circle' && a.state !== 'hold' && a.state !== 'back') {
      a.state = 'circle';
      a.timer = Math.max(a.timer, 1.4);
      a.atk = undefined;
      a.hop = 0;
    }
  }
  const gated = !!a.zone && !navMayChase('fauna', a.pos.x, a.pos.z, focus.pos.x, focus.pos.z);
  if (!wall && gated && !quiet && !inAir(a) && a.state !== 'walk' && a.state !== 'idle') {
    if (a.state === 'attack' || a.state === 'stalk') release(a, false);
    a.state = 'walk';
    a.timer = 3 + Math.random() * 3;
    const ang = Math.random() * Math.PI * 2;
    a.tx = a.home.x + Math.cos(ang) * 14;
    a.tz = a.home.z + Math.sin(ang) * 14;
  }

  let clip = 'wolf_idle1';
  let speed = 0;
  let face = a.heading;
  let flowOnly = false;
  let backpedal = false;
  let scripted = false;
  let arc = 0;
  const slot = ringPoint(a, all, focus.pos, fire);

  if (a.state === 'attack' && dist <= 3.2) {
    const intoWall = navLineBlocked('fauna', a.pos.x, a.pos.z, focus.pos.x, focus.pos.z)
      || (heightAt(focus.pos.x, focus.pos.z) - heightAt(a.pos.x, a.pos.z)) > 1.35;
    if (intoWall) {
      release(a, attackCd());
      a.state = 'circle'; a.atk = undefined; a.hop = 0; a.timer = 1.4;
    } else {
      a.state = 'leap'; a.hop = 0;
      a.atk = { ox: a.pos.x, oz: a.pos.z, tx: focus.pos.x, tz: focus.pos.z, hit: false };
    }
  }
  if (a.state === 'leap' && a.atk) {
    const blocked = navLineBlocked('fauna', a.atk.ox, a.atk.oz, a.atk.tx, a.atk.tz);
    if (blocked) {
      a.pos.x = snowX; a.pos.z = snowZ;
      a.state = 'circle'; a.atk = undefined; a.hop = 0; a.timer = 1.4;
    } else {
      scripted = true;
      a.hop = (a.hop ?? 0) + dt;
      const t = a.hop;
      const arrive = LEAP_AIR_AT + LEAP_END * 0.5;
      const k = clamp(t / arrive, 0, 1);
      const e = k * k * (3 - 2 * k);
      const nx = a.atk.ox + (a.atk.tx - a.atk.ox) * e;
      const nz = a.atk.oz + (a.atk.tz - a.atk.oz) * e;
      if (stepIntoRed(snowX, snowZ, nx, nz)) {
        a.pos.x = snowX; a.pos.z = snowZ;
        a.state = 'circle'; a.atk = undefined; a.hop = 0; a.timer = 1.4;
        scripted = false;
        clip = 'wolf_walk_fight_forward'; speed = 1.4; arc = 0;
      } else {
        a.pos.x = nx; a.pos.z = nz;
        arc = leapArc(t);
        face = Math.atan2(focus.pos.x - a.pos.x, focus.pos.z - a.pos.z);
        clip = t < LEAP_START ? 'wolf_jump_start' : t < LEAP_AIR_AT ? 'wolf_jump_loop' : 'wolf_jump_end';
        speed = 6.5;
        if (!a.atk.hit && t >= arrive) {
          a.atk.hit = true;
          if (Math.hypot(focus.pos.x - a.pos.x, focus.pos.z - a.pos.z) < 1.65 && !focus.inCar) { focus.hurt(focus.dmg, 'Sbranato dai lupi'); sfx.wolfAttack(); }
        }
        if (t >= LEAP_TOTAL) {
          release(a, attackCd());
          a.state = 'circle'; a.timer = 1.4 + Math.random(); a.hop = 0; a.atk = undefined;
          clip = 'wolf_walk_fight_forward'; arc = 0; speed = 1.4;
        }
      }
    }
  } else if (a.state === 'attack') {
    clip = 'wolf_run_fight_forward'; speed = 5.6; face = Math.atan2(dx, dz);
    if (a.timer <= 0) { release(a, attackCd()); a.state = 'circle'; a.timer = 1.5; }
  } else if (a.state === 'stalk') {
    const elapsed = (a.hop ?? 2) - a.timer;
    face = Math.atan2(dx, dz);
    if (elapsed < 0.7) { clip = 'wolf_idle1'; speed = 0; }
    else if (dist > 3.5) { clip = 'wolf_walk_fight_forward'; speed = 1.45 * 1.3; }
    else { clip = 'wolf_idle1'; speed = 0; }
    if (a.timer <= 0) { a.state = 'attack'; a.timer = 4.2; sfx.wolfAttack(); }
  } else if (a.state === 'CAMPFIRE_PATROL') {
    const zone = camp;
    if (!zone) { a.state = 'circle'; a.timer = 1; }
    else {
      const targetR = zone.r + 1.2;
      if (a.orbitR == null || !isFinite(a.orbitR)) a.orbitR = Math.hypot(a.pos.x - zone.x, a.pos.z - zone.z);
      let pause = patrolPause.get(a) ?? 0;
      const tangent = Math.atan2(Math.cos(a.orbit), -Math.sin(a.orbit));
      if (pause > 0 && a.orbitR < targetR + 1.4) {
        patrolPause.set(a, Math.max(0, pause - dt));
        clip = 'wolf_idle1'; speed = 0; face = tangent;
      } else {
        for (const o of all) {
          if (o === a || o.dead || o.type !== 'wolf' || o.state !== 'CAMPFIRE_PATROL') continue;
          const dAng = angleDiff(a.orbit, o.orbit);
          const ad = Math.abs(dAng);
          if (ad < 0.55 && ad > 1e-3) a.orbit -= Math.sign(dAng) * Math.min(0.55 - ad, dt * 0.5);
        }
        const here = Math.hypot(a.pos.x - zone.x, a.pos.z - zone.z);
        const far = here > targetR + 5;
        const moveSp = far ? 5.2 : 1.45;
        a.orbitR += clamp(targetR - a.orbitR, -moveSp * dt, moveSp * dt);
        a.orbit += (moveSp / Math.max(2, a.orbitR)) * dt * 0.85;
        let tx = zone.x + Math.sin(a.orbit) * a.orbitR;
        let tz = zone.z + Math.cos(a.orbit) * a.orbitR;
        if (crossesFire(a.pos.x, a.pos.z, tx, tz)) {
          a.orbit = Math.atan2(a.pos.x - zone.x, a.pos.z - zone.z);
          const rad = Math.max(a.orbitR, targetR);
          tx = zone.x + Math.sin(a.orbit) * rad;
          tz = zone.z + Math.cos(a.orbit) * rad;
        }
        const ex = tx - a.pos.x, ez = tz - a.pos.z;
        const err = Math.hypot(ex, ez);
        const through = crossesFire(a.pos.x, a.pos.z, tx, tz);
        const runIn = far && !through;
        clip = runIn ? 'wolf_run_fight_forward' : 'wolf_walk_fight_forward';
        speed = runIn ? 5.2 : 1.45;
        face = !through && err > 0.25 ? Math.atan2(ex, ez) : tangent;
        if (!runIn && a.timer <= 0 && err < 1.6) {
          if (Math.random() < 0.4) patrolPause.set(a, 1.5);
          a.timer = 5.5 + Math.random() * 4;
        }
      }
    }
  } else if (a.state === 'LEAVE_CAMP') {
    clip = 'wolf_walk_fight_forward';
    speed = 1.65;
    face = Math.atan2(a.tx - a.pos.x, a.tz - a.pos.z);
    const left = Math.hypot(a.tx - a.pos.x, a.tz - a.pos.z);
    if (left < 2.2 || a.timer <= 0) { a.state = 'idle'; a.timer = 3 + Math.random() * 4; }
  } else if (a.state === 'retreat') {
    clip = 'wolf_walk_fight_back'; speed = 0.9; backpedal = true; face = Math.atan2(dx, dz);
    if (!focus.torch || dot <= 0.5 || dist >= 7.5) { a.state = 'circle'; a.timer = 1.2; }
  } else if (a.state === 'jump') {
    a.hop = (a.hop ?? 0) + dt;
    const t = a.hop;
    clip = t < 0.27 ? 'wolf_jump_start' : t < 0.74 ? 'wolf_jump_loop' : 'wolf_jump_end';
    speed = 3.2; face = a.heading;
    if (t > 1.45) { a.state = 'circle'; a.timer = 2.2; a.hop = 0; }
  } else if (a.state === 'flee') {
    clip = 'wolf_run_fight_forward'; speed = 5.6; face = Math.atan2(-dx, -dz);
    if (a.timer <= 0 && !focus.inCar) { a.state = 'circle'; a.timer = 1.6 + Math.random() * 2; }
  } else if (a.state === 'hold') {
    clip = 'wolf_idle1'; speed = 0; face = Math.atan2(dx, dz);
    if (a.timer <= 0) { a.state = 'circle'; a.timer = 2.2 + Math.random() * 2.4; }
  } else if (!hunt || gated) {
    if (a.timer <= 0) {
      if (a.state === 'walk') { a.state = 'idle'; a.timer = 2 + Math.random() * 3; }
      else {
        a.state = 'walk'; a.timer = 3 + Math.random() * 4;
        const ang = Math.random() * Math.PI * 2;
        a.tx = a.home.x + Math.cos(ang) * 14; a.tz = a.home.z + Math.sin(ang) * 14;
      }
    }
    if (a.state === 'walk') {
      clip = 'wolf_walk_fight_forward'; speed = 1.15;
      face = Math.atan2(a.tx - a.pos.x, a.tz - a.pos.z);
      if (Math.hypot(a.tx - a.pos.x, a.tz - a.pos.z) < 1.1) a.timer = 0;
    }
  } else if (a.beacon && a.state !== 'leap' && a.state !== 'attack' && a.state !== 'stalk') {
    const bx = a.beacon.x - a.pos.x, bz = a.beacon.z - a.pos.z;
    const bd = Math.hypot(bx, bz);
    a.state = 'approach';
    clip = 'wolf_run_fight_forward';
    speed = 5.4;
    face = Math.atan2(bx, bz);
    if (bd < 3.2) a.beacon = null;
  } else if (a.state === 'back') {
    clip = 'wolf_walk_fight_back'; speed = 1.4; backpedal = true; face = Math.atan2(dx, dz);
    if (dist > (fire ? 9.6 : 6.15)) { a.state = 'circle'; a.timer = 1.5 + Math.random(); }
  } else if (!wall && (a.state === 'approach' || dist > (fire ? 15 : 11.5))) {
    a.state = 'approach';
    clip = 'wolf_run_fight_forward'; speed = 5.2;
    face = Math.atan2(slot.x - a.pos.x, slot.z - a.pos.z);
    if (dist < (fire ? 12 : 8.6)) {
      a.state = 'circle'; a.timer = 1.8 + Math.random() * 2;
      clip = 'wolf_walk_fight_forward'; speed = 1.5;
    }
  } else {
    a.state = 'circle';
    const to = Math.hypot(slot.x - a.pos.x, slot.z - a.pos.z);
    const rad = Math.hypot(slot.x - focus.pos.x, slot.z - focus.pos.z);
    const cruise = rad * 0.21;
    clip = 'wolf_walk_fight_forward';
    speed = to > 1.2 ? cruise + Math.min(0.8, to * 0.25) : cruise;
    const cut = segmentNear(a.pos.x, a.pos.z, slot.x, slot.z, focus.pos.x, focus.pos.z, 2.2) || crossesFire(a.pos.x, a.pos.z, slot.x, slot.z);
    if (!cut && to > 1.35) face = Math.atan2(slot.x - a.pos.x, slot.z - a.pos.z);
    else face = ringTangent(a.pos.x, a.pos.z, focus.pos.x, focus.pos.z, slot.ang);
    if (a.timer <= 0 && to < 1.5 && packAttack !== a) {
      if (Math.random() < 0.42) { a.state = 'hold'; a.timer = 1 + Math.random(); clip = 'wolf_idle1'; speed = 0; face = Math.atan2(dx, dz); }
      else a.timer = 2.4 + Math.random() * 2.6;
    }
    if (a.state === 'circle') {
      const fx = Math.sin(face), fz = Math.cos(face);
      const rise = heightAt(a.pos.x + fx * 1.55, a.pos.z + fz * 1.55) - heightAt(a.pos.x, a.pos.z);
      if (rise > 1.2 && packAttack !== a) { a.state = 'jump'; a.hop = 0; a.heading = face; }
    }
  }

  if (a.state === 'flee' && faunaSuspended()) {
    const awayX = a.pos.x - dx, awayZ = a.pos.z - dz;
    if (navLineBlocked('fauna', a.pos.x, a.pos.z, awayX, awayZ)) {
      const flow = navFlowAt('fauna', a.pos.x, a.pos.z);
      if ((flow.x !== 0 || flow.z !== 0) && flow.dist < NAV_FAR) {
        face = Math.atan2(flow.x, flow.z);
        flowOnly = true;
      }
    }
  } else if (!gated && (a.state === 'approach' || a.state === 'attack' || a.state === 'stalk') && navLineBlocked('fauna', a.pos.x, a.pos.z, focus.pos.x, focus.pos.z)) {
    const flow = navFlowAt('fauna', a.pos.x, a.pos.z);
    if ((flow.x !== 0 || flow.z !== 0) && flow.dist < NAV_FAR) {
      face = Math.atan2(flow.x, flow.z);
      flowOnly = true;
    }
  }

  const turning = a.state === 'CAMPFIRE_PATROL' || a.state === 'LEAVE_CAMP' ? 3.4 : a.state === 'attack' || a.state === 'stalk' || a.state === 'retreat' || a.state === 'hold' ? 8 : 5.2;
  a.heading = slerpYaw(a.heading, face, dt, turning);
  const flying = a.state === 'leap' && (a.hop ?? 0) < LEAP_AIR_AT;
  const lift = a.state === 'leap' ? arc : a.state === 'jump' ? Math.sin(Math.min(1, (a.hop ?? 0) / 1.15) * Math.PI) * 0.9 : 0;
  const moveDt = Math.min(Math.max(Number.isFinite(dt) ? dt : 0, 0), 0.05);
  const keepFace = a.state === 'circle' || a.state === 'CAMPFIRE_PATROL' || a.state === 'retreat' || a.state === 'hold' || a.state === 'stalk';
  if (!scripted) {
    a.speed += (speed - a.speed) * (1 - Math.exp(-moveDt * (a.state === 'attack' ? 4.5 : 3.2)));
    if (!Number.isFinite(a.speed) || a.speed < 0) a.speed = 0;
    if (a.speed > 6.5) a.speed = 6.5;
    const stepped = agentSteer.step(a, {
      kind: 'fauna', heading: a.heading, wishSpeed: a.speed, dt: moveDt, radius: 0.45, footOffset: 0,
      extraY: lift, pressing: speed > 0.2, followFlow: flowOnly, backpedal,
    });
    if (!keepFace && !backpedal) a.heading = stepped.heading;
    for (const o of all) {
      if (o === a || o.dead || o.type !== 'wolf' || a.state === 'attack' || a.state === 'stalk' || a.state === 'CAMPFIRE_PATROL') continue;
      const ox = a.pos.x - o.pos.x, oz = a.pos.z - o.pos.z;
      const d = Math.hypot(ox, oz);
      if (d < 2.05 && d > 0.001) { a.pos.x += (ox / d) * (2.05 - d) * 0.55; a.pos.z += (oz / d) * (2.05 - d) * 0.55; }
    }
    const rr = Math.hypot(a.pos.x, a.pos.z);
    if (rr > PLAY) { a.pos.x *= PLAY / rr; a.pos.z *= PLAY / rr; }
    pushOffFires(a);
  } else {
    if (!Number.isFinite(a.speed) || a.speed < 0) a.speed = 0;
    if (a.speed > 6.5) a.speed = 6.5;
  }
  if (stepIntoRed(snowX, snowZ, a.pos.x, a.pos.z)) {
    a.pos.x = snowX;
    a.pos.z = snowZ;
    pushShore(a);
    if (a.state === 'leap' || a.state === 'attack' || a.state === 'stalk' || a.state === 'approach') {
      if (a.state === 'attack' || a.state === 'stalk') release(a, attackCd());
      a.state = 'circle';
      a.atk = undefined;
      a.hop = 0;
      a.timer = Math.max(a.timer, 1.2);
    }
  }
  const moved = Math.hypot(a.pos.x - snowX, a.pos.z - snowZ);
  const stuck = navRedStuck(a, 'fauna', a.pos.x, a.pos.z, dt, moved, speed > 0.8);
  if (stuck === 'giveup' || stuck === 'slide') {
    pushShore(a);
    if (a.state === 'attack' || a.state === 'stalk' || a.state === 'approach' || a.state === 'leap') {
      if (a.state === 'attack' || a.state === 'stalk') release(a, attackCd());
      a.state = 'circle';
      a.atk = undefined;
      a.hop = 0;
      a.timer = Math.max(a.timer, 1.2);
    }
  }
  capWolfStep(a, snowX, snowZ, dt);
  if (a.col) { a.col.active = true; moveCircle(a.col, a.pos.x, a.pos.z); }
  settleAgentY(a.pos, dt, 0, scripted ? lift : (a.state === 'jump' ? lift : 0), flying);
  const n = normalAt(a.pos.x, a.pos.z);
  a.obj.rotation.z = 0;
  a.obj.rotation.y = a.heading;
  a.obj.rotation.x = a.state === 'leap' || a.state === 'jump' ? 0 : clamp(-(n.z * Math.cos(a.heading) + n.x * Math.sin(a.heading)) * 0.6, -0.3, 0.3);
  w.play(clip, a.state === 'leap' ? 0.1 : FADE);
  if (a.state !== 'leap') w.pace(a.speed);
  else { const act = w.acts[w.cur]; if (act) act.setEffectiveTimeScale(1); }
  w.update(dt);
  a.obj.updateMatrixWorld(true);
  if (a.state !== 'leap' && a.state !== 'jump') lookAtPlayer(a.obj, a.heading, focus.pos.x, focus.pos.z, a.pos.x, a.pos.z);
  if ((a.state === 'circle' || a.state === 'CAMPFIRE_PATROL') && hunt) sfx.wolfCircle();
  wolfSnow(a, clip, Math.hypot(a.pos.x - snowX, a.pos.z - snowZ), dt, dist);
}
