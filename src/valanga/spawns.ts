// The map's entities, placed in the editor's Entities tab: single enemies, zones where enemies or animals
// turn up over the days, invisible triggers that make things happen when you walk in, houses and objects.
// In the editor each one shows a marker and its name; in play only what it makes is seen.
import * as THREE from 'three';
import { G, notify } from './state';
import { heightAt, waterDepth, floorAt, liftAt, placeGround } from './terrain';
import { level, EntPlace, EntKind, ENT_DEFAULTS } from './leveldata';
import { spawnRaider, removeRaider, raiders, Raider, Weapon, defaultRaiderSpots, alertRaiders, spawnAnimal, removeAnimal, animals, Animal, AType, spawnWolfPack, bindRaiderRoute } from './actors';
import { buildHouse, removeHouse, House } from './houses';
import { spawnContainer, Container, containers, spawnPickup, removePickup, Pickup, pickups, spawnLog, logs, Log, spawnFire, fires, Fire } from './entities';
import { LOOTS } from './custom';
import { sfx } from './audio';
import { query, Col } from './collide';
import { trees, Tree, layers } from './world';
import { refreshSnowArea } from './snowlayer';
import { ITEMS } from './items';
import { WEATHERS } from './env';
import { faunaSuspended } from './blizzard';
import { navMaskOn, navSpawnRank, navOffCamera } from './nav';

export const KIND_NAMES: Record<EntKind, string> = { enemy: 'Nemico', ezone: 'Zona nemici', azone: 'Zona animali', trigger: 'Trigger', house: 'Casa', object: 'Oggetto' };
export const WEAPON_NAMES: Record<string, string> = { rifle: 'Fucile', axe: 'Ascia', club: 'Mazza', none: 'Disarmato' };
export const SOUNDS: Record<string, string> = { '': 'Nessuno', howl: 'Ululato', growl: 'Ringhio d\'orso', snarl: 'Ringhio', shot: 'Sparo', shout: 'Grido', thump: 'Tonfo', engineStart: 'Motore', chop: 'Colpo d\'ascia', hit: 'Colpo', ignite: 'Fuoco che si accende' };
export const SPAWN_TYPES: Record<string, string> = { 't:rifle': 'Predone col fucile', 't:axe': "Predone con l'ascia", 't:club': 'Predone con la mazza', 't:none': 'Predone disarmato', 't:wolfpack': 'Branco di lupi', 't:wolf': 'Lupo', 't:bear': 'Orso', 't:boar': 'Cinghiale', 't:deer': 'Cervo', 't:rabbit': 'Coniglio' };
export const ANIMAL_NAMES: Record<AType, string> = { rabbit: 'Conigli', deer: 'Cervi', boar: 'Cinghiali', wolf: 'Lupi', bear: 'Orsi' };
/** what an object entity can be */
export function objectChoices(): [string, string][] {
  const out: [string, string][] = [['crate', 'Cassa'], ['fire', 'Falò'], ['log', 'Tronco']];
  for (const id in ITEMS) if (!id.startsWith('m_')) out.push(['pickup:' + id, ITEMS[id].icon + ' ' + ITEMS[id].name]);
  return out;
}

interface Slot { due: number; unit: Raider | Animal | null }
export interface Under { trees: { t: Tree; ms: THREE.Matrix4[] }[]; inst: { im: THREE.InstancedMesh; i: number; m: THREE.Matrix4; col?: { active: boolean } }[] }
export interface Live {
  e: EntPlace; helper: THREE.Group; on: boolean;
  raider?: Raider; house?: House; under?: Under; crate?: Container; pick?: Pickup; log?: Log; fire?: Fire;
  slots?: Slot[]; inside?: boolean; pend?: number;
}
export const live = new Map<string, Live>();
let helpers: THREE.Group;
const nowH = () => (G.day - 1) * 24 + G.hour;
const num = (v: unknown, d = 0) => (typeof v === 'number' && isFinite(v) ? v : d);
const R = Math.random;

// ---------------------------------------------------------------- markers seen in the editor
const COL: Record<EntKind, number> = { enemy: 0xff5a4a, ezone: 0xff9a3a, azone: 0x6ad66a, trigger: 0xb070ff, house: 0xffd84a, object: 0x5ac8ff };
function label(text: string, color: number) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const g = c.getContext('2d')!;
  g.font = 'bold 44px system-ui, sans-serif';
  const w = Math.min(500, g.measureText(text).width + 40);
  g.fillStyle = 'rgba(10,14,20,0.78)'; g.beginPath(); g.roundRect((512 - w) / 2, 14, w, 68, 16); g.fill();
  g.strokeStyle = '#' + color.toString(16).padStart(6, '0'); g.lineWidth = 4; g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 50, 470);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false }));
  s.scale.set(5.3, 1, 1); s.renderOrder = 20; s.name = 'label';
  return s;
}
function drawHelper(L: Live) {
  const e = L.e, h = L.helper;
  for (const c of [...h.children]) { c.removeFromParent(); c.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mm = m.material as THREE.Material & { map?: THREE.Texture }; if (mm) { mm.map?.dispose(); mm.dispose(); } }); }
  const col = COL[e.k];
  const gy = e.p[1] || placeGround(e.p[0], e.p[2]);
  h.position.set(e.p[0], gy, e.p[2]); h.rotation.set(0, 0, 0);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3, 6), new THREE.MeshBasicMaterial({ color: col, fog: false, transparent: true, opacity: 0.85 }));
  pole.position.y = 1.5; h.add(pole);
  const lb = label(e.name + (L.on || e.k === 'house' ? '' : ' (spento)'), col); lb.position.y = e.k === 'house' ? 7 : 3.8; h.add(lb);
  if (e.k === 'ezone' || e.k === 'azone') {
    const rad = Math.max(1, e.s[0]), n = 72, pts = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = e.p[0] + Math.cos(a) * rad, z = e.p[2] + Math.sin(a) * rad; pts.set([x - e.p[0], placeGround(x, z) - gy + 0.35, z - e.p[2]], i * 3); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const ln = new THREE.LineLoop(gg, new THREE.LineBasicMaterial({ color: col, fog: false, depthTest: false, transparent: true }));
    ln.renderOrder = 19; h.add(ln);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(rad, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.08, depthWrite: false, fog: false }));
    disc.position.y = 0.4; h.add(disc);
  } else if (e.k === 'trigger') {
    const box = new THREE.Group(); box.rotation.y = e.r; box.position.y = e.s[1] / 2; h.add(box);
    const bg = new THREE.BoxGeometry(e.s[0], e.s[1], e.s[2]);
    box.add(new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.13, depthWrite: false, fog: false })));
    box.add(new THREE.LineSegments(new THREE.EdgesGeometry(bg), new THREE.LineBasicMaterial({ color: col, fog: false })));
  } else if ((e.k === 'enemy' || e.k === 'object') && !L.raider && !L.crate && !L.pick && !L.log && !L.fire) {
    // waits for a trigger: a ghost marks the spot
    const gh = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.1, 4, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
    gh.position.y = e.k === 'enemy' ? 0.85 : 0.4; if (e.k === 'object') gh.scale.setScalar(0.5); h.add(gh);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 8), gh.material); arrow.rotation.x = Math.PI / 2; arrow.position.set(Math.sin(e.r) * 0.7, 1, Math.cos(e.r) * 0.7); arrow.rotation.set(Math.PI / 2, 0, -e.r); h.add(arrow);
  }
}
export function showHelpers(on: boolean) { if (helpers) helpers.visible = on; }

// ---------------------------------------------------------------- what an entity makes
function rotQ(r: number) { return ((Math.round(r / (Math.PI / 2)) % 4) + 4) % 4; }
const _m = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
/** trees, rocks and grass inside a house's walls are tucked away while it stands there */
export function clearUnder(minX: number, maxX: number, minZ: number, maxZ: number): Under {
  const u: Under = { trees: [], inst: [] };
  const inside = (x: number, z: number, pad: number) => x > minX - pad && x < maxX + pad && z > minZ - pad && z < maxZ + pad;
  for (const t of trees) {
    if (!t.alive || !inside(t.x, t.z, 0.8)) continue;
    const ms = t.refs.map((r) => { const m = new THREE.Matrix4(); r.c.meshes.get(r.r.k)?.getMatrixAt(r.r.i, m); return m; });
    for (const r of t.refs) r.c.hide(r.r);
    t.alive = false; t.col.active = false; u.trees.push({ t, ms });
  }
  [...layers.rocks, ...layers.plants].forEach((c, li) => {
    for (const [k, im] of c.meshes) {
      for (let i = 0; i < im.count; i++) {
        im.getMatrixAt(i, _m); const e = _m.elements;
        if (e[0] === 0 && e[5] === 0) continue;
        if (!inside(e[12], e[14], li < 3 ? 1 : 0.3)) continue;
        const col = layers.rockColAt.get(`${li}|${k}|${i}`);
        u.inst.push({ im, i, m: _m.clone(), col: col && col.active ? col : undefined });
        im.setMatrixAt(i, ZERO); im.instanceMatrix.needsUpdate = true;
        if (col) col.active = false;
      }
    }
  });
  return u;
}
export function restoreUnder(u: Under) {
  for (const { t, ms } of u.trees) { t.refs.forEach((r, i) => { const im = r.c.meshes.get(r.r.k); if (im) { im.setMatrixAt(r.r.i, ms[i]); im.instanceMatrix.needsUpdate = true; } }); t.alive = true; t.col.active = true; }
  for (const it of u.inst) { it.im.setMatrixAt(it.i, it.m); it.im.instanceMatrix.needsUpdate = true; if (it.col) it.col.active = true; }
}
function raiderOpts(o: Record<string, unknown>, weapon?: Weapon) {
  return { weapon: weapon ?? (o.weapon as Weapon), ammo: num(o.ammo, 5), hostile: o.hostile !== false, hp: Math.max(5, num(o.hp, 90)), roam: Math.max(0, num(o.roam, 4)), loot: o.loot !== false };
}
function spawnEnemy(L: Live) {
  const e = L.e;
  const r = spawnRaider(e.p[0], e.p[2], { ...raiderOpts(e.o), patrol: e.patrol });
  r.heading = e.r; r.obj.rotation.y = e.r; r.tag = e.id;
  L.raider = r;
}
function spawnObject(L: Live) {
  const e = L.e, o = e.o, x = e.p[0], z = e.p[2];
  const it = String(o.item);
  if (it === 'crate') {
    const c = spawnContainer('ent', x, z, e.r);
    const fy = floorAt(x, z); if (fy > c.obj.position.y) c.obj.position.y = fy + 0.02;
    const pool = LOOTS[String(o.loot)] ?? LOOTS.mix;
    let s = Math.abs(Math.floor(x * 31 + z * 17)) + 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const k = 2 + Math.floor(rnd() * 3);
    for (let j = 0; j < k; j++) { const id = pool[Math.floor(rnd() * pool.length)]; c.grid.add(id, 1 + Math.floor(rnd() * 2)); }
    L.crate = c;
  } else if (it === 'fire') L.fire = spawnFire(x, z, true, e.r);
  else if (it === 'log') { L.log = spawnLog(x, z, e.r); L.log.placed = true; }
  else if (it.startsWith('pickup:') && ITEMS[it.slice(7)]) { L.pick = spawnPickup(it.slice(7), Math.max(1, Math.round(num(o.n, 1))), x, z); L.pick.placed = true; }
}
function despawnObject(L: Live) {
  if (L.crate) { const c = L.crate; c.obj.removeFromParent(); if (c.col) c.col.active = false; const i = containers.indexOf(c); if (i >= 0) containers.splice(i, 1); L.crate = undefined; }
  if (L.fire) { const f = L.fire; f.obj.removeFromParent(); G.lights.remove(f.light); if (f.col) f.col.active = false; const i = fires.indexOf(f); if (i >= 0) fires.splice(i, 1); L.fire = undefined; }
  if (L.log) { const l = L.log; l.obj.removeFromParent(); const i = logs.indexOf(l); if (i >= 0) logs.splice(i, 1); L.log = undefined; }
  if (L.pick) { if (pickups.includes(L.pick)) removePickup(L.pick); L.pick = undefined; }
}
function newSlots(L: Live): Slot[] {
  const e = L.e, n = Math.max(0, Math.min(60, Math.round(num(e.o.count, 3)))), T = nowH(), out: Slot[] = [];
  for (let i = 0; i < n; i++) out.push({ due: e.k === 'ezone' ? T + R() * Math.max(0, num(e.o.days, 0)) * 24 : T + i * 0.05, unit: null });
  return out;
}
function realize(L: Live) {
  const e = L.e, o = e.o;
  if (!e.p[1]) e.p[1] = +placeGround(e.p[0], e.p[2]).toFixed(3);
  else {
    const bed = heightAt(e.p[0], e.p[2]), g = placeGround(e.p[0], e.p[2]);
    if (g > bed + 0.04 && Math.abs(e.p[1] - bed) < 0.08) e.p[1] = +g.toFixed(3);
  }
  if (e.k === 'enemy') { L.on = !o.wait; if (L.on) spawnEnemy(L); }
  else if (e.k === 'object') { L.on = !o.wait; if (L.on) spawnObject(L); }
  else if (e.k === 'house') {
    L.on = true;
    const q = rotQ(e.r); e.r = q * Math.PI / 2;
    const w0 = 12, x = e.p[0], z = e.p[2];
    void w0;
    L.house = buildHouse(G.scene, x, z, q, { kind: num(o.kind, 1), seed: Math.round(num(o.seed, 1)), crates: o.crates !== false, loot: String(o.loot) });
    const b = L.house.b;
    L.under = clearUnder(b.minX, b.maxX, b.minZ, b.maxZ);
    refreshSnowArea(b.minX - 1.5, b.minZ - 1.5, b.maxX + 1.5, b.maxZ + 1.5);
  } else if (e.k === 'ezone' || e.k === 'azone') { L.on = o.on !== false; L.slots = newSlots(L); }
  else if (e.k === 'trigger') { L.on = o.on !== false; L.inside = false; L.pend = -1; }
  if (e.k === 'enemy' || e.k === 'object') moveEnt(e);
  else drawHelper(L);
}
function unrealize(L: Live) {
  if (L.raider) { removeRaider(L.raider); L.raider = undefined; }
  despawnObject(L);
  if (L.house) { const b = L.house.b; removeHouse(L.house); L.house = undefined; refreshSnowArea(b.minX - 1.5, b.minZ - 1.5, b.maxX + 1.5, b.maxZ + 1.5); }
  if (L.under) { restoreUnder(L.under); L.under = undefined; }
  for (const s of L.slots ?? []) dropUnit(s);
  L.slots = undefined;
}
function dropUnit(s: Slot) {
  const u = s.unit; s.unit = null;
  if (!u) return;
  if ('type' in u) { if (animals.includes(u)) removeAnimal(u); } else removeRaider(u);
}

// ---------------------------------------------------------------- setting up and editing
/** at boot, after the world is built */
export function initEnts(scene: THREE.Scene) {
  helpers = new THREE.Group(); helpers.visible = false; scene.add(helpers);
  if (!level.entsInit) {
    // the valley's own raiders become entities the creator can move and change
    const names = ['Predone campo 1', 'Predone campo 2', 'Predone campo 3', 'Predone miniera 1', 'Predone miniera 2', 'Predone miniera 3'];
    defaultRaiderSpots().forEach(([x, z], i) => level.ents.push({ id: 'e' + i + Date.now().toString(36), k: 'enemy', name: names[i], p: [+x.toFixed(2), 0, +z.toFixed(2)], r: R() * 6.28, s: [1, 1, 1], o: { ...ENT_DEFAULTS.enemy, weapon: 'club', ammo: 0 } }));
    level.entsInit = true;
  }
  for (const e of level.ents) add(e);
}
function add(e: EntPlace) {
  const helper = new THREE.Group(); helpers.add(helper);
  const L: Live = { e, helper, on: true };
  live.set(e.id, L);
  realize(L);
  return L;
}
export function nextName(k: EntKind) {
  let n = 1; const base = KIND_NAMES[k];
  while (level.ents.some((x) => x.name === `${base} ${n}`)) n++;
  return `${base} ${n}`;
}
export function addEnt(k: EntKind, x: number, z: number, opts?: Record<string, string | number | boolean>) {
  const s = k === 'ezone' || k === 'azone' ? [18, 1, 18] : k === 'trigger' ? [8, 4, 8] : [1, 1, 1];
  const o = { ...ENT_DEFAULTS[k], ...(opts ?? {}) };
  if (k === 'house') o.seed = 1 + Math.floor(R() * 99999);
  const e: EntPlace = { id: 'e' + Date.now().toString(36) + Math.floor(R() * 1296).toString(36), k, name: nextName(k), p: [+x.toFixed(2), +placeGround(x, z).toFixed(3), +z.toFixed(2)], r: 0, s, o };
  level.ents.push(e);
  return add(e);
}
export function removeEnt(e: EntPlace) {
  const L = live.get(e.id); if (!L) return;
  unrealize(L); L.helper.removeFromParent(); live.delete(e.id);
  const i = level.ents.indexOf(e); if (i >= 0) level.ents.splice(i, 1);
}
/** after options or the place changed: build it again */
export function rebuildEnt(e: EntPlace) { const L = live.get(e.id); if (!L) return; unrealize(L); realize(L); }
/** while dragging: move what is cheap to move, the rest follows on rebuild */
export function moveEnt(e: EntPlace) {
  const L = live.get(e.id); if (!L) return;
  const x = e.p[0], z = e.p[2];
  const y = e.p[1] || placeGround(x, z);
  if (L.raider) { L.raider.pos.set(x, y, z); L.raider.home.set(x, 0, z); L.raider.heading = e.r; L.raider.obj.rotation.y = e.r; }
  if (L.house) { L.house.b.group.position.x = x; L.house.b.group.position.z = z; L.house.b.group.rotation.y = e.r; }
  if (L.crate) { L.crate.obj.position.set(x, y + 0.05, z); L.crate.obj.rotation.y = e.r; }
  if (L.log) { L.log.obj.position.set(x, y + 0.3, z); L.log.obj.rotation.y = e.r; }
  if (L.pick) { L.pick.obj.position.set(x, y, z); L.pick.glow.position.set(x, y + 0.3, z); }
  if (L.fire) {
    L.fire.obj.position.set(x, y, z);
    L.fire.obj.rotation.y = e.r;
    L.fire.pos.set(x, y, z);
    L.fire.light.pos.set(x, y + 0.9, z);
  }
  drawHelper(L);
}
export function entOf(r: Raider) { return r.tag ? live.get(r.tag)?.e : undefined; }

// ---------------------------------------------------------------- turning things on and off
function setOn(L: Live, mode: string) {
  const want = mode === 'on' ? true : mode === 'off' ? false : !L.on;
  if (want === L.on) return;
  L.on = want;
  if (L.e.k === 'enemy') {
    if (want && !L.raider) spawnEnemy(L);
    else if (!want && L.raider && !L.raider.dead) { removeRaider(L.raider); L.raider = undefined; }
  } else if (L.e.k === 'object') {
    if (want) spawnObject(L); else despawnObject(L);
  }
  drawHelper(L);
}
function byName(name: string) { return [...live.values()].filter((L) => L.e.name === name); }
/** new game is day 0 at 12:00, after slots were stamped on the boot clock */
export function alignAnimalSpawns() {
  const T = (G.day - 1) * 24 + G.hour;
  for (const L of live.values()) {
    if (L.e.k !== 'azone' || !L.slots) continue;
    L.slots.forEach((s, i) => { if (!s.unit) s.due = T + i * 0.05; });
  }
}

// ---------------------------------------------------------------- zones
const inWin = (h: number, a: number, b: number) => (a <= 0 && b >= 24) || a === b ? true : a < b ? h >= a && h < b : h >= a || h < b;
/** day 0's clock is still before nowH() reaches the dues stamped at boot on day 1, so editor zones use the hour itself */
function dueReady(due: number) {
  if (G.day < 1) return G.hour + 1e-4 >= ((due % 24) + 24) % 24;
  return nowH() >= due;
}
const _cols: Col[] = [];
function freeSpot(x: number, z: number) {
  if (waterDepth(x, z) > 0.03 || liftAt(x, z) > 0.6 || floorAt(x, z) > -1e8) return false;
  query(x, z, 0.5, _cols);
  for (const c of _cols) {
    if (c.kind === 'c' ? Math.hypot(x - c.x, z - c.z) < c.r + 0.4 : x > c.minX - 0.4 && x < c.maxX + 0.4 && z > c.minZ - 0.4 && z < c.maxZ + 0.4) return false;
  }
  return true;
}
function zonePoint(e: EntPlace, px: number, pz: number, minD: number, kind: 'fauna' | 'raider') {
  const rad = Math.max(1, e.s[0]);
  let mid: { x: number; z: number } | null = null;
  for (let k = 0; k < 10; k++) {
    const a = R() * 6.28, d = Math.sqrt(R()) * rad, x = e.p[0] + Math.cos(a) * d, z = e.p[2] + Math.sin(a) * d;
    if (Math.hypot(x - px, z - pz) < minD || !freeSpot(x, z)) continue;
    if (!navMaskOn()) return { x, z };
    if (!navOffCamera(x, z)) continue;
    const rank = navSpawnRank(kind, x, z);
    if (rank === 2) return { x, z };
    if (rank === 1 && !mid) mid = { x, z };
  }
  return mid;
}
function pickWeapon(w: string): Weapon {
  if (w !== 'mix') return w as Weapon;
  const r = R(); return r < 0.25 ? 'rifle' : r < 0.55 ? 'axe' : r < 0.8 ? 'club' : 'none';
}
function tickZone(L: Live, px: number, pz: number) {
  const e = L.e, o = e.o, T = nowH();
  const win = inWin(G.hour, num(o.hFrom, 0), num(o.hTo, 24));
  const respawn = Math.max(0, num(o.respawn, 0)) * (e.k === 'ezone' ? 24 : 1);
  for (const s of L.slots ?? []) {
    const u = s.unit;
    if (u) {
      const d = Math.hypot(u.pos.x - px, u.pos.z - pz);
      if ('type' in u) {
        if (!animals.includes(u)) { s.unit = null; s.due = respawn > 0 ? T + respawn * (0.6 + R() * 0.4) : Infinity; continue; }
        if (u.dead) continue;
        if (!win && d > 70 && u.state !== 'chase' && u.state !== 'attack') { dropUnit(s); s.due = T; }
      } else {
        if (u.dead) { if (respawn > 0 && d > 60 && (u.looted || u.deadT > 300)) { removeRaider(u); s.unit = null; s.due = T + respawn * (0.6 + R() * 0.4); } else if (respawn <= 0) s.due = Infinity; continue; }
        if (!win && d > 70 && u.state !== 'chase') { dropUnit(s); s.due = T; }
      }
      continue;
    }
    if (!L.on || !win || !dueReady(s.due)) continue;
    if (e.k === 'azone' && faunaSuspended()) continue;
    const pt = zonePoint(e, px, pz, 35, e.k === 'ezone' ? 'raider' : 'fauna'); if (!pt) continue;
    if (e.k === 'ezone') {
      const r = spawnRaider(pt.x, pt.z, raiderOpts(o, pickWeapon(String(o.weapon))));
      r.tag = e.id; r.home.set(e.p[0] + (pt.x - e.p[0]) * 0.5, 0, e.p[2] + (pt.z - e.p[2]) * 0.5); r.roam = Math.min(15, Math.max(3, e.s[0] * 0.4));
      s.unit = r;
    } else {
      const kinds = (['rabbit', 'deer', 'boar', 'wolf', 'bear'] as AType[]).filter((k) => o[k] === true);
      const t = kinds.length ? kinds[Math.floor(R() * kinds.length)] : 'rabbit';
      const a = spawnAnimal(t, pt.x, pt.z);
      a.tag = e.id; a.home.set(e.p[0], 0, e.p[2]);
      if (t === 'wolf') a.zone = 1;
      s.unit = a;
    }
  }
}

// ---------------------------------------------------------------- triggers
function spawnNear(what: string, n: number, cx: number, cz: number, px: number, pz: number) {
  const animal = what === 't:wolfpack' || what === 't:wolf' || what === 't:bear' || what === 't:boar' || what === 't:deer' || what === 't:rabbit';
  if (animal && faunaSuspended()) return;
  if (what === 't:wolfpack') { for (let i = 0; i < Math.max(1, Math.round(n)); i++) spawnWolfPack(px, pz, null, true); return; }
  for (let i = 0; i < Math.max(1, Math.min(20, Math.round(n))); i++) {
    let pt: { x: number; z: number } | null = null;
    let rank = 0;
    const kind = animal ? 'fauna' as const : 'raider' as const;
    for (let k = 0; k < 12; k++) {
      const a = R() * 6.28, d = 20 + R() * 12, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (Math.hypot(x - px, z - pz) <= 16 || !freeSpot(x, z)) continue;
      if (!navMaskOn()) { pt = { x, z }; break; }
      if (!navOffCamera(x, z)) continue;
      const r = navSpawnRank(kind, x, z);
      if (r > rank) { pt = { x, z }; rank = r; if (r === 2) break; }
    }
    if (!pt) continue;
    const t = what.slice(2);
    if (t in WEAPON_NAMES) { const r = spawnRaider(pt.x, pt.z, { weapon: t as Weapon, ammo: 5, hostile: true }); r.state = 'chase'; r.timer = 20; }
    else { const a = spawnAnimal(t as AType, pt.x, pt.z); if (t === 'wolf' || t === 'bear' || t === 'boar') { a.state = 'chase'; a.timer = 12; } if (t === 'wolf') a.zone = 1; }
  }
}
function fireTrigger(L: Live, px: number, pz: number) {
  const o = L.e.o, cx = L.e.p[0], cz = L.e.p[2];
  const snd = String(o.sound);
  if (snd && snd in SOUNDS) { const f = (sfx as unknown as Record<string, () => void>)[snd]; if (typeof f === 'function') f.call(sfx); }
  if (String(o.msg).trim()) notify(String(o.msg).trim(), 'info');
  const sp = String(o.spawn);
  if (sp.startsWith('t:')) spawnNear(sp, num(o.spawnN, 1), cx, cz, px, pz);
  else if (sp.startsWith('e:')) for (const T of byName(sp.slice(2))) { setOn(T, 'on'); if (T.slots) for (const s of T.slots) if (!s.unit) s.due = Math.min(s.due, nowH()); }
  if (o.alert === true) alertRaiders(cx, cz, 70);
  const tg = String(o.toggle);
  if (tg) for (const T of byName(tg)) if (T !== L) setOn(T, String(o.toggleMode));
  const hr = num(o.hour, -1); if (hr >= 0 && hr < 24) G.hour = hr;
  const wx = WEATHERS.find((w) => w.kind === o.weather);
  if (wx) { const W = G.weather; W.kind = wx.kind; W.icon = wx.icon; W.target = { wind: wx.wind, snow: wx.snow, fog: wx.fog, tempOff: wx.tempOff }; W.next = 300; }
  if (o.once !== false) { L.on = false; drawHelper(L); }
}
function tickTrigger(L: Live, dt: number, px: number, pz: number, inCar: boolean) {
  if (L.pend !== undefined && L.pend >= 0) { L.pend -= dt; if (L.pend < 0) fireTrigger(L, px, pz); return; }
  if (!L.on) { L.inside = false; return; }
  const e = L.e, dx = px - e.p[0], dz = pz - e.p[2], c = Math.cos(-e.r), s = Math.sin(-e.r);
  const lx = dx * c + dz * s, lz = -dx * s + dz * c;
  let inside = Math.abs(lx) < e.s[0] / 2 && Math.abs(lz) < e.s[2] / 2;
  if (inCar && e.o.who !== 'auto') inside = false;
  const day = G.hour >= 6 && G.hour < 20;
  if (inside && !L.inside && (e.o.when === 'sempre' || (e.o.when === 'giorno') === day)) {
    const dl = Math.max(0, num(e.o.delay, 0));
    if (dl > 0) L.pend = dl; else fireTrigger(L, px, pz);
  }
  L.inside = inside;
}

// ---------------------------------------------------------------- per frame (in play)
let zoneAcc = 0;
export function updateEnts(dt: number, px: number, pz: number, inCar: boolean) {
  zoneAcc += dt;
  const doZones = zoneAcc > 0.5; if (doZones) zoneAcc = 0;
  for (const L of live.values()) {
    if (L.e.k === 'trigger') tickTrigger(L, dt, px, pz, inCar);
    else if (doZones && L.slots) tickZone(L, px, pz);
  }
}
export function entsList() { return level.ents; }
export function liveOf(e: EntPlace) { return live.get(e.id); }
export function retargetEnemy(e: EntPlace) {
  const r = live.get(e.id)?.raider;
  if (r) bindRaiderRoute(r, e.patrol);
}
