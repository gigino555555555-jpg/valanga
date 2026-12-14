// Huts the player builds from logs. Gather 5 logs in one spot, choose where the hut will stand (it follows
// you, R turns it), then hammer it up: each blow raises the walls a little. A finished hut keeps out the
// wind, and keeps you warmer with a fire burning near it. It can be taken down again with the hammer:
// three logs come back whole, the broken ones give some sticks.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, notify } from './state';
import { heightAt, floors, waterDepth, onRiver, liftAt } from './terrain';
import { buildings, Building, boxMesh, cloneHide, setCutaway, trees, gableRoof } from './world';
import { addBox, Box, query, Col } from './collide';
import { logs, Log, spawnLog, fires, spawnPickup, makeHammerMesh, pickups } from './entities';
import { propModels, findBone } from './models';
import { pbr, addSnowCover } from './materials';
import { clearUnder, restoreUnder, Under } from './spawns';
import { refreshSnowArea } from './snowlayer';
import { launchLog, wakeLog } from './physics';
import { P, tesana } from './player';
import { sfx } from './audio';
import { take } from './input';
import { car } from './vehicle';

// ---------------------------------------------------------------- the hut itself
const W = 3.4, D = 2.8; // inside, between the wall axes (x across the door, z front to back)
const DL = 0.3, ROWS = 7, STEP = DL * 0.92, OVER = 0.3; // log thickness, rows, row spacing, corner overhang
const H = 0.17 + ROWS * STEP + 0.05; // eaves height
const DOOR = 0.5, DOOR_TOP = 1.8; // half width of the door, its height
export const HUT_LOGS = 5, HUT_BACK = 3, BLOWS = 14, UNBLOWS = 7;

export interface Hut { x: number; z: number; q: number; p: number; done: boolean; b: Building; rows: THREE.Mesh[]; roof: THREE.Group; inner: THREE.Group; cols: Box[]; floor: (typeof floors)[number]; under: Under; hw: number; hd: number }
export const huts: Hut[] = [];

let M: { log: THREE.Material; roof: THREE.Material; plank: THREE.Material; stone: THREE.Material; fabric: THREE.Material } | null = null;
function mats() {
  if (M) return M;
  const lm = propModels.logwall?.mat;
  let log: THREE.Material;
  if (lm) { const m = lm.clone(); m.metalness = 0; m.roughness = 1; log = addSnowCover(m, 0.45); }
  else log = addSnowCover(pbr('bark014', 1, { tint: 0x9a8a70 }).clone(), 0.45);
  M = {
    log,
    roof: addSnowCover(pbr('planks025c', 0.5, { tint: 0x6e5e4c, metal: 0 }).clone(), 0.95),
    plank: pbr('planks025c', 0.5, { tint: 0xffffff, metal: 0 }),
    stone: addSnowCover(pbr('rock022', 1.0, { tint: 0x9a9690 }), 0.5),
    fabric: new THREE.MeshStandardMaterial({ color: 0x6a5a40, roughness: 1 }),
  };
  return M;
}
/** one log of the wall, `len` long along local x, centred at (cx, y, cz); along z when `alongZ` */
function logGeo(len: number, cx: number, y: number, cz: number, alongZ: boolean, seed: number) {
  const src = propModels.logwall?.geo;
  let g: THREE.BufferGeometry;
  if (src) g = src.clone();
  else { g = new THREE.CylinderGeometry(0.5, 0.5, 1, 9); g.rotateZ(Math.PI / 2); }
  g.scale(len, DL * (0.95 + (seed % 3) * 0.04), DL);
  g.rotateX((seed * 1.7) % 6.28); // each log turned a little differently, so the bark does not repeat
  if (alongZ) g.rotateY(Math.PI / 2);
  g.translate(cx, y, cz);
  return g;
}
function rowGeos(i: number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const yX = 0.17 + DL / 2 + i * STEP, yZ = yX + STEP * 0.5;
  const lx = W + OVER * 2, lz = D + OVER * 2;
  // back wall and the two sides are whole; a small slit window in the left side on the fourth row
  out.push(logGeo(lx, 0, yX, -D / 2, false, i * 4 + 1));
  if (i === 3) { const a = -D / 2 - OVER, b = D / 2 + OVER; out.push(logGeo(-0.35 - a, -W / 2, yZ, (a - 0.35) / 2, true, i * 4 + 2)); out.push(logGeo(b - 0.35, -W / 2, yZ, (b + 0.35) / 2, true, i * 4 + 5)); }
  else out.push(logGeo(lz, -W / 2, yZ, 0, true, i * 4 + 2));
  out.push(logGeo(lz, W / 2, yZ, 0, true, i * 4 + 3));
  // the front has the door: under its top the log is split in two
  if (yX - DL / 2 < DOOR_TOP) {
    const a = -W / 2 - OVER, b = W / 2 + OVER;
    out.push(logGeo(-DOOR - a, (a - DOOR) / 2, yX, D / 2, false, i * 4 + 4));
    out.push(logGeo(b - DOOR, (b + DOOR) / 2, yX, D / 2, false, i * 4 + 6));
  } else out.push(logGeo(lx, 0, yX, D / 2, false, i * 4 + 4));
  return out;
}

/** build a hut centred on (x, z), turned by q quarter turns, raised to p (0 just the floor, 1 finished) */
export function buildHut(x: number, z: number, q: number, p: number): Hut {
  const m = mats();
  q = ((Math.round(q) % 4) + 4) % 4;
  const ang = q * Math.PI / 2, ca = Math.round(Math.cos(ang)), sa = Math.round(Math.sin(ang));
  const toW = (lx: number, lz: number) => ({ x: x + lx * ca + lz * sa, z: z - lx * sa + lz * ca });
  const hw = (q % 2 ? D : W) / 2, hd = (q % 2 ? W : D) / 2;
  let hi = -1e9, lo = 1e9;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const h = heightAt(x - hw - 0.4 + (hw * 2 + 0.8) * i / 4, z - hd - 0.4 + (hd * 2 + 0.8) * j / 4); hi = Math.max(hi, h); lo = Math.min(lo, h); }
  const g = new THREE.Group(); g.position.set(x, hi + 0.1, z); g.rotation.y = ang; G.scene.add(g);
  const b: Building = { name: 'hut', group: g, minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, hideMats: [], inside: false, windows: [], shelter: 0.55, lights: [] };
  const o0 = g.position;
  const logUp = cloneHide(m.log, b);
  // footing and floor
  const foot = hi - lo + 0.45;
  boxMesh(W + 0.45, foot, D + 0.45, m.stone, 0, -foot / 2 + 0.02, 0, g, o0);
  boxMesh(W + 0.2, 0.2, D + 0.2, m.plank, 0, 0.07, 0, g, o0);
  // wall rows: the top ones open up with the roof when you are inside
  const rows: THREE.Mesh[] = [];
  for (let i = 0; i < ROWS; i++) {
    const geo = mergeGeometries(rowGeos(i), false);
    const mesh = new THREE.Mesh(geo ?? new THREE.BufferGeometry(), i >= 4 ? logUp : m.log);
    mesh.castShadow = true; mesh.receiveShadow = true;
    g.add(mesh); rows.push(mesh);
  }
  // roof: plank slopes, the gable ends of short logs
  const roof = new THREE.Group(); g.add(roof);
  const before = g.children.length;
  const roofHide = cloneHide(m.roof, b);
  gableRoof(b, W + 0.35, D + 0.4, H, 0.55, roofHide, roofHide, o0);
  for (const c of g.children.slice(before)) roof.add(c);
  // inside: a log bench along the back wall and a mat of hides
  const inner = new THREE.Group(); g.add(inner);
  {
    const bench = new THREE.Mesh(logGeo(1.6, 0.5, 0.42, -D / 2 + 0.45, false, 9), m.log); bench.castShadow = true; inner.add(bench);
    for (const sx of [-0.15, 1.15]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.3, 8), m.log); st.position.set(sx, 0.3, -D / 2 + 0.45); inner.add(st); }
    boxMesh(1.0, 0.05, 1.7, m.fabric, -W / 2 + 0.75, 0.2, -0.1, inner, o0);
  }
  g.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  // the walls block (the door stays open)
  const cols: Box[] = [];
  const rect = (lx: number, lz: number, w: number, d: number) => { const c = toW(lx, lz); cols.push(addBox(c.x, c.z, q % 2 ? d : w, q % 2 ? w : d)); };
  rect(0, -D / 2, W + 0.6, 0.36);
  rect(-W / 2, 0, 0.36, D + 0.6); rect(W / 2, 0, 0.36, D + 0.6);
  const fl = (W / 2 + 0.3 - DOOR);
  rect(-DOOR - fl / 2, D / 2, fl, 0.36); rect(DOOR + fl / 2, D / 2, fl, 0.36);
  const floor = { minX: b.minX + 0.15, maxX: b.maxX - 0.15, minZ: b.minZ + 0.15, maxZ: b.maxZ - 0.15, y: o0.y + 0.17 };
  floors.push(floor);
  // things lying where the floor now is end up on the boards
  for (const pk of pickups) if (pk.pos.x > b.minX - 0.3 && pk.pos.x < b.maxX + 0.3 && pk.pos.z > b.minZ - 0.3 && pk.pos.z < b.maxZ + 0.3) { pk.obj.position.y = floor.y; pk.glow.position.y = floor.y + 0.3; }
  const under = clearUnder(b.minX - 0.4, b.maxX + 0.4, b.minZ - 0.4, b.maxZ + 0.4);
  refreshSnowArea(b.minX - 1.5, b.minZ - 1.5, b.maxX + 1.5, b.maxZ + 1.5);
  const h: Hut = { x, z, q, p: 0, done: false, b, rows, roof, inner, cols, floor, under, hw, hd };
  huts.push(h);
  setProgress(h, p);
  return h;
}
/** how far up the hut is: the rows of logs, then the roof, then it is finished and keeps out the wind */
export function setProgress(h: Hut, p: number) {
  h.p = Math.max(0, Math.min(1, p));
  const k = h.p * (ROWS + 2);
  h.rows.forEach((r, i) => { r.visible = k >= i + 1 - 0.001; });
  h.roof.visible = k >= ROWS + 1 - 0.001;
  h.inner.visible = h.p >= 0.5;
  const done = h.p >= 0.999;
  if (done !== h.done) {
    h.done = done;
    if (done) { if (!buildings.includes(h.b)) buildings.push(h.b); }
    else { setCutaway(h.b, false); const i = buildings.indexOf(h.b); if (i >= 0) buildings.splice(i, 1); }
  }
}
export function removeHut(h: Hut) {
  setCutaway(h.b, false);
  h.b.group.removeFromParent();
  for (const c of h.cols) c.active = false;
  const i = buildings.indexOf(h.b); if (i >= 0) buildings.splice(i, 1);
  const f = floors.indexOf(h.floor); if (f >= 0) floors.splice(f, 1);
  restoreUnder(h.under);
  refreshSnowArea(h.b.minX - 1.5, h.b.minZ - 1.5, h.b.maxX + 1.5, h.b.maxZ + 1.5);
  const k = huts.indexOf(h); if (k >= 0) huts.splice(k, 1);
}
/** a lit fire close to this hut (by the door or along a wall) */
export function hutFire(bb: object) {
  const b = bb as Partial<Building>;
  if (b.minX === undefined || b.maxX === undefined || b.minZ === undefined || b.maxZ === undefined) return false;
  const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
  return fires.some((f) => f.fuel > 0 && Math.hypot(f.pos.x - cx, f.pos.z - cz) < 5.5);
}
export function hutDist(h: Hut, x: number, z: number) {
  const dx = Math.max(0, Math.abs(x - h.x) - h.hw), dz = Math.max(0, Math.abs(z - h.z) - h.hd);
  return Math.hypot(dx, dz);
}

// ---------------------------------------------------------------- logs gathered in one spot
/** the logs lying together near the player: the biggest group within 4 m of one another */
export function findPile(r = 6) {
  const near = logs.filter((l) => l.state === 'ground' && Math.hypot(l.pos.x - P.pos.x, l.pos.z - P.pos.z) < r);
  let best: Log[] = [];
  for (const c of near) {
    const grp = logs.filter((l) => l.state === 'ground' && Math.hypot(l.pos.x - c.pos.x, l.pos.z - c.pos.z) < 4);
    if (grp.length > best.length) best = grp;
  }
  if (!best.length) return null;
  const cx = best.reduce((a, l) => a + l.pos.x, 0) / best.length, cz = best.reduce((a, l) => a + l.pos.z, 0) / best.length;
  best.sort((a, b) => Math.hypot(a.pos.x - cx, a.pos.z - cz) - Math.hypot(b.pos.x - cx, b.pos.z - cz));
  return { logs: best, x: cx, z: cz };
}

// ---------------------------------------------------------------- choosing the spot
let placing: { q: number; px: number; pz: number; ghost: THREE.Group; mat: THREE.MeshBasicMaterial; line: THREE.LineBasicMaterial; why: string; x: number; z: number } | null = null;
let work: { h: Hut; dir: 1 | -1; t: number; hit: number } | null = null;
let confirmT = 0;
const _cols: Col[] = [];

function siteProblem(x: number, z: number, q: number, px: number, pz: number) {
  const hw = (q % 2 ? D : W) / 2 + OVER, hd = (q % 2 ? W : D) / 2 + OVER;
  if (Math.hypot(x - px, z - pz) > 14) return 'Troppo lontano dai tronchi';
  let hi = -1e9, lo = 1e9;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    const sx = x - hw + hw * 2 * i / 4, sz = z - hd + hd * 2 * j / 4;
    const h = heightAt(sx, sz); hi = Math.max(hi, h); lo = Math.min(lo, h);
    if (waterDepth(sx, sz) > 0.03 || onRiver(sx, sz)) return 'Non si può costruire sull\'acqua o sul ghiaccio';
    if (liftAt(sx, sz) > 0.6) return 'Sulla roccia non si può costruire';
  }
  if (hi - lo > 1.1) return 'Il terreno è troppo in pendenza';
  for (const t of trees) if (t.alive && Math.abs(t.x - x) < hw + 0.3 && Math.abs(t.z - z) < hd + 0.3) return 'Ci sono alberi in mezzo';
  for (const c of query(x, z, Math.max(hw, hd) + 1, _cols)) {
    if (c.kind === 'c') { if (c.tag === 'tree') continue; const dx = Math.max(0, Math.abs(c.x - x) - hw), dz = Math.max(0, Math.abs(c.z - z) - hd); if (Math.hypot(dx, dz) < c.r) return c.tag === 'rock' ? 'Ci sono rocce in mezzo' : 'C\'è qualcosa in mezzo'; }
    else if (c.minX < x + hw && c.maxX > x - hw && c.minZ < z + hd && c.maxZ > z - hd) return 'C\'è una costruzione in mezzo';
  }
  for (const b of buildings) if (b.minX < x + hw + 0.5 && b.maxX > x - hw - 0.5 && b.minZ < z + hd + 0.5 && b.maxZ > z - hd - 0.5) return 'C\'è una costruzione in mezzo';
  for (const h of huts) if (Math.abs(h.x - x) < h.hw + hw + 0.5 && Math.abs(h.z - z) < h.hd + hd + 0.5) return 'C\'è una costruzione in mezzo';
  if (Math.abs(car.pos.x - x) < hw + 2 && Math.abs(car.pos.z - z) < hd + 2) return 'Il fuoristrada è in mezzo';
  return '';
}
function makeGhost() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0x7ad89a, transparent: true, opacity: 0.22, depthWrite: false, fog: false });
  const line = new THREE.LineBasicMaterial({ color: 0x9af0b8, transparent: true, opacity: 0.9, fog: false });
  const box = new THREE.BoxGeometry(W + OVER * 2, H + 0.9, D + OVER * 2); box.translate(0, (H + 0.9) / 2, 0);
  g.add(new THREE.Mesh(box, mat));
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(box), line));
  // an arrow on the ground where the door will be
  const sh = new THREE.Shape(); sh.moveTo(-0.45, 0); sh.lineTo(0.45, 0); sh.lineTo(0, 0.7); sh.closePath();
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat.clone()); (arrow.material as THREE.MeshBasicMaterial).opacity = 0.7; (arrow.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide;
  arrow.rotation.x = -Math.PI / 2; arrow.position.set(0, 0.08, D / 2 + OVER + 0.25); g.add(arrow);
  g.renderOrder = 5;
  G.scene.add(g);
  return { g, mat, line };
}
export function startHutPlacing() {
  if (!G.inv.count('hammer')) { notify('Ti serve un martello: crealo con pietra, rametti e un pezzo di corda.', 'bad'); return false; }
  const pile = findPile(7);
  if (!pile || pile.logs.length < HUT_LOGS) { notify(`Raggruppa ${HUT_LOGS} tronchi nello stesso punto.`, 'bad'); return false; }
  if (P.carrying || P.inCar || G.insideB) return false;
  const gh = makeGhost();
  const q = ((Math.round((P.heading + Math.PI) / (Math.PI / 2)) % 4) + 4) % 4; // the door looks back at you
  placing = { q, px: pile.x, pz: pile.z, ghost: gh.g, mat: gh.mat, line: gh.line, why: '', x: P.pos.x, z: P.pos.z };
  notify('Scegli dove costruire la baracca: cammina per spostarla, R per girarla, E per confermare.', 'info');
  return true;
}
function stopPlacing() { if (!placing) return; placing.ghost.removeFromParent(); placing = null; }

// ---------------------------------------------------------------- hammering
let hammerObj: THREE.Object3D | null = null;
function handHammer(on: boolean) {
  if (!hammerObj && P.model) {
    const rh = findBone(P.model, 'RightHand');
    if (rh) {
      const inv = 1 / (rh.getWorldScale(new THREE.Vector3()).x || 1);
      hammerObj = makeHammerMesh();
      hammerObj.scale.setScalar(inv); hammerObj.position.set(0, 0.06 * inv, 0.02 * inv); hammerObj.rotation.set(0, 0, Math.PI / 2);
      rh.add(hammerObj);
    }
  }
  if (hammerObj) hammerObj.visible = on;
  if (P.axe) P.axe.visible = !on && G.held === 'axe';
  if (P.rifle) P.rifle.visible = !on && G.held === 'rifle';
  if (P.bow) P.bow.visible = !on && G.held === 'bow';
  if (P.arrow) P.arrow.visible = !on && G.held === 'bow' && G.inv.count('arrow') > 0;
}
function startWork(h: Hut, dir: 1 | -1) {
  if (!G.inv.count('hammer')) { notify('Ti serve un martello: crealo con pietra, rametti e un pezzo di corda.', 'bad'); return; }
  if (G.torchLit) { G.torchLit = false; if (P.torch) P.torch.visible = false; }
  work = { h, dir, t: 0.15, hit: -1 };
  if (dir < 0 && h.done) setProgress(h, 0.999 - 1e-6); // no longer a shelter while it comes down
  handHammer(true);
}
function stopWork(msg?: string) {
  if (!work) return;
  work = null; P.lock = 0;
  handHammer(false);
  if (msg) notify(msg, 'info');
}
function blow() {
  if (!work) return;
  const h = work.h;
  sfx.chop(); sfx.thump();
  P.noise = 0.6;
  // chips of wood and a puff of snow off the wall facing you
  const cx = THREE.MathUtils.clamp(P.pos.x, h.x - h.hw, h.x + h.hw), cz = THREE.MathUtils.clamp(P.pos.z, h.z - h.hd, h.z + h.hd);
  const y = h.b.group.position.y + 0.4 + Math.min(1.6, h.p * 2);
  for (let i = 0; i < 7; i++) G.smoke.emit({ x: cx, y, z: cz, vx: (Math.random() - 0.5) * 2.4, vy: 0.5 + Math.random() * 2, vz: (Math.random() - 0.5) * 2.4, grav: 8, max: 0.6, s0: 0.06, s1: 0.03, r: 0.75, g: 0.6, b: 0.4, a: 1, drag: 0.5 });
  G.smoke.emit({ x: cx, y: y + 0.3, z: cz, vy: 0.4, max: 1.2, s0: 0.3, s1: 1.0, r: 0.95, g: 0.97, b: 1, a: 0.35, drag: 0.8 });
  setProgress(h, h.p + work.dir / (work.dir > 0 ? BLOWS : UNBLOWS));
  G.stats.stamina = Math.max(0, G.stats.stamina - 2.2);
  if (work.dir > 0 && h.done) {
    stopWork();
    sfx.craft();
    notify('Baracca finita! Dentro il vento non ti raggiunge; un fuoco acceso vicino ti scalda di più.', 'good');
    if (!G.flags.hut) { G.flags.hut = true; G.flags.shelter = true; tesana.gameplay.checkpoint({ levelId: 'valle' }); }
  } else if (work.dir < 0 && h.p <= 0.001) {
    stopWork();
    takeDown(h);
  }
}
/** the hut comes down: some logs come back whole, the broken ones give sticks */
function takeDown(h: Hut) {
  const ang = h.q * Math.PI / 2, fx = Math.sin(ang), fz = Math.cos(ang), half = h.q % 2 ? h.hw : h.hd;
  for (let i = 0; i < HUT_BACK; i++) {
    const sx = Math.cos(ang) * (i - 1) * 0.8, sz = -Math.sin(ang) * (i - 1) * 0.8;
    const x = h.x + fx * (half + 1.6) + sx, z = h.z + fz * (half + 1.6) + sz;
    const l = spawnLog(x, z, ang); // lying across, in front of the door
    l.obj.position.y += 0.6 + i * 0.25;
    l.obj.rotation.set(0, ang, 0, 'YZX');
    launchLog(l, fx * 0.4, 0.2, fz * 0.4);
  }
  const sticks = (HUT_LOGS - HUT_BACK) * 2;
  spawnPickup('stick', sticks, h.x + fx * (half + 0.7) - Math.cos(ang) * 1.9, h.z + fz * (half + 0.7) + Math.sin(ang) * 1.9);
  removeHut(h);
  sfx.thump();
  notify(`Baracca smontata: recuperi ${HUT_BACK} tronchi e ${sticks} rametti.`, 'good');
}

// ---------------------------------------------------------------- what the player can do here
export function buildBusy() { return !!placing || !!work; }
/** Esc while choosing a spot or hammering */
export function cancelBuild() {
  if (placing) { stopPlacing(); notify('Costruzione annullata.', 'info'); }
  if (work) stopWork();
}
/** E: hammer an unfinished hut you stand by */
export function buildPrimary(score: (x: number, z: number) => number): { label: string; d: number; run: () => void } | null {
  let best: Hut | null = null, bd = 2.2;
  for (const h of huts) { if (h.done) continue; const d = hutDist(h, P.pos.x, P.pos.z); if (d < bd) { bd = d; best = h; } }
  if (!best) return null;
  const h = best;
  const has = G.inv.count('hammer') > 0;
  return { label: has ? `Martella la baracca (${Math.round(h.p * 100)}%)` : 'Baracca da finire — serve un martello', d: score(h.x, h.z) - 1.5, run: () => startWork(h, 1) };
}
/** B: build from the logs gathered here, or take a hut down */
export function buildSecondary(): { label: string; run: () => void; hint?: string } | null {
  if (P.carrying || P.inCar) return null;
  // a hut next to you (or around you): take it down
  for (const h of huts) {
    if (hutDist(h, P.pos.x, P.pos.z) > 1.6) continue;
    if (!G.inv.count('hammer')) return { label: 'Smonta la baracca — serve un martello', run: () => notify('Per smontarla ti serve un martello.', 'bad') };
    return {
      label: confirmT > 0 ? 'Premi ancora per smontarla' : 'Smonta la baracca',
      run: () => {
        if (confirmT <= 0) { confirmT = 4; notify(`Premi ancora B per smontare la baracca: recuperi ${HUT_BACK} tronchi e ${(HUT_LOGS - HUT_BACK) * 2} rametti.`, 'info'); return; }
        confirmT = 0; startWork(h, -1);
      },
    };
  }
  const pile = findPile(4.5);
  if (!pile) return null;
  const n = pile.logs.length;
  if (n >= HUT_LOGS) {
    if (G.insideB) return null;
    if (!G.inv.count('hammer')) return { label: `Costruisci una baracca (${HUT_LOGS} tronchi) — serve un martello`, run: () => notify('Crea un martello nel crafting: 1 pietra, 2 rametti e 1 pezzo di corda.', 'bad') };
    return { label: `Costruisci una baracca (${HUT_LOGS} tronchi)`, run: () => { startHutPlacing(); } };
  }
  if (n >= 2) return { label: '', run: () => {}, hint: `Tronchi raggruppati: ${n}/${HUT_LOGS} per una baracca` };
  return null;
}
/** while choosing the spot or hammering, this drives the player; returns the prompts to show */
export function updateBuild(dt: number, mv: { x: number; y: number }) {
  confirmT = Math.max(0, confirmT - dt);
  if (placing) {
    const pl = placing;
    if (take('rotate')) { pl.q = (pl.q + 1) % 4; sfx.click(); }
    // the hut sits a few steps in front of you
    // its near wall about a step from you, whichever way it is turned
    const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
    const ex = (pl.q % 2 ? D : W) / 2 + OVER, ez = (pl.q % 2 ? W : D) / 2 + OVER;
    const dist = Math.min(ex / Math.max(Math.abs(fx), 1e-3), ez / Math.max(Math.abs(fz), 1e-3)) + 0.8;
    const tx = P.pos.x + fx * dist, tz = P.pos.z + fz * dist;
    pl.x += (tx - pl.x) * Math.min(1, dt * 10); pl.z += (tz - pl.z) * Math.min(1, dt * 10);
    const hw = (pl.q % 2 ? D : W) / 2 + OVER, hd = (pl.q % 2 ? W : D) / 2 + OVER;
    let hi = -1e9;
    for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) hi = Math.max(hi, heightAt(pl.x - hw + hw * i, pl.z - hd + hd * j));
    pl.ghost.position.set(pl.x, hi + 0.1, pl.z);
    pl.ghost.rotation.y = pl.q * Math.PI / 2;
    pl.why = siteProblem(pl.x, pl.z, pl.q, pl.px, pl.pz);
    const ok = !pl.why;
    pl.mat.color.set(ok ? 0x7ad89a : 0xe0604a); pl.line.color.set(ok ? 0x9af0b8 : 0xff8a70);
    (pl.ghost.children[2] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material.color.set(ok ? 0x9af0b8 : 0xff8a70);
    const e1 = take('interact'), e2 = take('attack');
    if (e1 || e2) {
      if (!ok) { notify(pl.why, 'bad'); sfx.click(); }
      else {
        const pile = findPile(16);
        const use = pile ? pile.logs.filter((l) => Math.hypot(l.pos.x - pl.px, l.pos.z - pl.pz) < 6).slice(0, HUT_LOGS) : [];
        if (use.length < HUT_LOGS) { stopPlacing(); notify('I tronchi non sono più tutti lì.', 'bad'); return { prompt: '', prompt2: '' }; }
        for (const l of use) {
          G.smoke.emit({ x: l.pos.x, y: l.pos.y + 0.2, z: l.pos.z, vy: 0.6, max: 1.4, s0: 0.5, s1: 1.6, r: 0.95, g: 0.97, b: 1, a: 0.4, drag: 0.8 });
          l.obj.removeFromParent(); const i = logs.indexOf(l); if (i >= 0) logs.splice(i, 1);
        }
        for (const l of logs) if (l.state === 'ground' && Math.hypot(l.pos.x - pl.x, l.pos.z - pl.z) < 5) wakeLog(l);
        const x = pl.x, z = pl.z, q = pl.q;
        stopPlacing();
        const h = buildHut(x, z, q, 0);
        sfx.thump();
        // turn toward the site and start hammering straight away
        P.heading = Math.atan2(h.x - P.pos.x, h.z - P.pos.z);
        startWork(h, 1);
        notify('Martella per alzare le pareti. Se ti muovi ti fermi: premi E vicino al cantiere per riprendere.', 'info');
      }
    }
    return { prompt: ok ? 'Costruisci qui' : pl.why, prompt2: 'R gira la baracca · cammina per spostarla · Esc annulla' };
  }
  if (work) {
    const w = work, h = w.h;
    take('attack');
    if (take('interact')) { stopWork(w.dir > 0 ? 'Ti fermi. Premi E vicino al cantiere per riprendere.' : 'Ti fermi.'); return null; }
    if (Math.hypot(mv.x, mv.y) > 0.25 || P.carrying || P.inCar || G.uiOpen || hutDist(h, P.pos.x, P.pos.z) > 3 || !huts.includes(h)) { stopWork(); return null; }
    if (G.stats.stamina < 4) { stopWork('Sei troppo stanco: riposa un attimo e riprendi.'); return null; }
    // face the wall and swing
    const cx = THREE.MathUtils.clamp(P.pos.x, h.x - h.hw, h.x + h.hw), cz = THREE.MathUtils.clamp(P.pos.z, h.z - h.hd, h.z + h.hd);
    if (Math.hypot(cx - P.pos.x, cz - P.pos.z) > 0.2) P.heading = Math.atan2(cx - P.pos.x, cz - P.pos.z);
    P.speed = 0; P.lock = 0.2;
    w.t -= dt;
    if (w.t <= 0) { w.t = 0.68; P.anim.oneShot('Chop', 0.1, 1.55); w.hit = 0.36; }
    if (w.hit > 0) { w.hit -= dt; if (w.hit <= 0) blow(); }
    const pct = Math.round(h.p * 100);
    return { prompt: w.dir > 0 ? `Martelli la baracca… ${pct}%` : `Smonti la baracca… ${100 - pct}%`, prompt2: 'E o un passo per fermarti' };
  }
  return null;
}
