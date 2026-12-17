// Log physics: a log is a heavy cylinder that falls onto the snow, beds into it (leaving a trench that
// fills slowly like footprints), rolls down slopes across its length, slides a little along it, stops
// against trees, rocks and walls, piles up on other logs, and gives way when the player walks into it.
// Only logs near the player are simulated; the others sleep where they lie.
import * as THREE from 'three';
import { heightAt, snowThick, waterDepth, waterSurface } from './terrain';
import { surfaceY, stampOval, tossClumps } from './snowlayer';
import { resolve, moveCircle, type Circle } from './collide';
import { logs, Log, containers, Container, pickups } from './entities';
import { G } from './state';
import { cargoScale } from './leveldata';
import { sfx } from './audio';
import { ripple, getWaveHeightAt, splash } from './water';
import { rampEscape } from './ramp';

let R = 0.21, HL = 1.2; // radius and half length, times the saved log scale
interface Body { vel: THREE.Vector3; yaw: number; roll: number; pitch: number; pitchVel: number; rollVel: number; awake: boolean; still: number; lastStamp: THREE.Vector3; restT: number; onLog: boolean; rope: boolean }
const bodies = new WeakMap<Log, Body>();
function body(l: Log): Body {
  let b = bodies.get(l);
  if (!b) {
    b = { vel: new THREE.Vector3(), yaw: l.obj.rotation.y, roll: l.obj.rotation.x, pitch: 0, pitchVel: 0, rollVel: 0, awake: true, still: 0, lastStamp: new THREE.Vector3(1e9, 0, 0), restT: Math.random(), onLog: false, rope: false };
    bodies.set(l, b);
  }
  return b;
}
/** set a log loose: it falls from where it is with this push */
export function launchLog(l: Log, vx = 0, vy = 0, vz = 0) {
  const b = body(l);
  b.yaw = l.obj.rotation.y; b.vel.set(vx, vy, vz); b.awake = true; b.still = 0;
}
/** the rope owns this log this frame: no shove, no slide, no tremble */
export function holdLog(l: Log) {
  const b = body(l);
  b.rope = true; b.awake = false; b.still = 0;
  b.vel.set(0, 0, 0);
  b.yaw = l.obj.rotation.y; b.roll = l.obj.rotation.x; b.pitch = l.obj.rotation.z;
}
export function wakeLog(l: Log) { const b = body(l); b.awake = true; b.still = 0; }

const _d = new THREE.Vector3(), _n = new THREE.Vector3();
/** height a point of a log's underside rests on: the snow there, or another log below it */
function bedAt(self: Log, x: number, z: number, y: number) {
  let bed = surfaceY(x, z), onLog = false;
  for (const o of logs) {
    if (o === self || o.state !== 'ground') continue;
    const p = o.obj.position;
    if (Math.abs(p.x - x) > HL + 0.6 || Math.abs(p.z - z) > HL + 0.6) continue;
    const ob = bodies.get(o); const yaw = ob ? ob.yaw : o.obj.rotation.y;
    const dx = Math.cos(yaw), dz = -Math.sin(yaw);
    const u = Math.max(-HL, Math.min(HL, (x - p.x) * dx + (z - p.z) * dz));
    const ex = x - (p.x + dx * u), ez = z - (p.z + dz * u);
    const dist = Math.hypot(ex, ez);
    if (dist > R * 1.9) continue;
    const top = p.y + Math.sqrt(Math.max(0, (R * 2) ** 2 - dist * dist)) - R; // underside resting on the other cylinder
    if (top > bed && p.y < y + 0.05) { bed = top; onLog = true; }
  }
  return { bed, onLog };
}
function stampBed(l: Log, b: Body, amount: number) {
  const p = l.obj.position;
  const h = Math.atan2(Math.cos(b.yaw), -Math.sin(b.yaw));
  stampOval(p.x, p.z, h, 0.26, HL + 0.45, amount, true);
  b.lastStamp.copy(p);
}

let restAcc = 0;
export function updateLogs(dt: number, px: number, pz: number, pvx: number, pvz: number) {
  if (dt <= 0) return;
  const ls = cargoScale('logs');
  R = 0.21 * ls; HL = 1.2 * ls;
  dt = Math.min(dt, 1 / 30);
  restAcc += dt;
  for (const l of logs) {
    if (l.state !== 'ground') continue;
    const p = l.obj.position;
    const far = Math.abs(p.x - px) > 45 || Math.abs(p.z - pz) > 45;
    if (far) continue;
    const b = body(l);
    if (b.rope) {
      b.rope = false; b.vel.set(0, 0, 0); b.awake = false;
      const surf = waterSurface(p.x, p.z);
      if (surf > -1e8 && waterDepth(p.x, p.z) > 0.12) {
        if (p.distanceTo(b.lastStamp) > 0.4) { ripple(p.x, p.z, 0.07); b.lastStamp.copy(p); }
      } else if (p.distanceTo(b.lastStamp) > 0.16) {
        stampBed(l, b, 0.95);
        if (snowThick(p.x, p.z) > 0.16) {
          const h = Math.atan2(Math.cos(b.yaw), -Math.sin(b.yaw));
          tossClumps(p.x, p.z, h, 1, 0.85, Math.random() < 0.5 ? 1 : -1);
        }
      }
      continue;
    }
    // the player wades into it: it gives way, mostly rolling across its length
    {
      const dx = Math.cos(b.yaw), dz = -Math.sin(b.yaw);
      const u = Math.max(-HL, Math.min(HL, (px - p.x) * dx + (pz - p.z) * dz));
      const ex = px - (p.x + dx * u), ez = pz - (p.z + dz * u), dist = Math.hypot(ex, ez);
      const ps = Math.hypot(pvx, pvz);
      if (dist < 0.55 && ps > 0.3 && (pvx * -ex + pvz * -ez) > 0) {
        b.awake = true; b.still = 0;
        const k = Math.min(1, (0.55 - dist) * 4) * dt * 7;
        b.vel.x += (pvx * 0.6 - (ex / (dist || 1)) * 0.6) * k; b.vel.z += (pvz * 0.6 - (ez / (dist || 1)) * 0.6) * k;
      }
    }
    if (!b.awake) {
      const surf = waterSurface(p.x, p.z);
      if (surf > -1e8 && waterDepth(p.x, p.z) > 0.18 && p.y < surf + 0.2) b.awake = true;
      else {
        b.restT += dt;
        if (b.restT > 1.2) { b.restT = 0; if (!b.onLog) stampBed(l, b, 0.5); }
        continue;
      }
    }
    const dx = Math.cos(b.yaw), dz = -Math.sin(b.yaw);
    const E = HL * 0.75; // the ends rest inside their own trench
    const ax = p.x - dx * E, az = p.z - dz * E, bx = p.x + dx * E, bz = p.z + dz * E;
    const A = bedAt(l, ax, az, p.y), B = bedAt(l, bx, bz, p.y), C = bedAt(l, p.x, p.z, p.y);
    const rest = Math.max((A.bed + B.bed) / 2, C.bed) + R;
    b.onLog = A.onLog || B.onLog || C.onLog;
    const surf = waterSurface(p.x, p.z);
    const surface = surf > -1e8 ? surf + getWaveHeightAt(p.x, p.z) : -1e9;
    const floating = surf > -1e8 && surface > rest + 0.02;
    b.vel.y -= 9.8 * dt;
    let grounded = false;
    if (floating) {
      // wet wood sits about 65% under. Four samples, so a higher wave at one end lifts that end.
      const WOOD = 0.65;
      const sx = Math.sin(b.yaw), sz = Math.cos(b.yaw);
      const pts: ReadonlyArray<readonly [number, number]> = [[HL * 0.86, 0], [-HL * 0.86, 0], [0, R * 0.85], [0, -R * 0.85]];
      let lift = 0;
      for (const [al, ac] of pts) {
        const qx = p.x + dx * al + sx * ac, qz = p.z + dz * al + sz * ac;
        const qy = p.y + al * Math.sin(b.pitch) + ac * Math.sin(b.roll);
        const ws = waterSurface(qx, qz);
        if (ws < -1e8) continue;
        const wy = ws + getWaveHeightAt(qx, qz);
        const sub = Math.max(0, Math.min(1, (wy - (qy - R)) / (R * 2)));
        const share = (sub / WOOD) * 9.8 / 4;
        lift += share;
        b.pitchVel += share * al * 0.55 * dt;
        b.rollVel += share * ac * 5.5 * dt;
      }
      b.vel.y += lift * dt;
      const lin = 1.05;
      b.vel.x *= Math.exp(-lin * dt); b.vel.z *= Math.exp(-lin * dt); b.vel.y *= Math.exp(-lin * dt);
      b.pitchVel = Math.max(-1.2, Math.min(1.2, b.pitchVel)) * Math.exp(-1.5 * dt);
      b.rollVel = Math.max(-1.2, Math.min(1.2, b.rollVel)) * Math.exp(-1.5 * dt);
      b.pitch += b.pitchVel * dt;
      b.roll += b.rollVel * dt;
      b.pitch = Math.max(-0.65, Math.min(0.65, b.pitch));
      const wasAbove = p.y > surface + 0.05;
      const impact = Math.abs(b.vel.y);
      p.y += b.vel.y * dt;
      if (p.y < rest) { p.y = rest; if (b.vel.y < 0) b.vel.y *= 0.35; }
      if (wasAbove && p.y <= surface + 0.04 && impact > 0.9) {
        sfx.thump();
        ripple(p.x, p.z, Math.min(0.55, 0.18 + impact * 0.08));
        splash(p.x, surface, p.z, 8, 1.1 + impact * 0.18);
        b.vel.y *= 0.45;
      }
      const sp = Math.hypot(b.vel.x, b.vel.z);
      if (sp > 0.22) ripple(p.x + dx * HL * 0.5, p.z + dz * HL * 0.5, Math.min(0.1, 0.03 + sp * 0.02));
      grounded = lift > 1;
    } else {
      p.y += b.vel.y * dt;
      if (p.y <= rest) {
        if (b.vel.y < -2.2) {
          sfx.thump();
          const th = snowThick(p.x, p.z);
          for (let i = 0; i < 10; i++) G.smoke.emit({ x: p.x + dx * (Math.random() - 0.5) * 2.4, y: rest - 0.1, z: p.z + dz * (Math.random() - 0.5) * 2.4, vx: (Math.random() - 0.5) * 2, vy: 0.6 + Math.random() * 1.4, vz: (Math.random() - 0.5) * 2, max: 1.2, s0: 0.25, s1: 0.9 + th, r: 0.95, g: 0.97, b: 1, a: 0.45, drag: 1.4 });
        }
        p.y = rest;
        b.vel.y = b.vel.y < -1.5 ? -b.vel.y * 0.18 : 0;
        grounded = true;
      }
    }
    if (grounded && !floating) {
      const off = rampEscape(p.x, p.z);
      if (off) { p.x += off.x; p.z += off.z; }
      // slope: it rolls across its length readily, slides along it only a little
      const e = 0.6;
      const gx = (heightAt(p.x + e, p.z) - heightAt(p.x - e, p.z)) / (2 * e), gz = (heightAt(p.x, p.z + e) - heightAt(p.x, p.z - e)) / (2 * e);
      const nx = Math.sin(b.yaw), nz = Math.cos(b.yaw); // across the log
      const gAcross = gx * nx + gz * nz, gAlong = gx * dx + gz * dz;
      const vAcross = b.vel.x * nx + b.vel.z * nz, vAlong = b.vel.x * dx + b.vel.z * dz;
      let na = vAcross, nl = vAlong;
      if (Math.abs(gAcross) > 0.12 || Math.abs(vAcross) > 0.05) na -= gAcross * 9.8 * 0.55 * dt;
      if (Math.abs(gAlong) > 0.35) nl -= gAlong * 9.8 * 0.12 * dt;
      // deep snow and water hold it back
      const th = b.onLog ? 0.05 : snowThick(p.x, p.z);
      const drag = 0.9 + th * 9 + (waterDepth(p.x, p.z) > 0.1 ? 0.7 : 0);
      na *= Math.exp(-drag * dt); nl *= Math.exp(-(drag + 2.5) * dt);
      b.vel.x = nx * na + dx * nl; b.vel.z = nz * na + dz * nl;
      b.roll -= (na / R) * dt;
    } else if (!floating) b.vel.multiplyScalar(Math.exp(-0.2 * dt));
    // move, then keep clear of trees, rocks and walls (ends and middle)
    const ox = p.x, oz = p.z;
    p.x += b.vel.x * dt; p.z += b.vel.z * dt;
    let cx = 0, cz = 0, hits = 0;
    for (const t of [-HL * 0.85, 0, HL * 0.85]) {
      const q = { x: p.x + dx * t, z: p.z + dz * t };
      if (resolve(q, R + 0.04)) { cx += q.x - (p.x + dx * t); cz += q.z - (p.z + dz * t); hits++; }
    }
    if (hits) {
      p.x += cx / hits; p.z += cz / hits;
      const L = Math.hypot(cx, cz) || 1, vn = (b.vel.x * cx + b.vel.z * cz) / L;
      if (vn < 0) { b.vel.x -= (cx / L) * vn * 1.25; b.vel.z -= (cz / L) * vn * 1.25; }
      // an end caught on a trunk swings the log round
      b.yaw += (b.vel.x * dz - b.vel.z * dx) * dt * 0.4;
    }
    // logs knock each other aside when they meet at the same height
    for (const o of logs) {
      if (o === l || o.state !== 'ground') continue;
      const q = o.obj.position;
      if (Math.abs(q.x - p.x) > HL * 2 + 0.5 || Math.abs(q.z - p.z) > HL * 2 + 0.5 || Math.abs(q.y - p.y) > R * 1.2) continue;
      const ob = body(o);
      const odx = Math.cos(ob.yaw), odz = -Math.sin(ob.yaw);
      // closest points of the two segments (sampled)
      let best = 1e9, sx = 0, sz = 0;
      for (let s = -1; s <= 1; s += 0.5) {
        const xx = p.x + dx * HL * s, zz = p.z + dz * HL * s;
        const u = Math.max(-HL, Math.min(HL, (xx - q.x) * odx + (zz - q.z) * odz));
        const ex = xx - (q.x + odx * u), ez = zz - (q.z + odz * u), dd = Math.hypot(ex, ez);
        if (dd < best) { best = dd; sx = ex; sz = ez; }
      }
      if (best < R * 2) {
        const push = (R * 2 - best) * 0.5, L = best || 1;
        p.x += (sx / L) * push; p.z += (sz / L) * push;
        q.x -= (sx / L) * push; q.z -= (sz / L) * push;
        const rel = ((b.vel.x - ob.vel.x) * sx + (b.vel.z - ob.vel.z) * sz) / L;
        if (rel < 0) { b.vel.x -= (sx / L) * rel * 0.6; b.vel.z -= (sz / L) * rel * 0.6; ob.vel.x += (sx / L) * rel * 0.6; ob.vel.z += (sz / L) * rel * 0.6; ob.awake = true; ob.still = 0; }
      }
    }
    // tilt to rest on both ends, and turn with the roll
    _d.set(bx - ax, B.bed - A.bed, bz - az);
    const pitchT = Math.atan2(B.bed - A.bed, E * 2);
    if (!floating) b.pitch += (pitchT - b.pitch) * Math.min(1, dt * 10);
    l.obj.rotation.set(b.roll, b.yaw, b.pitch, 'YZX');
    // a trench where it lies and where it rolls
    if (grounded && !floating && !b.onLog && p.distanceTo(b.lastStamp) > 0.22) stampBed(l, b, 0.5);
    // settle — a floating log keeps bobbing, it does not fall asleep on the bottom
    const sp = Math.hypot(b.vel.x, b.vel.z) + Math.abs(b.vel.y) * 0.5 + Math.hypot(p.x - ox, p.z - oz) * 0;
    b.still = grounded && !floating && sp < 0.06 ? b.still + dt : 0;
    if (b.still > 0.5) { b.awake = false; b.vel.set(0, 0, 0); b.restT = 0; }
  }
  void _n; void restAcc;
}

const crateVel = new WeakMap<Container, { vx: number; vz: number; vy: number; pitchVel: number; rollVel: number; sx: number; sz: number }>();
/** a furrow where a crate slid or was set back down. Same stamp the logs and the player use. */
export function stampCrate(c: Container, heading: number, amount = 0.75) {
  const p = c.obj.position;
  const sc = Math.max(0.5, Math.min(2.6, Math.max(Math.abs(c.obj.scale.x), Math.abs(c.obj.scale.z)) || 1));
  stampOval(p.x, p.z, heading, 0.32 * sc, 0.5 * sc, amount, true);
  const v = crateVel.get(c);
  if (v) { v.sx = p.x; v.sz = p.z; }
}
/** loose crates slide when you walk into them or the truck noses them. They stop against trees and walls. */
export function updateCrates(dt: number, px: number, pz: number, pvx: number, pvz: number, truck: { on: boolean; x: number; z: number; h: number; vx: number; vz: number; sc: number } | null) {
  if (dt <= 0) return;
  dt = Math.min(dt, 1 / 30);
  const cs = cargoScale('crates');
  const cr = 0.45 * cs;
  for (const c of containers) {
    if (!c.loose || c.state !== 'ground' || c.towed || c.locked) continue;
    const p = c.obj.position;
    if (Math.abs(p.x - px) > 48 || Math.abs(p.z - pz) > 48) continue;
    let v = crateVel.get(c);
    if (!v) { v = { vx: 0, vz: 0, vy: 0, pitchVel: 0, rollVel: 0, sx: p.x, sz: p.z }; crateVel.set(c, v); }
    const bodyR = c.col?.r ?? cr;
    const x0 = p.x, z0 = p.z;
    if (!truck?.on) {
      const dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz);
      const reach = 0.55 + bodyR;
      if (d < reach && d > 0.04) {
        const approach = (pvx * dx + pvz * dz) / d;
        if (approach > 0.2) {
          const k = Math.min(1, (reach - d) * 2.2);
          const nudge = Math.min(0.28 * (c.name === 'model' ? Math.max(cs, bodyR / 0.45) : cs), (reach - d) * 0.55);
          p.x += (dx / d) * nudge; p.z += (dz / d) * nudge;
          v.vx += (dx / d) * approach * 1.4 * k;
          v.vz += (dz / d) * approach * 1.4 * k;
        }
      }
    } else {
      const dx = p.x - truck.x, dz = p.z - truck.z;
      const fx = Math.sin(truck.h), fz = Math.cos(truck.h), rx = Math.cos(truck.h), rz = -Math.sin(truck.h);
      const lz = dx * fx + dz * fz, lx = dx * rx + dz * rz;
      const hx = 1.15 * truck.sc + bodyR, hz = 2.35 * truck.sc + bodyR;
      const penX = hx - Math.abs(lx), penZ = hz - Math.abs(lz);
      if (penX > 0 && penZ > 0) {
        if (penX < penZ) {
          const s = Math.sign(lx) || 1;
          p.x += rx * s * penX; p.z += rz * s * penX;
          v.vx += rx * s * Math.max(0.8, Math.abs(truck.vx)) * 0.85;
          v.vz += rz * s * Math.max(0.8, Math.abs(truck.vz)) * 0.85;
        } else {
          const s = Math.sign(lz) || 1;
          p.x += fx * s * penZ; p.z += fz * s * penZ;
          v.vx += fx * s * Math.max(0.8, Math.abs(truck.vx)) * 0.85;
          v.vz += fz * s * Math.max(0.8, Math.abs(truck.vz)) * 0.85;
        }
      }
    }
    const moved = p.x !== x0 || p.z !== z0 || Math.hypot(v.vx, v.vz) > 0.04;
    const surf0 = waterSurface(p.x, p.z);
    const wet = surf0 > -1e8 && waterDepth(p.x, p.z) > 0.06 && p.y < surf0 + 1.2;
    const lin = wet ? 1.0 : 6;
    v.vx *= Math.exp(-lin * dt); v.vz *= Math.exp(-lin * dt);
    if (Math.hypot(v.vx, v.vz) < (wet ? 0.012 : 0.04)) v.vx = v.vz = 0;
    else { p.x += v.vx * dt; p.z += v.vz * dt; }
    if (moved || p.x !== x0 || p.z !== z0) {
    const col = c.col as Circle | undefined;
    if (col) col.active = false;
    const q = { x: p.x, z: p.z };
    const slideR = c.name === 'model' ? Math.max(0.2, bodyR * 0.9) : Math.max(0.2, cr);
    if (resolve(q, slideR)) {
      const nx = q.x - p.x, nz = q.z - p.z, L = Math.hypot(nx, nz) || 1;
      const vn = v.vx * nx + v.vz * nz;
      if (vn < 0) { v.vx -= (nx / L) * vn * 1.4; v.vz -= (nz / L) * vn * 1.4; }
      p.x = q.x; p.z = q.z;
    }
    if (col) { col.active = true; moveCircle(col, p.x, p.z); }
    }
    const surf = waterSurface(p.x, p.z);
    const ground = heightAt(p.x, p.z);
    const depth = surf > -1e8 ? Math.max(0, surf - ground) : 0;
    if (depth > 0.06 && p.y < surf + 1.2) {
      // empty crate: about 40% under. Corners ride their own wave, so it pitches instead of sticking.
      const DENS = 0.4;
      const H = 0.6 * cs;
      const hx = 0.36 * cs, hz = 0.22 * cs;
      const yaw = c.obj.rotation.y, pit = c.obj.rotation.x, rol = c.obj.rotation.z;
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const corners: ReadonlyArray<readonly [number, number]> = [[hx, hz], [hx, -hz], [-hx, hz], [-hx, -hz]];
      let lift = 0;
      v.vy -= 9.8 * dt;
      for (const [lx, lz] of corners) {
        const qx = p.x + lx * cos + lz * sin;
        const qz = p.z - lx * sin + lz * cos;
        const qy = p.y + H * 0.5 + lx * Math.sin(rol) + lz * Math.sin(pit);
        const ws = waterSurface(qx, qz);
        if (ws < -1e8) continue;
        const wy = ws + getWaveHeightAt(qx, qz);
        const sub = Math.max(0, Math.min(1, (wy - (qy - H * 0.5)) / H));
        const share = (sub / DENS) * 9.8 / 4;
        lift += share;
        v.pitchVel += share * lz * 1.6 * dt;
        v.rollVel += share * lx * 1.6 * dt;
      }
      v.vy += lift * dt;
      v.vy *= Math.exp(-1.05 * dt);
      v.pitchVel = Math.max(-1.3, Math.min(1.3, v.pitchVel)) * Math.exp(-1.5 * dt);
      v.rollVel = Math.max(-1.3, Math.min(1.3, v.rollVel)) * Math.exp(-1.5 * dt);
      const y0 = p.y;
      const impact = Math.abs(v.vy);
      const surface = surf + getWaveHeightAt(p.x, p.z);
      p.y += v.vy * dt;
      c.obj.rotation.x = Math.max(-0.45, Math.min(0.45, pit + v.pitchVel * dt));
      c.obj.rotation.z = Math.max(-0.45, Math.min(0.45, rol + v.rollVel * dt));
      if (p.y < ground + 0.02) { p.y = ground + 0.02; if (v.vy < 0) v.vy *= 0.3; }
      if (y0 > surface + 0.05 && p.y <= surface + 0.05 && impact > 0.9) {
        ripple(p.x, p.z, Math.min(0.55, 0.18 + impact * 0.07));
        splash(p.x, surface, p.z, 6, 1.0 + impact * 0.16);
        v.vy *= 0.5;
      } else if (Math.hypot(v.vx, v.vz) > 0.25 && Math.random() < dt * 4) {
        ripple(p.x, p.z, Math.min(0.08, 0.03 + Math.hypot(v.vx, v.vz) * 0.02));
      }
    } else {
      if (Math.abs(c.obj.rotation.x) > 0.001) c.obj.rotation.x *= Math.exp(-6 * dt);
      if (Math.abs(c.obj.rotation.z) > 0.001) c.obj.rotation.z *= Math.exp(-6 * dt);
      v.pitchVel *= Math.exp(-4 * dt); v.rollVel *= Math.exp(-4 * dt);
      if (moved || p.x !== x0 || p.z !== z0) {
        v.vy = 0;
        p.y += (ground + 0.02 - p.y) * Math.min(1, dt * 10);
      }
      const sdx = p.x - v.sx, sdz = p.z - v.sz, slide = Math.hypot(sdx, sdz);
      if (slide > 0.18) {
        const h = Math.atan2(sdx, sdz);
        const sc = Math.max(0.5, Math.min(2.6, Math.max(Math.abs(c.obj.scale.x), Math.abs(c.obj.scale.z)) || 1));
        if (slide > 0.75) stampOval((p.x + v.sx) * 0.5, (p.z + v.sz) * 0.5, h, 0.32 * sc, 0.48 * sc, 0.55, true);
        stampCrate(c, h, Math.min(1, 0.5 + slide * 0.35));
      }
    }
  }
  floatPickups(dt, px, pz);
}

function floatPickups(dt: number, px: number, pz: number) {
  for (const pk of pickups) {
    if (Math.abs(pk.pos.x - px) > 42 || Math.abs(pk.pos.z - pz) > 42) continue;
    const surf = waterSurface(pk.pos.x, pk.pos.z);
    if (surf < -1e8 || waterDepth(pk.pos.x, pk.pos.z) < 0.05) continue;
    const target = surf + getWaveHeightAt(pk.pos.x, pk.pos.z) - 0.02;
    const y0 = pk.obj.position.y;
    pk.obj.position.y += (target - y0) * Math.min(1, dt * 3.2);
    pk.glow.position.y = pk.obj.position.y + 0.3;
    if (y0 > surf + 0.2 && pk.obj.position.y <= surf + 0.04) {
      ripple(pk.pos.x, pk.pos.z, 0.11);
      splash(pk.pos.x, surf, pk.pos.z, 5, 1);
    }
  }
}
