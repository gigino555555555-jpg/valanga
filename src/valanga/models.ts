import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { addSnowCover } from './materials';

const loader = new GLTFLoader();
export const gltfs: Record<string, GLTF | null> = {};
export const clips: Record<string, Record<string, THREE.AnimationClip>> = {};
/** clips the rifle is fitted on: the original aim, gait and shot, not the extra rifle set */
export const RIFLE_ANIMS = ['Aim', 'Walk', 'Jog', 'Sprint', 'Shoot'] as const;
function chestYaw(clip: THREE.AnimationClip) {
  let q = new THREE.Quaternion();
  for (const n of ['Hips', 'Spine', 'Chest', 'UpperChest']) {
    const t = clip.tracks.find((tr) => tr.name === n + '.quaternion');
    if (!t) continue;
    q.multiply(new THREE.Quaternion(t.values[0], t.values[1], t.values[2], t.values[3]));
  }
  return new THREE.Euler().setFromQuaternion(q, 'YXZ').y;
}
/** Aim and Shoot face ~90° off the walk. Turn only the hips so the torso stays with the gait; the saved arm poses are local and stay put. */
function faceLike(clip: THREE.AnimationClip, yaw: number) {
  const t = clip.tracks.find((tr) => tr.name === 'Hips.quaternion');
  if (!t) return;
  const fix = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw - chestYaw(clip));
  const v = t.values;
  const q = new THREE.Quaternion();
  for (let i = 0; i < v.length; i += 4) {
    q.set(v[i], v[i + 1], v[i + 2], v[i + 3]).premultiply(fix);
    v[i] = q.x; v[i + 1] = q.y; v[i + 2] = q.z; v[i + 3] = q.w;
  }
}
function flatHips(c: THREE.AnimationClip) {
  for (const t of c.tracks) {
    if (t.name !== 'Hips.position' && !t.name.endsWith('Hips.position')) continue;
    const v = t.values;
    if (v.length < 3) continue;
    const x = v[0], y = v[1], z = v[2];
    for (let i = 3; i < v.length; i += 3) { v[i] = x; v[i + 1] = y; v[i + 2] = z; }
  }
}
function aliasClimb() {
  const h = clips.hero; if (!h) return;
  const add = (from: string, to: string, flat: boolean) => {
    const c = h[from]; if (!c || h[to]) return;
    const d = c.clone();
    d.name = to;
    if (flat) flatHips(d);
    h[to] = d;
  };
  add('ClimbUp', 'arrampicata su', false);
  add('ClimbDown', 'arrampicata giù', false);
  add('ClimbTop', 'arrivo sul bordo e salita', true);
}
function aimFacesWalk() {
  const hero = clips.hero;
  const walk = hero?.Walk;
  if (!walk) return;
  const yaw = chestYaw(walk);
  if (hero.Aim) faceLike(hero.Aim, yaw);
  if (hero.Shoot) faceLike(hero.Shoot, yaw);
}
/** served from public/, same bytes as the file in `assets nuovi` */
export const RAIDER_GLB = encodeURI('assets nuovi/Raider nuovo.glb');
/** axe swing, animation only. The mesh inside the file is thrown away. */
export const COLPO_GLB = encodeURI('assets nuovi/colpo di ascia.glb');
/** served from public/attachments, same file as attachments/coniglio.glb */
export const RABBIT_GLB = encodeURI('attachments/coniglio.glb');
/**
 * Mixamo names on Raider nuovo → the 28 hero joints.
 * GLTFLoader strips `:` `.` `/` `[]` from node names, so `mixamorig:Hips`
 * arrives as `mixamorigHips`. Both forms are mapped. Extra fingers stay put.
 */
const RAIDER_SRC: [string, string][] = [
  ['mixamorig:Hips', 'Hips'],
  ['mixamorig:Spine', 'Spine'],
  ['mixamorig:Spine1', 'Chest'],
  ['mixamorig:Spine2', 'UpperChest'],
  ['mixamorig:Neck', 'Neck'],
  ['mixamorig:Head', 'Head'],
  ['mixamorig:HeadTop_End', 'HeadTop'],
  ['headfront', 'HeadFront'],
  ['mixamorig:LeftShoulder', 'LeftShoulder'],
  ['mixamorig:LeftArm', 'LeftUpperArm'],
  ['mixamorig:LeftForeArm', 'LeftLowerArm'],
  ['mixamorig:LeftHand', 'LeftHand'],
  ['mixamorig:LeftHandMiddle1', 'LeftMiddleProximal'],
  ['mixamorig:RightShoulder', 'RightShoulder'],
  ['mixamorig:RightArm', 'RightUpperArm'],
  ['mixamorig:RightForeArm', 'RightLowerArm'],
  ['mixamorig:RightHand', 'RightHand'],
  ['mixamorig:RightHandMiddle1', 'RightMiddleProximal'],
  ['mixamorig:LeftUpLeg', 'LeftUpperLeg'],
  ['mixamorig:LeftLeg', 'LeftLowerLeg'],
  ['mixamorig:LeftFoot', 'LeftFoot'],
  ['mixamorig:LeftToeBase', 'LeftToes'],
  ['mixamorig:LeftToe_End', 'LeftToeEnd'],
  ['mixamorig:RightUpLeg', 'RightUpperLeg'],
  ['mixamorig:RightLeg', 'RightLowerLeg'],
  ['mixamorig:RightFoot', 'RightFoot'],
  ['mixamorig:RightToeBase', 'RightToes'],
  ['mixamorig:RightToe_End', 'RightToeEnd'],
];
function gltfNodeName(name: string) {
  return name.replace(/\s/g, '_').replace(/[\[\]\.\:\/]/g, '');
}
const RAIDER_BONE: Record<string, string> = {};
for (const [src, dst] of RAIDER_SRC) {
  RAIDER_BONE[src] = dst;
  RAIDER_BONE[gltfNodeName(src)] = dst;
}
type BoneRest = { p: THREE.Vector3; q: THREE.Quaternion };
const heroRest = new Map<string, BoneRest>();
const raiderRest = new Map<string, BoneRest>();
function readRests(root: THREE.Object3D | null | undefined, into: Map<string, BoneRest>) {
  into.clear();
  if (!root) return;
  root.traverse((o) => {
    if (!o.name) return;
    into.set(o.name, { p: o.position.clone(), q: o.quaternion.clone() });
  });
}
/** same swing the hero clip makes, measured from each rig's own rest. Raw quaternions twist this body: the rests are not equal. */
function retargetClip(src: THREE.AnimationClip): THREE.AnimationClip {
  const tracks: THREE.KeyframeTrack[] = [];
  for (const tr of src.tracks) {
    const dot = tr.name.lastIndexOf('.');
    if (dot < 0) continue;
    const bone = tr.name.slice(0, dot);
    const prop = tr.name.slice(dot + 1);
    const h = heroRest.get(bone);
    const r = raiderRest.get(bone);
    if (!h || !r) continue;
    const times = Array.from(tr.times);
    if (prop === 'quaternion') {
      const fix = r.q.clone().multiply(h.q.clone().invert());
      const v = tr.values;
      const out = new Float32Array(v.length);
      const q = new THREE.Quaternion();
      for (let i = 0; i < v.length; i += 4) {
        q.set(v[i], v[i + 1], v[i + 2], v[i + 3]).premultiply(fix);
        out[i] = q.x; out[i + 1] = q.y; out[i + 2] = q.z; out[i + 3] = q.w;
      }
      const nt = new THREE.QuaternionKeyframeTrack(bone + '.quaternion', times, out);
      nt.setInterpolation(tr.getInterpolation());
      tracks.push(nt);
    } else if (prop === 'position') {
      const v = tr.values;
      const out = new Float32Array(v.length);
      for (let i = 0; i < v.length; i += 3) {
        out[i] = r.p.x + (v[i] - h.p.x);
        out[i + 1] = r.p.y + (v[i + 1] - h.p.y);
        out[i + 2] = r.p.z + (v[i + 2] - h.p.z);
      }
      const nt = new THREE.VectorKeyframeTrack(bone + '.position', times, out);
      nt.setInterpolation(tr.getInterpolation());
      tracks.push(nt);
    } else if (prop === 'scale') {
      const nt = new THREE.VectorKeyframeTrack(bone + '.scale', times, Array.from(tr.values));
      nt.setInterpolation(tr.getInterpolation());
      tracks.push(nt);
    }
  }
  const clip = new THREE.AnimationClip(src.name, src.duration, tracks);
  (clip as unknown as { uuid: string }).uuid = THREE.MathUtils.generateUUID();
  return clip;
}
function renameNative(src: THREE.AnimationClip, name: string): THREE.AnimationClip {
  const tracks: THREE.KeyframeTrack[] = [];
  for (const tr of src.tracks) {
    const dot = tr.name.lastIndexOf('.');
    if (dot < 0) continue;
    const bone = tr.name.slice(0, dot);
    const prop = tr.name.slice(dot + 1);
    const mapped = RAIDER_BONE[bone] ?? bone;
    const nt = tr.clone();
    nt.name = mapped + '.' + prop;
    tracks.push(nt);
  }
  const clip = new THREE.AnimationClip(name, src.duration, tracks);
  (clip as unknown as { uuid: string }).uuid = THREE.MathUtils.generateUUID();
  return clip;
}
function dressRaider() {
  const g = gltfs.raider;
  if (!g) return;
  g.scene.traverse((o) => {
    const n = RAIDER_BONE[o.name];
    if (n) o.name = n;
  });
  readRests(gltfs.hero?.scene ?? null, heroRest);
  readRests(g.scene, raiderRest);
  const hero = clips.hero ?? {};
  const set: Record<string, THREE.AnimationClip> = {};
  for (const n of ['Idle', 'Walk', 'Jog', 'Sprint', 'Aim', 'Shoot', 'Axe', 'Hit', 'Death', 'Attack']) {
    const c = hero[n];
    if (c) set[n] = retargetClip(c);
  }
  for (const c of g.animations ?? []) {
    const key = /run/i.test(c.name) ? 'NativeRun' : /walk/i.test(c.name) ? 'NativeWalk' : '';
    if (key && !set[key]) set[key] = renameNative(c, key);
  }
  clips.raider = set;
  if (colpoClip) set.Axe = colpoClip;
}
const COLPO_DROP = new Set(['Hips', 'LeftUpperLeg', 'RightUpperLeg', 'LeftLowerLeg', 'RightLowerLeg', 'LeftFoot', 'RightFoot', 'LeftToes', 'RightToes', 'LeftToeEnd', 'RightToeEnd']);
let colpoClip: THREE.AnimationClip | null = null;
function dropGltfMesh(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) continue;
      for (const key in mat) {
        const v = (mat as unknown as Record<string, unknown>)[key];
        if (v && typeof v === 'object' && (v as THREE.Texture).isTexture) (v as THREE.Texture).dispose();
      }
      mat.dispose();
    }
  });
}
/** mixamo.com from colpo di ascia.glb, renamed onto the raider, hips and legs removed. */
function clipFromColpo(gltf: { animations: THREE.AnimationClip[]; scene: THREE.Object3D }) {
  const src = gltf.animations?.[0];
  dropGltfMesh(gltf.scene);
  if (!src) return null;
  const tracks: THREE.KeyframeTrack[] = [];
  for (const tr of src.tracks) {
    const dot = tr.name.lastIndexOf('.');
    if (dot < 0) continue;
    const bone = tr.name.slice(0, dot);
    const prop = tr.name.slice(dot + 1);
    const stripped = gltfNodeName(bone);
    const mapped = RAIDER_BONE[bone] ?? RAIDER_BONE[stripped] ?? stripped;
    if (COLPO_DROP.has(mapped)) continue;
    const nt = tr.clone();
    nt.name = mapped + '.' + prop;
    tracks.push(nt);
  }
  const clip = new THREE.AnimationClip('Axe', src.duration, tracks);
  (clip as unknown as { uuid: string }).uuid = THREE.MathUtils.generateUUID();
  return clip;
}
/** saved hero bone pose → this raider's rest. Unknown bones are left alone. */
export function boneFromHero(name: string, p: number[], q: number[]) {
  const h = heroRest.get(name);
  const r = raiderRest.get(name);
  if (!h || !r) return { p, q };
  const qi = new THREE.Quaternion(q[0] || 0, q[1] || 0, q[2] || 0, q[3] ?? 1);
  qi.premultiply(r.q.clone().multiply(h.q.clone().invert()));
  return {
    p: [r.p.x + ((p[0] || 0) - h.p.x), r.p.y + ((p[1] || 0) - h.p.y), r.p.z + ((p[2] || 0) - h.p.z)],
    q: [qi.x, qi.y, qi.z, qi.w],
  };
}
/** inverse of boneFromHero, so an edit on the raider is stored in hero space */
export function boneToHero(name: string, p: number[], q: number[]) {
  const h = heroRest.get(name);
  const r = raiderRest.get(name);
  if (!h || !r) return null;
  const qi = new THREE.Quaternion(q[0] || 0, q[1] || 0, q[2] || 0, q[3] ?? 1);
  qi.premultiply(h.q.clone().multiply(r.q.clone().invert()));
  return {
    p: [h.p.x + ((p[0] || 0) - r.p.x), h.p.y + ((p[1] || 0) - r.p.y), h.p.z + ((p[2] || 0) - r.p.z)],
    q: [qi.x, qi.y, qi.z, qi.w],
  };
}
const RAIDER_SYNC = ['Walk', 'Jog', 'Sprint', 'NativeWalk', 'NativeRun'];
const RAIDER_PHASE: Record<string, { off: number; cyc: number }> = {
  Walk: { off: .26, cyc: 1 },
  Jog: { off: .9, cyc: 1 },
  Sprint: { off: .21, cyc: 1 },
  NativeWalk: { off: .26, cyc: 1 },
  NativeRun: { off: .9, cyc: 1 },
};
export function tuneRaiderAnim(anim: Anim) {
  anim.sync = RAIDER_SYNC.slice();
  for (const k in RAIDER_PHASE) {
    anim.syncOff[k] = RAIDER_PHASE[k].off;
    anim.syncCyc[k] = RAIDER_PHASE[k].cyc;
  }
}
export async function loadAll(onProgress: (f: number) => void) {
  const chars = ['hero', 'wolf', 'deer', 'bear', 'boar'];
  const jobs: Promise<void>[] = [];
  let done = 0; const total = chars.length + 11;
  const tick = () => onProgress(++done / total);
  for (const c of chars) jobs.push(loader.loadAsync(`assets/characters/${c}/${c}.glb`).then((g) => { gltfs[c] = g; }).catch(() => { gltfs[c] = null; }).finally(tick));
  jobs.push(loader.loadAsync(RABBIT_GLB).then((g) => { gltfs.rabbit = g; }).catch(() => { gltfs.rabbit = null; }).finally(tick));
  jobs.push(loader.loadAsync(RAIDER_GLB).then((g) => { gltfs.raider = g; }).catch(() => { gltfs.raider = null; }).finally(tick));
  jobs.push(loader.loadAsync(COLPO_GLB).then((g) => { colpoClip = clipFromColpo(g); }).catch(() => { colpoClip = null; }).finally(tick));
  jobs.push(loader.loadAsync('assets/props/vehicles/offroad.glb').then((g) => { gltfs.offroad = g; }).catch(() => { gltfs.offroad = null; }).finally(tick));
  jobs.push(loader.loadAsync('assets/models/axe.glb').then((g) => { gltfs.axe = g; }).catch(() => { gltfs.axe = null; }).finally(tick));
  jobs.push(loader.loadAsync('assets/models/campfire.glb').then((g) => { gltfs.campfire = g; }).catch(() => { gltfs.campfire = null; }).finally(tick));
  jobs.push(loader.loadAsync('assets/models/backpack.glb').then((g) => { gltfs.backpack = g; }).catch(() => { gltfs.backpack = null; }).finally(tick));
  jobs.push(loader.loadAsync('assets/models/rifle.glb').then((g) => { gltfs.rifle = g; }).catch(() => { gltfs.rifle = null; }).finally(tick));
  jobs.push(loader.loadAsync('assets/models/bow.glb').then((g) => { gltfs.bow = g; }).catch(() => { gltfs.bow = null; }).finally(tick));
  jobs.push(loader.loadAsync('assets/models/arrow.glb').then((g) => { gltfs.arrow = g; }).catch(() => { gltfs.arrow = null; }).finally(tick));
  const heroAnims = ['Idle', 'Walk', 'Jog', 'Sprint', 'Carry', 'Chop', 'Attack', 'Axe', 'Drive', 'PickUp', 'Death', 'Wake', 'Torch', 'Hit', 'Bandage', 'Eat', 'Fix', 'Tired', 'Aim', 'Shoot', 'Interact', 'Stagger', 'DeepWalk', 'ClimbUp', 'ClimbDown', 'ClimbTop'];
  const lj = async (who: string, names: string[]) => {
    clips[who] = {};
    await Promise.all(names.map(async (n) => {
      try {
        const j = await (await fetch(`assets/anims/${who}/${n}.json`)).json();
        const c = THREE.AnimationClip.parse(j);
        (c as unknown as { uuid: string }).uuid = THREE.MathUtils.generateUUID();
        clips[who][n] = c;
      } catch { /* missing clip: character just won't play it */ }
    }));
  };
  jobs.push(lj('hero', heroAnims).then(() => { aimFacesWalk(); aliasClimb(); }).finally(tick));
  await Promise.all(jobs);
  dressRaider();
}
export function spawnChar(name: string): THREE.Object3D {
  const g = gltfs[name];
  if (!g) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.1, 4, 8), new THREE.MeshStandardMaterial({ color: 0x555555 }));
    m.position.y = 0.85;
    const grp = new THREE.Group(); grp.add(m); return grp;
  }
  const m = skClone(g.scene);
  m.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; }
  });
  return m;
}
/** frost the top of a character / prop (light snow dusting) */
export function frost(obj: THREE.Object3D, amt: number) {
  const done = new Map<THREE.Material, THREE.Material>();
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const m = mesh.material as THREE.MeshStandardMaterial;
    if (!m.isMeshStandardMaterial) return;
    let n = done.get(m) as THREE.MeshStandardMaterial | undefined;
    if (!n) { n = m.clone(); addSnowCover(n, amt); done.set(m, n); }
    mesh.material = n;
  });
}
export function findBone(obj: THREE.Object3D, name: string) {
  let b: THREE.Object3D | undefined;
  obj.traverse((o) => { if (!b && o.name === name) b = o; });
  return b;
}
interface OneShot { a: THREE.AnimationAction; dur: number; speed: number; w: number; fin: number; fout: number; hold: boolean; active: boolean; upper: boolean }
/**
 * Animation blender with hand-managed weights. Weights always add up to exactly 1,
 * so the character never leaks back to its bind (T) pose during transitions.
 * - base/locomotion layer: play(name) or blend({Walk:.3, Jog:.7}) with smooth fades
 * - one-shot layer: oneShot(name) fades in over the base and back out before it ends
 * - sync group: looping clips that share one gait phase (walk/jog/sprint stay in step)
 */
export class Anim {
  mixer: THREE.AnimationMixer; acts: Record<string, THREE.AnimationAction> = {};
  base = ''; lw: Record<string, number> = {}; lm: Record<string, number> = {}; lt: Record<string, number> = {}; fadeRate = 4;
  ones: OneShot[] = []; one: THREE.AnimationAction | null = null;
  sync: string[] = []; syncOff: Record<string, number> = {}; syncCyc: Record<string, number> = {}; phase = 0; phaseRate = 0; acc = 0;
  uppers: Record<string, THREE.AnimationAction> = {};
  /** while a ragdoll owns the bones, the mixer must not write over them */
  frozen = false;
  /** while set, the mixer owns this clip: no weight blender and no gait rewrite */
  holdClip = '';
  /** seconds left on a locked crossfade (climb) that must keep both clips */
  holdFade = 0;
  /** the locked clip asked to freeze on frame 0, but only after the mixer has sampled it once */
  holdPause = false;
  /** once the crossfade ends, hand the pose back to locomotion instead of hard-locking */
  holdRelease = false;
  /** optional pose layered on the mixer result, before anything else reads the bones */
  afterMix: (() => void) | null = null;
  crossFadeLocked(name: string, fade: number, paused: boolean, timeScale: number, once: boolean) {
    const next = this.acts[name];
    if (!next) return 0;
    const live: THREE.AnimationAction[] = [];
    let prev: THREE.AnimationAction | null = null;
    let best = 0;
    for (const k in this.acts) {
      if (k === name) continue;
      const a = this.acts[k];
      const w = a.enabled ? a.getEffectiveWeight() : 0;
      if (w > 0.001) live.push(a);
      if (w > best) { best = w; prev = a; }
    }
    for (const o of this.ones) {
      if (o.a.getEffectiveWeight() > 0.001 && !live.includes(o.a)) live.push(o.a);
      o.active = false;
    }
    this.ones.length = 0; this.one = null;
    this.lt = { [name]: 1 }; this.lw = { [name]: 1 }; this.lm = { [name]: 1 };
    this.base = name; this.phaseRate = 0; this.holdClip = name;
    const dur = Math.max(0.05, fade);
    // weight stays 1 on both sides: fadeIn/fadeOut multiply by this.weight, so 0 would be a T-pose
    next.enabled = true;
    next.reset();
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    next.setEffectiveWeight(1);
    next.timeScale = timeScale;
    next.paused = false;
    next.time = 0;
    next.play();
    if (prev) {
      prev.enabled = true;
      prev.setEffectiveWeight(1);
      prev.paused = false;
      if (!prev.isScheduled()) prev.play();
      prev.crossFadeTo(next, dur, false);
      for (const a of live) {
        if (a === prev) continue;
        const w = a.getEffectiveWeight();
        a.setEffectiveWeight(1);
        (a as unknown as { _scheduleFading(d: number, now: number, then: number): void })._scheduleFading(dur, w, 0);
      }
      this.holdFade = dur;
    } else this.holdFade = 0;
    // paused=true only after one mixer sample, otherwise frame 0 is never evaluated
    this.holdPause = paused;
    this.holdRelease = false;
    return next.getClip().duration;
  }
  /** pause / speed of the locked clip, without restarting it */
  driveLocked(name: string, paused: boolean, timeScale: number) {
    if (this.holdClip !== name) { this.crossFadeLocked(name, 0.2, paused, timeScale, false); return; }
    const a = this.acts[name]; if (!a) return;
    a.paused = paused; a.timeScale = timeScale;
    if (!a.isRunning()) a.play();
  }
  /** freeze the mixer on the last evaluated pose. Weights stay put so a later sample cannot fall back to the T-pose. */
  halt() {
    this.mixer.timeScale = 0;
    this.frozen = true;
    this.holdClip = '';
    this.holdFade = 0;
    this.holdPause = false;
    this.holdRelease = false;
  }
  /** bones that get procedural rotations after the mixer: their clean pose is restored every frame,
   *  because the mixer skips writing a bone whose blended value did not change (the extra rotation would pile up) */
  guarded: { b: THREE.Object3D; q: THREE.Quaternion }[] = [];
  guard(bones: (THREE.Object3D | undefined)[]) {
    for (const b of bones) if (b && !this.guarded.some((g) => g.b === b)) this.guarded.push({ b, q: b.quaternion.clone() });
  }
  constructor(public obj: THREE.Object3D, set: Record<string, THREE.AnimationClip>) {
    this.mixer = new THREE.AnimationMixer(obj);
    for (const k in set) {
      const a = this.mixer.clipAction(set[k]);
      a.setLoop(THREE.LoopRepeat, Infinity);
      a.play(); a.setEffectiveWeight(0);
      this.acts[k] = a;
    }
  }
  play(name: string, fade = 0.25, speed = 1) {
    const a = this.acts[name];
    if (!a) return;
    if (!this.sync.includes(name)) a.timeScale = speed;
    if (this.base === name && this.lt[name] === 1) return;
    this.base = name;
    this.lt = { [name]: 1 };
    this.fadeRate = 1 / Math.max(0.04, fade);
  }
  /** set target weights of the base layer (they are normalised) */
  blend(t: Record<string, number>, fade = 0.2) {
    this.lt = t;
    this.fadeRate = 1 / Math.max(0.04, fade);
    let best = '', bw = -1;
    for (const k in t) if (t[k] > bw) { bw = t[k]; best = k; }
    this.base = best;
  }
  /** a swing played only on the torso and the arms, so the legs keep the gait */
  upperAct(name: string) {
    const hit = this.uppers[name]; if (hit) return hit;
    const src = this.acts[name]; if (!src) return null;
    const re = /Spine|Chest|Neck|Head|Shoulder|Arm|Hand|Thumb|Index|Middle|Ring|Little/;
    const tracks = src.getClip().tracks.filter((t) => re.test(t.name));
    const clip = new THREE.AnimationClip(name + '#up', src.getClip().duration, tracks);
    const a = this.mixer.clipAction(clip);
    a.setLoop(THREE.LoopRepeat, Infinity); a.play(); a.setEffectiveWeight(0);
    this.uppers[name] = a;
    return a;
  }
  oneShot(name: string, fade = 0.15, speed = 1, hold = false, upper = false): number {
    const full = this.acts[name];
    if (!full) return 0;
    const a = (upper ? this.upperAct(name) : full) ?? full;
    for (const o of this.ones) o.active = false;
    let o = this.ones.find((x) => x.a === a);
    const dur = a.getClip().duration / speed;
    const fout = Math.min(upper ? 0.42 : 0.25, dur * 0.3);
    if (!o) { o = { a, dur, speed, w: 0, fin: fade, fout, hold, active: true, upper }; this.ones.push(o); }
    Object.assign(o, { dur, speed, fin: Math.max(0.04, fade), fout, hold, upper, active: true });
    a.reset();
    a.setLoop(THREE.LoopOnce, 1);
    a.clampWhenFinished = true;
    a.timeScale = speed;
    a.play();
    this.one = a;
    return dur;
  }
  busy() {
    const o = this.ones.find((x) => x.active);
    if (!o) return false;
    return o.hold || (o.a.getClip().duration - o.a.time) / o.speed > o.fout * 0.6;
  }
  /** 0..1 while the upper-body shoot clip is playing over the idle pose */
  shotKick() {
    let w = 0;
    for (const o of this.ones) {
      if (o.upper && o.a.getClip().name.startsWith('Shoot')) w = Math.max(w, o.w);
    }
    return w;
  }
  update(dt: number) {
    if (this.frozen) return;
    if (this.holdClip) {
      const a = this.acts[this.holdClip];
      if (a) {
        a.enabled = true;
        if (!a.isScheduled()) a.play();
      }
      for (const g of this.guarded) g.b.quaternion.copy(g.q);
      if (this.holdFade > 0) {
        this.holdFade = Math.max(0, this.holdFade - dt);
        this.mixer.update(dt);
        for (const g of this.guarded) g.q.copy(g.b.quaternion);
        if (this.holdPause && a) { a.paused = true; a.time = 0; this.holdPause = false; }
        return;
      }
      if (this.holdRelease) {
        this.holdClip = '';
        this.holdRelease = false;
        this.holdPause = false;
      } else {
        if (a) a.setEffectiveWeight(1);
        for (const k in this.acts) {
          if (k === this.holdClip) continue;
          const o = this.acts[k];
          if ((o as unknown as { _weightInterpolant: unknown })._weightInterpolant) continue;
          if (o.getEffectiveWeight() > 0) o.setEffectiveWeight(0);
        }
        this.mixer.update(dt);
        for (const g of this.guarded) g.q.copy(g.b.quaternion);
        return;
      }
    }
    // one-shot layer
    let W1 = 0;
    for (let i = this.ones.length - 1; i >= 0; i--) {
      const o = this.ones[i];
      const left = (o.a.getClip().duration - o.a.time) / o.speed;
      if (o.active && !o.hold && left <= o.fout) o.active = false;
      const target = o.active ? 1 : 0;
      const rate = o.active ? 1 / o.fin : 1 / o.fout;
      o.w = target > o.w ? Math.min(target, o.w + dt * rate) : Math.max(target, o.w - dt * rate);
      if (!o.active && o.w <= 0) { o.a.setEffectiveWeight(0); o.a.stop(); this.ones.splice(i, 1); if (this.one === o.a) this.one = null; continue; }
      W1 += o.w;
    }
    const oneScale = W1 > 1 ? 1 / W1 : 1;
    W1 = 0;
    for (const o of this.ones) {
      const s = o.w * o.w * (3 - 2 * o.w) * (o.upper ? 1 : oneScale);
      if (o.upper) {
        // full weight on the arms, while the base layer keeps the legs (a single track must not fall back to the bind pose)
        const a = Math.min(0.985, s);
        o.a.setEffectiveWeight(a <= 0.001 ? 0 : a / (1 - a));
      } else { o.a.setEffectiveWeight(s); W1 += s; }
    }
    W1 = Math.min(1, W1);
    // base layer: two cascaded smoothers give every cross-fade an eased S-curve; weights are normalised to exactly 1
    const tau = 0.3 / this.fadeRate, k = 1 - Math.exp(-dt / Math.max(0.01, tau));
    const keys = new Set([...Object.keys(this.lw), ...Object.keys(this.lt), ...Object.keys(this.lm)]);
    let sum = 0;
    for (const kk of keys) {
      const tg = this.lt[kk] ?? 0;
      const m = (this.lm[kk] ?? 0) + (tg - (this.lm[kk] ?? 0)) * k;
      const v = (this.lw[kk] ?? 0) + (m - (this.lw[kk] ?? 0)) * k;
      if (tg === 0 && m < 0.002 && v < 0.002) { delete this.lw[kk]; delete this.lm[kk]; this.acts[kk]?.setEffectiveWeight(0); continue; }
      this.lm[kk] = m; this.lw[kk] = v; sum += v;
    }
    for (const kk in this.lw) {
      const a = this.acts[kk];
      if (!a) continue;
      if (!a.enabled || !a.isRunning()) { a.enabled = true; a.play(); }
      a.setEffectiveWeight(sum > 0 ? (this.lw[kk] / sum) * (1 - W1) : 0);
    }
    // One shared gait clock, driven by ground speed (phaseRate = cycles/sec).
    // timeScale stays 0: the pose is sampled from that clock so Walk/Jog/Sprint cannot drift apart.
    if (this.sync.length) {
      // acc counts gait cycles; a clip holding n cycles plays 1/n of itself per cycle
      this.acc = (this.acc + dt * this.phaseRate * this.mixer.timeScale) % 12;
      this.phase = this.acc % 1;
      for (const k of this.sync) {
        const a = this.acts[k];
        if (!a || a.aimDrive) continue;
        const n = this.syncCyc[k] ?? 1;
        a.timeScale = 0;
        a.time = (((this.acc + (this.syncOff[k] ?? 0)) / n) % 1) * a.getClip().duration;
      }
    }
    for (const g of this.guarded) g.b.quaternion.copy(g.q);
    this.mixer.update(dt);
    for (const g of this.guarded) g.q.copy(g.b.quaternion);
    this.afterMix?.();
  }
}

// ---------- the creator's own models (trees, stones, twigs, logs, crates) ----------
export interface PropModel { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial }
export const propModels: Record<string, PropModel | null> = {};
/** every mesh of a model, fitted together, base on y=0. Pines and bushes use all of these (trunk + leaves). */
export interface PropPart { geo: THREE.BufferGeometry; mat: THREE.Material }
export const propParts: Record<string, PropPart[]> = {};
/** coarser copy of a multi-part model (pines), same fit, for trees far from the player */
export const propLodParts: Record<string, PropPart[]> = {};
/** lighter copy of a model, same size and place, for things far from the player */
export const propLod: Record<string, THREE.BufferGeometry | null> = {};
/** load a model, bake its transform, and fit it: `fit` scales (sx,sy,sz are the target size on the longest axis given), the base sits on y=0 unless centered */
async function loadProp(name: string, file: string, fit: (size: THREE.Vector3) => THREE.Vector3, ground: boolean, loFile?: string) {
  try {
    const g = await loader.loadAsync(file);
    let mesh: THREE.Mesh | null = null;
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (!mesh && m.isMesh) mesh = m; });
    if (!mesh) throw new Error('no mesh');
    const m = mesh as THREE.Mesh;
    const geo = m.geometry.clone();
    geo.applyMatrix4(m.matrixWorld);
    geo.computeBoundingBox();
    const bb = geo.boundingBox!, size = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
    geo.translate(-c.x, ground ? -bb.min.y : -c.y, -c.z);
    const s = fit(size);
    geo.scale(s.x, s.y, s.z);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    propModels[name] = { geo, mat: m.material as THREE.MeshStandardMaterial };
    if (loFile) {
      try {
        const lg = await loader.loadAsync(loFile);
        let lm: THREE.Mesh | null = null;
        lg.scene.updateMatrixWorld(true);
        lg.scene.traverse((o) => { const x = o as THREE.Mesh; if (!lm && x.isMesh) lm = x; });
        const l2 = (lm as unknown as THREE.Mesh).geometry.clone();
        l2.applyMatrix4((lm as unknown as THREE.Mesh).matrixWorld);
        l2.translate(-c.x, ground ? -bb.min.y : -c.y, -c.z); // exactly the same fit as the full model
        l2.scale(s.x, s.y, s.z);
        l2.computeBoundingBox(); l2.computeBoundingSphere();
        propLod[name] = l2;
      } catch { propLod[name] = null; }
    }
  } catch { propModels[name] = null; }
}
export async function loadProps() {
  const u = (k: number) => new THREE.Vector3(k, k, k);
  await Promise.all([
    loadParts('pine', 'assets/models/pine.glb', 10),
    loadParts('deadpine', 'assets/models/dead_pine.glb', 10),
    loadParts('bush', 'assets/models/bush.glb', 1.45),
    loadProp('stone', 'assets/models/stone.glb', (s) => u(0.46 / Math.max(s.x, s.z)), true),
    loadProp('twigs', 'assets/models/twigs.glb', (s) => u(1.15 / Math.max(s.x, s.z)), true),
    loadProp('log', 'assets/models/log.glb', (s) => { const k = 2.4 / s.x; return new THREE.Vector3(k, k * 1.2, k * 1.2); }, false), // 2.4 m long, like the old log
    loadProp('crate', 'assets/models/crate.glb', (s) => u(0.95 / s.x), true),
    loadProp('logwall', 'assets/models/log_wall.glb', (s) => new THREE.Vector3(1 / s.x, 1 / s.y, 1 / s.z), false), // unit size: stretched to each wall log
  ]);
}

/** one model, every mesh, same fit: height in metres, feet on y = 0. Keeps each material (bark, leaves).
 *  Heavy meshes are reduced. A framed pine stays the authored model; only the copy outside the camera is reduced. */
async function loadParts(name: string, file: string, height: number) {
  try {
    const g = await loader.loadAsync(file);
    g.scene.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) meshes.push(m); });
    if (!meshes.length) throw new Error('no mesh');
    const box = new THREE.Box3();
    const baked = meshes.map((m) => {
      const geo = m.geometry.clone();
      geo.applyMatrix4(m.matrixWorld);
      geo.computeBoundingBox();
      box.union(geo.boundingBox!);
      return geo;
    });
    const mats = meshes.map((m) => {
      const src = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial;
      const mat = src.clone();
      mat.vertexColors = false;
      mat.name = src.name || m.name || mat.name;
      const leaf = isLeafName(mat.name);
      const cutoff = mat.alphaTest || 0;
      if (leaf && name === 'pine') {
        mat.color.set(0xffffff);
        mat.emissive.set(0x000000);
        mat.alphaTest = cutoff > 0.05 ? cutoff : 0.3;
        mat.transparent = false;
        mat.depthWrite = true;
        mat.side = THREE.DoubleSide;
        if (mat.map) {
          const white = whiteNeedleMap(mat.map);
          mat.map = white;
          const depth = new THREE.MeshDepthMaterial({
            depthPacking: THREE.RGBADepthPacking,
            map: white,
            alphaTest: mat.alphaTest,
            side: THREE.DoubleSide,
          });
          mat.userData.leafDepth = depth;
        }
      } else if (mat.alphaTest > 0 || mat.transparent || mat.alphaMap) {
        mat.alphaTest = Math.max(mat.alphaTest || 0, 0.35);
        mat.transparent = false;
        mat.depthWrite = true;
        mat.side = THREE.DoubleSide;
      }
      return mat;
    });
    const size = box.getSize(new THREE.Vector3());
    const k = height / Math.max(0.001, size.y);
    const c = box.getCenter(new THREE.Vector3());
    const authentic = name === 'pine' || name === 'deadpine' || name === 'poplar';
    const tree = name === 'pine' || name === 'poplar';
    const cap = tree
      ? [{ tris: 3500, err: 0.025 }, { tris: 7000, err: 0.05 }]
      : name === 'bush'
        ? [{ tris: 1800, err: 0.05 }, { tris: 1600, err: 0.07 }]
        : [{ tris: 4000, err: 0.04 }];
    // The copy in the camera is the authored mesh. The lighter one is only for outside the frame.
    const far = authentic
      ? name === 'deadpine'
        ? [{ tris: 1400, err: 0.12 }, { tris: 1800, err: 0.14 }]
        : name === 'pine'
          ? [{ tris: 1600, err: 0.12 }, { tris: 2200, err: 0.14 }]
          : [{ tris: 700, err: 0.08 }, { tris: 1400, err: 0.1 }]
      : null;
    const parts: PropPart[] = [];
    const lods: PropPart[] = [];
    for (let i = 0; i < baked.length; i++) {
      const geo = baked[i];
      geo.translate(-c.x, -box.min.y, -c.z);
      geo.scale(k, k, k);
      const raw = takeMesh(geo);
      geo.dispose();
      const spec = cap[Math.min(i, cap.length - 1)];
      const near = authentic ? raw : await decimate(raw, spec.tris, spec.err);
      parts.push({ geo: toGeo(near), mat: mats[i] });
      if (far) {
        const f = far[Math.min(i, far.length - 1)];
        lods.push({ geo: toGeo(await decimate(raw, f.tris, f.err)), mat: mats[i] });
      }
    }
    for (const m of meshes) m.geometry.dispose();
    propParts[name] = parts;
    if (lods.length) propLodParts[name] = lods;
    propModels[name] = { geo: parts[0].geo, mat: mats[0] as THREE.MeshStandardMaterial };
  } catch { propParts[name] = []; propModels[name] = null; }
}

interface RawMesh { pos: Float32Array; nrm: Float32Array; uv: Float32Array; idx: Uint32Array }
function takeMesh(geo: THREE.BufferGeometry): RawMesh {
  if (!geo.getAttribute('normal')) geo.computeVertexNormals();
  const posA = geo.getAttribute('position'), nrmA = geo.getAttribute('normal'), uvA = geo.getAttribute('uv');
  const n = posA.count;
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = posA.getX(i); pos[i * 3 + 1] = posA.getY(i); pos[i * 3 + 2] = posA.getZ(i);
    nrm[i * 3] = nrmA.getX(i); nrm[i * 3 + 1] = nrmA.getY(i); nrm[i * 3 + 2] = nrmA.getZ(i);
    if (uvA) { uv[i * 2] = uvA.getX(i); uv[i * 2 + 1] = uvA.getY(i); }
  }
  const src = geo.index ? geo.index.array : null;
  const idx = src ? new Uint32Array(src) : new Uint32Array(n);
  if (!src) for (let i = 0; i < n; i++) idx[i] = i;
  return { pos, nrm, uv, idx };
}
function toGeo(m: RawMesh) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(m.uv, 2));
  g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
function isLeafName(name: string) {
  const n = name.toLowerCase();
  if (/branch|bark|trunk|wood|ramo|tronco/.test(n)) return false;
  return /leaf|leave|frond|foglie|needle|chioma/.test(n);
}
function whiteNeedleMap(src: THREE.Texture) {
  try {
    const image = src.image as CanvasImageSource & { width?: number; height?: number };
    const w = image?.width ?? 0, h = image?.height ?? 0;
    if (!w || !h) return src;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return src;
    g.drawImage(image, 0, 0);
    const im = g.getImageData(0, 0, w, h);
    const d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
      const v = 236 + Math.round(l * 19);
      d[i] = v; d[i + 1] = v; d[i + 2] = Math.min(255, v + 2);
    }
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = src.wrapS; t.wrapT = src.wrapT;
    t.flipY = src.flipY;
    t.anisotropy = src.anisotropy || 8;
    t.needsUpdate = true;
    return t;
  } catch { return src; }
}
function compact(idx: Uint32Array, pos: Float32Array, nrm: Float32Array, uv: Float32Array): RawMesh {
  const map = new Int32Array(pos.length / 3).fill(-1);
  const ip: number[] = [], inn: number[] = [], iuv: number[] = [];
  const out = new Uint32Array(idx.length);
  let n = 0;
  for (let i = 0; i < idx.length; i++) {
    const v = idx[i];
    let m = map[v];
    if (m < 0) {
      m = n++;
      map[v] = m;
      ip.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
      inn.push(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]);
      iuv.push(uv[v * 2], uv[v * 2 + 1]);
    }
    out[i] = m;
  }
  return { pos: new Float32Array(ip), nrm: new Float32Array(inn), uv: new Float32Array(iuv), idx: out };
}
/** fewer triangles, same shape. One pass from the original mesh: a loop would chew the leaves. */
async function decimate(raw: RawMesh, tris: number, maxErr: number): Promise<RawMesh> {
  if (raw.idx.length / 3 <= tris * 1.15 || !MeshoptSimplifier.supported) return raw;
  await MeshoptSimplifier.ready;
  const nv = raw.pos.length / 3;
  const attr = new Float32Array(nv * 5);
  for (let v = 0; v < nv; v++) {
    attr[v * 5] = raw.nrm[v * 3]; attr[v * 5 + 1] = raw.nrm[v * 3 + 1]; attr[v * 5 + 2] = raw.nrm[v * 3 + 2];
    attr[v * 5 + 3] = raw.uv[v * 2]; attr[v * 5 + 4] = raw.uv[v * 2 + 1];
  }
  const [ni] = MeshoptSimplifier.simplifyWithAttributes(raw.idx, raw.pos, 3, attr, 5, [0.25, 0.25, 0.25, 1.2, 1.2], null, Math.max(3, tris * 3), maxErr, ['Sparse']);
  if (ni.length < 3 || ni.length >= raw.idx.length) return raw;
  return compact(ni, raw.pos, raw.nrm, raw.uv);
}
/** A lighter copy of a mesh the editor placed. The original geometry is kept for the camera. */
export async function simplifyGeometry(geo: THREE.BufferGeometry, tris = 1400, maxErr = 0.14): Promise<THREE.BufferGeometry> {
  const raw = takeMesh(geo);
  const out = await decimate(raw, tris, maxErr);
  if (out === raw) return geo;
  return toGeo(out);
}

// The axe model is authored with the handle along Y and the blade wide on X, the handle sitting off to +X.
// Each use is scaled to the old procedural axe and turned so the edge points the same way.
type AxeKind = 'held' | 'ground' | 'raider';
let axeMeas: { ymin: number; span: number; hx: number; hz: number } | null = null;
function measureAxe() {
  if (axeMeas) return axeMeas;
  const root = gltfs.axe!.scene;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const ymin = box.min.y, span = box.max.y - ymin, cut = ymin + span * 0.72;
  const v = new THREE.Vector3();
  let hx = 0, hz = 0, n = 0;
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const a = m.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld);
      if (v.y < cut) { hx += v.x; hz += v.z; n++; }
    }
  });
  axeMeas = { ymin, span, hx: n ? hx / n : 0, hz: n ? hz / n : 0 };
  return axeMeas;
}
const AXE_FIT: Record<AxeKind, { len: number; butt: number; bladeZ: boolean }> = {
  held: { len: 0.56, butt: -0.155, bladeZ: true },
  ground: { len: 0.635, butt: -0.31, bladeZ: false },
  raider: { len: 0.745, butt: -0.075, bladeZ: true },
};
/** hunting rifle: the file lies on +X (butt at −X, muzzle at +X), about 1.90 long. Scale and grip are easy to nudge. */
export const RIFLE_FIT = { scale: 0.58, gripX: -0.08 };
/** muzzle along +Z, grip at the origin, so it drops into the old hand pose */
export function makeRifleMesh(): THREE.Object3D | null {
  const src = gltfs.rifle; if (!src) return null;
  const mesh = src.scene.clone(true);
  const s = RIFLE_FIT.scale;
  mesh.rotation.y = -Math.PI / 2;
  mesh.scale.setScalar(s);
  mesh.position.set(0, 0, -RIFLE_FIT.gripX * s);
  mesh.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  });
  return mesh;
}
/** hunting bow, about 1.15 m tall. The editor grip moves the group, not this mesh. */
export function makeBowMesh(): THREE.Object3D | null {
  const src = gltfs.bow; if (!src) return null;
  const mesh = src.scene.clone(true);
  mesh.scale.setScalar(1.15 / 1.903);
  mesh.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  });
  return mesh;
}
/** arrow shaft along +X, about 0.82 m. Flight aims that axis at the pointer. */
export function makeArrowMesh(): THREE.Object3D | null {
  const src = gltfs.arrow; if (!src) return null;
  const mesh = src.scene.clone(true);
  mesh.scale.setScalar(0.82 / 1.904);
  mesh.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  });
  return mesh;
}
/** a copy of the axe, sized and aimed like the old one. null if the file did not load */
export function makeAxeMesh(kind: AxeKind): THREE.Object3D | null {
  const src = gltfs.axe; if (!src) return null;
  const mesh = src.scene.clone(true);
  const { ymin, span, hx, hz } = measureAxe();
  const fit = AXE_FIT[kind], s = fit.len / span;
  if (fit.bladeZ) mesh.rotation.y = Math.PI / 2;
  mesh.scale.setScalar(s);
  mesh.position.set(fit.bladeZ ? hz * s : -hx * s, fit.butt - ymin * s, fit.bladeZ ? hx * s : -hz * s);
  mesh.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true;
    if (kind !== 'ground') m.frustumCulled = false;
    const mat = m.material as THREE.MeshStandardMaterial;
    if (mat?.isMeshStandardMaterial && !mat.roughnessMap && mat.roughness > 0.95) mat.roughness = 0.78;
  });
  return mesh;
}
let fireMeas: { ymin: number; cx: number; cz: number; diam: number } | null = null;
/** the campfire, footprint of the old stone ring (about 1.42 m), base on the ground */
export function makeFireMesh(): THREE.Object3D | null {
  const src = gltfs.campfire; if (!src) return null;
  if (!fireMeas) {
    const root = src.scene; root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    fireMeas = { ymin: box.min.y, cx: (box.min.x + box.max.x) / 2, cz: (box.min.z + box.max.z) / 2, diam: Math.max(box.max.x - box.min.x, box.max.z - box.min.z) };
  }
  const mesh = src.scene.clone(true);
  const s = 1.42 / fireMeas.diam;
  mesh.scale.setScalar(s);
  mesh.position.set(-fireMeas.cx * s, -fireMeas.ymin * s, -fireMeas.cz * s);
  mesh.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return mesh;
}
/** the tactical pack, as authored. The editor fit places it on the shoulders. */
export function makePackMesh(): THREE.Object3D | null {
  const src = gltfs.backpack; if (!src) return null;
  const mesh = src.scene.clone(true);
  mesh.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  });
  return mesh;
}
