import * as THREE from 'three';
import { Grid, Stack } from './items';
import type { Particles, Tracks, LightPool } from './fx';

export const STAMINA_MAX = 150;

export const G = {
  scene: null as unknown as THREE.Scene,
  camera: null as unknown as THREE.PerspectiveCamera,
  renderer: null as unknown as THREE.WebGLRenderer,
  add: null as unknown as Particles, // additive particles (fire)
  smoke: null as unknown as Particles, // alpha particles
  tracks: null as unknown as Tracks,
  lights: null as unknown as LightPool,
  t: 0, // seconds since start
  hour: 7.6, day: 1,
  weather: { kind: 'Sereno', icon: '☀️', wind: 0.2, snow: 0.12, fog: 0.35, tempOff: 0, target: { wind: 0.2, snow: 0.12, fog: 0.35, tempOff: 0 }, next: 240 },
  windDir: new THREE.Vector3(1, 0, 0.4).normalize(),
  windVec: new THREE.Vector3(),
  outsideT: -8,
  stats: { hp: 72, warmth: 55, stamina: STAMINA_MAX, food: 70, water: 65 },
  inv: new Grid(4, 3, 'Inventario'),
  worn: { jacket: null as Stack | null, suit: null as Stack | null, bag: null as Stack | null, backpack: null as Stack | null },
  axeDur: 70,
  torchFuel: 0, torchLit: false,
  held: 'none' as 'axe' | 'rifle' | 'bow' | 'none',
  mode: 'title' as 'title' | 'play' | 'dead' | 'menu',
  uiOpen: '' as '' | 'inv' | 'craft' | 'fire' | 'pause',
  insideB: null as null | { name: string; shelter: number },
  nearFire: 0, nearShelter: false,
  flags: { fire: false, shelter: false, foundCar: false, cabin: false, repaired: false, drove: false, vehicleInspected: false, noteRead: false } as Record<string, boolean>,
  car: { battery: false, parts: 0, fuelIn: false },
  deathCause: '',
  isTouch: false,
  shake: 0, flash: 0,
  quality: 2,
  killed: 0,
  snowEff: 0,
  /** 0 dry, 1 soaked (in the pond or still wet after climbing out) */
  wet: 0,
  inWater: false,
  waterD: 0,
  /** future XP. Defaults stay at 0 so today's shots do not get easier. */
  skills: { headshotStabilityBonus: 0, headshotCapBonus: 0 },
  /** aim charge 0..1, resulting headshot chance, seconds left on the confirmed-crit flash, hitmarker time, and whether the shot line is blocked */
  aim: { steadiness: 0, chance: 0.08, crit: 0, mark: 0, blocked: false },
  /** bow draw 0..1. Nock is the wait before the next draw. Full is how long the string has been held at 1. Shake is the fatigue wobble on the sight. */
  bowCharge: 0,
  bowNock: 0,
  bowFull: 0,
  bowShake: 0,
  /** seconds of gameplay pause on a confirmed headshot. Real time, audio and the editor keep running. */
  hitStop: 0,
  /** seconds left on the impact camera kick (decays in real time) */
  hitShake: 0,
  hitMag: 0,
  /** micro kick on the player's own rifle shot or bow release. Real time. */
  shotKick: 0,
  shotKickDur: 0.08,
  shotKickAmp: 0,
  /** seconds left on the blow that just landed on the player */
  woundKick: 0,
  /** a rifle, an axe or the open storm has cut into his health. Clears only at full health. */
  afflict: false,
};
export function notify(msg: string, kind: 'good' | 'bad' | 'info' = 'info') {
  window.dispatchEvent(new CustomEvent('notify', { detail: { msg, kind } }));
}
