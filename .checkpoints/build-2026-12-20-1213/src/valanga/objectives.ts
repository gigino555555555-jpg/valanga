// Sequential valley goals and the timed outline that any future objective can reuse.
import * as THREE from 'three';
import { G } from './state';
import { level } from './leveldata';
import { axeWaiting } from './worldaxe';

export type SurvivalPhase = 'FIND_AXE' | 'INSPECT_VEHICLE' | 'SURVIVAL_CAMPFIRE' | 'LATER';

/** FIND_AXE, then the letter in the truck, then the campfire. A fire already lit (old save) skips the letter. */
export function survivalPhase(): SurvivalPhase {
  const F = G.flags;
  if (level.axe && !F.gotAxe && G.inv.count('axe') === 0) return 'FIND_AXE';
  if (!F.noteRead && !F.fire && !F.repaired) return 'INSPECT_VEHICLE';
  if (!F.fire) return 'SURVIVAL_CAMPFIRE';
  return 'LATER';
}

const NOTE_TEXT = '14 novembre — Il motore ha ceduto prima del passo. La batteria è morta, due pezzi del blocco sono spaccati e il serbatoio è quasi a secco. Il vento sta salendo troppo in fretta: resto qui e muoio assiderato. Lascio il fuoristrada e scendo tra i pini a cercare legna e un riparo finché non arrivano i soccorsi. Se qualcuno legge questo foglio, accenda subito un fuoco.';

let wrap: HTMLElement | null = null;

export function noteOpen() { return !!wrap; }

/** the sheet in the cab. The world keeps simulating; this is only an overlay. */
export function openNote() {
  if (wrap) return;
  const host = document.getElementById('ui');
  if (!host) return;
  G.flags.vehicleInspected = true;
  completeObjectiveHighlight('INSPECT_VEHICLE');
  wrap = document.createElement('div');
  wrap.className = 'note-wrap';
  const page = document.createElement('div');
  page.className = 'note-page';
  const p = document.createElement('p');
  p.textContent = NOTE_TEXT;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = '[E / ESC] Chiudi foglio';
  btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); closeNote(); });
  page.append(p, btn);
  wrap.append(page);
  host.append(wrap);
  const prompt = document.getElementById('h-prompt');
  if (prompt) prompt.style.display = 'none';
}

/** closing the sheet is what starts the campfire goals */
export function closeNote() {
  if (!wrap) return;
  wrap.remove();
  wrap = null;
  G.flags.noteRead = true;
  G.flags.foundCar = true;
}

// ---------------------------------------------------------------- outline
const WHITE = 0xffffff;
const AMBER = 0xfbbf24;
const IN = 0.3, HOLD = 3.5, OUT = 0.4, OFF = 4.5;

export type HighlightOptions = { optional?: boolean; thickness?: number };

interface HL {
  id: string;
  root: THREE.Object3D;
  done: boolean;
  shells: THREE.Mesh[];
  mat: THREE.MeshBasicMaterial;
  phase: 0 | 1 | 2 | 3;
  t: number;
  radius: number;
  localCenter: THREE.Vector3;
}

const highlights = new Map<string, HL>();
const doneIds = new Set<string>();
const _frustum = new THREE.Frustum();
const _proj = new THREE.Matrix4();
const _sphere = new THREE.Sphere();
const _center = new THREE.Vector3();
const _box = new THREE.Box3();
const _one = new THREE.Box3();
const _scale = new THREE.Vector3();

function outlineMaterial(color: number, localThickness: number) {
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
    fog: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOutlineThickness = { value: localThickness };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uOutlineThickness;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * uOutlineThickness;');
  };
  mat.customProgramCacheKey = () => 'objOutline1';
  return mat;
}

function skipMesh(m: THREE.Mesh) {
  if (!m.isMesh || !m.geometry) return true;
  if ((m as THREE.InstancedMesh).isInstancedMesh) return true;
  if (m.name === 'lens' || m.name === 'tail' || m.name === 'xray' || m.name === 'obj-outline') return true;
  if (m.userData.xray || m.userData.objOutline) return true;
  if (m.geometry.type === 'ConeGeometry') return true;
  const list = Array.isArray(m.material) ? m.material : [m.material];
  for (const mat of list) {
    if (!mat) return true;
    if ((mat as THREE.ShaderMaterial).isShaderMaterial) return true;
    if (mat.transparent || mat.opacity < 0.95 || mat.depthWrite === false) return true;
  }
  return false;
}

function makeShell(mesh: THREE.Mesh, mat: THREE.Material) {
  const sk = mesh as THREE.SkinnedMesh;
  let ghost: THREE.Mesh;
  if (sk.isSkinnedMesh) {
    const skin = new THREE.SkinnedMesh(sk.geometry, mat);
    skin.bind(sk.skeleton, sk.bindMatrix);
    skin.bindMode = sk.bindMode;
    if (sk.morphTargetInfluences) {
      skin.morphTargetInfluences = sk.morphTargetInfluences;
      skin.morphTargetDictionary = sk.morphTargetDictionary;
    }
    ghost = skin;
  } else ghost = new THREE.Mesh(mesh.geometry, mat);
  ghost.name = 'obj-outline';
  ghost.userData.objOutline = true;
  ghost.castShadow = false;
  ghost.receiveShadow = false;
  ghost.frustumCulled = false;
  ghost.visible = false;
  ghost.raycast = () => {};
  ghost.renderOrder = (mesh.renderOrder || 0) + 1;
  return ghost;
}

function hide(h: HL) {
  h.mat.opacity = 0;
  for (const s of h.shells) s.visible = false;
  h.phase = 0;
  h.t = 0;
}

function drop(h: HL) {
  for (const s of h.shells) s.removeFromParent();
  h.mat.dispose();
  highlights.delete(h.id);
}

/** id first, then the object. optional false = white (required), true = amber. thickness is world metres. */
export function registerObjectiveHighlight(id: string, targetObject: THREE.Object3D | null | undefined, options?: HighlightOptions) {
  if (!targetObject) return;
  const prev = highlights.get(id);
  if (prev) drop(prev);
  const optional = !!options?.optional;
  targetObject.updateWorldMatrix(true, true);
  const meshes: THREE.Mesh[] = [];
  targetObject.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!skipMesh(m)) meshes.push(m);
  });
  _box.makeEmpty();
  let scale = 1, bestR = 0;
  for (const m of meshes) {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox;
    if (!bb) continue;
    _one.copy(bb).applyMatrix4(m.matrixWorld);
    _box.union(_one);
    m.getWorldScale(_scale);
    const ws = Math.max(0.02, (Math.abs(_scale.x) + Math.abs(_scale.y) + Math.abs(_scale.z)) / 3);
    const r = bb.getSize(_scale).length() * 0.5 * ws;
    if (r > bestR) { bestR = r; scale = ws; }
  }
  const sphere = _box.isEmpty() ? new THREE.Sphere(targetObject.getWorldPosition(new THREE.Vector3()), 1.2) : _box.getBoundingSphere(new THREE.Sphere());
  const radius = Math.max(0.4, sphere.radius || 1.2);
  const thickness = options?.thickness ?? (radius > 2.2 ? 0.045 : 0.025);
  const mat = outlineMaterial(optional ? AMBER : WHITE, thickness / scale);
  const shells: THREE.Mesh[] = [];
  for (const m of meshes) {
    const shell = makeShell(m, mat);
    m.add(shell);
    shells.push(shell);
  }
  const localCenter = targetObject.worldToLocal(sphere.center.clone());
  const h: HL = {
    id, root: targetObject, done: doneIds.has(id), shells, mat, phase: 0, t: 0, radius, localCenter,
  };
  if (h.done) hide(h);
  highlights.set(id, h);
}

export function completeObjectiveHighlight(id: string) {
  doneIds.add(id);
  const h = highlights.get(id);
  if (!h || h.done) return;
  h.done = true;
  hide(h);
}

function chainVisible(o: THREE.Object3D | null) {
  while (o) { if (!o.visible) return false; o = o.parent; }
  return true;
}

/** the truck stays dark until the axe is in hand; only the current step pulses */
function highlightNow(id: string) {
  const phase = survivalPhase();
  if (id === 'FIND_AXE') return phase === 'FIND_AXE';
  if (id === 'INSPECT_VEHICLE') return phase === 'INSPECT_VEHICLE';
  return true;
}

function inSight(h: HL, camera: THREE.Camera, player: THREE.Vector3) {
  if (h.done || !chainVisible(h.root)) return false;
  h.root.updateWorldMatrix(true, false);
  _center.copy(h.localCenter).applyMatrix4(h.root.matrixWorld);
  if (_center.distanceTo(player) - h.radius > 35) return false;
  _proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  _frustum.setFromProjectionMatrix(_proj);
  _sphere.center.copy(_center);
  _sphere.radius = h.radius;
  return _frustum.intersectsSphere(_sphere);
}

/** call after the camera matrix is current. Leaving the frame kills the glow and the cycle starts over on return. */
export function updateObjectiveHighlights(dt: number, camera: THREE.Camera, player: THREE.Vector3) {
  for (const h of highlights.values()) {
    if (h.done || !h.shells.length) { if (h.mat.opacity !== 0) hide(h); continue; }
    if (!highlightNow(h.id) || !inSight(h, camera, player)) { hide(h); continue; }
    h.t += dt;
    let k = 0;
    if (h.phase === 0) {
      k = Math.min(1, h.t / IN);
      if (h.t >= IN) { h.phase = 1; h.t = 0; k = 1; }
    } else if (h.phase === 1) {
      k = 1;
      if (h.t >= HOLD) { h.phase = 2; h.t = 0; }
    } else if (h.phase === 2) {
      k = 1 - Math.min(1, h.t / OUT);
      if (h.t >= OUT) { h.phase = 3; h.t = 0; k = 0; }
    } else {
      k = 0;
      if (h.t >= OFF) { h.phase = 0; h.t = 0; }
    }
    h.mat.opacity = k;
    const show = k > 0.004;
    for (const s of h.shells) if (s.visible !== show) s.visible = show;
  }
}

/** saved games that already passed a step must not pulse it again */
export function bootObjectiveHighlights() {
  if (!axeWaiting()) completeObjectiveHighlight('FIND_AXE');
  if (G.flags.vehicleInspected || G.flags.noteRead || G.flags.fire || G.flags.repaired) completeObjectiveHighlight('INSPECT_VEHICLE');
}

declare global {
  interface Window {
    registerObjectiveHighlight: typeof registerObjectiveHighlight;
    completeObjectiveHighlight: typeof completeObjectiveHighlight;
  }
}
if (typeof window !== 'undefined') {
  window.registerObjectiveHighlight = registerObjectiveHighlight;
  window.completeObjectiveHighlight = completeObjectiveHighlight;
}
