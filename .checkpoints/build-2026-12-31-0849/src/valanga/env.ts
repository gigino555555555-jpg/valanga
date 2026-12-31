import * as THREE from 'three';
import { G, notify } from './state';
import { sharedUniforms } from './terrain';
import { lerp, smooth, clamp } from './util';
import { level, PresetKey } from './leveldata';
import { gameDelta } from './time';
import { updateFoliageWind } from './foliagewind';
import { blizzardLocksWeather } from './blizzard';
import { sunShadowDue, sunShadowHoldAfter } from './shadowbudget';

// height-aware fog for every built-in material
export function patchFog() {
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  C.fog_pars_vertex = `#ifdef USE_FOG
varying float vFogDepth; varying vec3 vFogWPos;
#endif`;
  C.fog_vertex = `#ifdef USE_FOG
vFogDepth = - mvPosition.z;
#ifdef USE_INSTANCING
vFogWPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
vFogWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif
#endif`;
  C.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogWPos;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear; uniform float fogFar;
#endif
#endif`;
  C.fog_fragment = `#ifdef USE_FOG
#ifdef FOG_EXP2
float hfac = exp(-max(vFogWPos.y + 2.0, 0.0) * 0.07) * 0.9 + 0.3;
float nz = 1.0 + 0.3 * sin(vFogWPos.x * 0.045 + vFogWPos.z * 0.031) * sin(vFogWPos.z * 0.052 - vFogWPos.x * 0.023);
float fogFactor = 1.0 - exp(- fogDensity * fogDensity * vFogDepth * vFogDepth * hfac * nz);
#else
float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
#endif
gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
#endif`;
}

export const env = {
  sun: null as unknown as THREE.DirectionalLight,
  hemi: null as unknown as THREE.HemisphereLight,
  fog: null as unknown as THREE.FogExp2,
  sunDir: new THREE.Vector3(),
  sunCol: new THREE.Color(),
  moonDir: new THREE.Vector3(0.2, 0.4, 0.1),
  moonCol: new THREE.Color(0.45, 0.55, 0.75),
  light: 1, // overall ambient level 0..1
  night: 0,
  shaftI: 0, interiorI: 0,
  fogCol: new THREE.Color(),
  contrast: 1.08, sat: 0.88, cold: 0.5,
};
/** half width of the area around the player covered by the sun's shadow map (metres) */
const SH_R = 28;
/** how far the sun's shadow camera sits from the player along the light: far enough to see trees a long way up-sun, whose shadows reach us when the sun is low */
const LD = 140;
const UPV = new THREE.Vector3(0, 1, 0), _lr = new THREE.Vector3(), _lu = new THREE.Vector3();
let dark = 0; // how deep the sun's shadows are right now (0 = soft overcast light, 1 = clear low sun)
export function makeLights(scene: THREE.Scene) {
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  // 1536 over 56 m is about 3.6 cm per texel. A small step down from 2048: the camera is too far for the extra texels.
  // The same map is the moon's when the moon is the key light.
  const sm = Math.min(1536, G.renderer.capabilities.maxTextureSize);
  sun.shadow.mapSize.set(sm, sm);
  const c = sun.shadow.camera;
  c.left = -SH_R; c.right = SH_R; c.top = SH_R; c.bottom = -SH_R; c.near = 1; c.far = LD * 2 + 20;
  sun.shadow.bias = -0.0001; sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 1.6;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  scene.add(sun); scene.add(sun.target);
  const hemi = new THREE.HemisphereLight(0xbcd0ea, 0x8a96a8, 1);
  scene.add(hemi);
  env.sun = sun; env.hemi = hemi;
  env.fog = new THREE.FogExp2(0xaab8c8, 0.012);
  scene.fog = env.fog;
}

export const WEATHERS = [
  { kind: 'Sereno', icon: '☀️', wind: 0.12, snow: 0.0, fog: 0.15, tempOff: 2, w: 2 },
  { kind: 'Nevicata leggera', icon: '🌨️', wind: 0.3, snow: 0.45, fog: 0.35, tempOff: 0, w: 3 },
  { kind: 'Nebbia fitta', icon: '🌫️', wind: 0.06, snow: 0.08, fog: 1.0, tempOff: -1, w: 2 },
  { kind: 'Vento gelido', icon: '💨', wind: 0.85, snow: 0.18, fog: 0.25, tempOff: -5, w: 2 },
  { kind: 'Bufera di neve', icon: '❄️', wind: 1.0, snow: 1.0, fog: 0.8, tempOff: -9, w: 1.2 },
];
const tmpC = new THREE.Color(), tmpC2 = new THREE.Color();
const NIGHT_SKY = new THREE.Color(0x071426);
const envTop = new THREE.Color(), envHor = new THREE.Color();
let skyBake: ((top: THREE.Color, hor: THREE.Color) => void) | null = null;
/** the PMREM sky probe is rebuilt from these two colours as the day turns */
export function bindSkyBake(fn: (top: THREE.Color, hor: THREE.Color) => void) { skyBake = fn; }
const STORM_NIGHT = new THREE.Color(0x3c4a5e), FOG_STORM = new THREE.Color(0xdfe6ee);
const shadowAt = new THREE.Vector3(1e9, 1e9, 1e9);
const shadowDir = new THREE.Vector3();
let shadowHold = 0;
export function updateEnv(dt: number, center: THREE.Vector3) {
  // one shared clock: gameDelta follows HOUR_SECONDS and clock.extra
  G.hour += gameDelta(dt) / 3600;
  if (G.hour >= 24) { G.hour -= 24; G.day++; notify(`Giorno ${G.day}. Sei ancora vivo.`, 'good'); }
  // weather. Blizzards are scheduled by the day (see blizzard.ts), never by this roll.
  const W = G.weather;
  if (blizzardLocksWeather()) {
    const pick = WEATHERS[4];
    if (W.kind !== pick.kind) {
      W.kind = pick.kind; W.icon = pick.icon;
      W.wind = pick.wind; W.snow = pick.snow; W.fog = pick.fog; W.tempOff = pick.tempOff;
      W.target = { wind: pick.wind, snow: pick.snow, fog: pick.fog, tempOff: pick.tempOff };
    }
    W.next = Math.max(W.next, 4);
  } else {
    W.next -= dt;
    if (W.next <= 0) {
      const pool = WEATHERS.filter((w) => w.kind !== W.kind && w.kind !== 'Bufera di neve');
      const tot = pool.reduce((a, b) => a + b.w, 0);
      let r = Math.random() * tot, pick = pool[0];
      for (const w of pool) { r -= w.w; if (r <= 0) { pick = w; break; } }
      W.kind = pick.kind; W.icon = pick.icon; W.target = { wind: pick.wind, snow: pick.snow, fog: pick.fog, tempOff: pick.tempOff };
      W.next = 160 + Math.random() * 200;
      if (pick.kind === 'Nebbia fitta') notify('La nebbia sale dalla valle.', 'info');
      else if (pick.kind === 'Vento gelido') notify('Si alza un vento gelido.', 'bad');
    }
  }
  const k = Math.min(1, dt * 0.08);
  W.wind = lerp(W.wind, W.target.wind, k); W.snow = lerp(W.snow, W.target.snow, k); W.fog = lerp(W.fog, W.target.fog, k); W.tempOff = lerp(W.tempOff, W.target.tempOff, k);
  const gust = 1 + Math.sin(G.t * 0.7) * 0.25 + Math.sin(G.t * 2.3) * 0.12;
  G.windDir.set(Math.cos(G.t * 0.01) * 0.9 + 0.3, 0, Math.sin(G.t * 0.013) * 0.6 + 0.4).normalize();
  G.windVec.copy(G.windDir).multiplyScalar(W.wind * 6 * gust);
  sharedUniforms.uWindV.value.copy(G.windDir).multiplyScalar(W.wind * gust);
  updateFoliageWind(dt, W.wind, G.windDir);
  // same scale as the gauge (Calmo / Fresco / Forte / Bufera): calm sways slowly, a blizzard plays at full speed
  const gauge = Math.min(1, G.windVec.length() / 7);
  sharedUniforms.uWindT.value += dt * (0.16 + Math.pow(gauge, 1.15) * 0.92);
  // light: blend the four editable looks (morning, afternoon, evening, night) around the clock
  const h = G.hour;
  const L = sampleLight(h);
  const dayness = smooth(0.15, 1.6, L.sunI);
  const sunUp = dayness;
  env.night = 1 - dayness;
  const overcast = clamp(W.fog * 0.55 + W.snow * 0.45, 0, 1);
  const sunI = L.sunI * (1 - overcast * 0.55);
  const moonI = L.moonI * (1 - overcast * 0.5);
  const useSun = sunI >= moonI;
  // when the sun and the moon swap the job of key light, the shadows would swing round in one frame: fade out and back in instead
  const swap = smooth(0, 0.35, Math.abs(sunI - moonI) / Math.max(0.05, sunI, moonI));
  const az = THREE.MathUtils.degToRad(useSun ? L.sunAz : L.moonAz), el = THREE.MathUtils.degToRad(useSun ? L.sunEl : L.moonEl);
  env.sunDir.set(Math.cos(el) * Math.sin(az), Math.max(0.17, Math.sin(el)), Math.cos(el) * Math.cos(az)).normalize();
  env.sunCol.copy(L.sunCol);
  env.sun.intensity = (useSun ? sunI : moonI) * swap;
  env.sun.color.copy(useSun ? L.sunCol : L.moonCol);
  // the shadow map is snapped to whole texels in the light's own axes, so shadows do not crawl or shimmer while you walk or the sun moves
  const ts = (SH_R * 2) / env.sun.shadow.mapSize.x;
  const rgt = _lr.crossVectors(UPV, env.sunDir).normalize(), upl = _lu.crossVectors(env.sunDir, rgt).normalize();
  const tg = env.sun.target.position.copy(center);
  const a1 = tg.dot(rgt), b1 = tg.dot(upl);
  tg.addScaledVector(rgt, Math.round(a1 / ts) * ts - a1).addScaledVector(upl, Math.round(b1 / ts) * ts - b1);
  env.sun.position.copy(tg).addScaledVector(env.sunDir, LD);
  // 25 Hz standing, walking or running. The texel snap keeps the map from crawling between redraws.
  shadowHold += dt;
  const moved2 = tg.distanceToSquared(shadowAt);
  const turned = env.sunDir.distanceToSquared(shadowDir) > 1e-5;
  if (sunShadowDue(moved2, turned, shadowHold, dt)) {
    shadowAt.copy(tg);
    shadowDir.copy(env.sunDir);
    env.sun.shadow.needsUpdate = true;
    if (G.renderer) G.renderer.shadowMap.needsUpdate = true;
    shadowHold = sunShadowHoldAfter(shadowHold, moved2);
  }
  const maz = THREE.MathUtils.degToRad(L.moonAz), mel = THREE.MathUtils.degToRad(L.moonEl);
  env.moonDir.set(Math.cos(mel) * Math.sin(maz), Math.sin(mel), Math.cos(mel) * Math.cos(maz)).normalize();
  env.moonCol.copy(L.moonCol).multiplyScalar(Math.max(0, L.moonI) * 2.4);
  // ambient
  env.hemi.color.copy(L.sky);
  env.hemi.groundColor.copy(L.ground);
  // deeper shadows: under a clear sun the sky fill that lights the shaded side is turned down and the sun made a little
  // stronger, so lit snow keeps its brightness while shade falls dark and blue; overcast light stays soft, indoors keeps its fill
  const darkT = dayness * (1 - overcast) * (G.insideB ? 0.35 : 1);
  dark += (darkT - dark) * Math.min(1, dt * 2);
  env.hemi.intensity = (L.ambI + overcast * 0.35 * dayness) * (1 - dark * 0.55);
  G.scene.environmentIntensity = L.envI * (1 + overcast * 0.3) * (1 - dark * 0.7);
  // ice (and only the shared sky probe) follows the real atmosphere: pale day, deep blue at night
  envTop.copy(L.sky).lerp(NIGHT_SKY, env.night * 0.92);
  envHor.copy(L.fogCol).lerp(NIGHT_SKY, env.night * 0.78);
  skyBake?.(envTop, envHor);
  if (useSun) env.sun.intensity *= 1 + dark * 0.75;
  env.light = lerp(0.18, 1, dayness);
  // fog (storms whiten the air by day, turn it grey-blue at night)
  const fc = env.fogCol.copy(L.fogCol).lerp(tmpC2.copy(STORM_NIGHT).lerp(FOG_STORM, dayness), W.snow * W.snow * 0.85);
  env.fog.color.copy(fc);
  env.fog.density = L.fogDen + W.fog * 0.017 + W.snow * 0.006;
  if (W.kind === 'Nebbia fitta') env.fog.density *= 1.1;
  if (G.scene.background instanceof THREE.Color) G.scene.background.copy(fc);
  // god rays strongest when the sun is low and there is haze
  env.shaftI = L.shafts * dayness * (0.45 + W.fog * 0.6) * (1 - W.snow * 0.6);
  env.interiorI = dayness * (1 - overcast * 0.6);
  env.contrast = L.contrast * (1 + dark * 0.04); env.sat = L.sat; env.cold = L.cold;
  // temperature
  const daily = -11 + 7 * Math.sin(((h - 9) / 24) * Math.PI * 2);
  G.outsideT = daily + W.tempOff - (1 - sunUp) * 3 - (W.snow < 0.1 && sunUp < 0.5 ? 2 : 0);
  // shader uniforms
  sharedUniforms.uSunDir.value.copy(env.sunDir);
  sharedUniforms.uSunCol.value.copy(env.sun.color).multiplyScalar(Math.min(1.5, env.sun.intensity * 0.45));
  G.renderer.toneMappingExposure = L.exposure * (1 + dark * 0.1);
}

// ---- light presets blended around the clock ----
export interface LightSample {
  sunAz: number; sunEl: number; sunI: number; sunCol: THREE.Color; moonAz: number; moonEl: number; moonI: number; moonCol: THREE.Color;
  sky: THREE.Color; ground: THREE.Color; ambI: number; envI: number; fogCol: THREE.Color; fogDen: number; exposure: number; contrast: number; sat: number; cold: number; shafts: number;
}
const LS: LightSample = {
  sunAz: 0, sunEl: 0, sunI: 0, sunCol: new THREE.Color(), moonAz: 0, moonEl: 0, moonI: 0, moonCol: new THREE.Color(),
  sky: new THREE.Color(), ground: new THREE.Color(), ambI: 0, envI: 0.5, fogCol: new THREE.Color(), fogDen: 0, exposure: 1, contrast: 1, sat: 1, cold: 0.5, shafts: 1,
};
const cA = new THREE.Color(), cB = new THREE.Color();
const angLerp = (a: number, b: number, t: number) => { let d = ((b - a) % 360 + 540) % 360 - 180; return a + d * t; };
/** the night look holds until 3 hours before the morning one; every other gap is a smooth blend */
export function sampleLight(hour: number): LightSample {
  const P = level.light;
  const pts: [number, PresetKey][] = [
    [P.mattina.h - 3, 'notte'], [P.mattina.h, 'mattina'], [P.pomeriggio.h, 'pomeriggio'], [P.sera.h, 'sera'], [P.notte.h, 'notte'],
  ];
  let a = pts[pts.length - 1], b = pts[0], t = 0;
  const hh = ((hour % 24) + 24) % 24;
  let found = false;
  for (let i = 0; i < pts.length - 1; i++) {
    if (hh >= pts[i][0] && hh < pts[i + 1][0]) { a = pts[i]; b = pts[i + 1]; t = (hh - a[0]) / Math.max(0.01, b[0] - a[0]); found = true; break; }
  }
  if (!found) { a = pts[pts.length - 1]; b = pts[0]; t = 0; } // night plateau
  t = t * t * (3 - 2 * t);
  const pa = P[a[1]], pb = P[b[1]];
  const n = (k: 'sunI' | 'moonI' | 'ambI' | 'envI' | 'fogDen' | 'exposure' | 'contrast' | 'sat' | 'cold' | 'shafts' | 'sunEl' | 'moonEl') => pa[k] + (pb[k] - pa[k]) * t;
  const c = (k: 'sunCol' | 'moonCol' | 'sky' | 'ground' | 'fogCol', out: THREE.Color) => out.copy(cA.set(pa[k])).lerp(cB.set(pb[k]), t);
  LS.sunAz = angLerp(pa.sunAz, pb.sunAz, t); LS.moonAz = angLerp(pa.moonAz, pb.moonAz, t);
  LS.sunEl = n('sunEl'); LS.moonEl = n('moonEl'); LS.sunI = n('sunI'); LS.moonI = n('moonI'); LS.ambI = n('ambI'); LS.envI = n('envI');
  LS.fogDen = n('fogDen'); LS.exposure = n('exposure'); LS.contrast = n('contrast'); LS.sat = n('sat'); LS.cold = n('cold'); LS.shafts = n('shafts');
  c('sunCol', LS.sunCol); c('moonCol', LS.moonCol); c('sky', LS.sky); c('ground', LS.ground); c('fogCol', LS.fogCol);
  return LS;
}
