// Blizzard days. None on day 0. From day 1, a 30% roll at a random hour.
// One real minute of warning, then a storm of at most 8 real minutes.
// A storm that crosses midnight cancels the next day's roll.
import { G, notify } from './state';
import { shelterProtects, shelterKeepsFire } from './shelter';
import { fires } from './entities';

type Phase = 'idle' | 'warn' | 'storm';

let phase: Phase = 'idle';
let warnLeft = 0;
let stormLeft = 0;
let hourAt = -1;
let rolledFor = -1;
let skipDay = -1;
let seenDay = -1;
let prevH = 0;
let dmgAcc = 0;
let snuffTold = false;
/** 0..1 storm bed: slow fade in once per blizzard, slow fade out with the veil */
let bed = 0;
/** 0..1 while the player is sheltered; the vignette uses this at a medium rate */
let cover = 0;

const FADE_SLOW = 9;
const FADE_MED = 0.85;

function approach(cur: number, goal: number, dt: number, tau: number) {
  if (dt <= 0) return cur;
  return cur + (goal - cur) * (1 - Math.exp(-dt / tau));
}

function tickAtmosphere(dt: number) {
  const storm = phase === 'storm';
  bed = approach(bed, storm ? 1 : 0, dt, FADE_SLOW);
  const wantCover = storm && shelterProtects() ? 1 : 0;
  cover = approach(cover, wantCover, dt, FADE_MED);
  if (!storm && bed < 0.001) { bed = 0; cover = 0; }
}

/** slow storm amount for the wind bed. Unaffected by stepping into shelter. */
export function blizzardBed() { return bed; }
/** restricted vignette: slow with the storm, medium fade while sheltered */
export function blizzardVeil() { return bed * (1 - cover); }

function snuffFires() {
  let hit = false;
  for (const f of fires) {
    if (f.raider || f.fuel <= 0) continue;
    if (shelterKeepsFire(f.pos.x, f.pos.y, f.pos.z)) continue;
    f.fuel = 0;
    f.light.on = false;
    hit = true;
  }
  if (hit && !snuffTold) {
    snuffTold = true;
    notify('La bufera ha spento il tuo falò', 'bad');
  }
}

function banner(left: number | null) {
  const el = document.getElementById('h-blizzard');
  if (!el) return;
  if (left == null) { el.hidden = true; return; }
  const s = Math.max(0, left);
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  el.hidden = false;
  el.innerHTML = `<b>VENTO GELIDO</b><span>${m}M ${String(sec).padStart(2, '0')}s all'arrivo della Bufera...</span>`;
}

function holdWeather() {
  const W = G.weather;
  W.kind = 'Bufera di neve';
  W.icon = '❄️';
  W.wind = 1; W.snow = 1; W.fog = 0.8; W.tempOff = -9;
  W.target = { wind: 1, snow: 1, fog: 0.8, tempOff: -9 };
  W.next = 30;
}

function roll() {
  rolledFor = G.day;
  prevH = G.hour;
  if (G.day === skipDay) { hourAt = -1; return; }
  hourAt = Math.random() < 0.3 ? 0.05 + Math.random() * 23.9 : -1;
}

function startWarn() {
  hourAt = -1;
  phase = 'warn';
  warnLeft = 60;
  dmgAcc = 0;
  notify('Il vento sta gelando... sta per arrivare una bufera!', 'bad');
  banner(60);
}

function startStorm() {
  phase = 'storm';
  stormLeft = 90 + Math.random() * (8 * 60 - 90);
  banner(null);
  holdWeather();
  snuffFires();
  notify('La bufera è qui.', 'bad');
}

function endStorm(tell: boolean) {
  phase = 'idle';
  warnLeft = 0;
  stormLeft = 0;
  dmgAcc = 0;
  snuffTold = false;
  banner(null);
  if (tell) {
    notify('La bufera si placa.', 'info');
    G.weather.next = 0;
  }
}

export function resetBlizzard() {
  phase = 'idle';
  warnLeft = 0;
  stormLeft = 0;
  hourAt = -1;
  rolledFor = -1;
  skipDay = -1;
  seenDay = G.day;
  prevH = G.hour;
  dmgAcc = 0;
  snuffTold = false;
  bed = 0;
  cover = 0;
  banner(null);
}

/** warning and the storm itself: no new animals, and the ones already out are fleeing */
export function faunaSuspended() { return phase === 'warn' || phase === 'storm'; }
/** while this is true the sky stays a blizzard and the old random storms stay off */
export function blizzardLocksWeather() { return phase === 'storm'; }

/** real seconds. returns a death cause when the cold takes the last health */
export function updateBlizzard(dt: number): string | null {
  if (G.mode !== 'play') return null;
  if (seenDay !== G.day) {
    if (seenDay >= 0 && (phase === 'warn' || phase === 'storm')) skipDay = G.day;
    seenDay = G.day;
    if (phase === 'idle') rolledFor = -1;
  }
  if (G.day < 1) {
    if (phase !== 'idle') endStorm(false);
    else banner(null);
    tickAtmosphere(dt);
    return null;
  }
  if (phase === 'idle' && rolledFor !== G.day) roll();
  if (phase === 'warn') {
    warnLeft -= dt;
    banner(Math.max(0, warnLeft));
    if (warnLeft <= 0) startStorm();
  } else if (phase === 'storm') {
    banner(null);
    holdWeather();
    snuffFires();
    stormLeft -= dt;
    if (stormLeft <= 0) endStorm(true);
    else if (!(G.nearFire > 0.02) && !shelterProtects()) {
      dmgAcc += dt;
      if (dmgAcc >= 2) {
        dmgAcc -= 2;
        G.stats.hp = Math.max(0, G.stats.hp - 1);
        G.afflict = true;
        if (G.stats.hp <= 0) { tickAtmosphere(dt); return 'Bufera'; }
      }
    } else dmgAcc = 0;
  } else {
    banner(null);
    if (hourAt >= 0 && prevH < hourAt && G.hour >= hourAt) startWarn();
    prevH = G.hour;
  }
  tickAtmosphere(dt);
  return null;
}
