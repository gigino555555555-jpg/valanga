// Retarget the player's clips, arm poses and weapon grips onto the raider.
// Quaternions are never copied raw: each sample is the delta from the hero rest pose, applied on the raider rest pose.
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { RifleGrip } from './leveldata';

export const SHARED_BONES = [
  'Hips',
  'LeftUpperLeg', 'RightUpperLeg', 'LeftLowerLeg', 'RightLowerLeg', 'LeftFoot', 'RightFoot', 'LeftToes', 'RightToes',
  'Spine', 'Chest', 'UpperChest', 'Neck', 'Head',
  'LeftShoulder', 'RightShoulder', 'LeftUpperArm', 'RightUpperArm', 'LeftLowerArm', 'RightLowerArm', 'LeftHand', 'RightHand',
] as const;
export type BoneRole = typeof SHARED_BONES[number];

const HERO_ONLY = new Set(['HeadTop', 'HeadFront', 'LeftToeEnd', 'RightToeEnd']);
/** raider hips rest: -90° on Y. The walk delta is applied in root space on top of this. */
const RAIDER_HIPS = new THREE.Quaternion(0, -0.7071068, 0, 0.7071068);
/** forearm length raider / hero, so a grip translated along the forearm keeps its place */
const FOREARM = 0.2525166 / 0.2178149;

const LOCO = ['Idle', 'Walk', 'Aim', 'AimWalk', 'Jog', 'Sprint', 'Shoot', 'Axe', 'Chop', 'Attack'] as const;

type Rest = { local: THREE.Quaternion; world: THREE.Quaternion; pos: THREE.Vector3 };
const rest: Record<'hero' | 'raider', Partial<Record<BoneRole, Rest>>> = { hero: {}, raider: {} };

export function resolveBoneByRole(skeletonRoot: THREE.Object3D, roleKey: string): THREE.Object3D | undefined {
  const want = roleKey.trim();
  let hit: THREE.Object3D | undefined;
  skeletonRoot.traverse((o) => {
    if (hit) return;
    if (o.name === want || o.name.endsWith(want) || o.name.split(':').pop() === want) hit = o;
  });
  return hit;
}

function remember(kind: 'hero' | 'raider', root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  for (const role of SHARED_BONES) {
    const b = resolveBoneByRole(root, role);
    if (!b) continue;
    rest[kind][role] = {
      local: b.quaternion.clone(),
      world: b.getWorldQuaternion(new THREE.Quaternion()),
      pos: b.position.clone(),
    };
  }
}

const qS = new THREE.Quaternion();
const qD = new THREE.Quaternion();
const qO = new THREE.Quaternion();

function retargetQuat(role: BoneRole, sample: THREE.Quaternion, out: THREE.Quaternion) {
  const hero = rest.hero[role];
  const raider = rest.raider[role];
  if (!hero || !raider) { out.copy(sample); return; }
  qD.copy(hero.local).invert().multiply(sample);
  if (role === 'Hips') {
    // Parent of Hips is the armature. qRaiderRest * qDelta keeps the -90° Y rest,
    // so the walk delta stays in the bone frame and the result faces root space.
    qO.copy(RAIDER_HIPS).multiply(qD);
  } else qO.copy(raider.local).multiply(qD);
  out.copy(qO).normalize();
}

function retargetClip(src: THREE.AnimationClip): THREE.AnimationClip {
  const tracks: THREE.KeyframeTrack[] = [];
  for (const tr of src.tracks) {
    const dot = tr.name.lastIndexOf('.');
    if (dot < 0) continue;
    const bone = tr.name.slice(0, dot);
    const prop = tr.name.slice(dot + 1);
    if (HERO_ONLY.has(bone)) continue;
    if (bone === 'Hips' && prop === 'position') {
      const hp = rest.hero.Hips?.pos;
      const rp = rest.raider.Hips?.pos;
      if (!hp || !rp) continue;
      const values = tr.values.slice();
      for (let i = 0; i < values.length; i += 3) {
        values[i] = rp.x + (values[i] - hp.x);
        values[i + 1] = rp.y + (values[i + 1] - hp.y);
        values[i + 2] = rp.z + (values[i + 2] - hp.z);
      }
      tracks.push(new THREE.VectorKeyframeTrack('Hips.position', Array.from(tr.times), values));
      continue;
    }
    if (prop !== 'quaternion') continue;
    if (!(SHARED_BONES as readonly string[]).includes(bone)) continue;
    const role = bone as BoneRole;
    if (!rest.hero[role] || !rest.raider[role]) continue;
    const values = tr.values.slice();
    for (let i = 0; i < values.length; i += 4) {
      qS.set(values[i], values[i + 1], values[i + 2], values[i + 3]);
      retargetQuat(role, qS, qO);
      values[i] = qO.x; values[i + 1] = qO.y; values[i + 2] = qO.z; values[i + 3] = qO.w;
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(role + '.quaternion', Array.from(tr.times), values));
  }
  const clip = new THREE.AnimationClip(src.name, src.duration, tracks);
  (clip as unknown as { uuid: string }).uuid = THREE.MathUtils.generateUUID();
  return clip;
}

/** build the raider versions of the hero clips. Finger bones stay on the raider bind pose. */
export function installRaiderAnims(
  gltfs: Record<string, GLTF | null>,
  clips: Record<string, Record<string, THREE.AnimationClip>>,
) {
  const hero = gltfs.hero?.scene;
  const raider = gltfs.raider?.scene;
  const bag = clips.hero;
  if (!hero || !raider || !bag) return;
  remember('hero', hero);
  remember('raider', raider);
  if (!clips.raider) clips.raider = {};
  for (const name of LOCO) {
    const src = bag[name];
    if (!src) continue;
    const clip = retargetClip(src);
    clip.name = name;
    clips.raider[name] = clip;
  }
}

function round4(n: number) { return Math.round(n * 10000) / 10000; }

/** hero grip and saved arm pose, restated for the raider hand and the raider rest pose */
export function convertHeroGrip(g: RifleGrip): RifleGrip {
  const p = g.p.map((v) => round4(v * FOREARM));
  const hq = new THREE.Quaternion(g.q[0] || 0, g.q[1] || 0, g.q[2] || 0, g.q[3] ?? 1);
  const hw = rest.hero.RightHand?.world;
  const rw = rest.raider.RightHand?.world;
  if (hw && rw) hq.premultiply(rw.clone().invert().multiply(hw));
  hq.normalize();
  const out: RifleGrip = {
    bone: g.bone === 'LeftHand' ? 'LeftHand' : 'RightHand',
    p, q: [round4(hq.x), round4(hq.y), round4(hq.z), round4(hq.w)],
    s: g.s.slice(),
  };
  if (g.arms) {
    const arms: NonNullable<RifleGrip['arms']> = {};
    for (const name in g.arms) {
      if (!(SHARED_BONES as readonly string[]).includes(name)) continue;
      const role = name as BoneRole;
      const src = g.arms[name];
      const sq = new THREE.Quaternion(src.q[0] || 0, src.q[1] || 0, src.q[2] || 0, src.q[3] ?? 1);
      retargetQuat(role, sq, qO);
      const rp = rest.raider[role]?.pos;
      arms[name] = {
        p: rp ? [round4(rp.x), round4(rp.y), round4(rp.z)] : [0, 0, 0],
        q: [round4(qO.x), round4(qO.y), round4(qO.z), round4(qO.w)],
      };
    }
    if (Object.keys(arms).length) out.arms = arms;
  }
  if (g.freezeArms) out.freezeArms = true;
  if (typeof g.freezeRight === 'boolean') out.freezeRight = g.freezeRight;
  if (typeof g.freezeLeft === 'boolean') out.freezeLeft = g.freezeLeft;
  return out;
}
