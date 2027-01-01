// Hidden debug editor (F9 or Ctrl+Shift+D): pauses the game, frees the camera, edits trees with a gizmo
// and the four light looks of the day, keeps saved versions and exports a file to bake into the build.
import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { G, notify } from './state';
import { heightAt, snowThick, placeGround } from './terrain';
import { trees, treeAssets, Chunked, Tree, layers, stumpMesh, sites, syncSite, type MapSite } from './world';
import { logs, Log, makeLogMesh, makeCrateVisual, applyCargoScale, containers, fires, followSite, dropSiteCrates, removeCrate, retireFire, crateTitle, spawnContainer, spawnFire, spawnLog, spawnPickup, pickups, removePickup, type Container, type Fire, type Pickup } from './entities';
import { beginRoad, extendRoad, endRoad, eraseRoads, undoRoad, clearRoads, ROAD_TYPES, ROAD_SHAPES, roadOutline, onRoadsChanged } from './roads';
import { repaintMinimap } from './minimap';
import { addWall, removeWall, syncWall, wallAxes } from './rockwall';
import { addGate, removeGate, syncGate, setGateEditor, gateObject } from './gate';
import { addShelter, removeShelter, syncShelter, setShelterEditor, shelterObject } from './shelter';
import { addCover, removeCover, syncCover, setCoverEditor, coverObject } from './cover';
import { showHutEditor, hideHutEditor, applyHutGizmo, hutUnderRay, selectHut, hutRows, hutSelection, addHutSlot, removeHutSelection, toggleHutBench, hutShelter, patchHutShelter, editObject, hutEditorOn, hutTune, tuneHut, placeHutPreview } from './shack';
import { beginSculpt, extendSculpt, endSculpt, undoSculpt, clearSculpt, placeRamp, undoRamp, SHAPES, onSculptChanged, brushOutline } from './terraform';
import { rampOutline, rampTooSteep, rampBlendSteep } from './ramp';
import { beginCave, extendCave, endCave, undoCave, clearCaves, caveFace, caveCount } from './caves';
import { beginSnow, extendSnow, endSnow, undoSnow, clearSnow, snowOutline, snowStrokeNow, SNOW_SHAPES } from './snowpaint';
import { beginGrass, extendGrass, endGrass, undoGrass, clearGrass } from './grass';
import { props, Prop, spawnProp, removeProp, refreshCol, saveLocal, dropLocal, readLocal, forgetTemplates, LOOT_NAMES, syncPropRole, wantsContainer, bindCratePhysics } from './custom';
import { ITEMS, newUid } from './items';
import { EDITOR_ASSETS, previewOf } from './mapassets';
import { BUILDING_GROUPS, BUILDING_LIB, attachExplorable, detachExplorable, refreshBuildingCut, setEditorInterior } from './buildings';
import { surfaceY } from './snowlayer';
import { addCircle, moveCircle, addBox } from './collide';
import { inp } from './input';
import { level, adopt, snapshot, readStore, writeStore, PRESET_KEYS, PresetKey, LightPreset, defaultLight, defaultPost, defaultGameCam, PostLook, TreeEdit, TreeAdd, PropEdit, PropAdd, ModelDef, ModelPlace, defaultOpts, EntPlace, EntKind, ENT_KINDS, PatrolRoute, defaultPackFit, RIFLE_BONES, ARM_BONES, TORSO_BONES, cargoScale, BED_LOGS, BED_CRATES, type VehicleSpawn, type RockWall, type GateWall, type ShelterZone, type CoverZone, type FixtureEdit } from './leveldata';
import { P, poseIdleForPack, setPackEditing, setPackPreview, touchPack, commitPackFit, movePackBone, applyPackFit, exitCar, seatForVehicleTest, giveItem, setHeld, setRifleEditing, setRiflePreview, showRifleClip, stepRifleEditor, rememberRifleGrip, commitRifleGrips, readRifleGrip, moveRifleBone, resetRifleGrip, rifleEditorClip, setRiflePaused, rememberArmBone, clearArmPose, setArmFreeze, setBoneFreeze, boneFreezeState, armFreezeState, releaseEditorWeapon, riflePreviewOn, poseYawDeg, setPoseYaw } from './player';
import { fitWeapon, fitAnim, fitModel, useFit, placeEnemy, clearEnemy, copyCurrentPose, pasteCurrentPose, resetAnimPose, setColpoGait, colpoGaitName, setColpoTime, setColpoDur, markColpoFrame, deleteColpoFrame, colpoTime, colpoDur, colpoKeyTimes } from './fitbridge';
import { clipNames, paintPoseLaser, readLaserFit, writeLaserFit, enemyModel, enemyAnim } from './gear';
import { RIFLE_ANIMS, findBone } from './models';
import { blankClip, BONE_LABEL, captureBones, capturePlants, clipByName, customRun, deleteClip, duplicateClip, library, mirrorEuler, previewCustomClip, putBone, sampleFrame, saveClip, solveFootIk, stopCustomLibrary, STUDIO_BONES, type FootPlant } from './customanims';
import type { CustomClip, CustomFrame } from './leveldata';
import { car, poseVehicle, readVehicle, commitVehicle, resetVehicleSpawn, touchVehicle, ensureBed, resetBed, setTestDrive, isTestDrive, layoutLogs } from './vehicle';
import { moveAxe, clearAxe } from './worldaxe';
import { addEnt, removeEnt, rebuildEnt, moveEnt, liveOf, showHelpers, KIND_NAMES, WEAPON_NAMES, SOUNDS, SPAWN_TYPES, ANIMAL_NAMES, objectChoices, retargetEnemy } from './spawns';
import { HOUSE_KINDS } from './houses';
import { attachFoliageShadow } from './foliagewind';
import { WEATHERS } from './env';
import { mountNav, setNavEditor, refreshNavGround, paintNavDisc, commitNav, clearNavMask, prefillNavRed, navCounts, setNavBlock } from './nav';
import { mountHudEditor, setHudEditing } from './hudlayout';
import { agentSteer } from './steer';

// ---------------------------------------------------------------- trees
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _box = new THREE.Box3();
let baseCount = 0;
const orig: { x: number; z: number }[] = [];
const addedOf = new Map<Tree, TreeAdd>();
let poolF: Chunked, poolD: Chunked, poolP: Chunked | null = null;
const dirtyMeshes = new Set<THREE.InstancedMesh>();

function pool(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], scene: THREE.Scene) {
  const c = new Chunked(geo, mat);
  const im = new THREE.InstancedMesh(geo, mat, 2048);
  im.count = 0; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
  attachFoliageShadow(im);
  c.meshes.set('x', im);
  scene.add(im);
  return c;
}
function poolAdd(c: Chunked, m: THREE.Matrix4) {
  const im = c.meshes.get('x')!;
  const i = im.count++;
  im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true;
  return { k: 'x', i };
}
/** call once right after the forest is generated */
export function initTreeEdit(scene: THREE.Scene) {
  baseCount = trees.length;
  for (const t of trees) orig.push({ x: t.x, z: t.z });
  poolF = pool(treeAssets.foliage, treeAssets.fMat, scene);
  poolD = pool(treeAssets.dead, treeAssets.dMat, scene);
  poolP = treeAssets.poplar ? pool(treeAssets.poplar, treeAssets.pMat, scene) : null;
}
function getM(t: Tree, out: THREE.Matrix4) {
  const r = t.refs[0];
  r.c.meshes.get(r.r.k)?.getMatrixAt(r.r.i, out);
  return out;
}
function setM(t: Tree, m: THREE.Matrix4) {
  for (const r of t.refs) {
    const im = r.c.meshes.get(r.r.k);
    if (!im) continue;
    im.setMatrixAt(r.r.i, m); im.instanceMatrix.needsUpdate = true;
    if (im.frustumCulled) dirtyMeshes.add(im);
  }
  m.decompose(_p, _q, _s);
  t.x = _p.x; t.z = _p.z; t.h = _p.y + 0.15; t.s = _s.y;
  t.col.active = false;
  t.col = addCircle(t.x, t.z, 0.35 * Math.max(0.2, Math.min(_s.x, _s.z)) + 0.1, 'tree');
  t.col.ref = t;
}
function hideTree(t: Tree) {
  for (const r of t.refs) r.c.hide(r.r);
  t.alive = false; t.col.active = false;
}
function addTree(type: 'pine' | 'dead' | 'poplar', m: THREE.Matrix4) {
  if (type === 'poplar') type = 'pine';
  const c = type === 'dead' ? poolD : poolF;
  const refs: Tree['refs'] = [{ c, r: poolAdd(c, m) }];
  m.decompose(_p, _q, _s);
  const col = addCircle(_p.x, _p.z, 0.35 * _s.x + 0.1, 'tree');
  const t: Tree = { x: _p.x, z: _p.z, s: _s.y, hp: 5, maxHp: 5, alive: true, dead: type === 'dead', col, refs, h: _p.y + 0.15 };
  col.ref = t;
  trees.push(t);
  return t;
}
function flushBounds() {
  for (const im of dirtyMeshes) im.computeBoundingSphere();
  dirtyMeshes.clear();
}
const arr = (v: THREE.Vector3 | THREE.Quaternion) => v.toArray().map((n) => +n.toFixed(4));
/** hide whole layers the creator cleared ("Svuota mappa") */
function applyClear() {
  if (level.clear.trees) for (let i = 0; i < baseCount; i++) { const t = trees[i]; if (t.alive) hideTree(t); }
  for (const c of layers.rocks) for (const im of c.meshes.values()) im.visible = !level.clear.rocks;
  for (const col of layers.rockCols) col.active = !level.clear.rocks;
  for (const c of layers.plants) for (const im of c.meshes.values()) im.visible = !level.clear.plants;
}
/** apply the level's tree changes to the freshly generated forest */
export function applyLevelTrees() {
  applyClear();
  for (const e of level.trees.edits) {
    const t = trees[e.i];
    if (!t || e.i >= baseCount || level.clear.trees || Math.hypot(t.x - e.ox, t.z - e.oz) > 0.75) continue; // forest changed: skip stale edit
    if (e.del) { hideTree(t); continue; }
    getM(t, _m).decompose(_p, _q, _s);
    if (e.p) _p.fromArray(e.p);
    if (e.q) _q.fromArray(e.q);
    if (e.s) _s.fromArray(e.s);
    setM(t, _m.compose(_p, _q, _s));
  }
  for (const a of level.trees.added) {
    const x = a.p[0] ?? 0, z = a.p[2] ?? 0, y = a.p[1] ?? placeGround(x, z) - 0.15;
    const t = addTree(a.type, _m.compose(_p.set(x, y, z), _q.fromArray(a.q), _s.fromArray(a.s)));
    addedOf.set(t, a);
  }
  applyProps();
  flushBounds();
}
function recordTree(t: Tree) {
  getM(t, _m).decompose(_p, _q, _s);
  const a = addedOf.get(t);
  if (a) { a.p = arr(_p); a.q = arr(_q); a.s = arr(_s); return; }
  const i = trees.indexOf(t);
  if (i < 0 || i >= baseCount) return;
  let e = level.trees.edits.find((x) => x.i === i);
  if (!e) { e = { i, ox: +orig[i].x.toFixed(3), oz: +orig[i].z.toFixed(3) }; level.trees.edits.push(e); }
  e.p = arr(_p); e.q = arr(_q); e.s = arr(_s); delete e.del;
}
function recordDelete(t: Tree) {
  const a = addedOf.get(t);
  if (a) { level.trees.added.splice(level.trees.added.indexOf(a), 1); addedOf.delete(t); return; }
  const i = trees.indexOf(t);
  if (i < 0 || i >= baseCount) return;
  let e: TreeEdit | undefined = level.trees.edits.find((x) => x.i === i);
  if (!e) { e = { i, ox: +orig[i].x.toFixed(3), oz: +orig[i].z.toFixed(3) }; level.trees.edits.push(e); }
  e.del = true; delete e.p; delete e.q; delete e.s;
}

// ---------------------------------------------------------------- items (anything on the map that can be picked)
/** What Ctrl+C keeps. Every placeable kind implements copy(), so one added later still copies. */
interface PlaceClip {
  name: string;
  matrix: THREE.Matrix4;
  gy: (x: number, z: number) => number;
  /** set when this one cannot be duplicated (there is only one axe) */
  deny?: string;
  /** metres to slide the copy so it does not sit inside the original */
  step: number;
  spawn(m: THREE.Matrix4): Item | Promise<Item | null> | null;
}
function shot(name: string, read: (m: THREE.Matrix4) => THREE.Matrix4, gy: (x: number, z: number) => number, spawn: PlaceClip['spawn']): PlaceClip {
  const matrix = new THREE.Matrix4();
  read(matrix);
  return { name, matrix: matrix.clone(), gy, step: 2.8, spawn };
}
const clipId = () => Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
interface Item {
  kind: 'tree' | 'log' | 'stump' | 'rock' | 'bush' | 'grass' | 'model' | 'ent' | 'axe' | 'wall' | 'gate' | 'shelter' | 'cover' | 'site' | 'crate' | 'fire' | 'pickup';
  name: string; r0: number; // ring size per metre of scale
  tree?: Tree; note?: string; ent?: EntPlace; wall?: RockWall; gate?: GateWall; shelter?: ShelterZone; cover?: CoverZone; model?: Prop; site?: MapSite; crate?: Container; fire?: Fire; pick?: Pickup; done?: () => void;
  get(m: THREE.Matrix4): THREE.Matrix4; set(m: THREE.Matrix4): void; record(): void; del(): void; gy(x: number, z: number): number;
  /** snapshot as it is now. spawn builds a new one on the matrix it is given. */
  copy(): PlaceClip;
}
const treeItem = (t: Tree): Item => ({
  kind: 'tree', name: t.dead ? 'Albero secco' : 'Abete', r0: 2.2, tree: t,
  get: (m) => getM(t, m), set: (m) => setM(t, m), record: () => recordTree(t), del: () => { recordDelete(t); hideTree(t); }, gy: (x, z) => placeGround(x, z) - 0.15,
  copy: () => shot(t.dead ? 'Albero secco' : 'Abete', (m) => getM(t, m), (x, z) => placeGround(x, z) - 0.15, (m) => {
    const born = addTree(t.dead ? 'dead' : 'pine', m);
    m.decompose(_p, _q, _s);
    const a: TreeAdd = { type: t.dead ? 'dead' : 'pine', p: arr(_p), q: arr(_q), s: arr(_s) };
    level.trees.added.push(a); addedOf.set(born, a);
    return treeItem(born);
  }),
});
const logItem = (l: Log): Item => ({
  kind: 'log', name: 'Tronco a terra', r0: 1.4, note: 'I tronchi nascono giocando: li sposti solo per questa sessione, non vanno nel file.',
  get: (m) => m.compose(l.obj.position, l.obj.quaternion, l.obj.scale),
  set: (m) => { m.decompose(l.obj.position, l.obj.quaternion, l.obj.scale); },
  record: () => {}, del: () => { l.obj.removeFromParent(); const i = logs.indexOf(l); if (i >= 0) logs.splice(i, 1); }, gy: (x, z) => placeGround(x, z) + 0.1,
  copy: () => shot('Tronco a terra', (m) => m.compose(l.obj.position, l.obj.quaternion, l.obj.scale), (x, z) => placeGround(x, z) + 0.1, (m) => {
    m.decompose(_p, _q, _s);
    const n = spawnLog(_p.x, _p.z, 0);
    n.placed = true;
    m.decompose(n.obj.position, n.obj.quaternion, n.obj.scale);
    return logItem(n);
  }),
});
const modelItem = (pr: Prop): Item => ({
  kind: 'model', name: pr.def.name, model: pr, r0: Math.max(0.6, Math.max(pr.size.x, pr.size.z) * 0.6),
  note: pr.def.file.startsWith('local:') ? 'Modello caricato da questo computer: per metterlo nel gioco per tutti mandami il file .glb in chat.' : undefined,
  get: (m) => m.compose(pr.obj.position, pr.obj.quaternion, pr.obj.scale),
  set: (m) => { m.decompose(pr.obj.position, pr.obj.quaternion, pr.obj.scale); pr.vel.set(0, 0, 0); refreshCol(pr); refreshBuildingCut(pr); },
  record: () => { pr.place.p = arr(pr.obj.position); pr.place.q = arr(pr.obj.quaternion); pr.place.s = arr(pr.obj.scale); },
  del: () => { const i = level.models.placed.indexOf(pr.place); if (i >= 0) level.models.placed.splice(i, 1); removeProp(pr); },
  gy: (x, z) => placeGround(x, z),
  copy: () => {
    const snap = JSON.parse(JSON.stringify(pr.place)) as ModelPlace;
    return shot(pr.def.name, (m) => m.compose(pr.obj.position, pr.obj.quaternion, pr.obj.scale), (x, z) => placeGround(x, z), async (m) => {
      const place = JSON.parse(JSON.stringify(snap)) as ModelPlace;
      m.decompose(_p, _q, _s);
      place.p = arr(_p); place.q = arr(_q); place.s = arr(_s);
      const born = await spawnProp(place);
      if (!born) return null;
      level.models.placed.push(place);
      return modelItem(born);
    });
  },
});
const UP = new THREE.Vector3(0, 1, 0);
const entItem = (e: EntPlace): Item => ({
  kind: 'ent', name: e.name, ent: e,
  r0: e.k === 'ezone' || e.k === 'azone' ? 1 : e.k === 'trigger' ? 0.55 : e.k === 'house' ? 5 : 1,
  note: e.k === 'house' ? 'Le case girano solo a quarti di giro (0°, 90°, 180°, 270°).' : e.k === 'ezone' || e.k === 'azone' ? 'Scala per allargare o stringere la zona.' : e.k === 'trigger' ? 'Scala X, Y e Z per dare la forma alla zona invisibile (togli "Scala uniforme").' : undefined,
  get: (m) => m.compose(_p.set(e.p[0], e.p[1] || placeGround(e.p[0], e.p[2]), e.p[2]), _q.setFromAxisAngle(UP, e.r), _s.set(e.s[0], e.s[1], e.s[2])),
  set: (m) => {
    m.decompose(_p, _q, _s);
    e.p[0] = +_p.x.toFixed(2); e.p[2] = +_p.z.toFixed(2); e.p[1] = +_p.y.toFixed(3);
    e.r = +new THREE.Euler().setFromQuaternion(_q, 'YXZ').y.toFixed(4);
    if (e.k === 'ezone' || e.k === 'azone') { const r = Math.max(2, +((_s.x + _s.z) / 2).toFixed(2)); e.s = [r, 1, r]; }
    else if (e.k === 'trigger') e.s = [Math.max(0.5, +_s.x.toFixed(2)), Math.max(0.5, +_s.y.toFixed(2)), Math.max(0.5, +_s.z.toFixed(2))];
    moveEnt(e);
  },
  record: () => {},
  done: () => { if (e.k !== 'trigger' && e.k !== 'ezone' && e.k !== 'azone') { rebuildEnt(e); if (sel?.ent === e) select(entItem(e)); } },
  del: () => removeEnt(e),
  gy: (x, z) => placeGround(x, z),
  copy: () => {
    const k = e.k, o = { ...e.o }, nm = e.name;
    return shot(e.name, (m) => m.compose(_p.set(e.p[0], e.p[1] || placeGround(e.p[0], e.p[2]), e.p[2]), _q.setFromAxisAngle(UP, e.r), _s.set(e.s[0], e.s[1], e.s[2])), (x, z) => placeGround(x, z), (m) => {
      m.decompose(_p, _q, _s);
      const L = addEnt(k, _p.x, _p.z, { ...o });
      L.e.o = { ...o };
      L.e.r = +new THREE.Euler().setFromQuaternion(_q, 'YXZ').y.toFixed(4);
      if (k === 'ezone' || k === 'azone') { const r = Math.max(2, +((_s.x + _s.z) / 2).toFixed(2)); L.e.s = [r, 1, r]; }
      else if (k === 'trigger') L.e.s = [Math.max(0.5, +_s.x.toFixed(2)), Math.max(0.5, +_s.y.toFixed(2)), Math.max(0.5, +_s.z.toFixed(2))];
      else L.e.s = [Math.max(0.05, +Math.abs(_s.x).toFixed(3)), Math.max(0.05, +Math.abs(_s.y).toFixed(3)), Math.max(0.05, +Math.abs(_s.z).toFixed(3))];
      L.e.p[1] = +_p.y.toFixed(3);
      const base = nm.replace(/ \(copia(?: \d+)?\)$/, '');
      let name = `${base} (copia)`, n = 2;
      while (level.ents.some((x) => x.name === name)) name = `${base} (copia ${n++})`;
      L.e.name = name;
      rebuildEnt(L.e);
      return entItem(L.e);
    });
  },
});
const wallItem = (w: RockWall): Item => ({
  kind: 'wall', name: w.deck ? 'Piano di appoggio' : 'Parete rocciosa', r0: Math.max(1.2, w.w * 0.2), wall: w,
  note: w.deck
    ? 'Lastra orizzontale. 1 sposta, 2 ruota, 3 larghezza e profondità. Il player ci sta in piedi, anche dopo la scalata.'
    : '1 sposta, 2 ruota su tutti gli assi, 3 cambia larghezza e altezza. Il player si attacca alla faccia, anche se è inclinata.',
  get: (m) => m.compose(_p.set(w.x, w.y, w.z), _q.setFromEuler(new THREE.Euler(w.rx || 0, w.yaw || 0, w.rz || 0, 'YXZ')), _s.set(w.w, w.h, 1)),
  set: (m) => {
    m.decompose(_p, _q, _s);
    w.x = +_p.x.toFixed(2); w.y = +_p.y.toFixed(2); w.z = +_p.z.toFixed(2);
    const e = new THREE.Euler().setFromQuaternion(_q, 'YXZ');
    w.rx = +e.x.toFixed(4); w.yaw = +e.y.toFixed(4); w.rz = +e.z.toFixed(4);
    w.w = Math.max(1.2, Math.min(40, +Math.abs(_s.x).toFixed(2)));
    w.h = Math.max(w.deck ? 1.2 : 2, Math.min(40, +Math.abs(_s.y).toFixed(2)));
    proxy.quaternion.copy(_q);
    proxy.position.set(w.x, w.y, w.z);
    proxy.scale.set(w.w, w.h, 1);
    syncWall(w);
    if (w.deck) renderDeckList(); else renderWallList();
  },
  record: () => {},
  del: () => { removeWall(w); if (w.deck) renderDeckList(); else renderWallList(); },
  gy: (x, z) => placeGround(x, z),
  copy: () => shot(w.deck ? 'Piano di appoggio' : 'Parete rocciosa', (m) => m.compose(_p.set(w.x, w.y, w.z), _q.setFromEuler(new THREE.Euler(w.rx || 0, w.yaw || 0, w.rz || 0, 'YXZ')), _s.set(w.w, w.h, 1)), (x, z) => placeGround(x, z), (m) => {
    m.decompose(_p, _q, _s);
    const born = addWall(_p.x, _p.z, new THREE.Euler().setFromQuaternion(_q, 'YXZ').y, Math.max(1.2, Math.abs(_s.x)), Math.max(1.2, Math.abs(_s.y)), !!w.deck);
    const it = wallItem(born);
    it.set(m);
    return it;
  }),
});
const gateItem = (g: GateWall): Item => ({
  kind: 'gate', name: 'Parete invisibile', gate: g, r0: Math.max(1, g.w * 0.15),
  note: 'Si vede solo nell\'editor. In partita è invisibile: player e veicolo si fermano sulla faccia. Con Messaggio, il testo compare a pochi millimetri dal contatto.',
  get: (m) => m.compose(_p.set(g.x, g.y, g.z), _q.setFromEuler(new THREE.Euler(g.rx || 0, g.yaw || 0, g.rz || 0, 'YXZ')), _s.set(g.w, g.h, Math.max(0.05, g.d))),
  set: (m) => {
    m.decompose(_p, _q, _s);
    g.x = +_p.x.toFixed(2); g.y = +_p.y.toFixed(2); g.z = +_p.z.toFixed(2);
    const e = new THREE.Euler().setFromQuaternion(_q, 'YXZ');
    g.rx = +e.x.toFixed(4); g.yaw = +e.y.toFixed(4); g.rz = +e.z.toFixed(4);
    g.w = Math.max(0.4, Math.min(80, +Math.abs(_s.x).toFixed(2)));
    g.h = Math.max(0.4, Math.min(40, +Math.abs(_s.y).toFixed(2)));
    g.d = Math.max(0.05, Math.min(30, +Math.abs(_s.z).toFixed(2)));
    proxy.quaternion.copy(_q);
    proxy.position.set(g.x, g.y, g.z);
    proxy.scale.set(g.w, g.h, g.d);
    syncGate(g);
    renderGatePanel();
  },
  record: () => {},
  del: () => { removeGate(g); renderGatePanel(); },
  gy: (x, z) => placeGround(x, z),
  copy: () => shot('Parete invisibile', (m) => m.compose(_p.set(g.x, g.y, g.z), _q.setFromEuler(new THREE.Euler(g.rx || 0, g.yaw || 0, g.rz || 0, 'YXZ')), _s.set(g.w, g.h, Math.max(0.05, g.d))), (x, z) => placeGround(x, z), (m) => {
    m.decompose(_p, _q, _s);
    const born = addGate(_p.x, _p.z, 0, Math.max(0.4, Math.abs(_s.x)), Math.max(0.4, Math.abs(_s.y)), Math.max(0.05, Math.abs(_s.z)));
    born.msgOn = !!g.msgOn;
    born.msg = g.msg || '';
    const it = gateItem(born);
    it.set(m);
    return it;
  }),
});
const shelterItem = (s: ShelterZone): Item => ({
  kind: 'shelter', name: 'Zona riparo', shelter: s, r0: Math.max(1, s.w * 0.15),
  note: 'Si vede solo nell\'editor. In partita è invisibile. Le spunte valgono solo per questa zona e restano con Salva il mondo.',
  get: (m) => m.compose(_p.set(s.x, s.y, s.z), _q.setFromEuler(new THREE.Euler(s.rx || 0, s.yaw || 0, s.rz || 0, 'YXZ')), _s.set(s.w, s.h, Math.max(0.8, s.d))),
  set: (m) => {
    m.decompose(_p, _q, _s);
    s.x = +_p.x.toFixed(2); s.y = +_p.y.toFixed(2); s.z = +_p.z.toFixed(2);
    const e = new THREE.Euler().setFromQuaternion(_q, 'YXZ');
    s.rx = +e.x.toFixed(4); s.yaw = +e.y.toFixed(4); s.rz = +e.z.toFixed(4);
    s.w = Math.max(0.8, Math.min(80, +Math.abs(_s.x).toFixed(2)));
    s.h = Math.max(0.8, Math.min(40, +Math.abs(_s.y).toFixed(2)));
    s.d = Math.max(0.8, Math.min(80, +Math.abs(_s.z).toFixed(2)));
    proxy.quaternion.copy(_q);
    proxy.position.set(s.x, s.y, s.z);
    proxy.scale.set(s.w, s.h, s.d);
    syncShelter(s);
    renderShelterPanel();
  },
  record: () => {},
  del: () => { removeShelter(s); renderShelterPanel(); },
  gy: (x, z) => placeGround(x, z),
  copy: () => shot('Zona riparo', (m) => m.compose(_p.set(s.x, s.y, s.z), _q.setFromEuler(new THREE.Euler(s.rx || 0, s.yaw || 0, s.rz || 0, 'YXZ')), _s.set(s.w, s.h, Math.max(0.8, s.d))), (x, z) => placeGround(x, z), (m) => {
    m.decompose(_p, _q, _s);
    const born = addShelter(_p.x, _p.z, 0, Math.max(0.8, Math.abs(_s.x)), Math.max(0.8, Math.abs(_s.y)), Math.max(0.8, Math.abs(_s.z)));
    born.cave = !!s.cave; born.storm = s.storm !== false; born.tempOn = !!s.tempOn; born.temp = s.temp || 0;
    born.stamOn = !!s.stamOn; born.stam = s.stam || 0; born.hpOn = !!s.hpOn; born.hp = s.hp || 0; born.zoom = !!s.zoom;
    const it = shelterItem(born);
    it.set(m);
    return it;
  }),
});
const coverItem = (s: CoverZone): Item => ({
  kind: 'cover', name: 'Zona copertura', cover: s, r0: Math.max(1, s.w * 0.15),
  note: 'Solo per i predoni. La faccia gialla (DAVANTI, +Z) guarda il muro. Destra arancione, sinistra celeste. In partita il volume non si vede. Salva il mondo per tenerlo.',
  get: (m) => m.compose(_p.set(s.x, s.y, s.z), _q.setFromEuler(new THREE.Euler(s.rx || 0, s.yaw || 0, s.rz || 0, 'YXZ')), _s.set(s.w, s.h, Math.max(0.6, s.d))),
  set: (m) => {
    m.decompose(_p, _q, _s);
    s.x = +_p.x.toFixed(2); s.y = +_p.y.toFixed(2); s.z = +_p.z.toFixed(2);
    const e = new THREE.Euler().setFromQuaternion(_q, 'YXZ');
    s.rx = +e.x.toFixed(4); s.yaw = +e.y.toFixed(4); s.rz = +e.z.toFixed(4);
    s.w = Math.max(0.8, Math.min(40, +Math.abs(_s.x).toFixed(2)));
    s.h = Math.max(0.8, Math.min(12, +Math.abs(_s.y).toFixed(2)));
    s.d = Math.max(0.6, Math.min(20, +Math.abs(_s.z).toFixed(2)));
    proxy.quaternion.copy(_q);
    proxy.position.set(s.x, s.y, s.z);
    proxy.scale.set(s.w, s.h, s.d);
    syncCover(s);
    renderCoverPanel();
  },
  record: () => {},
  del: () => { removeCover(s); renderCoverPanel(); },
  gy: (x, z) => placeGround(x, z),
  copy: () => shot('Zona copertura', (m) => m.compose(_p.set(s.x, s.y, s.z), _q.setFromEuler(new THREE.Euler(s.rx || 0, s.yaw || 0, s.rz || 0, 'YXZ')), _s.set(s.w, s.h, Math.max(0.6, s.d))), (x, z) => placeGround(x, z), (m) => {
    m.decompose(_p, _q, _s);
    const born = addCover(_p.x, _p.z, 0, Math.max(0.8, Math.abs(_s.x)), Math.max(0.8, Math.abs(_s.y)), Math.max(0.6, Math.abs(_s.z)));
    const it = coverItem(born);
    it.set(m);
    return it;
  }),
});
const siteItem = (s: MapSite): Item => ({
  kind: 'site', name: s.name, site: s, r0: 2.4,
  note: '1 sposta, 2 ruota, 3 scala. Le casse che stanno dentro seguono la casa, finché non le sposti da sole. Eliminarla toglie anche quelle casse. Salva il mondo per tenerla così in ogni partita.',
  get: (m) => m.compose(s.obj.position, s.obj.quaternion, s.obj.scale),
  set: (m) => { m.decompose(s.obj.position, s.obj.quaternion, s.obj.scale); syncSite(s); followSite(s.id); },
  record: () => {
    let e = level.sites.find((x) => x.id === s.id);
    if (!e) { e = { id: s.id }; level.sites.push(e); }
    e.p = arr(s.obj.position); e.q = arr(s.obj.quaternion); e.s = arr(s.obj.scale); delete e.del;
    for (const c of containers) {
      if (c.siteId !== s.id || c.locked || c.state !== 'ground' || !c.editId?.startsWith('copia:')) continue;
      const fe = fixtureOf(c.editId);
      delete fe.del; fe.p = arr(c.obj.position); fe.q = arr(c.obj.quaternion); fe.s = arr(c.obj.scale);
    }
  },
  del: () => {
    s.obj.visible = false;
    let e = level.sites.find((x) => x.id === s.id);
    if (!e) { e = { id: s.id }; level.sites.push(e); }
    e.del = true; delete e.p; delete e.q; delete e.s;
    for (const c of containers) {
      if (c.siteId !== s.id || !c.editId?.startsWith('copia:')) continue;
      const fe = fixtureOf(c.editId);
      fe.del = true; delete fe.p; delete fe.q; delete fe.s;
    }
    syncSite(s);
    dropSiteCrates(s.id);
  },
  gy: (x, z) => placeGround(x, z),
  copy: () => shot(s.name, (m) => m.compose(s.obj.position, s.obj.quaternion, s.obj.scale), (x, z) => placeGround(x, z), (m) => spawnSiteCopy(s, m)),
});
function fixtureOf(id: string): FixtureEdit {
  if (!level.fixtures) level.fixtures = [];
  let e = level.fixtures.find((x) => x.id === id);
  if (!e) { e = { id }; level.fixtures.push(e); }
  return e;
}
const movedCrates = new Set<Container>();
const crateItem = (c: Container): Item => ({
  kind: 'crate', name: crateTitle(c.name), crate: c, r0: 0.7,
  note: c.siteId && !c.locked
    ? 'Sta con la casa. Se sposti la casa, la cassa la segue. Se la sposti, la ruoti o la scali tu, resta dove la metti. Salva il mondo per tenerla.'
    : '1 sposta, 2 ruota, 3 scala. Eliminarla la toglie dal mondo. Salva il mondo per tenerla così in ogni partita.',
  get: (m) => m.compose(c.obj.position, c.obj.quaternion, c.obj.scale),
  set: (m) => {
    m.decompose(c.obj.position, c.obj.quaternion, c.obj.scale);
    movedCrates.add(c);
    if (c.col) moveCircle(c.col, c.obj.position.x, c.obj.position.z, 0.45 * Math.max(Math.abs(c.obj.scale.x), Math.abs(c.obj.scale.z)));
  },
  record: () => {
    c.locked = true;
    const e = fixtureOf(c.editId || ('cassa:' + c.pos.x.toFixed(1) + ':' + c.pos.z.toFixed(1)));
    c.editId = e.id;
    delete e.del; e.p = arr(c.obj.position); e.q = arr(c.obj.quaternion); e.s = arr(c.obj.scale);
  },
  del: () => {
    c.locked = true;
    const e = fixtureOf(c.editId || ('cassa:' + c.pos.x.toFixed(1) + ':' + c.pos.z.toFixed(1)));
    c.editId = e.id;
    e.del = true; delete e.p; delete e.q; delete e.s;
    removeCrate(c);
  },
  gy: (x, z) => c.siteId && !c.locked ? c.obj.position.y : placeGround(x, z) + 0.05,
  copy: () => {
    const kind = c.name;
    const loot = c.grid.items.map((s) => ({ ...s }));
    return shot(crateTitle(c.name), (m) => m.compose(c.obj.position, c.obj.quaternion, c.obj.scale), (x, z) => placeGround(x, z) + 0.05, (m) => {
      m.decompose(_p, _q, _s);
      const n = spawnContainer(kind, _p.x, _p.z, 0);
      n.grid.items = loot.map((s) => ({ ...s, uid: newUid() }));
      n.siteId = undefined; n.local = undefined; n.loose = true;
      n.editId = `copia:cassa:${kind}:${clipId()}`;
      const it = crateItem(n);
      it.set(m);
      return it;
    });
  },
});
const fireItem = (f: Fire): Item => ({
  kind: 'fire', name: f.raider ? 'Falò dei nemici' : 'Falò', fire: f, r0: 1.1,
  note: '1 sposta, 2 ruota, 3 scala. La luce segue il falò. Eliminarlo lo spegne per ogni partita. Salva il mondo per tenerlo così.',
  get: (m) => m.compose(f.obj.position, f.obj.quaternion, f.obj.scale),
  set: (m) => {
    m.decompose(f.obj.position, f.obj.quaternion, f.obj.scale);
    f.pos.copy(f.obj.position);
    f.light.pos.copy(f.obj.position); f.light.pos.y += 0.9;
    if (f.col) moveCircle(f.col, f.obj.position.x, f.obj.position.z, 0.5 * Math.max(Math.abs(f.obj.scale.x), Math.abs(f.obj.scale.z)));
  },
  record: () => {
    if (!f.editId) return;
    f.locked = true;
    const e = fixtureOf(f.editId);
    delete e.del; e.p = arr(f.obj.position); e.q = arr(f.obj.quaternion); e.s = arr(f.obj.scale);
  },
  del: () => {
    if (f.editId) { const e = fixtureOf(f.editId); e.del = true; delete e.p; delete e.q; delete e.s; }
    retireFire(f);
  },
  gy: (x, z) => placeGround(x, z),
  copy: () => {
    const raider = f.raider, fuel = f.fuel;
    return shot(f.raider ? 'Falò dei nemici' : 'Falò', (m) => m.compose(f.obj.position, f.obj.quaternion, f.obj.scale), (x, z) => placeGround(x, z), (m) => {
      m.decompose(_p, _q, _s);
      const n = spawnFire(_p.x, _p.z, raider, 0);
      n.fuel = fuel;
      n.editId = `copia:falo:${raider ? '1' : '0'}:${clipId()}`;
      const it = fireItem(n);
      it.set(m);
      return it;
    });
  },
});
const pickupItem = (p: Pickup): Item => ({
  kind: 'pickup', name: ITEMS[p.id]?.name ?? p.id, pick: p, r0: 0.45,
  note: 'Oggetto a terra. 1 sposta, 2 ruota, 3 scala. Eliminarlo lo toglie dal mondo. Salva il mondo per tenerlo così in ogni partita.',
  get: (m) => m.compose(p.obj.position, p.obj.quaternion, p.obj.scale),
  set: (m) => {
    m.decompose(p.obj.position, p.obj.quaternion, p.obj.scale);
    p.glow.position.set(p.obj.position.x, p.obj.position.y + 0.3, p.obj.position.z);
    p.placed = true;
  },
  record: () => {
    if (!p.editId) return;
    p.placed = true;
    const e = fixtureOf(p.editId);
    delete e.del; e.p = arr(p.obj.position); e.q = arr(p.obj.quaternion); e.s = arr(p.obj.scale);
  },
  del: () => {
    if (p.editId) { const e = fixtureOf(p.editId); e.del = true; delete e.p; delete e.q; delete e.s; }
    removePickup(p);
  },
  gy: (x, z) => placeGround(x, z),
  copy: () => shot(ITEMS[p.id]?.name ?? p.id, (m) => m.compose(p.obj.position, p.obj.quaternion, p.obj.scale), (x, z) => placeGround(x, z), (m) => {
    m.decompose(_p, _q, _s);
    const n = spawnPickup(p.id, p.n, _p.x, _p.z);
    n.editId = `copia:loot:${p.id}:${p.n}:${clipId()}`;
    n.placed = true;
    const it = pickupItem(n);
    it.set(m);
    it.record();
    return it;
  }),
});
const axeItem = (): Item => ({
  kind: 'axe', name: 'Ascia del giocatore', r0: 0.7,
  note: 'Resta a terra finché il giocatore non la raccoglie con E. Prima di allora non può interagire col mondo, e la mappa la indica.',
  get: (m) => {
    const a = level.axe ?? { x: dbg.target.x, z: dbg.target.z, h: 0 };
    return m.compose(_p.set(a.x, surfaceY(a.x, a.z) + 0.04, a.z), _q.setFromAxisAngle(UP, a.h), _s.set(1, 1, 1));
  },
  set: (m) => { m.decompose(_p, _q, _s); moveAxe(_p.x, _p.z, new THREE.Euler().setFromQuaternion(_q, 'YXZ').y); },
  record: () => {},
  del: () => clearAxe(),
  gy: (x, z) => surfaceY(x, z) + 0.04,
  copy: () => {
    const c = shot('Ascia del giocatore', (m) => {
      const a = level.axe ?? { x: dbg.target.x, z: dbg.target.z, h: 0 };
      return m.compose(_p.set(a.x, surfaceY(a.x, a.z) + 0.04, a.z), _q.setFromAxisAngle(UP, a.h), _s.set(1, 1, 1));
    }, (x, z) => surfaceY(x, z) + 0.04, () => null);
    c.deny = 'C\'è una sola ascia: spostala, non se ne fa una seconda.';
    return c;
  },
});
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const stumpItem = (i: number): Item => ({
  kind: 'stump', name: 'Ceppo', r0: 0.9, note: 'I ceppi nascono giocando: li sposti solo per questa sessione, non vanno nel file.',
  get: (m) => { stumpMesh.getMatrixAt(i, m); return m; },
  set: (m) => { stumpMesh.setMatrixAt(i, m); stumpMesh.instanceMatrix.needsUpdate = true; },
  record: () => {}, del: () => { stumpMesh.setMatrixAt(i, ZERO); stumpMesh.instanceMatrix.needsUpdate = true; }, gy: (x, z) => heightAt(x, z) - 0.1,
  copy: () => shot('Ceppo', (m) => { stumpMesh.getMatrixAt(i, m); return m; }, (x, z) => heightAt(x, z) - 0.1, (m) => {
    if (stumpMesh.count >= stumpMesh.instanceMatrix.count) return null;
    const n = stumpMesh.count++;
    stumpMesh.setMatrixAt(n, m); stumpMesh.instanceMatrix.needsUpdate = true; stumpMesh.computeBoundingSphere();
    return stumpItem(n);
  }),
});
const allLayers = () => [...layers.rocks, ...layers.plants];
const rockBase = new Map<string, { r: number; s: number }>();
function instSet(li: number, c: Chunked, k: string, i: number, m: THREE.Matrix4) {
  const im = c.meshes.get(k); if (!im) return;
  im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
  const key = `${li}|${k}|${i}`;
  const col = layers.rockColAt.get(key);
  if (col) {
    m.decompose(_p, _q, _s);
    let b = rockBase.get(key);
    if (!b) { const o = c.buckets.get(k)![i].elements; b = { r: col.r, s: Math.hypot(o[0], o[1], o[2]) || 1 }; rockBase.set(key, b); }
    col.active = false;
    const nc = addCircle(_p.x, _p.z, b.r * _s.x / b.s, 'rock'); nc.active = !level.clear.rocks;
    layers.rockColAt.set(key, nc);
    const ix = layers.rockCols.indexOf(col); if (ix >= 0) layers.rockCols[ix] = nc;
  }
}
function instHide(li: number, c: Chunked, k: string, i: number) {
  instSet(li, c, k, i, ZERO);
  const col = layers.rockColAt.get(`${li}|${k}|${i}`); if (col) col.active = false;
}
/** copies of rocks, bushes and grass: the mesh slot they were grown into */
const propAdded = new Map<string, PropAdd>();
function chunkGrow(c: Chunked, m: THREE.Matrix4): { k: string; i: number } | null {
  const srcMesh = c.meshes.values().next().value as THREE.InstancedMesh | undefined;
  if (!srcMesh) return null;
  const pos = new THREE.Vector3().setFromMatrixPosition(m);
  const dk = Math.floor(pos.x / c.ch) + ',' + Math.floor(pos.z / c.ch);
  let im = c.meshes.get(dk);
  if (!im) {
    im = new THREE.InstancedMesh(c.geo, c.mat, 8);
    im.count = 0;
    im.castShadow = srcMesh.castShadow;
    im.receiveShadow = true;
    im.frustumCulled = srcMesh.frustumCulled;
    im.customDepthMaterial = srcMesh.customDepthMaterial;
    im.onBeforeShadow = srcMesh.onBeforeShadow;
    srcMesh.parent?.add(im);
    c.meshes.set(dk, im);
    if (!c.buckets.has(dk)) c.buckets.set(dk, []);
    if (c.lod) {
      const lo = new THREE.InstancedMesh(c.lod, c.mat, 8);
      lo.instanceMatrix = im.instanceMatrix;
      lo.count = 0;
      lo.castShadow = im.castShadow;
      lo.receiveShadow = true;
      lo.frustumCulled = im.frustumCulled;
      lo.visible = false;
      lo.customDepthMaterial = srcMesh.customDepthMaterial;
      lo.onBeforeShadow = srcMesh.onBeforeShadow;
      srcMesh.parent?.add(lo);
      const [ix, iz] = dk.split(',').map(Number);
      c.lodMeshes.push({ hi: im, lo, cx: (ix + 0.5) * c.ch, cz: (iz + 0.5) * c.ch });
    }
  }
  if (im.count >= im.instanceMatrix.count) {
    const n = im.count;
    const neu = new THREE.InstancedMesh(im.geometry, im.material, n + 8);
    const tmp = new THREE.Matrix4();
    for (let j = 0; j < n; j++) { im.getMatrixAt(j, tmp); neu.setMatrixAt(j, tmp); }
    neu.count = n;
    neu.castShadow = im.castShadow;
    neu.receiveShadow = im.receiveShadow;
    neu.frustumCulled = im.frustumCulled;
    neu.customDepthMaterial = im.customDepthMaterial;
    neu.onBeforeShadow = im.onBeforeShadow;
    im.parent?.add(neu);
    im.removeFromParent();
    c.meshes.set(dk, neu);
    for (const e of c.lodMeshes) if (e.hi === im) { e.hi = neu; e.lo.instanceMatrix = neu.instanceMatrix; e.lo.count = n; }
    im = neu;
  }
  const i = im.count;
  im.setMatrixAt(i, m);
  im.count = i + 1;
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  for (const e of c.lodMeshes) if (e.hi === im) { e.lo.count = im.count; e.lo.computeBoundingSphere(); }
  let b = c.buckets.get(dk);
  if (!b) c.buckets.set(dk, (b = []));
  b[i] = m.clone();
  return { k: dk, i };
}
function stampRock(li: number, k: string, i: number, m: THREE.Matrix4) {
  if (li >= 3) return;
  const e = m.elements;
  const p = new THREE.Vector3(e[12], e[13], e[14]);
  const sc = Math.hypot(e[0], e[1], e[2]) || 1;
  const key = `${li}|${k}|${i}`;
  const prev = layers.rockColAt.get(key);
  if (prev) prev.active = false;
  const nc = addCircle(p.x, p.z, Math.max(0.15, sc * 0.85), 'rock');
  nc.active = !level.clear.rocks;
  layers.rockColAt.set(key, nc);
  const ix = prev ? layers.rockCols.indexOf(prev) : -1;
  if (ix >= 0) layers.rockCols[ix] = nc; else layers.rockCols.push(nc);
}
function instItem(li: number, k: string, i: number): Item {
  const c = allLayers()[li];
  const kind: Item['kind'] = li < 3 ? 'rock' : li === 3 ? 'bush' : 'grass';
  const o = c.buckets.get(k)![i];
  const oy = o.elements[13], ox = o.elements[12], oz = o.elements[14];
  const off = oy - placeGround(ox, oz);
  const addedKey = `${li}|${k}|${i}`;
  return {
    kind, name: kind === 'rock' ? 'Roccia' : kind === 'bush' ? 'Cespuglio' : 'Ciuffo d\'erba', r0: kind === 'rock' ? 1.2 : kind === 'bush' ? 1.0 : 0.7,
    get: (m) => { c.meshes.get(k)!.getMatrixAt(i, m); return m; },
    set: (m) => instSet(li, c, k, i, m),
    record: () => {
      c.meshes.get(k)!.getMatrixAt(i, _m).decompose(_p, _q, _s);
      const add = propAdded.get(addedKey);
      if (add) { add.p = arr(_p); add.q = arr(_q); add.s = arr(_s); delete add.del; return; }
      let e = level.props.edits.find((x) => x.l === li && x.k === k && x.i === i);
      if (!e) { e = { l: li, k, i, ox: +ox.toFixed(3), oz: +oz.toFixed(3) }; level.props.edits.push(e); }
      e.p = arr(_p); e.q = arr(_q); e.s = arr(_s); delete e.del;
    },
    del: () => {
      instHide(li, c, k, i);
      const add = propAdded.get(addedKey);
      if (add) { add.del = true; return; }
      let e = level.props.edits.find((x) => x.l === li && x.k === k && x.i === i);
      if (!e) { e = { l: li, k, i, ox: +ox.toFixed(3), oz: +oz.toFixed(3) }; level.props.edits.push(e); }
      e.del = true; delete e.p; delete e.q; delete e.s;
    },
    gy: (x, z) => placeGround(x, z) + off,
    copy: () => shot(kind === 'rock' ? 'Roccia' : kind === 'bush' ? 'Cespuglio' : 'Ciuffo d\'erba', (m) => { c.meshes.get(k)!.getMatrixAt(i, m); return m; }, (x, z) => placeGround(x, z) + off, (m) => {
      const ref = chunkGrow(c, m);
      if (!ref) return null;
      m.decompose(_p, _q, _s);
      const rec: PropAdd = { l: li, p: arr(_p), q: arr(_q), s: arr(_s) };
      if (!level.props.added) level.props.added = [];
      level.props.added.push(rec);
      propAdded.set(`${li}|${ref.k}|${ref.i}`, rec);
      stampRock(li, ref.k, ref.i, m);
      return instItem(li, ref.k, ref.i);
    }),
  };
}
/** rocks, bushes and grass the creator moved or removed */
function applyProps() {
  const L = allLayers();
  for (const e of level.props.edits) {
    const c = L[e.l]; const b = c?.buckets.get(e.k)?.[e.i];
    if (!b || !c.meshes.get(e.k) || Math.hypot(b.elements[12] - e.ox, b.elements[14] - e.oz) > 0.75) continue; // map changed: skip stale edit
    if (e.del) { instHide(e.l, c, e.k, e.i); continue; }
    b.decompose(_p, _q, _s);
    if (e.p) _p.fromArray(e.p);
    if (e.q) _q.fromArray(e.q);
    if (e.s) _s.fromArray(e.s);
    instSet(e.l, c, e.k, e.i, new THREE.Matrix4().compose(_p, _q, _s));
  }
  if (!level.props.added) level.props.added = [];
  for (const a of level.props.added) {
    if (a.del || !a.p || !a.q || !a.s) continue;
    const c = L[a.l]; if (!c) continue;
    const m = new THREE.Matrix4().compose(new THREE.Vector3().fromArray(a.p), new THREE.Quaternion().fromArray(a.q), new THREE.Vector3().fromArray(a.s));
    const ref = chunkGrow(c, m);
    if (!ref) continue;
    propAdded.set(`${a.l}|${ref.k}|${ref.i}`, a);
    stampRock(a.l, ref.k, ref.i, m);
  }
}

function cloneMat(m: THREE.Material) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  return c;
}
/** a house, tent or other generated site, copied as it stands. Crates inside follow the copy until moved alone. */
function spawnSiteCopy(src: MapSite, m: THREE.Matrix4, id?: string, save = true): Item | null {
  const obj = src.obj.clone(true);
  obj.visible = true;
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map((x) => cloneMat(x)) : cloneMat(mesh.material);
  });
  m.decompose(obj.position, obj.quaternion, obj.scale);
  (src.obj.parent ?? G.scene).add(obj);
  const nid = id ?? ('sito:' + clipId());
  const ns: MapSite = {
    id: nid, name: src.name.endsWith(' copia') ? src.name : src.name + ' copia', obj,
    cols: [], boxes: [],
    floor: src.floor ? { minX: src.floor.minX, maxX: src.floor.maxX, minZ: src.floor.minZ, maxZ: src.floor.maxZ } : undefined,
  };
  sites.push(ns);
  for (const col of src.cols) ns.cols.push({ c: addCircle(0, 0, col.r0), lx: col.lx, lz: col.lz, r0: col.r0 });
  for (const bx of src.boxes) ns.boxes.push({ b: addBox(0, 0, bx.hw * 2, bx.hd * 2), lx: bx.lx, lz: bx.lz, hw: bx.hw, hd: bx.hd });
  syncSite(ns);
  if (save) {
    let e = level.sites.find((x) => x.id === nid);
    if (!e) { e = { id: nid, from: src.id }; level.sites.push(e); }
    e.from = src.id; delete e.del;
    e.p = arr(obj.position); e.q = arr(obj.quaternion); e.s = arr(obj.scale);
    const inv = src.obj.quaternion.clone().invert();
    const srcYaw = new THREE.Euler().setFromQuaternion(src.obj.quaternion, 'YXZ').y;
    const born: { c: Container; sc: THREE.Vector3 }[] = [];
    for (const c of [...containers]) {
      if (c.siteId !== src.id || c.state !== 'ground') continue;
      if (c.editId && level.fixtures?.some((x) => x.id === c.editId && x.del)) continue;
      const n = spawnContainer(c.name, obj.position.x, obj.position.z, 0);
      n.grid.items = c.grid.items.map((s) => ({ ...s, uid: newUid() }));
      n.loose = c.loose;
      n.editId = `copia:cassa:${c.name}:${clipId()}`;
      n.siteId = nid;
      const local = c.obj.position.clone().sub(src.obj.position).applyQuaternion(inv);
      local.divide(src.obj.scale);
      n.local = local;
      n.localRot = new THREE.Euler().setFromQuaternion(c.obj.quaternion, 'YXZ').y - srcYaw;
      born.push({ c: n, sc: c.obj.scale.clone() });
    }
    followSite(nid);
    for (const { c, sc } of born) {
      c.obj.scale.copy(sc);
      if (c.col) moveCircle(c.col, c.obj.position.x, c.obj.position.z, 0.45 * Math.max(Math.abs(sc.x), Math.abs(sc.z)));
    }
  }
  return siteItem(ns);
}
/** after the world is built: sites the editor pasted come back with Salva il mondo */
export function restoreCopiedSites() {
  for (const e of level.sites) {
    if (!e.from || e.del || sites.some((s) => s.id === e.id)) continue;
    const src = sites.find((s) => s.id === e.from);
    if (!src) continue;
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
    if (e.p) p.fromArray(e.p);
    if (e.q) q.fromArray(e.q);
    if (e.s) s.fromArray(e.s);
    spawnSiteCopy(src, new THREE.Matrix4().compose(p, q, s), e.id, false);
  }
}

// ---------------------------------------------------------------- debug state
export const dbg = {
  on: false,
  target: new THREE.Vector3(), yaw: Math.PI / 4, pitch: THREE.MathUtils.degToRad(56), dist: 30,
  hour: 12,
};
let tc: TransformControls;
let proxy: THREE.Object3D;
let ring: THREE.Mesh;
let sel: Item | null = null;
let root: HTMLDivElement;
let dirty = false;
let savedWeather: string | null = null;
let savedHour = 12;
let camera: THREE.PerspectiveCamera, dom: HTMLCanvasElement;
const $ = (h: string) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstElementChild as HTMLElement; };

export function initEditor(scene: THREE.Scene, cam: THREE.PerspectiveCamera, canvas: HTMLCanvasElement) {
  camera = cam; dom = canvas;
  proxy = new THREE.Object3D(); scene.add(proxy);
  tc = new TransformControls(cam, canvas);
  tc.setSize(0.9);
  tc.addEventListener('objectChange', () => {
    const obj = tc.object;
    if (bedOn && bedGhost && obj === bedGhost) { onBedMoved(); return; }
    if (vehicleEditing && obj === car.obj) { onVehicleMoved(); return; }
    if (applyHutGizmo(obj)) { markDirty(); fillHutTf(); return; }
    if (packGizmo && P.pack && obj === P.pack) { onPackMoved(); return; }
    const w = fitWeapon();
    // a crate (or anything else on the map) is the proxy. Never treat the player body as the weapon.
    if (rifleGizmo && obj && obj !== proxy && obj !== P.obj && (obj === w || armPick)) { onRifleMoved(); return; }
    if (!sel || obj !== proxy) return;
    proxy.updateMatrix(); sel.set(proxy.matrix.clone()); sel.record(); markDirty(); fillSel();
  });
  tc.addEventListener('dragging-changed', (e) => { if (!(e as unknown as { value: boolean }).value) { flushBounds(); sel?.done?.(); if (mainTab === 'baracca') renderHutPanel(); if (rifleEditorClip() === 'Colpo2') syncColpoRow(); if (mainTab === 'studio') commitStudioBone(); } });
  const helper = tc.getHelper(); helper.visible = false; scene.add(helper);
  // The drag plane is 100 km wide and only hidden via material.visible. The AO
  // pass swaps in its own material, so that plane was blacking out part of the view
  // as soon as a placed object got the gizmo.
  helper.traverse((o) => { o.userData.noAO = true; });
  ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffd84a, fog: false, depthTest: false, transparent: true }));
  ring.rotation.x = Math.PI / 2; ring.visible = false; ring.renderOrder = 9; scene.add(ring);
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 3), 3));
  cursor = new THREE.LineLoop(cg, new THREE.LineBasicMaterial({ color: 0xffd84a, depthTest: false, transparent: true, fog: false }));
  cursor.visible = false; cursor.renderOrder = 10; cursor.frustumCulled = false; scene.add(cursor);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24 * 3), 3));
  rampGuide = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xe7f6c8, depthTest: false, transparent: true, fog: false }));
  rampGuide.visible = false; rampGuide.renderOrder = 11; rampGuide.frustumCulled = false; scene.add(rampGuide);
  onRoadsChanged(() => repaintMinimap());
  onSculptChanged(() => { repaintMinimap(); refreshNavGround(); });
  mountNav(scene);
  ensurePatrolGfx(scene);
  buildUI();
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  canvas.addEventListener('wheel', (e) => {
    if (!dbg.on) return;
    if (mainTab === 'camera') {
      level.cam.dist = THREE.MathUtils.clamp(level.cam.dist * (e.deltaY > 0 ? 1.06 : 0.94), 8, 70);
      fillGameCam(); markDirty();
      return;
    }
    const min = mainTab === 'pack' || mainTab === 'rifle' || mainTab === 'axe' || mainTab === 'bow' || mainTab === 'enemy' ? 1.5 : mainTab === 'vehicle' ? 4 : 6;
    dbg.dist = THREE.MathUtils.clamp(dbg.dist * (e.deltaY > 0 ? 1.12 : 0.89), min, 900);
  }, { passive: true });
  if (sessionStorage.getItem('valanga_dbg_reopen')) { sessionStorage.removeItem('valanga_dbg_reopen'); setTimeout(() => toggle(true), 300); }
}
let camTargetRef: THREE.Vector3 | null = null;
export function setCamTargetRef(v: THREE.Vector3) { camTargetRef = v; }
export function toggle(force?: boolean) {
  const on = force ?? !dbg.on;
  if (on === dbg.on) return;
  dbg.on = on;
  setGateEditor(on);
  setShelterEditor(on);
  setCoverEditor(on);
  setNavEditor(on && mainTab === 'nav');
  showHelpers(on);
  document.body.classList.toggle('dbg-on', on);
  root.style.display = on ? 'flex' : 'none';
  if (!on) placingStop = false;
  syncPatrolGfx();
  setHudEditing(on && mainTab === 'ui');
  tc.getHelper().visible = on && !!sel;
  ring.visible = on && !!sel;
  inp.keys.clear(); inp.edges.clear();
  if (on) {
    if (P.inCar) exitCar();
    capturePlayer();
    movedCrates.clear();
    if (camTargetRef) dbg.target.copy(camTargetRef);
    dbg.hour = G.hour; savedHour = G.hour;
    savedWeather = JSON.stringify(G.weather);
    (root.querySelector('#dz-hour') as HTMLInputElement).value = String(dbg.hour);
    refreshLight();
    if (mainTab === 'pack') enterPackEdit();
    else if (mainTab === 'rifle' || mainTab === 'axe' || mainTab === 'bow' || mainTab === 'enemy') enterRifleEdit();
    else if (mainTab === 'vehicle') enterVehicleEdit();
    else if (mainTab === 'baracca') enterHutTab();
    else if (mainTab === 'studio') enterStudio();
    renderWorldList();
    if (isTestDrive()) status('Prova ancora attiva: chiudi l\'editor e premi E per risalire. Fine prova la annulla.');
  } else {
    camera.far = 700; camera.updateProjectionMatrix();
    if (cursor) cursor.visible = false;
    G.hour = savedHour;
    if (savedWeather) Object.assign(G.weather, JSON.parse(savedWeather));
    leavePackEdit();
    leaveRifleEdit();
    leaveVehicleEdit();
    leaveHutTab();
    leaveStudio();
    setEditorInterior(false);
    const ib = root.querySelector('#dz-int') as HTMLButtonElement | null;
    if (ib) ib.classList.remove('on');
    select(null);
    keys.clear();
    restorePlayer();
    freePlayerFromMovedCrates();
    if (camTargetRef) camTargetRef.set(P.pos.x, P.pos.y + 1, P.pos.z);
    playerPin = null;
  }
}
function markDirty() { dirty = true; status(''); }

let playerPin: { x: number; y: number; z: number; h: number } | null = null;
function capturePlayer() {
  playerPin = { x: P.pos.x, y: P.pos.y, z: P.pos.z, h: P.heading };
}
/** editor camera and gizmos never move the body. Only the spawn button changes where a new game starts. */
function restorePlayer() {
  if (!playerPin || !P.obj) return;
  P.pos.set(playerPin.x, playerPin.y, playerPin.z);
  P.heading = playerPin.h;
  P.speed = 0;
  if (P.ice) P.ice.set(0, 0);
  P.turnV = 0;
  P.lungeT = 0;
  if (P.model && P.model.parent && P.model.parent !== P.obj) P.obj.attach(P.model);
  if (G.scene && P.obj.parent && P.obj.parent !== G.scene) G.scene.attach(P.obj);
  P.obj.position.copy(P.pos);
  P.obj.rotation.set(0, playerPin.h, 0);
  P.obj.updateMatrixWorld(true);
}
function freePlayerFromMovedCrates() {
  for (let pass = 0; pass < 4; pass++) {
    let hit = false;
    for (const c of movedCrates) {
      if (c.state !== 'ground' || !c.col?.active) continue;
      const dx = P.pos.x - c.col.x, dz = P.pos.z - c.col.z;
      const reach = 0.36 + c.col.r;
      const d = Math.hypot(dx, dz);
      if (d >= reach) continue;
      hit = true;
      const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0;
      P.pos.x = c.col.x + nx * (reach + 0.05);
      P.pos.z = c.col.z + nz * (reach + 0.05);
    }
    if (!hit) break;
  }
  if (playerPin) { playerPin.x = P.pos.x; playerPin.z = P.pos.z; }
  P.obj.position.copy(P.pos);
}

// ---------------------------------------------------------------- input
const keys = new Set<string>();
function typing(e: Event) { const t = e.target as HTMLElement; return t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA'); }
/** placing objects: map, models, buildings, entities. Not paint tools, light, or gear. */
function mapPlace() {
  return mainTab === 'map' || mainTab === 'models' || mainTab === 'buildings' || mainTab === 'ents' || mainTab === 'gates' || mainTab === 'shelter' || mainTab === 'cover';
}
let clip: PlaceClip | null = null;
let lastPaste: THREE.Matrix4 | null = null;
function offsetMatrix(base: THREE.Matrix4, gy: (x: number, z: number) => number, step: number) {
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  base.decompose(p, q, s);
  const above = p.y - gy(p.x, p.z);
  p.x += Math.cos(dbg.yaw) * step;
  p.z += -Math.sin(dbg.yaw) * step;
  p.y = gy(p.x, p.z) + above;
  return new THREE.Matrix4().compose(p, q, s);
}
function poseStep(it: Item, m: THREE.Matrix4) {
  const s = new THREE.Vector3();
  m.decompose(new THREE.Vector3(), new THREE.Quaternion(), s);
  const wide = Math.max(Math.abs(s.x), Math.abs(s.z), 0.25);
  let span = it.r0 * wide;
  const f = it.site?.floor;
  if (f) span = Math.max(span, Math.max(Math.abs(f.maxX - f.minX), Math.abs(f.maxZ - f.minZ)) * wide);
  if (it.ent?.k === 'house') span = Math.max(span, 12 * wide);
  if (it.model) span = Math.max(span, Math.max(it.model.size.x, it.model.size.z) * wide);
  if (it.kind === 'wall') span = Math.max(span, Math.abs(s.x));
  return span > 3 ? span + 1.4 : Math.max(2.6, span * 1.5 + 0.6);
}
async function spawnClip(c: PlaceClip, base: THREE.Matrix4) {
  if (c.deny) { status(c.deny, true); return; }
  const out = offsetMatrix(base, c.gy, c.step);
  const made = await Promise.resolve(c.spawn(out));
  if (!made) { status('Questo oggetto non si può copiare.', true); return; }
  select(made);
  made.record();
  markDirty();
  if (made.ent) renderEntList();
  if (made.kind === 'wall') { if (made.wall?.deck) renderDeckList(); else renderWallList(); }
  renderWorldList();
  status(`Incollato: ${made.name}`);
  return out;
}
function copySel() {
  if (!sel) { status('Scegli un oggetto, poi Ctrl+C.', true); return; }
  clip = sel.copy();
  clip.step = poseStep(sel, clip.matrix);
  lastPaste = null;
  status(clip.deny ? clip.deny : `Copiato: ${clip.name}. Ctrl+V incolla una copia.`);
}
function onKey(e: KeyboardEvent) {
  if (e.code === 'F9' || (e.code === 'KeyD' && e.ctrlKey && e.shiftKey)) {
    if (G.mode === 'title') return;
    e.preventDefault(); e.stopPropagation(); toggle(); return;
  }
  if (!dbg.on) return;
  if (typing(e)) { e.stopPropagation(); return; }
  e.stopPropagation(); // the game does not see keys while editing
  if (e.code === 'Escape') { if (sel) select(null); else toggle(false); return; }
  if (roadMode() && e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) { if (sculptMode() ? (snowTool ? undoSnow() : caveTool ? undoCave() : rampTool ? undoRamp() : undoSculpt()) : grassMode() ? undoGrass() : undoRoad()) markDirty(); return; }
  if (mapPlace() && (e.ctrlKey || e.metaKey) && !e.altKey && (e.code === 'KeyC' || e.code === 'KeyV')) {
    e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'KeyC') copySel();
    else if (!clip) status('Niente da incollare. Prima Ctrl+C su un oggetto.', true);
    else void spawnClip(clip, lastPaste ?? clip.matrix).then((out) => { if (out) lastPaste = out; });
    return;
  }
  if (mapPlace() && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyE' || e.code === 'KeyR')) {
    e.preventDefault();
    setMode(e.code === 'KeyE' ? 'translate' : 'rotate');
    return;
  }
  if (e.code === 'Digit1') setMode('translate');
  else if (e.code === 'Digit2') setMode('rotate');
  else if (e.code === 'Digit3') setMode('scale');
  else if ((e.code === 'Delete' || e.code === 'Backspace') && sel) delSel();
  else if (e.code === 'KeyF' && sel) focusSel();
  if (mainTab === 'baracca' && (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3')) renderHutPanel();
  keys.add(e.code);
}
let down: { x: number; y: number; b: number; moved: boolean; gizmo: boolean; paint?: boolean; ramp?: boolean; nav?: boolean } | null = null;
// ---- road brush
let mainTab = 'map';
let packGizmo = false;
let rifleGizmo = false;
let vehicleEditing = false;
let bedOn = false;
let bedKind: 'logs' | 'crates' = 'logs';
let bedIndex = 0;
const bedGhosts: THREE.Object3D[] = [];
let bedGhost: THREE.Object3D | null = null;
const road = { tool: 'draw' as 'draw' | 'erase', t: 1, w: 5, g: true, sh: 0, a: 1 };
let cursor: THREE.LineLoop;
let rampGuide: THREE.Line | null = null;
const _ray = new THREE.Raycaster();
/** where the mouse points on the ground (walks the ray over the height field) */
function rayGround(cx: number, cy: number, top: (x: number, z: number) => number, stepMax = 6): THREE.Vector3 | null {
  const r = dom.getBoundingClientRect();
  _ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
  const o = _ray.ray.origin, d = _ray.ray.direction;
  let prev = 0, step = 0.8;
  for (let t = 0; t < 4000; t += step) {
    const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
    if (y < top(x, z)) {
      let a = prev, b = t;
      for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (o.y + d.y * m < top(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; }
      return new THREE.Vector3(o.x + d.x * b, 0, o.z + d.z * b);
    }
    prev = t; step = Math.min(stepMax, 0.8 + t * 0.002);
  }
  return null;
}
function groundAt(cx: number, cy: number) { return rayGround(cx, cy, heightAt); }
/** aim at the snow you see, not at the ground buried under a tall pile */
function snowAt(cx: number, cy: number) { return rayGround(cx, cy, (x, z) => heightAt(x, z) + snowThick(x, z), 1.25); }
const roadMode = () => dbg.on && (mainTab === 'roads' || mainTab === 'sculpt' || mainTab === 'grass');
const sculptMode = () => dbg.on && mainTab === 'sculpt';
const grassMode = () => dbg.on && mainTab === 'grass';
const sc = { s: 0, r: 8, h: 6 };
const cv = { r: 3.5, d: 8 };
let caveTool = false;
const sn = { sh: 0, w: 2.5, h: 0.45, erase: false };
const gr = { r: 5, d: 0.55, sc: 1, erase: false };
const wallSz = { w: 8, h: 6 };
const gateSz = { w: 8, h: 4, d: 0.4 };
const deckSz = { w: 6, d: 6 };
let wallTool = false;
let deckTool = false;
let snowTool = false;
let rampTool = false;
let rampA: { x: number; z: number } | null = null;
const rp = { w: 4.5, bank: 4, snap: true };
const nv = { v: 1, r: 4 };
function brushR() { return road.tool === 'erase' ? Math.max(2, road.w * 0.6) : road.w / 2; }
function refreshNavStat() {
  const el = root?.querySelector('#dz-nvstat');
  if (!el) return;
  const c = navCounts();
  el.textContent = c.n
    ? `Celle dipinte: ${c.n} · verde ${c.g} · rosso ${c.r} · no fauna ${c.f} · no predoni ${c.p}`
    : 'Maschera vuota: lupi, predoni e animali si muovono come prima.';
}
function moveCursor(cx: number, cy: number, shift = false) {
  if (!cursor) return;
  if (rampGuide) rampGuide.visible = false;
  if (mainTab === 'nav') {
    const g = groundAt(cx, cy);
    cursor.visible = !!g;
    if (!g) return;
    const pos = cursor.geometry.attributes.position as THREE.BufferAttribute;
    const R = Math.max(0.5, nv.r);
    const col = nv.v === 1 ? 0x34d056 : nv.v === 8 ? 0xd6302a : nv.v === 2 ? 0xe8a42a : nv.v === 4 ? 0x408ae8 : 0xffffff;
    for (let i = 0; i < pos.count; i++) {
      const a = (i / pos.count) * Math.PI * 2;
      const x = g.x + Math.cos(a) * R, z = g.z + Math.sin(a) * R;
      pos.setXYZ(i, x, heightAt(x, z) + 0.32, z);
    }
    pos.needsUpdate = true; cursor.geometry.computeBoundingSphere();
    (cursor.material as THREE.LineBasicMaterial).color.set(col);
    return;
  }
  if (sculptMode() && (wallTool || deckTool)) { cursor.visible = false; return; }
  const g = (sculptMode() && snowTool) ? snowAt(cx, cy) : (roadMode() ? groundAt(cx, cy) : null);
  cursor.visible = !!g;
  if (!g) return;
  const pos = cursor.geometry.attributes.position as THREE.BufferAttribute;
  if (sculptMode() && rampTool && !caveTool) {
    const warn = root?.querySelector('#dz-rampwarn') as HTMLElement | null;
    if (!rampA) {
      const R = rp.w * 0.5;
      for (let i = 0; i < pos.count; i++) {
        const a = (i / pos.count) * Math.PI * 2;
        const x = g.x + Math.cos(a) * R, z = g.z + Math.sin(a) * R;
        pos.setXYZ(i, x, heightAt(x, z) + 0.35, z);
      }
      if (warn) warn.textContent = 'Clicca il punto A, poi il punto B. Oppure trascina.';
    } else {
      const gA = heightAt(rampA.x, rampA.z), gB = heightAt(g.x, g.z);
      const ya = rp.snap ? gA : gA + sc.h, yb = rp.snap ? gA + sc.h : gB + sc.h;
      const chord = rampTooSteep(rampA.x, rampA.z, g.x, g.z, ya, yb);
      const mouth = rampBlendSteep(ya - gA, rp.bank, sc.s !== 2) || rampBlendSteep(yb - gB, rp.bank, sc.s !== 2);
      const steep = chord || mouth;
      const dx = g.x - rampA.x, dz = g.z - rampA.z, L = Math.hypot(dx, dz) || 1;
      rampOutline(rampA.x, rampA.z, g.x, g.z, rp.w, rp.bank, pos.count, (i, x, z) => {
        const t = Math.min(1, Math.max(0, ((x - rampA!.x) * dx + (z - rampA!.z) * dz) / (L * L)));
        const k = t * t * (3 - 2 * t);
        pos.setXYZ(i, x, ya + (yb - ya) * k + 0.35, z);
      });
      if (rampGuide) {
        const gp = rampGuide.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < gp.count; i++) {
          const t = i / (gp.count - 1);
          const k = t * t * (3 - 2 * t);
          gp.setXYZ(i, rampA.x + dx * t, ya + (yb - ya) * k + 0.55, rampA.z + dz * t);
        }
        gp.needsUpdate = true; rampGuide.geometry.computeBoundingSphere();
        (rampGuide.material as THREE.LineBasicMaterial).color.set(steep ? 0xff6a1a : 0xe7f6c8);
        rampGuide.visible = true;
      }
      if (warn) warn.textContent = chord
        ? 'Troppo ripida: al centro supera i 38°. Allunga il tratto o abbassa il dislivello.'
        : mouth
          ? 'Gli imbocchi superano i 38°. Allarga la scarpata, o avvicina la quota al suolo.'
          : '';
      (cursor.material as THREE.LineBasicMaterial).color.set(steep ? 0xff6a1a : 0xb7d98a);
      pos.needsUpdate = true; cursor.geometry.computeBoundingSphere();
      return;
    }
    pos.needsUpdate = true; cursor.geometry.computeBoundingSphere();
    (cursor.material as THREE.LineBasicMaterial).color.set(0xb7d98a);
    return;
  }
  if (sculptMode() && snowTool) {
    const live = snowStrokeNow();
    const erase = sn.erase || shift || !!live?.e;
    snowOutline(sn.sh, sn.w, g.x, g.z, pos.count, (i, x, z) => pos.setXYZ(i, x, heightAt(x, z) + snowThick(x, z) + 0.16, z), live ?? undefined);
    pos.needsUpdate = true; cursor.geometry.computeBoundingSphere();
    (cursor.material as THREE.LineBasicMaterial).color.set(erase ? 0xff6644 : 0xd7e8ff);
    return;
  }
  if (sculptMode() && caveTool) {
    const face = caveFace(g.x, g.z);
    const R = cv.r;
    if (!face) {
      for (let i = 0; i < pos.count; i++) {
        const a = (i / pos.count) * Math.PI * 2;
        pos.setXYZ(i, g.x + Math.cos(a) * R, heightAt(g.x + Math.cos(a) * R, g.z + Math.sin(a) * R) + 0.25, g.z + Math.sin(a) * R);
      }
      (cursor.material as THREE.LineBasicMaterial).color.set(0xff4455);
    } else {
      const sx = -face.iz, sz = face.ix;
      for (let i = 0; i < pos.count; i++) {
        const a = (i / pos.count) * Math.PI * 2;
        const c = Math.cos(a), s = Math.sin(a);
        pos.setXYZ(i, face.x + face.nx * 0.18 + sx * c * R, face.y + s * R, face.z + face.nz * 0.18 + sz * c * R);
      }
      (cursor.material as THREE.LineBasicMaterial).color.set(0xe8a060);
    }
    pos.needsUpdate = true; cursor.geometry.computeBoundingSphere();
    return;
  }
  if (sculptMode()) {
    brushOutline(sc.s, sc.r, dbg.yaw, g.x, g.z, pos.count, (i, x, z) => pos.setXYZ(i, x, heightAt(x, z) + 0.3, z));
    pos.needsUpdate = true; cursor.geometry.computeBoundingSphere();
    (cursor.material as THREE.LineBasicMaterial).color.set(sc.h >= 0 ? 0xffb050 : 0x55c8ff);
    return;
  }
  const R = grassMode() ? gr.r : brushR();
  if (mainTab === 'roads') {
    roadOutline(road.sh, road.tool === 'erase' ? brushR() * 2 : road.w, dbg.yaw, g.x, g.z, pos.count, (i, x, z) => pos.setXYZ(i, x, heightAt(x, z) + 0.25, z));
    pos.needsUpdate = true; cursor.geometry.computeBoundingSphere();
    (cursor.material as THREE.LineBasicMaterial).color.set(road.tool === 'erase' ? 0xff6655 : 0xffd84a);
    return;
  }
  for (let i = 0; i < pos.count; i++) {
    const a = (i / pos.count) * Math.PI * 2, x = g.x + Math.cos(a) * R, z = g.z + Math.sin(a) * R;
    pos.setXYZ(i, x, heightAt(x, z) + 0.25, z);
  }
  pos.needsUpdate = true; cursor.geometry.computeBoundingSphere();
  (cursor.material as THREE.LineBasicMaterial).color.set(grassMode() ? (gr.erase ? 0xff6655 : 0xd7c07a) : road.tool === 'erase' ? 0xff6655 : 0xffd84a);
}
function paintAt(cx: number, cy: number, first: boolean, shift = false) {
  const g = (sculptMode() && snowTool) ? snowAt(cx, cy) : groundAt(cx, cy); if (!g) return;
  if (grassMode()) { if (first) beginGrass(g.x, g.z, gr.r, gr.d, gr.sc, gr.erase); else extendGrass(g.x, g.z); markDirty(); return; }
  if (sculptMode() && snowTool) {
    const erase = sn.erase || shift;
    const live = snowStrokeNow();
    if (live && live.e !== (erase ? 1 : 0)) { endSnow(); first = true; }
    if (!snowStrokeNow()) first = true;
    if (first) beginSnow(sn.sh, sn.w, sn.h, erase, g.x, g.z); else extendSnow(g.x, g.z);
    markDirty(); return;
  }
  if (sculptMode() && caveTool) {
    if (first) {
      if (!beginCave(g.x, g.z, cv.r, cv.d)) { status(caveCount() >= 128 ? 'Non entrano altre grotte.' : 'La grotta si appoggia solo alla facciata di una montagna fatta col pennello, o al fianco ripido di una rampa.', true); return; }
    } else extendCave(g.x, g.z, cv.r, cv.d);
    markDirty(); return;
  }
  if (sculptMode()) { if (first) beginSculpt(sc.s, sc.r, sc.h, dbg.yaw, g.x, g.z); else extendSculpt(g.x, g.z); markDirty(); return; }
  if (road.tool === 'erase') { if (eraseRoads(g.x, g.z, brushR())) markDirty(); return; }
  if (first) beginRoad(road.t, road.w, road.g, g.x, g.z, road.sh, road.a); else extendRoad(g.x, g.z);
  markDirty();
}
function onDown(e: PointerEvent) {
  if (!dbg.on) return;
  if (mainTab === 'nav' && e.button === 0) {
    down = { x: e.clientX, y: e.clientY, b: 0, moved: true, gizmo: false, paint: true, nav: true };
    const g = groundAt(e.clientX, e.clientY);
    if (g) paintNavDisc(g.x, g.z, nv.r, nv.v);
    return;
  }
  if (roadMode() && !(sculptMode() && (wallTool || deckTool)) && !(sculptMode() && rampTool && !caveTool) && e.button === 0 && (!e.shiftKey || (sculptMode() && snowTool))) {
    down = { x: e.clientX, y: e.clientY, b: 0, moved: true, gizmo: false, paint: true };
    paintAt(e.clientX, e.clientY, true, e.shiftKey);
    return;
  }
  if (sculptMode() && rampTool && !caveTool && e.button === 0) {
    const g = groundAt(e.clientX, e.clientY);
    down = { x: e.clientX, y: e.clientY, b: 0, moved: false, gizmo: false, ramp: true };
    if (!rampA && g) rampA = { x: g.x, z: g.z };
    return;
  }
  down = { x: e.clientX, y: e.clientY, b: e.button, moved: false, gizmo: e.button === 0 && tc.axis !== null && (!!sel || mainTab === 'pack' || mainTab === 'rifle' || mainTab === 'axe' || mainTab === 'bow' || mainTab === 'enemy' || mainTab === 'vehicle' || mainTab === 'baracca' || mainTab === 'studio') };
}
function onMove(e: PointerEvent) {
  if (dbg.on && e.target === dom) moveCursor(e.clientX, e.clientY, e.shiftKey);
  if (!dbg.on || !down || down.gizmo) return;
  if (down.paint) {
    if (down.nav) {
      const g = groundAt(e.clientX, e.clientY);
      if (g) paintNavDisc(g.x, g.z, nv.r, nv.v);
      return;
    }
    paintAt(e.clientX, e.clientY, false, e.shiftKey); return;
  }
  if (down.ramp) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  if (!down.moved && Math.hypot(dx, dy) < 4) return;
  down.moved = true;
  if (mainTab === 'camera') {
    if (down.b === 2 || e.shiftKey) {
      const c = level.cam;
      c.yaw = ((c.yaw - e.movementX * 0.28) % 360 + 360) % 360;
      c.pitch = THREE.MathUtils.clamp(c.pitch + e.movementY * 0.14, 12, 78);
      fillGameCam(); markDirty();
    }
    return;
  }
  if (down.b === 2 || e.shiftKey) {
    dbg.yaw -= e.movementX * 0.005;
    dbg.pitch = THREE.MathUtils.clamp(dbg.pitch + e.movementY * 0.004, mainTab === 'pack' || mainTab === 'rifle' || mainTab === 'axe' || mainTab === 'bow' || mainTab === 'enemy' ? -0.4 : mainTab === 'vehicle' ? 0.05 : 0.25, 1.5);
  } else {
    // drag the ground under the cursor
    const k = dbg.dist * 0.0016;
    const fx = -Math.sin(dbg.yaw), fz = -Math.cos(dbg.yaw), rx = Math.cos(dbg.yaw), rz = -Math.sin(dbg.yaw);
    dbg.target.x -= (rx * e.movementX - fx * e.movementY) * k;
    dbg.target.z -= (rz * e.movementX - fz * e.movementY) * k;
  }
}
function onUp(e: PointerEvent) {
  if (!dbg.on || !down) return;
  const d = down; down = null;
  if (d.ramp) {
    const g = groundAt(e.clientX, e.clientY);
    if (rampA && g && Math.hypot(g.x - rampA.x, g.z - rampA.z) > 1.2) {
      if (placeRamp(rampA.x, rampA.z, g.x, g.z, rp.w, rp.bank, sc.s, sc.h, rp.snap)) markDirty();
      rampA = null;
      const warn = root?.querySelector('#dz-rampwarn') as HTMLElement | null;
      if (warn) warn.textContent = '';
    }
    moveCursor(e.clientX, e.clientY);
    return;
  }
  if (d.paint) {
    if (d.nav) { commitNav(); refreshNavStat(); markDirty(); return; }
    if (sculptMode() && snowTool) endSnow();
    else if (sculptMode() && caveTool) endCave();
    else if (sculptMode()) endSculpt();
    else if (grassMode()) endGrass();
    else if (road.tool === 'draw') endRoad();
    return;
  }
  if (d.b === 2 && !d.moved && sculptMode() && rampTool && !caveTool && rampA) {
    rampA = null;
    if (rampGuide) rampGuide.visible = false;
    const warn = root?.querySelector('#dz-rampwarn') as HTMLElement | null;
    if (warn) warn.textContent = '';
    moveCursor(e.clientX, e.clientY);
    return;
  }
  if (d.gizmo || d.moved || d.b !== 0 || e.target !== dom) return;
  if (placingStop && sel?.ent?.k === 'enemy') {
    const g = groundAt(e.clientX, e.clientY);
    if (g) addPatrolStop(sel.ent, g.x, g.z);
    return;
  }
  if (mainTab === 'baracca') { pickHutAt(e.clientX, e.clientY); return; }
  if (mainTab === 'studio') { pickStudioBone(e.clientX, e.clientY); return; }
  if (mainTab === 'rifle' || mainTab === 'axe' || mainTab === 'bow' || mainTab === 'enemy') return;
  pick(e.clientX, e.clientY);
  if (mainTab === 'gates' && sel?.kind !== 'gate') {
    const g = groundAt(e.clientX, e.clientY);
    if (g) placeInvisible(g.x, g.z);
    return;
  }
  if (mainTab === 'shelter' && sel?.kind !== 'shelter') {
    const g = groundAt(e.clientX, e.clientY);
    if (g) placeShelter(g.x, g.z);
    return;
  }
  if (mainTab === 'cover' && sel?.kind !== 'cover') {
    const g = groundAt(e.clientX, e.clientY);
    if (g) placeCover(g.x, g.z);
    return;
  }
  if (sculptMode() && (wallTool || deckTool) && sel?.kind !== 'wall') {
    const g = groundAt(e.clientX, e.clientY);
    if (g) { select(null); if (deckTool) placeDeck(g.x, g.z); else placeRockWall(g.x, g.z); }
  }
}
const raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
/** click the real mesh: a house wall, a tent, a crate, not a stick through the middle */
function meshPick(cx: number, cy: number): { dist: number; mk: () => Item } | null {
  const rect = dom.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return null;
  _ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(_ndc, camera);
  raycaster.far = dbg.dist * 4 + 160;
  const roots: THREE.Object3D[] = [];
  const owner = new Map<THREE.Object3D, () => Item>();
  const add = (o: THREE.Object3D | undefined | null, mk: () => Item) => {
    if (!o || !o.visible) return;
    roots.push(o); owner.set(o, mk);
  };
  for (const s of sites) if (s.obj.visible) add(s.obj, () => siteItem(s));
  for (const c of containers) if (c.editId && c.state === 'ground' && c.obj.visible) add(c.obj, () => crateItem(c));
  for (const f of fires) if (f.editId && f.fuel > 0 && f.obj.visible) add(f.obj, () => fireItem(f));
  for (const p of pickups) if (p.editId && p.obj.visible) add(p.obj, () => pickupItem(p));
  for (const g of level.gates ?? []) add(gateObject(g), () => gateItem(g));
  for (const s of level.shelters ?? []) add(shelterObject(s), () => shelterItem(s));
  for (const s of level.covers ?? []) add(coverObject(s), () => coverItem(s));
  for (const pr of props) if (pr.obj.visible) add(pr.obj, () => modelItem(pr));
  for (const e of level.ents) add(liveOf(e)?.house?.b.group, () => entItem(e));
  if (!roots.length) return null;
  const hits = raycaster.intersectObjects(roots, true);
  for (const hit of hits) {
    if (!hit.object.visible) continue;
    let o: THREE.Object3D | null = hit.object;
    while (o && !owner.has(o)) o = o.parent;
    if (!o) continue;
    return { dist: hit.distance, mk: owner.get(o)! };
  }
  return null;
}
function pick(cx: number, cy: number) {
  const r = dom.getBoundingClientRect();
  const W = r.width, H = r.height;
  let best: (() => Item) | null = null, bd = 1e9, bestCam = 1e9, bestPx = 1e9;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const fovK = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  const reach = dbg.dist * 2 + 40;
  const near = (x: number, z: number, pad = 0) => Math.abs(x - dbg.target.x) <= reach + pad && Math.abs(z - dbg.target.z) <= reach + pad;
  // a segment (base to top, in metres) is hit when the click is within `rad` metres of it on the screen
  const consider = (ax: number, ay: number, az: number, bx2: number, by2: number, bz2: number, rad: number, bias: number, mk: () => Item) => {
    a.set(ax, ay, az); const dist = a.distanceTo(camera.position);
    a.project(camera); b.set(bx2, by2, bz2).project(camera);
    if (a.z > 1 || b.z > 1) return;
    const sx = (a.x * 0.5 + 0.5) * W + r.left, sy = (-a.y * 0.5 + 0.5) * H + r.top;
    const ex = (b.x * 0.5 + 0.5) * W + r.left, ey = (-b.y * 0.5 + 0.5) * H + r.top;
    const vx = ex - sx, vy = ey - sy, L2 = vx * vx + vy * vy || 1;
    const u = THREE.MathUtils.clamp(((cx - sx) * vx + (cy - sy) * vy) / L2, 0, 1);
    const d = Math.hypot(sx + vx * u - cx, sy + vy * u - cy);
    const tol = Math.max(10, rad * fovK / Math.max(1, dist));
    if (d < tol) { const score = d / tol + a.z * 0.5 + bias; if (score < bd) { bd = score; best = mk; bestCam = dist; bestPx = d; } }
  };
  for (const w of level.walls) {
    if (!near(w.x, w.z, 20)) continue;
    const a = wallAxes(w);
    consider(w.x, w.y, w.z, w.x + a.ux * w.h, w.y + a.uy * w.h, w.z + a.uz * w.h, Math.max(1.1, w.w * 0.5), -0.16, () => wallItem(w));
  }
  for (const t of trees) {
    if (!t.alive || !near(t.x, t.z)) continue;
    consider(t.x, t.h, t.z, t.x, t.h + 8.5 * t.s, t.z, 1.9 * t.s, 0, () => treeItem(t));
  }
  for (const l of logs) {
    if (l.state !== 'ground') continue;
    const p = l.obj.position; if (!near(p.x, p.z)) continue;
    const ax = new THREE.Vector3(1.2, 0, 0).applyQuaternion(l.obj.quaternion).multiply(l.obj.scale);
    consider(p.x - ax.x, p.y - ax.y, p.z - ax.z, p.x + ax.x, p.y + ax.y, p.z + ax.z, 0.45, 0.04, () => logItem(l));
  }
  for (const pk of pickups) {
    if (!pk.editId) continue;
    const p = pk.obj.position; if (!near(p.x, p.z)) continue;
    const sy = Math.max(0.25, pk.obj.scale.y * 0.35);
    consider(p.x, p.y, p.z, p.x, p.y + sy, p.z, 0.38, -0.08, () => pickupItem(pk));
  }
  for (let i = 0; i < stumpMesh.count; i++) {
    stumpMesh.getMatrixAt(i, _m); const e = _m.elements;
    const sc = Math.hypot(e[0], e[1], e[2]); if (sc < 0.01 || !near(e[12], e[14])) continue;
    consider(e[12], e[13], e[14], e[12], e[13] + 0.6 * sc, e[14], 0.5 * sc, 0.04, () => stumpItem(i));
  }
  for (const pr of props) {
    const p = pr.obj.position; if (!near(p.x, p.z)) continue;
    const sc = Math.max(pr.obj.scale.x, pr.obj.scale.z);
    consider(p.x, p.y + 0.1, p.z, p.x, p.y + pr.size.y * pr.obj.scale.y * 0.8, p.z, Math.max(0.5, Math.max(pr.size.x, pr.size.z) * 0.5 * sc), 0.03, () => modelItem(pr));
  }
  if (level.axe) {
    const a = level.axe, y = surfaceY(a.x, a.z);
    consider(a.x, y, a.z, a.x, y + 0.35, a.z, 0.45, -0.1, () => axeItem());
  }
  for (const e of level.ents) {
    const L = liveOf(e); if (!L || !near(e.p[0], e.p[2], 60)) continue;
    const gy = e.p[1] || placeGround(e.p[0], e.p[2]);
    consider(e.p[0], gy, e.p[2], e.p[0], gy + 3.2, e.p[2], 0.8, -0.05, () => entItem(e));
    if (L.raider && !L.raider.dead) { const p = L.raider.pos; consider(p.x, p.y + 0.1, p.z, p.x, p.y + 1.8, p.z, 0.45, -0.04, () => entItem(e)); }
    if (L.house) { const b = L.house.b; consider(e.p[0], b.group.position.y + 0.5, e.p[2], e.p[0], b.group.position.y + 4, e.p[2], Math.min(b.maxX - b.minX, b.maxZ - b.minZ) * 0.45, 0.02, () => entItem(e)); }
  }
  allLayers().forEach((c, li) => {
    for (const [k, im] of c.meshes) {
      if (!im.visible) continue;
      const [kx, kz] = k.split(',').map(Number);
      if (!near(kx * 60 + 30, kz * 60 + 30, 60)) continue;
      for (let i = 0; i < im.count; i++) {
        im.getMatrixAt(i, _m); const e = _m.elements;
        const sx = Math.hypot(e[0], e[1], e[2]); if (sx < 0.01 || !near(e[12], e[14])) continue;
        const sy = Math.hypot(e[4], e[5], e[6]);
        if (li < 3) consider(e[12], e[13] + 0.25 * sy, e[14], e[12], e[13] + 0.9 * sy, e[14], 0.9 * sx, 0.06, () => instItem(li, k, i));
        else if (li === 3) consider(e[12], e[13] + 0.1, e[14], e[12], e[13] + 0.6 * sy, e[14], 0.6 * sx, 0.08, () => instItem(li, k, i));
        else consider(e[12], e[13], e[14], e[12], e[13] + 0.8 * sy, e[14], 0.4 * sx, 0.1, () => instItem(li, k, i));
      }
    }
  });
  const ray = meshPick(cx, cy);
  if (ray && !(best && bestPx < 16 && bestCam < ray.dist - 0.25)) best = ray.mk;
  select(best ? (best as () => Item)() : null);
}
let patrolGfx: THREE.Group | null = null;
let placingStop = false;
let patrolPick = 0;
const patrolMats = new Map<string, THREE.SpriteMaterial>();
function ensurePatrolGfx(scene: THREE.Scene) {
  if (patrolGfx) return;
  patrolGfx = new THREE.Group();
  patrolGfx.name = 'patrol-edit';
  patrolGfx.visible = false;
  scene.add(patrolGfx);
}
function stopSprite(n: number, on: boolean) {
  const key = n + (on ? ':1' : ':0');
  let mat = patrolMats.get(key);
  if (!mat) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = on ? '#ffd15a' : '#163246';
    g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fill();
    g.lineWidth = 4; g.strokeStyle = on ? '#fff4cc' : '#7fd0ff'; g.stroke();
    g.fillStyle = on ? '#1a1206' : '#e7f7ff';
    g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(n), 32, 34);
    mat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, fog: false, transparent: true });
    patrolMats.set(key, mat);
  }
  const sp = new THREE.Sprite(mat);
  sp.scale.set(1.2, 1.2, 1);
  sp.renderOrder = 30;
  return sp;
}
function syncPatrolGfx() {
  if (!patrolGfx) return;
  for (const c of [...patrolGfx.children]) {
    patrolGfx.remove(c);
    if (c.type === 'Line') {
      (c as THREE.Line).geometry.dispose();
      ((c as THREE.Line).material as THREE.Material).dispose();
    }
  }
  patrolGfx.visible = !!dbg.on;
  if (!dbg.on) return;
  for (const e of level.ents) {
    if (e.k !== 'enemy' || !e.patrol?.stops.length) continue;
    const stops = e.patrol.stops;
    const mine = sel?.ent === e;
    if (stops.length >= 2) {
      const pts = stops.map((s) => new THREE.Vector3(s.x, placeGround(s.x, s.z) + 0.4, s.z));
      if (e.patrol.mode !== 'ping') pts.push(pts[0].clone());
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: mine ? 0x8fd8ff : 0x3d7f9a, dashSize: 0.7, gapSize: 0.38, fog: false }));
      line.computeLineDistances();
      patrolGfx.add(line);
    }
    stops.forEach((s, i) => {
      const sp = stopSprite(i + 1, mine && i === patrolPick);
      sp.position.set(s.x, placeGround(s.x, s.z) + 1.2, s.z);
      patrolGfx.add(sp);
    });
  }
}
function routeOf(e: EntPlace): PatrolRoute {
  if (!e.patrol) e.patrol = { mode: 'loop', stops: [] };
  return e.patrol;
}
function pushPatrol(e: EntPlace) {
  retargetEnemy(e);
  syncPatrolGfx();
  markDirty();
}
function addPatrolStop(e: EntPlace, x: number, z: number) {
  const route = routeOf(e);
  route.stops.push({ x: +x.toFixed(2), z: +z.toFixed(2), pause: 2, look: true });
  patrolPick = route.stops.length - 1;
  pushPatrol(e);
  renderEntOpts();
  status(`Tappa ${route.stops.length} piazzata. Salva il mondo per tenerla.`);
}
function select(it: Item | null) {
  const prev = sel?.ent?.id;
  sel = it;
  if (it?.ent?.id !== prev) {
    patrolPick = 0;
    if (!it?.ent || it.ent.k !== 'enemy') placingStop = false;
  }
  if (it) {
    it.get(_m).decompose(proxy.position, proxy.quaternion, proxy.scale);
    tc.attach(proxy);
    if (it.kind === 'wall' || it.kind === 'gate' || it.kind === 'shelter' || it.kind === 'cover') { const uni = root.querySelector('#dz-uni') as HTMLInputElement | null; if (uni) uni.checked = false; }
  } else if (packGizmo && P.pack) tc.attach(P.pack);
  else if (rifleGizmo) { const w = fitWeapon(); if (w) tc.attach(w); else tc.detach(); }
  else if (bedOn && bedGhost) tc.attach(bedGhost);
  else if (vehicleEditing) tc.attach(car.obj);
  else if (hutEditorOn()) { const o = editObject(); if (o) tc.attach(o); else tc.detach(); }
  else tc.detach();
  gizmoAxes();
  tc.getHelper().visible = dbg.on && (!!it || packGizmo || rifleGizmo || vehicleEditing || (hutEditorOn() && !!editObject()));
  ring.visible = dbg.on && !!it;
  (root.querySelector('#dz-sel') as HTMLElement).style.display = it ? 'block' : 'none';
  (root.querySelector('#dz-nosel') as HTMLElement).style.display = it ? 'none' : 'block';
  (root.querySelector('#dz-dup') as HTMLElement).style.display = it && it.kind !== 'axe' ? '' : 'none';
  renderEntOpts();
  if (it?.ent && mainTab !== 'ents') (root.querySelector('.dz-tabs button[data-t=ents]') as HTMLElement).click();
  if (it?.gate && mainTab !== 'gates') (root.querySelector('.dz-tabs button[data-t=gates]') as HTMLElement).click();
  if (it?.shelter && mainTab !== 'shelter') (root.querySelector('.dz-tabs button[data-t=shelter]') as HTMLElement).click();
  if (it?.cover && mainTab !== 'cover') (root.querySelector('.dz-tabs button[data-t=cover]') as HTMLElement).click();
  (root.querySelector('#dz-selname') as HTMLElement).textContent = it ? it.name : '';
  (root.querySelector('#dz-selnote') as HTMLElement).textContent = it?.note ?? '';
  fillSel();
  fillRole();
  if (it?.kind === 'shelter') (root.querySelector('#dz-sel') as HTMLElement | null)?.scrollIntoView({ block: 'nearest' });
  if (wallTool) renderWallList();
  if (deckTool) renderDeckList();
  renderWorldList();
  renderGatePanel();
  renderShelterPanel();
  renderCoverPanel();
  syncPatrolGfx();
}
function gizmoAxes() {
  const wall = sel?.kind === 'wall';
  tc.showX = true;
  tc.showY = true;
  tc.showZ = !(wall && tc.mode === 'scale');
}
function placeInvisible(x: number, z: number) {
  const g = addGate(x, z, dbg.yaw, gateSz.w, gateSz.h, gateSz.d);
  g.y = +placeGround(x, z).toFixed(2);
  syncGate(g);
  select(gateItem(g));
  markDirty();
  focusSel();
}
function renderGatePanel() {
  const box = root?.querySelector('#dz-glist') as HTMLElement | null;
  const opt = root?.querySelector('#dz-gateopt') as HTMLElement | null;
  if (opt) {
    const g = sel?.kind === 'gate' ? sel.gate : null;
    opt.style.display = g ? 'block' : 'none';
    if (g) {
      const on = opt.querySelector('#dz-gatemsgon') as HTMLInputElement | null;
      const tx = opt.querySelector('#dz-gatemsg') as HTMLTextAreaElement | null;
      if (on) on.checked = !!g.msgOn;
      if (tx && document.activeElement !== tx) tx.value = g.msg || '';
      if (tx) tx.style.display = g.msgOn ? 'block' : 'none';
    }
  }
  if (!box) return;
  const rows = level.gates ?? [];
  if (!rows.length) { box.innerHTML = '<div class="dz-help">Nessuna parete. Clicca sul terreno, o su Piazza parete.</div>'; return; }
  box.innerHTML = rows.map((g, i) => `<div class="dz-ver ${sel?.gate === g ? 'on' : ''}"><span>Parete ${i + 1}<small>${g.w.toFixed(1)} × ${g.h.toFixed(1)} m${g.msgOn && g.msg ? ' · messaggio' : ''}</small></span><button data-gi="${g.id}">Scegli</button><button data-gx="${g.id}" class="warn">✕</button></div>`).join('');
  box.querySelectorAll<HTMLElement>('button[data-gi]').forEach((b) => (b.onclick = () => {
    const g = level.gates.find((x) => x.id === b.dataset.gi); if (!g) return;
    select(gateItem(g)); focusSel();
  }));
  box.querySelectorAll<HTMLElement>('button[data-gx]').forEach((b) => (b.onclick = () => {
    const g = level.gates.find((x) => x.id === b.dataset.gx); if (!g) return;
    if (sel?.gate === g) select(null);
    removeGate(g); markDirty(); renderGatePanel();
  }));
}
const shelterSz = { w: 6, h: 3.5, d: 6 };
function placeShelter(x: number, z: number) {
  const s = addShelter(x, z, dbg.yaw, shelterSz.w, shelterSz.h, shelterSz.d);
  s.y = +placeGround(x, z).toFixed(2);
  syncShelter(s);
  select(shelterItem(s));
  markDirty();
  focusSel();
}
function renderShelterPanel() {
  const box = root?.querySelector('#dz-slist') as HTMLElement | null;
  const opt = root?.querySelector('#dz-shelteropt') as HTMLElement | null;
  if (opt) {
    const s = sel?.kind === 'shelter' ? sel.shelter : null;
    opt.style.display = s ? 'block' : 'none';
    if (s) {
      const setC = (id: string, on: boolean) => {
        const el = opt.querySelector(id) as HTMLInputElement | null;
        if (el && document.activeElement !== el) el.checked = on;
      };
      const setN = (id: string, v: number) => {
        const el = opt.querySelector(id) as HTMLInputElement | null;
        if (el && document.activeElement !== el) el.value = v.toFixed(2);
      };
      setC('#dz-scave', !!s.cave);
      setC('#dz-sstorm', s.storm !== false);
      setC('#dz-stemp-on', !!s.tempOn);
      setC('#dz-sstam-on', !!s.stamOn);
      setC('#dz-shp-on', !!s.hpOn);
      setC('#dz-szoom', !!s.zoom);
      setN('#dz-stemp', s.temp || 0); setN('#dz-stempn', s.temp || 0);
      setN('#dz-sstam', s.stam || 0); setN('#dz-sstamn', s.stam || 0);
      setN('#dz-shp', s.hp || 0); setN('#dz-shpn', s.hp || 0);
      const show = (id: string, on: boolean) => { const el = opt.querySelector(id) as HTMLElement | null; if (el) el.style.display = on ? '' : 'none'; };
      show('#dz-stemp-row', !!s.tempOn);
      show('#dz-sstam-row', !!s.stamOn);
      show('#dz-shp-row', !!s.hpOn);
    }
  }
  if (!box) return;
  const rows = level.shelters ?? [];
  if (!rows.length) { box.innerHTML = '<div class="dz-help">Nessuna zona. Usa + Crea Zona Riparo, o clicca sul terreno.</div>'; return; }
  box.innerHTML = rows.map((s, i) => `<div class="dz-ver ${sel?.shelter === s ? 'on' : ''}"><span>Zona ${i + 1}<small>${s.w.toFixed(1)} × ${s.h.toFixed(1)} × ${s.d.toFixed(1)} m${s.cave ? ' · grotta' : ''}${s.storm === false ? '' : ' · bufera'}</small></span><button data-si="${s.id}">Scegli</button><button data-sx="${s.id}" class="warn">✕</button></div>`).join('');
  box.querySelectorAll<HTMLElement>('button[data-si]').forEach((b) => (b.onclick = () => {
    const s = level.shelters.find((x) => x.id === b.dataset.si); if (!s) return;
    select(shelterItem(s)); focusSel();
  }));
  box.querySelectorAll<HTMLElement>('button[data-sx]').forEach((b) => (b.onclick = () => {
    const s = level.shelters.find((x) => x.id === b.dataset.sx); if (!s) return;
    if (sel?.shelter === s) select(null);
    removeShelter(s); markDirty(); renderShelterPanel();
  }));
}
const coverSz = { w: 4.5, h: 2.2, d: 1.6 };
function placeCover(x: number, z: number) {
  const s = addCover(x, z, dbg.yaw, coverSz.w, coverSz.h, coverSz.d);
  s.y = +placeGround(x, z).toFixed(2);
  syncCover(s);
  select(coverItem(s));
  markDirty();
  focusSel();
}
function renderCoverPanel() {
  const box = root?.querySelector('#dz-clist') as HTMLElement | null;
  if (!box) return;
  const rows = level.covers ?? [];
  if (!rows.length) { box.innerHTML = '<div class="dz-help">Nessuna zona. Usa + Crea Zona Copertura, o clicca sul terreno. La faccia gialla è il davanti, verso il muro.</div>'; return; }
  box.innerHTML = rows.map((s, i) => `<div class="dz-ver ${sel?.cover === s ? 'on' : ''}"><span>Copertura ${i + 1}<small>${s.w.toFixed(1)} × ${s.h.toFixed(1)} × ${s.d.toFixed(1)} m</small></span><button data-ci="${s.id}">Scegli</button><button data-cx="${s.id}" class="warn">✕</button></div>`).join('');
  box.querySelectorAll<HTMLElement>('button[data-ci]').forEach((b) => (b.onclick = () => {
    const s = level.covers.find((x) => x.id === b.dataset.ci); if (!s) return;
    select(coverItem(s)); focusSel();
  }));
  box.querySelectorAll<HTMLElement>('button[data-cx]').forEach((b) => (b.onclick = () => {
    const s = level.covers.find((x) => x.id === b.dataset.cx); if (!s) return;
    if (sel?.cover === s) select(null);
    removeCover(s); markDirty(); renderCoverPanel();
  }));
}
function attachHut(obj: THREE.Object3D | null) {
  if (!obj) { tc.detach(); tc.getHelper().visible = false; return; }
  select(null);
  tc.space = 'local';
  tc.attach(obj);
  tc.setSize(0.85);
  tc.getHelper().visible = true;
}
function pickHutAt(cx: number, cy: number) {
  const rect = dom.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return;
  _ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(_ndc, camera);
  const obj = hutUnderRay(raycaster);
  if (!obj) return;
  selectHut(String(obj.userData.hutKey || 'c0'));
  attachHut(obj);
  renderHutPanel();
}
function renderHutPanel() {
  const box = root?.querySelector('#dz-hutlist') as HTMLElement | null;
  const sh = hutShelter();
  const setC = (id: string, on: boolean) => {
    const el = root.querySelector(id) as HTMLInputElement | null;
    if (el && document.activeElement !== el) el.checked = on;
  };
  const setN = (id: string, v: number) => {
    const el = root.querySelector(id) as HTMLInputElement | null;
    if (el && document.activeElement !== el) el.value = v.toFixed(2);
  };
  const show = (id: string, on: boolean) => { const el = root.querySelector(id) as HTMLElement | null; if (el) el.style.display = on ? '' : 'none'; };
  setC('#dz-hstorm', sh.storm !== false);
  setC('#dz-htemp-on', !!sh.tempOn);
  setC('#dz-hstam-on', !!sh.stamOn);
  setC('#dz-hhp-on', !!sh.hpOn);
  setN('#dz-htemp', sh.temp || 0); setN('#dz-htempn', sh.temp || 0);
  setN('#dz-hstam', sh.stam || 0); setN('#dz-hstamn', sh.stam || 0);
  setN('#dz-hhp', sh.hp || 0); setN('#dz-hhpn', sh.hp || 0);
  show('#dz-htemp-row', !!sh.tempOn);
  show('#dz-hstam-row', !!sh.stamOn);
  show('#dz-hhp-row', !!sh.hpOn);
  fillHutTf();
  const hasBench = hutRows().some((r) => r.key === 'bench');
  const benchBtn = root.querySelector('#dz-hutbench') as HTMLButtonElement | null;
  if (benchBtn) benchBtn.textContent = hasBench ? 'Rimuovi banco' : '+ Segnaposto banco';
  root.querySelector('#dz-hut-mv')?.classList.toggle('on', tc.mode === 'translate');
  root.querySelector('#dz-hut-rot')?.classList.toggle('on', tc.mode === 'rotate');
  root.querySelector('#dz-hut-sc')?.classList.toggle('on', tc.mode === 'scale');
  if (!box) return;
  const selKey = hutSelection();
  box.innerHTML = hutRows().map((r) => `<div class="dz-ver ${selKey === r.key ? 'on' : ''}"><span>${r.label}<small>${r.sub}</small></span><button data-hk="${r.key}">Scegli</button></div>`).join('');
  box.querySelectorAll<HTMLElement>('button[data-hk]').forEach((b) => (b.onclick = () => {
    const o = selectHut(b.dataset.hk || 'c0');
    attachHut(o);
    renderHutPanel();
  }));
}
function fillHutTf() {
  const box = root?.querySelector('#dz-hut-tf') as HTMLElement | null;
  if (!box || !root) return;
  const t = hutTune();
  const show = !!t && (t.kind === 'log' || t.kind === 'shelter');
  box.style.display = show ? '' : 'none';
  if (!t || !show) return;
  const cap = root.querySelector('#dz-hut-tfcap');
  if (cap) {
    const row = hutRows().find((r) => r.key === hutSelection());
    cap.textContent = t.kind === 'shelter'
      ? 'Zona Riparo della baracca — posizione, rotazione e dimensioni, in spazio locale. Non è la zona della mappa.'
      : `${row?.label ?? 'Tronco'} — lo stesso tronco che esce dall'albero. Posizione, rotazione e scala in spazio locale.`;
  }
  const scaleName: Record<string, string> = t.kind === 'shelter'
    ? { sx: 'Larghezza (m)', sy: 'Altezza (m)', sz: 'Profondità (m)' }
    : { sx: 'Scala X', sy: 'Scala Y', sz: 'Scala Z' };
  const uniRow = root.querySelector('#dz-hut-unirow') as HTMLElement | null;
  if (uniRow) uniRow.style.display = t.kind === 'log' ? '' : 'none';
  const vals: Record<string, number> = { px: t.x, py: t.y, pz: t.z, rx: t.rx, ry: t.ry, rz: t.rz, sx: t.sx, sy: t.sy, sz: t.sz };
  box.querySelectorAll<HTMLInputElement>('input').forEach((i) => {
    const k = i.dataset.k ?? i.dataset.n ?? '';
    const lab = i.closest('label')?.querySelector('span');
    if (lab && scaleName[k]) lab.textContent = scaleName[k];
    if (k === 'sx' || k === 'sy' || k === 'sz') {
      if (t.kind === 'shelter') {
        i.min = '0.4';
        i.max = k === 'sy' ? '20' : '40';
      } else {
        i.min = '0.05';
        i.max = '8';
      }
    }
    if (document.activeElement === i) return;
    const n = vals[k];
    if (n === undefined) return;
    i.value = (Math.round(n * 100) / 100).toString();
  });
}
function enterHutTab() {
  leavePackEdit();
  leaveRifleEdit();
  leaveVehicleEdit();
  tc.space = 'local';
  dbg.dist = 8;
  dbg.pitch = 0.78;
  if (P?.obj) P.obj.visible = false;
  const obj = showHutEditor(dbg.target.x, dbg.target.z);
  attachHut(obj);
  renderHutPanel();
  status('Baracca: 1 sposta, 2 ruota, 3 scala. Le barre valgono per il tronco scelto e per la Zona Riparo.');
}
function leaveHutTab() {
  hideHutEditor();
  if (P?.obj) P.obj.visible = true;
  const obj = tc.object as THREE.Object3D | null;
  if (obj?.userData?.hutKey) tc.detach();
  tc.space = 'world';
  tc.setSize(0.9);
  if (!sel) tc.getHelper().visible = false;
}
function placeRockWall(x: number, z: number) {
  const w = addWall(x, z, dbg.yaw, wallSz.w, wallSz.h);
  select(wallItem(w));
  markDirty();
  focusSel();
}
function placeDeck(x: number, z: number) {
  const w = addWall(x, z, dbg.yaw, deckSz.w, deckSz.d, true);
  select(wallItem(w));
  markDirty();
  focusSel();
}
function renderWallList() {
  const box = root?.querySelector('#dz-wlist') as HTMLElement | null;
  if (!box) return;
  const rows = level.walls.filter((w) => !w.deck);
  if (!rows.length) { box.innerHTML = '<div class="dz-help">Nessuna parete. Clicca sul terreno, o su Piazza parete.</div>'; return; }
  box.innerHTML = rows.map((w, i) => `<div class="dz-ver ${sel?.wall === w ? 'on' : ''}"><span>Parete ${i + 1}<small>${w.w.toFixed(1)} × ${w.h.toFixed(1)} m</small></span><button data-wi="${w.id}">Scegli</button><button data-wx="${w.id}" class="warn">✕</button></div>`).join('');
  box.querySelectorAll<HTMLElement>('button[data-wi]').forEach((b) => (b.onclick = () => {
    const w = level.walls.find((x) => x.id === b.dataset.wi); if (!w) return;
    select(wallItem(w)); focusSel();
  }));
  box.querySelectorAll<HTMLElement>('button[data-wx]').forEach((b) => (b.onclick = () => {
    const w = level.walls.find((x) => x.id === b.dataset.wx); if (!w) return;
    if (sel?.wall === w) select(null);
    removeWall(w); renderWallList(); markDirty();
  }));
}
function renderDeckList() {
  const box = root?.querySelector('#dz-dlist') as HTMLElement | null;
  if (!box) return;
  const rows = level.walls.filter((w) => w.deck);
  if (!rows.length) { box.innerHTML = '<div class="dz-help">Nessun piano. Clicca sul terreno, o su Piazza piano.</div>'; return; }
  box.innerHTML = rows.map((w, i) => `<div class="dz-ver ${sel?.wall === w ? 'on' : ''}"><span>Piano ${i + 1}<small>${w.w.toFixed(1)} × ${w.h.toFixed(1)} m</small></span><button data-di="${w.id}">Scegli</button><button data-dx="${w.id}" class="warn">✕</button></div>`).join('');
  box.querySelectorAll<HTMLElement>('button[data-di]').forEach((b) => (b.onclick = () => {
    const w = level.walls.find((x) => x.id === b.dataset.di); if (!w) return;
    select(wallItem(w)); focusSel();
  }));
  box.querySelectorAll<HTMLElement>('button[data-dx]').forEach((b) => (b.onclick = () => {
    const w = level.walls.find((x) => x.id === b.dataset.dx); if (!w) return;
    if (sel?.wall === w) select(null);
    removeWall(w); renderDeckList(); markDirty();
  }));
}
function setPlaceTool(mode: 'brush' | 'wall' | 'deck' | 'snow' | 'ramp') {
  if (snowTool && mode !== 'snow') endSnow();
  if (mode !== 'brush' && mode !== 'ramp') endCave();
  wallTool = mode === 'wall';
  deckTool = mode === 'deck';
  snowTool = mode === 'snow';
  rampTool = mode === 'ramp';
  if (!rampTool) { rampA = null; if (rampGuide) rampGuide.visible = false; }
  const brush = root.querySelector('#dz-brushbox') as HTMLElement | null;
  const snow = root.querySelector('#dz-snowbox') as HTMLElement | null;
  const box = root.querySelector('#dz-wallbox') as HTMLElement | null;
  const deck = root.querySelector('#dz-deckbox') as HTMLElement | null;
  if (brush) brush.style.display = mode === 'brush' || mode === 'ramp' ? '' : 'none';
  if (snow) snow.style.display = mode === 'snow' ? '' : 'none';
  if (box) box.style.display = mode === 'wall' ? '' : 'none';
  if (deck) deck.style.display = mode === 'deck' ? '' : 'none';
  root.querySelectorAll<HTMLElement>('.dz-wtool button').forEach((b) => b.classList.toggle('on', b.dataset.wt === mode));
  if (cursor && mode !== 'brush' && mode !== 'snow' && mode !== 'ramp') cursor.visible = false;
  if (mode === 'brush' || mode === 'ramp') applyCavePanels();
  if (mode === 'wall') renderWallList();
  if (mode === 'deck') renderDeckList();
}
function rampChrome() {
  const on = rampTool && !caveTool;
  const sh = root.querySelector('#dz-sh') as HTMLInputElement | null;
  const label = root.querySelector('#dz-hrow span');
  const box = root.querySelector('#dz-rampbox') as HTMLElement | null;
  const rr = root.querySelector('#dz-rrow') as HTMLElement | null;
  if (box) box.style.display = on ? '' : 'none';
  if (!sh) return;
  if (on) {
    sh.min = '-8'; sh.max = '20';
    sc.h = Math.min(20, Math.max(-8, sc.h));
    sh.value = String(sc.h);
    const em = root.querySelector('#dz-shv');
    if (em) em.textContent = (sc.h > 0 ? '+' : '') + sc.h;
    if (label) label.textContent = 'Dislivello (m)';
    if (rr) rr.style.display = 'none';
  } else if (!caveTool) {
    sh.min = '-6'; sh.max = '30';
    sh.value = String(sc.h);
    const em = root.querySelector('#dz-shv');
    if (em) em.textContent = (sc.h > 0 ? '+' : '') + sc.h;
    if (label) label.textContent = 'Altezza (m)';
    if (rr) rr.style.display = '';
  }
}
function applyCavePanels() {
  const h = root.querySelector('#dz-hrow') as HTMLElement | null;
  const rr = root.querySelector('#dz-rrow') as HTMLElement | null;
  const rest = root.querySelector('#dz-sculptrest') as HTMLElement | null;
  const opt = root.querySelector('#dz-caveopt') as HTMLElement | null;
  if (h) h.style.display = caveTool ? 'none' : '';
  if (rr) rr.style.display = caveTool ? 'none' : '';
  if (rest) rest.style.display = caveTool ? 'none' : '';
  if (opt) opt.style.display = caveTool ? '' : 'none';
  rampChrome();
  root.querySelectorAll<HTMLElement>('.dz-sshape button').forEach((b) => {
    if (b.id === 'dz-grotta') b.classList.toggle('on', caveTool);
    else b.classList.toggle('on', !caveTool && +(b.dataset.sh ?? -1) === sc.s);
  });
}
function setCaveMode(on: boolean) {
  if (!on && caveTool) endCave();
  caveTool = on;
  applyCavePanels();
}
function focusSel() { if (!sel) return; sel.get(_m); dbg.target.set(_m.elements[12], _m.elements[13] + 1, _m.elements[14]); }
function setMode(m: 'translate' | 'rotate' | 'scale') {
  tc.setMode(m);
  gizmoAxes();
  root.querySelectorAll('.dz-mode button').forEach((b) => b.classList.toggle('on', (b as HTMLElement).dataset.m === m));
}
function delSel() {
  if (!sel) return;
  const it = sel; select(null);
  it.del(); markDirty();
  if (it.ent) renderEntList();
  renderWorldList();
}
function renderWorldList() {
  const box = root?.querySelector('#dz-fixrows') as HTMLElement | null;
  if (!box) return;
  type Row = { k: 'site' | 'crate' | 'fire' | 'ent'; id: string; name: string; on: boolean; x: number; z: number };
  const rows: Row[] = [];
  for (const s of sites) if (s.obj.visible) rows.push({ k: 'site', id: s.id, name: s.name, on: sel?.site === s, x: s.obj.position.x, z: s.obj.position.z });
  for (const e of level.ents) if (e.k === 'house') rows.push({ k: 'ent', id: e.id, name: e.name, on: sel?.ent === e, x: e.p[0], z: e.p[2] });
  let far = 0;
  for (const c of containers) {
    if (!c.editId || c.state !== 'ground' || !c.obj.visible) continue;
    if (c.name === 'wild' && Math.hypot(c.pos.x - dbg.target.x, c.pos.z - dbg.target.z) > 90) { far++; continue; }
    rows.push({ k: 'crate', id: c.editId, name: crateTitle(c.name), on: sel?.crate === c, x: c.pos.x, z: c.pos.z });
  }
  for (const f of fires) if (f.editId && f.fuel > 0) rows.push({ k: 'fire', id: f.editId, name: f.raider ? 'Falò dei nemici' : 'Falò', on: sel?.fire === f, x: f.pos.x, z: f.pos.z });
  rows.sort((a, b) => Math.hypot(a.x - dbg.target.x, a.z - dbg.target.z) - Math.hypot(b.x - dbg.target.x, b.z - dbg.target.z));
  if (!rows.length) { box.innerHTML = '<div class="dz-help">Niente qui vicino. Avvicinati, oppure clicca l\'oggetto nel mondo.</div>'; return; }
  box.innerHTML = rows.map((row) => `<div class="dz-ver ${row.on ? 'on' : ''}"><span>${esc(row.name)}</span><button data-fk="${row.k}" data-fid="${esc(row.id)}">Scegli</button><button data-fkx="${row.k}" data-fidx="${esc(row.id)}" class="warn">✕</button></div>`).join('')
    + (far ? `<div class="dz-help">${far} casse più lontane: avvicinati, o cliccale nel mondo.</div>` : '');
  const take = (kind: string, id: string): Item | null => {
    if (kind === 'site') { const s = sites.find((x) => x.id === id && x.obj.visible); return s ? siteItem(s) : null; }
    if (kind === 'crate') { const c = containers.find((x) => x.editId === id); return c ? crateItem(c) : null; }
    if (kind === 'fire') { const f = fires.find((x) => x.editId === id); return f ? fireItem(f) : null; }
    if (kind === 'ent') { const e = level.ents.find((x) => x.id === id); return e ? entItem(e) : null; }
    return null;
  };
  box.querySelectorAll<HTMLButtonElement>('button[data-fid]').forEach((b) => (b.onclick = () => {
    const it = take(b.dataset.fk || '', b.dataset.fid || ''); if (!it) return;
    select(it); focusSel();
  }));
  box.querySelectorAll<HTMLButtonElement>('button[data-fidx]').forEach((b) => (b.onclick = () => {
    const it = take(b.dataset.fkx || '', b.dataset.fidx || ''); if (!it) return;
    if ((it.site && sel?.site === it.site) || (it.crate && sel?.crate === it.crate) || (it.fire && sel?.fire === it.fire) || (it.ent && sel?.ent === it.ent)) select(null);
    it.del(); markDirty();
    if (it.ent) renderEntList();
    renderWorldList();
  }));
}
function placeNew(type: 'pine' | 'dead' | 'poplar', from?: Tree) {
  if (type === 'poplar') type = 'pine';
  const m = new THREE.Matrix4();
  if (from) { getM(from, m).decompose(_p, _q, _s); _p.x += 3; _p.y = placeGround(_p.x, _p.z) - 0.15; }
  else { _p.set(dbg.target.x, placeGround(dbg.target.x, dbg.target.z) - 0.15, dbg.target.z); _q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.28); _s.setScalar(0.8); }
  m.compose(_p, _q, _s);
  const t = addTree(type, m);
  const a: TreeAdd = { type, p: arr(_p), q: arr(_q), s: arr(_s) };
  level.trees.added.push(a); addedOf.set(t, a);
  select(treeItem(t)); markDirty();
}

// ---------------------------------------------------------------- per frame
export function updateEditor(dt: number) {
  if (!dbg.on) return;
  if (mainTab === 'camera') {
    const c = level.cam;
    if (keys.has('KeyQ')) c.yaw = (c.yaw + dt * 48) % 360;
    if (keys.has('KeyE')) c.yaw = (c.yaw - dt * 48 + 360) % 360;
    if (keys.has('KeyQ') || keys.has('KeyE')) { fillGameCam(); markDirty(); }
    const pitch = THREE.MathUtils.degToRad(c.pitch), yaw = THREE.MathUtils.degToRad(c.yaw), D = c.dist;
    const tx = P.pos.x, ty = P.pos.y + 1, tz = P.pos.z;
    camera.position.set(tx + Math.cos(pitch) * D * Math.sin(yaw), ty + Math.sin(pitch) * D, tz + Math.cos(pitch) * D * Math.cos(yaw));
    camera.lookAt(tx, ty, tz);
    G.hour = dbg.hour;
    restorePlayer();
    if (P?.obj) P.obj.visible = true;
    return;
  }
  const sp = dbg.dist * 1.1 * dt * (keys.has('ShiftLeft') ? 3 : 1);
  const fx = -Math.sin(dbg.yaw), fz = -Math.cos(dbg.yaw), rx = Math.cos(dbg.yaw), rz = -Math.sin(dbg.yaw);
  if (keys.has('KeyW') || keys.has('ArrowUp')) { dbg.target.x += fx * sp; dbg.target.z += fz * sp; }
  if (keys.has('KeyS') || keys.has('ArrowDown')) { dbg.target.x -= fx * sp; dbg.target.z -= fz * sp; }
  if (keys.has('KeyD') || keys.has('ArrowRight')) { dbg.target.x += rx * sp; dbg.target.z += rz * sp; }
  if (keys.has('KeyA') || keys.has('ArrowLeft')) { dbg.target.x -= rx * sp; dbg.target.z -= rz * sp; }
  if (keys.has('KeyQ')) dbg.yaw += dt * 1.4;
  if (keys.has('KeyE') && !mapPlace()) dbg.yaw -= dt * 1.4;
  dbg.target.y += (heightAt(dbg.target.x, dbg.target.z) + 1 - dbg.target.y) * Math.min(1, dt * 6);
  if (mainTab === 'rifle' || mainTab === 'axe' || mainTab === 'bow' || mainTab === 'enemy') {
    stepRifleEditor(dt);
    paintPoseLaser(editorLaser(), rifleEditorClip(), laserWho(), fitModel(), gun());
    if (rifleEditorClip() === 'Colpo2') {
      const t = colpoTime();
      const timR = root.querySelector('#dz-colpotr') as HTMLInputElement | null;
      const timN = root.querySelector('#dz-colpot') as HTMLInputElement | null;
      if (timR && document.activeElement !== timR) timR.value = String(t);
      if (timN && document.activeElement !== timN) timN.value = String(Math.round(t * 100) / 100);
    }
  }
  if (mainTab === 'baracca' && !tc.dragging) placeHutPreview(dbg.target.x, dbg.target.z);
  const D = dbg.dist;
  camera.position.set(dbg.target.x + Math.cos(dbg.pitch) * D * Math.sin(dbg.yaw), dbg.target.y + Math.sin(dbg.pitch) * D, dbg.target.z + Math.cos(dbg.pitch) * D * Math.cos(dbg.yaw));
  camera.lookAt(dbg.target);
  const far = Math.max(700, D * 3 + 200);
  if (Math.abs(camera.far - far) > 50) { camera.far = far; camera.updateProjectionMatrix(); }
  G.hour = dbg.hour;
  restorePlayer();
  if (mainTab === 'studio') tickStudio(dt);
  if (sel) { sel.get(_m).decompose(_p, _q, _s); ring.position.set(_p.x, _p.y + 0.15, _p.z); ring.scale.setScalar(Math.max(0.6, sel.r0 * (sel.kind === 'tree' ? _s.y : (_s.x + _s.z) / 2))); }
}

// ---------------------------------------------------------------- studio pose
let studioDraft: CustomClip = blankClip('hero', 'pose');
let studioBone = 'Spine';
let studioTime = 0;
let studioIk = true;
let studioPlants: FootPlant[] = [];
let studioMarkers: THREE.Mesh[] = [];
let studioArrow: THREE.ArrowHelper | null = null;
let studioTarget: THREE.Mesh | null = null;
let studioFill = false;
let copiedStudio: Record<string, [number, number, number, number]> | null = null;
let studioHipsRest: THREE.Vector3 | null = null;
let studioHeld: { frozen: boolean } | null = null;
function setStudioFreeze(on: boolean) {
  if (studioHeld) studioHeld.frozen = false;
  studioHeld = null;
  if (!on) return;
  const anim = studioHost().anim as { frozen: boolean } | null;
  if (!anim) return;
  anim.frozen = true;
  studioHeld = anim;
}
const studioRay = new THREE.Raycaster();
const studioNdc = new THREE.Vector2();
const _stE = new THREE.Euler();
function studioHost() {
  if (studioDraft.target === 'raider') {
    const model = enemyModel();
    return { obj: model, model, anim: enemyAnim() };
  }
  const model = P.model as THREE.Object3D;
  return { obj: model, model, anim: P.anim };
}
function studioModel() { return studioHost().model as THREE.Object3D | null; }
function studioHips() {
  const model = studioModel();
  return model ? findBone(model, 'Hips') : undefined;
}
function rememberStudioStand(model: THREE.Object3D) {
  const hips = findBone(model, 'Hips');
  if (!hips) return;
  if (!studioHipsRest) studioHipsRest = new THREE.Vector3();
  studioHipsRest.copy(hips.position);
  studioPlants = capturePlants(model);
}
function settleStudioFeet(model: THREE.Object3D) {
  const hips = findBone(model, 'Hips');
  if (hips && studioHipsRest) hips.position.copy(studioHipsRest);
  if (!studioIk || studioDraft.bodyMask !== 'full') return;
  if (!studioPlants.length) studioPlants = capturePlants(model);
  solveFootIk(model, studioPlants);
}
function studioKey(): CustomFrame {
  if (studioDraft.category === 'pose') return studioDraft.frames[0];
  let hit = studioDraft.frames.find((f) => Math.abs(f.time - studioTime) < 0.03);
  if (!hit) {
    const model = studioModel();
    hit = { time: Math.round(studioTime * 100) / 100, bones: model ? captureBones(model) : {} };
    studioDraft.frames.push(hit);
    studioDraft.frames.sort((a, b) => a.time - b.time);
  }
  return hit;
}
function applyStudioAuthoring() {
  const model = studioModel();
  if (!model || customRun(studioHost())) return;
  const pose = sampleFrame(studioDraft, studioDraft.category === 'pose' ? 0 : studioTime);
  const use = studioDraft.bodyMask === 'upper'
    ? STUDIO_BONES.filter((n) => !/Leg|Foot|Hips/.test(n))
    : STUDIO_BONES;
  for (const n of use) {
    const q = pose[n];
    const b = q && findBone(model, n);
    if (!b || !q) continue;
    b.quaternion.set(q[0], q[1], q[2], q[3]).normalize();
  }
  settleStudioFeet(model);
  model.updateWorldMatrix(true, true);
}
function commitStudioBone() {
  const model = studioModel();
  const b = model && findBone(model, studioBone);
  if (!b) return;
  putBone(studioKey(), studioBone, b.quaternion);
  markDirty();
  renderStudioKeys();
  syncStudioSliders();
}
function syncStudioSliders() {
  const model = studioModel();
  const b = model && findBone(model, studioBone);
  if (!b || !root) return;
  _stE.setFromQuaternion(b.quaternion, 'XYZ');
  const deg = (r: number) => Math.round(THREE.MathUtils.radToDeg(r) * 10) / 10;
  studioFill = true;
  const set = (id: string, v: number) => { const el = root!.querySelector(id) as HTMLInputElement | null; if (el) el.value = String(v); };
  set('#dz-st-x', deg(_stE.x)); set('#dz-st-xr', deg(_stE.x));
  set('#dz-st-y', deg(_stE.y)); set('#dz-st-yr', deg(_stE.y));
  set('#dz-st-z', deg(_stE.z)); set('#dz-st-zr', deg(_stE.z));
  studioFill = false;
}
function writeStudioEuler() {
  if (studioFill) return;
  const model = studioModel();
  const b = model && findBone(model, studioBone);
  if (!b || !root) return;
  const num = (id: string) => parseFloat((root!.querySelector(id) as HTMLInputElement).value) || 0;
  b.quaternion.setFromEuler(_stE.set(THREE.MathUtils.degToRad(num('#dz-st-x')), THREE.MathUtils.degToRad(num('#dz-st-y')), THREE.MathUtils.degToRad(num('#dz-st-z')), 'XYZ'));
  commitStudioBone();
}
function renderStudioBones() {
  const box = root?.querySelector('#dz-st-bones') as HTMLElement | null;
  if (!box) return;
  box.innerHTML = STUDIO_BONES.map((n) => `<button type="button" data-sb="${n}" class="${n === studioBone ? 'on' : ''}">${BONE_LABEL[n]}</button>`).join('');
  box.querySelectorAll<HTMLButtonElement>('button[data-sb]').forEach((b) => (b.onclick = () => selectStudioBone(b.dataset.sb || 'Spine')));
}
function renderStudioList() {
  const sel = root?.querySelector('#dz-st-list') as HTMLSelectElement | null;
  if (!sel) return;
  const items = library().filter((c) => c.target === studioDraft.target);
  sel.innerHTML = `<option value="">— libreria —</option>` + items.map((c) => `<option value="${c.name}">${c.name}</option>`).join('');
  sel.value = items.some((c) => c.name === studioDraft.name) ? studioDraft.name : '';
}
function renderStudioKeys() {
  const box = root?.querySelector('#dz-st-keys') as HTMLElement | null;
  const animBox = root?.querySelector('#dz-st-anim') as HTMLElement | null;
  if (animBox) animBox.style.display = studioDraft.category === 'anim' ? '' : 'none';
  if (!box) return;
  box.innerHTML = studioDraft.frames.map((f) => `<button type="button" data-sk="${f.time}" class="${Math.abs(f.time - studioTime) < 0.03 ? 'on' : ''}">${f.time.toFixed(2)}s</button>`).join('') || '<span class="dz-help">Nessun frame.</span>';
  box.querySelectorAll<HTMLButtonElement>('button[data-sk]').forEach((b) => (b.onclick = () => {
    stopCustomLibrary(studioHost(), 0);
    studioTime = parseFloat(b.dataset.sk || '0');
    applyStudioAuthoring();
    fillStudioFields();
  }));
}
function fillStudioFields() {
  if (!root) return;
  studioFill = true;
  const set = (id: string, v: string) => { const el = root!.querySelector(id) as HTMLInputElement | HTMLSelectElement | null; if (el) el.value = v; };
  const chk = (id: string, v: boolean) => { const el = root!.querySelector(id) as HTMLInputElement | null; if (el) el.checked = v; };
  set('#dz-st-who', studioDraft.target);
  set('#dz-st-cat', studioDraft.category);
  set('#dz-st-name', studioDraft.name);
  set('#dz-st-face', studioDraft.facingMode);
  set('#dz-st-yaw', String(studioDraft.facingYawOffset));
  set('#dz-st-yawr', String(studioDraft.facingYawOffset));
  set('#dz-st-fin', String(studioDraft.fadeIn));
  set('#dz-st-finr', String(studioDraft.fadeIn));
  set('#dz-st-fout', String(studioDraft.fadeOut));
  set('#dz-st-foutr', String(studioDraft.fadeOut));
  set('#dz-st-mask', studioDraft.bodyMask);
  set('#dz-st-dur', String(studioDraft.duration));
  set('#dz-st-durr', String(studioDraft.duration));
  set('#dz-st-speed', String(studioDraft.speed));
  set('#dz-st-speedr', String(studioDraft.speed));
  const t = studioDraft.category === 'pose' ? 0 : studioTime;
  set('#dz-st-time', String(Math.round(t * 100) / 100));
  const tr = root.querySelector('#dz-st-timer') as HTMLInputElement | null;
  if (tr) { tr.max = String(studioDraft.duration); tr.value = String(Math.min(studioDraft.duration, t)); }
  const tn = root.querySelector('#dz-st-time') as HTMLInputElement | null;
  if (tn) tn.max = String(studioDraft.duration);
  chk('#dz-st-loop', studioDraft.loop);
  chk('#dz-st-ik', studioIk);
  studioFill = false;
  renderStudioList();
  renderStudioBones();
  renderStudioKeys();
  syncStudioSliders();
}
function showStudioBody() {
  const host = studioHost();
  const model = host.model as THREE.Object3D | null;
  if (!model) return;
  if (studioDraft.target === 'raider') {
    model.visible = true;
    model.position.set(P.pos.x, P.pos.y, P.pos.z);
    model.rotation.y = P.heading;
    if (P.model) (P.model as THREE.Object3D).visible = false;
  } else {
    clearEnemy();
    model.visible = true;
  }
  setStudioFreeze(false);
  host.anim?.play?.('Idle');
  host.anim?.update?.(0.016);
  rememberStudioStand(model);
  setStudioFreeze(true);
  if (!studioMarkers.length) {
    const geo = new THREE.SphereGeometry(0.045, 8, 6);
    for (const n of STUDIO_BONES) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x7ec8ff, depthTest: false }));
      m.name = 'studio:' + n;
      m.userData.bone = n;
      m.frustumCulled = false;
      m.renderOrder = 20;
      G.scene.add(m);
      studioMarkers.push(m);
    }
  }
  for (const m of studioMarkers) m.visible = true;
  if (!studioArrow) {
    studioArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(), 1.3, 0xffcc66, 0.28, 0.16);
    studioArrow.renderOrder = 20;
    G.scene.add(studioArrow);
  }
  studioArrow.visible = true;
  if (!studioTarget) {
    studioTarget = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff5544, depthTest: false }));
    studioTarget.frustumCulled = false;
    G.scene.add(studioTarget);
  }
  studioTarget.visible = studioDraft.facingMode !== 'keep';
  dbg.target.set(P.pos.x, P.pos.y + 1.2, P.pos.z);
  dbg.yaw = P.heading + Math.PI;
  dbg.pitch = 0.15;
  dbg.dist = 3.2;
  selectStudioBone(studioBone);
}
function selectStudioBone(name: string) {
  studioBone = name;
  const model = studioModel();
  const b = model && findBone(model, name);
  renderStudioBones();
  if (!b) return;
  tc.setMode('rotate');
  tc.setSpace('local');
  tc.setSize(0.4);
  tc.attach(b);
  tc.getHelper().visible = true;
  syncStudioSliders();
  for (const m of studioMarkers) {
    const mat = m.material as THREE.MeshBasicMaterial;
    mat.color.set(m.userData.bone === name ? 0xffb14a : 0x7ec8ff);
  }
}
function pickStudioBone(x: number, y: number) {
  const rect = dom.getBoundingClientRect();
  studioNdc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
  studioRay.setFromCamera(studioNdc, camera);
  const hit = studioRay.intersectObjects(studioMarkers, false)[0];
  if (hit) selectStudioBone(String(hit.object.userData.bone || 'Spine'));
}
function studioWeapon(kind: string) {
  const model = studioModel();
  if (!model) return;
  const show = (obj: THREE.Object3D | null | undefined, on: boolean) => { if (obj) obj.visible = on; };
  if (studioDraft.target === 'hero') {
    show(P.rifle as THREE.Object3D, kind === 'rifle');
    show(P.axe as THREE.Object3D, kind === 'axe');
    show(P.bow as THREE.Object3D, kind === 'bow');
  } else {
    const hand = findBone(model, 'RightHand');
    const groups = hand ? hand.children.filter((c) => c.type === 'Group') : [];
    if (groups[0]) groups[0].visible = kind === 'rifle';
    if (groups[1]) groups[1].visible = kind === 'axe';
  }
}
function tickStudio(dt: number) {
  const host = studioHost();
  const model = host.model as THREE.Object3D | null;
  if (!model) return;
  const run = customRun(host);
  if (run) {
    setStudioFreeze(false);
    host.anim?.update?.(dt);
  } else {
    setStudioFreeze(true);
    if (!tc.dragging) applyStudioAuthoring();
    else settleStudioFeet(model);
  }
  model.updateWorldMatrix(true, true);
  for (const m of studioMarkers) {
    const b = findBone(model, String(m.userData.bone));
    if (!b) { m.visible = false; continue; }
    m.visible = true;
    b.getWorldPosition(m.position);
  }
  if (studioArrow) {
    const dir = new THREE.Vector3(Math.sin(model.rotation.y), 0, Math.cos(model.rotation.y));
    studioArrow.position.set(model.position.x, model.position.y + 1.6, model.position.z);
    studioArrow.setDirection(dir);
    studioArrow.visible = true;
  }
  if (studioTarget) {
    const yaw = (P.heading ?? model.rotation.y);
    studioTarget.position.set(model.position.x + Math.sin(yaw) * 3, model.position.y + 1.15, model.position.z + Math.cos(yaw) * 3);
    studioTarget.visible = studioDraft.facingMode !== 'keep';
  }
}
function enterStudio() {
  leaveRifleEdit();
  leavePackEdit();
  leaveVehicleEdit();
  if (P.inCar) exitCar();
  select(null);
  showStudioBody();
  fillStudioFields();
  applyStudioAuthoring();
}
function leaveStudio() {
  stopCustomLibrary(studioHost(), 0);
  const hips = studioHips();
  if (hips && studioHipsRest) hips.position.copy(studioHipsRest);
  setStudioFreeze(false);
  for (const m of studioMarkers) m.visible = false;
  if (studioArrow) studioArrow.visible = false;
  if (studioTarget) studioTarget.visible = false;
  tc.setSpace('world');
  tc.setSize(0.9);
  if (tc.object) tc.detach();
  clearEnemy();
  if (P.model) (P.model as THREE.Object3D).visible = true;
  studioWeapon('none');
}
function bindStudio() {
  const q = <T extends HTMLElement>(s: string) => root.querySelector(s) as T;
  const readDraft = () => {
    if (studioFill) return;
    studioDraft.target = (q<HTMLSelectElement>('#dz-st-who').value === 'raider' ? 'raider' : 'hero');
    const cat = q<HTMLSelectElement>('#dz-st-cat').value === 'anim' ? 'anim' : 'pose';
    if (cat !== studioDraft.category) {
      studioDraft.category = cat;
      if (cat === 'pose') studioDraft.frames = [{ time: 0, bones: studioDraft.frames[0]?.bones ?? {} }];
      studioTime = 0;
    }
    studioDraft.name = q<HTMLInputElement>('#dz-st-name').value.trim().slice(0, 48);
    studioDraft.facingMode = q<HTMLSelectElement>('#dz-st-face').value as CustomClip['facingMode'];
    studioDraft.bodyMask = q<HTMLSelectElement>('#dz-st-mask').value === 'upper' ? 'upper' : 'full';
    studioDraft.loop = q<HTMLInputElement>('#dz-st-loop').checked;
    const num = (id: string, a: number, b: number, f: number) => {
      const v = parseFloat(q<HTMLInputElement>(id).value);
      return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : f;
    };
    studioDraft.facingYawOffset = num('#dz-st-yaw', -180, 180, 0);
    studioDraft.fadeIn = num('#dz-st-fin', 0.15, 1.2, 0.35);
    studioDraft.fadeOut = num('#dz-st-fout', 0.15, 1.2, 0.35);
    studioDraft.duration = num('#dz-st-dur', 0.2, 10, 1);
    studioDraft.speed = num('#dz-st-speed', 0.25, 2.5, 1);
    studioIk = q<HTMLInputElement>('#dz-st-ik').checked;
    studioDraft.footIk = studioIk;
  };
  const pair = (range: string, num: string, apply: () => void) => {
    q<HTMLInputElement>(range).oninput = () => { if (studioFill) return; q<HTMLInputElement>(num).value = q<HTMLInputElement>(range).value; apply(); };
    q<HTMLInputElement>(num).oninput = () => { if (studioFill) return; q<HTMLInputElement>(range).value = q<HTMLInputElement>(num).value; apply(); };
  };
  q<HTMLSelectElement>('#dz-st-who').onchange = () => { stopCustomLibrary(studioHost(), 0); readDraft(); showStudioBody(); fillStudioFields(); };
  q<HTMLSelectElement>('#dz-st-cat').onchange = () => { readDraft(); fillStudioFields(); };
  q<HTMLInputElement>('#dz-st-name').oninput = () => readDraft();
  q('#dz-st-save').onclick = () => {
    readDraft();
    const name = saveClip(studioDraft);
    if (!name) { status('Scrivi un nome, per esempio scaldare_mani.', true); return; }
    studioDraft = JSON.parse(JSON.stringify(clipByName(name))) as CustomClip;
    markDirty();
    fillStudioFields();
    status('Posa «' + name + '» in libreria. Salva il mondo per fissarla.');
  };
  q('#dz-st-load').onclick = () => {
    const name = q<HTMLSelectElement>('#dz-st-list').value;
    const clip = clipByName(name);
    if (!clip) return;
    stopCustomLibrary(studioHost(), 0);
    studioDraft = JSON.parse(JSON.stringify(clip)) as CustomClip;
    studioIk = clip.footIk !== false;
    studioTime = 0;
    showStudioBody();
    applyStudioAuthoring();
    fillStudioFields();
  };
  q('#dz-st-dup').onclick = () => {
    readDraft();
    if (!studioDraft.name || !clipByName(studioDraft.name)) { status('Salva prima la voce da copiare.', true); return; }
    const copy = duplicateClip(studioDraft.name);
    if (!copy) return;
    studioDraft = JSON.parse(JSON.stringify(copy)) as CustomClip;
    markDirty();
    fillStudioFields();
  };
  q('#dz-st-del').onclick = () => {
    if (!studioDraft.name || !deleteClip(studioDraft.name)) { status('Niente da eliminare.', true); return; }
    const target = studioDraft.target;
    studioDraft = blankClip(target, 'pose');
    markDirty();
    fillStudioFields();
  };
  q('#dz-st-new').onclick = () => {
    stopCustomLibrary(studioHost(), 0);
    const target = studioDraft.target;
    studioDraft = blankClip(target, 'pose');
    studioTime = 0;
    showStudioBody();
    fillStudioFields();
  };
  pair('#dz-st-xr', '#dz-st-x', writeStudioEuler);
  pair('#dz-st-yr', '#dz-st-y', writeStudioEuler);
  pair('#dz-st-zr', '#dz-st-z', writeStudioEuler);
  q('#dz-st-mirror').onclick = () => {
    const other = ({ LeftShoulder: 'RightShoulder', RightShoulder: 'LeftShoulder', LeftUpperArm: 'RightUpperArm', RightUpperArm: 'LeftUpperArm', LeftLowerArm: 'RightLowerArm', RightLowerArm: 'LeftLowerArm', LeftHand: 'RightHand', RightHand: 'LeftHand', LeftUpperLeg: 'RightUpperLeg', RightUpperLeg: 'LeftUpperLeg', LeftLowerLeg: 'RightLowerLeg', RightLowerLeg: 'LeftLowerLeg', LeftFoot: 'RightFoot', RightFoot: 'LeftFoot' } as Record<string, string>)[studioBone];
    const model = studioModel();
    const a = model && findBone(model, studioBone);
    const b = other && model && findBone(model, other);
    if (!a || !b || !other) { status('Questo osso non ha il gemello.', true); return; }
    b.quaternion.copy(mirrorEuler(a.quaternion));
    const key = studioKey();
    putBone(key, studioBone, a.quaternion);
    putBone(key, other, b.quaternion);
    markDirty();
    applyStudioAuthoring();
  };
  q('#dz-st-reset').onclick = () => {
    const model = studioModel();
    const b = model && findBone(model, studioBone);
    if (!b) return;
    b.quaternion.identity();
    commitStudioBone();
    applyStudioAuthoring();
  };
  q<HTMLSelectElement>('#dz-st-weapon').onchange = () => studioWeapon(q<HTMLSelectElement>('#dz-st-weapon').value);
  q<HTMLInputElement>('#dz-st-ik').onchange = () => {
    studioIk = q<HTMLInputElement>('#dz-st-ik').checked;
    studioDraft.footIk = studioIk;
    const model = studioModel();
    if (!model) return;
    if (!studioIk) {
      const hips = studioHips();
      if (hips && studioHipsRest) hips.position.copy(studioHipsRest);
      return;
    }
    settleStudioFeet(model);
  };
  const tune = () => { readDraft(); if (studioTarget) studioTarget.visible = studioDraft.facingMode !== 'keep'; };
  q<HTMLSelectElement>('#dz-st-face').onchange = tune;
  q<HTMLSelectElement>('#dz-st-mask').onchange = tune;
  q<HTMLInputElement>('#dz-st-loop').onchange = tune;
  pair('#dz-st-yawr', '#dz-st-yaw', tune);
  pair('#dz-st-finr', '#dz-st-fin', tune);
  pair('#dz-st-foutr', '#dz-st-fout', tune);
  pair('#dz-st-durr', '#dz-st-dur', tune);
  pair('#dz-st-speedr', '#dz-st-speed', tune);
  pair('#dz-st-timer', '#dz-st-time', () => {
    readDraft();
    studioTime = Math.min(studioDraft.duration, Math.max(0, parseFloat(q<HTMLInputElement>('#dz-st-time').value) || 0));
    stopCustomLibrary(studioHost(), 0);
    applyStudioAuthoring();
    renderStudioKeys();
  });
  q('#dz-st-play').onclick = () => {
    readDraft();
    const host = studioHost();
    if (!previewCustomClip(host, studioDraft, studioTarget)) { status('Niente da riprodurre.', true); return; }
    status('Play: sfuma in entrata, poi in uscita se non è in loop.');
  };
  q('#dz-st-stop').onclick = () => stopCustomLibrary(studioHost());
  q('#dz-st-addk').onclick = () => {
    readDraft();
    if (studioDraft.category !== 'anim') return;
    const model = studioModel();
    if (!model) return;
    const t = Math.round(studioTime * 100) / 100;
    const bones = captureBones(model);
    const i = studioDraft.frames.findIndex((f) => Math.abs(f.time - t) < 0.03);
    if (i >= 0) studioDraft.frames[i] = { time: t, bones };
    else studioDraft.frames.push({ time: t, bones });
    studioDraft.frames.sort((a, b) => a.time - b.time);
    markDirty();
    renderStudioKeys();
    status('Keyframe a ' + t.toFixed(2) + 's.');
  };
  q('#dz-st-delk').onclick = () => {
    if (studioDraft.category !== 'anim' || studioDraft.frames.length < 2) return;
    studioDraft.frames = studioDraft.frames.filter((f) => Math.abs(f.time - studioTime) >= 0.03);
    if (!studioDraft.frames.length) studioDraft.frames.push({ time: 0, bones: {} });
    markDirty();
    renderStudioKeys();
  };
  q('#dz-st-copy').onclick = () => { copiedStudio = sampleFrame(studioDraft, studioTime); status('Frame copiato.'); };
  q('#dz-st-paste').onclick = () => {
    if (!copiedStudio) return;
    const key = studioKey();
    key.bones = JSON.parse(JSON.stringify(copiedStudio));
    markDirty();
    applyStudioAuthoring();
    renderStudioKeys();
  };
}

// ---------------------------------------------------------------- UI
const LIGHT_FIELDS: [keyof LightPreset, string, number, number, number][] = [
  ['h', 'Ora di questo momento', 0, 24, 0.25],
  ['sunAz', 'Sole: direzione (°)', 0, 360, 1], ['sunEl', 'Sole: altezza (°)', -20, 85, 0.5], ['sunI', 'Sole: intensità', 0, 5, 0.05],
  ['moonAz', 'Luna: direzione (°)', 0, 360, 1], ['moonEl', 'Luna: altezza (°)', -20, 85, 0.5], ['moonI', 'Luna: intensità', 0, 1.5, 0.01],
  ['ambI', 'Luce ambiente', 0, 2, 0.01], ['envI', 'Luce del cielo (riflessi)', 0, 1.5, 0.01], ['fogDen', 'Nebbia: densità', 0, 0.03, 0.0005],
  ['exposure', 'Luminosità (esposizione)', 0.3, 2.5, 0.01], ['contrast', 'Contrasto', 0.7, 1.5, 0.01], ['sat', 'Saturazione', 0, 1.5, 0.01],
  ['cold', 'Tono freddo', 0, 1, 0.01], ['shafts', 'Raggi di luce', 0, 3, 0.05],
];
const LIGHT_COLORS: [keyof LightPreset, string][] = [['sunCol', 'Colore sole'], ['moonCol', 'Colore luna'], ['sky', 'Colore cielo'], ['ground', 'Luce dal suolo'], ['fogCol', 'Colore nebbia']];
const NAMES: Record<PresetKey, string> = { mattina: 'Mattina', pomeriggio: 'Pomeriggio', sera: 'Sera', notte: 'Notte' };
let tab: PresetKey = 'mattina';
const WEATHER_PREVIEW: Record<string, { wind: number; snow: number; fog: number } | null> = {
  'Tempo attuale': null, Sereno: { wind: 0.12, snow: 0, fog: 0.15 }, 'Nevicata leggera': { wind: 0.3, snow: 0.45, fog: 0.35 },
  'Nebbia fitta': { wind: 0.06, snow: 0.08, fog: 1 }, 'Vento gelido': { wind: 0.85, snow: 0.18, fog: 0.25 }, 'Bufera di neve': { wind: 1, snow: 1, fog: 0.8 },
};

function row(label: string, inner: string) { return `<label class="dz-row"><span>${label}</span>${inner}</label>`; }
let camFill = false;
function fillGameCam() {
  if (!root || camFill) return;
  camFill = true;
  const c = level.cam;
  const put = (id: string, v: number) => {
    const s = (Math.round(v * 10) / 10).toString();
    const n = root.querySelector('#' + id) as HTMLInputElement | null;
    const r = root.querySelector('#' + id + 'r') as HTMLInputElement | null;
    if (n && document.activeElement !== n) n.value = s;
    if (r && document.activeElement !== r) r.value = s;
  };
  put('dz-camd', c.dist); put('dz-camy', c.yaw); put('dz-camp', c.pitch);
  camFill = false;
}
function writeGameCam(id: string, v: number) {
  if (!isFinite(v)) return;
  const c = level.cam;
  if (id === 'dz-camd') c.dist = THREE.MathUtils.clamp(v, 8, 70);
  else if (id === 'dz-camy') c.yaw = ((v % 360) + 360) % 360;
  else if (id === 'dz-camp') c.pitch = THREE.MathUtils.clamp(v, 12, 78);
  markDirty();
}
let packFill = false;
const packPrevS = new THREE.Vector3(1, 1, 1);
function fillPackFields() {
  if (!P.pack || !root) return;
  packFill = true;
  const set = (id: string, v: number) => {
    const s = String(Math.round(v * 1000) / 1000);
    const n = root.querySelector('#' + id) as HTMLInputElement | null;
    const r = root.querySelector('#' + id + 'r') as HTMLInputElement | null;
    if (n) n.value = s;
    if (r) r.value = s;
  };
  set('dz-pkpx', P.pack.position.x); set('dz-pkpy', P.pack.position.y); set('dz-pkpz', P.pack.position.z);
  const e = new THREE.Euler().setFromQuaternion(P.pack.quaternion, 'YXZ');
  set('dz-pkrx', THREE.MathUtils.radToDeg(e.x)); set('dz-pkry', THREE.MathUtils.radToDeg(e.y)); set('dz-pkrz', THREE.MathUtils.radToDeg(e.z));
  set('dz-pks', (P.pack.scale.x + P.pack.scale.y + P.pack.scale.z) / 3);
  const bone = root.querySelector('#dz-pkbone') as HTMLSelectElement | null;
  if (bone && P.pack.parent?.name) bone.value = P.pack.parent.name;
  packFill = false;
  packPrevS.copy(P.pack.scale);
}
function applyPackFields() {
  if (packFill || !P.pack) return;
  const num = (id: string) => parseFloat((root.querySelector('#' + id) as HTMLInputElement).value);
  const bone = (root.querySelector('#dz-pkbone') as HTMLSelectElement).value;
  if (P.pack.parent?.name !== bone) movePackBone(bone);
  const px = num('dz-pkpx'), py = num('dz-pkpy'), pz = num('dz-pkpz');
  if ([px, py, pz].every((n) => isFinite(n))) P.pack.position.set(px, py, pz);
  const rx = num('dz-pkrx'), ry = num('dz-pkry'), rz = num('dz-pkrz');
  if ([rx, ry, rz].every((n) => isFinite(n))) {
    P.pack.quaternion.setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(rx), THREE.MathUtils.degToRad(ry), THREE.MathUtils.degToRad(rz), 'YXZ'));
  }
  const sc = num('dz-pks');
  if (isFinite(sc) && sc > 0.01) P.pack.scale.setScalar(sc);
  packPrevS.copy(P.pack.scale);
  touchPack();
}
function onPackMoved() {
  if (!P.pack) return;
  const uni = (root.querySelector('#dz-pkuni') as HTMLInputElement | null)?.checked !== false;
  if (uni) {
    const s = P.pack.scale;
    const dx = Math.abs(s.x - packPrevS.x), dy = Math.abs(s.y - packPrevS.y), dz = Math.abs(s.z - packPrevS.z);
    const v = dx >= dy && dx >= dz ? s.x : dy >= dz ? s.y : s.z;
    if (v > 0.01) s.setScalar(v);
  }
  touchPack();
  fillPackFields();
}
function framePack() {
  dbg.target.set(P.pos.x, P.pos.y + 1.35, P.pos.z);
  dbg.yaw = P.heading + Math.PI;
  dbg.pitch = 0.32;
  dbg.dist = 3.2;
}
function enterPackEdit() {
  leaveVehicleEdit();
  if (P.inCar) { exitCar(); notify('Sei sceso dal mezzo per sistemare lo zaino.'); }
  if (P.dead) { status('Non si sistema lo zaino da morti.', true); return; }
  select(null);
  poseIdleForPack();
  setPackEditing(true);
  if (!P.pack) { status('Il modello dello zaino non si è caricato.', true); return; }
  packGizmo = true;
  framePack();
  tc.attach(P.pack);
  tc.setSize(0.62);
  tc.getHelper().visible = true;
  setMode('translate');
  (root.querySelector('#dz-pkuni') as HTMLInputElement).checked = Math.abs(P.pack.scale.x - P.pack.scale.y) < 0.001 && Math.abs(P.pack.scale.x - P.pack.scale.z) < 0.001;
  fillPackFields();
}
function leavePackEdit() {
  packGizmo = false;
  setPackEditing(false);
  if (P.pack && tc.object === P.pack) tc.detach();
  tc.setSize(0.9);
  tc.getHelper().visible = dbg.on && !!sel;
}
const RIFLE_LABEL: Record<string, string> = {
  Aim: 'Mira', AimWalk: 'Mira e camminata', Walk: 'Camminata', Jog: 'Corsa', Sprint: 'Sprint', Shoot: 'Sparo',
  Idle: 'Idle', Axe: 'Colpo', Chop: 'Taglio', Attack: 'Attacco', Colpo2: 'Colpo2',
};
let rifleFill = false;
const riflePrevS = new THREE.Vector3(1, 1, 1);
let giftedRifle = 0;
let giftedBow = 0;
let giftedArrows = 0;
let giftedAmmo = 0;
function fillRifleFields() {
  const g = readRifleGrip();
  if (!g || !root) return;
  rifleFill = true;
  const set = (id: string, v: number) => {
    const s = String(Math.round(v * 1000) / 1000);
    const n = root.querySelector('#' + id) as HTMLInputElement | null;
    const r = root.querySelector('#' + id + 'r') as HTMLInputElement | null;
    if (n) n.value = s;
    if (r) r.value = s;
  };
  set('dz-rfpx', g.p[0]); set('dz-rfpy', g.p[1]); set('dz-rfpz', g.p[2]);
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion(g.q[0], g.q[1], g.q[2], g.q[3]), 'YXZ');
  set('dz-rfrx', THREE.MathUtils.radToDeg(e.x)); set('dz-rfry', THREE.MathUtils.radToDeg(e.y)); set('dz-rfrz', THREE.MathUtils.radToDeg(e.z));
  set('dz-rfs', (g.s[0] + g.s[1] + g.s[2]) / 3);
  const bone = root.querySelector('#dz-rfbone') as HTMLSelectElement | null;
  if (bone) bone.value = g.bone;
  rifleFill = false;
  const w = gun();
  if (w) riflePrevS.copy(w.scale);
}
function applyRifleFields() {
  const w = gun();
  if (rifleFill || !w) return;
  const num = (id: string) => parseFloat((root.querySelector('#' + id) as HTMLInputElement).value);
  const bone = (root.querySelector('#dz-rfbone') as HTMLSelectElement).value;
  if (w.parent?.name !== bone) moveRifleBone(bone);
  const px = num('dz-rfpx'), py = num('dz-rfpy'), pz = num('dz-rfpz');
  if ([px, py, pz].every((n) => isFinite(n))) w.position.set(px, py, pz);
  const rx = num('dz-rfrx'), ry = num('dz-rfry'), rz = num('dz-rfrz');
  if ([rx, ry, rz].every((n) => isFinite(n))) {
    w.quaternion.setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(rx), THREE.MathUtils.degToRad(ry), THREE.MathUtils.degToRad(rz), 'YXZ'));
  }
  const sc = num('dz-rfs');
  if (isFinite(sc) && sc > 0.01) w.scale.setScalar(sc);
  riflePrevS.copy(w.scale);
  rememberRifleGrip();
}
function onRifleMoved() {
  if (armPick) {
    const bone = tc.object;
    if (bone) rememberArmBone(bone);
    syncFreezeBox();
    return;
  }
  const w = gun();
  if (!w) return;
  const uni = (root.querySelector('#dz-rfuni') as HTMLInputElement | null)?.checked !== false;
  if (uni) {
    const s = w.scale;
    const dx = Math.abs(s.x - riflePrevS.x), dy = Math.abs(s.y - riflePrevS.y), dz = Math.abs(s.z - riflePrevS.z);
    const v = dx >= dy && dx >= dz ? s.x : dy >= dz ? s.y : s.z;
    if (v > 0.01) s.setScalar(v);
  }
  rememberRifleGrip();
  fillRifleFields();
}
function frameRifle() {
  dbg.target.set(P.pos.x, P.pos.y + 1.2, P.pos.z);
  dbg.yaw = P.heading + Math.PI;
  dbg.pitch = 0.15;
  dbg.dist = 2.6;
}
function syncFreezeBox() {
  const s = armFreezeState();
  const right = root.querySelector('#dz-rffreeze-r') as HTMLInputElement | null;
  const left = root.querySelector('#dz-rffreeze-l') as HTMLInputElement | null;
  if (right) right.checked = s.right;
  if (left) left.checked = s.left;
  const held = new Set(boneFreezeState());
  for (const n of ARM_BONES) {
    const el = root.querySelector('#dz-rffreeze-' + n) as HTMLInputElement | null;
    if (el) el.checked = held.has(n);
  }
}
function markRiflePlay(on: boolean) {
  const play = root.querySelector('#dz-rfplay') as HTMLButtonElement | null;
  const stop = root.querySelector('#dz-rfstop') as HTMLButtonElement | null;
  if (play) play.classList.toggle('on', on);
  if (stop) stop.classList.toggle('on', !on);
}
function pickRifleAnim(name: string, keep = true) {
  if (keep) rememberRifleGrip();
  if (!showRifleClip(name, true)) { status('Questa animazione non è nel player.', true); return; }
  setRiflePaused(true);
  markRiflePlay(false);
  syncFreezeBox();
  root.querySelectorAll<HTMLElement>('#dz-rfanims button').forEach((b) => b.classList.toggle('on', b.dataset.ra === name));
  fillRifleFields();
  syncYawField();
  syncLaserRow();
  armPick = '';
  syncColpoRow();
  tc.setSpace('world');
  const w = gun();
  if (w) { tc.attach(w); tc.setSize(0.55); tc.getHelper().visible = true; }
  renderArmButtons();
}
function renderRifleAnims() {
  const box = root.querySelector('#dz-rfanims') as HTMLElement | null;
  if (!box) return;
  const cur = rifleEditorClip();
  const names = clipNames();
  box.innerHTML = names.map((n) => {
    const legs = fitAnim()?.acts.NativeWalk || fitAnim()?.acts.Walk;
    const ok = n === 'Colpo2' ? true : n === 'AimWalk' ? !!(legs && fitAnim()?.acts.Aim) : !!fitAnim()?.acts[n];
    return `<button data-ra="${n}" class="${n === cur ? 'on' : ''}" ${ok ? '' : 'disabled'}>${RIFLE_LABEL[n] ?? n}${ok ? '' : ' (manca)'}</button>`;
  }).join('');
  box.querySelectorAll<HTMLButtonElement>('button[data-ra]').forEach((b) => (b.onclick = () => pickRifleAnim(b.dataset.ra!)));
  syncColpoRow();
}
function syncColpoRow() {
  const row = root.querySelector('#dz-colpogait') as HTMLElement | null;
  const tl = root.querySelector('#dz-colpotl') as HTMLElement | null;
  const on = rifleEditorClip() === 'Colpo2';
  if (row) row.style.display = on ? '' : 'none';
  if (tl) tl.style.display = on ? '' : 'none';
  if (!on) return;
  const gait = colpoGaitName();
  row?.querySelectorAll<HTMLButtonElement>('button[data-cg]').forEach((b) => b.classList.toggle('on', b.dataset.cg === gait));
  const dur = colpoDur();
  const time = colpoTime();
  const durN = root.querySelector('#dz-colpodur') as HTMLInputElement | null;
  const durR = root.querySelector('#dz-colpodurr') as HTMLInputElement | null;
  const timN = root.querySelector('#dz-colpot') as HTMLInputElement | null;
  const timR = root.querySelector('#dz-colpotr') as HTMLInputElement | null;
  if (durN) durN.value = String(dur);
  if (durR) durR.value = String(dur);
  if (timR) { timR.max = String(dur); timR.value = String(Math.min(dur, time)); }
  if (timN) { timN.max = String(dur); timN.value = String(Math.round(Math.min(dur, time) * 100) / 100); }
  const box = root.querySelector('#dz-colpoframes') as HTMLElement | null;
  if (!box) return;
  const keys = colpoKeyTimes();
  box.innerHTML = keys.length
    ? keys.map((t) => `<button type="button" data-ct="${t}" class="${Math.abs(t - time) < 0.03 ? 'on' : ''}">${t.toFixed(2)}s</button>`).join('')
    : '<span class="dz-help">Nessun frame. Muovi un arto, o segna tutti.</span>';
  box.querySelectorAll<HTMLButtonElement>('button[data-ct]').forEach((b) => (b.onclick = () => {
    setRiflePaused(true);
    markRiflePlay(false);
    setColpoTime(parseFloat(b.dataset.ct || '0'));
    syncColpoRow();
  }));
}
const ARM_LABEL: Record<string, string> = {
  RightShoulder: 'Spalla dx', RightUpperArm: 'Braccio dx', RightLowerArm: 'Avambraccio dx', RightHand: 'Mano dx',
  LeftShoulder: 'Spalla sx', LeftUpperArm: 'Braccio sx', LeftLowerArm: 'Avambraccio sx', LeftHand: 'Mano sx',
  Spine: 'Busto', Chest: 'Petto', UpperChest: 'Petto alto',
};
let armPick = '';
function renderArmButtons() {
  const box = root.querySelector('#dz-rfarms') as HTMLElement | null;
  if (!box) return;
  const torso = rifleEditorClip() === 'Aim' || rifleEditorClip() === 'AimWalk' || rifleEditorClip() === 'Shoot' || rifleEditorClip() === 'Colpo2' ? TORSO_BONES : [];
  const bones = [...torso, ...ARM_BONES];
  box.innerHTML = `<button data-arm="" class="${armPick ? '' : 'on'}">Arma</button>` + bones.map((b) => `<button data-arm="${b}" class="${armPick === b ? 'on' : ''}">${ARM_LABEL[b]}</button>`).join('');
  box.querySelectorAll<HTMLButtonElement>('button[data-arm]').forEach((b) => (b.onclick = () => pickArm(b.dataset.arm || '')));
}
function pickArm(name: string) {
  armPick = name;
  if (!name) {
    tc.setSpace('world');
    tc.setSize(0.55);
    const held = gun();
    if (held) tc.attach(held);
    setMode('translate');
  } else {
    const model = fitModel();
    const bone = model && findBone(model, name);
    if (!bone) { status('Osso non trovato.', true); armPick = ''; renderArmButtons(); return; }
    setRiflePaused(true);
    markRiflePlay(false);
    const torso = (TORSO_BONES as readonly string[]).includes(name);
    tc.setSpace('local');
    tc.attach(bone);
    tc.setSize(torso ? 0.7 : 0.4);
    tc.getHelper().visible = true;
    setMode('rotate');
    if (torso) rememberArmBone(bone);
  }
  renderArmButtons();
}
function syncYawField() {
  const row = root.querySelector('#dz-rfyawrow') as HTMLElement | null;
  const bow = mainTab === 'bow';
  if (row) row.style.display = bow ? '' : 'none';
  if (!bow) return;
  const deg = String(poseYawDeg());
  const n = root.querySelector('#dz-rfyaw') as HTMLInputElement | null;
  const r = root.querySelector('#dz-rfyawr') as HTMLInputElement | null;
  if (n) n.value = deg;
  if (r) r.value = deg;
}
function onYaw(v: number) {
  if (!isFinite(v)) return;
  const deg = Math.max(-180, Math.min(180, v));
  const n = root.querySelector('#dz-rfyaw') as HTMLInputElement | null;
  const r = root.querySelector('#dz-rfyawr') as HTMLInputElement | null;
  if (n) n.value = String(deg);
  if (r) r.value = String(deg);
  setPoseYaw(deg);
}
function gun(): THREE.Object3D | null { return fitWeapon(); }
function laserWho(): 'player' | 'enemy' {
  return mainTab === 'enemy' ? 'enemy' : 'player';
}
function laserPoseOn() {
  const clip = rifleEditorClip();
  const pose = clip === 'Aim' || clip === 'AimWalk' || clip === 'Shoot';
  if (!pose) return false;
  if (mainTab === 'enemy') return enemyTool === 'rifle';
  return mainTab === 'rifle';
}
let laserFill = false;
function editorLaser() {
  const box = root?.querySelector('#dz-rflaser') as HTMLInputElement | null;
  return !!(box && box.checked && laserPoseOn());
}
function syncLaserRow() {
  const on = laserPoseOn();
  const box = root.querySelector('#dz-rflaserbox') as HTMLElement | null;
  if (box) box.style.display = on ? '' : 'none';
  if (!on) { paintPoseLaser(false, '', 'player', null, null); return; }
  const fit = readLaserFit(rifleEditorClip(), laserWho());
  laserFill = true;
  const h = String(fit.h);
  const n = root.querySelector('#dz-rflaserh') as HTMLInputElement | null;
  const r = root.querySelector('#dz-rflaserhr') as HTMLInputElement | null;
  const gunBox = root.querySelector('#dz-rflasergun') as HTMLInputElement | null;
  const lenRow = root.querySelector('#dz-rflaserlenrow') as HTMLElement | null;
  const lenN = root.querySelector('#dz-rflaserlen') as HTMLInputElement | null;
  const lenR = root.querySelector('#dz-rflaserlenr') as HTMLInputElement | null;
  if (n) n.value = h;
  if (r) r.value = h;
  if (gunBox) gunBox.checked = fit.gun;
  if (lenRow) lenRow.style.display = laserWho() === 'enemy' ? '' : 'none';
  if (lenN) lenN.value = String(fit.len);
  if (lenR) lenR.value = String(fit.len);
  laserFill = false;
}
function onLaserFit() {
  if (laserFill || !laserPoseOn()) return;
  const n = root.querySelector('#dz-rflaserh') as HTMLInputElement | null;
  const gunBox = root.querySelector('#dz-rflasergun') as HTMLInputElement | null;
  const lenN = root.querySelector('#dz-rflaserlen') as HTMLInputElement | null;
  const h = Math.max(-0.8, Math.min(1.2, parseFloat(n?.value || '0') || 0));
  const len = Math.max(0.05, Math.min(12, parseFloat(lenN?.value || '12') || 12));
  writeLaserFit(rifleEditorClip(), h, !!gunBox?.checked, laserWho(), len);
}
let enemyTool: 'rifle' | 'axe' = 'rifle';
let bowPart: 'bow' | 'arrow' = 'bow';
function enterRifleEdit() {
  rememberRifleGrip();
  leavePackEdit();
  leaveVehicleEdit();
  if (P.inCar) exitCar();
  if (P.dead) { status('Non si sistema l\'arma da morti.', true); return; }
  const who = mainTab === 'enemy' ? 'enemy' as const : 'player' as const;
  const tool = mainTab === 'axe' ? 'axe' as const : mainTab === 'enemy' ? enemyTool : mainTab === 'bow' ? bowPart : 'rifle' as const;
  useFit(who, tool);
  const panel = root.querySelector('#dz-gearpanel');
  const host = mainTab === 'axe' ? root.querySelector('#dz-axhost') : mainTab === 'enemy' ? root.querySelector('#dz-enhost') : mainTab === 'bow' ? root.querySelector('#dz-bowhost') : root.querySelector('section[data-p=rifle]');
  if (panel && host) host.appendChild(panel);
  const help = root.querySelector('#dz-gearhelp');
  if (help) help.textContent = who === 'enemy'
    ? (tool === 'axe'
      ? 'Nemici con l\'ascia. Colpo2 la fai tu, frame per frame, solo braccia e busto. Durata da 1 a 5 secondi. Fermo, Camminata, Corsa e Sprint sono solo le gambe. Salva agganci, poi Salva il mondo: in partita l\'attacco è questa. Il danno arriva verso metà della durata.'
      : 'Nemici col fucile. Su Mira, Mira e camminata e Sparo: Altezza, Lunghezza dal petto e Parti dall\'arma. Il pallino è il player. Salva agganci, poi Salva il mondo: in partita il laser resta quello.')
    : tool === 'axe' ? 'Ascia del player. Pose sue, non quelle del fucile.'
    : tool === 'arrow' ? 'Freccia del player. Posizione, rotazione e scala sue, per ogni animazione del fucile. Le braccia restano quelle dell\'arco.'
    : tool === 'bow' ? 'Arco del player. Stesse animazioni del fucile, pose sue, separate da ascia e fucile. La freccia si sistema a parte.'
    : 'Fucile del player. Su Mira, Mira e camminata e Sparo il Laser è solo una guida: Altezza e Parti dall\'arma, il pallino è il centro del mirino. In partita il player non ha il laser. Salva agganci, poi Salva il mondo.';
  const w = gun();
  if (!w) { status('Il modello non si è caricato.', true); return; }
  if (who === 'enemy') placeEnemy(P.pos, P.heading);
  else clearEnemy();
  select(null);
  setRifleEditing(true);
  rifleGizmo = true;
  frameRifle();
  tc.attach(w);
  tc.setSize(0.55);
  tc.getHelper().visible = true;
  setMode('translate');
  renderRifleAnims();
  renderArmButtons();
  const names = clipNames();
  const anim = fitAnim();
  const first = names.find((n) => anim?.acts[n]) ?? names[0];
  pickRifleAnim(rifleEditorClip() && anim?.acts[rifleEditorClip()] ? rifleEditorClip() : first, false);
  syncLaserRow();
  const uni = root.querySelector('#dz-rfuni') as HTMLInputElement | null;
  if (uni) uni.checked = Math.abs(w.scale.x - w.scale.y) < 0.001 && Math.abs(w.scale.x - w.scale.z) < 0.001;
}
function leaveRifleEdit() {
  rememberRifleGrip();
  paintPoseLaser(false, '', 'player', null, null);
  rifleGizmo = false;
  armPick = '';
  tc.setSpace('world');
  setRifleEditing(false);
  clearEnemy();
  if (!riflePreviewOn()) dropEditorGift();
  releaseEditorWeapon();
  if (tc.object) tc.detach();
  tc.setSize(0.9);
  if (P.model) P.model.rotation.y = 0;
  tc.getHelper().visible = dbg.on && !!sel;
}
function dropEditorGift() {
  if (giftedRifle && G.inv.count('rifle')) G.inv.remove('rifle', giftedRifle);
  if (giftedAmmo && G.inv.count('ammo')) G.inv.remove('ammo', giftedAmmo);
  if (giftedBow && G.inv.count('bow')) G.inv.remove('bow', giftedBow);
  if (giftedArrows && G.inv.count('arrow')) G.inv.remove('arrow', giftedArrows);
  giftedRifle = 0; giftedAmmo = 0; giftedBow = 0; giftedArrows = 0;
  if (G.held === 'rifle' && !G.inv.count('rifle')) setHeld(G.inv.count('axe') ? 'axe' : 'none');
  if (G.held === 'bow' && !G.inv.count('bow')) setHeld(G.inv.count('axe') ? 'axe' : 'none');
}
let vehFill = false;
const vehPrevS = new THREE.Vector3(1, 1, 1);
type VehSnap = { battery: boolean; parts: number; fuelIn: boolean; hp: number; fuel: number; repaired: boolean; drove: boolean; pose: VehicleSpawn };
let vehTest: VehSnap | null = null;
function wrapDeg(rad: number) {
  const d = THREE.MathUtils.radToDeg(rad);
  return Math.round(((((d + 180) % 360) + 360) % 360 - 180) * 10) / 10;
}
function fillVehicleFields() {
  if (!root) return;
  vehFill = true;
  const set = (id: string, v: number) => {
    const s = String(Math.round(v * 1000) / 1000);
    const n = root.querySelector('#' + id) as HTMLInputElement | null;
    const r = root.querySelector('#' + id + 'r') as HTMLInputElement | null;
    if (n) n.value = s;
    if (r) r.value = s;
  };
  set('dz-vhx', car.pos.x); set('dz-vhz', car.pos.z); set('dz-vhy', wrapDeg(car.heading)); set('dz-vhs', car.obj.scale.x || 1);
  vehFill = false;
}
function carYaw() {
  car.obj.updateMatrix();
  const e = car.obj.matrix.elements;
  return Math.atan2(e[8], e[10]);
}
function applyVehicleFields() {
  if (vehFill) return;
  const num = (id: string) => parseFloat((root.querySelector('#' + id) as HTMLInputElement).value);
  const x = num('dz-vhx'), z = num('dz-vhz'), deg = num('dz-vhy'), s = num('dz-vhs');
  if (![x, z, deg, s].every((n) => isFinite(n))) return;
  poseVehicle(x, z, THREE.MathUtils.degToRad(deg), s);
  touchVehicle();
  markDirty();
  vehPrevS.copy(car.obj.scale);
}
function onVehicleMoved() {
  const s = car.obj.scale;
  let sc = s.x || 1;
  if (tc.mode === 'scale') {
    const uni = (root.querySelector('#dz-vhuni') as HTMLInputElement | null)?.checked !== false;
    if (uni) {
      const dx = Math.abs(s.x - vehPrevS.x), dy = Math.abs(s.y - vehPrevS.y), dz = Math.abs(s.z - vehPrevS.z);
      const v = dx >= dy && dx >= dz ? s.x : dy >= dz ? s.y : s.z;
      if (v > 0.05) sc = v;
    } else sc = (s.x + s.y + s.z) / 3;
    vehPrevS.set(s.x, s.y, s.z);
  }
  poseVehicle(car.obj.position.x, car.obj.position.z, carYaw(), sc);
  if (tc.mode !== 'scale') vehPrevS.copy(car.obj.scale);
  touchVehicle();
  markDirty();
  fillVehicleFields();
  if (bedOn) for (const g of bedGhosts) g.scale.setScalar(cargoScale(bedKind) / Math.max(0.2, car.obj.scale.x || 1));
}
function frameVehicle() {
  dbg.target.set(car.pos.x, car.pos.y + 1.4, car.pos.z);
  dbg.yaw = car.heading + Math.PI;
  dbg.pitch = 0.42;
  dbg.dist = Math.max(12, 14 * (car.obj.scale.x || 1));
}
function enterVehicleEdit() {
  leavePackEdit();
  if (P.inCar) exitCar();
  if (P.dead) { status('Non si sistema il veicolo da morti.', true); return; }
  select(null);
  vehicleEditing = true;
  frameVehicle();
  tc.attach(car.obj);
  tc.setSize(1);
  tc.getHelper().visible = true;
  setMode('translate');
  const sc = car.obj.scale;
  (root.querySelector('#dz-vhuni') as HTMLInputElement).checked = Math.abs(sc.x - sc.y) < 0.001 && Math.abs(sc.x - sc.z) < 0.001;
  vehPrevS.copy(sc);
  fillVehicleFields();
}
function clearBed() {
  for (const g of bedGhosts) g.removeFromParent();
  bedGhosts.length = 0;
  bedGhost = null;
  bedOn = false;
  tc.space = 'world';
}
function showBed(kind: 'logs' | 'crates', index = 0) {
  clearBed();
  bedOn = true;
  bedKind = kind;
  const lay = ensureBed();
  const n = kind === 'logs' ? BED_LOGS : BED_CRATES;
  bedIndex = Math.max(0, Math.min(n - 1, index));
  for (let i = 0; i < n; i++) {
    const g = kind === 'logs' ? makeLogMesh() : makeCrateVisual();
    const s = lay[kind][i];
    g.position.set(s.x, s.y, s.z);
    g.rotation.set(s.rx, s.ry, s.rz);
    g.scale.setScalar(cargoScale(kind) / Math.max(0.2, car.obj.scale.x || 1));
    car.obj.add(g);
    bedGhosts.push(g);
  }
  bedGhost = bedGhosts[bedIndex];
  tc.space = 'local';
  tc.setSize(0.7);
  select(null);
  paintBedButtons();
}
function onBedMoved() {
  if (!bedGhost) return;
  const s = ensureBed()[bedKind][bedIndex];
  bedGhost.scale.setScalar(cargoScale(bedKind) / Math.max(0.2, car.obj.scale.x || 1));
  s.x = +bedGhost.position.x.toFixed(3);
  s.y = +bedGhost.position.y.toFixed(3);
  s.z = +bedGhost.position.z.toFixed(3);
  s.rx = +bedGhost.rotation.x.toFixed(4);
  s.ry = +bedGhost.rotation.y.toFixed(4);
  s.rz = +bedGhost.rotation.z.toFixed(4);
  markDirty();
}
function paintBedButtons() {
  const box = root?.querySelector('#dz-bed-list');
  if (!box) return;
  const n = bedKind === 'logs' ? BED_LOGS : BED_CRATES;
  const logsBtn = root.querySelector('#dz-bed-logs');
  const cratesBtn = root.querySelector('#dz-bed-crates');
  logsBtn?.classList.toggle('on', bedKind === 'logs');
  cratesBtn?.classList.toggle('on', bedKind === 'crates');
  box.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const b = document.createElement('button');
    b.textContent = String(i + 1);
    if (bedOn && i === bedIndex) b.className = 'on';
    const k = i;
    b.onclick = () => showBed(bedKind, k);
    box.appendChild(b);
  }
}
function leaveVehicleEdit() {
  const ghost = bedGhost;
  clearBed();
  vehicleEditing = false;
  if (tc.object === car.obj || (ghost && tc.object === ghost)) tc.detach();
  tc.setSize(0.9);
  tc.getHelper().visible = dbg.on && (!!sel || packGizmo);
}
function endVehicleTest() {
  setTestDrive(false);
  if (!vehTest) return;
  const t = vehTest; vehTest = null;
  poseVehicle(t.pose.x, t.pose.z, t.pose.h, t.pose.s);
  if (P.inCar) exitCar();
  G.car.battery = t.battery; G.car.parts = t.parts; G.car.fuelIn = t.fuelIn;
  car.hp = t.hp; car.fuel = t.fuel; car.speed = 0; car.running = false;
  G.flags.repaired = t.repaired; G.flags.drove = t.drove;
}
function startVehicleTest() {
  if (G.mode !== 'play') { status('Entra in partita, poi prova il veicolo.', true); return; }
  if (P.dead) { status('Non si prova il veicolo da morti.', true); return; }
  commitVehicle();
  setTestDrive(true);
  if (!vehTest) {
    vehTest = {
      battery: G.car.battery, parts: G.car.parts, fuelIn: G.car.fuelIn,
      hp: car.hp, fuel: car.fuel, repaired: !!G.flags.repaired, drove: !!G.flags.drove,
      pose: readVehicle(),
    };
  }
  G.car.battery = true; G.car.parts = 2; G.car.fuelIn = true;
  car.hp = 100; car.fuel = 100; car.speed = 0;
  if (!seatForVehicleTest()) { endVehicleTest(); status('Non riesco a metterti alla guida.', true); return; }
  toggle(false);
  notify('Fuoristrada di prova, già riparato. WASD per guidare. F9 per tornare: torna dov\'era e la riparazione di prova si annulla.', 'good');
}

function bindEditorDrag(panel: HTMLElement) {
  const head = panel.querySelector('.dz-head') as HTMLElement | null;
  if (!head) return;
  head.title = 'Trascina per spostare la finestra';
  head.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    const r = panel.getBoundingClientRect();
    panel.style.left = r.left + 'px';
    panel.style.top = r.top + 'px';
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
    panel.style.width = r.width + 'px';
    panel.style.height = r.height + 'px';
    const ox = e.clientX - r.left, oy = e.clientY - r.top;
    head.classList.add('dz-drag');
    const move = (ev: PointerEvent) => {
      const x = Math.min(window.innerWidth - 64, Math.max(-r.width + 90, ev.clientX - ox));
      const y = Math.min(window.innerHeight - 40, Math.max(0, ev.clientY - oy));
      panel.style.left = x + 'px';
      panel.style.top = y + 'px';
    };
    const up = () => {
      head.classList.remove('dz-drag');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });
}
function buildUI() {
  const pk = (label: string, id: string, a: number, b: number, st: number) => row(label, `<input type="range" id="${id}r" min="${a}" max="${b}" step="${st}"><input type="number" id="${id}" step="${st}">`);
  root = $(`<div class="dz" style="display:none">
    <div class="dz-head"><b>DEBUG · EDITOR</b><span id="dz-status"></span><button id="dz-exit" title="Esci (F9)">✕</button></div>
    <div class="dz-tabs"><button data-t="vehicle" class="dz-tab-car">Veicolo</button><button data-t="map" class="on">Mappa</button><button data-t="models">Modelli</button><button data-t="buildings">Edifici</button><button data-t="roads">Strade</button><button data-t="sculpt">Terreno</button><button data-t="grass">Erba</button><button data-t="nav">Navigazione AI</button><button data-t="gates">Pareti invisibili</button><button data-t="shelter">Zona Riparo</button><button data-t="cover">Zone Copertura</button><button data-t="baracca">Baracca</button><button data-t="ents">Entità</button><button data-t="pack">Zaino</button><button data-t="rifle">Fucile</button><button data-t="bow">Arco</button><button data-t="axe">Ascia</button><button data-t="enemy">Nemici</button><button data-t="studio">Studio Pose & Animazioni</button><button data-t="light">Luce</button><button data-t="camera">Camera</button><button data-t="fx">EFFETTI</button><button data-t="ui">Interfaccia</button><button data-t="save">Salva</button></div>
    <div class="dz-body">
      <section data-p="map">
        <div class="dz-help">Trascina per muoverti · tasto destro (o Shift) per ruotare la visuale · rotella per lo zoom · WASD/frecce per scorrere · Q per girare · E posizione · R rotazione · Ctrl+C copia · Ctrl+V incolla · clic su qualsiasi elemento per sceglierlo</div>
        <div class="dz-btns"><button id="dz-addp" data-prev="tree_pine">+ Abete</button><button id="dz-addd" data-prev="tree_dead">+ Albero secco</button><button id="dz-addaxe" data-prev="prev_axe">+ Ascia del giocatore</button></div>
        <div class="dz-btns">${LIBRARY.map((l) => `<button data-lib="${l.id}" data-prev="${l.id}">+ ${esc(l.name)}</button>`).join('')}<button id="dz-addfire" data-prev="prev_fire">+ Falò</button></div>
        <div class="dz-help">Passa il mouse su un oggetto per vederlo prima di piazzarlo.</div>
        <details class="dz-clear dz-scale"><summary>Dimensione della mappa</summary>
          <label class="dz-row"><span>Scala</span><select id="dz-mscale"><option value="1">1× · 500 m</option><option value="1.5">1,5× · 750 m</option><option value="2">2× · 1 km</option><option value="3">3× · 1,5 km</option><option value="4">4× · 2 km</option></select></label>
          <div class="dz-btns"><button id="dz-mapply">Applica e ricarica</button></div>
          <div class="dz-help">Valle, montagne, lago e luoghi si allontanano tra loro; case e oggetti restano della stessa misura. Gli alberi aggiunti da te vengono spostati in proporzione; le modifiche a ciò che c'era già (alberi, rocce, erba) si azzerano. Le mappe molto grandi impiegano qualche secondo in più a caricarsi.</div>
        </details>
        <details class="dz-clear"><summary>Svuota mappa</summary>
          <label class="dz-row"><span>Alberi della mappa</span><input type="checkbox" id="dz-ct" checked></label>
          <label class="dz-row"><span>Rocce</span><input type="checkbox" id="dz-cr" checked></label>
          <label class="dz-row"><span>Cespugli ed erba</span><input type="checkbox" id="dz-cp" checked></label>
          <div class="dz-btns"><button id="dz-clear" class="warn">Svuota</button><button id="dz-unclear">Ripristina elementi</button></div>
          <div class="dz-help">Alberi, cespugli, case, tende e tutto quello che selezioni resta. Salva il mondo e rimane in ogni partita.</div>
        </details>
        <div id="dz-nosel" class="dz-help">Nessun elemento scelto. Clicca una casa, una tenda, una cassa, un albero o una roccia. E posizione, R rotazione, 1 sposta, 2 ruota, 3 scala, Canc elimina, Ctrl+C/V copia.</div>
        <details class="dz-clear" id="dz-fixlist"><summary>Case, tende, casse e falò</summary><div id="dz-fixrows"></div></details>
      </section>
      <section data-p="models" style="display:none">
        <div class="dz-drop" id="dz-drop">Trascina qui un file <b>.glb</b><br><button id="dz-glbpick">Scegli file…</button><input type="file" id="dz-glb" accept=".glb,model/gltf-binary" multiple style="display:none"></div>
        <div class="dz-help">Il modello resta in questo browser. Poi lo aggiungi alla mappa e gli dai le opzioni. Per metterlo nel gioco per tutti, mandami il file .glb in chat insieme al livello esportato.</div>
        <label class="dz-row"><span>Cerca</span><input type="text" id="dz-msearch" placeholder="nome del modello"></label>
        <div id="dz-mlist"></div>
      </section>
      <section data-p="buildings" style="display:none">
        <div class="dz-btns"><button type="button" id="dz-int">Vista Interno (Taglia Tetto)</button></div>
        <div class="dz-help">Hangar, warehouse e case sono un modello solo, non diviso in pezzi. Quelli piazzati da qui sono già edifici esplorabili: in gioco il tetto si apre quando entri, e puoi passare dai portoni. La vista interno taglia ogni edificio a 1,8 m dalla base, così ci metti casse e falò col gizmo. Si spegne da sola quando chiudi l'editor.</div>
        <div id="dz-blist"></div>
      </section>
      <section data-p="roads" style="display:none">
        <div class="dz-help">Clic e trascina sul terreno per disegnare · rotella per lo zoom · tasto destro per ruotare · tasto centrale o WASD per spostarti · Ctrl+Z annulla l'ultima strada</div>
        <div class="dz-btns dz-rtool"><button data-rt="draw" class="on">✏️ Disegna</button><button data-rt="erase">🧽 Gomma</button></div>
        <div class="dz-btns dz-rtype">${ROAD_TYPES.map((n, i) => `<button data-ty="${i}" class="${i === 1 ? 'on' : ''}">${n}</button>`).join('')}</div>
        <div class="dz-btns dz-rshape">${ROAD_SHAPES.map((n, i) => `<button data-rsh="${i}" class="${i === 0 ? 'on' : ''}">${n}</button>`).join('')}</div>
        ${row('Larghezza (m)', '<input type="range" id="dz-rw" min="1.5" max="16" step="0.5" value="5"><em id="dz-rwv">5</em>')}
        ${row('Visibilità', '<input type="range" id="dz-ra" min="0" max="1" step="0.01" value="1"><em id="dz-rav">Piena</em>')}
        <label class="dz-row"><span>Erba secca ai lati</span><input type="checkbox" id="dz-rg" checked></label>
        <div class="dz-btns"><button id="dz-rundo">↶ Annulla ultima</button><button id="dz-rclear" class="warn">Cancella tutte le strade</button></div>
        <div class="dz-help">Sulla strada la neve alta sparisce e resta solo un velo sottile che non si riaccumula; ai lati cresce erba secca. Le forme valgono per fango, ghiaia e asfalto. Visibilità va da appena visibile a piena. Cespugli ed erba finiti sulla strada spariscono e tornano se la cancelli. Il terreno non si alza né si abbassa.</div>
      </section>
      <section data-p="sculpt" style="display:none">
        <div class="dz-help">Clic e trascina sul terreno · tasto destro per ruotare · tasto centrale o WASD per spostarti · Ctrl+Z annulla l'ultimo tratto. Il pennello squadrato segue la direzione della visuale. Il Pennello Neve non muove il suolo: Shift, mentre lo trascini, toglie la neve.</div>
        <div class="dz-btns dz-wtool"><button data-wt="brush" class="on">Pennello</button><button data-wt="snow">Pennello Neve</button><button data-wt="wall">Parete rocciosa</button><button data-wt="deck">Piano di appoggio</button><button data-wt="ramp">Rampa montana</button></div>
        <div id="dz-brushbox">
        <div class="dz-btns dz-sshape">${(() => { const b = SHAPES.map((n, i) => `<button data-sh="${i}" class="${i === 0 ? 'on' : ''}">${n}</button>`); b.splice(2, 0, '<button type="button" id="dz-grotta">Grotta</button>'); return b.join(''); })()}</div>
        <div id="dz-hrow">${row('Altezza (m)', '<input type="range" id="dz-sh" min="-6" max="30" step="0.5" value="6"><em id="dz-shv">+6</em>')}</div>
        <div id="dz-rampbox" style="display:none">
        ${row('Larghezza piano (m)', '<input type="range" id="dz-rpw" min="2" max="12" step="0.5" value="4.5"><em id="dz-rpwv">4.5</em>')}
        ${row('Scarpata laterale (m)', '<input type="range" id="dz-rpb" min="1.5" max="10" step="0.5" value="4"><em id="dz-rpbv">4</em>')}
        <label class="dz-check"><input type="checkbox" id="dz-rsnap" checked> Aggancia quota partenza al terreno</label>
        <div id="dz-rampwarn" class="dz-help"></div>
        <div class="dz-help">Clicca il punto A e poi B, oppure trascina. Un clic destro fermo annulla A; trascinando col destro ruoti la visuale. La linea segue la quota: verde sotto i 38°, arancione se il tratto è troppo corto o gli imbocchi sono troppo ripidi. Solo la carreggiata centrale si percorre. Le scarpate restano roccia non valicabile, come la montagna del pennello. Con l'aggancio, A sta sul suolo e il dislivello è quanto sale o scende B. Senza, entrambi i capi stanno a quell'altezza sopra il suolo locale. Grotta scava sul fianco ripido, come sulla montagna. Pennello Neve ci deposita e toglie la neve. Annulla ultimo, Ripristina tutto il terreno e Salva il mondo la tengono.</div>
        </div>
        <div id="dz-rrow">${row('Raggio (m)', '<input type="range" id="dz-sr" min="1.5" max="40" step="0.5" value="8"><em id="dz-srv">8</em>')}</div>
        <div id="dz-sculptrest">
        <div class="dz-btns"><button id="dz-sundo">↶ Annulla ultimo</button><button id="dz-sclear" class="warn">Ripristina tutto il terreno</button></div>
        <div class="dz-help">Altezza positiva: il terreno sale e, più sale, più la roccia esce dalla neve. Altezza negativa: scavi, e la buca si riempie d'acqua fino al bordo più basso. Case, baracche e campi restano in piano; alberi, rocce e oggetti seguono il terreno. Le montagne non si scalano.</div>
        </div>
        <div id="dz-caveopt" style="display:none">
        ${row('Raggio (m)', '<input type="range" id="dz-cvr" min="1.2" max="10" step="0.1" value="3.5"><em id="dz-cvrv">3.5</em>')}
        ${row('Intensità dello scavo (m)', '<input type="range" id="dz-cvi" min="2" max="18" step="0.5" value="8"><em id="dz-cviv">8</em>')}
        <div class="dz-btns"><button id="dz-cvundo">↶ Annulla grotta</button><button id="dz-cvclear" class="warn">Cancella le grotte</button></div>
        <div class="dz-help">Solo sulla facciata di una montagna fatta col pennello, o sul fianco ripido di una Rampa montana. Il cerchio si appoggia alla roccia e scava in orizzontale: buca la montagna, non il terreno della valle, e la montagna resta. Il player entra nel buco. Intensità è quanto va in fondo. Si salva con Salva il mondo.</div>
        </div>
        </div>
        <div id="dz-snowbox" style="display:none">
        <div class="dz-btns dz-ntool"><button data-nt="add" class="on">Aggiungi</button><button data-nt="erase">Rimuovi</button></div>
        <div class="dz-btns dz-nshape">${SNOW_SHAPES.map((n, i) => `<button data-nh="${i}" class="${i === 0 ? 'on' : ''}">${n}</button>`).join('')}</div>
        ${row('Larghezza pennello', '<input type="range" id="dz-nw" min="0.01" max="10" step="0.1" value="2.5"><em id="dz-nwv">2.5</em>')}
        ${row('Altezza / Quantità neve', '<input type="range" id="dz-nh" min="0" max="1.5" step="0.05" value="0.45"><em id="dz-nhv">0.45</em>')}
        <div class="dz-btns"><button id="dz-nundo">↶ Annulla ultimo</button><button id="dz-nclear" class="warn">Cancella la neve dipinta</button></div>
        <div class="dz-help">Aggiunge o toglie solo la neve, anche sulla montagna fatta col pennello e sulla Rampa montana, e anche dove ora è nuda, erba o roccia. L'altezza della montagna non cambia: la neve ci si appoggia sopra. Shift mentre trascini toglie la neve. Sotto un velo di 3 cm la copertura sparisce e torna fuori la roccia. Player, animali, tronchi e il veicolo scavano questa neve come quella già sul terreno. L'anello mostra larghezza e forma. Si salva con Salva il mondo.</div>
        </div>
        <div id="dz-wallbox" style="display:none">
        ${row('Larghezza (m)', '<input type="range" id="dz-ww" min="2" max="20" step="0.5" value="8"><em id="dz-wwv">8</em>')}
        ${row('Altezza parete (m)', '<input type="range" id="dz-wh" min="2" max="14" step="0.5" value="6"><em id="dz-whv">6</em>')}
        <div class="dz-btns"><button id="dz-wadd" class="main">Piazza parete</button></div>
        <div id="dz-wlist"></div>
        <div class="dz-help">Stessa roccia del terreno, più scura al centro. Clic sul terreno per piazzarla. 1 sposta, 2 ruota su tutti gli assi, 3 larghezza e altezza. Il player si attacca alla faccia anche se è inclinata, e in cima si tira su. Le montagne del pennello non si scalano.</div>
        </div>
        <div id="dz-deckbox" style="display:none">
        ${row('Larghezza (m)', '<input type="range" id="dz-dw" min="2" max="24" step="0.5" value="6"><em id="dz-dwv">6</em>')}
        ${row('Profondità (m)', '<input type="range" id="dz-dd" min="2" max="24" step="0.5" value="6"><em id="dz-ddv">6</em>')}
        <div class="dz-btns"><button id="dz-dadd" class="main">Piazza piano</button></div>
        <div id="dz-dlist"></div>
        <div class="dz-help">La stessa lastra della parete, già in orizzontale. Clic sul terreno per piazzarla, poi 1 sposta, 2 ruota, 3 scala. Il player ci resta in piedi quando finisce la scalata.</div>
        </div>
      </section>
      <section data-p="grass" style="display:none">
        <div class="dz-help">Clic e trascina sul terreno per dipingere l'erba secca · tasto destro per ruotare · tasto centrale o WASD per spostarti · Ctrl+Z annulla l'ultimo tratto.</div>
        <div class="dz-btns dz-gtool"><button data-gt="draw" class="on">✏️ Dipingi</button><button data-gt="erase">🧽 Gomma</button></div>
        ${row('Grandezza (m)', '<input type="range" id="dz-gr" min="1" max="18" step="0.5" value="5"><em id="dz-grv">5</em>')}
        ${row('Intensità', '<input type="range" id="dz-gd" min="0" max="1" step="0.01" value="0.55"><em id="dz-gdv">55%</em>')}
        ${row('Scala', '<input type="range" id="dz-gs" min="0.35" max="2.2" step="0.05" value="1"><em id="dz-gsv">1</em>')}
        <div class="dz-btns"><button id="dz-gundo">↶ Annulla ultimo</button><button id="dz-gclear" class="warn">Cancella tutta l'erba</button></div>
        <div class="dz-help">Intensità alta: i ciuffi escono uno attaccato all'altro. Intensità bassa: restano più distanti. La scala cambia quanto è grande ogni ciuffo. Si piegano col vento come l'erba della valle. Si salva insieme al mondo.</div>
      </section>
      <section data-p="nav" style="display:none">
        <div class="dz-help">Clic e trascina sul terreno. La maschera si vede solo con l'editor aperto e sparisce in partita. Le celle sono da circa un metro e mezzo. Vale per lupi, animali e predoni, anche quelli già in scena. Probabilità di incontro, Giorno 0, durata dell'assedio e fuga dalla bufera non cambiano. Salva il mondo la tiene, anche su GitHub.</div>
        <div class="dz-btns dz-nvtool"><button data-nv="1" class="on">Verde (Tutti)</button><button data-nv="8">Rosso (Tutti)</button><button data-nv="2">Solo No Lupi/Animali</button><button data-nv="4">Solo No Predoni</button><button data-nv="0">Gomma</button></div>
        ${row('Raggio pennello (m)', '<input type="range" id="dz-nvr" min="0.5" max="15" step="0.1" value="4"><em id="dz-nvrv">4</em>')}
        <div class="dz-btns"><button id="dz-nvfill">Pre-compila rosso automatico</button><button id="dz-nvclear" class="warn">Svuota maschera</button></div>
        <label class="dz-check"><input type="checkbox" id="dz-nvblock" checked> Blocca percorso</label>
        <div class="dz-help">Acceso di default. Pareti, pareti invisibili, rocce e oggetti solidi chiudono le celle sotto la loro sagoma. Il verde dipinto non le riapre e in partita non si vede nulla: il predone gira all'estremità. Le zone copertura restano i punti in cui si ferma, davanti alla faccia. Si salva con Salva il mondo.</div>
        <div class="dz-help" id="dz-nvstat"></div>
        <div class="dz-help">Verde: tutti ci passano e, se c'è del verde, gli spawn lo preferiscono. Rosso: vietato a tutti. Solo No Lupi/Animali: i predoni passano. Solo No Predoni: lupi e animali passano. Gomma torna neutro. Il rosso automatico segna acqua, montagne non valicabili (scarpate delle rampe sì, carreggiata no) e le rocce dell'editor. Se il player o il falò stanno nel rosso, lupi e predoni si fermano alle imboccature libere e le pattugliano, senza saltare dentro né teletrasportarsi.</div>
      </section>
      <section data-p="gates" style="display:none">
        <div class="dz-help">Clic sul terreno per piazzare. 1 sposta, 2 ruota, 3 scala larghezza, altezza e spessore. In partita la parete non si vede: player e veicolo si fermano sulla faccia.</div>
        ${row('Larghezza (m)', '<input type="range" id="dz-gw" min="0.4" max="40" step="0.1" value="8"><em id="dz-gwv">8</em>')}
        ${row('Altezza (m)', '<input type="range" id="dz-gh" min="0.4" max="20" step="0.1" value="4"><em id="dz-ghv">4</em>')}
        ${row('Spessore (m)', '<input type="range" id="dz-gthick" min="0.05" max="4" step="0.05" value="0.4"><em id="dz-gthickv">0.4</em>')}
        <div class="dz-btns"><button id="dz-gadd" class="main">Piazza parete</button></div>
        <div id="dz-gateopt" style="display:none">
          <label class="dz-check"><input type="checkbox" id="dz-gatemsgon"> Messaggio</label>
          <textarea id="dz-gatemsg" maxlength="180" style="width:100%;min-height:64px;display:none;box-sizing:border-box" placeholder="Testo che compare a contatto"></textarea>
          <div class="dz-help">Se spunti Messaggio, il testo compare quando player o veicolo arrivano a pochi millimetri e non possono passare.</div>
        </div>
        <div id="dz-glist"></div>
      </section>
      <section data-p="shelter" style="display:none">
        <div class="dz-help">Il volume si vede solo con l'editor aperto. In partita è invisibile. 1 sposta, 2 ruota, 3 scala su X, Y e Z. Si salva con Salva il mondo.</div>
        <div class="dz-btns"><button id="dz-sadd" class="main">+ Crea Zona Riparo</button></div>
        <div id="dz-shelteropt" style="display:none">
          <label class="dz-check"><input type="checkbox" id="dz-scave"> È una grotta</label>
          <div class="dz-help">Se è spuntata, entrando leggi «Sei entrato in una grotta: sei al riparo dalle intemperie». Altrimenti «Sei in una zona riparata».</div>
          <label class="dz-check"><input type="checkbox" id="dz-sstorm" checked> Protegge dalla Bufera</label>
          <label class="dz-check"><input type="checkbox" id="dz-stemp-on"> Modifica Temperatura Corporea</label>
          <label class="dz-row" id="dz-stemp-row" style="display:none"><span>variazione al secondo</span><input type="range" id="dz-stemp" min="-0.5" max="0.5" step="0.01" value="0"><input type="number" id="dz-stempn" min="-0.5" max="0.5" step="0.01" value="0"></label>
          <label class="dz-check"><input type="checkbox" id="dz-sstam-on"> Modifica Stamina</label>
          <label class="dz-row" id="dz-sstam-row" style="display:none"><span>variazione al secondo</span><input type="range" id="dz-sstam" min="-0.5" max="0.5" step="0.01" value="0"><input type="number" id="dz-sstamn" min="-0.5" max="0.5" step="0.01" value="0"></label>
          <label class="dz-check"><input type="checkbox" id="dz-shp-on"> Modifica Salute</label>
          <label class="dz-row" id="dz-shp-row" style="display:none"><span>variazione al secondo</span><input type="range" id="dz-shp" min="-0.5" max="0.5" step="0.01" value="0"><input type="number" id="dz-shpn" min="-0.5" max="0.5" step="0.01" value="0"></label>
          <label class="dz-check"><input type="checkbox" id="dz-szoom"> Zoom telecamera</label>
          <div class="dz-help">Protegge dalla Bufera è attiva di default: dentro non perdi salute per la bufera. Gli slider, se spuntati, si sommano all'esposizione normale (da -0.50/s a +0.50/s). Con Zoom telecamera la visuale si avvicina come negli edifici esplorabili e torna lontana all'uscita.</div>
        </div>
        <div id="dz-slist"></div>
      </section>
      <section data-p="cover" style="display:none">
        <div class="dz-help">Volumi solo per l'AI dei predoni. Si vedono con F9 aperto e spariscono in partita. 1 sposta, 2 ruota, 3 scala. La faccia gialla, DAVANTI, è il lato +Z: mettila verso il muro. DESTRA è arancione, SINISTRA è celeste. Non cambia le animazioni. Si salva con Salva il mondo.</div>
        <div class="dz-btns"><button id="dz-cadd" class="main">+ Crea Zona Copertura</button></div>
        <div id="dz-clist"></div>
      </section>
      <section data-p="baracca" style="display:none">
        <div class="dz-help">Il progetto è in spazio locale: in partita l'origine è dove fissi la zona. I tronchi sono gli stessi che escono dall'albero, quelli che trascini e carichi sul fuoristrada. Slot 1 sono i 4 tronchi d'angolo. Seleziona uno slot o la Zona Riparo: sotto compaiono le barre di posizione, rotazione e scala. Si salva con Salva il mondo.</div>
        <div class="dz-mode dz-btns"><button id="dz-hut-mv" class="on">Sposta (1)</button><button id="dz-hut-rot">Ruota (2)</button><button id="dz-hut-sc">Scala (3)</button></div>
        <div class="dz-btns"><button id="dz-hutadd" class="main">+ Aggiungi Slot Tronco</button><button id="dz-hutdel" class="warn">Rimuovi selezione</button><button id="dz-hutbench">+ Segnaposto banco</button></div>
        <div id="dz-hut-tf" style="display:none;position:sticky;top:0;z-index:3;background:rgba(10,14,20,.97);padding:4px 0 6px;border-bottom:1px solid rgba(255,255,255,.14)">
          <div class="dz-help" id="dz-hut-tfcap"></div>
          <div id="dz-hut-tfrows"></div>
          <label class="dz-row" id="dz-hut-unirow"><span>Scala uniforme</span><input type="checkbox" id="dz-hut-uni" checked></label>
        </div>
        <div id="dz-hutlist"></div>
        <div class="dz-help">La Zona Riparo vale solo per la baracca finita. Di default protegge dalla bufera e, in partita, la dispersione di calore scende al 35% rispetto all'aperto. Il banco è un segnaposto, non si usa ancora.</div>
        <label class="dz-check"><input type="checkbox" id="dz-hstorm" checked> Protegge dalla Bufera</label>
        <label class="dz-check"><input type="checkbox" id="dz-htemp-on"> Modifica Temperatura Corporea</label>
        <label class="dz-row" id="dz-htemp-row" style="display:none"><span>variazione al secondo</span><input type="range" id="dz-htemp" min="-0.5" max="0.5" step="0.01" value="0"><input type="number" id="dz-htempn" min="-0.5" max="0.5" step="0.01" value="0"></label>
        <label class="dz-check"><input type="checkbox" id="dz-hstam-on"> Modifica Stamina</label>
        <label class="dz-row" id="dz-hstam-row" style="display:none"><span>variazione al secondo</span><input type="range" id="dz-hstam" min="-0.5" max="0.5" step="0.01" value="0"><input type="number" id="dz-hstamn" min="-0.5" max="0.5" step="0.01" value="0"></label>
        <label class="dz-check"><input type="checkbox" id="dz-hhp-on"> Modifica Salute</label>
        <label class="dz-row" id="dz-hhp-row" style="display:none"><span>variazione al secondo</span><input type="range" id="dz-hhp" min="-0.5" max="0.5" step="0.01" value="0"><input type="number" id="dz-hhpn" min="-0.5" max="0.5" step="0.01" value="0"></label>
      </section>
      <section data-p="ents" style="display:none">
        <div class="dz-help">Ogni cosa compare al centro della visuale: poi la sposti, la giri e la scali col gizmo. Clic sul palo colorato o sul nome per sceglierla. I segni colorati si vedono solo nell'editor.</div>
        <div class="dz-btns dz-eadd">${ENT_KINDS.map((k) => `<button data-ek="${k}">+ ${k === 'house' ? 'Casa casuale' : KIND_NAMES[k]}</button>`).join('')}</div>
        <div id="dz-entopts"></div>
        <label class="dz-row"><span>Cerca</span><input type="text" id="dz-esearch" placeholder="nome"></label>
        <div id="dz-elist"></div>
      </section>
      <section data-p="pack" style="display:none">
        <div class="dz-help">Lo zaino è agganciato alle spalle. Col gizmo lo sposti, lo ruoti e lo scali (1 sposta, 2 ruota, 3 scala). <b>Salva aggancio</b> tiene la posa. Poi <b>Salva il mondo</b>: quando lo zaino viene trovato e indossato, sta così.</div>
        <label class="dz-row"><span>Agganciato a</span><select id="dz-pkbone"><option value="UpperChest">Spalle</option><option value="Chest">Petto</option><option value="Spine">Schiena</option></select></label>
        ${pk('Posizione X', 'dz-pkpx', -1.2, 1.2, 0.005)}
        ${pk('Posizione Y', 'dz-pkpy', -1.2, 1.2, 0.005)}
        ${pk('Posizione Z', 'dz-pkpz', -1.2, 1.2, 0.005)}
        ${pk('Rotazione X (°)', 'dz-pkrx', -180, 180, 0.5)}
        ${pk('Rotazione Y (°)', 'dz-pkry', -180, 180, 0.5)}
        ${pk('Rotazione Z (°)', 'dz-pkrz', -180, 180, 0.5)}
        ${pk('Scala', 'dz-pks', 0.05, 1.6, 0.005)}
        <label class="dz-row"><span>Scala uniforme</span><input type="checkbox" id="dz-pkuni" checked></label>
        <div class="dz-mode dz-btns"><button data-m="translate" class="on">Sposta (1)</button><button data-m="rotate">Ruota (2)</button><button data-m="scale">Scala (3)</button></div>
        <div class="dz-btns"><button id="dz-pksave" class="main">Salva aggancio</button><button id="dz-pktry" class="main">Prova</button></div>
        <div class="dz-btns"><button id="dz-pkreset">Posa iniziale</button><button id="dz-pkoff">Togli la prova</button></div>
        <div class="dz-help">Prova chiude l'editor e ti lascia il modello addosso, così ci cammini. Non entra nell'inventario: è solo per vederlo. Girati, la telecamera sta dietro di te. F9 per tornare qui. Togli la prova lo nasconde, finché non lo indossi davvero.</div>
      </section>
      <section data-p="rifle" style="display:none">
        <div id="dz-gearpanel">
        <div class="dz-btns" id="dz-rfanims"></div>
        <div id="dz-rflaserbox" style="display:none">
        <label class="dz-row"><span>Laser</span><input type="checkbox" id="dz-rflaser"></label>
        <label class="dz-row"><span>Altezza</span><input type="range" id="dz-rflaserhr" min="-0.8" max="1.2" step="0.01" value="0"><input type="number" id="dz-rflaserh" min="-0.8" max="1.2" step="0.01" value="0"></label>
        <label class="dz-row" id="dz-rflaserlenrow" style="display:none"><span>Lunghezza</span><input type="range" id="dz-rflaserlenr" min="0.05" max="12" step="0.01" value="12"><input type="number" id="dz-rflaserlen" min="0.05" max="12" step="0.01" value="12"></label>
        <label class="dz-row"><span>Parti dall'arma</span><input type="checkbox" id="dz-rflasergun"></label>
        <div class="dz-help">Guida su Mira, Mira e camminata e Sparo. Il pallino resta fermo, è il centro, e il raggio ci arriva sempre. La lunghezza, solo nemici, si accorcia dal nemico verso il pallino. Altezza sposta l'inizio. Parti dall'arma lo fa uscire dalla canna. Salva agganci, poi Salva il mondo: in partita il laser dei nemici resta quello. Il player in partita non ha il laser.</div>
        </div>
        <div class="dz-btns" id="dz-colpogait" style="display:none"><button type="button" data-cg="Idle">Fermo</button><button type="button" data-cg="Walk" class="on">Camminata</button><button type="button" data-cg="Jog">Corsa</button><button type="button" data-cg="Sprint">Sprint</button></div>
        <div id="dz-colpotl" style="display:none">
          <div class="dz-help">Solo braccia e busto. Durata da 1 a 5 secondi. Vai a un istante e muovi un arto: quell'arto entra nel frame. Segna tutti gli arti fotografa busto e braccia insieme. Play la fa vedere sulle gambe scelte. Poi <b>Salva agganci</b> e <b>Salva il mondo</b>. In partita il colpo fa male verso metà della durata.</div>
          <label class="dz-row"><span>Durata (s)</span><input type="range" id="dz-colpodurr" min="1" max="5" step="0.1" value="2"><input type="number" id="dz-colpodur" min="1" max="5" step="0.1" value="2"></label>
          <label class="dz-row"><span>Istante (s)</span><input type="range" id="dz-colpotr" min="0" max="2" step="0.05" value="0"><input type="number" id="dz-colpot" min="0" max="2" step="0.05" value="0"></label>
          <div class="dz-btns"><button type="button" id="dz-colpomark">Segna tutti gli arti</button><button type="button" id="dz-colpodel">Cancella questo frame</button></div>
          <div class="dz-btns" id="dz-colpoframes"></div>
        </div>
        <label class="dz-row" id="dz-rfyawrow" style="display:none"><span>Rotazione player (°)</span><input type="range" id="dz-rfyawr" min="-180" max="180" step="0.5"><input type="number" id="dz-rfyaw" min="-180" max="180" step="0.5"></label>
        <div class="dz-btns"><button id="dz-rfplay" class="main">Play</button><button id="dz-rfstop" class="on">Stop</button><button id="dz-rfarm" class="main">Dota il player</button></div>
        <div class="dz-btns" id="dz-rfarms"></div>
        <label class="dz-row"><span>Ferma arti destri</span><input type="checkbox" id="dz-rffreeze-r"></label>
        <label class="dz-row"><span>Ferma arti sinistri</span><input type="checkbox" id="dz-rffreeze-l"></label>
        <div class="dz-help">Ferma un osso solo. Spente di partenza: le pose già salvate restano quelle di Ferma arti destri e sinistri.</div>
        ${ARM_BONES.map((b) => `<label class="dz-row"><span>${ARM_LABEL[b]}</span><input type="checkbox" id="dz-rffreeze-${b}" data-bone="${b}"></label>`).join('')}
        <label class="dz-row"><span>Agganciato a</span><select id="dz-rfbone">${RIFLE_BONES.map((b) => `<option value="${b}">${b === 'RightHand' ? 'Mano destra' : b === 'LeftHand' ? 'Mano sinistra' : b === 'RightLowerArm' ? 'Avambraccio destro' : b === 'LeftLowerArm' ? 'Avambraccio sinistro' : b === 'RightUpperArm' ? 'Braccio destro' : b === 'LeftUpperArm' ? 'Braccio sinistro' : b === 'UpperChest' ? 'Petto alto' : b === 'Chest' ? 'Petto' : 'Schiena'}</option>`).join('')}</select></label>
        ${pk('Posizione X', 'dz-rfpx', -1.5, 1.5, 0.005)}
        ${pk('Posizione Y', 'dz-rfpy', -1.5, 1.5, 0.005)}
        ${pk('Posizione Z', 'dz-rfpz', -1.5, 1.5, 0.005)}
        ${pk('Rotazione X (°)', 'dz-rfrx', -180, 180, 0.5)}
        ${pk('Rotazione Y (°)', 'dz-rfry', -180, 180, 0.5)}
        ${pk('Rotazione Z (°)', 'dz-rfrz', -180, 180, 0.5)}
        ${pk('Scala', 'dz-rfs', 0.05, 4, 0.01)}
        <label class="dz-row"><span>Scala uniforme</span><input type="checkbox" id="dz-rfuni" checked></label>
        <div class="dz-mode dz-btns"><button data-m="translate" class="on">Sposta (1)</button><button data-m="rotate">Ruota (2)</button><button data-m="scale">Scala (3)</button></div>
        <div class="dz-btns"><button id="dz-rfcopy">Copia posa</button><button id="dz-rfpaste">Incolla posa</button></div>
        <div class="dz-btns"><button id="dz-rfsave" class="main">Salva agganci</button><button id="dz-rftry" class="main">Prova</button></div>
        <div class="dz-btns"><button id="dz-rfreset">Posa iniziale di questa clip</button><button id="dz-rfanimreset" class="warn">Reset animazione</button><button id="dz-rfarms-clear">Braccia libere</button><button id="dz-rfoff">Togli la prova</button></div>
        <div class="dz-help" id="dz-gearhelp">Play anima sul posto. Stop ferma il fotogramma. Ferma arti destri e Ferma arti sinistri si possono usare da soli o insieme, solo su questa clip. Le pose già salvate restano. Salva agganci le tiene per questa arma e questo personaggio.</div>
        </div>
      </section>
      <section data-p="bow" style="display:none">
        <div class="dz-btns"><button id="dz-bowpart" class="on">Arco</button><button id="dz-arrowpart">Freccia</button></div>
        <div id="dz-bowhost"></div>
      </section>
      <section data-p="axe" style="display:none">
        <div id="dz-axhost"></div>
      </section>
      <section data-p="enemy" style="display:none">
        <div class="dz-help">Modello <b>Raider nuovo</b>. <b>Fucile nemici</b> e <b>Ascia nemici</b> partono dalle pose già salvate sul player. Modificarle non cambia il player. <b>Salva il mondo</b> tiene le pose dei nemici a parte. L'arco non c'è.</div>
        <div class="dz-btns"><button id="dz-enrifle" class="on">Fucile nemici</button><button id="dz-enaxe">Ascia nemici</button></div>
        <div id="dz-enhost"></div>
      </section>
      <section data-p="studio" style="display:none">
        <div class="dz-help"><b>Studio Pose & Animazioni.</b> Pose e animazioni tue, per il player o per il predone, salvate per nome. Non tocca le pose di Fucile, Arco e Ascia. <b>Salva / Aggiorna</b> le mette in libreria. <b>Salva il mondo</b> le fissa. In gioco: <code>playCustomLibrary(entity, nome, bersaglio)</code> e <code>stopCustomLibrary(entity)</code>. L'entrata e l'uscita sfumano, anche da camminata o corsa.</div>
        <label class="dz-row"><span>Personaggio</span><select id="dz-st-who"><option value="hero">Player (hero)</option><option value="raider">Predone (raider)</option></select></label>
        <label class="dz-row"><span>Categoria</span><select id="dz-st-cat"><option value="pose">Posa statica</option><option value="anim">Animazione</option></select></label>
        <label class="dz-row"><span>Nome (ID)</span><input type="text" id="dz-st-name" maxlength="48" placeholder="es. scaldare_mani"></label>
        <label class="dz-row"><span>In libreria</span><select id="dz-st-list"></select></label>
        <div class="dz-btns"><button type="button" id="dz-st-save" class="main">Salva / Aggiorna</button><button type="button" id="dz-st-load">Carica</button><button type="button" id="dz-st-dup">Duplica</button><button type="button" id="dz-st-del">Elimina</button><button type="button" id="dz-st-new">Nuova / Reset</button></div>
        <div class="dz-help">Pallini sul modello, o un bottone. Il gizmo ruota l'osso, anche bacino, busto, petto, collo e testa. I gradi sono fini.</div>
        <div class="dz-btns" id="dz-st-bones"></div>
        <label class="dz-row"><span>Rotazione X</span><input type="range" id="dz-st-xr" min="-180" max="180" step="0.5" value="0"><input type="number" id="dz-st-x" step="0.5" value="0"></label>
        <label class="dz-row"><span>Rotazione Y</span><input type="range" id="dz-st-yr" min="-180" max="180" step="0.5" value="0"><input type="number" id="dz-st-y" step="0.5" value="0"></label>
        <label class="dz-row"><span>Rotazione Z</span><input type="range" id="dz-st-zr" min="-180" max="180" step="0.5" value="0"><input type="number" id="dz-st-z" step="0.5" value="0"></label>
        <div class="dz-btns"><button type="button" id="dz-st-mirror">Specchia Dx ↔ Sx</button><button type="button" id="dz-st-reset">Reset osso</button></div>
        <label class="dz-row"><span>Anteprima arma</span><select id="dz-st-weapon"><option value="none">Nessuna</option><option value="axe">Ascia</option><option value="rifle">Fucile</option><option value="bow">Arco</option></select></label>
        <label class="dz-row"><span>Blocca piedi a terra</span><input type="checkbox" id="dz-st-ik" checked></label>
        <div class="dz-help">Con la spunta i piedi restano a terra e le gambe restano come le pieghi. Più pieghi le ginocchia, più il corpo scende. Se una gamba resta tesa, il player non scende.</div>
        <label class="dz-row"><span>Orientamento</span><select id="dz-st-face"><option value="keep">Mantieni direzione attuale</option><option value="faceTarget">Rivolto verso oggetto</option><option value="backToTarget">Spalle all'oggetto</option></select></label>
        <label class="dz-row"><span>Offset angolo</span><input type="range" id="dz-st-yawr" min="-180" max="180" step="1" value="0"><input type="number" id="dz-st-yaw" step="1" value="0"></label>
        <div class="dz-help">Freccia gialla: fronte del personaggio. Pallino rosso: bersaglio dell'anteprima, 3 m davanti. In gioco il bersaglio è quello che passi a playCustomLibrary.</div>
        <label class="dz-row"><span>Sfumatura entrata</span><input type="range" id="dz-st-finr" min="0.15" max="1.2" step="0.05" value="0.35"><input type="number" id="dz-st-fin" step="0.05" value="0.35"></label>
        <label class="dz-row"><span>Sfumatura uscita</span><input type="range" id="dz-st-foutr" min="0.15" max="1.2" step="0.05" value="0.35"><input type="number" id="dz-st-fout" step="0.05" value="0.35"></label>
        <label class="dz-row"><span>Maschera</span><select id="dz-st-mask"><option value="full">Corpo intero</option><option value="upper">Solo busto e braccia</option></select></label>
        <div class="dz-btns"><button type="button" id="dz-st-play" class="main">Play</button><button type="button" id="dz-st-stop">Stop</button></div>
        <div id="dz-st-anim" style="display:none">
          <label class="dz-row"><span>Durata (s)</span><input type="range" id="dz-st-durr" min="0.2" max="10" step="0.05" value="1.2"><input type="number" id="dz-st-dur" step="0.05" value="1.2"></label>
          <label class="dz-row"><span>Tempo</span><input type="range" id="dz-st-timer" min="0" max="1.2" step="0.01" value="0"><input type="number" id="dz-st-time" step="0.01" value="0"></label>
          <label class="dz-row"><span>Velocità</span><input type="range" id="dz-st-speedr" min="0.25" max="2.5" step="0.05" value="1"><input type="number" id="dz-st-speed" step="0.05" value="1"></label>
          <label class="dz-row"><span>Loop</span><input type="checkbox" id="dz-st-loop" checked></label>
          <div class="dz-btns"><button type="button" id="dz-st-addk">+ Aggiungi / Aggiorna Keyframe</button><button type="button" id="dz-st-delk">− Elimina Keyframe</button></div>
          <div class="dz-btns"><button type="button" id="dz-st-copy">Copia Frame</button><button type="button" id="dz-st-paste">Incolla Frame</button></div>
          <div class="dz-btns" id="dz-st-keys"></div>
        </div>
      </section>
      <section data-p="vehicle" style="display:none">
        <div class="dz-help">Il fuoristrada di inizio partita. Col gizmo lo sposti, lo ruoti e lo scali (1 sposta, 2 ruota, 3 scala). Resta appoggiato a terra: conta la direzione in cui guarda, non l'inclinazione. Scala 1 è la misura di adesso. Poi <b>Salva posizione</b> e <b>Salva il mondo</b>: ogni partita nuova lo trova lì. Più avanti il modello si potrà cambiare e questo punto resta.</div>
        ${pk('Posizione X', 'dz-vhx', -2000, 2000, 0.1)}
        ${pk('Posizione Z', 'dz-vhz', -2000, 2000, 0.1)}
        ${pk('Direzione (°)', 'dz-vhy', -180, 180, 0.5)}
        ${pk('Scala', 'dz-vhs', 0.3, 3, 0.01)}
        <label class="dz-row"><span>Scala uniforme</span><input type="checkbox" id="dz-vhuni" checked></label>
        <div class="dz-mode dz-btns"><button data-m="translate" class="on">Sposta (1)</button><button data-m="rotate">Ruota (2)</button><button data-m="scale">Scala (3)</button></div>
        <div class="dz-btns"><button id="dz-vhsave" class="main">Salva posizione</button><button id="dz-vhtry" class="main">Prova</button></div>
        <div class="dz-btns"><button id="dz-vhhere">Al centro della visuale</button><button id="dz-vhreset">Posa iniziale</button></div>
        <div class="dz-help">Prova chiude l'editor e ti mette alla guida, già con batteria, pezzi e il pieno. Se scendi, premi E per risalire: non serve rifare Prova. F9 non annulla la prova. <b>Fine prova</b> rimette il mezzo dov'era e toglie la riparazione di prova.</div>
        <div class="dz-help"><b>Trasporto</b> — i posti sul cassone. Il primo tronco caricato prende il posto 1, il secondo il 2, fino a 6. Le casse uguale, fino a 6. O tronchi o casse, non insieme. La scala è una sola per tutti i tronchi e una sola per tutte le casse, anche quelli a terra e quelli che escono dagli alberi. Poi Salva il mondo.</div>
        ${pk('Scala tronchi', 'dz-bed-ls', 0.3, 2.5, 0.01)}
        ${pk('Scala casse', 'dz-bed-cs', 0.3, 2.5, 0.01)}
        <div class="dz-btns"><button type="button" id="dz-bed-logs" class="on">Tronchi</button><button type="button" id="dz-bed-crates">Casse</button></div>
        <div class="dz-btns" id="dz-bed-list"></div>
        <div class="dz-btns"><button type="button" id="dz-bed-save" class="main">Salva trasporto</button><button type="button" id="dz-bed-reset">Posti iniziali</button><button type="button" id="dz-vhstop">Fine prova</button></div>
      </section>
      <section data-p="camera" style="display:none">
        <div class="dz-help">Una sola inquadratura, quella fissa del gioco sul player. Non si muove in partita: qui la regoli e resta così. Rotella o la barra cambiano la distanza. Tasto destro, Q/E o la barra girano intorno al player. L'inclinazione è quanto la camera sta alta. Salva il mondo la tiene per ogni partita. Rotazione e inclinazione restano queste anche dentro un edificio esplorabile o una zona riparo: lì, se è zoomabile, cambia solo la distanza.</div>
        ${pk('Distanza (m)', 'dz-camd', 8, 70, 0.5)}
        ${pk('Rotazione (°)', 'dz-camy', 0, 360, 1)}
        ${pk('Inclinazione (°)', 'dz-camp', 12, 78, 0.5)}
        <div class="dz-btns"><button type="button" id="dz-camreset">Inquadratura iniziale</button></div>
      </section>
      <section data-p="light" style="display:none">
        <div class="dz-btns"><button id="dz-openfx" class="main" style="width:100%">EFFETTI IMMAGINE — bloom, grana, vignette…</button></div>
        ${row('Anteprima ora', '<input type="range" id="dz-hour" min="0" max="24" step="0.05"><em id="dz-hourv"></em>')}
        ${row('Anteprima meteo', `<select id="dz-wx">${Object.keys(WEATHER_PREVIEW).map((k) => `<option>${k}</option>`).join('')}</select>`)}
        <div class="dz-tabs dz-sub">${PRESET_KEYS.map((k) => `<button data-k="${k}" class="${k === tab ? 'on' : ''}">${NAMES[k]}</button>`).join('')}</div>
        <div class="dz-help">Ciò che imposti qui è l'aspetto del gioco a quell'ora. Salva il mondo tiene i quattro momenti e il meteo. Una partita nuova parte sempre alle 12:00 del Giorno 0; durante la partita l'ora scorre e la luce sfuma da un momento all'altro.</div>
        <div id="dz-lf"></div>
        <div class="dz-btns"><button id="dz-lreset">Valori iniziali di questo momento</button></div>
      </section>
      <section data-p="fx" style="display:none">
        <div class="dz-help"><b>EFFETTI IMMAGINE</b><br>L'immagine finale del gioco. Si vede subito, e con Salva il mondo resta così in ogni partita. Contrasto, saturazione, tono freddo ed esposizione stanno in Luce, perché cambiano con l'ora.</div>
        <div id="dz-fx"></div>
        <div class="dz-btns"><button id="dz-fxreset">Valori iniziali degli effetti</button></div>
      </section>
      <section data-p="ui" id="dz-hud" style="display:none"></section>
      <section data-p="save" style="display:none">
        <div class="dz-help" id="dz-spawntxt"></div>
        <div class="dz-btns"><button id="dz-spawn" class="main">Il giocatore parte da questo punto</button></div>
        ${row('Nome versione', '<input type="text" id="dz-vname" placeholder="es. bosco a nord">')}
        <div class="dz-btns"><button id="dz-save" class="main">💾 Salva il mondo</button></div>
        <div class="dz-help">Salva luci, effetti, l'inquadratura della camera, terreno, grotte, pareti rocciose, pareti invisibili, zone riparo, strade, erba, alberi, case, tende, casse, falò, modelli, la partenza del giocatore, l'aggancio dello zaino, gli agganci del fucile, la posizione del veicolo, i posti sul cassone e tutto quello che hai spostato, ruotato, scalato o eliminato. Quel salvataggio è il mondo con cui parte ogni partita nuova, anche dopo aver chiuso la pagina, e viene caricato sul repository GitHub valanga.</div>
        <div class="dz-btns"><button id="dz-export" class="main">⬇ Esporta la mappa</button><button id="dz-import">⬆ Importa file</button><button id="dz-build">Ricarica l'ultimo salvataggio</button></div>
        <div class="dz-help">Esporta scarica <b>edits.json</b>: neve, montagne, grotte, acqua, strade, erba, navigazione AI, pareti, pareti invisibili, zone riparo, alberi, case, oggetti messi e oggetti tolti. Sostituisci <b>public/assets/level/edits.json</b> nella copia locale e caricalo su GitHub.</div>
        <input type="file" id="dz-file" accept=".json,application/json" style="display:none">
        <div id="dz-vers"></div>
      </section>
      <div id="dz-sel" style="display:none">
          <div class="dz-selname" id="dz-selname"></div><div class="dz-help" id="dz-selnote"></div>
          <div class="dz-mode dz-btns"><button data-m="translate" class="on">Sposta (E)</button><button data-m="rotate">Ruota (R)</button><button data-m="scale">Scala (3)</button></div>
          <div id="dz-tf"></div>
          <label class="dz-row"><span>Scala uniforme</span><input type="checkbox" id="dz-uni" checked></label>
          <label class="dz-row" id="dz-explrow" style="display:none"><span>È un edificio esplorabile</span><input type="checkbox" id="dz-expl"></label>
          <div id="dz-role" style="display:none">
            <label class="dz-check"><input type="checkbox" id="dz-nocol"> No collisione</label>
            <label class="dz-check"><input type="checkbox" id="dz-pick"> Oggetto raccoglibile</label>
            <label class="dz-row" id="dz-pickbox" style="display:none"><span>Diventa</span><select id="dz-pickitem"></select></label>
            <label class="dz-check"><input type="checkbox" id="dz-cont"> È un contenitore</label>
            <div id="dz-contbox" style="display:none">
              <label class="dz-check"><input type="checkbox" id="dz-rand"> A caso</label>
              <div class="dz-help">Se “A caso” è spento, scegli cosa si trova rovistando. Una sola scelta per il raccoglibile; nel contenitore puoi segnarne più di uno.</div>
              <div class="dz-loot" id="dz-loot"></div>
            </div>
            <label class="dz-check" id="dz-physrow" style="display:none"><input type="checkbox" id="dz-phys"> Ha fisica</label>
            <div class="dz-help" id="dz-phystxt" style="display:none">Si sposta se la urti. Con R la prendi in spalla. Sul cassone solo se il fuoristrada è già riparato e gli sei addosso (in Prova dell'editor si può comunque). Il contenuto resta quello che hai scelto.</div>
          </div>
          <div class="dz-btns"><button id="dz-ground">A terra</button><button id="dz-dup">Duplica</button><button id="dz-focus">Centra (F)</button><button id="dz-del" class="warn">Elimina (Canc)</button></div>
        </div>
    </div>
    <div class="dz-exp" id="dz-exp" style="display:none"><b>Esporta livello</b><div class="dz-help" id="dz-expmsg"></div>
      <textarea id="dz-exptxt" readonly spellcheck="false"></textarea>
      <div class="dz-btns"><button id="dz-expcopy" class="main">📋 Copia</button><button id="dz-expdl">⬇ Scarica file</button><button id="dz-expx">Chiudi</button></div></div></div>`) as HTMLDivElement;
  document.body.appendChild(root);
  const q = <T extends HTMLElement>(s: string) => root.querySelector(s) as T;
  mountHudEditor(q('#dz-hud'), () => markDirty());
  bindEditorDrag(root);
  root.addEventListener('pointerdown', (e) => e.stopPropagation());
  root.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
  q('#dz-exit').onclick = () => toggle(false);
  for (const id of ['dz-camd', 'dz-camy', 'dz-camp']) {
    const box = q('#' + id).closest('label');
    box?.querySelectorAll<HTMLInputElement>('input').forEach((inp) => {
      inp.oninput = () => writeGameCam(id, parseFloat(inp.value));
    });
  }
  q('#dz-camreset').onclick = () => { level.cam = defaultGameCam(); fillGameCam(); markDirty(); };
  root.querySelectorAll<HTMLElement>('.dz-tabs:not(.dz-sub) button').forEach((b) => (b.onclick = () => {
    root.querySelectorAll('.dz-tabs:not(.dz-sub) button').forEach((x) => x.classList.toggle('on', x === b));
    root.querySelectorAll<HTMLElement>('section').forEach((s) => (s.style.display = s.dataset.p === b.dataset.t ? 'block' : 'none'));
    if (b.dataset.t === 'save') { listVersions(); refreshSpawn(); }
    if (b.dataset.t === 'models') renderModels();
    if (b.dataset.t === 'buildings') renderBuildings();
    if (b.dataset.t === 'ents') renderEntList();
    if (b.dataset.t === 'gates') renderGatePanel();
    if (b.dataset.t === 'shelter') renderShelterPanel();
    if (b.dataset.t === 'cover') renderCoverPanel();
    if (b.dataset.t === 'fx') refreshFx();
    if (b.dataset.t === 'light') refreshLight();
    if (b.dataset.t === 'camera') { fillGameCam(); if (P?.obj) P.obj.visible = true; }
    const prevTab = mainTab;
    mainTab = b.dataset.t ?? 'map';
    if (prevTab === 'baracca' && mainTab !== 'baracca') leaveHutTab();
    if (prevTab === 'studio' && mainTab !== 'studio') leaveStudio();
    if (mainTab === 'pack') enterPackEdit();
    else if (mainTab === 'rifle' || mainTab === 'axe' || mainTab === 'bow' || mainTab === 'enemy') enterRifleEdit();
    else if (mainTab === 'vehicle') enterVehicleEdit();
    else if (mainTab === 'baracca') enterHutTab();
    else if (mainTab === 'studio') enterStudio();
    else {
      leavePackEdit();
      leaveRifleEdit();
      leaveVehicleEdit();
      if (mainTab === 'roads' || mainTab === 'sculpt' || mainTab === 'grass' || mainTab === 'nav' || mainTab === 'light' || mainTab === 'fx' || mainTab === 'save' || mainTab === 'camera') select(null);
    }
    if (mainTab !== 'roads' && mainTab !== 'sculpt' && mainTab !== 'grass' && mainTab !== 'nav' && cursor) cursor.visible = false;
    setNavEditor(dbg.on && mainTab === 'nav');
    setHudEditing(dbg.on && mainTab === 'ui');
    if (mainTab === 'nav') refreshNavStat();
  }));
  // map
  q('#dz-addp').onclick = () => placeNew('pine');
  q('#dz-addd').onclick = () => placeNew('dead');
  q('#dz-addaxe').onclick = () => { moveAxe(dbg.target.x, dbg.target.z, dbg.yaw); select(axeItem()); markDirty(); };
  q('#dz-addfire').onclick = () => {
    const L = addEnt('object', dbg.target.x, dbg.target.z, { item: 'fire' });
    let n = 1; while (level.ents.some((x) => x !== L.e && x.name === `Falò ${n}`)) n++;
    L.e.name = `Falò ${n}`; L.e.r = dbg.yaw; rebuildEnt(L.e);
    select(entItem(L.e)); markDirty(); renderEntList();
  };
  root.querySelectorAll<HTMLElement>('button[data-lib]').forEach((b) => (b.onclick = () => void placeLib(b.dataset.lib!)));
  root.querySelectorAll<HTMLElement>('.dz-mode button').forEach((b) => (b.onclick = () => setMode(b.dataset.m as 'translate')));
  q('#dz-del').onclick = delSel;
  root.querySelector('#dz-fixlist')?.addEventListener('toggle', () => renderWorldList());
  (q<HTMLSelectElement>('#dz-mscale')).value = String(level.mapScale);
  q('#dz-mapply').onclick = () => {
    const k = parseFloat((q<HTMLSelectElement>('#dz-mscale')).value);
    if (!isFinite(k) || k === level.mapScale) return;
    if (!confirm('Cambiare la dimensione della mappa? Salvo una nuova versione e ricarico il gioco.')) return;
    const f = k / level.mapScale;
    for (const a of level.trees.added) { a.p = [(a.p[0] ?? 0) * f, null, (a.p[2] ?? 0) * f]; }
    for (const r of level.roads) r.p = r.p.map((n) => +(n * f).toFixed(2));
    for (const r of level.sculpt) r.p = r.p.map((n) => +(n * f).toFixed(2));
    for (const r of level.ramps ?? []) { r.ax = +(r.ax * f).toFixed(2); r.az = +(r.az * f).toFixed(2); r.bx = +(r.bx * f).toFixed(2); r.bz = +(r.bz * f).toFixed(2); }
    for (const s of level.snow ?? []) { s.p = s.p.map((n) => +(n * f).toFixed(2)); s.w = +Math.min(10, Math.max(0.01, s.w * f)).toFixed(2); }
    for (const a of level.models.placed) a.p = [(a.p[0] ?? 0) * f, null, (a.p[2] ?? 0) * f];
    for (const e of level.ents) { e.p[0] = +(e.p[0] * f).toFixed(2); e.p[2] = +(e.p[2] * f).toFixed(2); }
    for (const w of level.walls) { w.x = +(w.x * f).toFixed(2); w.z = +(w.z * f).toFixed(2); }
    for (const g of level.gates ?? []) { g.x = +(g.x * f).toFixed(2); g.z = +(g.z * f).toFixed(2); }
    for (const s of level.shelters ?? []) { s.x = +(s.x * f).toFixed(2); s.z = +(s.z * f).toFixed(2); }
    for (const s of level.sites) if (s.p) { s.p[0] = +(s.p[0] * f).toFixed(2); s.p[2] = +(s.p[2] * f).toFixed(2); }
    for (const s of level.fixtures ?? []) if (s.p) { s.p[0] = +(s.p[0] * f).toFixed(2); s.p[2] = +(s.p[2] * f).toFixed(2); }
    if (level.vehicle) { level.vehicle.x = +(level.vehicle.x * f).toFixed(2); level.vehicle.z = +(level.vehicle.z * f).toFixed(2); }
    level.trees.edits = []; level.props.edits = [];
    for (const a of level.props.added ?? []) if (a.p) { a.p[0] = +((a.p[0] ?? 0) * f).toFixed(2); a.p[2] = +((a.p[2] ?? 0) * f).toFixed(2); }
    level.mapScale = k;
    const st = readStore(); st.active = snapshot(); st.versions.unshift({ name: 'Mappa ' + k + '×', t: Date.now(), data: st.active }); writeStore(st); reopen();
  };
  q('#dz-clear').onclick = () => {
    const t = q<HTMLInputElement>('#dz-ct').checked, r = q<HTMLInputElement>('#dz-cr').checked, p = q<HTMLInputElement>('#dz-cp').checked;
    if (!t && !r && !p) return;
    if (!confirm('Svuotare la mappa? Puoi sempre tornare a una versione salvata.')) return;
    if (sel && !(sel.tree && addedOf.has(sel.tree))) select(null);
    level.clear.trees ||= t; level.clear.rocks ||= r; level.clear.plants ||= p;
    applyClear(); markDirty();
  };
  q('#dz-unclear').onclick = () => {
    if (!level.clear.trees && !level.clear.rocks && !level.clear.plants) return;
    if (!confirm('Rimettere alberi, rocce ed erba? Salvo la versione attuale e ricarico il gioco.')) return;
    level.clear = { trees: false, rocks: false, plants: false };
    const st = readStore(); st.active = snapshot(); st.versions.unshift({ name: 'Elementi ripristinati', t: Date.now(), data: st.active }); writeStore(st); reopen();
  };
  q('#dz-dup').onclick = () => { if (!sel || sel.kind === 'axe') return; const c = sel.copy(); c.step = poseStep(sel, c.matrix); void spawnClip(c, c.matrix); };
  root.querySelectorAll<HTMLElement>('.dz-eadd button').forEach((b) => (b.onclick = () => {
    const L = addEnt(b.dataset.ek as EntKind, dbg.target.x, dbg.target.z);
    markDirty(); select(entItem(L.e)); renderEntList();
  }));
  q('#dz-esearch').oninput = () => renderEntList();
  q('#dz-focus').onclick = focusSel;
  q('#dz-ground').onclick = () => { if (!sel) return; proxy.position.y = sel.gy(proxy.position.x, proxy.position.z); applyProxy(); };
  q<HTMLInputElement>('#dz-expl').onchange = () => {
    const pr = sel?.model; if (!pr) return;
    const on = (q<HTMLInputElement>('#dz-expl')).checked;
    if (on) { attachExplorable(pr); refreshCol(pr); status('Edificio esplorabile: collisione sui muri veri, il tetto si apre in gioco.'); }
    else { detachExplorable(pr); refreshCol(pr); }
    markDirty();
  };
  const pickItem = q<HTMLSelectElement>('#dz-pickitem');
  pickItem.innerHTML = Object.values(ITEMS).map((it) => `<option value="${it.id}">${esc(it.name)}</option>`).join('');
  const lootBox = q<HTMLElement>('#dz-loot');
  lootBox.innerHTML = Object.values(ITEMS).map((it) => `<label class="dz-check"><input type="checkbox" data-loot="${it.id}"> ${esc(it.name)}</label>`).join('');
  const role = () => sel?.model;
  q<HTMLInputElement>('#dz-nocol').onchange = () => {
    const pr = role(); if (!pr) return;
    pr.place.noCol = q<HTMLInputElement>('#dz-nocol').checked;
    syncPropRole(pr); markDirty();
  };
  q<HTMLInputElement>('#dz-pick').onchange = () => {
    const pr = role(); if (!pr) return;
    const on = q<HTMLInputElement>('#dz-pick').checked;
    pr.place.pickup = on;
    if (on) { pr.place.container = false; pr.place.random = false; if (!pr.place.item) pr.place.item = pickItem.value || 'rope'; }
    syncPropRole(pr); markDirty(); fillRole();
  };
  pickItem.onchange = () => {
    const pr = role(); if (!pr) return;
    pr.place.item = pickItem.value;
    pr.place.pickup = true;
    markDirty();
  };
  q<HTMLInputElement>('#dz-cont').onchange = () => {
    const pr = role(); if (!pr) return;
    const on = q<HTMLInputElement>('#dz-cont').checked;
    pr.place.container = on;
    if (on) { pr.place.pickup = false; if (pr.place.random == null && !pr.place.lootItems?.length) pr.place.random = true; }
    syncPropRole(pr); markDirty(); fillRole();
  };
  q<HTMLInputElement>('#dz-phys').onchange = () => {
    const pr = role(); if (!pr || pr.def.id !== 'lib_cassa') return;
    pr.place.physics = q<HTMLInputElement>('#dz-phys').checked;
    if (pr.place.physics && !wantsContainer(pr)) { pr.place.container = true; pr.place.pickup = false; syncPropRole(pr); }
    else bindCratePhysics(pr);
    markDirty(); fillRole();
    status(pr.place.physics ? 'La cassa ha fisica: si sposta e si porta in spalla. Sul cassone solo a fuoristrada riparato, da vicinissimo.' : 'La cassa resta ferma.');
  };
  q<HTMLInputElement>('#dz-rand').onchange = () => {
    const pr = role(); if (!pr) return;
    pr.place.random = q<HTMLInputElement>('#dz-rand').checked;
    pr.place.container = true;
    syncPropRole(pr); markDirty(); fillRole();
  };
  lootBox.addEventListener('change', (ev) => {
    const pr = role(); if (!pr) return;
    const t = ev.target as HTMLInputElement;
    if (!t.dataset?.loot) return;
    const cur = new Set(pr.place.lootItems ?? []);
    if (t.checked) cur.add(t.dataset.loot); else cur.delete(t.dataset.loot);
    pr.place.lootItems = [...cur];
    pr.place.random = false;
    pr.place.container = true;
    syncPropRole(pr); markDirty();
    (q<HTMLInputElement>('#dz-rand')).checked = false;
  });
  const prev = document.createElement('div');
  prev.className = 'dz-prev';
  prev.innerHTML = '<img alt=""><b></b>';
  document.body.appendChild(prev);
  const prevImg = prev.querySelector('img') as HTMLImageElement;
  const prevName = prev.querySelector('b') as HTMLElement;
  const showPrev = (btn: HTMLElement) => {
    const id = btn.dataset.prev; if (!id) return;
    const src = previewOf(id);
    if (!src) return;
    prevImg.src = src;
    prevName.textContent = (btn.textContent || '').replace(/^\+\s*/, '');
    const r = btn.getBoundingClientRect();
    prev.style.display = 'block';
    const w = 292;
    prev.style.left = Math.max(8, r.left - w - 8) + 'px';
    prev.style.top = Math.max(8, Math.min(window.innerHeight - 230, r.top)) + 'px';
  };
  root.addEventListener('pointerover', (ev) => {
    const btn = (ev.target as HTMLElement).closest('button[data-prev]') as HTMLElement | null;
    if (btn) showPrev(btn);
  });
  root.addEventListener('pointerout', (ev) => {
    const btn = (ev.target as HTMLElement).closest('button[data-prev]');
    if (btn) prev.style.display = 'none';
  });
  q('#dz-int').onclick = () => {
    const b = q<HTMLButtonElement>('#dz-int');
    b.classList.toggle('on');
    setEditorInterior(b.classList.contains('on'));
    status(b.classList.contains('on') ? 'Tetti tagliati a 1,8 m. Puoi arredare l\'interno.' : 'Tetti ripristinati.');
  };
  const tf = q('#dz-tf');
  const T: [string, string, number, number, number][] = [
    ['px', 'Posizione X', -1100, 1100, 0.05], ['py', 'Posizione Y (altezza)', -50, 300, 0.02], ['pz', 'Posizione Z', -1100, 1100, 0.05],
    ['rx', 'Rotazione X (°)', -180, 180, 0.5], ['ry', 'Rotazione Y (°)', -180, 180, 0.5], ['rz', 'Rotazione Z (°)', -180, 180, 0.5],
    ['sx', 'Scala X', 0.05, 12, 0.01], ['sy', 'Scala Y', 0.05, 12, 0.01], ['sz', 'Scala Z', 0.05, 12, 0.01],
  ];
  tf.innerHTML = T.map(([k, l, a, b, st]) => row(l, `<input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}"><input type="number" data-n="${k}" step="${st}">`)).join('');
  const onTf = (k: string, v: number) => {
    if (!sel || !isFinite(v)) return;
    const e = new THREE.Euler().setFromQuaternion(proxy.quaternion, 'YXZ');
    const R = THREE.MathUtils.degToRad;
    if (k === 'px') proxy.position.x = v; else if (k === 'py') proxy.position.y = v; else if (k === 'pz') proxy.position.z = v;
    else if (k === 'rx') { e.x = R(v); proxy.quaternion.setFromEuler(e); } else if (k === 'ry') { e.y = R(v); proxy.quaternion.setFromEuler(e); } else if (k === 'rz') { e.z = R(v); proxy.quaternion.setFromEuler(e); }
    else if (k[0] === 's') {
      if ((q<HTMLInputElement>('#dz-uni')).checked) { const f = v / ((proxy.scale as unknown as Record<string, number>)[k[1]] || 1); proxy.scale.multiplyScalar(f); }
      else (proxy.scale as unknown as Record<string, number>)[k[1]] = v;
    }
    applyProxy();
  };
  tf.querySelectorAll<HTMLInputElement>('input').forEach((inp2) => { inp2.oninput = () => onTf(inp2.dataset.k ?? inp2.dataset.n ?? '', parseFloat(inp2.value)); });
  const htf = q('#dz-hut-tfrows');
  const HT: [string, string, number, number, number][] = [
    ['px', 'Posizione X', -40, 40, 0.02], ['py', 'Posizione Y (altezza)', -40, 40, 0.02], ['pz', 'Posizione Z', -40, 40, 0.02],
    ['rx', 'Rotazione X (°)', -180, 180, 0.5], ['ry', 'Rotazione Y (°)', -180, 180, 0.5], ['rz', 'Rotazione Z (°)', -180, 180, 0.5],
    ['sx', 'Scala X', 0.05, 8, 0.01], ['sy', 'Scala Y', 0.05, 8, 0.01], ['sz', 'Scala Z', 0.05, 8, 0.01],
  ];
  htf.innerHTML = HT.map(([k, l, a, b, st]) => row(l, `<input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}"><input type="number" data-n="${k}" min="${a}" max="${b}" step="${st}">`)).join('');
  q('#dz-hut-tf').querySelectorAll<HTMLInputElement>('input').forEach((inp2) => {
    inp2.oninput = () => {
      const k = inp2.dataset.k ?? inp2.dataset.n ?? '';
      const v = parseFloat(inp2.value);
      if (!k || !isFinite(v)) return;
      tuneHut(k, v);
      const uni = (q<HTMLInputElement>('#dz-hut-uni')).checked;
      if (uni && (k === 'sx' || k === 'sy' || k === 'sz') && hutTune()?.kind === 'log') {
        for (const ax of ['sx', 'sy', 'sz']) if (ax !== k) tuneHut(ax, Math.abs(v));
      }
      const shown = hutTune();
      if (!shown) return;
      const map: Record<string, number> = { px: shown.x, py: shown.y, pz: shown.z, rx: shown.rx, ry: shown.ry, rz: shown.rz, sx: shown.sx, sy: shown.sy, sz: shown.sz };
      const keys = uni && shown.kind === 'log' && (k === 'sx' || k === 'sy' || k === 'sz') ? ['sx', 'sy', 'sz'] : [k];
      for (const key of keys) {
        q('#dz-hut-tf').querySelectorAll<HTMLInputElement>(`input[data-k="${key}"],input[data-n="${key}"]`).forEach((o) => {
          if (o !== inp2) o.value = (Math.round(map[key] * 100) / 100).toString();
        });
      }
      markDirty();
    };
  });
  // light
  const hour = q<HTMLInputElement>('#dz-hour');
  hour.oninput = () => { dbg.hour = parseFloat(hour.value); q('#dz-hourv').textContent = hhmm(dbg.hour); };
  q<HTMLSelectElement>('#dz-wx').onchange = (e) => {
    const k = (e.target as HTMLSelectElement).value;
    const full = WEATHERS.find((w) => w.kind === k);
    if (!full) { if (savedWeather) Object.assign(G.weather, JSON.parse(savedWeather)); return; }
    Object.assign(G.weather, { kind: full.kind, icon: full.icon, wind: full.wind, snow: full.snow, fog: full.fog, tempOff: full.tempOff, target: { wind: full.wind, snow: full.snow, fog: full.fog, tempOff: full.tempOff } });
  };
  if (level.weather) {
    const sel = q<HTMLSelectElement>('#dz-wx');
    if ([...sel.options].some((o) => o.value === level.weather!.kind)) sel.value = level.weather.kind;
  }
  root.querySelectorAll<HTMLElement>('.dz-sub button').forEach((b) => (b.onclick = () => {
    tab = b.dataset.k as PresetKey;
    root.querySelectorAll('.dz-sub button').forEach((x) => x.classList.toggle('on', x === b));
    dbg.hour = level.light[tab].h; refreshLight();
  }));
  q('#dz-lreset').onclick = () => { level.light[tab] = defaultLight()[tab]; markDirty(); refreshLight(); };
  q('#dz-openfx').onclick = () => { (root.querySelector('.dz-tabs:not(.dz-sub) button[data-t=fx]') as HTMLElement).click(); };
  q('#dz-fxreset').onclick = () => { level.post = defaultPost(); markDirty(); refreshFx(); };
  refreshLight();
  refreshFx();
  // save
  const saveWorld = async () => {
    commitNav();
    agentSteer.rebuild();
    commitPackFit();
    commitVehicle();
    rememberRifleGrip();
    const wxName = (q<HTMLSelectElement>('#dz-wx')).value;
    const full = WEATHERS.find((w) => w.kind === wxName);
    level.hour = Math.round((((dbg.hour % 24) + 24) % 24) * 100) / 100;
    level.weather = full ? { kind: full.kind, icon: full.icon, wind: full.wind, snow: full.snow, fog: full.fog, tempOff: full.tempOff } : null;
    if (full) Object.assign(G.weather, { kind: full.kind, icon: full.icon, wind: full.wind, snow: full.snow, fog: full.fog, tempOff: full.tempOff, target: { wind: full.wind, snow: full.snow, fog: full.fog, tempOff: full.tempOff } });
    status('Salvo il mondo…');
    const data = snapshot();
    const savedAt = Date.now();
    for (const d of data.models.defs) {
      if (!d.file.startsWith('local:')) continue;
      const raw = d.file.slice(6);
      const id = raw.replace(/[^a-z0-9]/gi, '');
      const buf = await readLocal(raw);
      if (!buf) { status('Manca il file del modello ' + d.name, true); return; }
      const up = await fetch('/__level/model?id=' + id, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: buf });
      if (!up.ok) { status('Non riesco a fissare il modello ' + d.name, true); return; }
      d.file = 'assets/level/models/' + id + '.glb';
      const live = level.models.defs.find((x) => x.id === d.id);
      if (live) live.file = d.file;
    }
    let bakedOk = false;
    let github = false;
    let ghError = '';
    try {
      const r = await fetch('/__level', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, savedAt }) });
      if (r.ok) {
        try {
          const info = await r.json() as { github?: boolean; error?: string };
          github = !!info.github;
          ghError = info.error || '';
        } catch { github = false; }
        const back = await (await fetch('/__level?t=' + Date.now(), { cache: 'no-store' })).json();
        bakedOk = back?.savedAt === savedAt && !!back?.light;
      }
    } catch { bakedOk = false; }
    if (bakedOk) {
      savedHour = dbg.hour;
      savedWeather = JSON.stringify(G.weather);
    }
    const st = readStore();
    const name = (q<HTMLInputElement>('#dz-vname')).value.trim() || 'Mondo ' + (st.versions.length + 1);
    st.versions.unshift({ name, t: savedAt, data });
    if (st.versions.length > 8) st.versions.length = 8;
    if (bakedOk) st.active = null;
    else st.active = data;
    const localOk = writeStore(st);
    if (!localOk && bakedOk) { try { localStorage.removeItem('valanga_editor'); } catch { /* the file is the game */ } }
    if (!bakedOk && !localOk) { status('Non riesco a salvare', true); return; }
    if (!bakedOk) { status('Salvato solo in questo browser: la prossima partita qui lo usa, ma non è ancora il mondo fisso.', true); dirty = false; listVersions(); return; }
    if (!github) {
      status('Il mondo è fissato: ogni partita nuova parte da qui. Su GitHub non è andato' + (ghError ? ' (' + ghError + ')' : '') + '.', true);
      dirty = false;
      listVersions();
      return;
    }
    dirty = false;
    (q<HTMLInputElement>('#dz-vname')).value = '';
    status('Salvato su GitHub. Ricarico: ogni partita parte da questo mondo.');
    setTimeout(() => reopen(), 600);
  };
  function refreshSpawn() {
    const el = q('#dz-spawntxt');
    if (!el) return;
    const here = `Il giocatore adesso è a ${P.pos.x.toFixed(1)}, ${P.pos.z.toFixed(1)}`;
    const s = level.spawn;
    el.textContent = s
      ? `${here}. Ogni partita nuova parte da ${s.x.toFixed(1)}, ${s.z.toFixed(1)}.`
      : `${here}. La partenza è ancora quella di default: premi il pulsante per fissare questo punto.`;
  }
  q('#dz-spawn').onclick = () => {
    level.spawn = { x: Math.round(P.pos.x * 10) / 10, z: Math.round(P.pos.z * 10) / 10, h: Math.round(P.heading * 100) / 100 };
    markDirty();
    refreshSpawn();
    status(`Partenza fissata a ${level.spawn.x}, ${level.spawn.z}. Salvo il mondo…`);
    void saveWorld();
  };
  q('#dz-save').onclick = () => { void saveWorld(); };
  const bindPk = (id: string) => {
    const r = q<HTMLInputElement>('#' + id + 'r'), n = q<HTMLInputElement>('#' + id);
    r.oninput = () => { if (packFill) return; n.value = r.value; applyPackFields(); };
    n.oninput = () => { if (packFill) return; r.value = n.value; applyPackFields(); };
  };
  for (const id of ['dz-pkpx', 'dz-pkpy', 'dz-pkpz', 'dz-pkrx', 'dz-pkry', 'dz-pkrz', 'dz-pks']) bindPk(id);
  q('#dz-pkbone').onchange = () => { movePackBone((q<HTMLSelectElement>('#dz-pkbone')).value); touchPack(); fillPackFields(); };
  q('#dz-pkuni').onchange = () => {
    if ((q<HTMLInputElement>('#dz-pkuni')).checked && P.pack) { P.pack.scale.setScalar(P.pack.scale.x || 0.38); touchPack(); fillPackFields(); }
  };
  q('#dz-pksave').onclick = () => {
    if (!commitPackFit(true)) { status('Non c\'è uno zaino da salvare.', true); return; }
    markDirty();
    status('Aggancio salvato. Ora Salva il mondo, così resta in ogni partita.');
  };
  q('#dz-pktry').onclick = () => {
    if (!P.pack) { status('Il modello dello zaino non si è caricato.', true); return; }
    commitPackFit(true);
    setPackPreview(true);
    toggle(false);
    notify('Zaino di prova addosso. Girati per vederlo sulla schiena. F9 per tornare a sistemarlo.', 'good');
  };
  q('#dz-pkreset').onclick = () => {
    applyPackFit(defaultPackFit());
    touchPack();
    (q<HTMLSelectElement>('#dz-pkbone')).value = 'UpperChest';
    (q<HTMLInputElement>('#dz-pkuni')).checked = true;
    fillPackFields();
    status('Posa iniziale. Salva aggancio se la tieni.');
  };
  q('#dz-pkoff').onclick = () => {
    setPackPreview(false);
    if (mainTab === 'pack') setPackEditing(true);
    status(G.worn.backpack ? 'Prova tolta: resta lo zaino che hai indossato.' : 'Prova tolta. Lo zaino si vede solo quando lo indossi.');
  };
  const bindRf = (id: string) => {
    const r = q<HTMLInputElement>('#' + id + 'r'), n = q<HTMLInputElement>('#' + id);
    r.oninput = () => { if (rifleFill) return; n.value = r.value; applyRifleFields(); };
    n.oninput = () => { if (rifleFill) return; r.value = n.value; applyRifleFields(); };
  };
  for (const id of ['dz-rfpx', 'dz-rfpy', 'dz-rfpz', 'dz-rfrx', 'dz-rfry', 'dz-rfrz', 'dz-rfs']) bindRf(id);
  const yawN = q('#dz-rfyaw') as HTMLInputElement;
  const yawR = q('#dz-rfyawr') as HTMLInputElement;
  yawR.oninput = () => onYaw(parseFloat(yawR.value));
  yawN.oninput = () => onYaw(parseFloat(yawN.value));
  q('#dz-rflaser').onchange = () => { if (!editorLaser()) paintPoseLaser(false, '', 'player', null, null); };
  const laserH = q('#dz-rflaserh') as HTMLInputElement;
  const laserHr = q('#dz-rflaserhr') as HTMLInputElement;
  laserHr.oninput = () => { if (laserFill) return; laserH.value = laserHr.value; onLaserFit(); };
  laserH.oninput = () => { if (laserFill) return; laserHr.value = laserH.value; onLaserFit(); };
  q('#dz-rflasergun').onchange = () => onLaserFit();
  const laserLen = q('#dz-rflaserlen') as HTMLInputElement;
  const laserLenR = q('#dz-rflaserlenr') as HTMLInputElement;
  laserLenR.oninput = () => { if (laserFill) return; laserLen.value = laserLenR.value; onLaserFit(); };
  laserLen.oninput = () => { if (laserFill) return; laserLenR.value = laserLen.value; onLaserFit(); };
  q('#dz-rfuni').onchange = () => {
    const w = gun();
    if ((q<HTMLInputElement>('#dz-rfuni')).checked && w) { w.scale.setScalar(w.scale.x || 1); rememberRifleGrip(); fillRifleFields(); }
  };
  q('#dz-rffreeze-r').onchange = () => setArmFreeze('right', (q<HTMLInputElement>('#dz-rffreeze-r')).checked);
  q('#dz-rffreeze-l').onchange = () => setArmFreeze('left', (q<HTMLInputElement>('#dz-rffreeze-l')).checked);
  root.querySelectorAll<HTMLButtonElement>('#dz-colpogait button[data-cg]').forEach((b) => (b.onclick = () => { setColpoGait(b.dataset.cg || 'Walk'); syncColpoRow(); }));
  const scrubColpo = (v: number) => {
    setRiflePaused(true);
    markRiflePlay(false);
    setColpoTime(v);
    syncColpoRow();
  };
  const durEl = q('#dz-colpodur') as HTMLInputElement;
  const durR = q('#dz-colpodurr') as HTMLInputElement;
  const timEl = q('#dz-colpot') as HTMLInputElement;
  const timR = q('#dz-colpotr') as HTMLInputElement;
  durR.oninput = () => { durEl.value = durR.value; setColpoDur(parseFloat(durR.value)); syncColpoRow(); };
  durEl.oninput = () => { durR.value = durEl.value; setColpoDur(parseFloat(durEl.value)); syncColpoRow(); };
  timR.oninput = () => { timEl.value = timR.value; scrubColpo(parseFloat(timR.value)); };
  timEl.oninput = () => { timR.value = timEl.value; scrubColpo(parseFloat(timEl.value)); };
  q('#dz-colpomark').onclick = () => {
    setRiflePaused(true);
    markRiflePlay(false);
    if (!markColpoFrame()) { status('Non riesco a segnare il frame.', true); return; }
    syncColpoRow();
    status('Frame segnato. Salva agganci, poi Salva il mondo.');
  };
  q('#dz-colpodel').onclick = () => {
    if (!deleteColpoFrame()) { status('Su questo istante non c\'è un frame.', true); return; }
    syncColpoRow();
    status('Frame tolto. Salva agganci se lo tieni.');
  };
  root.querySelectorAll<HTMLInputElement>('#dz-gearpanel input[data-bone]').forEach((el) => {
    el.onchange = () => setBoneFreeze(el.dataset.bone || '', el.checked);
  });
  q('#dz-rfplay').onclick = () => { setRiflePaused(false); markRiflePlay(true); };
  q('#dz-rfstop').onclick = () => { setRiflePaused(true); markRiflePlay(false); };
  q('#dz-rfarm').onclick = () => {
    setRifleEditing(true);
    const w = gun();
    if (w) w.visible = true;
    status('Solo qui in editor: lo allinei, non entra nell\'inventario. Fuori lo ha solo se lo trova, oppure con Prova.');
  };
  q('#dz-rfsave').onclick = () => {
    void commitRifleGrips().then((ok) => {
      status(ok ? 'Pose salvate per sempre, solo per questa arma e questo personaggio.' : 'Non riesco a scrivere il file delle pose.', !ok);
    });
  };
  q('#dz-rfcopy').onclick = () => {
    if (!copyCurrentPose()) { status('Seleziona un\'animazione, poi copia.', true); return; }
    status('Posa copiata. April un\'altra animazione, anche su un\'altra arma, e incolla.');
  };
  q('#dz-rfpaste').onclick = () => {
    if (!pasteCurrentPose()) { status('Prima copia una posa.', true); return; }
    fillRifleFields();
    syncFreezeBox();
    const w = gun();
    if (w) { tc.attach(w); tc.getHelper().visible = true; }
    status('Posa incollata su questa animazione. Salva agganci se la tieni.');
  };
  const pickEnemyTool = (tool: 'rifle' | 'axe') => {
    enemyTool = tool;
    q('#dz-enrifle').classList.toggle('on', tool === 'rifle');
    q('#dz-enaxe').classList.toggle('on', tool === 'axe');
    if (mainTab === 'enemy') enterRifleEdit();
  };
  q('#dz-enrifle').onclick = () => pickEnemyTool('rifle');
  q('#dz-enaxe').onclick = () => pickEnemyTool('axe');
  const pickBowPart = (part: 'bow' | 'arrow') => {
    bowPart = part;
    q('#dz-bowpart').classList.toggle('on', part === 'bow');
    q('#dz-arrowpart').classList.toggle('on', part === 'arrow');
    if (mainTab === 'bow') enterRifleEdit();
  };
  q('#dz-bowpart').onclick = () => pickBowPart('bow');
  q('#dz-arrowpart').onclick = () => pickBowPart('arrow');
  q('#dz-rftry').onclick = () => {
    if (mainTab === 'bow') {
      if (!P.bow) { status('Il modello dell\'arco non si è caricato.', true); return; }
      if (G.mode !== 'play') { status('Entra in partita, poi prova l\'arco.', true); return; }
      commitRifleGrips();
      if (!G.inv.count('bow')) { giveItem('bow', 1); giftedBow = 1; const made = G.inv.find('bow'); if (made) made.dur = 100; }
      if (G.inv.count('arrow') < 8) { const n = 8 - G.inv.count('arrow'); giveItem('arrow', n); giftedArrows += n; }
      setHeld('bow');
      setRiflePreview(true);
      toggle(false);
      notify('Arco di prova, con le frecce. F9 per tornare a sistemarlo. Fuori dall\'editor lo hai solo se lo crei o lo trovi.', 'good');
      return;
    }
    if (!gun()) { status('Il modello del fucile non si è caricato.', true); return; }
    if (G.mode !== 'play') { status('Entra in partita, poi prova il fucile.', true); return; }
    commitRifleGrips();
    if (!G.inv.count('rifle')) { giveItem('rifle', 1); giftedRifle = 1; }
    if (!G.inv.count('ammo')) { giveItem('ammo', 6); giftedAmmo = 6; }
    setHeld('rifle');
    setRiflePreview(true);
    toggle(false);
    notify('Fucile di prova, sulle animazioni di prima. F9 per tornare a sistemarlo.', 'good');
  };
  q('#dz-rfreset').onclick = () => {
    resetRifleGrip();
    fillRifleFields();
    syncFreezeBox();
    status('Posa iniziale di questa animazione. Salva agganci se la tieni.');
  };
  q('#dz-rfanimreset').onclick = () => {
    resetAnimPose();
    fillRifleFields();
    syncFreezeBox();
    armPick = '';
    tc.setSpace('world');
    tc.setSize(0.55);
    const held = gun();
    if (held) { tc.attach(held); tc.getHelper().visible = true; }
    renderArmButtons();
    status('Animazione originale: busto, spalle, braccia, mani e arma. Salva agganci se la tieni.');
  };
  q('#dz-rfarms-clear').onclick = () => {
    clearArmPose();
    syncFreezeBox();
    armPick = '';
    tc.setSpace('world');
    tc.setSize(0.55);
    const held = gun();
    if (held) tc.attach(held);
    renderArmButtons();
    status('Braccia di questa animazione di nuovo libere. Salva agganci se la tieni.');
  };
  q('#dz-rfoff').onclick = () => {
    if (giftedRifle && G.inv.count('rifle')) G.inv.remove('rifle', giftedRifle);
    if (giftedAmmo && G.inv.count('ammo')) G.inv.remove('ammo', giftedAmmo);
    if (giftedBow && G.inv.count('bow')) G.inv.remove('bow', giftedBow);
    if (giftedArrows && G.inv.count('arrow')) G.inv.remove('arrow', giftedArrows);
    giftedRifle = 0; giftedAmmo = 0; giftedBow = 0; giftedArrows = 0;
    setRiflePreview(false);
    if (G.held === 'rifle' && !G.inv.count('rifle')) setHeld(G.inv.count('axe') ? 'axe' : 'none');
    else if (G.held === 'rifle') setHeld('none');
    else if (G.held === 'bow' && !G.inv.count('bow')) setHeld('none');
    if (mainTab === 'rifle' || mainTab === 'bow' || mainTab === 'axe' || mainTab === 'enemy') setRifleEditing(true);
    status('Prova tolta.');
  };
  const bindVh = (id: string) => {
    const r = q<HTMLInputElement>('#' + id + 'r'), n = q<HTMLInputElement>('#' + id);
    r.oninput = () => { if (vehFill) return; n.value = r.value; applyVehicleFields(); };
    n.oninput = () => { if (vehFill) return; r.value = n.value; applyVehicleFields(); };
  };
  for (const id of ['dz-vhx', 'dz-vhz', 'dz-vhy', 'dz-vhs']) bindVh(id);
  q('#dz-vhuni').onchange = () => {
    if ((q<HTMLInputElement>('#dz-vhuni')).checked) {
      car.obj.scale.setScalar(car.obj.scale.x || 1);
      vehPrevS.copy(car.obj.scale);
      touchVehicle(); markDirty(); fillVehicleFields();
    }
  };
  q('#dz-vhsave').onclick = () => {
    if (!commitVehicle(true)) { status('Non c\'è un veicolo da salvare.', true); return; }
    markDirty();
    const v = level.vehicle!;
    status(`Posizione salvata (${v.x}, ${v.z}). Ora Salva il mondo, così ogni partita nuova lo trova lì.`);
  };
  q('#dz-vhtry').onclick = () => startVehicleTest();
  q('#dz-vhhere').onclick = () => {
    poseVehicle(dbg.target.x, dbg.target.z, car.heading, car.obj.scale.x || 1);
    touchVehicle();
    markDirty();
    frameVehicle();
    fillVehicleFields();
    status('Veicolo al centro della visuale. Salva posizione se la tieni.');
  };
  q('#dz-vhreset').onclick = () => {
    resetVehicleSpawn();
    markDirty();
    frameVehicle();
    (q<HTMLInputElement>('#dz-vhuni')).checked = true;
    fillVehicleFields();
    status('Posa iniziale, quella della valle. Salva il mondo se la tieni.');
  };
  q('#dz-bed-logs').onclick = () => showBed('logs', 0);
  q('#dz-bed-crates').onclick = () => showBed('crates', 0);
  let bedFill = false;
  const fillBedScales = () => {
    bedFill = true;
    const set = (id: string, v: number) => {
      const s = String(Math.round(v * 100) / 100);
      const n = q<HTMLInputElement>('#' + id), r = q<HTMLInputElement>('#' + id + 'r');
      if (n) n.value = s;
      if (r) r.value = s;
    };
    set('dz-bed-ls', cargoScale('logs'));
    set('dz-bed-cs', cargoScale('crates'));
    bedFill = false;
  };
  const setBedScale = (kind: 'logs' | 'crates', raw: number) => {
    if (bedFill || !isFinite(raw)) return;
    const s = Math.min(2.5, Math.max(0.3, raw));
    const b = ensureBed();
    if (kind === 'logs') b.logS = s; else b.crateS = s;
    applyCargoScale();
    layoutLogs();
    if (bedOn) for (const g of bedGhosts) g.scale.setScalar(cargoScale(bedKind) / Math.max(0.2, car.obj.scale.x || 1));
    markDirty();
  };
  const bindBed = (id: string, kind: 'logs' | 'crates') => {
    const r = q<HTMLInputElement>('#' + id + 'r'), n = q<HTMLInputElement>('#' + id);
    r.oninput = () => { if (bedFill) return; n.value = r.value; setBedScale(kind, parseFloat(r.value)); };
    n.oninput = () => { if (bedFill) return; r.value = n.value; setBedScale(kind, parseFloat(n.value)); };
  };
  bindBed('dz-bed-ls', 'logs');
  bindBed('dz-bed-cs', 'crates');
  fillBedScales();
  q('#dz-bed-save').onclick = () => {
    ensureBed();
    markDirty();
    status('Posti del cassone salvati. Ora Salva il mondo, così restano in ogni partita.');
  };
  q('#dz-bed-reset').onclick = () => {
    resetBed();
    applyCargoScale();
    markDirty();
    fillBedScales();
    showBed(bedKind, 0);
    status('Posti iniziali del cassone, scala 1. Salva il mondo se li tieni.');
  };
  q('#dz-vhstop').onclick = () => {
    if (!isTestDrive()) { status('Non c\'è una prova in corso.', true); return; }
    endVehicleTest();
    frameVehicle();
    fillVehicleFields();
    status('Prova annullata: il veicolo è tornato dov\'era. La riparazione non conta.');
  };
  paintBedButtons();
  const expBox = q('#dz-exp'), expTxt = q<HTMLTextAreaElement>('#dz-exptxt'), expMsg = q('#dz-expmsg');
  const MAP_FILE = 'edits.json';
  const mapJson = () => {
    endSnow(); endSculpt(); endGrass(); endRoad();
    commitNav();
    if (sel) sel.record();
    commitPackFit();
    commitVehicle();
    rememberRifleGrip();
    const data = snapshot();
    const bits = [
      `neve ${data.snow.length}`,
      `montagne ${data.sculpt.length}`,
      `rampe ${data.ramps?.length ?? 0}`,
      `acqua ${data.waters.length}`,
      `strade ${data.roads.length}`,
      `erba ${data.grass.length}`,
      `alberi +${data.trees.added.length} / −${data.trees.edits.filter((e) => e.del).length}`,
      `tolti dal mondo ${data.fixtures.filter((f) => f.del).length + data.sites.filter((s) => s.del).length}`,
      `pareti ${data.walls.length}`,
      `grotte ${data.caves?.length ?? 0}`,
      `navigazione ${data.nav ? 'sì' : 'no'}`,
      `interfaccia ${data.hud ? 'sì' : 'no'}`,
      `pareti invisibili ${data.gates?.length ?? 0}`,
      `zone riparo ${data.shelters?.length ?? 0}`,
      `oggetti ${data.models.placed.length + data.ents.length}`,
    ];
    return { json: JSON.stringify({ ...data, savedAt: Date.now() }), bits };
  };
  const downloadMap = (json: string) => {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = MAP_FILE; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
  const copyNow = async () => {
    expTxt.focus(); expTxt.select();
    let ok = false;
    try { await navigator.clipboard.writeText(expTxt.value); ok = true; } catch { /* blocked inside a frame: fall back */ }
    if (!ok) { try { expTxt.focus(); expTxt.select(); ok = document.execCommand('copy'); } catch { ok = false; } }
    expMsg.textContent = ok ? 'Copiato! Incollalo qui in chat e lo inserisco nel gioco.'+(expMsg.textContent?.includes('glb') ? ' ' + expMsg.textContent.slice(expMsg.textContent.indexOf('Mandami')) : '') : 'Non riesco a copiare da solo: il testo qui sotto è già selezionato, premi Ctrl+C e incollalo in chat.';
    expTxt.focus(); expTxt.select();
  };
  q('#dz-export').onclick = () => {
    const { json, bits } = mapJson();
    expTxt.value = json;
    expBox.style.display = 'flex';
    const loc = level.models.defs.filter((d) => d.file.startsWith('local:')).map((d) => d.name);
    expMsg.textContent = `edits.json (${Math.max(1, Math.round(json.length / 1024))} KB): ${bits.join(', ')}. Sostituisci public/assets/level/edits.json e caricalo su GitHub.` + (loc.length ? ` I modelli solo su questo computer non sono nel file: ${loc.join(', ')}.` : '');
    try { downloadMap(json); expMsg.textContent += ' Download avviato.'; }
    catch { expMsg.textContent += ' Se il file non parte, usa Scarica file o Copia.'; }
  };
  q('#dz-expcopy').onclick = () => void copyNow();
  q('#dz-expx').onclick = () => { expBox.style.display = 'none'; };
  q('#dz-expdl').onclick = () => {
    try {
      if (!expTxt.value) { const packed = mapJson(); expTxt.value = packed.json; }
      downloadMap(expTxt.value);
      expMsg.textContent = 'Download di edits.json avviato. Mettilo in public/assets/level/ al posto di quello vecchio, poi caricalo su GitHub.';
    } catch { expMsg.textContent = 'Il download non è disponibile qui: usa Copia e incolla il testo in edits.json.'; }
  };
  const file = q<HTMLInputElement>('#dz-file');
  q('#dz-import').onclick = () => file.click();
  file.onchange = async () => {
    const f = file.files?.[0]; if (!f) return;
    try { const data = JSON.parse(await f.text()); const st = readStore(); adopt(data); st.active = snapshot(); st.versions.unshift({ name: 'Importato: ' + f.name, t: Date.now(), data: st.active }); writeStore(st); reopen(); }
    catch { status('File non valido', true); }
  };
  // roads
  root.querySelectorAll<HTMLElement>('.dz-rtool button').forEach((b) => (b.onclick = () => { road.tool = b.dataset.rt as 'draw'; root.querySelectorAll('.dz-rtool button').forEach((x) => x.classList.toggle('on', x === b)); }));
  root.querySelectorAll<HTMLElement>('.dz-rtype button').forEach((b) => (b.onclick = () => { road.t = +b.dataset.ty!; road.tool = 'draw'; root.querySelectorAll('.dz-rtype button').forEach((x) => x.classList.toggle('on', x === b)); root.querySelectorAll('.dz-rtool button').forEach((x) => x.classList.toggle('on', (x as HTMLElement).dataset.rt === 'draw')); }));
  const rw = q<HTMLInputElement>('#dz-rw');
  rw.oninput = () => { road.w = parseFloat(rw.value); q('#dz-rwv').textContent = rw.value; };
  q<HTMLInputElement>('#dz-rg').onchange = (e) => { road.g = (e.target as HTMLInputElement).checked; };
  root.querySelectorAll<HTMLElement>('.dz-rshape button').forEach((b) => (b.onclick = () => { road.sh = +b.dataset.rsh!; root.querySelectorAll('.dz-rshape button').forEach((x) => x.classList.toggle('on', x === b)); }));
  const ra = q<HTMLInputElement>('#dz-ra');
  ra.oninput = () => { road.a = parseFloat(ra.value); q('#dz-rav').textContent = road.a >= 0.97 ? 'Piena' : road.a <= 0.04 ? 'Appena' : `${Math.round(road.a * 100)}%`; };
  q('#dz-rundo').onclick = () => { if (undoRoad()) markDirty(); };
  q('#dz-rclear').onclick = () => { if (confirm('Cancellare tutte le strade? Puoi sempre tornare a una versione salvata.') && clearRoads()) markDirty(); };
  // sculpt
  root.querySelectorAll<HTMLElement>('.dz-sshape button').forEach((b) => (b.onclick = () => {
    if (b.id === 'dz-grotta') { setCaveMode(true); return; }
    sc.s = +b.dataset.sh!;
    setCaveMode(false);
  }));
  const shI = q<HTMLInputElement>('#dz-sh'), srI = q<HTMLInputElement>('#dz-sr');
  shI.oninput = () => { sc.h = parseFloat(shI.value); q('#dz-shv').textContent = (sc.h > 0 ? '+' : '') + sc.h; };
  srI.oninput = () => { sc.r = parseFloat(srI.value); q('#dz-srv').textContent = srI.value; };
  q('#dz-sundo').onclick = () => { if ((rampTool && !caveTool ? undoRamp() : undoSculpt())) markDirty(); };
  q('#dz-sclear').onclick = () => { if (confirm('Riportare tutto il terreno com\'era? Le rampe montane si cancellano insieme. Puoi sempre tornare a una versione salvata.') && clearSculpt()) markDirty(); };
  const rpwI = q<HTMLInputElement>('#dz-rpw'), rpbI = q<HTMLInputElement>('#dz-rpb');
  rpwI.oninput = () => { rp.w = Math.min(12, Math.max(2, parseFloat(rpwI.value))); q('#dz-rpwv').textContent = rpwI.value; };
  rpbI.oninput = () => { rp.bank = Math.min(10, Math.max(1.5, parseFloat(rpbI.value))); q('#dz-rpbv').textContent = rpbI.value; };
  q<HTMLInputElement>('#dz-rsnap').onchange = (e) => { rp.snap = (e.target as HTMLInputElement).checked; };
  const cvrI = q<HTMLInputElement>('#dz-cvr'), cviI = q<HTMLInputElement>('#dz-cvi');
  cvrI.oninput = () => { cv.r = parseFloat(cvrI.value); q('#dz-cvrv').textContent = cvrI.value; };
  cviI.oninput = () => { cv.d = parseFloat(cviI.value); q('#dz-cviv').textContent = cviI.value; };
  q('#dz-cvundo').onclick = () => { if (undoCave()) markDirty(); };
  q('#dz-cvclear').onclick = () => { if (confirm('Cancellare tutte le grotte? La montagna resta. Puoi sempre tornare a una versione salvata.') && clearCaves()) markDirty(); };
  root.querySelectorAll<HTMLElement>('.dz-wtool button').forEach((b) => (b.onclick = () => setPlaceTool((b.dataset.wt as 'brush' | 'wall' | 'deck' | 'snow' | 'ramp') || 'brush')));
  const wwI = q<HTMLInputElement>('#dz-ww'), whI = q<HTMLInputElement>('#dz-wh');
  wwI.oninput = () => { wallSz.w = parseFloat(wwI.value); q('#dz-wwv').textContent = wwI.value; };
  whI.oninput = () => { wallSz.h = parseFloat(whI.value); q('#dz-whv').textContent = whI.value; };
  q('#dz-wadd').onclick = () => placeRockWall(dbg.target.x, dbg.target.z);
  const dwI = q<HTMLInputElement>('#dz-dw'), ddI = q<HTMLInputElement>('#dz-dd');
  dwI.oninput = () => { deckSz.w = parseFloat(dwI.value); q('#dz-dwv').textContent = dwI.value; };
  ddI.oninput = () => { deckSz.d = parseFloat(ddI.value); q('#dz-ddv').textContent = ddI.value; };
  q('#dz-dadd').onclick = () => placeDeck(dbg.target.x, dbg.target.z);
  root.querySelectorAll<HTMLElement>('.dz-ntool button').forEach((b) => (b.onclick = () => { sn.erase = b.dataset.nt === 'erase'; root.querySelectorAll('.dz-ntool button').forEach((x) => x.classList.toggle('on', x === b)); }));
  root.querySelectorAll<HTMLElement>('.dz-nshape button').forEach((b) => (b.onclick = () => { sn.sh = +b.dataset.nh!; root.querySelectorAll('.dz-nshape button').forEach((x) => x.classList.toggle('on', x === b)); }));
  const nwI = q<HTMLInputElement>('#dz-nw'), nhI = q<HTMLInputElement>('#dz-nh');
  nwI.oninput = () => { sn.w = Math.min(10, Math.max(0.01, parseFloat(nwI.value))); q('#dz-nwv').textContent = nwI.value; };
  nhI.oninput = () => { sn.h = Math.min(1.5, Math.max(0, parseFloat(nhI.value))); q('#dz-nhv').textContent = sn.h.toFixed(2); };
  q('#dz-nundo').onclick = () => { if (undoSnow()) markDirty(); };
  q('#dz-nclear').onclick = () => { if (confirm('Cancellare tutta la neve dipinta? La neve della valle resta. Puoi sempre tornare a una versione salvata.') && clearSnow()) markDirty(); };
  root.querySelectorAll<HTMLElement>('.dz-gtool button').forEach((b) => (b.onclick = () => { gr.erase = b.dataset.gt === 'erase'; root.querySelectorAll('.dz-gtool button').forEach((x) => x.classList.toggle('on', x === b)); }));
  const grI = q<HTMLInputElement>('#dz-gr'), gdI = q<HTMLInputElement>('#dz-gd'), gsI = q<HTMLInputElement>('#dz-gs');
  grI.oninput = () => { gr.r = parseFloat(grI.value); q('#dz-grv').textContent = grI.value; };
  gdI.oninput = () => { gr.d = parseFloat(gdI.value); q('#dz-gdv').textContent = Math.round(gr.d * 100) + '%'; };
  gsI.oninput = () => { gr.sc = parseFloat(gsI.value); q('#dz-gsv').textContent = gsI.value; };
  q('#dz-gundo').onclick = () => { if (undoGrass()) markDirty(); };
  q('#dz-gclear').onclick = () => { if (confirm('Cancellare tutta l\'erba dipinta? Puoi sempre tornare a una versione salvata.') && clearGrass()) markDirty(); };
  root.querySelectorAll<HTMLElement>('.dz-nvtool button').forEach((b) => (b.onclick = () => {
    nv.v = +(b.dataset.nv ?? 1);
    root.querySelectorAll('.dz-nvtool button').forEach((x) => x.classList.toggle('on', x === b));
  }));
  const nvr = q<HTMLInputElement>('#dz-nvr');
  nvr.oninput = () => { nv.r = Math.min(15, Math.max(0.5, parseFloat(nvr.value) || 4)); q('#dz-nvrv').textContent = String(Math.round(nv.r * 10) / 10); };
  const nvBlock = q<HTMLInputElement>('#dz-nvblock');
  nvBlock.checked = level.navBlock !== false;
  nvBlock.onchange = () => {
    setNavBlock(nvBlock.checked);
    markDirty();
    status(nvBlock.checked ? 'Gli oggetti chiudono il percorso. Il verde non li riapre.' : 'Oggetti liberi: vale solo il colore dipinto.');
  };
  q('#dz-nvfill').onclick = () => {
    status('Segno acqua, montagne e rocce…');
    prefillNavRed();
    refreshNavStat();
    markDirty();
    status('Rosso automatico pronto. Dipingi il verde sulle vie, poi Salva il mondo.');
  };
  q('#dz-nvclear').onclick = () => {
    if (!confirm('Svuotare tutta la maschera di navigazione?')) return;
    clearNavMask();
    refreshNavStat();
    markDirty();
    status('Maschera svuotata.');
  };
  refreshNavStat();
  const gwI = q<HTMLInputElement>('#dz-gw'), ghI = q<HTMLInputElement>('#dz-gh'), gtI = q<HTMLInputElement>('#dz-gthick');
  gwI.oninput = () => { gateSz.w = parseFloat(gwI.value); q('#dz-gwv').textContent = gwI.value; };
  ghI.oninput = () => { gateSz.h = parseFloat(ghI.value); q('#dz-ghv').textContent = ghI.value; };
  gtI.oninput = () => { gateSz.d = parseFloat(gtI.value); q('#dz-gthickv').textContent = gtI.value; };
  q('#dz-gadd').onclick = () => placeInvisible(dbg.target.x, dbg.target.z);
  q<HTMLInputElement>('#dz-gatemsgon').onchange = () => {
    const g = sel?.kind === 'gate' ? sel.gate : null; if (!g) return;
    g.msgOn = q<HTMLInputElement>('#dz-gatemsgon').checked;
    markDirty();
    renderGatePanel();
  };
  q<HTMLTextAreaElement>('#dz-gatemsg').oninput = () => {
    const g = sel?.kind === 'gate' ? sel.gate : null; if (!g) return;
    g.msg = q<HTMLTextAreaElement>('#dz-gatemsg').value.slice(0, 180);
    markDirty();
    renderGatePanel();
  };
  q('#dz-sadd').onclick = () => placeShelter(dbg.target.x, dbg.target.z);
  q('#dz-cadd').onclick = () => placeCover(dbg.target.x, dbg.target.z);
  const zone = () => sel?.kind === 'shelter' ? sel.shelter : null;
  const rateOf = (id: string) => Math.max(-0.5, Math.min(0.5, parseFloat(q<HTMLInputElement>(id).value) || 0));
  q<HTMLInputElement>('#dz-scave').onchange = () => { const s = zone(); if (!s) return; s.cave = q<HTMLInputElement>('#dz-scave').checked; markDirty(); };
  q<HTMLInputElement>('#dz-sstorm').onchange = () => { const s = zone(); if (!s) return; s.storm = q<HTMLInputElement>('#dz-sstorm').checked; markDirty(); renderShelterPanel(); };
  q<HTMLInputElement>('#dz-stemp-on').onchange = () => { const s = zone(); if (!s) return; s.tempOn = q<HTMLInputElement>('#dz-stemp-on').checked; markDirty(); renderShelterPanel(); };
  q<HTMLInputElement>('#dz-sstam-on').onchange = () => { const s = zone(); if (!s) return; s.stamOn = q<HTMLInputElement>('#dz-sstam-on').checked; markDirty(); renderShelterPanel(); };
  q<HTMLInputElement>('#dz-shp-on').onchange = () => { const s = zone(); if (!s) return; s.hpOn = q<HTMLInputElement>('#dz-shp-on').checked; markDirty(); renderShelterPanel(); };
  q<HTMLInputElement>('#dz-szoom').onchange = () => { const s = zone(); if (!s) return; s.zoom = q<HTMLInputElement>('#dz-szoom').checked; markDirty(); };
  const bindRate = (rangeId: string, numId: string, key: 'temp' | 'stam' | 'hp') => {
    const apply = (from: string, to: string) => {
      const s = zone(); if (!s) return;
      const v = rateOf(from);
      s[key] = v;
      const other = q<HTMLInputElement>(to);
      if (other) other.value = v.toFixed(2);
      markDirty();
    };
    q<HTMLInputElement>(rangeId).oninput = () => apply(rangeId, numId);
    q<HTMLInputElement>(numId).oninput = () => apply(numId, rangeId);
  };
  bindRate('#dz-stemp', '#dz-stempn', 'temp');
  bindRate('#dz-sstam', '#dz-sstamn', 'stam');
  bindRate('#dz-shp', '#dz-shpn', 'hp');
  q('#dz-hut-mv').onclick = () => { setMode('translate'); renderHutPanel(); };
  q('#dz-hut-rot').onclick = () => { setMode('rotate'); renderHutPanel(); };
  q('#dz-hut-sc').onclick = () => { setMode('scale'); renderHutPanel(); };
  q('#dz-hutadd').onclick = () => {
    const o = addHutSlot();
    attachHut(o);
    markDirty();
    renderHutPanel();
  };
  q('#dz-hutdel').onclick = () => {
    if (!removeHutSelection()) { status('Angoli e Zona Riparo restano. Puoi togliere uno slot o il banco.', true); return; }
    attachHut(editObject());
    markDirty();
    renderHutPanel();
  };
  q('#dz-hutbench').onclick = () => {
    const o = toggleHutBench();
    attachHut(o);
    markDirty();
    renderHutPanel();
  };
  q<HTMLInputElement>('#dz-hstorm').onchange = () => { patchHutShelter({ storm: q<HTMLInputElement>('#dz-hstorm').checked }); markDirty(); renderHutPanel(); };
  q<HTMLInputElement>('#dz-htemp-on').onchange = () => { patchHutShelter({ tempOn: q<HTMLInputElement>('#dz-htemp-on').checked }); markDirty(); renderHutPanel(); };
  q<HTMLInputElement>('#dz-hstam-on').onchange = () => { patchHutShelter({ stamOn: q<HTMLInputElement>('#dz-hstam-on').checked }); markDirty(); renderHutPanel(); };
  q<HTMLInputElement>('#dz-hhp-on').onchange = () => { patchHutShelter({ hpOn: q<HTMLInputElement>('#dz-hhp-on').checked }); markDirty(); renderHutPanel(); };
  const bindHut = (rangeId: string, numId: string, key: 'temp' | 'stam' | 'hp') => {
    const apply = (from: string, to: string) => {
      const v = Math.max(-0.5, Math.min(0.5, parseFloat(q<HTMLInputElement>(from).value) || 0));
      patchHutShelter({ [key]: v });
      const other = q<HTMLInputElement>(to);
      if (other) other.value = v.toFixed(2);
      markDirty();
    };
    q<HTMLInputElement>(rangeId).oninput = () => apply(rangeId, numId);
    q<HTMLInputElement>(numId).oninput = () => apply(numId, rangeId);
  };
  bindHut('#dz-htemp', '#dz-htempn', 'temp');
  bindHut('#dz-hstam', '#dz-hstamn', 'stam');
  bindHut('#dz-hhp', '#dz-hhpn', 'hp');
  bindStudio();
  // models
  const glb = q<HTMLInputElement>('#dz-glb');
  q('#dz-glbpick').onclick = () => glb.click();
  glb.onchange = () => { if (glb.files) void addModelFiles(glb.files); glb.value = ''; };
  q('#dz-msearch').oninput = renderModels;
  window.addEventListener('dragover', (e) => { if (dbg.on) e.preventDefault(); });
  window.addEventListener('drop', (e) => { if (!dbg.on) return; e.preventDefault(); if (e.dataTransfer?.files?.length) { void addModelFiles(e.dataTransfer.files); (root.querySelector('.dz-tabs button[data-t=models]') as HTMLElement).click(); } });
  q('#dz-build').onclick = () => { if (!confirm('Scartare le modifiche non salvate e ricaricare l\'ultimo mondo salvato?')) return; const st = readStore(); st.active = null; writeStore(st); reopen(); };
}
// ---------------------------------------------------------------- models tab
let mOpen = '';
function modelNote(d: ModelDef) {
  const o = d.opts, t: string[] = [];
  if (o.house) t.push('casa'); if (o.pickable) t.push('raccoglibile'); if (o.container) t.push('contenitore'); if (o.physics) t.push('fisica'); if (o.tree) t.push('albero da tagliare'); if (o.solid && !o.house && !o.pickable && !o.physics) t.push('solido');
  if (d.file.startsWith('local:')) t.push('solo qui');
  return t.join(' · ') || 'senza opzioni';
}
function renderModels() {
  const box = root.querySelector('#dz-mlist') as HTMLElement;
  const f = (root.querySelector('#dz-msearch') as HTMLInputElement).value.trim().toLowerCase();
  const defs = level.models.defs.filter((d) => !f || d.name.toLowerCase().includes(f));
  if (!defs.length) { box.innerHTML = `<div class="dz-help">${level.models.defs.length ? 'Nessun modello con questo nome.' : 'Nessun modello: trascina un file .glb qui sopra.'}</div>`; return; }
  box.innerHTML = defs.map((d) => {
    const o = d.opts, open = mOpen === d.id;
    return `<div class="dz-mdl"><div class="dz-ver"><span>${esc(d.name)}<small>${modelNote(d)}</small></span><button data-a="${d.id}">+ Aggiungi</button><button data-o="${d.id}" class="${open ? 'on' : ''}">Opzioni</button><button data-x="${d.id}" class="warn">✕</button></div>
      ${open ? `<div class="dz-opts" data-id="${d.id}">
        ${row('Nome', `<input type="text" data-f="name" value="${esc(d.name)}">`)}
        ${row('Altezza (m, 0 = originale)', `<input type="number" data-f="height" step="0.1" min="0" value="${o.height}">`)}
        ${row('Solido (blocca il passo)', `<input type="checkbox" data-f="solid" ${o.solid ? 'checked' : ''}>`)}
        ${row('Raccoglibile (inventario)', `<input type="checkbox" data-f="pickable" ${o.pickable ? 'checked' : ''}>`)}
        ${row('Contenitore da rovistare', `<input type="checkbox" data-f="container" ${o.container ? 'checked' : ''}>`)}
        ${row('Contenuto', `<select data-f="loot">${Object.entries(LOOT_NAMES).map(([k, n]) => `<option value="${k}" ${o.loot === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`)}
        ${row('Con fisica (si spinge)', `<input type="checkbox" data-f="physics" ${o.physics ? 'checked' : ''}>`)}
        ${row('Albero da tagliare (ascia)', `<input type="checkbox" data-f="tree" ${o.tree ? 'checked' : ''}>`)}
        ${row('Casa (tetto/pareti si aprono)', `<input type="checkbox" data-f="house" ${o.house ? 'checked' : ''}>`)}
        ${row('Altezza di taglio casa (m)', `<input type="number" data-f="cut" step="0.1" min="0.5" value="${o.cut}">`)}
        <div class="dz-help">Casa: se il modello ha parti chiamate tetto/roof o pareti/wall, spariscono (le pareti diventano trasparenti) quando entri; altrimenti il modello viene tagliato all'altezza indicata. Le pareti di una casa non bloccano ancora il passo.</div>
        <div class="dz-btns"><button data-ap="${d.id}" class="main">Applica e ricarica</button></div>
      </div>` : ''}</div>`;
  }).join('');
  box.querySelectorAll<HTMLElement>('button[data-a]').forEach((b) => (b.onclick = () => addModel(b.dataset.a!)));
  box.querySelectorAll<HTMLElement>('button[data-o]').forEach((b) => (b.onclick = () => { mOpen = mOpen === b.dataset.o ? '' : b.dataset.o!; renderModels(); }));
  box.querySelectorAll<HTMLElement>('button[data-x]').forEach((b) => (b.onclick = () => removeModelDef(b.dataset.x!)));
  box.querySelectorAll<HTMLElement>('button[data-ap]').forEach((b) => (b.onclick = () => {
    const st = readStore(); st.active = snapshot(); st.versions.unshift({ name: 'Modelli', t: Date.now(), data: st.active }); writeStore(st); reopen();
  }));
  box.querySelectorAll<HTMLInputElement>('.dz-opts [data-f]').forEach((el) => {
    el.onchange = () => {
      const d = level.models.defs.find((x) => x.id === (el.closest('.dz-opts') as HTMLElement).dataset.id); if (!d) return;
      const k = el.dataset.f!;
      if (k === 'name') d.name = el.value.trim() || d.name;
      else if (el.type === 'checkbox') (d.opts as unknown as Record<string, unknown>)[k] = el.checked;
      else if (k === 'loot') d.opts.loot = el.value;
      else { const v = parseFloat(el.value); if (isFinite(v)) (d.opts as unknown as Record<string, unknown>)[k] = Math.max(0, v); }
      if (k === 'house' && el.checked) { d.opts.solid = false; }
      markDirty(); if (k === 'name' || k === 'house') renderModels();
    };
  });
}
async function addModelFiles(files: FileList | File[]) {
  for (const f of Array.from(files)) {
    if (!/\.glb$/i.test(f.name)) { status('Serve un file .glb', true); continue; }
    if (f.size > 60 * 1024 * 1024) { status('File troppo grande (max 60 MB)', true); continue; }
    const buf = await f.arrayBuffer();
    if (new TextDecoder().decode(buf.slice(0, 4)) !== 'glTF') { status('Non sembra un .glb valido', true); continue; }
    const id = 'm' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    try { await saveLocal(id, buf); } catch { status('Non riesco a salvare il modello in questo browser', true); continue; }
    level.models.defs.push({ id, name: f.name.replace(/\.glb$/i, '').replace(/[_-]+/g, ' '), file: 'local:' + id, opts: defaultOpts() });
    mOpen = id; markDirty();
  }
  renderModels();
}
async function addModel(id: string) {
  const def = level.models.defs.find((x) => x.id === id); if (!def) return;
  const place: ModelPlace = { id, p: arr(_p.set(dbg.target.x, placeGround(dbg.target.x, dbg.target.z), dbg.target.z)), q: [0, 0, 0, 1], s: [1, 1, 1] };
  status('Carico il modello…');
  const pr = await spawnProp(place);
  if (!pr) { status('Questo modello non si carica (file mancante o non valido)', true); return; }
  level.models.placed.push(place);
  select(modelItem(pr)); markDirty();
}
// ready-made models of the game, placed from the Map tab like the trees (they join the Models list, options included)
const LIBRARY: { id: string; name: string; file: string; opts: Partial<ModelDef['opts']>; spin: boolean }[] = [
  { id: 'lib_cassa', name: 'Cassa', file: 'assets/models/crate.glb', opts: { container: true, loot: 'mix' }, spin: false },
  { id: 'lib_casse', name: 'Casse impilate', file: 'assets/models/crates_stack.glb', opts: { container: true, loot: 'materiali', height: 1.15 }, spin: false },
  { id: 'lib_roccia', name: 'Roccia innevata', file: 'assets/models/rock_snow.glb', opts: {}, spin: true },
  { id: 'lib_roccia2', name: 'Roccia', file: 'assets/models/rock_bare.glb', opts: {}, spin: true },
  { id: 'lib_sacco', name: 'Sacco a pelo', file: 'assets/models/sleeping_bag.glb', opts: { solid: false, pickable: true }, spin: false },
  { id: 'lib_staccionata', name: 'Staccionata', file: 'assets/models/fence.glb', opts: { height: 1 }, spin: false },
  ...EDITOR_ASSETS.map((a) => ({ id: a.id, name: a.name, file: a.file, opts: (a.height ? { height: a.height } : {}) as Partial<ModelDef['opts']>, spin: false })),
];
function renderBuildings() {
  const box = root.querySelector('#dz-blist') as HTMLElement; if (!box) return;
  box.innerHTML = BUILDING_GROUPS.map((g) => {
    const list = BUILDING_LIB.filter((b) => b.group === g);
    const btns = list.length
      ? `<div class="dz-btns">${list.map((b) => `<button type="button" data-bldg="${b.id}">+ ${esc(b.name)}</button>`).join('')}</div>`
      : `<div class="dz-help">Nessun modello ancora. Quando arriva il file .glb compare qui.</div>`;
    return `<div class="dz-selname">${g}</div>${btns}`;
  }).join('');
  box.querySelectorAll<HTMLElement>('button[data-bldg]').forEach((b) => (b.onclick = () => void placeBuilding(b.dataset.bldg!)));
}
async function placeBuilding(id: string) {
  const lib = BUILDING_LIB.find((b) => b.id === id); if (!lib) return;
  if (!level.models.defs.some((d) => d.id === id)) {
    level.models.defs.push({ id, name: lib.name, file: lib.file, opts: { ...defaultOpts(), height: lib.height, solid: true, house: false, pickable: false, physics: false } });
  }
  const place: ModelPlace = { id, explorable: true, p: arr(_p.set(dbg.target.x, placeGround(dbg.target.x, dbg.target.z), dbg.target.z)), q: [0, 0, 0, 1], s: [1, 1, 1] };
  status('Carico l\'edificio…');
  const pr = await spawnProp(place);
  if (!pr) { status('Questo edificio non si carica', true); return; }
  status('');
  level.models.placed.push(place);
  select(modelItem(pr)); markDirty();
}
async function placeLib(id: string) {
  const lib = LIBRARY.find((l) => l.id === id); if (!lib) return;
  if (!level.models.defs.some((d) => d.id === id)) { level.models.defs.push({ id, name: lib.name, file: lib.file, opts: { ...defaultOpts(), ...lib.opts } }); renderModels(); }
  // rocks come out turned and sized a little differently every time
  const k = lib.spin ? 0.85 + Math.random() * 0.3 : 1;
  _q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), lib.spin ? Math.random() * 6.28 : 0);
  const place: ModelPlace = { id, p: arr(_p.set(dbg.target.x, placeGround(dbg.target.x, dbg.target.z), dbg.target.z)), q: arr(_q), s: [k, k, k] };
  status('Carico il modello…');
  const pr = await spawnProp(place);
  if (!pr) { status('Questo modello non si carica', true); return; }
  status('');
  level.models.placed.push(place);
  select(modelItem(pr)); markDirty();
}
function removeModelDef(id: string) {
  const n = level.models.placed.filter((p) => p.id === id).length;
  if (!confirm(n ? `Eliminare il modello e i suoi ${n} esemplari sulla mappa?` : 'Eliminare il modello dalla libreria?')) return;
  if (sel?.kind === 'model') select(null);
  for (const pr of [...props]) if (pr.def.id === id) removeProp(pr);
  level.models.placed = level.models.placed.filter((p) => p.id !== id);
  const d = level.models.defs.find((x) => x.id === id);
  if (d?.file.startsWith('local:')) void dropLocal(id);
  level.models.defs = level.models.defs.filter((x) => x.id !== id);
  forgetTemplates(id); markDirty(); renderModels();
}
function reopen() { sessionStorage.setItem('valanga_dbg_reopen', '1'); location.reload(); }
function listVersions() {
  const box = root.querySelector('#dz-vers') as HTMLElement;
  const st = readStore();
  if (!st.versions.length) { box.innerHTML = '<div class="dz-help">Nessuna versione salvata.</div>'; return; }
  box.innerHTML = st.versions.map((v, i) => `<div class="dz-ver"><span>${esc(v.name)}<small>${new Date(v.t).toLocaleString('it-IT')}</small></span><button data-l="${i}">Carica</button><button data-d="${i}" class="warn">✕</button></div>`).join('');
  box.querySelectorAll<HTMLElement>('button[data-l]').forEach((b) => (b.onclick = () => {
    if (dirty && !confirm('Hai modifiche non salvate. Caricare comunque?')) return;
    const s2 = readStore(); s2.active = s2.versions[+b.dataset.l!].data; writeStore(s2); reopen();
  }));
  box.querySelectorAll<HTMLElement>('button[data-d]').forEach((b) => (b.onclick = () => { const s2 = readStore(); s2.versions.splice(+b.dataset.d!, 1); writeStore(s2); listVersions(); }));
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const hhmm = (h: number) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
function status(t: string, bad = false) {
  const el = root.querySelector('#dz-status') as HTMLElement;
  el.textContent = t || (dirty ? '● modifiche non salvate' : '');
  el.style.color = bad ? '#f87' : t ? '#9e9' : '#fc6';
}
let doneT = 0;
function applyProxy() {
  if (!sel) return;
  proxy.updateMatrix();
  sel.set(proxy.matrix.clone()); flushBounds(); sel.record(); markDirty(); fillSel();
  if (sel.done) { const it = sel; clearTimeout(doneT); doneT = window.setTimeout(() => { if (sel === it) it.done?.(); }, 450); }
}
function fillRole() {
  const box = root.querySelector('#dz-role') as HTMLElement | null;
  const pr = sel?.model;
  if (!box) return;
  box.style.display = pr ? 'block' : 'none';
  if (!pr) return;
  const place = pr.place;
  const pick = root.querySelector('#dz-pick') as HTMLInputElement;
  const cont = root.querySelector('#dz-cont') as HTMLInputElement;
  const nocol = root.querySelector('#dz-nocol') as HTMLInputElement;
  const rand = root.querySelector('#dz-rand') as HTMLInputElement;
  const contOn = wantsContainer(pr);
  const pickOn = !contOn && (place.pickup === true || (place.pickup !== false && pr.def.opts.pickable && !pr.def.opts.container));
  if (document.activeElement !== nocol) nocol.checked = !!place.noCol;
  if (document.activeElement !== pick) pick.checked = pickOn;
  if (document.activeElement !== cont) cont.checked = contOn;
  (root.querySelector('#dz-pickbox') as HTMLElement).style.display = pick.checked ? '' : 'none';
  (root.querySelector('#dz-contbox') as HTMLElement).style.display = cont.checked ? '' : 'none';
  const selItem = root.querySelector('#dz-pickitem') as HTMLSelectElement;
  if (place.item && [...selItem.options].some((o) => o.value === place.item) && document.activeElement !== selItem) selItem.value = place.item;
  if (document.activeElement !== rand) rand.checked = !!place.random;
  const physRow = root.querySelector('#dz-physrow') as HTMLElement;
  const physTxt = root.querySelector('#dz-phystxt') as HTMLElement;
  const phys = root.querySelector('#dz-phys') as HTMLInputElement;
  const isCrate = pr.def.id === 'lib_cassa';
  physRow.style.display = isCrate ? '' : 'none';
  physTxt.style.display = isCrate ? '' : 'none';
  if (isCrate && document.activeElement !== phys) phys.checked = !!place.physics;
  const chosen = new Set(place.lootItems ?? []);
  root.querySelectorAll<HTMLInputElement>('#dz-loot input').forEach((el) => {
    if (document.activeElement === el) return;
    el.checked = chosen.has(el.dataset.loot || '');
    el.disabled = !!place.random;
  });
}
function fillSel() {
  const it = sel;
  if (!it) return;
  const e = new THREE.Euler().setFromQuaternion(proxy.quaternion, 'YXZ');
  const D = THREE.MathUtils.radToDeg;
  const v: Record<string, number> = { px: proxy.position.x, py: proxy.position.y, pz: proxy.position.z, rx: D(e.x), ry: D(e.y), rz: D(e.z), sx: proxy.scale.x, sy: proxy.scale.y, sz: proxy.scale.z };
  const scaleName: Record<string, string> = it.kind === 'gate'
    ? { sx: 'Larghezza (m)', sy: 'Altezza (m)', sz: 'Spessore (m)' }
    : it.kind === 'shelter' || it.kind === 'cover'
      ? { sx: 'Larghezza (m)', sy: 'Altezza (m)', sz: 'Profondità (m)' }
      : { sx: 'Scala X', sy: 'Scala Y', sz: 'Scala Z' };
  root.querySelectorAll<HTMLInputElement>('#dz-tf input').forEach((i) => {
    const k = i.dataset.k ?? i.dataset.n ?? '';
    const lab = i.closest('label')?.querySelector('span');
    if (lab && scaleName[k]) lab.textContent = scaleName[k];
    if (k === 'sx' || k === 'sy' || k === 'sz') {
      if (it.kind === 'gate') {
        i.min = k === 'sz' ? '0.05' : '0.4';
        i.max = k === 'sz' ? '30' : k === 'sy' ? '40' : '80';
      } else if (it.kind === 'shelter') {
        i.min = '0.8';
        i.max = k === 'sy' ? '40' : '80';
      } else if (it.kind === 'cover') {
        i.min = '0.8';
        i.max = k === 'sy' ? '12' : k === 'sz' ? '20' : '40';
      } else {
        i.min = '0.05';
        i.max = '12';
      }
    }
    if (document.activeElement === i) return;
    i.value = (Math.round(v[k] * 100) / 100).toString();
  });
  const rowE = root.querySelector('#dz-explrow') as HTMLElement | null;
  const cb = root.querySelector('#dz-expl') as HTMLInputElement | null;
  if (rowE && cb) {
    const show = it.kind === 'model' && !!it.model;
    rowE.style.display = show ? '' : 'none';
    if (show && document.activeElement !== cb) cb.checked = !!it.model!.place.explorable;
  }
}
function refreshLight() {
  const box = root.querySelector('#dz-lf') as HTMLElement;
  const P = level.light[tab];
  (root.querySelector('#dz-hour') as HTMLInputElement).value = String(dbg.hour);
  (root.querySelector('#dz-hourv') as HTMLElement).textContent = hhmm(dbg.hour);
  box.innerHTML = LIGHT_FIELDS.map(([k, l, a, b, st]) => row(l, `<input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}" value="${P[k]}"><input type="number" data-n="${k}" step="${st}" value="${P[k]}">`)).join('')
    + LIGHT_COLORS.map(([k, l]) => row(l, `<input type="color" data-c="${k}" value="${P[k]}">`)).join('');
  box.querySelectorAll<HTMLInputElement>('input').forEach((inp2) => {
    inp2.oninput = () => {
      const P2 = level.light[tab] as unknown as Record<string, number | string>;
      if (inp2.dataset.c) { P2[inp2.dataset.c] = inp2.value; markDirty(); return; }
      const k = (inp2.dataset.k ?? inp2.dataset.n)!;
      let v = parseFloat(inp2.value); if (!isFinite(v)) return;
      if (k === 'h') { v = clampHour(tab, v); dbg.hour = v; (root.querySelector('#dz-hour') as HTMLInputElement).value = String(v); (root.querySelector('#dz-hourv') as HTMLElement).textContent = hhmm(v); }
      P2[k] = v;
      box.querySelectorAll<HTMLInputElement>(`input[data-k="${k}"],input[data-n="${k}"]`).forEach((o) => { if (o !== inp2) o.value = String(v); });
      markDirty();
    };
  });
}
/** keep the four moments in order through the day */
function clampHour(k: PresetKey, v: number) {
  const L = level.light;
  if (k === 'mattina') return THREE.MathUtils.clamp(v, 4, L.pomeriggio.h - 0.5);
  if (k === 'pomeriggio') return THREE.MathUtils.clamp(v, L.mattina.h + 0.5, L.sera.h - 0.5);
  if (k === 'sera') return THREE.MathUtils.clamp(v, L.pomeriggio.h + 0.5, L.notte.h - 0.5);
  return THREE.MathUtils.clamp(v, L.sera.h + 0.5, 23.75);
}
const FX_GROUPS: [string, [keyof PostLook, string, number, number, number][]][] = [
  ['Bloom', [['bloom', 'Intensità', 0, 2.5, 0.01], ['bloomR', 'Raggio', 0, 1.5, 0.01], ['bloomT', 'Soglia', 0, 4, 0.05], ['bloomNight', 'In più di notte', 0, 1.5, 0.01]]],
  ['Obiettivo', [['vig', 'Vignettatura', 0, 2.5, 0.01], ['vigSoft', 'Morbidezza vignette', 0.3, 2.5, 0.01], ['tilt', 'Sfocatura ai bordi', 0, 2, 0.01], ['chroma', 'Aberrazione cromatica', 0, 0.04, 0.0005], ['distort', 'Distorsione lente', -0.6, 0.6, 0.01], ['sharp', 'Nitidezza', 0, 2, 0.01], ['fxaa', 'Smussatura bordi', 0, 1, 0.01]]],
  ['Pellicola', [['grain', 'Grana', 0, 0.15, 0.001], ['grainSize', 'Dimensione grana', 0.5, 6, 0.1], ['dither', 'Dithering', 0, 0.08, 0.001], ['gamma', 'Gamma', 0.5, 2.2, 0.01], ['lift', 'Alza i neri', -0.25, 0.35, 0.01], ['gain', 'Guadagno luci', 0.4, 1.8, 0.01], ['hue', 'Tinta (gradi)', -180, 180, 1], ['vibrance', 'Vividezza', 0, 1.5, 0.01], ['fade', 'Sbiaditura', 0, 0.8, 0.01], ['split', 'Split toning', 0, 1, 0.01], ['bars', 'Barre cinema', 0, 0.22, 0.005]]],
  ['Quando giochi', [['frost', 'Brina se hai freddo', 0, 2, 0.01], ['flash', 'Flash del danno', 0, 1.5, 0.01]]],
];
function refreshFx() {
  const box = root.querySelector('#dz-fx') as HTMLElement;
  if (!box) return;
  const P = level.post;
  const num = (k: keyof PostLook, l: string, a: number, b: number, st: number) => row(l, `<input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}" value="${P[k]}"><input type="number" data-n="${k}" step="${st}" value="${P[k]}">`);
  box.innerHTML = FX_GROUPS.map(([title, fields]) => `<div class="dz-help"><b>${title}</b></div>` + fields.map(([k, l, a, b, st]) => num(k, l, a, b, st)).join('')).join('')
    + '<div class="dz-help"><b>Tinta delle ombre e delle luci</b> (con lo split toning sopra zero)</div>'
    + row('Ombre', `<input type="color" data-c="shadCol" value="${P.shadCol}">`)
    + row('Luci', `<input type="color" data-c="highCol" value="${P.highCol}">`);
  box.querySelectorAll<HTMLInputElement>('input').forEach((inp2) => {
    inp2.oninput = () => {
      const P2 = level.post as unknown as Record<string, number | string>;
      if (inp2.dataset.c) { P2[inp2.dataset.c] = inp2.value; markDirty(); return; }
      const k = (inp2.dataset.k ?? inp2.dataset.n)!;
      const v = parseFloat(inp2.value); if (!isFinite(v)) return;
      P2[k] = v;
      box.querySelectorAll<HTMLInputElement>(`input[data-k="${k}"],input[data-n="${k}"]`).forEach((o) => { if (o !== inp2) o.value = String(v); });
      markDirty();
    };
  });
}

// ---------------------------------------------------------------- entities tab
type EF = [string, string, 'cb' | 'num' | 'txt' | 'sel', (() => Record<string, string>)?];
const opt = (o: Record<string, string>) => () => o;
const hoursHelp = 'Ore da 0 a 24. Dalle 0 alle 24 = sempre; dalle 20 alle 6 = solo di notte.';
const ENT_FIELDS: Record<EntKind, EF[]> = {
  enemy: [['hostile', 'Ostile (attacca a vista)', 'cb'], ['weapon', 'Arma', 'sel', opt(WEAPON_NAMES)], ['ammo', 'Munizioni (fucile)', 'num'], ['hp', 'Salute', 'num'], ['roam', 'Raggio di ronda (m)', 'num'], ['loot', 'Bottino da frugare', 'cb'], ['wait', 'Compare solo da un trigger', 'cb']],
  ezone: [['on', 'Attiva', 'cb'], ['count', 'Quanti nemici', 'num'], ['days', 'Compaiono entro (giorni)', 'num'], ['hFrom', 'Dalle ore', 'num'], ['hTo', 'Alle ore', 'num'], ['weapon', 'Armi', 'sel', opt({ mix: 'Misto', ...WEAPON_NAMES })], ['ammo', 'Munizioni (fucile)', 'num'], ['hostile', 'Ostili', 'cb'], ['respawn', 'Tornano dopo la morte (giorni, 0 = mai)', 'num']],
  azone: [['on', 'Attiva', 'cb'], ['count', 'Quanti animali', 'num'], ...(Object.entries(ANIMAL_NAMES).map(([k, n]) => [k, n, 'cb'] as EF)), ['hFrom', 'Dalle ore', 'num'], ['hTo', 'Alle ore', 'num'], ['respawn', 'Ne torna uno dopo (ore, 0 = mai)', 'num']],
  trigger: [['on', 'Attivo', 'cb'], ['once', 'Una volta sola', 'cb'], ['delay', 'Ritardo (secondi)', 'num'], ['when', 'Quando', 'sel', opt({ sempre: 'Sempre', giorno: 'Solo di giorno', notte: 'Solo di notte' })], ['who', 'Chi lo fa scattare', 'sel', opt({ piedi: 'Giocatore a piedi', auto: 'A piedi o in auto' })],
    ['sound', 'Riproduci suono', 'sel', opt(SOUNDS)], ['msg', 'Messaggio a schermo', 'txt'],
    ['spawn', 'Fai comparire', 'sel', () => ({ '': 'Niente', ...SPAWN_TYPES, ...Object.fromEntries(level.ents.filter((x) => x.k !== 'trigger' && x.k !== 'house').map((x) => ['e:' + x.name, '« ' + x.name + ' »'])) })], ['spawnN', 'Quanti (per i tipi)', 'num'],
    ['alert', 'Allerta i nemici vicini', 'cb'],
    ['toggle', 'Accendi o spegni', 'sel', () => ({ '': 'Niente', ...Object.fromEntries(level.ents.filter((x) => x.k !== 'house').map((x) => [x.name, x.name])) })], ['toggleMode', 'Azione', 'sel', opt({ on: 'Accendi', off: 'Spegni', switch: 'Inverti' })],
    ['hour', "Porta l'ora a (-1 = no)", 'num'], ['weather', 'Cambia meteo', 'sel', () => ({ '': 'No', ...Object.fromEntries(WEATHERS.map((w) => [w.kind, w.kind])) })]],
  house: [['kind', 'Tipo', 'sel', () => Object.fromEntries(HOUSE_KINDS.map((n, i) => [String(i), n]))], ['seed', 'Variante (numero)', 'num'], ['crates', 'Casse da rovistare', 'cb'], ['loot', 'Contenuto casse', 'sel', opt(LOOT_NAMES)]],
  object: [['item', 'Oggetto', 'sel', () => Object.fromEntries(objectChoices())], ['n', 'Quantità', 'num'], ['loot', 'Contenuto (cassa)', 'sel', opt(LOOT_NAMES)], ['wait', 'Compare solo da un trigger', 'cb']],
};
const ENT_HELP: Record<EntKind, string> = {
  enemy: 'Col fucile spara da lontano quando ti vede (mira, spara, ricarica) e a colpi finiti lotta a mani nude. Con l\'ascia carica e ferisce. Se non è ostile attacca solo se colpito. Da morto lascia arma e munizioni rimaste.',
  ezone: 'Ogni nemico compare dopo un ritardo a caso, entro i giorni indicati, in un punto della zona lontano da te. Fuori dalle ore scelte se ne vanno (se non ti stanno inseguendo). ' + hoursHelp,
  azone: 'Gli animali compaiono in un punto a caso della zona e ci girano intorno. Si aggiungono a quelli che il gioco sparge per la valle. ' + hoursHelp,
  trigger: 'Zona invisibile: quando il giocatore ci entra fa tutto quello che è impostato qui. "Fai comparire" può chiamare per nome un nemico o un oggetto con "Compare solo da un trigger", o accendere una zona.',
  house: 'Ogni variante è una casa diversa. Le case sono sempre dritte (quarti di giro), hanno la base in pietra che segue il pendio, dentro non nevica e il tetto si apre quando entri.',
  object: 'Le casse si prendono e si caricano sul cassone (Q le fruga). Il falò resta acceso e si può girare, gli oggetti si raccolgono.',
};
function patrolBox(e: EntPlace) {
  const route = e.patrol ?? { mode: 'loop' as const, stops: [] as PatrolRoute['stops'] };
  const stops = route.stops;
  if (patrolPick >= stops.length) patrolPick = Math.max(0, stops.length - 1);
  const stop = stops[patrolPick];
  return `<div class="dz-help"><b>Pattuglia MGS1</b></div>
    <div class="dz-btns"><button type="button" id="dz-pt-add" class="${placingStop ? 'main' : ''}">+ Aggiungi tappa</button><button type="button" id="dz-pt-del">Elimina ultima tappa</button></div>
    ${placingStop ? '<div class="dz-help">Clicca sul terreno per la tappa successiva. Clicca di nuovo il pulsante per smettere.</div>' : ''}
    ${row('Modalità', `<select id="dz-pt-mode"><option value="loop" ${route.mode !== 'ping' ? 'selected' : ''}>Loop chiuso</option><option value="ping" ${route.mode === 'ping' ? 'selected' : ''}>Avanti e indietro (Ping-Pong)</option></select>`)}
    ${stops.length ? `<div class="dz-btns">${stops.map((_, i) => `<button type="button" data-pt="${i}" class="${i === patrolPick ? 'main' : ''}">${i + 1}</button>`).join('')}</div>` : '<div class="dz-help">Nessuna tappa. Con almeno due il predone fa la ronda.</div>'}
    ${stop ? row('Pausa di guardia (s)', `<input id="dz-pt-pause" type="range" min="0" max="6" step="0.1" value="${stop.pause}"><input id="dz-pt-pause-n" type="number" min="0" max="6" step="0.1" value="${stop.pause.toFixed(1)}">`) + row('Guarda destra/sinistra', `<input id="dz-pt-look" type="checkbox" ${stop.look ? 'checked' : ''}>`) : ''}
    <div class="dz-help">Numeri e linea tratteggiata solo con F9 aperto. In partita cammina a passo, si ferma e guarda ai lati. Salva il mondo la tiene.</div>`;
}
function renderEntOpts() {
  const box = root?.querySelector('#dz-entopts') as HTMLElement | null; if (!box) return;
  const e = sel?.ent;
  if (!e) { box.innerHTML = ''; return; }
  const o = e.o as Record<string, unknown>;
  box.innerHTML = `<div class="dz-opts dz-eopts"><div class="dz-selname">${esc(KIND_NAMES[e.k])}</div>
    ${row('Nome', `<input type="text" data-eo="name" value="${esc(e.name)}">`)}
    ${ENT_FIELDS[e.k].map(([k, l, t, ch]) => {
      const v = o[k];
      if (t === 'cb') return row(l, `<input type="checkbox" data-eo="${k}" ${v ? 'checked' : ''}>`);
      if (t === 'num') return row(l, `<input type="number" data-eo="${k}" step="${k === 'hFrom' || k === 'hTo' || k === 'hour' ? 0.5 : 1}" value="${v}">`);
      if (t === 'txt') return row(l, `<input type="text" data-eo="${k}" value="${esc(String(v ?? ''))}">`);
      const c = ch!();
      return row(l, `<select data-eo="${k}">${Object.entries(c).map(([a, n]) => `<option value="${esc(a)}" ${String(v) === a ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`);
    }).join('')}
    ${e.k === 'house' ? '<div class="dz-btns"><button id="dz-reroll" class="main">🎲 Rigenera casa</button></div>' : ''}
    ${e.k === 'enemy' ? patrolBox(e) : ''}
    <div class="dz-help">${ENT_HELP[e.k]}</div></div>`;
  box.querySelectorAll<HTMLInputElement>('[data-eo]').forEach((el) => {
    el.onchange = () => {
      const k = el.dataset.eo!;
      if (k === 'name') {
        const nn = el.value.trim(); if (!nn) return;
        const old = e.name; e.name = nn;
        for (const t of level.ents) { if (t.o.spawn === 'e:' + old) t.o.spawn = 'e:' + nn; if (t.o.toggle === old) t.o.toggle = nn; }
        if (sel) sel.name = nn;
        (root.querySelector('#dz-selname') as HTMLElement).textContent = nn;
      } else {
        const d = o[k];
        if (typeof d === 'boolean') o[k] = el.checked;
        else if (typeof d === 'number') { const v = parseFloat(el.value); if (!isFinite(v)) return; o[k] = k === 'hour' ? v : k === 'hFrom' || k === 'hTo' ? Math.max(0, Math.min(24, v)) : Math.max(0, v); }
        else o[k] = el.value;
      }
      rebuildEnt(e); markDirty(); renderEntList();
    };
  });
  const rr = box.querySelector('#dz-reroll') as HTMLElement | null;
  if (rr) rr.onclick = () => { e.o.seed = 1 + Math.floor(Math.random() * 99999); rebuildEnt(e); markDirty(); renderEntOpts(); };
  if (e.k !== 'enemy') return;
  const add = box.querySelector('#dz-pt-add') as HTMLButtonElement | null;
  if (add) add.onclick = () => { placingStop = !placingStop; renderEntOpts(); status(placingStop ? 'Clicca il terreno per aggiungere una tappa.' : 'Piazzamento tappe chiuso.'); };
  const del = box.querySelector('#dz-pt-del') as HTMLButtonElement | null;
  if (del) del.onclick = () => {
    const route = e.patrol;
    if (!route?.stops.length) return;
    route.stops.pop();
    if (!route.stops.length) e.patrol = undefined;
    patrolPick = Math.max(0, (e.patrol?.stops.length ?? 1) - 1);
    pushPatrol(e);
    renderEntOpts();
  };
  const mode = box.querySelector('#dz-pt-mode') as HTMLSelectElement | null;
  if (mode) mode.onchange = () => { routeOf(e).mode = mode.value === 'ping' ? 'ping' : 'loop'; pushPatrol(e); syncPatrolGfx(); };
  box.querySelectorAll<HTMLButtonElement>('button[data-pt]').forEach((b) => { b.onclick = () => { patrolPick = parseInt(b.dataset.pt || '0', 10) || 0; renderEntOpts(); syncPatrolGfx(); }; });
  const pause = box.querySelector('#dz-pt-pause') as HTMLInputElement | null;
  const pauseN = box.querySelector('#dz-pt-pause-n') as HTMLInputElement | null;
  const applyPause = (raw: string) => {
    const stop = e.patrol?.stops[patrolPick]; if (!stop) return;
    const v = parseFloat(raw); if (!isFinite(v)) return;
    stop.pause = Math.max(0, Math.min(6, Math.round(v * 10) / 10));
    if (pause) pause.value = String(stop.pause);
    if (pauseN) pauseN.value = stop.pause.toFixed(1);
    pushPatrol(e);
  };
  if (pause) pause.oninput = () => applyPause(pause.value);
  if (pauseN) pauseN.onchange = () => applyPause(pauseN.value);
  const look = box.querySelector('#dz-pt-look') as HTMLInputElement | null;
  if (look) look.onchange = () => { const stop = e.patrol?.stops[patrolPick]; if (!stop) return; stop.look = look.checked; pushPatrol(e); };
}
function renderEntList() {
  const box = root?.querySelector('#dz-elist') as HTMLElement | null; if (!box) return;
  const f = (root.querySelector('#dz-esearch') as HTMLInputElement).value.trim().toLowerCase();
  const list = level.ents.filter((e) => !f || e.name.toLowerCase().includes(f));
  if (!list.length) { box.innerHTML = `<div class="dz-help">${level.ents.length ? 'Nessuna entità con questo nome.' : 'Nessuna entità: usa i pulsanti qui sopra.'}</div>`; return; }
  box.innerHTML = list.map((e) => `<div class="dz-ver ${sel?.ent === e ? 'on' : ''}"><span>${esc(e.name)}<small>${KIND_NAMES[e.k]}${liveOf(e)?.on === false ? ' · spento' : ''}</small></span><button data-eg="${e.id}">Vai</button><button data-ex="${e.id}" class="warn">✕</button></div>`).join('');
  box.querySelectorAll<HTMLElement>('button[data-eg]').forEach((b) => (b.onclick = () => { const e = level.ents.find((x) => x.id === b.dataset.eg); if (!e) return; select(entItem(e)); focusSel(); renderEntList(); }));
  box.querySelectorAll<HTMLElement>('button[data-ex]').forEach((b) => (b.onclick = () => { const e = level.ents.find((x) => x.id === b.dataset.ex); if (!e) return; if (sel?.ent === e) select(null); removeEnt(e); markDirty(); renderEntList(); }));
}
