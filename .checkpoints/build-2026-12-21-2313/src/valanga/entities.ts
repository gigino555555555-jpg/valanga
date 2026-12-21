import * as THREE from 'three';
import { G, notify } from './state';
import { level, cargoScale } from './leveldata';
import { heightAt, POI, MAPK, flatTargets, nearWater, normalAt, snowThick, placeGround } from './terrain';
import { propModels, makeFireMesh, makePackMesh } from './models';
import { Grid, ITEMS } from './items';
import { pbr, addSnowCover, softDot } from './materials';
import { addCircle, moveCircle, type Circle } from './collide';
import { spots, grassSpots, trees, pathDist, sites, spotPose } from './world';
import { mulberry32 } from './util';
import type { LightSrc } from './fx';
import { persistent, surfaceY } from './snowlayer';
import { gameDelta } from './time';
import { attachXray } from './xray';

const R = mulberry32(99);
// ---------- pickups ----------
export interface Pickup { id: string; n: number; obj: THREE.Object3D; pos: THREE.Vector3; dur?: number; glow: THREE.Sprite; placed?: boolean; editId?: string }
export const pickups: Pickup[] = [];
let bark: THREE.MeshStandardMaterial, stoneM: THREE.MeshStandardMaterial;
const snowMats: Record<string, THREE.Material> = {};
/** the creator's model material, with the same dusting of snow as the rest of the world */
function propMat(name: string, amt: number, bare = false): THREE.Material | null {
  const pm = propModels[name]; if (!pm) return null;
  const k = bare ? name + ':bare' : name + amt;
  if (!snowMats[k]) {
    const m = pm.mat.clone(); m.metalness = 0; m.roughness = 1;
    snowMats[k] = bare ? m : addSnowCover(m, amt);
  }
  return snowMats[k];
}
function propMesh(name: string, amt: number, sc = 1, ry = 0, bare = false): THREE.Mesh | null {
  const pm = propModels[name], mat = propMat(name, amt, bare); if (!pm || !mat) return null;
  const m = new THREE.Mesh(pm.geo, mat); m.scale.setScalar(sc); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true;
  return m;
}
/** the same crate you find on the ground, without loot or collision (the editor uses it on the bed) */
export function makeCrateVisual(): THREE.Object3D {
  const g = new THREE.Group();
  const cm = propMesh('crate', 0, 1, 0, true);
  if (cm) g.add(cm);
  else {
    const crate = pbr('planks025c', 1.2, { tint: 0x9a7a55, metal: 0 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.6), crate);
    box.position.y = 0.3; box.castShadow = true; box.receiveShadow = true; g.add(box);
  }
  return g;
}
const glowMat = new THREE.SpriteMaterial({ map: softDot, color: 0xfff2c0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.0, fog: false });
function pickupMesh(id: string): THREE.Object3D {
  const g = new THREE.Group();
  if (!bark) { bark = addSnowCover(pbr('bark014', 2, { tint: 0x8a7458 }), 0.3); stoneM = addSnowCover(pbr('rock022', 2, { tint: 0x9a9a9a }), 0.4); }
  if (id === 'stick' && propModels.twigs) {
    const t = propMesh('twigs', 0.3, 0.9 + R() * 0.35, R() * 6.28)!; g.add(t);
  } else if (id === 'stone' && propModels.stone) {
    const k = 1 + Math.floor(R() * 2);
    for (let i = 0; i < k; i++) { const t = propMesh('stone', 0.4, 0.7 + R() * 0.5, R() * 6.28)!; t.position.set(i * 0.34 - (k - 1) * 0.17, 0, (R() - 0.5) * 0.2); g.add(t); }
  } else if (id === 'stick') {
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.9 + R() * 0.4, 5), bark);
      c.rotation.set(Math.PI / 2, 0, (R() - 0.5) * 0.8); c.position.set((R() - 0.5) * 0.25, 0.04 + i * 0.02, (R() - 0.5) * 0.2); c.castShadow = true;
      g.add(c);
    }
  } else if (id === 'stone') {
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1 + R() * 0.07, 0), stoneM);
      s.position.set((R() - 0.5) * 0.3, 0.06, (R() - 0.5) * 0.3); s.scale.y = 0.7; s.castShadow = true; g.add(s);
    }
  } else if (id === 'firewood') {
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.42 + R() * 0.12, 6), bark);
      c.rotation.set(Math.PI / 2, R() * 0.4, (i - 1) * 0.35);
      c.position.set((i - 1) * 0.16, 0.08, (R() - 0.5) * 0.08);
      c.castShadow = true; g.add(c);
    }
  } else if (id === 'rope') {
    // a coil of rope lying in the snow
    const m = new THREE.MeshStandardMaterial({ color: 0xa8885a, roughness: 0.95 });
    for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.13 - i * 0.012, 0.022, 5, 14), m); t.rotation.x = Math.PI / 2; t.position.y = 0.03 + i * 0.035; t.castShadow = true; g.add(t); }
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 5), m); tail.rotation.set(Math.PI / 2, 0, 0.6); tail.position.set(0.15, 0.03, 0.1); g.add(tail);
  } else if (id === 'hammer') {
    const h = makeHammerMesh(); h.rotation.set(Math.PI / 2, 0, 0.3); h.position.y = 0.06; g.add(h);
  } else if (id === 'herb') {
    const m = new THREE.MeshStandardMaterial({ color: 0x4a6a32, roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.35, 4), m);
      c.position.set((R() - 0.5) * 0.2, 0.15, (R() - 0.5) * 0.2); c.rotation.set((R() - 0.5) * 0.6, 0, (R() - 0.5) * 0.6); g.add(c);
    }
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), new THREE.MeshStandardMaterial({ color: 0xa02a2a, roughness: 0.5 }));
    b.position.y = 0.3; g.add(b);
  } else if (id === 'backpack') {
    const mesh = makePackMesh();
    if (mesh) { mesh.scale.setScalar(0.32); mesh.position.y = 0.02; g.add(mesh); }
  } else {
    const d = ITEMS[id];
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.22 * d.w + 0.1, 0.16, 0.22 * d.h + 0.1), new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.8 }));
    m.position.y = 0.08; m.castShadow = true; g.add(m);
  }
  return g;
}
/** the stone hammer: a handle with a stone head tied on with rope (also held in the hand) */
export function makeHammerMesh() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.46, 6), new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.85 }));
  handle.position.y = 0.1; g.add(handle);
  if (!stoneM) { bark = addSnowCover(pbr('bark014', 2, { tint: 0x8a7458 }), 0.3); stoneM = addSnowCover(pbr('rock022', 2, { tint: 0x9a9a9a }), 0.4); }
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), stoneM);
  head.scale.set(1.5, 0.85, 0.9); head.position.set(0, 0.32, 0); g.add(head);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 4, 10), new THREE.MeshStandardMaterial({ color: 0xa8885a, roughness: 1 }));
  tie.position.set(0, 0.32, 0); tie.rotation.y = Math.PI / 2; g.add(tie);
  g.traverse((o) => { (o as THREE.Mesh).castShadow = true; });
  return g;
}
export function spawnPickup(id: string, n: number, x: number, z: number, dur?: number) {
  const obj = pickupMesh(id);
  obj.position.set(x, surfaceY(x, z) - 0.04, z);
  obj.rotation.y = R() * 6.28;
  G.scene.add(obj);
  attachXray(obj, 'loot');
  const glow = new THREE.Sprite(glowMat.clone());
  glow.scale.set(1.4, 1.4, 1); glow.position.set(x, obj.position.y + 0.3, z);
  G.scene.add(glow);
  const p: Pickup = { id, n, obj, pos: obj.position, dur, glow };
  pickups.push(p);
  return p;
}
export function removePickup(p: Pickup) {
  G.scene.remove(p.obj); G.scene.remove(p.glow);
  pickups.splice(pickups.indexOf(p), 1);
}
const lootKeys = new Set<string>();
/** a valley pickup the editor can move or delete. The key is where it was born, so a move still finds it next load. */
export function placeLoot(id: string, n: number, x: number, z: number) {
  let key = `loot:${id}:${x.toFixed(1)}:${z.toFixed(1)}`;
  let i = 2;
  while (lootKeys.has(key)) key = `loot:${id}:${x.toFixed(1)}:${z.toFixed(1)}:${i++}`;
  lootKeys.add(key);
  const saved = level.fixtures?.find((e) => e.id === key);
  if (saved?.del) return null;
  const p = spawnPickup(id, n, saved?.p?.[0] ?? x, saved?.p?.[2] ?? z);
  p.editId = key;
  if (saved?.p) {
    p.obj.position.fromArray(saved.p);
    p.glow.position.set(p.obj.position.x, p.obj.position.y + 0.3, p.obj.position.z);
    p.placed = true;
  }
  if (saved?.q) p.obj.quaternion.fromArray(saved.q);
  if (saved?.s) p.obj.scale.fromArray(saved.s);
  return p;
}

// ---------- logs (carried on the shoulder) ----------
export interface Log { obj: THREE.Mesh; pos: THREE.Vector3; state: 'ground' | 'carried' | 'car'; cuts: number; placed?: boolean }
export const logs: Log[] = [];
let logGeo: THREE.BufferGeometry, logMat: THREE.Material[];
export function makeLogMesh() {
  const prop = propModels.log;
  if (prop) {
    const mat = propMat('log', 0, true);
    if (mat && logGeo !== prop.geo) {
      logGeo = prop.geo;
      logMat = [mat];
    }
  }
  if (!logGeo) {
    logGeo = new THREE.CylinderGeometry(0.2, 0.23, 2.4, 10);
    logGeo.rotateZ(Math.PI / 2);
    const side = pbr('bark014', 1.2, { tint: 0x9a8a70 });
    const ring = new THREE.MeshStandardMaterial({ color: 0xc9a77a, roughness: 0.8 });
    logMat = [side, ring, ring];
  }
  const m = new THREE.Mesh(logGeo, logMat.length === 1 ? logMat[0] : logMat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
export function spawnLog(x: number, z: number, rot: number) {
  const obj = makeLogMesh();
  obj.scale.setScalar(cargoScale('logs'));
  obj.position.set(x, surfaceY(x, z) + 0.1, z);
  obj.rotation.y = rot;
  G.scene.add(obj);
  attachXray(obj, 'loot');
  const l: Log = { obj, pos: obj.position, state: 'ground', cuts: 0 };
  logs.push(l);
  return l;
}

// ---------- containers ----------
export interface Container { name: string; grid: Grid; obj: THREE.Object3D; pos: THREE.Vector3; looted: boolean; col?: Circle; loose: boolean; state: 'ground' | 'hands' | 'bed'; towed?: boolean; editId?: string; siteId?: string; local?: THREE.Vector3; localRot?: number; locked?: boolean }
export const containers: Container[] = [];
const LOOT: Record<string, [string, number][][]> = {
  cabin: [[['cloth', 3], ['can', 2], ['bandage', 1], ['wire', 1], ['rope', 2]], [['jacket', 1], ['firewood', 2], ['torch', 1], ['water', 1]]],
  shack: [[['rifle', 1], ['ammo', 2], ['cloth', 1]], [['bag', 1], ['fuel', 1], ['can', 1]]],
  mine: [[['battery', 1], ['scrap', 1]], [['ammo', 1], ['powder', 1], ['scrap', 2]], [['suit', 1], ['can', 1]], [['scrap', 2], ['wire', 2], ['bandage', 1]]],
  camp: [[['parts', 1], ['cloth', 2], ['rope', 1]], [['powder', 1], ['can', 1], ['ammo', 1]], [['fuel', 1], ['wire', 1]]],
  cave: [[['parts', 1], ['hide', 1], ['scrap', 1], ['backpack', 1]]],
  hut: [[['cloth', 2], ['firewood', 2], ['rope', 1]], [['can', 1], ['bandage', 1]], [['wire', 1], ['scrap', 1], ['rope', 1]], [['water', 1], ['cloth', 1]], [['ammo', 1], ['can', 1]], [['bandage', 1], ['stick', 3]], [['scrap', 1], ['fuel', 1]]],
};
const LABEL: Record<string, string> = { cabin: 'Cassa', shack: 'Armadietto', mine: 'Cassa da minatore', camp: 'Bottino dei predoni', cave: 'Resti di un escursionista', hut: 'Cassa', wild: 'Cassa abbandonata' };
const CRATE_TITLE: Record<string, string> = { cabin: 'Cassa della casa', shack: 'Cassa della baracca', mine: 'Cassa della miniera', camp: 'Cassa del campo', cave: 'Cassa della grotta', hut: 'Cassa della baracca', wild: 'Cassa a terra' };
export function crateTitle(kind: string) { return CRATE_TITLE[kind] ?? 'Cassa'; }
export function spawnContainer(kind: string, x: number, z: number, rot = 0) {
  const g = new THREE.Group();
  const cm = propMesh('crate', 0, 1, 0, true);
  if (cm) g.add(cm);
  else {
    const crate = pbr('planks025c', 1.2, { tint: 0x9a7a55, metal: 0 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.6), crate);
    box.position.y = 0.3; box.castShadow = true; box.receiveShadow = true; g.add(box);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.62), new THREE.MeshStandardMaterial({ color: 0x3a3632, metalness: 0.8, roughness: 0.5 }));
    band.position.y = 0.45; g.add(band);
  }
  g.position.set(x, placeGround(x, z) + 0.05, z); g.rotation.y = rot;
  g.scale.setScalar(cargoScale('crates'));
  G.scene.add(g);
  attachXray(g, 'loot');
  const grid = new Grid(5, 4, LABEL[kind] ?? 'Cassa');
  const list = LOOT[kind];
  const idx = containers.filter((c) => c.name === kind).length;
  if (list && list[idx]) for (const [id, n] of list[idx]) grid.add(id, n, id === 'torch' ? 100 : undefined);
  if (kind === 'wild') {
    // a crate lying around the valley: a few things picked at random (the common ones turn up often, the rare ones seldom)
    const tiers: string[][] = [['can', 'cloth', 'stick', 'firewood', 'wire', 'scrap', 'water', 'stone', 'herb', 'rope'], ['bandage', 'torch', 'fuel', 'parts', 'powder', 'ammo', 'hide', 'tea'], ['jacket', 'battery', 'bag', 'kit', 'suit', 'snare']];
    const k = 2 + Math.floor(Math.random() * 3);
    for (let j = 0; j < k; j++) {
      const r = Math.random(), tier = tiers[r < 0.68 ? 0 : r < 0.95 ? 1 : 2];
      const id = tier[Math.floor(Math.random() * tier.length)];
      grid.add(id, id === 'can' || id === 'cloth' || id === 'stick' || id === 'firewood' || id === 'ammo' ? 1 + Math.floor(Math.random() * 2) : 1, id === 'torch' ? 100 : undefined);
    }
    if (Math.random() < 0.02) grid.add('rifle', 1);
    if (Math.random() < 0.03) grid.add('bow', 1, 100);
    if (Math.random() < 0.07) grid.add('arrow', 4);
    if (Math.random() < 0.008) grid.add('backpack', 1);
  }
  const c: Container = { name: kind, grid, obj: g, pos: g.position, looted: false, loose: kind !== 'cabin' && kind !== 'shack' && kind !== 'mine', state: 'ground' };
  containers.push(c);
  c.col = addCircle(x, z, 0.45 * cargoScale('crates'));
  return c;
}
export function removeCrate(c: Container) {
  c.obj.removeFromParent();
  if (c.col) c.col.active = false;
  const i = containers.indexOf(c);
  if (i >= 0) containers.splice(i, 1);
}
/** crates that still belong to a house leave with it; one the editor moved on its own stays */
export function dropSiteCrates(id: string) {
  for (const c of [...containers]) if (c.siteId === id && !c.locked && c.state === 'ground') removeCrate(c);
}
export function followSite(id: string) {
  const s = sites.find((x) => x.id === id);
  if (!s) return;
  const o = s.obj;
  const yaw = new THREE.Euler().setFromQuaternion(o.quaternion, 'YXZ').y;
  const cs = cargoScale('crates');
  for (const c of containers) {
    if (c.siteId !== id || c.locked || !c.local || c.state !== 'ground' || c.name === 'model') continue;
    c.obj.position.copy(c.local).multiply(o.scale).applyQuaternion(o.quaternion).add(o.position);
    c.obj.rotation.set(0, (c.localRot ?? 0) + yaw, 0);
    c.obj.scale.set(cs * o.scale.x, cs * o.scale.y, cs * o.scale.z);
    if (c.col) moveCircle(c.col, c.obj.position.x, c.obj.position.z, 0.45 * Math.max(Math.abs(c.obj.scale.x), Math.abs(c.obj.scale.z)));
  }
}
/** one size for every log, one for every crate, including the ones already in the world */
export function applyCargoScale() {
  const ls = cargoScale('logs'), cs = cargoScale('crates');
  for (const l of logs) if (l.state !== 'car') l.obj.scale.setScalar(ls);
  for (const c of containers) {
    if (c.state === 'bed' || c.locked || c.name === 'model') continue;
    const home = c.siteId ? sites.find((s) => s.id === c.siteId) : undefined;
    const sc = home?.obj.scale;
    c.obj.scale.set(cs * (sc?.x ?? 1), cs * (sc?.y ?? 1), cs * (sc?.z ?? 1));
    if (c.col && c.state === 'ground') moveCircle(c.col, c.obj.position.x, c.obj.position.z, 0.45 * Math.max(Math.abs(c.obj.scale.x), Math.abs(c.obj.scale.z)));
  }
}

// ---------- fires ----------
export interface Fire { pos: THREE.Vector3; fuel: number; obj: THREE.Group; light: LightSrc; raider: boolean; logs: THREE.Object3D; t: number; chimney?: boolean; col?: Circle; editId?: string; locked?: boolean }
export const fires: Fire[] = [];
let fireStone: THREE.BufferGeometry, fireLog: THREE.BufferGeometry, fireDisc: THREE.BufferGeometry, fireWood: THREE.Material, fireScorch: THREE.Material, fireRock: THREE.Material;
function fireBits() {
  if (fireStone) return;
  fireStone = new THREE.DodecahedronGeometry(0.16, 0);
  fireLog = new THREE.CylinderGeometry(0.05, 0.06, 0.8, 6);
  fireDisc = new THREE.CircleGeometry(1.1, 16);
  fireWood = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.9, emissive: 0x501800, emissiveIntensity: 0.6 });
  fireScorch = new THREE.MeshBasicMaterial({ color: 0x1a1612, transparent: true, opacity: 0.55, depthWrite: false });
  fireRock = addSnowCover(pbr('rock022', 2, { tint: 0x8a8580 }), 0.3);
}
export function spawnFire(x: number, z: number, raider = false, rot = 0) {
  fireBits();
  const y = heightAt(x, z);
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot;
  const model = makeFireMesh();
  let lg: THREE.Object3D = g;
  if (model) g.add(model);
  else {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const s = new THREE.Mesh(fireStone, fireRock);
      s.position.set(Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55); s.scale.y = 0.7; s.castShadow = true; g.add(s);
    }
    lg = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(fireLog, fireWood);
      c.rotation.set(0.9, (i / 4) * Math.PI * 2, 0); c.position.y = 0.2; lg.add(c);
    }
    g.add(lg);
  }
  const scorch = new THREE.Mesh(fireDisc, fireScorch);
  scorch.rotation.x = -Math.PI / 2; scorch.position.y = 0.02; g.add(scorch);
  G.scene.add(g);
  const light = G.lights.add(new THREE.Vector3(x, y + 0.9, z), 0xff8a3a, 9, 16, 1);
  light.casts = true;
  persistent.push({ x, z, r: 1.7 });
  const f: Fire = { pos: new THREE.Vector3(x, y, z), fuel: raider ? 999 : 1, obj: g, light, raider, logs: lg, t: 0 };
  fires.push(f);
  f.col = addCircle(x, z, 0.5, 'fire');
  return f;
}
/** drop a fire that existed only so its materials compile during loading */
export function retireFire(f: Fire) {
  f.obj.removeFromParent();
  const i = fires.indexOf(f); if (i >= 0) fires.splice(i, 1);
  G.lights.remove(f.light);
  if (f.col) f.col.active = false;
  const p = persistent.findIndex((q) => q.x === f.pos.x && q.z === f.pos.z);
  if (p >= 0) persistent.splice(p, 1);
}
export function updateFires(dt: number) {
  for (const f of fires) {
    f.t += dt;
    if (f.fuel > 0 && !f.raider) {
      f.fuel -= gameDelta(dt) / 3600; // fuel is in game hours, the same clock as the day
      if (f.fuel <= 0) { f.fuel = 0; if (f.pos.distanceTo(G.camera.position) < 24) notify('Il falò si è spento.', 'bad'); }
    }
    const on = f.fuel > 0;
    f.light.on = on;
    const k = f.raider ? 1 : Math.min(1, f.fuel / 0.22);
    f.light.intensity = 4 + 8 * k;
    if (!on) continue;
    const p = f.pos;
    if (Math.random() < dt * 60 * (0.5 + k * 0.6)) {
      G.add.emit({ x: p.x + (Math.random() - 0.5) * 0.4, y: p.y + 0.15, z: p.z + (Math.random() - 0.5) * 0.4, vy: 1.4 + Math.random() * 1.2, vx: (Math.random() - 0.5) * 0.3, vz: (Math.random() - 0.5) * 0.3, max: 0.5 + Math.random() * 0.4, s0: 0.45 * (0.6 + k * 0.5), s1: 0.08, r: 1, g: 0.32 + Math.random() * 0.2, b: 0.06, a: 0.75, drag: 1 });
    }
    if (Math.random() < dt * 12) G.add.emit({ x: p.x, y: p.y + 0.3, z: p.z, vy: 2 + Math.random() * 2, vx: (Math.random() - 0.5) * 1.2, vz: (Math.random() - 0.5) * 1.2, max: 1.2 + Math.random(), s0: 0.06, s1: 0.02, r: 1, g: 0.6, b: 0.2, a: 1, drag: 0.4 });
    if (Math.random() < dt * 8) G.smoke.emit({ x: p.x, y: p.y + 1.0, z: p.z, vy: 1.2, max: 4, s0: 0.6, s1: 3.2, r: 0.55, g: 0.55, b: 0.58, a: 0.22, drag: 0.3 });
  }
}

// ---------- shelters ----------
export interface Shelter { pos: THREE.Vector3; rot: number; obj: THREE.Group }
export const shelters: Shelter[] = [];
export function spawnShelter(x: number, z: number, rot: number) {
  const g = new THREE.Group();
  g.position.set(x, heightAt(x, z), z); g.rotation.y = rot;
  for (let i = 0; i < 7; i++) {
    const l = makeLogMesh();
    l.scale.set(1.25, 1, 1);
    l.rotation.set(0.85, 0, 0);
    l.position.set(0, 0.95, -0.4 + 0); l.position.x = 0; 
    l.position.set(0, 0.9 + 0, -0.5);
    l.rotation.set(0, 0, 0);
    // lean-to: logs lying across, stacked up a slope
    l.position.set(0, 0.25 + i * 0.32, -0.9 + i * 0.22);
    g.add(l);
  }
  // side walls of branches
  const side = addSnowCover(new THREE.MeshStandardMaterial({ color: 0x1a2a1a, roughness: 1 }), 0.9);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.4, 5), side);
    w.position.set(s * 1.4, 1.0, -0.4); w.scale.set(0.35, 1, 1); g.add(w);
    w.castShadow = true;
  }
  G.scene.add(g);
  const sh: Shelter = { pos: g.position.clone(), rot, obj: g };
  persistent.push({ x, z, r: 1.9 });
  shelters.push(sh);
  const back = new THREE.Vector3(0, 0, -0.9).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
  addCircle(x + back.x, z + back.z, 0.9);
  return sh;
}

// ---------- snares ----------
export interface Snare { pos: THREE.Vector3; obj: THREE.Object3D; timer: number; caught: boolean }
export const snares: Snare[] = [];
export function spawnSnare(x: number, z: number) {
  const g = new THREE.Group();
  const w = new THREE.MeshStandardMaterial({ color: 0x5a4a30 });
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 4), w); c.rotation.z = 0.4; c.rotation.y = (i / 3) * 6.28; c.position.y = 0.25; g.add(c); }
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.01, 4, 12), new THREE.MeshStandardMaterial({ color: 0xaa8855, metalness: 0.6 }));
  loop.rotation.x = Math.PI / 2; loop.position.y = 0.04; g.add(loop);
  g.position.set(x, heightAt(x, z), z);
  G.scene.add(g);
  const s: Snare = { pos: g.position, obj: g, timer: 90 + Math.random() * 90, caught: false };
  snares.push(s);
  return s;
}
export function updateSnares(dt: number) {
  for (const s of snares) {
    if (s.caught) continue;
    s.timer -= dt;
    if (s.timer <= 0) {
      s.caught = true;
      const fur = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd8d0c4, roughness: 1 }));
      fur.position.y = 0.12; fur.scale.set(1.4, 0.8, 1); fur.name = 'catch'; s.obj.add(fur);
      if (s.pos.distanceTo(G.camera.position) < 60) notify('Qualcosa è finito nella trappola!', 'good');
    }
  }
}

// ---------- world population ----------
export function populate() {
  lootKeys.clear();
  const rr = mulberry32(5);
  for (const s of spots) {
    if (!s.id) continue;
    const saved = level.fixtures.find((e) => e.id === s.id);
    if (saved?.del) continue;
    const pose = spotPose(s);
    if (s.kind.startsWith('crate:')) {
      if (!pose && !saved?.p) continue;
      const x = pose?.x ?? saved!.p![0], z = pose?.z ?? saved!.p![2], rot = pose?.rot ?? 0;
      const c = spawnContainer(s.kind.slice(6), x, z, rot);
      c.obj.position.y = (pose?.y ?? saved!.p![1]) + (pose ? 0.02 : 0);
      c.editId = s.id;
      if (s.site != null && s.lx != null && s.ly != null && s.lz != null) {
        c.siteId = s.site;
        c.local = new THREE.Vector3(s.lx, s.ly, s.lz);
        c.localRot = s.lrot ?? 0;
        const home = sites.find((x) => x.id === s.site);
        if (home?.obj.visible) {
          const cs = cargoScale('crates');
          c.obj.scale.set(cs * home.obj.scale.x, cs * home.obj.scale.y, cs * home.obj.scale.z);
        }
      }
      if (c.col) moveCircle(c.col, c.obj.position.x, c.obj.position.z, 0.45 * Math.max(Math.abs(c.obj.scale.x), Math.abs(c.obj.scale.z)));
    } else if (s.kind === 'campfire:raider') {
      if (!pose && !saved?.p) continue;
      const x = pose?.x ?? saved!.p![0], z = pose?.z ?? saved!.p![2];
      const f = spawnFire(x, z, true, pose?.rot ?? 0);
      f.obj.position.y = pose?.y ?? saved!.p![1];
      f.pos.set(f.obj.position.x, f.obj.position.y, f.obj.position.z);
      f.light.pos.set(f.pos.x, f.pos.y + 0.9, f.pos.z);
      f.editId = s.id;
    }
  }
  // scattered resources
  let n = 0;
  const near = (x: number, z: number) => Math.hypot(x - POI.start.x, z - POI.start.z);
  const K = MAPK;
  for (let i = 0; i < 8000 * K && n < Math.round(300 * Math.min(K, 2.5)); i++) {
    const t = trees[Math.floor(rr() * trees.length)];
    if (!t || Math.hypot(t.x, t.z) > 240 * K) continue;
    const a = rr() * 6.28, d = 1.4 + rr() * 2.5;
    placeLoot('stick', 1 + Math.floor(rr() * 2), t.x + Math.cos(a) * d, t.z + Math.sin(a) * d);
    n++;
  }
  for (let i = 0; i < Math.round(180 * Math.min(K, 2.5)); i++) {
    const x = (rr() * 2 - 1) * 235 * K, z = (rr() * 2 - 1) * 235 * K;
    if (Math.hypot(x, z) > 240 * K) continue;
    if (pathDist(x, z) < 1) continue;
    placeLoot('stone', 1 + Math.floor(rr() * 2), x, z);
  }
  for (let i = 0; i < Math.round(40 * Math.min(K, 2.5)); i++) {
    const x = (rr() * 2 - 1) * 220 * K, z = (rr() * 2 - 1) * 220 * K;
    if (Math.hypot(x, z) > 230 * K || pathDist(x, z) < 1) continue;
    placeLoot('firewood', 1 + Math.floor(rr() * 2), x, z);
  }
  for (let i = 0; i < 70 && grassSpots.length; i++) {
    const g = grassSpots[Math.floor(rr() * grassSpots.length)];
    placeLoot('herb', 1, g.x + 0.6, g.z + 0.3);
  }
  // pieces of rope left about the valley, often near the paths
  for (let i = 0, n2 = 0; i < 3000 && n2 < Math.round(45 * Math.min(K, 2.5)); i++) {
    const x = (rr() * 2 - 1) * 230 * K, z = (rr() * 2 - 1) * 230 * K;
    if (Math.hypot(x, z) > 235 * K || nearWater(x, z, 2)) continue;
    if (pathDist(x, z) > 25 && rr() < 0.6) continue;
    placeLoot('rope', 1, x, z); n2++;
  }
  // guaranteed starter kit near the wake-up point
  const s = level.spawn ?? POI.start;
  placeLoot('stick', 2, s.x + 3, s.z - 2); placeLoot('stick', 2, s.x - 3.5, s.z - 4);
  placeLoot('firewood', 2, s.x + 2.2, s.z - 8);
  placeLoot('stone', 2, s.x + 1.5, s.z - 5); placeLoot('stone', 2, s.x - 1, s.z - 7);
  placeLoot('cloth', 2, s.x + 4.5, s.z - 6.5);
  placeLoot('stick', 2, s.x + 0.5, s.z - 9);
  placeLoot('rope', 1, s.x - 6, s.z - 12);
  void near;
  scatterCrates();
  applyFixtureEdits();
}

/** crates lying about the valley, away from houses, water, trees and steep ground */
function scatterCrates() {
  if (!propModels.crate) return;
  const rg = mulberry32(4242), want = Math.round(36 * Math.min(MAPK, 2.5));
  let n = 0;
  for (let i = 0; i < 6000 && n < want; i++) {
    const a = rg() * 6.28, d = Math.sqrt(rg()) * 225 * MAPK, x = Math.cos(a) * d, z = Math.sin(a) * d, rot = rg() * 6.28;
    if (Math.hypot(x - POI.start.x, z - POI.start.z) < 20 || nearWater(x, z, 5) || heightAt(x, z) > 45 || normalAt(x, z).y < 0.93) continue;
    if (flatTargets.some((f) => Math.hypot(x - f.x, z - f.z) < f.r * 0.62 + 5)) continue;
    if (trees.some((t) => t.alive && Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3)) continue;
    if (containers.some((c) => Math.hypot(c.pos.x - x, c.pos.z - z) < 25)) continue;
    const c = spawnContainer('wild', x, z, rot);
    c.editId = 'terra:' + Math.round(x) + ':' + Math.round(z);
    c.obj.position.y = heightAt(x, z) + 0.02 + Math.min(snowThick(x, z), 0.2) * 0.5;
    n++;
  }
}
function applyFixtureEdits() {
  if (!level.fixtures?.length) return;
  const by = new Map(level.fixtures.map((e) => [e.id, e]));
  for (const c of [...containers]) {
    if (!c.editId) continue;
    const e = by.get(c.editId); if (!e) continue;
    if (e.del) { removeCrate(c); continue; }
    c.locked = true;
    if (e.p) c.obj.position.fromArray(e.p);
    if (e.q) c.obj.quaternion.fromArray(e.q);
    if (e.s) c.obj.scale.fromArray(e.s);
    if (c.col) moveCircle(c.col, c.obj.position.x, c.obj.position.z, 0.45 * Math.max(Math.abs(c.obj.scale.x), Math.abs(c.obj.scale.z)));
  }
  for (const f of [...fires]) {
    if (!f.editId) continue;
    const e = by.get(f.editId); if (!e) continue;
    if (e.del) { retireFire(f); continue; }
    f.locked = true;
    if (e.p) { f.obj.position.fromArray(e.p); f.pos.copy(f.obj.position); f.light.pos.copy(f.obj.position); f.light.pos.y += 0.9; }
    if (e.q) f.obj.quaternion.fromArray(e.q);
    if (e.s) f.obj.scale.fromArray(e.s);
    if (f.col) moveCircle(f.col, f.obj.position.x, f.obj.position.z, 0.5 * Math.max(Math.abs(f.obj.scale.x), Math.abs(f.obj.scale.z)));
  }
  // copies the editor pasted: they have no spot in the generated world, so the fixture itself spawns them
  for (const e of level.fixtures) {
    if (!e.id.startsWith('copia:') || e.del || !e.p || e.p.length < 3) continue;
    if (e.id.startsWith('copia:cassa:')) {
      if (containers.some((c) => c.editId === e.id)) continue;
      const kind = e.id.split(':')[2] || 'wild';
      const c = spawnContainer(kind, e.p[0], e.p[2], 0);
      c.editId = e.id; c.locked = true; c.loose = true;
      c.obj.position.fromArray(e.p);
      if (e.q) c.obj.quaternion.fromArray(e.q);
      if (e.s) c.obj.scale.fromArray(e.s);
      if (c.col) moveCircle(c.col, c.obj.position.x, c.obj.position.z, 0.45 * Math.max(Math.abs(c.obj.scale.x), Math.abs(c.obj.scale.z)));
    } else if (e.id.startsWith('copia:falo:')) {
      if (fires.some((f) => f.editId === e.id)) continue;
      const f = spawnFire(e.p[0], e.p[2], e.id.split(':')[2] === '1', 0);
      f.editId = e.id; f.locked = true;
      f.obj.position.fromArray(e.p); f.pos.copy(f.obj.position); f.light.pos.copy(f.obj.position); f.light.pos.y += 0.9;
      if (e.q) f.obj.quaternion.fromArray(e.q);
      if (e.s) f.obj.scale.fromArray(e.s);
      if (f.col) moveCircle(f.col, f.obj.position.x, f.obj.position.z, 0.5 * Math.max(Math.abs(f.obj.scale.x), Math.abs(f.obj.scale.z)));
    } else if (e.id.startsWith('copia:loot:')) {
      if (pickups.some((p) => p.editId === e.id)) continue;
      const id = e.id.split(':')[2] || 'stick';
      const n = Math.max(1, Math.round(Number(e.id.split(':')[3]) || 1));
      const p = spawnPickup(id, n, e.p[0], e.p[2]);
      p.editId = e.id; p.placed = true;
      p.obj.position.fromArray(e.p);
      p.glow.position.set(p.obj.position.x, p.obj.position.y + 0.3, p.obj.position.z);
      if (e.q) p.obj.quaternion.fromArray(e.q);
      if (e.s) p.obj.scale.fromArray(e.s);
    }
  }
}
