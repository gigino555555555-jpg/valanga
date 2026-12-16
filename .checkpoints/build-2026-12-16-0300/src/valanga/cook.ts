// Meat on the campfire. Cook time is in-game minutes (gameDelta).
// Flip window and the time to pick up ready meat are wall-clock seconds.
import * as THREE from 'three';
import { G, notify } from './state';
import { fires, type Fire } from './entities';
import { sfx } from './audio';
import { gameDelta } from './time';

const COOK = 40 * 60;
const WINDOW = 20;
const BURN = 2 * 60;
const MARKS = [35, 30, 25, 20, 15, 10, 5].map((m) => m * 60);

export interface CookView {
  x: number; y: number; z: number;
  phase: 'cook' | 'flip' | 'ready';
  k: number;
  label: string;
}

interface Job {
  fire: Fire;
  phase: 'cook' | 'flip' | 'ready';
  left: number;
  window: number;
  ripe: number;
  flips: number;
  mesh: THREE.Group;
  mat: THREE.MeshStandardMaterial;
  spin: number;
  spinTo: number;
}

let job: Job | null = null;

function hms(sec: number) {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(h)}:${p(m)}:${p(s)}`;
}
function mmss(sec: number) {
  sec = Math.max(0, Math.ceil(sec));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(sec / 60))}:${p(sec % 60)}`;
}
function meatMesh() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x8d3328, roughness: 0.78, metalness: 0.02, emissive: 0x2a0c08, emissiveIntensity: 0.45 });
  const a = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), mat);
  a.scale.set(1.45, 0.38, 0.95);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 7), mat);
  b.scale.set(1.15, 0.42, 0.8);
  b.position.set(0.11, 0.015, 0.02);
  g.add(a, b);
  return { g, mat };
}
function blackSmoke(f: Fire) {
  const p = f.pos;
  for (let i = 0; i < 16; i++) {
    G.smoke.emit({
      x: p.x + (Math.random() - 0.5) * 0.35,
      y: p.y + 0.35 + Math.random() * 0.2,
      z: p.z + (Math.random() - 0.5) * 0.35,
      vy: 0.9 + Math.random() * 1.3,
      vx: (Math.random() - 0.5) * 0.35,
      vz: (Math.random() - 0.5) * 0.35,
      max: 2.4 + Math.random() * 1.2,
      s0: 0.28, s1: 1.7,
      r: 0.05, g: 0.05, b: 0.05, a: 0.62, drag: 0.35,
    });
  }
}
function clearJob() {
  if (!job) return;
  job.mesh.removeFromParent();
  job.mesh.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.geometry?.dispose();
  });
  job.mat.dispose();
  job = null;
}
function burn() {
  if (!job) return;
  blackSmoke(job.fire);
  clearJob();
  notify('Hai bruciato la carne!', 'bad');
}

export function cookBusy() { return !!job; }

export function cookFire(): { x: number; z: number } | null {
  if (!job || job.fire.fuel <= 0) return null;
  return { x: job.fire.pos.x, z: job.fire.pos.z };
}

export function beginCook(fire: Fire) {
  if (job || !fire || fire.fuel <= 0) return false;
  const { g, mat } = meatMesh();
  g.position.set(fire.pos.x, fire.pos.y + 0.38, fire.pos.z);
  G.scene.add(g);
  job = { fire, phase: 'cook', left: COOK, window: 0, ripe: 0, flips: 0, mesh: g, mat, spin: 0, spinTo: 0 };
  return true;
}

export function cookView(): CookView | null {
  if (!job) return null;
  const p = job.fire.pos;
  const base = { x: p.x, y: p.y + 1.35, z: p.z };
  if (job.phase === 'flip') return { ...base, phase: 'flip', k: Math.max(0, job.window / WINDOW), label: `GIRA LA CARNE [Q] • ${mmss(job.window)}` };
  if (job.phase === 'ready') {
    const left = Math.max(0, BURN - job.ripe);
    return { ...base, phase: 'ready', k: left / BURN, label: `CARNE PRONTA [Q] • ${mmss(left)}` };
  }
  return { ...base, phase: 'cook', k: 1 - job.left / COOK, label: `CUCINANDO LA CARNE • ${hms(job.left)}` };
}

export function cookHint(x: number, z: number) {
  if (!job) return '';
  if (Math.hypot(job.fire.pos.x - x, job.fire.pos.z - z) > 3.2) return '';
  if (job.phase === 'flip') return 'Q: gira la carne prima che bruci';
  if (job.phase === 'ready') return 'Q: prendi la carne cotta';
  return '';
}

/** Q beside the fire. 'take' means the meat left the coals and belongs in the pack. */
export function pressCook(x: number, z: number): 'flip' | 'take' | null {
  if (!job) return null;
  if (Math.hypot(job.fire.pos.x - x, job.fire.pos.z - z) > 3.2) return null;
  if (job.phase === 'flip') {
    job.phase = 'cook';
    job.window = 0;
    job.flips++;
    job.spinTo += Math.PI;
    sfx.sizzle();
    return 'flip';
  }
  if (job.phase === 'ready') {
    clearJob();
    return 'take';
  }
  return null;
}

export function updateCook(simDt: number, realDt: number) {
  if (!job || (simDt <= 0 && realDt <= 0)) return;
  const gdt = gameDelta(simDt);
  const vis = realDt > 0 ? realDt : simDt;
  const p = job.fire.pos;
  job.mesh.position.set(p.x, p.y + 0.38 + Math.sin(G.t * 3.2) * 0.008, p.z);
  job.spin += (job.spinTo - job.spin) * Math.min(1, vis * 7);
  job.mesh.rotation.z = job.spin;
  const done = 1 - job.left / COOK;
  job.mat.color.setRGB(0.55 - done * 0.28, 0.18 - done * 0.06, 0.12 - done * 0.05);
  if (job.phase === 'cook' && Math.random() < vis * 2.5) {
    G.add.emit({ x: p.x + (Math.random() - 0.5) * 0.12, y: p.y + 0.42, z: p.z + (Math.random() - 0.5) * 0.12, vy: 0.7 + Math.random() * 0.4, max: 0.28, s0: 0.04, s1: 0.01, r: 1, g: 0.72, b: 0.28, a: 0.7, drag: 0.6 });
  }
  if (job.phase === 'cook') {
    job.left = Math.max(0, job.left - gdt);
    const mark = MARKS[job.flips];
    if (mark !== undefined && job.left <= mark) {
      job.left = mark;
      job.phase = 'flip';
      job.window = WINDOW;
      notify('Controlla la carne sul fuoco!', 'bad');
      sfx.sizzle();
      return;
    }
    if (job.left <= 0) { job.phase = 'ready'; job.ripe = 0; job.left = 0; }
  } else if (job.phase === 'flip') {
    job.window -= realDt;
    if (job.window <= 0) burn();
  } else if (job.phase === 'ready') {
    job.ripe += realDt;
    if (job.ripe >= BURN) burn();
  }
}

export function cookSave() {
  if (!job) return null;
  const f = job.fire;
  return {
    x: Math.round(f.pos.x * 10) / 10, z: Math.round(f.pos.z * 10) / 10,
    phase: job.phase, left: Math.round(job.left), win: Math.round(job.window), ripe: Math.round(job.ripe), flips: job.flips,
  };
}

export function cookLoad(raw: unknown) {
  clearJob();
  if (!raw || typeof raw !== 'object') return;
  const o = raw as Record<string, unknown>;
  const x = typeof o.x === 'number' ? o.x : 0;
  const z = typeof o.z === 'number' ? o.z : 0;
  let best: Fire | null = null, bd = 1.8;
  for (const f of fires) {
    const d = Math.hypot(f.pos.x - x, f.pos.z - z);
    if (d < bd) { bd = d; best = f; }
  }
  if (!best || !beginCook(best) || !job) return;
  const phase = o.phase === 'flip' || o.phase === 'ready' ? o.phase : 'cook';
  job.phase = phase;
  job.left = Math.max(0, Math.min(COOK, typeof o.left === 'number' ? o.left : COOK));
  job.window = Math.max(0, Math.min(WINDOW, typeof o.win === 'number' ? o.win : 0));
  job.ripe = Math.max(0, typeof o.ripe === 'number' ? o.ripe : 0);
  job.flips = Math.max(0, Math.min(MARKS.length, typeof o.flips === 'number' ? o.flips : 0));
  job.spin = job.flips * Math.PI;
  job.spinTo = job.spin;
}
