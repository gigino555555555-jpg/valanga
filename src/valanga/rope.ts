// A rope the player already carries. Particles hang, stretch and catch on standing trees;
// the hook is a heavy constraint, so the log is hauled through the same solve — not slid by hand.
import * as THREE from 'three';
import { P } from './player';
import { G, notify } from './state';
import { logs, containers, Log, type Container } from './entities';
import { query, resolve, moveCircle, type Col } from './collide';
import { surfaceY } from './snowlayer';
import { snowThick, heightAt, floorAt, waterSurface, waterDepth } from './terrain';
import { holdLog } from './physics';
import { ripple, splash, getWaveHeightAt } from './water';
import { cargoScale } from './leveldata';
import { inp } from './input';
import { sfx } from './audio';
import { rampClosed } from './ramp';

const SEG = 0.34;
const MIN_L = 3.3;
const MAX_L = 14;
const MAX_N = 46;
type Node = { x: number; y: number; z: number; ox: number; oy: number; oz: number };

export const rope = { on: false, tension: 0, len: MIN_L, snag: false };
const haul = { vy: 0, pv: 0, rv: 0 };
function resetHaul() { haul.vy = haul.pv = haul.rv = 0; }
/** lift and rock from four samples. Density 0.65 is wet wood, 0.4 an empty crate. */
function stepBuoy(cx: number, cy: number, cz: number, yaw: number, pitch: number, roll: number, samples: ReadonlyArray<readonly [number, number]>, halfH: number, density: number, log: boolean, dt: number) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  let lift = 0, pAcc = 0, rAcc = 0, n = 0;
  for (const [a, b] of samples) {
    const x = log ? cx + cos * a + sin * b : cx + a * cos + b * sin;
    const z = log ? cz - sin * a + cos * b : cz - a * sin + b * cos;
    const y = log ? cy + a * Math.sin(pitch) + b * Math.sin(roll) : cy + halfH + a * Math.sin(roll) + b * Math.sin(pitch);
    const ws = waterSurface(x, z);
    if (ws < -1e8) continue;
    n++;
    const wy = ws + getWaveHeightAt(x, z);
    const sub = Math.max(0, Math.min(1, (wy - (y - halfH)) / (halfH * 2)));
    const share = (sub / density) * 9.8 / samples.length;
    lift += share;
    if (log) { pAcc += share * a * 0.55; rAcc += share * b * 5.5; }
    else { pAcc += share * b * 1.6; rAcc += share * a * 1.6; }
  }
  if (!n) return false;
  haul.vy += (-9.8 + lift) * dt;
  haul.vy *= Math.exp(-1.05 * dt);
  haul.pv = Math.max(-1.2, Math.min(1.2, haul.pv + pAcc * dt)) * Math.exp(-1.5 * dt);
  haul.rv = Math.max(-1.2, Math.min(1.2, haul.rv + rAcc * dt)) * Math.exp(-1.5 * dt);
  return true;
}
let hooked: Log | null = null;
let hookedCrate: Container | null = null;
let end = 1;
let nodes: Node[] = [];
let snagCool = 0;
let snowAcc = 0;
let mesh: THREE.Mesh | null = null;
let hookM: THREE.Group | null = null;
const cols: Col[] = [];
const _p = { x: 0, z: 0 };

function hand(): Node {
  const h = P.heading;
  return { x: P.pos.x + Math.cos(h) * 0.32, y: P.pos.y + 1.02, z: P.pos.z - Math.sin(h) * 0.32, ox: 0, oy: 0, oz: 0 };
}
function cargoPos() {
  return (hooked?.obj ?? hookedCrate!.obj).position;
}
function hookAt(l?: Log): Node {
  if (!l && hookedCrate) {
    const p = hookedCrate.obj.position;
    return { x: p.x, y: p.y + 0.42, z: p.z, ox: 0, oy: 0, oz: 0 };
  }
  const log = l ?? hooked!;
  const yaw = log.obj.rotation.y, ax = Math.cos(yaw), az = -Math.sin(yaw);
  const p = log.obj.position;
  return { x: p.x + ax * end * 1.12, y: p.y + 0.16, z: p.z + az * end * 1.12, ox: 0, oy: 0, oz: 0 };
}
function pin(n: Node, to: Node) { n.x = to.x; n.y = to.y; n.z = to.z; n.ox = to.x; n.oy = to.y; n.oz = to.z; }
function dist(a: Node, b: Node) { return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }

function ensureMesh() {
  if (mesh) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_N * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const idx: number[] = [];
  for (let i = 0; i < MAX_N - 1; i++) {
    const a = i * 4;
    for (let k = 0; k < 4; k++) {
      const a0 = a + k, a1 = a + ((k + 1) % 4), b0 = a + 4 + k, b1 = a + 4 + ((k + 1) % 4);
      idx.push(a0, b0, a1, a1, b0, b1);
    }
  }
  geo.setIndex(idx);
  geo.setDrawRange(0, 0);
  mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x6e5434, roughness: 0.92, metalness: 0.02 }));
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  G.scene.add(mesh);
  const metal = new THREE.MeshStandardMaterial({ color: 0x2c2e32, metalness: 0.75, roughness: 0.38 });
  hookM = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 5, 10, Math.PI * 1.55), metal);
  ring.rotation.y = Math.PI / 2;
  ring.rotation.z = -0.5;
  hookM.add(ring);
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 5), metal);
  shank.rotation.z = Math.PI / 2;
  shank.position.x = -0.06;
  hookM.add(shank);
  hookM.visible = false;
  G.scene.add(hookM);
}

function fitCount() {
  const want = Math.max(4, Math.min(MAX_N, Math.round(rope.len / SEG) + 1));
  const h = nodes[0], k = nodes[nodes.length - 1];
  while (nodes.length < want) {
    const a = nodes[nodes.length - 2], b = nodes[nodes.length - 1];
    nodes.splice(nodes.length - 1, 0, {
      x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2,
      ox: (a.ox + b.ox) / 2, oy: (a.oy + b.oy) / 2, oz: (a.oz + b.oz) / 2,
    });
  }
  while (nodes.length > want) nodes.splice(nodes.length - 2, 1);
  if (h) pin(nodes[0], h);
  if (k) pin(nodes[nodes.length - 1], k);
}

function spawnChain(a: Node, b: Node) {
  const n = Math.max(4, Math.min(MAX_N, Math.round(rope.len / SEG) + 1));
  nodes = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * 0.15, z = a.z + (b.z - a.z) * t;
    nodes.push({ x, y, z, ox: x, oy: y, oz: z });
  }
}

function snagR(c: Col) { return c.kind === 'c' ? c.r + 0.5 : 0; }

function nearbyTrees(): Col[] {
  if (nodes.length < 2) return [];
  const a0 = nodes[0], b0 = nodes[nodes.length - 1];
  query((a0.x + b0.x) / 2, (a0.z + b0.z) / 2, Math.min(18, rope.len + 2), cols);
  return cols.filter((c) => c.kind === 'c' && c.tag === 'tree' && c.active);
}

function collide(trees: Col[]) {
  let hit = 0;
  if (!trees.length) return 0;
  const last = nodes.length - 1;
  for (let i = 1; i < last; i++) {
    const n = nodes[i];
    for (const t of trees) {
      if (t.kind !== 'c') continue;
      const R = snagR(t);
      const dx = n.x - t.x, dz = n.z - t.z, d = Math.hypot(dx, dz);
      if (d >= R || d < 1e-4) continue;
      const k = R / d;
      n.x = t.x + dx * k; n.z = t.z + dz * k;
      const vx = n.x - n.ox, vz = n.z - n.oz;
      const tx = -dz / d, tz = dx / d;
      const slide = (vx * tx + vz * tz) * 0.28;
      n.ox = n.x - tx * slide; n.oz = n.z - tz * slide; n.oy = n.y;
      hit++;
    }
  }
  for (let s = 0; s < last; s++) {
    const a = nodes[s], b = nodes[s + 1];
    const abx = b.x - a.x, abz = b.z - a.z, len2 = abx * abx + abz * abz || 1e-8;
    for (const t of trees) {
      if (t.kind !== 'c') continue;
      const R = snagR(t);
      let u = ((t.x - a.x) * abx + (t.z - a.z) * abz) / len2;
      u = Math.max(0, Math.min(1, u));
      const cx = a.x + abx * u, cz = a.z + abz * u;
      const dx = cx - t.x, dz = cz - t.z, d = Math.hypot(dx, dz);
      if (d >= R || d < 1e-4) continue;
      const k = (R - d) / d;
      const m = u < 0.5 ? a : b;
      if (m === nodes[0] || m === nodes[last]) continue;
      m.x += dx * k; m.z += dz * k; m.ox = m.x; m.oz = m.z;
      hit++;
    }
  }
  return hit;
}

function evenOut() {
  const last = nodes.length - 1;
  if (last < 2) return;
  const mark: number[] = [0];
  let total = 0;
  for (let i = 0; i < last; i++) { total += dist(nodes[i], nodes[i + 1]); mark.push(total); }
  if (total < 0.4) return;
  const src = nodes.map((n) => ({ x: n.x, y: n.y, z: n.z, ox: n.ox, oy: n.oy, oz: n.oz }));
  for (let i = 1; i < last; i++) {
    const target = total * (i / last);
    let k = 1;
    while (k < last && mark[k] < target) k++;
    const span = mark[k] - mark[k - 1] || 1;
    const t = (target - mark[k - 1]) / span;
    const a = src[k - 1], b = src[k], n = nodes[i];
    n.x = a.x + (b.x - a.x) * t; n.y = a.y + (b.y - a.y) * t; n.z = a.z + (b.z - a.z) * t;
    n.ox = a.ox + (b.ox - a.ox) * t; n.oy = a.oy + (b.oy - a.oy) * t; n.oz = a.oz + (b.oz - a.oz) * t;
  }
}

function stick(n: Node) {
  const gy = surfaceY(n.x, n.z) + 0.04;
  if (n.y > gy + 0.02) return;
  n.y = gy;
  n.oy = gy;
  n.ox = n.x - (n.x - n.ox) * 0.2;
  n.oz = n.z - (n.z - n.oz) * 0.2;
}

function simulate(dt: number, reel: boolean) {
  const trees = nearbyTrees();
  const snow = snowThick(cargoPos().x, cargoPos().z);
  const follow = Math.min(1, P.speed / 0.85);
  const grip = Math.max(0.72, 1 - Math.min(snow, 0.5) * 0.4);
  const budget0 = dt * (reel ? 3 : follow * 3.4) * grip;
  let budget = budget0;
  let hits = 0;
  const SUB = 2;
  const h = dt / SUB;
  const last = nodes.length - 1;
  for (let s = 0; s < SUB; s++) {
    const hd = hand();
    for (let i = 1; i < last; i++) {
      const n = nodes[i];
      const vx = (n.x - n.ox) * 0.9, vy = (n.y - n.oy) * 0.72 - 7 * h * h, vz = (n.z - n.oz) * 0.9;
      n.ox = n.x; n.oy = n.y; n.oz = n.z;
      n.x += vx; n.y += vy; n.z += vz;
      stick(n);
    }
    const rest = rope.len / last;
    for (let it = 0; it < 6; it++) {
      pin(nodes[0], hd);
      pin(nodes[last], hookAt(hooked!));
      for (let i = 0; i < last; i++) {
        const a = nodes[i], b = nodes[i + 1];
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
        const d = Math.hypot(dx, dy, dz) || 1e-6;
        if (d <= rest) continue;
        const corr = (d - rest) / d;
        const aPin = i === 0, bPin = i + 1 === last;
        const yk = 0.15;
        if (!aPin && !bPin) {
          a.x += dx * corr * 0.5; a.y += dy * corr * 0.5 * yk; a.z += dz * corr * 0.5;
          b.x -= dx * corr * 0.5; b.y -= dy * corr * 0.5 * yk; b.z -= dz * corr * 0.5;
        } else if (aPin && !bPin) {
          b.x -= dx * corr; b.y -= dy * corr * yk; b.z -= dz * corr;
        } else if (!aPin && bPin && budget > 0 && d - rest > 0.06) {
          const step = Math.min((d - rest) * 0.5, budget);
          const lp = cargoPos();
          const nx = lp.x - (dx / d) * step, nz = lp.z - (dz / d) * step;
          if (rampClosed(nx, nz)) {
            budget = 0;
          } else {
            lp.x = nx; lp.z = nz;
            budget -= step;
          }
          a.x += dx * corr * 0.25; a.z += dz * corr * 0.25;
          pin(nodes[last], hookAt(hooked!));
        }
      }
      hits += collide(trees);
      for (let i = 1; i < last; i++) stick(nodes[i]);
    }
    pin(nodes[0], hd);
    pin(nodes[last], hookAt(hooked!));
  }
  if (follow > 0.2 && pathLen() > rope.len * 1.05) evenOut();
  pin(nodes[0], hand());
  pin(nodes[last], hookAt(hooked!));
  for (let i = 1; i < last; i++) stick(nodes[i]);
  return { hits, hauled: budget0 - budget };
}

/** the log ploughs the snow: flakes drift off the sides, a few clods arc and fall back */
function ploughSnow(dt: number, hauled: number) {
  if (!hooked && !hookedCrate || hauled < 0.0015) return;
  const p = cargoPos();
  const th = snowThick(p.x, p.z);
  if (th < 0.035) return;
  const spd = hauled / Math.max(dt, 1e-3);
  const kick = Math.min(1, th * 2.1) * Math.min(1, spd / 1.3);
  snowAcc += dt * (12 + kick * 40) * (G.quality === 0 ? 0.4 : 1);
  const prev = nodes[Math.max(0, nodes.length - 2)];
  const hk = hookAt();
  let mx = prev.x - hk.x, mz = prev.z - hk.z;
  const ml = Math.hypot(mx, mz) || 1;
  mx /= ml; mz /= ml;
  const yaw = hooked ? hooked.obj.rotation.y : Math.atan2(mx, mz);
  const ax = Math.cos(yaw), az = -Math.sin(yaw);
  const sideX = -mz, sideZ = mx;
  const y0 = surfaceY(p.x, p.z) + 0.05;
  while (snowAcc >= 1) {
    snowAcc -= 1;
    if (snowAcc > 12) { snowAcc = 0; break; }
    const along = (Math.random() - 0.5) * 2.2;
    const side = Math.random() < 0.5 ? 1 : -1;
    const clod = Math.random() < 0.2;
    G.smoke.emit({
      x: p.x + ax * along + sideX * side * 0.32,
      y: y0 + Math.random() * 0.08,
      z: p.z + az * along + sideZ * side * 0.32,
      vx: sideX * side * (0.5 + Math.random() * 1.5) * (0.35 + kick) - mx * (0.2 + Math.random() * 0.5),
      vy: (clod ? 1.4 : 0.4) + Math.random() * (0.7 + kick * 1.1),
      vz: sideZ * side * (0.5 + Math.random() * 1.5) * (0.35 + kick) - mz * (0.2 + Math.random() * 0.5),
      grav: clod ? 8 : 3.4,
      max: clod ? 0.5 : 0.65 + kick * 0.45,
      s0: clod ? 0.045 : 0.07 + kick * 0.06,
      s1: clod ? 0.02 : 0.26 + kick * 0.4,
      r: 0.96, g: 0.98, b: 1,
      a: clod ? 0.92 : 0.38 + kick * 0.28,
      drag: clod ? 0.7 : 1.55,
    });
  }
}

function draw() {
  ensureMesh();
  const geo = mesh!.geometry as THREE.BufferGeometry;
  const arr = geo.attributes.position.array as Float32Array;
  const n = nodes.length;
  const rad = 0.022;
  for (let i = 0; i < n; i++) {
    const p = nodes[i];
    const q = nodes[Math.max(0, i - 1)], r = nodes[Math.min(n - 1, i + 1)];
    let tx = r.x - q.x, ty = r.y - q.y, tz = r.z - q.z;
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;
    let sx = -tz, sz = tx, sl = Math.hypot(sx, sz) || 1;
    sx = (sx / sl) * rad; sz = (sz / sl) * rad;
    const cx = ty * sz, cy = tz * sx - tx * sz, cz = -ty * sx;
    const cl = Math.hypot(cx, cy, cz) || 1;
    const vx = (cx / cl) * rad, vy = (cy / cl) * rad, vz = (cz / cl) * rad;
    const o = i * 12;
    arr[o] = p.x + sx; arr[o + 1] = p.y; arr[o + 2] = p.z + sz;
    arr[o + 3] = p.x + vx; arr[o + 4] = p.y + vy; arr[o + 5] = p.z + vz;
    arr[o + 6] = p.x - sx; arr[o + 7] = p.y; arr[o + 8] = p.z - sz;
    arr[o + 9] = p.x - vx; arr[o + 10] = p.y - vy; arr[o + 11] = p.z - vz;
  }
  for (let i = n; i < MAX_N; i++) {
    const p = nodes[n - 1], o = i * 12;
    for (let k = 0; k < 12; k += 3) { arr[o + k] = p.x; arr[o + k + 1] = p.y; arr[o + k + 2] = p.z; }
  }
  geo.attributes.position.needsUpdate = true;
  geo.computeVertexNormals();
  geo.setDrawRange(0, Math.max(0, n - 1) * 24);
  mesh!.visible = true;
  const hk = nodes[n - 1], pv = nodes[n - 2];
  hookM!.visible = true;
  hookM!.position.set(hk.x, hk.y, hk.z);
  hookM!.lookAt(pv.x, pv.y, pv.z);
}

function pathLen() {
  let s = 0;
  for (let i = 0; i < nodes.length - 1; i++) s += dist(nodes[i], nodes[i + 1]);
  return s;
}

export function ropeKind(): 'log' | 'crate' | null {
  return hooked ? 'log' : hookedCrate ? 'crate' : null;
}
export function hookCrate(c: Container) {
  if (c.state !== 'ground' || !c.loose) return;
  ensureMesh();
  if (hooked) { hooked = null; P.carrying = null; }
  hookedCrate = c;
  resetHaul();
  (c as Container & { towed?: boolean }).towed = true;
  const h = hand(), hk = hookAt();
  rope.len = Math.max(MIN_L, Math.min(7, dist(h, hk) + 0.45));
  rope.on = true; rope.tension = 0; rope.snag = false;
  spawnChain(h, hk);
  sfx.thump();
  notify('Corda agganciata alla cassa. Cammina per tirarla. Shift tira, Spazio sgancia.', 'info');
}
export function hookLog(l: Log) {
  if (l.state !== 'ground') return;
  if (hookedCrate) { hookedCrate.towed = false; hookedCrate = null; }
  ensureMesh();
  hooked = l;
  resetHaul();
  P.carrying = l;
  const yaw = l.obj.rotation.y, ax = Math.cos(yaw), az = -Math.sin(yaw);
  const p = l.obj.position;
  const d1 = Math.hypot(P.pos.x - (p.x + ax * 1.12), P.pos.z - (p.z + az * 1.12));
  const d0 = Math.hypot(P.pos.x - (p.x - ax * 1.12), P.pos.z - (p.z - az * 1.12));
  end = d1 <= d0 ? 1 : -1;
  const h = hand(), hk = hookAt(l);
  rope.len = Math.max(MIN_L, Math.min(7, dist(h, hk) + 0.45));
  rope.on = true; rope.tension = 0; rope.snag = false;
  spawnChain(h, hk);
  sfx.thump();
  notify('Corda agganciata. Cammina per trascinare. Shift tira la corda, Spazio sgancia.', 'info');
}

export function unhookRope() {
  if (!hooked && !hookedCrate && !P.carrying) return;
  P.carrying = null;
  resetHaul();
  hooked = null;
  if (hookedCrate) { hookedCrate.towed = false; hookedCrate = null; }
  rope.on = false; rope.tension = 0; rope.snag = false;
  nodes = [];
  if (mesh) mesh.visible = false;
  if (hookM) hookM.visible = false;
}

export function updateRope(dt: number) {
  if (dt <= 0) return;
  const logOk = !!hooked && logs.includes(hooked) && hooked.state === 'ground';
  const crateOk = !!hookedCrate && containers.includes(hookedCrate) && hookedCrate.state === 'ground';
  if ((!logOk && !crateOk) || P.dead || P.inCar) {
    if (rope.on) unhookRope();
    return;
  }
  dt = Math.min(dt, 0.1);
  snagCool = Math.max(0, snagCool - dt);
  const reel = (inp.keys.has('ShiftLeft') || inp.keys.has('ShiftRight')) && !G.uiOpen;
  if (reel) rope.len = Math.max(MIN_L, rope.len - dt * 1.25);
  fitCount();
  const { hits, hauled } = simulate(dt, reel);
  const p = cargoPos();
  if (hooked) {
    const yaw0 = hooked.obj.rotation.y, ax = Math.cos(yaw0), az = -Math.sin(yaw0);
    if (hauled > 0.001) {
      for (const t of [-1, 0, 1]) {
        _p.x = p.x + ax * 1.05 * t; _p.z = p.z + az * 1.05 * t;
        const ox = _p.x, oz = _p.z;
        if (resolve(_p, 0.28)) { p.x += _p.x - ox; p.z += _p.z - oz; }
      }
      const prev = nodes[Math.max(0, nodes.length - 2)];
      const hk0 = hookAt(hooked);
      const dx = prev.x - hk0.x, dz = prev.z - hk0.z, dl = Math.hypot(dx, dz) || 1;
      const want = Math.atan2(-(dz / dl) * end, (dx / dl) * end);
      const turn = Math.atan2(Math.sin(want - yaw0), Math.cos(want - yaw0));
      if (Math.abs(turn) > 0.05) hooked.obj.rotation.y = yaw0 + turn * Math.min(1, dt * 2);
    }
    hooked.obj.rotation.order = 'YZX';
    const ls = cargoScale('logs');
    const Rlog = 0.21 * ls, HLl = 1.2 * ls;
    const yaw = hooked.obj.rotation.y;
    const wet = waterSurface(p.x, p.z) > -1e8 && waterDepth(p.x, p.z) > 0.08;
    if (wet && stepBuoy(p.x, p.y, p.z, yaw, hooked.obj.rotation.z, hooked.obj.rotation.x, [[HLl * 0.86, 0], [-HLl * 0.86, 0], [0, Rlog * 0.85], [0, -Rlog * 0.85]], Rlog, 0.65, true, dt)) {
      p.y += haul.vy * dt;
      hooked.obj.rotation.z = Math.max(-0.6, Math.min(0.6, hooked.obj.rotation.z + haul.pv * dt));
      hooked.obj.rotation.x = Math.max(-0.7, Math.min(0.7, hooked.obj.rotation.x + haul.rv * dt));
      if (hauled > 0.02) { ripple(p.x, p.z, Math.min(0.12, 0.04 + hauled * 0.25)); if (Math.random() < dt * 5) splash(p.x, p.y, p.z, 1, 0.6); }
    } else { haul.vy = haul.pv = haul.rv = 0; if (hauled > 0.001) p.y += (surfaceY(p.x, p.z) + 0.22 - p.y) * 0.65; }
    if (hauled > 0.001) ploughSnow(dt, hauled);
  } else if (hookedCrate) {
    const cp = hookedCrate.obj.position;
    const cs = cargoScale('crates');
    const H = 0.6 * cs, hx = 0.36 * cs, hz = 0.22 * cs;
    const wet = waterSurface(cp.x, cp.z) > -1e8 && waterDepth(cp.x, cp.z) > 0.08;
    if (wet && stepBuoy(cp.x, cp.y, cp.z, hookedCrate.obj.rotation.y, hookedCrate.obj.rotation.x, hookedCrate.obj.rotation.z, [[hx, hz], [hx, -hz], [-hx, hz], [-hx, -hz]], H * 0.5, 0.4, false, dt)) {
      cp.y += haul.vy * dt;
      hookedCrate.obj.rotation.x = Math.max(-0.45, Math.min(0.45, hookedCrate.obj.rotation.x + haul.pv * dt));
      hookedCrate.obj.rotation.z = Math.max(-0.45, Math.min(0.45, hookedCrate.obj.rotation.z + haul.rv * dt));
      if (hauled > 0.02) { ripple(cp.x, cp.z, Math.min(0.1, 0.04 + hauled * 0.22)); if (Math.random() < dt * 5) splash(cp.x, cp.y, cp.z, 1, 0.55); }
    } else { haul.vy = haul.pv = haul.rv = 0; if (hauled > 0.001) cp.y += (surfaceY(cp.x, cp.z) + 0.02 - cp.y) * 0.65; }
    if (hauled > 0.001 && hookedCrate.col) moveCircle(hookedCrate.col, cp.x, cp.z);
    if (hauled > 0.001) ploughSnow(dt, hauled);
  }
  if (hooked) holdLog(hooked);
  pin(nodes[nodes.length - 1], hookAt());
  const over = pathLen() - rope.len;
  rope.tension = Math.max(0, Math.min(1, over / (rope.len * 0.12)));
  rope.snag = hits > 0 && rope.tension > 0.35 && P.speed > 0.4;
  if (rope.snag && snagCool === 0) { snagCool = 3.5; sfx.thump(); notify('La corda si impiglia nei rami.', 'info'); }
  if (!reel && P.speed > 0.6 && over > rope.len * 0.1 && rope.len < MAX_L) rope.len = Math.min(MAX_L, rope.len + Math.min(over, dt * 0.45));
  const n1 = nodes[1];
  const hx = n1.x - nodes[0].x, hz = n1.z - nodes[0].z, hd = Math.hypot(hx, hz);
  if (rope.len >= MAX_L - 0.05 && P.speed > 0.4 && hd > rope.len / (nodes.length - 1) * 1.5) {
    const yank = Math.min(hd * 0.2, dt * 1.4);
    _p.x = P.pos.x + (hx / hd) * yank; _p.z = P.pos.z + (hz / hd) * yank;
    resolve(_p, 0.35);
    P.pos.x = _p.x; P.pos.z = _p.z;
    P.pos.y = Math.max(heightAt(P.pos.x, P.pos.z), floorAt(P.pos.x, P.pos.z));
    P.obj.position.copy(P.pos);
    pin(nodes[0], hand());
  }
  if (reel) G.stats.stamina = Math.max(0, G.stats.stamina - dt * 3);
  draw();
}
