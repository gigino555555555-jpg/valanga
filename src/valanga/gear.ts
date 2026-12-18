// Weapon poses for the player, and the raider offset on top of those poses.
// Salva agganci writes public/assets/level/gear.json. It is the game, every new session.
// Enemy rifle/axe: the live grip is the hero grip retargeted onto the raider, plus an optional nudge.
import * as THREE from 'three';
import { G } from './state';
import { level, emptyGear, defaultRifleGrip, type GearBook, type RifleGrip, ARM_BONES, RIFLE_BONES, TORSO_BONES } from './leveldata';
import { spawnChar, clips, Anim, findBone, makeRifleMesh, makeAxeMesh } from './models';
import { convertHeroGrip } from './retarget';

export type FitWho = 'player' | 'enemy';
export type FitTool = 'rifle' | 'axe' | 'bow' | 'arrow';
export const AXE_ANIMS = ['Idle', 'Walk', 'Aim', 'AimWalk', 'Jog', 'Sprint', 'Axe', 'Chop', 'Attack'] as const;
export const ENEMY_RIFLE_ANIMS = ['Idle', 'Walk', 'Aim', 'AimWalk', 'Jog', 'Sprint', 'Shoot'] as const;
export const ENEMY_AXE_ANIMS = ['Idle', 'Walk', 'Aim', 'AimWalk', 'Jog', 'Sprint', 'Axe', 'Attack'] as const;
const RIFLE_CLIPS = ['Idle', 'Walk', 'Aim', 'AimWalk', 'Jog', 'Sprint', 'Shoot'] as const;
const LS = 'valanga_gear';

let book: GearBook = emptyGear();
let who: FitWho = 'player';
let tool: FitTool = 'rifle';
const base: Record<string, RifleGrip> = {};

export function gearWho() { return who; }
export function gearTool() { return tool; }
export function useGear(w: FitWho, t: FitTool) { who = w; tool = t; }
export function clipNames(): readonly string[] {
  if (who === 'enemy') return tool === 'rifle' ? ENEMY_RIFLE_ANIMS : ENEMY_AXE_ANIMS;
  if (tool === 'axe') return AXE_ANIMS;
  return RIFLE_CLIPS;
}
export function gearBook() { return book; }

function bag(w: FitWho) {
  return book[w] as unknown as Record<FitTool, Record<string, RifleGrip>>;
}
function slot() { return bag(who)[tool]; }
function round4(n: number) { return Math.round(n * 10000) / 10000; }
function playerSource(t: 'rifle' | 'axe', clip: string): RifleGrip | undefined {
  const hero = book.player[t];
  return hero[clip] ?? (clip === 'AimWalk' ? hero.Aim : undefined) ?? hero.Idle;
}
function converted(t: 'rifle' | 'axe', clip: string): RifleGrip {
  const src = playerSource(t, clip);
  return src ? convertHeroGrip(src) : defaultRifleGrip();
}
function quatOf(q: number[]) {
  return new THREE.Quaternion(q[0] || 0, q[1] || 0, q[2] || 0, q[3] ?? 1);
}
function sameArms(a?: RifleGrip['arms'], b?: RifleGrip['arms']) {
  const ak = a ? Object.keys(a) : [];
  const bk = b ? Object.keys(b) : [];
  if (ak.length !== bk.length) return false;
  for (const k of ak) {
    const x = a?.[k], y = b?.[k];
    if (!x || !y) return false;
    for (let i = 0; i < 3; i++) if (Math.abs((x.p[i] || 0) - (y.p[i] || 0)) > 0.0008) return false;
    for (let i = 0; i < 4; i++) if (Math.abs((x.q[i] || 0) - (y.q[i] || 0)) > 0.0008) return false;
  }
  return true;
}
function sameFlags(a: RifleGrip, b: RifleGrip) {
  const A = armSides(a), B = armSides(b);
  return A.right === B.right && A.left === B.left;
}
/** finalAttachment = convertedHeroAttachment + optionalRaiderDelta */
function composeEnemy(base: RifleGrip, d: RifleGrip): RifleGrip {
  const q = quatOf(base.q).multiply(quatOf(d.q)).normalize();
  const out: RifleGrip = {
    bone: d.bone || base.bone,
    p: base.p.map((v, i) => round4(v + (d.p[i] || 0))),
    q: [round4(q.x), round4(q.y), round4(q.z), round4(q.w)],
    s: base.s.map((v, i) => round4((v || 1) * (d.s[i] ?? 1))),
  };
  if (d.arms) {
    if (Object.keys(d.arms).length) out.arms = copyArms(d.arms);
  } else if (base.arms) out.arms = copyArms(base.arms);
  if (typeof d.freezeRight === 'boolean' || typeof d.freezeLeft === 'boolean' || d.freezeArms === true) {
    if (typeof d.freezeRight === 'boolean') out.freezeRight = d.freezeRight;
    if (typeof d.freezeLeft === 'boolean') out.freezeLeft = d.freezeLeft;
    if (d.freezeArms) out.freezeArms = true;
  } else {
    if (base.freezeArms) out.freezeArms = true;
    if (typeof base.freezeRight === 'boolean') out.freezeRight = base.freezeRight;
    if (typeof base.freezeLeft === 'boolean') out.freezeLeft = base.freezeLeft;
  }
  if (typeof (d.yaw ?? base.yaw) === 'number') out.yaw = (d.yaw ?? base.yaw) as number;
  return out;
}
function writeEnemy(t: 'rifle' | 'axe', clip: string, absolute: RifleGrip) {
  const base = converted(t, clip);
  const dq = quatOf(base.q).invert().multiply(quatOf(absolute.q));
  const dp = [0, 1, 2].map((i) => round4((absolute.p[i] || 0) - (base.p[i] || 0)));
  const ds = [0, 1, 2].map((i) => round4((absolute.s[i] || 1) / (base.s[i] || 1)));
  const moved = dp.some((v) => Math.abs(v) > 0.0008)
    || ds.some((v) => Math.abs(v - 1) > 0.0008)
    || Math.hypot(dq.x, dq.y, dq.z) > 0.008;
  const armsDiffer = !sameArms(absolute.arms, base.arms);
  const flagsDiffer = !sameFlags(absolute, base);
  const boneDiffer = (absolute.bone || 'RightHand') !== (base.bone || 'RightHand');
  const side = book.enemy[t];
  if (!moved && !armsDiffer && !flagsDiffer && !boneDiffer) { delete side[clip]; return; }
  const stored: RifleGrip = {
    bone: absolute.bone || base.bone,
    p: dp,
    q: [round4(dq.x), round4(dq.y), round4(dq.z), round4(dq.w)],
    s: ds,
    off: true,
  };
  if (armsDiffer) stored.arms = absolute.arms ? copyArms(absolute.arms)! : {};
  if (flagsDiffer) {
    const s = armSides(absolute);
    stored.freezeRight = s.right;
    stored.freezeLeft = s.left;
    if (s.right || s.left) stored.freezeArms = true;
  }
  side[clip] = stored;
}
export function gripAt(w: FitWho, t: FitTool, clip: string): RifleGrip {
  const slot = bag(w)[t];
  if (w === 'enemy' && (t === 'rifle' || t === 'axe')) {
    const live = converted(t, clip);
    const saved = slot?.[clip];
    if (!saved) return live;
    if (!saved.off) return copyGrip(saved);
    return composeEnemy(live, saved);
  }
  if (slot?.[clip]) return slot[clip];
  if (clip === 'AimWalk' && slot?.Aim) return slot.Aim;
  return base[w + ':' + t] ?? defaultRifleGrip();
}
export function putGrip(clip: string, g: RifleGrip) {
  if (who === 'enemy' && (tool === 'rifle' || tool === 'axe')) { writeEnemy(tool, clip, g); return; }
  slot()[clip] = g;
}
export function putGripAt(w: FitWho, t: FitTool, clip: string, g: RifleGrip) {
  if (w === 'enemy' && (t === 'rifle' || t === 'axe')) { writeEnemy(t, clip, g); return; }
  const side = book[w] as unknown as Record<string, Record<string, RifleGrip>>;
  if (!side[t]) side[t] = {};
  side[t][clip] = g;
}
export function dropGrip(clip: string) { delete slot()[clip]; }
/** drop every manual enemy offset so rifle and axe follow the player again. Bow is not touched. */
export function copyAllFromHero(): number {
  book.enemy.rifle = {};
  book.enemy.axe = {};
  level.gear = book;
  let n = 0;
  for (const c of ENEMY_RIFLE_ANIMS) if (playerSource('rifle', c)) n++;
  for (const c of ENEMY_AXE_ANIMS) if (playerSource('axe', c)) n++;
  return n;
}
export function poseFallback() {
  if (tool === 'axe') return 'Idle';
  return who === 'enemy' ? 'Idle' : 'Aim';
}

function copyArms(arms?: RifleGrip['arms']) {
  if (!arms) return undefined;
  const o: NonNullable<RifleGrip['arms']> = {};
  for (const k in arms) o[k] = { p: arms[k].p.slice(), q: arms[k].q.slice() };
  return o;
}
export function copyGrip(g: RifleGrip): RifleGrip {
  const o: RifleGrip = { bone: g.bone, p: g.p.slice(), q: g.q.slice(), s: g.s.slice() };
  const arms = copyArms(g.arms);
  if (arms) o.arms = arms;
  if (g.freezeArms) o.freezeArms = true;
  if (typeof g.freezeRight === 'boolean') o.freezeRight = g.freezeRight;
  if (typeof g.freezeLeft === 'boolean') o.freezeLeft = g.freezeLeft;
  if (typeof g.yaw === 'number') o.yaw = g.yaw;
  if (g.off) o.off = true;
  return o;
}
export function readObjGrip(obj: THREE.Object3D): RifleGrip {
  const q = obj.quaternion;
  const r = (n: number) => Math.round(n * 10000) / 10000;
  const bone = obj.parent?.name || 'RightHand';
  return {
    bone, p: [r(obj.position.x), r(obj.position.y), r(obj.position.z)],
    q: [r(q.x), r(q.y), r(q.z), r(q.w)],
    s: [r(obj.scale.x), r(obj.scale.y), r(obj.scale.z)],
  };
}
export function captureBase(w: FitWho, t: FitTool, obj: THREE.Object3D) {
  base[w + ':' + t] = readObjGrip(obj);
}

function mergeBook(src: GearBook | null | undefined) {
  if (!src) return;
  for (const t of ['rifle', 'axe', 'bow', 'arrow'] as const) {
    const m = src.player?.[t];
    if (!m) continue;
    for (const k in m) book.player[t][k] = copyGrip(m[k]);
  }
  for (const t of ['rifle', 'axe'] as const) {
    const m = src.enemy?.[t];
    if (!m) continue;
    for (const k in m) book.enemy[t][k] = copyGrip(m[k]);
  }
}

export async function loadGear() {
  book = emptyGear();
  if (level.gear) mergeBook(level.gear);
  else if (level.rifle) book.player.rifle = { ...level.rifle };
  let file: GearBook | null = null;
  const pull = async (url: string) => {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) return null;
    return await r.json() as GearBook;
  };
  try { file = await pull('/__gear?t=' + Date.now()); } catch { /* dev endpoint down */ }
  if (!file) { try { file = await pull('assets/level/gear.json?t=' + Date.now()); } catch { /* no file yet */ } }
  if (file && file.player) mergeBook(file);
  else {
    try {
      const raw = localStorage.getItem(LS);
      if (raw) mergeBook(JSON.parse(raw));
    } catch { /* ignore */ }
  }
  level.gear = book;
  level.rifle = book.player.rifle;
}

export async function saveGear(): Promise<boolean> {
  level.gear = book;
  level.rifle = book.player.rifle;
  const body = JSON.stringify(book);
  try { localStorage.setItem(LS, body); } catch { /* quota */ }
  try {
    const r = await fetch('/__gear', { method: 'POST', headers: { 'content-type': 'application/json' }, body });
    return r.ok;
  } catch { return false; }
}

let dummy: { root: THREE.Object3D; anim: Anim; rifle: THREE.Object3D; axe: THREE.Object3D } | null = null;
function handScale(model: THREE.Object3D) {
  const h = findBone(model, 'RightHand');
  return h ? 1 / (h.getWorldScale(new THREE.Vector3()).x || 1) : 1;
}
export function ensureEnemy() {
  if (dummy) return dummy;
  const root = spawnChar('raider');
  root.visible = false;
  const anim = new Anim(root, { ...(clips.raider ?? {}) });
  anim.play('Idle');
  const sc = handScale(root);
  const rifle = new THREE.Group();
  const rm = makeRifleMesh();
  if (rm) rifle.add(rm);
  rifle.scale.setScalar(sc);
  rifle.visible = false;
  const axe = new THREE.Group();
  const am = makeAxeMesh('held');
  if (am) axe.add(am);
  axe.scale.setScalar(sc);
  axe.visible = false;
  const hand = findBone(root, 'RightHand');
  if (hand) { hand.add(rifle); hand.add(axe); }
  G.scene.add(root);
  captureBase('enemy', 'rifle', rifle);
  captureBase('enemy', 'axe', axe);
  dummy = { root, anim, rifle, axe };
  return dummy;
}
export function enemyModel() { return ensureEnemy().root; }
export function enemyAnim() { return ensureEnemy().anim; }
export function enemyRoot() { return ensureEnemy().root; }
export function enemyWeapon() { const d = ensureEnemy(); return tool === 'axe' ? d.axe : d.rifle; }
export function showEnemy(at: THREE.Vector3, heading: number) {
  const d = ensureEnemy();
  d.root.visible = true;
  d.root.position.copy(at);
  d.root.rotation.y = heading;
  d.rifle.visible = tool === 'rifle';
  d.axe.visible = tool === 'axe';
}
export function hideEnemy() { if (dummy) dummy.root.visible = false; }

const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
export function dominantClip(anim: Anim | null, names: readonly string[], fallback: string) {
  let best = fallback, w = 0.45;
  if (!anim) return best;
  for (const n of names) {
    const a = anim.acts[n];
    if (!a) continue;
    const ew = a.enabled ? a.getEffectiveWeight() : 0;
    if (ew > w) { w = ew; best = n; }
  }
  return best;
}
/** move the weapon and, when the clip asks for it, hold the upper limbs still */
export function applyFit(model: THREE.Object3D, weapon: THREE.Object3D, w: FitWho, t: FitTool, clip: string, dt: number, skipPose = false) {
  const g = gripAt(w, t, clip);
  const bone = findBone(model, (RIFLE_BONES as readonly string[]).includes(g.bone) ? g.bone : 'RightHand');
  if (bone && weapon.parent !== bone) bone.add(weapon);
  const k = dt <= 0 ? 1 : 1 - Math.exp(-dt / 0.08);
  _p.set(g.p[0] || 0, g.p[1] || 0, g.p[2] || 0);
  _q.set(g.q[0] || 0, g.q[1] || 0, g.q[2] || 0, g.q[3] ?? 1).normalize();
  _s.set(g.s[0] || 1, g.s[1] || 1, g.s[2] || 1);
  weapon.position.lerp(_p, k);
  weapon.quaternion.slerp(_q, k);
  weapon.scale.lerp(_s, k);
  if (skipPose || !g.arms) return;
  for (const bn in g.arms) {
    const torso = (TORSO_BONES as readonly string[]).includes(bn);
    if (!torso && !armFrozen(g, bn)) continue;
    const b = findBone(model, bn);
    const a = g.arms[bn];
    if (!b) continue;
    b.quaternion.set(a.q[0] || 0, a.q[1] || 0, a.q[2] || 0, a.q[3] ?? 1);
    b.position.set(a.p[0] || 0, a.p[1] || 0, a.p[2] || 0);
  }
}
export function upperBones() { return ARM_BONES; }
export type ArmSide = 'right' | 'left';
/** old saves only have freezeArms: that still means both sides */
export function armSides(g: RifleGrip): { right: boolean; left: boolean } {
  if (typeof g.freezeRight === 'boolean' || typeof g.freezeLeft === 'boolean') {
    return { right: g.freezeRight === true, left: g.freezeLeft === true };
  }
  const both = g.freezeArms === true;
  return { right: both, left: both };
}
export function boneSide(name: string): ArmSide | null {
  if (name.startsWith('Right')) return 'right';
  if (name.startsWith('Left')) return 'left';
  return null;
}
export function armFrozen(g: RifleGrip, bone: string) {
  const side = boneSide(bone);
  if (!side) return false;
  const s = armSides(g);
  return side === 'right' ? s.right : s.left;
}
