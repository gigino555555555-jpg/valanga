import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { gltfs } from './models';
import { heightAt, normalAt } from './terrain';
import { navLineBlocked, navMayChase, navShoreDir, navSpawnRank, NAV_FAR } from './nav';
import { addCircle, moveCircle, resolve } from './collide';
import { angleDiff, clamp } from './util';
import { snares, type Snare } from './entities';
import { trees } from './world';
import { faunaSuspended } from './blizzard';
import { stamp } from './snowlayer';
import type { Animal } from './actors';

const SNIFF = 'rabbit_ANIM_Rabbit_IdleSniffleAround';
const ALERT = 'rabbit_ANIM_Rabbit_IdleAlertLookAround';
const LIE = 'rabbit_ANIM_Rabbit_IdleLieDown';
const HOP = 'rabbit_ANIM_Rabbit_1Hop';
const GALLOP = 'rabbit_ANIM_Rabbit_Gallop';
const DEATH = 'rabbit_ANIM_Rabbit_Death';
const ONCE = new Set([HOP, LIE, DEATH]);
const GALLOP_MS = 2.8;
const HOP_MS = 0.95;
const HOP_LO = 0.22;
const HOP_HI = 0.78;
const FRAME_CAP = 0.14;
const BODY = 0.32;

/** Keep the vertical bounce and the rotations; the code owns the ground move. */
function plantRoot(clip: THREE.AnimationClip) {
  const copy = clip.clone();
  for (const track of copy.tracks) {
    const dot = track.name.indexOf('.');
    const node = dot < 0 ? track.name : track.name.slice(0, dot);
    const path = dot < 0 ? '' : track.name.slice(dot + 1);
    if (node !== 'root' || (path !== 'position' && path !== 'translation')) continue;
    const v = track.values;
    if (v.length < 3) continue;
    const x0 = v[0];
    const z0 = v[2];
    for (let i = 0; i < v.length; i += 3) {
      v[i] = x0;
      v[i + 2] = z0;
    }
  }
  return copy;
}

export class RabbitAnim {
  mixer: THREE.AnimationMixer;
  acts: Partial<Record<string, THREE.AnimationAction>> = {};
  cur = '';
  rootBone: THREE.Object3D | null = null;
  constructor(root: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.mixer = new THREE.AnimationMixer(root);
    this.rootBone = root.getObjectByName('root') ?? null;
    for (const name of [SNIFF, ALERT, LIE, HOP, GALLOP, DEATH]) {
      const src = THREE.AnimationClip.findByName(clips, name);
      if (!src) continue;
      const clip = name === HOP || name === GALLOP ? plantRoot(src) : src;
      const act = this.mixer.clipAction(clip);
      act.enabled = true;
      act.setEffectiveWeight(0);
      act.play();
      this.acts[name] = act;
    }
    const idle = this.acts[SNIFF];
    if (idle) {
      idle.setEffectiveWeight(1);
      idle.time = Math.random() * idle.getClip().duration;
      this.cur = SNIFF;
    }
  }
  play(name: string, fade = 0.16) {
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
  /** start the same one-shot again (the next hop) */
  replay(name: string) {
    this.cur = '';
    this.play(name, 0.05);
  }
  update(dt: number) {
    const bone = this.rootBone;
    const lock = this.cur === HOP || this.cur === GALLOP;
    const x = bone?.position.x ?? 0;
    const z = bone?.position.z ?? 0;
    this.mixer.update(dt);
    if (lock && bone) { bone.position.x = x; bone.position.z = z; }
  }
}

export function buildRabbit(): { obj: THREE.Group; ranim: RabbitAnim } | null {
  const g = gltfs.rabbit;
  if (!g?.scene) return null;
  const model = SkeletonUtils.clone(g.scene) as THREE.Object3D;
  const drop: THREE.Object3D[] = [];
  model.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; }
    if ((o as THREE.Light).isLight || (o as THREE.Camera).isCamera) drop.push(o);
  });
  for (const o of drop) o.parent?.remove(o);
  const obj = new THREE.Group();
  obj.add(model);
  return { obj, ranim: new RabbitAnim(model, g.animations) };
}

export function armRabbit(a: Animal) {
  a.col = addCircle(a.pos.x, a.pos.z, BODY, 'rabbit', a);
  a.state = 'graze';
  a.gait = 'sniff';
  a.timer = 3 + Math.random() * 2;
  a.pushed = 'graze';
}

export function noteRabbitDeath(a: Animal) {
  const r = a.ranim as RabbitAnim | undefined;
  if (!r) return;
  r.play(DEATH, 0.06);
  const act = r.acts[DEATH];
  if (act) act.setEffectiveTimeScale(1);
  r.update(0.016);
}

interface Pace {
  pos: { x: number; y: number; z: number };
  heading: number;
  speed?: number;
  aiming?: boolean;
  noise?: number;
  inCar?: boolean;
}

function yaw(x: number, z: number) { return Math.atan2(x, z); }

function wolfAt(a: Animal, all: Animal[]) {
  let best = 16, x = 0, z = 0, hit = false;
  for (const w of all) {
    if (w.type !== 'wolf' || w.dead) continue;
    const d = Math.hypot(w.pos.x - a.pos.x, w.pos.z - a.pos.z);
    if (d < best) { best = d; x = w.pos.x; z = w.pos.z; hit = true; }
  }
  return hit ? { d: best, x, z } : null;
}

function sense(a: Animal, p: Pace, all: Animal[]) {
  const dx = p.pos.x - a.pos.x, dz = p.pos.z - a.pos.z;
  const dist = Math.hypot(dx, dz);
  const spd = p.speed ?? 0;
  const slowAim = !!p.aiming && spd < 1.6;
  const wolf = wolfAt(a, all);
  const hit = (a.hitFlash ?? 0) > 0;
  const close = !p.inCar && dist < (slowAim ? 6.5 : 11);
  const flee = hit || !!wolf || close;
  const jog = !p.inCar && spd >= 2.4 && dist < 22;
  const walk = !p.inCar && spd >= 0.25 && spd < 2.4 && dist < 14;
  const shot = !p.inCar && (p.noise ?? 0) > 1.2 && dist < 36;
  const alert = !flee && (jog || walk || shot);
  const tx = wolf && (!close || wolf.d < dist) ? wolf.x : p.pos.x;
  const tz = wolf && (!close || wolf.d < dist) ? wolf.z : p.pos.z;
  return { dist, flee, alert, tx, tz, clear: !flee && !alert && dist > 26 && !wolf };
}

function greenAhead(a: Animal, face: number, far: number) {
  for (let i = 0; i < 8; i++) {
    const ang = face + (i === 0 ? 0 : (i % 2 ? 1 : -1) * (0.35 + i * 0.18));
    const x = a.pos.x + Math.sin(ang) * far;
    const z = a.pos.z + Math.cos(ang) * far;
    if (navSpawnRank('fauna', x, z) && !navLineBlocked('fauna', a.pos.x, a.pos.z, x, z)) return { x, z };
  }
  const shore = navShoreDir('fauna', a.pos.x, a.pos.z);
  if (shore && shore.dist < NAV_FAR && (shore.x || shore.z)) {
    return { x: a.pos.x + shore.x * 6, z: a.pos.z + shore.z * 6 };
  }
  return { x: a.pos.x + Math.sin(face) * 8, z: a.pos.z + Math.cos(face) * 8 };
}

function nearCover(a: Animal) {
  let best: { x: number; z: number; d: number } | null = null;
  for (const t of trees) {
    if (!t.alive) continue;
    const d = Math.hypot(t.x - a.pos.x, t.z - a.pos.z);
    if (d < 8 && (!best || d < best.d)) best = { x: t.x, z: t.z, d };
  }
  return best;
}

function emptySnare(a: Animal): Snare | null {
  let best: Snare | null = null, bd = 3.5;
  for (const s of snares) {
    if (s.caught) continue;
    const d = Math.hypot(s.pos.x - a.pos.x, s.pos.z - a.pos.z);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

function begin(a: Animal, state: string, timer: number) {
  a.state = state;
  a.timer = timer;
  a.pushed = state;
}

function beginFlee(a: Animal, tx: number, tz: number) {
  const away = yaw(a.pos.x - tx, a.pos.z - tz);
  const goal = greenAhead(a, away, 28 + Math.random() * 12);
  a.tx = goal.x; a.tz = goal.z;
  a.zigSign = Math.random() < 0.5 ? 1 : -1;
  a.zigT = 0.85;
  begin(a, 'flee', 2.4);
}

function airMeters(t0: number, t1: number) {
  const a = Math.min(t0, t1);
  const b = Math.max(t0, t1);
  const s = Math.max(a, HOP_LO);
  const e = Math.min(b, HOP_HI);
  return Math.max(0, e - s) * HOP_MS;
}

function commit(a: Animal, face: number, dist: number, dt: number) {
  const ox = a.pos.x, oz = a.pos.z;
  a.heading += angleDiff(a.heading, face) * Math.min(1, dt * 7);
  const step = Math.min(Math.max(0, dist), FRAME_CAP);
  if (step > 1e-5) {
    const nx = ox + Math.sin(a.heading) * step;
    const nz = oz + Math.cos(a.heading) * step;
    const legal = !navLineBlocked('fauna', ox, oz, nx, nz) && navMayChase('fauna', ox, oz, nx, nz, 4, 8);
    if (legal) {
      a.pos.x = nx;
      a.pos.z = nz;
      resolve(a.pos, BODY);
      if (navLineBlocked('fauna', ox, oz, a.pos.x, a.pos.z) || !navMayChase('fauna', ox, oz, a.pos.x, a.pos.z, 4, 8)) {
        a.pos.x = ox;
        a.pos.z = oz;
      }
    }
  }
  a.pos.y = heightAt(a.pos.x, a.pos.z);
  if (a.col) { a.col.active = true; moveCircle(a.col, a.pos.x, a.pos.z); }
  const n = normalAt(a.pos.x, a.pos.z);
  a.obj.rotation.z = (a.hitFlash ?? 0) > 0 ? Math.sin(a.timer * 40) * 0.08 : 0;
  a.obj.rotation.y = a.heading;
  a.obj.rotation.x = clamp(-(n.z * Math.cos(a.heading) + n.x * Math.sin(a.heading)) * 0.45, -0.22, 0.22);
  return Math.hypot(a.pos.x - ox, a.pos.z - oz);
}

function holdTrap(a: Animal, r: RabbitAnim) {
  const s = a.snare as Snare | undefined;
  if (!s || !snares.includes(s)) return true;
  if (s.caught) a.trapSeen = 1;
  if (a.trapSeen && !s.caught) return true;
  a.pos.x = s.pos.x; a.pos.z = s.pos.z;
  a.pos.y = heightAt(a.pos.x, a.pos.z);
  if (a.col) a.col.active = false;
  const blob = s.obj.getObjectByName('catch');
  if (blob) blob.visible = false;
  r.play(DEATH, 0.08);
  const act = r.acts[DEATH];
  if (act) act.setEffectiveTimeScale(1);
  r.update(0.016);
  a.obj.rotation.y = a.heading;
  return false;
}

function graze(a: Animal) {
  const snare = a.snareGo as Snare | undefined;
  if (snare && snares.includes(snare) && !snare.caught) {
    const d = Math.hypot(snare.pos.x - a.pos.x, snare.pos.z - a.pos.z);
    if (d < 0.42) {
      snare.timer = 0;
      a.snare = snare;
      a.snareGo = null;
      begin(a, 'trapped', 0);
      return { clip: DEATH, face: a.heading };
    }
    a.gait = 'hop';
    a.hops = 4;
    a.tx = snare.pos.x; a.tz = snare.pos.z;
  } else if (!a.snareGo) {
    const s = emptySnare(a);
    if (s && s !== a.snareSeen && Math.hypot(s.pos.x - a.pos.x, s.pos.z - a.pos.z) < 3.5) {
      a.snareSeen = s;
      if (Math.random() < 0.7) a.snareGo = s;
    }
  }
  if (a.gait === 'hop') {
    const face = yaw((a.tx ?? a.pos.x) - a.pos.x, (a.tz ?? a.pos.z) - a.pos.z);
    return { clip: HOP, face };
  }
  if (a.timer <= 0) {
    const roll = Math.random();
    if (roll < 0.34) {
      a.gait = 'look'; a.timer = 2.67;
    } else if (roll < 0.7) {
      a.gait = 'hop'; a.hops = 1 + Math.floor(Math.random() * 3); a.hopK = 0;
      const spot = greenAhead(a, Math.random() * 6.28, 1.2);
      a.tx = spot.x; a.tz = spot.z;
      a.timer = 1;
    } else {
      const cover = nearCover(a);
      if (cover && cover.d > 2.2) {
        a.gait = 'hop'; a.hops = 2; a.hopK = 0; a.tx = cover.x; a.tz = cover.z; a.timer = 1;
      } else {
        a.gait = 'lie'; a.timer = 4 + Math.random() * 3;
      }
    }
  }
  if (a.gait === 'hop') {
    const face = yaw((a.tx ?? a.pos.x) - a.pos.x, (a.tz ?? a.pos.z) - a.pos.z);
    return { clip: HOP, face };
  }
  if (a.gait === 'look') return { clip: ALERT, face: a.heading };
  if (a.gait === 'lie') return { clip: LIE, face: a.heading };
  return { clip: SNIFF, face: a.heading };
}

/** Graze, a short alert, then a zig-zag gallop. Returns true when the trapped body should be removed. */
export function stepRabbit(a: Animal, dt: number, player: Pace, all: Animal[]) {
  const r = a.ranim as RabbitAnim | undefined;
  if (!r || a.dead) return false;
  if (dt <= 1e-5) return false;
  if (a.state === 'trapped') return holdTrap(a, r);
  if (a.state === 'idle') begin(a, 'graze', 2 + Math.random() * 2);
  const t = sense(a, player, all);
  const outside = a.state !== a.pushed;
  if (faunaSuspended()) { if (a.state !== 'flee') beginFlee(a, player.pos.x, player.pos.z); }
  else if (outside && a.state === 'flee') {
    if ((a.hitFlash ?? 0) > 0 || t.flee) beginFlee(a, t.tx, t.tz);
    else begin(a, 'alert', 1.3);
  } else if (t.flee && a.state !== 'flee') beginFlee(a, t.tx, t.tz);
  else if (t.alert && (a.state === 'graze' || a.state === 'idle')) begin(a, 'alert', 1.3);

  let clip = SNIFF;
  let face = a.heading;
  if (a.state === 'alert') {
    clip = ALERT;
    face = yaw(t.tx - a.pos.x, t.tz - a.pos.z);
    if (t.flee) beginFlee(a, t.tx, t.tz);
    else if (a.timer <= 0) {
      if (t.alert) beginFlee(a, t.tx, t.tz);
      else begin(a, 'graze', 3 + Math.random() * 2);
    }
  }
  if (a.state === 'flee') {
    if (!faunaSuspended() && t.clear) begin(a, 'alert', 1.3);
    else {
      a.zigT = (a.zigT ?? 0) - dt;
      if (a.zigT <= 0) { a.zigSign = -(a.zigSign || 1); a.zigT = 0.85; }
      const left = Math.hypot(a.tx - a.pos.x, a.tz - a.pos.z);
      if (left < 2.4 || a.timer <= 0) {
        const away = yaw(a.pos.x - t.tx, a.pos.z - t.tz);
        const goal = greenAhead(a, away, 28 + Math.random() * 12);
        a.tx = goal.x; a.tz = goal.z;
        a.timer = 2.2;
      }
      const base = yaw(a.tx - a.pos.x, a.tz - a.pos.z);
      face = base + (a.zigSign || 1) * 35 * Math.PI / 180;
      clip = GALLOP;
    }
  }
  if (a.state === 'graze' || a.state === 'idle') {
    const g = graze(a);
    clip = g.clip; face = g.face;
    if (a.state === 'trapped') return holdTrap(a, r);
  }
  if (a.restartHop && clip === HOP) { a.restartHop = 0; r.replay(HOP); }
  else r.play(clip, a.state === 'flee' ? 0.1 : 0.16);
  const act = r.acts[r.cur];
  if (act) act.setEffectiveTimeScale(1);
  const dur = act?.getClip().duration || 1;
  const t0 = act ? act.time : 0;
  r.update(dt);
  const t1 = act ? act.time : t0;
  let step = 0;
  if (r.cur === GALLOP) step = Math.min(GALLOP_MS * dt, FRAME_CAP);
  else if (r.cur === HOP) step = Math.min(airMeters(t0, t1), FRAME_CAP);
  if (r.cur === HOP && act && (act.paused || t1 >= dur - 0.02)) {
    if (!a.snareGo) {
      a.hops = (a.hops ?? 1) - 1;
      if ((a.hops ?? 0) <= 0) {
        a.gait = Math.random() < 0.45 ? 'lie' : 'sniff';
        a.timer = a.gait === 'lie' ? 4 + Math.random() * 3 : 3 + Math.random() * 2;
      } else {
        a.restartHop = 1;
        const spot = greenAhead(a, a.heading + (Math.random() - 0.5) * 1.4, 1.1 + Math.random() * 0.6);
        a.tx = spot.x; a.tz = spot.z;
      }
    } else a.restartHop = 1;
  }
  a.speed = 0;
  const moved = commit(a, face, step, dt);
  if (moved > 0.05) stamp(a.pos.x, a.pos.z, 0.12, 0.7);
  a.pushed = a.state;
  return false;
}
