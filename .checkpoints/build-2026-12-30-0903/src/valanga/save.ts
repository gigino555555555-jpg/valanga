// The saved game: written only when the player chooses "Salva partita", loaded with "Continua".
// "Nuova partita" erases it. Old saves load into the current shape: every field starts from what the
// game has now and a saved value comes in only when its type matches (saveVersion converts old shapes).
import * as THREE from 'three';
import { G } from './state';
import { ITEMS, Stack, newUid, Grid } from './items';
import { P, setHeld, downed, placeDowned, applyCarry, syncPack } from './player';
import { heightAt } from './terrain';
import { trees, felled, felledIdx } from './world';
import { logs, spawnLog, pickups, removePickup, spawnPickup, containers, fires, spawnFire, shelters, spawnShelter, snares, spawnSnare } from './entities';
import { car, layoutLogs } from './vehicle';
import { BED_LOGS } from './leveldata';
import { wakeLog } from './physics';
import { raiders, removeRaider } from './actors';
import { entOf } from './spawns';
import { props, removeProp, takenPlaces, placeKey } from './custom';
import { shackSave, shackLoad } from './shack';
import { cookSave, cookLoad } from './cook';

const KEY = 'valanga_partita', VER = 2;
const r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100;
type SItem = [string, number, number, number, number, number]; // id, n, x, y, rot, dur(-1 none)
const packGrid = (g: Grid): SItem[] => g.items.map((s) => [s.id, s.n, s.x, s.y, s.rot ? 1 : 0, s.dur ?? -1]);
function unpackGrid(g: Grid, list: unknown) {
  if (!Array.isArray(list)) return;
  const out: Stack[] = [];
  for (const it of list) {
    if (!Array.isArray(it) || typeof it[0] !== 'string' || !ITEMS[it[0]]) continue;
    const [id, n, x, y, rot, dur] = it as SItem;
    if (typeof n !== 'number' || typeof x !== 'number' || typeof y !== 'number') continue;
    out.push({ id, n: Math.max(1, Math.min(ITEMS[id].stack, n)), x, y, rot: !!rot, dur: typeof dur === 'number' && dur >= 0 ? dur : undefined, uid: newUid() });
  }
  g.items = out.filter((s) => { const sz = g.size(s); return s.x >= 0 && s.y >= 0 && s.x + sz.w <= g.w && s.y + sz.h <= g.h; });
}
/** a container is known by what it is and where it stands */
const contKey = (c: { name: string; pos: THREE.Vector3 }) => `${c.name}@${Math.round(c.pos.x * 2)},${Math.round(c.pos.z * 2)}`;
const deadNames = new Set<string>();

/** copy saved values over the current ones where the type matches */
function merge<T extends Record<string, unknown>>(into: T, from: unknown) {
  if (!from || typeof from !== 'object') return;
  const f = from as Record<string, unknown>;
  for (const k of Object.keys(into)) {
    const cur = into[k], v = f[k];
    if (v === undefined) continue;
    if (cur === null || cur === undefined) (into as Record<string, unknown>)[k] = v;
    else if (typeof cur === 'object' && !Array.isArray(cur) && v && typeof v === 'object' && !Array.isArray(v)) merge(cur as Record<string, unknown>, v);
    else if (Array.isArray(cur) ? Array.isArray(v) : typeof cur === typeof v) (into as Record<string, unknown>)[k] = v;
  }
}

export interface SaveInfo { day: number; hour: number; at: number }
export function saveInfo(): SaveInfo | null {
  try {
    const raw = localStorage.getItem(KEY); if (!raw) return null;
    const s = JSON.parse(raw);
    return { day: typeof s?.g?.day === 'number' ? s.g.day : 1, hour: typeof s?.g?.hour === 'number' ? s.g.hour : 8, at: typeof s?.at === 'number' ? s.at : 0 };
  } catch { return null; }
}
export function deleteSave() { try { localStorage.removeItem(KEY); } catch { /* nothing to erase */ } }

export function saveGame(): boolean {
  for (const r of raiders) { const e = entOf(r); if (r.dead && e && e.k === 'enemy') deadNames.add(e.name); }
  // standing by the car or carrying a log: you are saved on your feet, the log on the ground beside you
  let px = P.pos.x, pz = P.pos.z;
  if (P.inCar) { px = car.pos.x + Math.cos(car.heading) * -1.7; pz = car.pos.z - Math.sin(car.heading) * -1.7; }
  const data = {
    saveVersion: VER, at: Date.now(),
    g: {
      hour: G.hour, day: G.day, weather: G.weather, stats: G.stats, axeDur: G.axeDur, torchFuel: G.torchFuel, torchLit: G.torchLit && !P.inCar, held: G.held,
      flags: G.flags, car: G.car, killed: G.killed, skills: G.skills, invW: G.inv.w, invH: G.inv.h, inv: packGrid(G.inv),
      worn: { jacket: G.worn.jacket ? [G.worn.jacket.id, G.worn.jacket.dur ?? -1] : null, suit: G.worn.suit ? [G.worn.suit.id, G.worn.suit.dur ?? -1] : null, bag: G.worn.bag ? [G.worn.bag.id, G.worn.bag.dur ?? -1] : null, backpack: G.worn.backpack ? [G.worn.backpack.id, G.worn.backpack.dur ?? -1] : null },
    },
    p: { x: r2(px), z: r2(pz), heading: r2(P.heading), bleed: P.bleed },
    car: { x: r2(car.pos.x), z: r2(car.pos.z), heading: r2(car.heading), hp: car.hp, fuel: car.fuel, trunk: packGrid(car.trunk) },
    logs: logs.map((l) => {
      const o = l.obj, carried = l.state === 'carried';
      return [r2(carried ? P.pos.x + Math.sin(P.heading) * 0.9 : o.position.x), r2(carried ? P.pos.y + 0.5 : o.position.y), r2(carried ? P.pos.z + Math.cos(P.heading) * 0.9 : o.position.z), r2(carried ? 0 : o.rotation.x), r2(o.rotation.y), r2(carried ? 0 : o.rotation.z), l.state === 'car' ? 1 : 0, l.cuts ?? 0];
    }),
    felled: [...felledIdx],
    downed: downed.map((d) => [r2(d.x), r2(d.z), r2(d.dir), d.hp, r2(d.s), d.dead ? 1 : 0, d.poplar ? 1 : 0]),
    picks: pickups.map((p) => [p.id, p.n, r1(p.pos.x), r1(p.pos.z), p.dur ?? -1]),
    conts: Object.fromEntries(containers.filter((c) => c.looted).map((c) => [contKey(c), packGrid(c.grid)])),
    fires: fires.filter((f) => !f.raider).map((f) => [r1(f.pos.x), r1(f.pos.z), r1(f.fuel), r2(f.obj.rotation.y)]),
    cook: cookSave(),
    shelters: shelters.map((s) => [r1(s.pos.x), r1(s.pos.z), r2(s.rot)]),
    snares: snares.map((s) => [r1(s.pos.x), r1(s.pos.z), Math.round(s.timer), s.caught ? 1 : 0]),
    shacks: shackSave(),
    dead: [...deadNames],
    taken: [...takenPlaces],
  };
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
}

const num = (v: unknown, d: number) => (typeof v === 'number' && isFinite(v) ? v : d);
const arr = (v: unknown): unknown[][] => (Array.isArray(v) ? v.filter(Array.isArray) as unknown[][] : []);

/** put the saved game into the world that was just built; false when there is nothing usable */
export function loadGame(): boolean {
  let s: Record<string, unknown>;
  try { const raw = localStorage.getItem(KEY); if (!raw) return false; s = JSON.parse(raw); } catch { return false; }
  if (!s || typeof s !== 'object') return false;
  // (saveVersion 1 stored a fed fire as real-seconds/50; 2 stores game hours)
  const legacyFire = num(s.saveVersion, 1) < 2;
  const g = (s.g ?? {}) as Record<string, unknown>;
  // the player
  G.hour = num(g.hour, G.hour); G.day = num(g.day, G.day);
  merge(G.weather as unknown as Record<string, unknown>, g.weather);
  merge(G.stats as unknown as Record<string, unknown>, g.stats);
  if (g.flags && typeof g.flags === 'object') for (const [k, v] of Object.entries(g.flags as Record<string, unknown>)) if (typeof v === 'boolean' && k !== 'coldWarn') G.flags[k] = v;
  merge(G.car as unknown as Record<string, unknown>, g.car);
  G.axeDur = num(g.axeDur, G.axeDur); G.torchFuel = num(g.torchFuel, 0); G.killed = num(g.killed, 0);
  const sk = g.skills as Record<string, unknown> | undefined;
  if (sk && typeof sk === 'object') {
    G.skills.headshotStabilityBonus = num(sk.headshotStabilityBonus, 0);
    G.skills.headshotCapBonus = num(sk.headshotCapBonus, 0);
  }
  // wide enough for every saved stack; applyCarry repacks to the worn capacity afterwards
  let needW = Math.max(4, num(g.invW, 4)), needH = Math.max(3, num(g.invH, 3));
  if (Array.isArray(g.inv)) for (const it of g.inv) {
    if (!Array.isArray(it) || typeof it[0] !== 'string' || !ITEMS[it[0]]) continue;
    const x = it[2], y = it[3];
    if (typeof x !== 'number' || typeof y !== 'number') continue;
    const d = ITEMS[it[0]];
    const ww = it[4] ? d.h : d.w, hh = it[4] ? d.w : d.h;
    needW = Math.max(needW, x + ww); needH = Math.max(needH, y + hh);
  }
  G.inv.resize(needW, needH);
  unpackGrid(G.inv, g.inv);
  if (G.inv.count('axe') > 0) G.flags.gotAxe = true;
  const worn = (g.worn ?? {}) as Record<string, unknown>;
  for (const slot of ['jacket', 'suit', 'bag', 'backpack'] as const) {
    const w = worn[slot];
    G.worn[slot] = Array.isArray(w) && typeof w[0] === 'string' && ITEMS[w[0]]?.wear === slot ? { id: w[0], n: 1, x: 0, y: 0, rot: false, dur: num(w[1], -1) >= 0 ? (w[1] as number) : undefined, uid: newUid() } : null;
  }
  const held = g.held === 'rifle' || g.held === 'axe' || g.held === 'bow' || g.held === 'none' ? g.held : 'axe';
  setHeld(held === 'rifle' && !G.inv.count('rifle') ? 'axe' : held === 'bow' && !G.inv.count('bow') ? 'none' : held === 'axe' && !G.inv.count('axe') ? 'none' : held);
  G.torchLit = g.torchLit === true && G.torchFuel > 0;
  if (P.torch) P.torch.visible = G.torchLit;
  const p = (s.p ?? {}) as Record<string, unknown>;
  const px = num(p.x, P.pos.x), pz = num(p.z, P.pos.z);
  P.pos.set(px, heightAt(px, pz), pz); P.obj.position.copy(P.pos);
  P.heading = num(p.heading, P.heading); P.bleed = num(p.bleed, 0);
  // no waking up in the snow this time
  P.wakeT = 0; P.lock = 0; for (const o of P.anim.ones) o.active = false;
  // the car
  const c = (s.car ?? {}) as Record<string, unknown>;
  const cx = num(c.x, car.pos.x), cz = num(c.z, car.pos.z);
  car.pos.set(cx, heightAt(cx, cz), cz); car.heading = num(c.heading, car.heading); car.hp = num(c.hp, car.hp); car.fuel = num(c.fuel, car.fuel);
  unpackGrid(car.trunk, c.trunk);
  // trees cut down
  for (const i of Array.isArray(s.felled) ? s.felled : []) { const t = typeof i === 'number' ? trees[i] : undefined; if (t && t.alive) felled(t); }
  for (const d of [...downed]) { if (!d.prop) G.scene.remove(d.obj); }
  downed.length = 0;
  for (const it of arr(s.downed)) {
    const [x, z, dir, hp, sc, dead] = it.map((v) => num(v, 0));
    placeDowned(x, z, dir, sc || 1, dead === 1, Math.max(1, Math.round(hp || 2)), num(it[6], 0) === 1);
  }
  // logs: on the ground where they lay, or on the roof rack
  for (const l of logs) l.obj.removeFromParent();
  logs.length = 0; car.logs.length = 0;
  for (const it of arr(s.logs)) {
    const [x, y, z, rx, ry, rz, st] = it.map((v) => num(v, 0));
    const l = spawnLog(x, z, ry);
    if (st === 1 && car.logs.length < BED_LOGS) { l.state = 'car'; car.logs.push(l); continue; }
    l.obj.position.y = Math.max(y, heightAt(x, z));
    l.obj.rotation.set(rx, ry, rz, 'YZX');
    l.cuts = Math.max(0, Math.round(num(it[7], 0)));
    wakeLog(l);
  }
  layoutLogs();
  // things lying on the ground
  for (const pk of [...pickups]) removePickup(pk);
  for (const it of arr(s.picks)) {
    const [id, n, x, z, dur] = it;
    if (typeof id !== 'string' || !ITEMS[id]) continue;
    spawnPickup(id, Math.max(1, num(n, 1)), num(x, 0), num(z, 0), num(dur, -1) >= 0 ? (dur as number) : undefined);
  }
  // after the ground is restored, so overflow from an old wide inventory is not wiped
  applyCarry();
  syncPack();
  if (G.held === 'rifle' && !G.inv.count('rifle')) setHeld(G.inv.count('axe') ? 'axe' : 'none');
  else if (G.held === 'bow' && !G.inv.count('bow')) setHeld('none');
  else if (G.held === 'axe' && !G.inv.count('axe')) setHeld('none');
  // crates already searched
  const conts = (s.conts && typeof s.conts === 'object' ? s.conts : {}) as Record<string, unknown>;
  for (const ct of containers) { const k = contKey(ct); if (k in conts) { unpackGrid(ct.grid, conts[k]); ct.looted = true; } }
  // what the player made
  for (const it of arr(s.fires)) {
    const f = spawnFire(num(it[0], 0), num(it[1], 0), false, num(it[3], 0));
    let fuel = Math.max(0, num(it[2], 1));
    if (legacyFire && fuel > 6) fuel = fuel * 50 / 3600;
    f.fuel = fuel;
  }
  cookLoad(s.cook);
  for (const it of arr(s.shelters)) spawnShelter(num(it[0], 0), num(it[1], 0), num(it[2], 0));
  for (const it of arr(s.snares)) { const sn = spawnSnare(num(it[0], 0), num(it[1], 0)); sn.timer = it[3] ? 0 : num(it[2], 90); }
  shackLoad(s.shacks);
  // raiders already dealt with, models already picked up
  deadNames.clear();
  for (const n of Array.isArray(s.dead) ? s.dead : []) if (typeof n === 'string') deadNames.add(n);
  for (const r of [...raiders]) { const e = entOf(r); if (e && e.k === 'enemy' && deadNames.has(e.name)) removeRaider(r); }
  for (const id of Array.isArray(s.taken) ? s.taken : []) {
    if (typeof id !== 'string') continue;
    takenPlaces.add(id);
    const pr = props.find((x) => placeKey(x.place) === id || x.place.id === id); if (pr) { pr.taken = true; removeProp(pr); }
  }
  return true;
}
