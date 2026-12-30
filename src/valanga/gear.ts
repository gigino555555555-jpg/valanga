// Weapon poses (grip, arms, frozen upper body).
// Player and raiders keep separate rifle/axe books. An enemy clip with no
// save of its own still shows the player pose. Editing Nemici never writes
// the player book. The bow stays on the player.
// Salva agganci writes public/assets/level/gear.json.
import * as THREE from 'three';
import { G } from './state';
import { level, emptyGear, defaultRifleGrip, type GearBook, type RifleGrip, type SwingClip, ARM_BONES, RIFLE_BONES, TORSO_BONES, parseSwing } from './leveldata';
import { spawnChar, clips, Anim, findBone, makeRifleMesh, makeAxeMesh, makeBowMesh, makeArrowMesh, tuneRaiderAnim, boneFromHero } from './models';

export type FitWho = 'player' | 'enemy';
export type FitTool = 'rifle' | 'axe' | 'bow' | 'arrow';
export const AXE_ANIMS = ['Idle', 'Walk', 'Aim', 'AimWalk', 'Jog', 'Sprint', 'Axe', 'Chop', 'Attack'] as const;
export const ENEMY_RIFLE_ANIMS = ['Idle', 'Walk', 'Jog', 'Sprint', 'Aim', 'AimWalk', 'Shoot'] as const;
export const ENEMY_AXE_ANIMS = ['Idle', 'Walk', 'Jog', 'Sprint', 'Aim', 'AimWalk', 'Axe', 'Colpo2'] as const;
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
function enemyTool(t: FitTool): t is 'rifle' | 'axe' {
  return t === 'rifle' || t === 'axe';
}
export function gripAt(w: FitWho, t: FitTool, clip: string): RifleGrip {
  const own = bag(w)[t];
  if (own?.[clip]) return own[clip];
  if (clip === 'AimWalk' && own?.Aim) return own.Aim;
  if (w === 'enemy' && enemyTool(t)) {
    const shared = book.player[t];
    if (shared?.[clip]) return shared[clip];
    if (clip === 'AimWalk' && shared?.Aim) return shared.Aim;
  }
  return base[w + ':' + t] ?? base['player:' + t] ?? defaultRifleGrip();
}
export function hasGrip(w: FitWho, t: FitTool, clip: string) {
  const own = bag(w)[t];
  if (own?.[clip]) return true;
  return w === 'enemy' && enemyTool(t) && !!book.player[t]?.[clip];
}
export function putGrip(clip: string, g: RifleGrip) {
  putGripAt(who, tool, clip, g);
}
export function putGripAt(w: FitWho, t: FitTool, clip: string, g: RifleGrip) {
  const side = book[w] as unknown as Record<string, Record<string, RifleGrip>>;
  if (!side[t]) side[t] = {};
  side[t][clip] = copyGrip(g);
}
export function dropGrip(clip: string) {
  delete slot()[clip];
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
  if (g.freezeBones?.length) o.freezeBones = g.freezeBones.filter((n) => (ARM_BONES as readonly string[]).includes(n));
  if (typeof g.yaw === 'number') o.yaw = g.yaw;
  if (typeof g.laserH === 'number' && isFinite(g.laserH)) o.laserH = Math.max(-0.8, Math.min(1.2, Math.round(g.laserH * 100) / 100));
  if (g.laserGun) o.laserGun = true;
  if (typeof g.laserLen === 'number' && isFinite(g.laserLen)) o.laserLen = Math.max(0.05, Math.min(12, Math.round(g.laserLen * 100) / 100));
  const swing = parseSwing(g.swing);
  if (swing) o.swing = swing;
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
  // A pose edited on Nemici can sit in the browser while gear.json still has an empty enemy book.
  try {
    const raw = localStorage.getItem(LS);
    if (raw) {
      const extra = JSON.parse(raw) as GearBook;
      for (const t of ['rifle', 'axe'] as const) {
        const m = extra.enemy?.[t];
        if (!m) continue;
        for (const k in m) if (!book.enemy[t][k]) book.enemy[t][k] = copyGrip(m[k]);
      }
    }
  } catch { /* ignore */ }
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
  tuneRaiderAnim(anim);
  anim.play('Idle');
  const sc = handScale(root);
  const rifle = new THREE.Group();
  const rm = makeRifleMesh();
  if (rm) rifle.add(rm);
  rifle.scale.setScalar(sc);
  rifle.rotation.set(0, 0, Math.PI / 2);
  rifle.visible = false;
  const axe = new THREE.Group();
  const am = makeAxeMesh('raider');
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

let aimGuide: THREE.Line | null = null;
let aimMark: THREE.Mesh | null = null;
const _guideA = new THREE.Vector3();
const _guideB = new THREE.Vector3();
const _yawQ = new THREE.Quaternion();
const _yawE = new THREE.Euler();
function worldYaw(model: THREE.Object3D) {
  model.updateWorldMatrix(true, false);
  model.getWorldQuaternion(_yawQ);
  _yawE.setFromQuaternion(_yawQ, 'YXZ');
  return _yawE.y;
}
function laserGripOf(who: FitWho, clip: string): RifleGrip | undefined {
  const bookG = who === 'enemy' ? book.enemy.rifle : book.player.rifle;
  const own = bookG[clip];
  if (own) return own;
  if (who === 'enemy' && (clip === 'AimWalk' || clip === 'Shoot') && bookG.Aim) return bookG.Aim;
  return undefined;
}
/** Saved enemy beam for one pose. Aim, AimWalk and Shoot stay separate: a length saved on Mira is not reused on Sparo. */
export function readLaserFit(clip: string, who: FitWho = 'enemy') {
  const name = clip === 'AimWalk' || clip === 'Shoot' ? clip : 'Aim';
  const g = laserGripOf(who, name);
  const h = typeof g?.laserH === 'number' && isFinite(g.laserH) ? g.laserH : 0;
  const len = typeof g?.laserLen === 'number' && isFinite(g.laserLen) ? Math.max(0.05, Math.min(12, g.laserLen)) : 12;
  return { h, gun: !!g?.laserGun, len };
}
/** Beam start. Height lifts it; laserGun sticks it to the muzzle. Gameplay uses this only for raiders. */
export function laserStart(model: THREE.Object3D, weapon: THREE.Object3D | null, clip: string, out: THREE.Vector3, who: FitWho = 'enemy') {
  const name = clip === 'AimWalk' || clip === 'Shoot' ? clip : 'Aim';
  const g = laserGripOf(who, name);
  const h = typeof g?.laserH === 'number' && isFinite(g.laserH) ? g.laserH : 0;
  model.updateMatrixWorld(true);
  if (g?.laserGun && weapon) {
    weapon.updateWorldMatrix(true, false);
    out.set(0, 0.02, 0.78).applyMatrix4(weapon.matrixWorld);
  } else {
    const chest = findBone(model, 'UpperChest') || findBone(model, 'Chest');
    if (chest) chest.getWorldPosition(out);
    else {
      model.getWorldPosition(out);
      out.y += 1.45;
    }
    const yaw = worldYaw(model);
    out.x += Math.sin(yaw) * 0.22;
    out.z += Math.cos(yaw) * 0.22;
  }
  out.y += h;
  return out;
}
/** Straight beam. The far end stays on the aim point. Length shortens from the start (the body) toward that point. */
export function laserEnds(ax: number, ay: number, az: number, bx: number, by: number, bz: number, len: number) {
  let dx = bx - ax, dy = by - ay, dz = bz - az;
  const span = Math.hypot(dx, dy, dz) || 1;
  dx /= span; dy /= span; dz /= span;
  const reach = Math.max(0.05, Math.min(len, span));
  const gap = Math.max(0, span - reach);
  return {
    x0: ax + dx * gap, y0: ay + dy * gap, z0: az + dz * gap,
    x1: bx, y1: by, z1: bz,
  };
}
export function laserLength(clip: string): number | undefined {
  const n = laserGripOf('enemy', clip)?.laserLen;
  if (typeof n !== 'number' || !isFinite(n)) return undefined;
  return Math.max(0.05, Math.min(12, n));
}
export function writeLaserFit(clip: string, h: number, gun: boolean, who: FitWho = 'enemy', len = 12) {
  const g = copyGrip(gripAt(who, 'rifle', clip));
  g.laserH = Math.max(-0.8, Math.min(1.2, Math.round(h * 100) / 100));
  g.laserGun = gun;
  if (who === 'enemy') g.laserLen = Math.max(0.05, Math.min(12, Math.round(len * 100) / 100));
  putGripAt(who, 'rifle', clip, g);
}
/** Editor guide only. The far dot is the aim center: the player for a raider, the crosshair for the hero. Never drawn on the hero in play. */
export function paintPoseLaser(on: boolean, clip: string, who: FitWho, model: THREE.Object3D | null, weapon: THREE.Object3D | null) {
  if (!on || !model) {
    if (aimGuide) aimGuide.visible = false;
    if (aimMark) aimMark.visible = false;
    return;
  }
  if (!aimGuide) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xff2218, transparent: true, opacity: 0.92, depthTest: false });
    aimGuide = new THREE.Line(geo, mat);
    aimGuide.frustumCulled = false;
    aimGuide.renderOrder = 12;
    G.scene.add(aimGuide);
    aimMark = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2218, depthTest: false }));
    aimMark.frustumCulled = false;
    aimMark.renderOrder = 12;
    G.scene.add(aimMark);
  }
  laserStart(model, weapon, clip, _guideA, who);
  model.getWorldPosition(_guideB);
  const yaw = worldYaw(model);
  const aimX = _guideB.x + Math.sin(yaw) * 12;
  const aimY = _guideB.y + 1.15;
  const aimZ = _guideB.z + Math.cos(yaw) * 12;
  const len = who === 'enemy' ? readLaserFit(clip, 'enemy').len : 12;
  const seg = laserEnds(_guideA.x, _guideA.y, _guideA.z, aimX, aimY, aimZ, len);
  const pos = aimGuide.geometry.attributes.position as THREE.BufferAttribute;
  pos.setXYZ(0, seg.x0, seg.y0, seg.z0);
  pos.setXYZ(1, seg.x1, seg.y1, seg.z1);
  pos.needsUpdate = true;
  aimGuide.geometry.computeBoundingSphere();
  aimGuide.visible = true;
  aimMark!.position.set(aimX, aimY, aimZ);
  aimMark!.visible = true;
}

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
export function applyFit(model: THREE.Object3D, weapon: THREE.Object3D, w: FitWho, t: FitTool, clip: string, dt: number, skipPose = false, holdUpper = false, freezeOnly = false) {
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
    const upper = /Spine|Chest|Neck|Head|Shoulder|Arm|Hand|Thumb|Index|Middle|Ring|Little/.test(bn);
    if (freezeOnly) { if (!armFrozen(g, bn)) continue; }
    else if (!torso && !armFrozen(g, bn) && !(holdUpper && upper)) continue;
    const b = findBone(model, bn);
    const a = g.arms[bn];
    if (!b) continue;
    let px = a.p[0] || 0, py = a.p[1] || 0, pz = a.p[2] || 0;
    let qx = a.q[0] || 0, qy = a.q[1] || 0, qz = a.q[2] || 0, qw = a.q[3] ?? 1;
    if (w === 'enemy') {
      const m = boneFromHero(bn, [px, py, pz], [qx, qy, qz, qw]);
      px = m.p[0]; py = m.p[1]; pz = m.p[2];
      qx = m.q[0]; qy = m.q[1]; qz = m.q[2]; qw = m.q[3];
    }
    b.quaternion.set(qx, qy, qz, qw);
    b.position.set(px, py, pz);
  }
}
const _colpoQ = new THREE.Quaternion();
const _colpoAim = new THREE.Quaternion();
const _colpoCache = new WeakMap<THREE.Object3D, Record<string, THREE.Object3D | undefined>>();
function colpoBones(model: THREE.Object3D) {
  let hit = _colpoCache.get(model);
  if (hit) return hit;
  hit = {};
  for (const n of ['Spine', 'Chest', 'UpperChest', 'RightShoulder', 'RightUpperArm', 'RightLowerArm', 'RightHand', 'LeftUpperArm']) {
    hit[n] = findBone(model, n);
  }
  _colpoCache.set(model, hit);
  return hit;
}
function addLocalBone(b: THREE.Object3D | undefined, x: number, y: number, z: number) {
  if (!b || (x === 0 && y === 0 && z === 0)) return;
  b.quaternion.multiply(_colpoQ.setFromEuler(_axeE.set(x, y, z, 'XYZ')));
}
const _axeE = new THREE.Euler();
/** 1 wind-up, 2 strike, 3 recover. Same curve the raider uses in game. */
export function colpoPhase(ph: number, t: number) {
  let lift = 0, cut = 0, back = 0;
  if (ph === 1) {
    const u = Math.min(1, t / 0.48);
    lift = 1 - Math.pow(1 - u, 1.85);
  } else if (ph === 2) {
    lift = 1;
    cut = Math.pow(Math.min(1, t / 0.26), 0.4);
  } else {
    const u = Math.min(1, t / 0.52);
    back = u * u * (3 - 2 * u);
    cut = 1;
    lift = 1 - back;
  }
  const through = cut * (1 - back);
  const hold = lift * (1 - through);
  const over = ph === 3 ? Math.sin(Math.min(1, t / 0.52) * Math.PI) * 0.2 : 0;
  return { hold, through, over };
}
/** upper body only. Legs are whatever clip is already playing. */
export function applyColpoSwing(model: THREE.Object3D, w: { hold: number; through: number; over: number }, aim = 0) {
  const b = colpoBones(model);
  const hold = w.hold, through = w.through, over = w.over;
  const lean = -0.32 * hold + (0.82 + over) * through;
  const elbowLag = through > 0.02 && hold > 0.2 ? Math.max(0, 1 - through * 1.35) : 0;
  addLocalBone(b.Spine, lean * 0.5, aim * 0.3, 0);
  addLocalBone(b.Chest, lean * 0.9, aim * 0.7, -0.14 * through);
  addLocalBone(b.UpperChest, lean * 0.62, aim * 0.35, 0);
  addLocalBone(b.RightShoulder, -0.12 * hold, -0.42 * hold + 0.18 * through, 0.22 * hold);
  addLocalBone(b.RightUpperArm, 1.2 * hold + 0.4 * through, 0.42 * hold + 0.22 * through, -1.15 * hold + 1.9 * through + over);
  addLocalBone(b.RightLowerArm, -0.15 * through, 0.3 * hold, 1.4 * Math.max(hold, elbowLag) - 0.2 * through);
  addLocalBone(b.RightHand, -0.5 * hold + 0.4 * through, 0, 0.2 * through);
  addLocalBone(b.LeftUpperArm, 0.3 * through - 0.15 * hold, 0, -0.4 * hold);
}
/** the strike the creator saved on Nemici → Ascia → Colpo2. Weight 0 leaves the procedural swing. */
export function blendColpoSaved(model: THREE.Object3D, amount: number) {
  if (amount < 0.04) return;
  const g = gripAt('enemy', 'axe', 'Colpo2');
  if (!g.arms) return;
  const k = Math.min(1, amount);
  for (const bn in g.arms) {
    const bone = findBone(model, bn);
    const a = g.arms[bn];
    if (!bone) continue;
    let px = a.p[0] || 0, py = a.p[1] || 0, pz = a.p[2] || 0;
    let qx = a.q[0] || 0, qy = a.q[1] || 0, qz = a.q[2] || 0, qw = a.q[3] ?? 1;
    const m = boneFromHero(bn, [px, py, pz], [qx, qy, qz, qw]);
    _colpoAim.set(m.q[0], m.q[1], m.q[2], m.q[3]);
    bone.quaternion.slerp(_colpoAim, k);
    bone.position.lerp(_p.set(m.p[0], m.p[1], m.p[2]), k);
  }
}
const _swA = new THREE.Quaternion();
const _swB = new THREE.Quaternion();
const _swPa = new THREE.Vector3();
const _swPb = new THREE.Vector3();
export function emptySwing(dur = 2): SwingClip {
  return { dur: Math.min(5, Math.max(1, dur)), keys: [] };
}
export function readColpoSwing(): SwingClip {
  return parseSwing(gripAt('enemy', 'axe', 'Colpo2').swing) ?? emptySwing();
}
export function writeSwing(next: SwingClip | null) {
  const g = copyGrip(gripAt('enemy', 'axe', 'Colpo2'));
  const swing = next ? parseSwing(next) : undefined;
  if (swing) g.swing = swing;
  else delete g.swing;
  putGripAt('enemy', 'axe', 'Colpo2', g);
}
/** authored upper-body keys. False when the creator has not marked a frame yet. */
export function applySwingPose(model: THREE.Object3D, time: number): boolean {
  const swing = readColpoSwing();
  if (!swing.keys.length) return false;
  const names = new Set<string>();
  for (const k of swing.keys) for (const bn in k.arms) names.add(bn);
  const put = (bn: string, a: { p: number[]; q: number[] }, q: THREE.Quaternion, p: THREE.Vector3) => {
    const m = boneFromHero(bn, a.p, a.q);
    q.set(m.q[0], m.q[1], m.q[2], m.q[3]);
    p.set(m.p[0], m.p[1], m.p[2]);
  };
  for (const bn of names) {
    const bone = findBone(model, bn);
    if (!bone) continue;
    let prev: SwingClip['keys'][number] | null = null;
    let next: SwingClip['keys'][number] | null = null;
    for (const k of swing.keys) {
      if (!k.arms[bn]) continue;
      if (k.t <= time + 0.0001) prev = k;
      if (k.t >= time - 0.0001 && !next) next = k;
    }
    if (!prev && !next) continue;
    if (prev && next && prev !== next) {
      const span = next.t - prev.t || 1;
      const u = Math.min(1, Math.max(0, (time - prev.t) / span));
      put(bn, prev.arms[bn], _swA, _swPa);
      put(bn, next.arms[bn], _swB, _swPb);
      if (_swA.dot(_swB) < 0) _swB.set(-_swB.x, -_swB.y, -_swB.z, -_swB.w);
      bone.quaternion.copy(_swA).slerp(_swB, u);
      bone.position.lerpVectors(_swPa, _swPb, u);
    } else if (prev || (next && time >= next.t - 0.0001)) {
      const a = (prev ?? next)!.arms[bn];
      put(bn, a, _swA, _swPa);
      bone.quaternion.copy(_swA);
      bone.position.copy(_swPa);
    }
  }
  return true;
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
  if (g.freezeBones?.includes(bone)) return true;
  const side = boneSide(bone);
  if (!side) return false;
  const s = armSides(g);
  return side === 'right' ? s.right : s.left;
}
