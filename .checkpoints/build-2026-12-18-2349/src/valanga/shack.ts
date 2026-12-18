// Blueprint shack. The editor designs one local blueprint (corners, extra logs, a shelter volume,
// an optional workbench anchor). In play, four ground logs start a construction zone: Slot 1
// becomes solid, later slots are hammered in one log at a time. The shelter turns on only when
// the last slot is solid, and it is NOT written into the map.
import * as THREE from 'three';
import { G, notify } from './state';
import { level, defaultHut, type HutBlueprint, type HutPose, type HutShelterLocal, type HutAnchor } from './leveldata';
import { heightAt, waterDepth } from './terrain';
import { surfaceY } from './snowlayer';
import { logs, makeLogMesh, type Log } from './entities';
import { addBox, type Box } from './collide';
import { agentSteer } from './steer';
import { P } from './player';
import { sfx } from './audio';
import { take, inp } from './input';
import { mountRuntimeShelter, clearRuntimeShelter, shelterAt, type ShelterZone } from './shelter';

const CLUSTER = 2.5;
const PLAYER_CLUSTER = 3;
const LOG_REACH = 3.5;
const PLAYER_REACH = 4;
const PLACE_MIN = 1.5;
const PLACE_MAX = 5;
const CLIP_H = 1.15;
const ROOF_Y = 1.45;
const WALL_Y = 1.25;

export function ensureHut(): HutBlueprint {
  if (!level.hut || !level.hut.corners || level.hut.corners.length !== 4) level.hut = defaultHut();
  if (!level.hut.slots) level.hut.slots = [];
  if (!level.hut.shelter) level.hut.shelter = defaultHut().shelter;
  return level.hut;
}

interface Piece { key: string; pose: HutPose; mesh: THREE.Mesh; solid: boolean; roof: boolean; cols: Box[] }
interface Site {
  id: string;
  x: number; y: number; z: number; yaw: number;
  built: number;
  done: boolean;
  group: THREE.Group;
  pieces: Piece[];
  plane: THREE.Plane;
  shelterId: string;
  cut: boolean;
  shelter: HutShelterLocal;
}

const sites: Site[] = [];
let muteSteer = false;
let anchor: THREE.Group | null = null;
let editOn = false;
let editKey = 'c0';
const editMats = new Map<string, THREE.Material[]>();

let placing = false;
let placeYaw = 0;
let placeLogs: Log[] = [];
let ghost: THREE.Group | null = null;

let offer: '' | 'create' | 'fix' = '';
let offerText = '';
let offerSite: Site | null = null;

const _ndc = new THREE.Vector2();
const _ray = new THREE.Raycaster();
const _v = new THREE.Vector3();
const _axis = new THREE.Vector3();

function scene() { return G.scene; }

export function initShack(sc: THREE.Scene) {
  if (!anchor) {
    anchor = new THREE.Group();
    anchor.name = 'hut-blueprint';
    anchor.visible = false;
    sc.add(anchor);
  }
  if (G.renderer) G.renderer.localClippingEnabled = true;
}

export function shackPlacing() { return placing; }

export function shackHeatKeep() {
  if (!P?.pos || P.inCar || P.dead) return 1;
  const s = shelterAt(P.pos.x, P.pos.y, P.pos.z);
  return s && s.id.startsWith('shack') ? 0.35 : 1;
}
export function insideFinishedShack() {
  if (!P?.pos || P.inCar) return false;
  const s = shelterAt(P.pos.x, P.pos.y, P.pos.z);
  return !!s && s.id.startsWith('shack');
}

function axisY(p: HutPose) {
  _axis.set(1, 0, 0).applyEuler(new THREE.Euler(p.rx, p.ry, p.rz, 'YXZ'));
  return Math.abs(_axis.y);
}
function isRoof(p: HutPose) { return p.y > ROOF_Y && axisY(p) < 0.65; }
function blocks(p: HutPose) {
  if (isRoof(p)) return false;
  if (axisY(p) > 0.75) return true;
  return p.y < WALL_Y;
}

function cloneLogMat(src: THREE.Material | THREE.Material[]): THREE.Material | THREE.Material[] {
  const list = (Array.isArray(src) ? src : [src]).map((m) => {
    const s = m as THREE.MeshStandardMaterial;
    if (!s.isMeshStandardMaterial) {
      const c = m.clone();
      c.side = THREE.DoubleSide;
      c.clippingPlanes = null;
      return c;
    }
    // Fresh material sharing the chopped-log textures. clone() can keep a
    // program that then draws nothing once it is stored as a one-element array.
    const c = new THREE.MeshStandardMaterial({
      map: s.map,
      normalMap: s.normalMap,
      roughnessMap: s.roughnessMap,
      metalnessMap: s.metalnessMap,
      aoMap: s.aoMap,
      color: s.color ? s.color.clone() : new THREE.Color(0xffffff),
      roughness: 1,
      metalness: 0,
      side: THREE.DoubleSide,
      fog: true,
    });
    c.clippingPlanes = null;
    c.transparent = false;
    c.opacity = 1;
    c.depthWrite = true;
    return c;
  });
  // The chopped-tree GLB is one material and its geometry has no groups.
  // An array of materials then draws nothing: the gizmo stays, the log does not.
  return list.length === 1 ? list[0] : list;
}
function dropMats(mesh: THREE.Mesh) {
  const ms = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of ms) m.dispose();
}
function applyPose(obj: THREE.Object3D, p: HutPose) {
  obj.position.set(p.x, p.y, p.z);
  obj.rotation.order = 'YXZ';
  obj.rotation.set(p.rx, p.ry, p.rz);
  obj.scale.set(p.sx, p.sy, p.sz);
}
function freshLog() {
  const mesh = makeLogMesh();
  mesh.material = cloneLogMat(mesh.material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.visible = true;
  return mesh;
}
function ghostMat(strong: boolean) {
  return new THREE.MeshBasicMaterial({
    color: strong ? 0x86ffb0 : 0x3ecf6e,
    transparent: true,
    opacity: strong ? 0.78 : 0.32,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
function totalSlots() { return 1 + ensureHut().slots.length; }
function slotLabel(n: number) { return `Slot ${n} / ${totalSlots()}`; }

function eatLog(l: Log) {
  l.obj.removeFromParent();
  const i = logs.indexOf(l);
  if (i >= 0) logs.splice(i, 1);
}
function liveLogs(list: Log[]) {
  return list.filter((l) => l.state === 'ground' && logs.includes(l));
}

function addPieceCols(mesh: THREE.Mesh, pose: HutPose): Box[] {
  if (!blocks(pose)) return [];
  mesh.updateWorldMatrix(true, false);
  const len = 2.4 * Math.abs(mesh.getWorldScale(_v).x || pose.sx || 1);
  mesh.getWorldPosition(_v);
  _axis.set(1, 0, 0).transformDirection(mesh.matrixWorld);
  const thick = Math.max(0.34, 0.42 * Math.max(Math.abs(pose.sy), Math.abs(pose.sz)));
  const n = Math.max(1, Math.ceil(len / 0.55));
  const out: Box[] = [];
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n - 0.5) * len;
    out.push(addBox(_v.x + _axis.x * t, _v.z + _axis.z * t, thick, thick, 99, 'shack'));
  }
  return out;
}

function killCols(cols: Box[]) { for (const c of cols) c.active = false; }

function makePiece(parent: THREE.Object3D, key: string, pose: HutPose, solid: boolean, strongGhost: boolean): Piece {
  const mesh = freshLog();
  mesh.name = key;
  mesh.userData.hutKey = key;
  applyPose(mesh, pose);
  const piece: Piece = { key, pose: { ...pose }, mesh, solid, roof: isRoof(pose), cols: [] };
  if (solid) {
    /* real bark */
  } else {
    dropMats(mesh);
    mesh.material = ghostMat(strongGhost);
    mesh.castShadow = false;
  }
  parent.add(mesh);
  return piece;
}

function solidify(piece: Piece) {
  if (piece.solid) return;
  dropMats(piece.mesh);
  const donor = freshLog();
  piece.mesh.material = donor.material;
  piece.mesh.castShadow = true;
  piece.mesh.receiveShadow = true;
  piece.solid = true;
  piece.mesh.visible = true;
  piece.cols = addPieceCols(piece.mesh, piece.pose);
  if (!muteSteer) agentSteer.rebuild();
}

function composeShelter(site: Site): ShelterZone {
  const bp = site.shelter;
  const qS = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), site.yaw);
  const qL = new THREE.Quaternion().setFromEuler(new THREE.Euler(bp.rx || 0, bp.yaw || 0, bp.rz || 0, 'YXZ'));
  const q = qS.clone().multiply(qL);
  const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  const off = new THREE.Vector3(bp.x, bp.y, bp.z).applyQuaternion(qS);
  return {
    id: site.shelterId,
    x: site.x + off.x, y: site.y + off.y, z: site.z + off.z,
    yaw: e.y, rx: e.x, rz: e.z,
    w: bp.w, h: bp.h, d: bp.d,
    cave: false, storm: bp.storm !== false, zoom: false,
    tempOn: !!bp.tempOn, temp: bp.temp || 0,
    stamOn: !!bp.stamOn, stam: bp.stam || 0,
    hpOn: !!bp.hpOn, hp: bp.hp || 0,
  };
}

function finishSite(site: Site, quiet: boolean) {
  site.done = true;
  site.built = Math.max(site.built, site.pieces.length - 4);
  mountRuntimeShelter(composeShelter(site));
  if (!quiet) notify('Baracca costruita! Ora hai un riparo dal vento e dal freddo.', 'good');
}

function spawnSite(x: number, y: number, z: number, yaw: number, built: number, id?: string, quiet = false): Site {
  const bp = ensureHut();
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = yaw;
  scene()?.add(group);
  const pieces: Piece[] = [];
  bp.corners.forEach((p, i) => pieces.push(makePiece(group, 'c' + i, p, false, true)));
  bp.slots.forEach((p, i) => pieces.push(makePiece(group, 's' + i, p, false, false)));
  const site: Site = {
    id: id || ('h' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36)),
    x, y, z, yaw,
    built: 0,
    done: false,
    group,
    pieces,
    plane: new THREE.Plane(new THREE.Vector3(0, -1, 0), y + CLIP_H),
    shelterId: '',
    cut: false,
    shelter: JSON.parse(JSON.stringify(bp.shelter)) as HutShelterLocal,
  };
  site.shelterId = 'shack-' + site.id;
  for (let i = 0; i < 4; i++) solidify(pieces[i]);
  const extra = Math.max(0, Math.min(bp.slots.length, Math.floor(built)));
  for (let i = 0; i < extra; i++) solidify(pieces[4 + i]);
  site.built = extra;
  sites.push(site);
  if (site.built >= bp.slots.length) finishSite(site, quiet);
  else site.done = false;
  return site;
}

function clearGhost() {
  if (!ghost) return;
  ghost.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) dropMats(m);
  });
  ghost.removeFromParent();
  ghost = null;
}
function buildGhost() {
  clearGhost();
  const bp = ensureHut();
  ghost = new THREE.Group();
  scene()?.add(ghost);
  const put = (p: HutPose, strong: boolean) => {
    const mesh = freshLog();
    dropMats(mesh);
    mesh.material = ghostMat(strong);
    mesh.castShadow = false;
    applyPose(mesh, p);
    ghost!.add(mesh);
  };
  for (const p of bp.corners) put(p, true);
  for (const p of bp.slots) put(p, false);
}

export function cancelShackPlace() {
  placing = false;
  placeLogs = [];
  clearGhost();
}

function aimSpot() {
  let x = P.pos.x + Math.sin(P.heading) * 2.2;
  let z = P.pos.z + Math.cos(P.heading) * 2.2;
  const cam = G.camera;
  const rect = G.renderer?.domElement.getBoundingClientRect();
  if (cam && rect && rect.width > 1 && inp.mouse.has) {
    _ndc.set(((inp.mouse.x - rect.left) / rect.width) * 2 - 1, -((inp.mouse.y - rect.top) / rect.height) * 2 + 1);
    _ray.setFromCamera(_ndc, cam);
    const dir = _ray.ray.direction;
    if (Math.abs(dir.y) > 1e-4) {
      const t = (P.pos.y - _ray.ray.origin.y) / dir.y;
      if (t > 0) { x = _ray.ray.origin.x + dir.x * t; z = _ray.ray.origin.z + dir.z * t; }
    }
  }
  let dx = x - P.pos.x, dz = z - P.pos.z;
  let d = Math.hypot(dx, dz);
  if (d < 1e-3) { dx = Math.sin(P.heading); dz = Math.cos(P.heading); d = 1; }
  const c = Math.min(PLACE_MAX, Math.max(PLACE_MIN, d));
  return { x: P.pos.x + (dx / d) * c, z: P.pos.z + (dz / d) * c };
}

function beginPlace(members: Log[]) {
  const ranked = members.slice().sort((a, b) => {
    const ca = centroid(members);
    return Math.hypot(a.pos.x - ca.x, a.pos.z - ca.z) - Math.hypot(b.pos.x - ca.x, b.pos.z - ca.z);
  });
  placeLogs = ranked.slice(0, 4);
  placeYaw = P.heading;
  placing = true;
  buildGhost();
  notify('Punta la zona col mouse. Q/E o le frecce la girano, R la fissa.', 'info');
}

function confirmPlace() {
  const use = liveLogs(placeLogs);
  if (use.length < 4) { notify('I 4 tronchi non sono più tutti a terra.', 'bad'); cancelShackPlace(); return; }
  const s = aimSpot();
  if (waterDepth(s.x, s.z) > 0.25) { notify('Non sull\'acqua.', 'bad'); return; }
  if (P.inCar) { cancelShackPlace(); return; }
  const y = heightAt(s.x, s.z);
  for (const l of use.slice(0, 4)) eatLog(l);
  const site = spawnSite(s.x, y, s.z, placeYaw, 0, undefined, true);
  cancelShackPlace();
  if (site.done) notify('Baracca costruita! Ora hai un riparo dal vento e dal freddo.', 'good');
  else notify('Zona di costruzione fissata. I 4 angoli sono alzati.', 'good');
}

export function updateShackPlace(dt: number) {
  if (!placing || !ghost) return '';
  if (P.inCar || P.dead) { cancelShackPlace(); return ''; }
  if (inp.keys.has('KeyQ') || inp.keys.has('ArrowLeft')) placeYaw += dt * 1.5;
  if (inp.keys.has('KeyE') || inp.keys.has('ArrowRight')) placeYaw -= dt * 1.5;
  take('drop');
  take('interact');
  const s = aimSpot();
  ghost.position.set(s.x, heightAt(s.x, s.z), s.z);
  ghost.rotation.y = placeYaw;
  if (!G.uiOpen && take('rotate')) confirmPlace();
  else take('rotate');
  return '[R] Conferma zona di costruzione · Q/E o frecce: ruota · Esc annulla';
}

function centroid(mem: Log[]) {
  let x = 0, z = 0;
  for (const l of mem) { x += l.pos.x; z += l.pos.z; }
  const n = mem.length || 1;
  return { x: x / n, z: z / n };
}
/** four or more ground logs, each within 2.5 of the same one, and the player within 3 of that one */
function logPile(): Log[] | null {
  const ground = logs.filter((l) => l.state === 'ground');
  let best: Log[] | null = null;
  let bestD = PLAYER_CLUSTER;
  for (const seed of ground) {
    const d = Math.hypot(seed.pos.x - P.pos.x, seed.pos.z - P.pos.z);
    if (d > PLAYER_CLUSTER || d >= bestD) continue;
    const pile = ground.filter((o) => o.pos.distanceTo(seed.pos) <= CLUSTER);
    if (pile.length < 4) continue;
    bestD = d;
    best = pile;
  }
  return best;
}
function nearestSiteLog(site: Site) {
  let best: Log | null = null, bd = LOG_REACH;
  for (const l of logs) {
    if (l.state !== 'ground') continue;
    const d = Math.hypot(l.pos.x - site.x, l.pos.z - site.z);
    if (d < bd) { bd = d; best = l; }
  }
  return best;
}

export function refreshShackOffer() {
  offer = '';
  offerText = '';
  offerSite = null;
  if (placing || P.inCar || P.dead || G.uiOpen) return;
  let best: Site | null = null, bd = PLAYER_REACH;
  for (const s of sites) {
    if (s.done) continue;
    const d = Math.hypot(P.pos.x - s.x, P.pos.z - s.z);
    if (d < bd) { bd = d; best = s; }
  }
  if (best && nearestSiteLog(best)) {
    offerSite = best;
    offer = 'fix';
    const n = 2 + best.built;
    offerText = G.inv.count('hammer')
      ? `[R] Fissa tronco nella struttura (${slotLabel(n)})`
      : `Costruisci un martello per fissare i tronchi (${slotLabel(n)})`;
    return;
  }
  const pile = logPile();
  if (pile) {
    offer = 'create';
    offerText = '[R] Crea zona di costruzione (Baracca)';
    placeLogs = pile;
  }
}
export function shackLine() { return offerText; }
export function shackUseR() {
  if (offer === 'create') {
    const mem = placeLogs.slice();
    if (liveLogs(mem).length < 4) { notify('Servono 4 tronchi a terra, vicini.', 'bad'); return true; }
    beginPlace(mem);
    return true;
  }
  if (offer === 'fix' && offerSite) {
    if (!G.inv.count('hammer')) return true;
    if (P.lock > 0.05) return true;
    const log = nearestSiteLog(offerSite);
    if (!log) return true;
    const site = offerSite;
    const piece = site.pieces[4 + site.built];
    if (!piece) return true;
    eatLog(log);
    solidify(piece);
    site.built++;
    if (P.anim) P.anim.oneShot('Chop', 0.08, 1.35);
    sfx.chop();
    P.lock = 0.48;
    if (site.built >= site.pieces.length - 4) finishSite(site, false);
    return true;
  }
  return false;
}

export function updateShackCutaway() {
  if (!P?.pos) return;
  const here = P.inCar ? null : shelterAt(P.pos.x, P.pos.y, P.pos.z);
  for (const site of sites) {
    const inside = !!site.done && !!here && here.id === site.shelterId;
    if (site.cut === inside) continue;
    site.cut = inside;
    site.plane.normal.set(0, -1, 0);
    site.plane.constant = site.y + CLIP_H;
    for (const pc of site.pieces) {
      if (!pc.solid) continue;
      if (pc.roof) { pc.mesh.visible = !inside; continue; }
      pc.mesh.visible = true;
      const ms = Array.isArray(pc.mesh.material) ? pc.mesh.material : [pc.mesh.material];
      for (const m of ms) {
        m.clippingPlanes = inside ? [site.plane] : null;
        m.needsUpdate = true;
      }
    }
  }
}

function wipeSite(site: Site) {
  clearRuntimeShelter(site.shelterId);
  for (const pc of site.pieces) { killCols(pc.cols); dropMats(pc.mesh); }
  site.group.removeFromParent();
}
export function clearShacks() {
  cancelShackPlace();
  for (const s of sites) wipeSite(s);
  sites.length = 0;
  offer = '';
  offerText = '';
}

export interface ShackSave { id: string; x: number; y: number; z: number; yaw: number; built: number; done: boolean }
export function shackSave(): ShackSave[] {
  return sites.map((s) => ({ id: s.id, x: +s.x.toFixed(2), y: +s.y.toFixed(2), z: +s.z.toFixed(2), yaw: +s.yaw.toFixed(3), built: s.built, done: s.done }));
}
export function shackLoad(raw: unknown) {
  muteSteer = true;
  clearShacks();
  if (Array.isArray(raw)) {
    for (const it of raw) {
      if (!it || typeof it !== 'object') continue;
      const o = it as Record<string, unknown>;
      const num = (k: string) => typeof o[k] === 'number' && isFinite(o[k] as number);
      if (!num('x') || !num('z') || !num('yaw')) continue;
      const id = typeof o.id === 'string' ? o.id.slice(0, 40) : undefined;
      spawnSite(o.x as number, num('y') ? o.y as number : heightAt(o.x as number, o.z as number), o.z as number, o.yaw as number, num('built') ? o.built as number : 0, id, true);
    }
  }
  muteSteer = false;
  agentSteer.rebuild();
}

// ---------------------------------------------------------------- editor preview
function poseOf(key: string): HutPose | null {
  const bp = ensureHut();
  if (key[0] === 'c') return bp.corners[Number(key.slice(1))] ?? null;
  if (key[0] === 's') return bp.slots[Number(key.slice(1))] ?? null;
  return null;
}
function paintEdit() {
  if (!anchor) return;
  anchor.traverse((o) => {
    const key = o.userData.hutKey as string | undefined;
    if (!key) return;
    const on = key === editKey;
    if (key === 'shelter' || key === 'bench') {
      o.traverse((c) => {
        const line = c as THREE.LineSegments;
        if (line.isLineSegments && line.material) {
          const m = line.material as THREE.LineBasicMaterial;
          m.color.set(on ? 0xffd84a : key === 'bench' ? 0xe0b15a : 0xb7ffe4);
        }
      });
      return;
    }
    const mats = editMats.get(key);
    if (!mats) return;
    for (const m of mats) {
      const sm = m as THREE.MeshStandardMaterial;
      if (sm.emissive) sm.emissive.set(on ? 0x6a4a18 : 0x000000);
    }
  });
}
function clearAnchorKids() {
  if (!anchor) return;
  for (const c of [...anchor.children]) {
    c.traverse((o) => {
      const mesh = o as THREE.Mesh;
      const line = o as THREE.LineSegments;
      if (!mesh.isMesh && !line.isLineSegments) return;
      const mat = mesh.material;
      const ms = Array.isArray(mat) ? mat : mat ? [mat] : [];
      for (const x of ms) x.dispose();
      if (line.isLineSegments) line.geometry.dispose();
      else if (mesh.isMesh && !mesh.userData.hutKey) mesh.geometry.dispose();
    });
    c.removeFromParent();
  }
  editMats.clear();
}
function addEditLog(key: string, pose: HutPose) {
  if (!anchor) return;
  const mesh = freshLog();
  mesh.userData.hutKey = key;
  mesh.name = key;
  applyPose(mesh, pose);
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  editMats.set(key, mats);
  anchor.add(mesh);
}
function boxVolume(key: string, pose: { x: number; y: number; z: number; rx: number; ry: number; rz: number; w: number; h: number; d: number }, color: number) {
  if (!anchor) return;
  const g = new THREE.Group();
  g.userData.hutKey = key;
  g.frustumCulled = false;
  g.position.set(pose.x, pose.y, pose.z);
  g.rotation.order = 'YXZ';
  g.rotation.set(pose.rx, pose.ry, pose.rz);
  g.scale.set(pose.w, pose.h, pose.d);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));
  slab.position.y = 0.5;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color }));
  edges.position.y = 0.5;
  g.add(slab, edges);
  anchor.add(g);
}
function rebuildEdit() {
  if (!anchor) return null;
  clearAnchorKids();
  const bp = ensureHut();
  bp.corners.forEach((p, i) => addEditLog('c' + i, p));
  bp.slots.forEach((p, i) => addEditLog('s' + i, p));
  const s = bp.shelter;
  boxVolume('shelter', { x: s.x, y: s.y, z: s.z, rx: s.rx || 0, ry: s.yaw || 0, rz: s.rz || 0, w: s.w, h: s.h, d: s.d }, 0x7ec8a0);
  if (bp.bench) {
    boxVolume('bench', { x: bp.bench.x, y: bp.bench.y, z: bp.bench.z, rx: 0, ry: bp.bench.ry, rz: 0, w: 1.2, h: 0.85, d: 0.6 }, 0xe0b15a);
  }
  if (!poseOf(editKey) && editKey !== 'shelter' && !(editKey === 'bench' && bp.bench)) editKey = 'c0';
  paintEdit();
  return editObject();
}
export function showHutEditor(x: number, z: number) {
  initShack(scene() ?? G.scene);
  if (!anchor || !scene()) return null;
  if (anchor.parent !== scene()) scene()!.add(anchor);
  editOn = true;
  anchor.visible = true;
  anchor.position.set(x, surfaceY(x, z), z);
  anchor.rotation.set(0, 0, 0);
  anchor.scale.set(1, 1, 1);
  return rebuildEdit();
}
/** Keep the blueprint under the editor camera. World position is not saved. */
export function placeHutPreview(x: number, z: number) {
  if (!anchor || !editOn) return;
  anchor.position.set(x, surfaceY(x, z), z);
}
export function hideHutEditor() {
  editOn = false;
  if (anchor) anchor.visible = false;
}
export function editObject(): THREE.Object3D | null {
  if (!anchor) return null;
  let found: THREE.Object3D | null = null;
  anchor.traverse((o) => { if (!found && o.userData.hutKey === editKey) found = o; });
  return found;
}
export function hutEditorOn() { return editOn; }
export function hutSelection() { return editKey; }
export function selectHut(key: string) {
  editKey = key;
  paintEdit();
  return editObject();
}
export function hutUnderRay(ray: THREE.Raycaster): THREE.Object3D | null {
  if (!anchor || !anchor.visible) return null;
  const hits = ray.intersectObjects(anchor.children, true);
  for (const h of hits) {
    let o: THREE.Object3D | null = h.object;
    while (o && o !== anchor) {
      if (o.userData.hutKey) return o;
      o = o.parent;
    }
  }
  return null;
}
export function applyHutGizmo(obj: THREE.Object3D): boolean {
  const key = obj.userData.hutKey as string | undefined;
  if (!key || !editOn) return false;
  const bp = ensureHut();
  obj.rotation.order = 'YXZ';
  if (key === 'shelter') {
    const s = bp.shelter;
    s.x = obj.position.x; s.y = obj.position.y; s.z = obj.position.z;
    s.rx = obj.rotation.x; s.yaw = obj.rotation.y; s.rz = obj.rotation.z;
    s.w = Math.min(40, Math.max(0.4, Math.abs(obj.scale.x)));
    s.h = Math.min(20, Math.max(0.4, Math.abs(obj.scale.y)));
    s.d = Math.min(40, Math.max(0.4, Math.abs(obj.scale.z)));
    obj.scale.set(s.w, s.h, s.d);
    editKey = key;
    paintEdit();
    return true;
  }
  if (key === 'bench' && bp.bench) {
    bp.bench.x = obj.position.x; bp.bench.y = obj.position.y; bp.bench.z = obj.position.z;
    bp.bench.ry = obj.rotation.y;
    editKey = key;
    paintEdit();
    return true;
  }
  const pose = poseOf(key);
  if (!pose) return false;
  pose.x = obj.position.x; pose.y = obj.position.y; pose.z = obj.position.z;
  pose.rx = obj.rotation.x; pose.ry = obj.rotation.y; pose.rz = obj.rotation.z;
  pose.sx = Math.min(8, Math.max(0.05, Math.abs(obj.scale.x)));
  pose.sy = Math.min(8, Math.max(0.05, Math.abs(obj.scale.y)));
  pose.sz = Math.min(8, Math.max(0.05, Math.abs(obj.scale.z)));
  obj.scale.set(pose.sx, pose.sy, pose.sz);
  editKey = key;
  paintEdit();
  return true;
}

export interface HutRow { key: string; label: string; sub: string }
export function hutRows(): HutRow[] {
  const bp = ensureHut();
  const rows: HutRow[] = bp.corners.map((_, i) => ({ key: 'c' + i, label: `Slot 1 · tronco ${i + 1}`, sub: 'Angolo' }));
  bp.slots.forEach((_, i) => rows.push({ key: 's' + i, label: `Slot ${i + 2}`, sub: 'Tronco' }));
  rows.push({ key: 'shelter', label: 'Zona Riparo', sub: bp.shelter.storm === false ? 'volume' : 'volume · bufera' });
  if (bp.bench) rows.push({ key: 'bench', label: 'Banco da lavoro', sub: 'segnaposto' });
  return rows;
}
export function addHutSlot() {
  const bp = ensureHut();
  if (bp.slots.length >= 200) return null;
  const i = bp.slots.length;
  const side = i % 4;
  const layer = Math.floor(i / 4);
  const y = 0.42 + layer * 0.32;
  const spot = [
    { x: 0, z: -1.25, ry: 0 },
    { x: 0, z: 1.25, ry: 0 },
    { x: -1.55, z: 0, ry: Math.PI / 2 },
    { x: 1.55, z: 0, ry: Math.PI / 2 },
  ][side];
  bp.slots.push({ x: spot.x, y, z: spot.z, rx: 0, ry: spot.ry, rz: 0, sx: 1, sy: 1, sz: 1 });
  editKey = 's' + (bp.slots.length - 1);
  return rebuildEdit();
}
export function removeHutSelection(): boolean {
  const bp = ensureHut();
  if (editKey[0] === 's') {
    const i = Number(editKey.slice(1));
    if (i >= 0 && i < bp.slots.length) bp.slots.splice(i, 1);
    editKey = 'c0';
    rebuildEdit();
    return true;
  }
  if (editKey === 'bench') {
    bp.bench = null;
    editKey = 'c0';
    rebuildEdit();
    return true;
  }
  return false;
}
export function toggleHutBench() {
  const bp = ensureHut();
  if (bp.bench) { bp.bench = null; editKey = 'c0'; }
  else {
    const b: HutAnchor = { x: 0, y: 0.45, z: -0.35, ry: 0 };
    bp.bench = b;
    editKey = 'bench';
  }
  return rebuildEdit();
}
export function hutShelter() { return ensureHut().shelter; }
export function patchHutShelter(p: Partial<HutShelterLocal>) {
  Object.assign(ensureHut().shelter, p);
}

export interface HutTune {
  kind: 'log' | 'shelter' | 'bench';
  x: number; y: number; z: number;
  rx: number; ry: number; rz: number;
  sx: number; sy: number; sz: number;
}
function deg(r: number) { return THREE.MathUtils.radToDeg(r); }
function lim(v: number, a: number, b: number) { return Math.min(b, Math.max(a, v)); }
function liveAt(key: string): THREE.Object3D | null {
  if (!anchor) return null;
  let found: THREE.Object3D | null = null;
  anchor.traverse((o) => { if (!found && o.userData.hutKey === key) found = o; });
  return found;
}
/** Local pose of the selected baracca piece, degrees for rotation. Shelter scale is width / height / depth. */
export function hutTune(): HutTune | null {
  if (!editOn) return null;
  const bp = ensureHut();
  if (editKey === 'shelter') {
    const s = bp.shelter;
    return { kind: 'shelter', x: s.x, y: s.y, z: s.z, rx: deg(s.rx || 0), ry: deg(s.yaw || 0), rz: deg(s.rz || 0), sx: s.w, sy: s.h, sz: s.d };
  }
  if (editKey === 'bench' && bp.bench) {
    const b = bp.bench;
    return { kind: 'bench', x: b.x, y: b.y, z: b.z, rx: 0, ry: deg(b.ry), rz: 0, sx: 1.2, sy: 0.85, sz: 0.6 };
  }
  const pose = poseOf(editKey);
  if (!pose) return null;
  return { kind: 'log', x: pose.x, y: pose.y, z: pose.z, rx: deg(pose.rx), ry: deg(pose.ry), rz: deg(pose.rz), sx: pose.sx, sy: pose.sy, sz: pose.sz };
}
/** Write one slider (px…sz) into the blueprint and the live gizmo object. Does not rebuild the preview. */
export function tuneHut(k: string, v: number) {
  if (!isFinite(v)) return;
  const rad = (d: number) => THREE.MathUtils.degToRad(lim(d, -180, 180));
  if (editKey === 'shelter') {
    const s = ensureHut().shelter;
    if (k === 'px') s.x = lim(v, -40, 40);
    else if (k === 'py') s.y = lim(v, -40, 40);
    else if (k === 'pz') s.z = lim(v, -40, 40);
    else if (k === 'rx') s.rx = rad(v);
    else if (k === 'ry') s.yaw = rad(v);
    else if (k === 'rz') s.rz = rad(v);
    else if (k === 'sx') s.w = lim(Math.abs(v), 0.4, 40);
    else if (k === 'sy') s.h = lim(Math.abs(v), 0.4, 20);
    else if (k === 'sz') s.d = lim(Math.abs(v), 0.4, 40);
    else return;
    const obj = liveAt('shelter');
    if (!obj) return;
    obj.position.set(s.x, s.y, s.z);
    obj.rotation.order = 'YXZ';
    obj.rotation.set(s.rx || 0, s.yaw || 0, s.rz || 0);
    obj.scale.set(s.w, s.h, s.d);
    obj.updateMatrix();
    return;
  }
  const pose = poseOf(editKey);
  if (!pose) return;
  if (k === 'px') pose.x = lim(v, -40, 40);
  else if (k === 'py') pose.y = lim(v, -40, 40);
  else if (k === 'pz') pose.z = lim(v, -40, 40);
  else if (k === 'rx') pose.rx = rad(v);
  else if (k === 'ry') pose.ry = rad(v);
  else if (k === 'rz') pose.rz = rad(v);
  else if (k === 'sx') pose.sx = lim(Math.abs(v), 0.05, 8);
  else if (k === 'sy') pose.sy = lim(Math.abs(v), 0.05, 8);
  else if (k === 'sz') pose.sz = lim(Math.abs(v), 0.05, 8);
  else return;
  const obj = liveAt(editKey);
  if (!obj) return;
  applyPose(obj, pose);
  obj.updateMatrix();
}
