import { G } from './state';
import { ITEMS, Grid, Stack, RECIPES, type Recipe, WearSlot } from './items';
import { P, useStack, dropStack, unwear, canCraft, craft, nearLogs, nearFireObj, setHeld, toggleTorch } from './player';
import { inp, press, take } from './input';
import { car, carReady } from './vehicle';
import { noteOpen, closeNote, survivalPhase } from './objectives';
import { gateLine } from './gate';
import { sfx } from './audio';
import type { Container } from './entities';
import { shackPlacing, cancelShackPlace, insideFinishedShack } from './shack';
import { saveGame, saveInfo } from './save';
import { applyAo, applyRes, readAo, readRes, type AoLevel, type ResLevel } from './fx';
import { cookView } from './cook';
import { updateVitalRing } from './minimap';
import { itemIcon, slotIcon } from './icons';
import { treeCoverOn, setTreeCover } from './cover';
import * as THREE from 'three';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { clipByName, customRun, library, playCustomLibrary, stopCustomLibrary } from './customanims';

const $ = (h: string) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstElementChild as HTMLElement; };
const ico = (id: string, wide = false) => itemIcon(id, wide);
const root = () => document.getElementById('ui')!;
let hud: Record<string, HTMLElement> = {};

export function buildHUD() {
  const r = root();
  r.appendChild($(`<div class="hud-tr"><div class="temp" id="h-temp"></div><div class="wx" id="h-wx"></div><div class="sep"></div><div class="clock" id="h-clock"></div><div class="day" id="h-day"></div><div class="wind" id="h-wind"><svg viewBox="0 0 24 24" id="h-warr"><path d="M12 2 L18 20 L12 15 L6 20 Z" fill="#e8eef5"/></svg><div class="wb"><div id="h-wbar"></div></div><span id="h-wtxt"></span></div><div class="feel" id="h-feel"></div><div class="feed" id="h-feed"></div></div>`));
  const feedEl = document.getElementById('h-feed');
  if (feedEl) r.appendChild(feedEl);
  r.appendChild($(`<div id="h-blizzard" class="blizzard-banner" hidden><b>VENTO GELIDO</b><span>1M 00s all'arrivo della Bufera...</span></div>`));
  r.appendChild($(`<div class="obj desk-only" id="h-obj"></div>`));
  r.appendChild($(`<div class="prompt" id="h-prompt"></div>`));
  r.appendChild($(`<div id="h-reticle" class="reticle" hidden><i></i><i></i><i></i><i></i><b></b><b></b><b></b><b></b><s></s></div>`));
  r.appendChild($(`<div id="h-wound" class="wound-vig"></div>`));
  const btns = $(`<div class="btns"><button class="btn" id="bt-menu">≡ Menu <span class="desk-only">(Esc)</span></button><button class="btn" id="bt-inv"><span class="bic"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="6" height="6" fill="none" stroke="#e7c27a" stroke-width="1.3"/><rect x="9" y="1" width="6" height="6" fill="none" stroke="#e7c27a" stroke-width="1.3"/><rect x="1" y="9" width="6" height="6" fill="none" stroke="#e7c27a" stroke-width="1.3"/><rect x="9" y="9" width="6" height="6" fill="none" stroke="#e7c27a" stroke-width="1.3"/></svg></span> Inventario <span class="desk-only">(I)</span></button><button class="btn" id="bt-craft"><span class="bic">${itemIcon('hammer')}</span> Crafting <span class="desk-only">(C)</span></button></div>`);
  r.appendChild(btns);
  const hb = $(`<div class="hotbar" id="h-hot"></div>`);
  r.appendChild(hb);
  btns.querySelector('#bt-inv')!.addEventListener('click', () => toggle('inv'));
  btns.querySelector('#bt-craft')!.addEventListener('click', () => toggle('craft'));
  btns.querySelector('#bt-menu')!.addEventListener('click', () => { if (G.uiOpen === 'pause') closePanel(); else openPause(); sfx.click(); });
  for (const k of ['temp', 'wx', 'clock', 'day', 'feel', 'obj', 'prompt', 'hot', 'feed']) hud[k] = document.getElementById('h-' + k)!;
  window.addEventListener('notify', (e) => feed((e as CustomEvent).detail.msg, (e as CustomEvent).detail.kind));
  window.addEventListener('openInv', (e) => { openInv((e as CustomEvent).detail as Container); });
}
function feed(msg: string, kind: string) {
  const f = hud.feed; if (!f) return;
  const last = f.lastElementChild as HTMLElement | null;
  if (last && last.textContent === msg) return;
  const d = document.createElement('div'); d.className = kind; d.textContent = msg; f.appendChild(d);
  while (f.children.length > 5) f.firstElementChild!.remove();
  setTimeout(() => { d.style.opacity = '0'; setTimeout(() => d.remove(), 800); }, 4200);
}
// only equippable gear lives on the bar; food, water, bandages and fire are used from the backpack / crafting
const hotSlots: { key: string; label: string; icon: string; act: () => void; count: () => string; on: () => boolean; own: () => boolean; dur?: () => number }[] = [
  { key: '1', label: 'Ascia', icon: itemIcon('axe'), act: () => setHeld(G.held === 'axe' ? 'none' : 'axe'), count: () => '', on: () => G.held === 'axe', own: () => G.inv.count('axe') > 0, dur: () => G.axeDur },
  { key: '2', label: 'Fucile', icon: itemIcon('rifle'), act: () => setHeld(G.held === 'rifle' ? 'axe' : 'rifle'), count: () => String(G.inv.count('ammo')), on: () => G.held === 'rifle', own: () => G.inv.count('rifle') > 0 },
  { key: '3', label: 'Arco', icon: itemIcon('bow'), act: () => setHeld(G.held === 'bow' ? 'none' : 'bow'), count: () => String(G.inv.count('arrow')), on: () => G.held === 'bow', own: () => G.inv.count('bow') > 0, dur: () => { const it = G.inv.find('bow'); return it ? (it.dur ?? 100) : -1; } },
  { key: 'T', label: 'Torcia', icon: itemIcon('torch'), act: () => toggleTorch(), count: () => (G.inv.count('torch') ? String(G.inv.count('torch')) : ''), on: () => G.torchLit, own: () => G.torchLit || G.inv.count('torch') > 0, dur: () => (G.torchLit ? G.torchFuel : -1) },
];
let hotEls: HTMLElement[] = [];
function buildHot() {
  hud.hot.innerHTML = '';
  hotEls = hotSlots.map((s) => {
    const el = $(`<div class="slot" title="${s.label}"><span class="k">${s.key}</span>${s.icon}<span class="n"></span>${s.dur ? '<div class="dur"><i></i></div>' : ''}</div>`);
    el.addEventListener('click', () => { s.act(); sfx.click(); });
    hud.hot.appendChild(el);
    return el;
  });
}
const hh = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
let painShown = 0;
let painClock = 0;
function paintAim() {
  const ret = document.getElementById('h-reticle');
  const vig = document.getElementById('h-wound');
  const editing = document.body.classList.contains('dbg-on');
  const show = !editing && G.mode === 'play' && P.aiming && (G.held === 'rifle' || G.held === 'bow') && !G.uiOpen;
  if (ret) {
    ret.hidden = !show;
    if (show) {
      const cold = G.stats.warmth < 35;
      const fatigue = G.held === 'bow' ? (G.bowShake || 0) : 0;
      const jx = (cold ? Math.sin(G.t * 17) * 2.4 : 0) + Math.sin(G.t * 31) * fatigue;
      const jy = (cold ? Math.cos(G.t * 23) * 2.1 : 0) + Math.cos(G.t * 27) * fatigue;
      ret.style.left = `${inp.mouse.x + jx}px`;
      ret.style.top = `${inp.mouse.y + jy}px`;
      ret.style.setProperty('--steady', String(G.aim.steadiness || 0));
      ret.style.opacity = String(0.55 + (G.aim.steadiness || 0) * 0.45);
      ret.classList.toggle('hit', (G.aim.mark || 0) > 0);
      ret.classList.toggle('crit', G.aim.crit > 0);
      ret.classList.toggle('blocked', !!G.aim.blocked);
      ret.classList.toggle('cold', cold);
    }
  }
  const hp = Math.max(0, Math.min(100, G.stats.hp));
  if (hp >= 99.5) G.afflict = false;
  const want = G.afflict && G.mode === 'play' ? (100 - hp) / 100 : 0;
  const now = G.t;
  const dt = painClock > 0 ? Math.min(0.05, Math.max(0.001, now - painClock)) : 0.016;
  painClock = now;
  const rate = want > painShown ? 14 : 1.8;
  painShown += (want - painShown) * (1 - Math.exp(-rate * dt));
  if (painShown < 0.004) painShown = 0;
  const punch = G.afflict && G.woundKick > 0 ? (G.woundKick / 0.16) * 0.22 : 0;
  const sev = Math.min(1, painShown + punch);
  if (vig) {
    vig.style.opacity = sev > 0.012 && !editing ? String(0.22 + sev * 0.7) : '0';
    vig.style.setProperty('--sev', String(sev));
  }
  sfx.setWound(editing || G.mode !== 'play' ? 0 : sev);
}
const _bowPt = new THREE.Vector3();
/** small red draw bar, stuck just above the player's head */
export function paintBowCharge() {
  let el = document.getElementById('bow-charge');
  if (!el) {
    el = document.createElement('div');
    el.id = 'bow-charge';
    el.innerHTML = '<i></i>';
    el.hidden = true;
    (document.getElementById('ui') ?? document.body).appendChild(el);
  }
  const show = G.mode === 'play' && G.held === 'bow' && P.aiming && inp.mouse.right && !G.uiOpen && !document.body.classList.contains('dbg-on');
  if (!show || !G.camera || !G.renderer || !P.obj) { el.hidden = true; return; }
  const canvas = G.renderer.domElement;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (w < 8 || h < 8) { el.hidden = true; return; }
  _bowPt.set(P.obj.position.x, P.obj.position.y + 2.15, P.obj.position.z).project(G.camera);
  if (_bowPt.z > 1) { el.hidden = true; return; }
  const x = (_bowPt.x * 0.5 + 0.5) * w;
  const y = (-_bowPt.y * 0.5 + 0.5) * h;
  el.hidden = false;
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  const fill = el.firstElementChild as HTMLElement | null;
  const k = Math.max(0, Math.min(1, G.bowCharge || 0));
  if (fill) fill.style.width = `${(k * 100).toFixed(1)}%`;
  el.classList.toggle('full', k >= 0.995);
}
let tick = 0;
export function updateHUD() {
  stepCraftHold();
  tickStage();
  syncCookCard();
  paintAim();
  if (!hotEls.length) buildHot();
  if (tick++ % 6) return;
  const s = G.stats;
  updateVitalRing(s);
  hud.temp.textContent = `${(G.hour > 18 || G.hour < 7) && G.weather.kind === 'Sereno' ? '🌙' : G.weather.icon} ${Math.round(G.outsideT)}°C`;
  hud.wx.textContent = G.weather.kind;
  hud.clock.textContent = hh(G.hour);
  {
    // wind gauge: arrow points where the wind blows on screen (camera is turned 45 degrees)
    const s = Math.min(1, G.windVec.length() / 7);
    const d = G.windDir, sx = (d.x - d.z), sy = (d.x + d.z);
    const ang = Math.atan2(sx, -sy) * 180 / Math.PI;
    (document.getElementById('h-warr') as unknown as HTMLElement).style.transform = `rotate(${ang.toFixed(0)}deg)`;
    const bar = document.getElementById('h-wbar') as HTMLElement;
    bar.style.width = (s * 100).toFixed(0) + '%';
    bar.style.background = s > 0.75 ? '#e46' : s > 0.45 ? '#eb5' : '#9cd';
    (document.getElementById('h-wtxt') as HTMLElement).textContent = s > 0.75 ? 'Bufera' : s > 0.45 ? 'Forte' : s > 0.2 ? 'Fresco' : 'Calmo';
  }
  hud.day.textContent = 'Giorno ' + G.day + (G.hour > 20 || G.hour < 6 ? ' · Notte' : '');
  const where = P.inCar ? `Fuoristrada · benzina ${Math.round(car.fuel)}% · danni ${Math.round(100 - car.hp)}%` : insideFinishedShack() ? 'Nella baracca' : G.insideB ? 'Al riparo dal vento' : G.nearShelter ? 'Al riparo' : G.nearFire > 0.15 ? '🔥 Ti scaldi al fuoco' : '';
  const e = G.snowEff;
  const sn = P.inCar ? '' : e > 0.42 ? 'Cumulo di neve: affondi fino alle gambe, non puoi correre' : e > 0.24 ? 'Neve profonda: fatichi' : e > 0.12 ? 'Neve accumulata' : 'Neve leggera: sei agile';
  const wetLine = G.inWater ? 'In acqua gelida: congeli' : G.wet > 0.04 ? 'Bagnato: scaldati al fuoco' : '';
  hud.feel.textContent = [where, sn, wetLine].filter(Boolean).join(' · ');
  hotSlots.forEach((h, i) => {
    const el = hotEls[i];
    el.style.display = h.own() ? 'flex' : 'none';
    (el.querySelector('.n') as HTMLElement).textContent = h.count();
    el.classList.toggle('on', h.on());
    if (h.dur) { const d = h.dur(); const bar = el.querySelector('.dur') as HTMLElement; bar.style.display = d < 0 ? 'none' : 'block'; (bar.firstElementChild as HTMLElement).style.width = Math.max(0, d) + '%'; (bar.firstElementChild as HTMLElement).style.background = d < 25 ? '#d55' : '#9c6'; }
  });
  // prompt
  const key = P.promptKey || (G.isTouch ? 'Azione' : 'E');
  const wallMsg = gateLine();
  const wallEsc = wallMsg.replace(/[&<>]/g, (c) => c === '&' ? '&' : c === '<' ? '<' : '>');
  const wallHtml = wallMsg ? `<div class="p2 wallmsg">${wallEsc}</div>` : '';
  hud.prompt.innerHTML = wallHtml + (P.prompt ? `<div><span class="key">${key}</span>${P.prompt}</div>` : '') + (P.prompt3 ? `<div><span class="key">B</span>${P.prompt3}</div>` : '') + (P.prompt2 ? `<div class="p2">${G.isTouch ? P.prompt2.replace('Spazio / clic', 'Attacca').replace('Spazio', 'Attacca') : P.prompt2}</div>` : '');
  hud.prompt.style.display = G.mode === 'play' && !G.uiOpen && !noteOpen() ? 'block' : 'none';
  // objectives — one step at a time until the letter is closed
  const F = G.flags, o: [string, boolean][] = [];
  const phase = survivalPhase();
  if (phase === 'FIND_AXE') o.push(["Recupera l'ascia", false]);
  else if (phase === 'INSPECT_VEHICLE') o.push(['Ispeziona il mezzo', false]);
  else if (phase === 'SURVIVAL_CAMPFIRE') {
    o.push([`Legna da ardere ${Math.min(4, G.inv.count('firewood'))}/4`, G.inv.count('firewood') >= 4]);
    o.push([`Pietre ${Math.min(3, G.inv.count('stone'))}/3`, G.inv.count('stone') >= 3]);
    o.push(['Accendi un falò (Crafting)', false]);
  }
  else if (!F.cabin && !F.shelter) { o.push(['Riparati dal freddo', false]); o.push(['Trova la baita a ovest o costruisci un riparo', false]); }
  else if (!F.foundCar) { o.push(['Esplora la valle verso sud-est', false]); o.push(['Trova il fuoristrada vicino al fiume', false]); }
  else if (!F.repaired) {
    o.push(['Batteria (vecchia miniera, a sud)', G.car.battery || G.inv.count('battery') > 0]);
    o.push([`Pezzi di ricambio ${G.car.parts + G.inv.count('parts')}/2 (covo predoni, caverna)`, G.car.parts + G.inv.count('parts') >= 2]);
    o.push(['Benzina (capanno del cacciatore, oltre il fiume)', G.car.fuelIn || G.inv.count('fuel') > 0]);
  } else { o.push(['Sopravvivi al gelo — giorno ' + G.day, false]); o.push(['Trasporta tronchi col fuoristrada', car.logs.length > 0]); o.push(['Costruisci un riparo con un falò', F.shelter]); }
  hud.obj.innerHTML = '<h4>SOPRAVVIVENZA</h4>' + o.map(([t, d]) => `<div class="${d ? 'done' : ''}">${d ? '✔' : '◇'} ${t}</div>`).join('');
  const thermo = document.getElementById('inv-thermo');
  if (thermo) {
    thermo.textContent = thermoLine();
    const load = document.getElementById('inv-load');
    if (load) load.textContent = `Ingombro ${usedCells(G.inv)}/${G.inv.w * G.inv.h}`;
  }
  void carReady;
}

// ---------------- inventory ----------------
let panel: HTMLElement | null = null;
let openCont: Container | null = null;
let selected: { s: Stack; g: Grid } | null = null;
let grids: { g: Grid; el: HTMLElement; cell: number }[] = [];
export function toggle(which: 'inv' | 'craft') {
  if (G.mode !== 'play') return;
  if (G.uiOpen === which) closePanel(); else if (which === 'inv') openInv(null); else openCraft();
  sfx.click();
}
export function closePanel() { cancelCraftHold(); killStage(); panel?.remove(); panel = null; G.uiOpen = ''; openCont = null; selected = null; }
function usedCells(g: Grid) {
  let n = 0;
  for (const s of g.items) { const z = g.size(s); n += z.w * z.h; }
  return n;
}
function thermoLine() {
  const w = G.stats.warmth;
  const body = (33 + (w / 100) * 4.2).toFixed(1);
  const word = w < 20 ? 'Ipotermia' : w < 40 ? 'Freddo' : w < 65 ? 'Fresco' : 'Stabile';
  return `${word} · ${body}°C`;
}
function cellSize(cols: number) {
  const avail = Math.max(240, innerWidth * 0.96 - 640);
  const byW = Math.floor(avail / Math.max(1, cols));
  const byH = Math.floor((innerHeight * 0.56) / 4);
  return Math.max(28, Math.min(46, Math.min(byW, byH)));
}
const FULL_W = 8, FULL_H = 4;
function lockRegions(): { x: number; y: number; w: number; h: number; label: string }[] {
  const bag = !!G.worn.bag, pack = !!G.worn.backpack;
  if (bag && pack) return [];
  if (bag) return [{ x: 5, y: 0, w: 3, h: 4, label: 'RICHIEDE ZAINO' }];
  if (pack) return [{ x: 6, y: 0, w: 2, h: 4, label: 'RICHIEDE BORSA' }];
  return [
    { x: 0, y: 3, w: 4, h: 1, label: 'RICHIEDE BORSA' },
    { x: 4, y: 0, w: 1, h: 4, label: 'RICHIEDE BORSA' },
    { x: 5, y: 0, w: 3, h: 4, label: 'RICHIEDE ZAINO' },
  ];
}

let stageR: THREE.WebGLRenderer | null = null;
let stageScene: THREE.Scene | null = null;
let stageCam: THREE.PerspectiveCamera | null = null;
let stageRig: THREE.Object3D | null = null;
let stageSrc: THREE.Object3D[] = [];
let stageDst: THREE.Object3D[] = [];
let stageYaw = 0.35;
let stageDrag = false;
function killStage() {
  stageDrag = false;
  stageRig = null;
  stageSrc = [];
  stageDst = [];
  stageScene = null;
  stageCam = null;
  if (stageR) { stageR.dispose(); stageR = null; }
}
function mountStage(host: HTMLElement) {
  killStage();
  host.innerHTML = '<div class="stage-grid"></div><div class="stage-hint">trascina per ruotare</div>';
  if (!P.model) return;
  const canvas = document.createElement('canvas');
  host.prepend(canvas);
  const w = host.clientWidth || 200, h = host.clientHeight || 300;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.setSize(w, h, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(26, w / Math.max(1, h), 0.05, 80);
  const key = new THREE.DirectionalLight(0xd6e8ff, 3.4);
  key.position.set(-2.6, 4.4, 3.1);
  const rim = new THREE.DirectionalLight(0x9fd4ff, 2.2);
  rim.position.set(3.1, 2.4, -2.6);
  scene.add(key, rim, new THREE.HemisphereLight(0xc5d6e8, 0x16120e, 0.72), new THREE.AmbientLight(0x8aa0b8, 0.38));
  const rig = skClone(P.model);
  rig.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) mesh.frustumCulled = false;
  });
  scene.add(rig);
  const src: THREE.Object3D[] = [], dst: THREE.Object3D[] = [];
  const dstBy = new Map<string, THREE.Object3D>();
  const dstAnon: THREE.Object3D[] = [];
  rig.traverse((o: THREE.Object3D) => { if (o === rig) return; if (o.name) dstBy.set(o.name, o); else dstAnon.push(o); });
  const srcAnon: THREE.Object3D[] = [];
  P.model.traverse((o: THREE.Object3D) => {
    if (o === P.model) return;
    const hit = o.name ? dstBy.get(o.name) : undefined;
    if (hit) { src.push(o); dst.push(hit); }
    else if (!o.name) srcAnon.push(o);
  });
  const extra = Math.min(srcAnon.length, dstAnon.length);
  for (let i = 0; i < extra; i++) { src.push(srcAnon[i]); dst.push(dstAnon[i]); }
  for (let i = 0; i < src.length; i++) {
    dst[i].visible = src[i].visible;
    dst[i].position.copy(src[i].position);
    dst[i].quaternion.copy(src[i].quaternion);
    dst[i].scale.copy(src[i].scale);
  }
  rig.rotation.set(0, stageYaw, 0);
  rig.updateMatrixWorld(true);
  const box = new THREE.Box3();
  rig.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    if (mesh.isSkinnedMesh) box.expandByObject(mesh);
  });
  if (box.isEmpty()) box.setFromObject(rig);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  rig.position.x -= center.x;
  rig.position.z -= center.z;
  rig.position.y -= box.min.y;
  const bodyH = Math.max(0.6, size.y);
  const bodyW = Math.max(0.3, size.x);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(bodyW * 0.55, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.012;
  scene.add(disc);
  const lookY = bodyH * 0.5;
  const vFov = THREE.MathUtils.degToRad(24);
  cam.fov = 24;
  const aspect = w / Math.max(1, h);
  const distY = (bodyH * 0.68) / Math.tan(vFov / 2);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const distX = (bodyW * 0.7) / Math.tan(hFov / 2);
  const dist = Math.max(distY, distX, 1.4);
  cam.position.set(0, lookY, dist);
  cam.lookAt(0, lookY, 0);
  cam.near = Math.max(0.02, dist / 100);
  cam.far = dist * 8;
  cam.updateProjectionMatrix();
  stageR = renderer; stageScene = scene; stageCam = cam; stageRig = rig; stageSrc = src; stageDst = dst;
  const down = (e: PointerEvent) => { e.stopPropagation(); e.preventDefault(); stageDrag = true; host.setPointerCapture(e.pointerId); host.dataset.x = String(e.clientX); };
  const move = (e: PointerEvent) => {
    if (!stageDrag) return;
    const x = Number(host.dataset.x || e.clientX);
    stageYaw += (e.clientX - x) * 0.012;
    host.dataset.x = String(e.clientX);
  };
  const up = () => { stageDrag = false; };
  host.addEventListener('pointerdown', down);
  host.addEventListener('pointermove', move);
  host.addEventListener('pointerup', up);
  host.addEventListener('pointercancel', up);
}
function tickStage() {
  if (!stageR || !stageScene || !stageCam || !stageRig || !P.model) return;
  const n = Math.min(stageSrc.length, stageDst.length);
  for (let i = 0; i < n; i++) {
    const a = stageSrc[i], b = stageDst[i];
    b.visible = a.visible;
    b.position.copy(a.position);
    b.quaternion.copy(a.quaternion);
    b.scale.copy(a.scale);
  }
  stageRig.rotation.y = stageYaw;
  stageR.render(stageScene, stageCam);
}

export function openInv(c: Container | null) {
  closePanel();
  openCont = c;
  G.uiOpen = 'inv';
  panel = $(`<div class="panel pack"><div class="win packwin"><header class="packhead"><div class="brand"><div class="kicker">SOPRAVVIVENZA</div><h3>INVENTARIO</h3></div><div class="packmeta"><span id="inv-thermo">${thermoLine()}</span><span id="inv-load">Ingombro ${usedCells(G.inv)}/${G.inv.w * G.inv.h}</span></div><button class="btn closekey" id="i-close"><kbd>ESC</kbd>CHIUDI</button></header><div class="invrow" id="ir"></div><div class="packkeys desk-only"><span><kbd>TRASCINA</kbd>Sposta</span><span><kbd>R</kbd>Ruota</span><span><kbd>DOPPIO CLIC</kbd>Usa / Equipaggia</span></div></div></div>`);
  root().appendChild(panel);
  panel.querySelector('#i-close')!.addEventListener('click', closePanel);
  panel.addEventListener('pointerdown', (e) => { if (e.target === panel) closePanel(); });
  renderInv();
}
function renderInv() {
  if (!panel) return;
  const ir = panel.querySelector('#ir') as HTMLElement;
  if (!ir.querySelector('#inv-stage')) {
    ir.innerHTML = `<aside class="doll"><div class="packlabel">Addosso</div><div class="rig"><div class="rigcol left" id="wear-l"></div><div class="stage" id="inv-stage"></div><div class="rigcol right" id="wear-r"></div></div><div class="insul" id="insul"></div></aside><div class="invmid" id="inv-mid"></div><div class="detail"><div class="packlabel">Scheda</div><div id="det"></div></div>`;
    mountStage(ir.querySelector('#inv-stage') as HTMLElement);
  }
  const labels: Record<WearSlot, string> = { jacket: 'Strato esterno', suit: 'Strato termico', backpack: 'Zaino', bag: 'Borsa' };
  const fillWear = (host: HTMLElement, slots: WearSlot[]) => {
    host.innerHTML = '';
    for (const slot of slots) {
      const w = G.worn[slot];
      const el = $(`<div class="wear" data-slot="${slot}"><b class="${w ? '' : 'empty'}">${w ? ico(w.id) : slotIcon(slot)}</b><span>${w ? ITEMS[w.id].name : labels[slot]}</span></div>`);
      el.addEventListener('click', () => { if (w) { unwear(slot); renderInv(); } });
      host.appendChild(el);
    }
  };
  fillWear(ir.querySelector('#wear-l') as HTMLElement, ['jacket', 'backpack']);
  fillWear(ir.querySelector('#wear-r') as HTMLElement, ['suit', 'bag']);
  const ins = Math.round(Math.min(0.75, (G.worn.jacket ? ITEMS[G.worn.jacket.id].insul ?? 0 : 0) + (G.worn.suit ? ITEMS[G.worn.suit.id].insul ?? 0 : 0)) * 100);
  const segs = Array.from({ length: 12 }, (_, i) => {
    const t = i / 11;
    const on = (i + 0.5) / 12 <= ins / 100;
    const col = on ? mixHex('#38bdf8', '#f59e0b', t) : 'rgba(226,232,240,.08)';
    return `<i style="background:${col}"></i>`;
  }).join('');
  (ir.querySelector('#insul') as HTMLElement).innerHTML = `<div class="insul-top"><span>Isolamento termico</span><b>${ins}%</b></div><div class="segbar">${segs}</div>`;
  const mid = ir.querySelector('#inv-mid') as HTMLElement;
  mid.innerHTML = '';
  grids = [];
  const cols = FULL_W + (openCont ? openCont.grid.w + 1 : 0);
  const cell = cellSize(cols);
  const mk = (g: Grid, title: string, locked: boolean) => {
    const box = $(`<div class="packcol"><div class="packlabel">${title} <em>${usedCells(g)}/${g.w * g.h}</em></div></div>`);
    const el = $(`<div class="grid" style="width:${g.w * cell}px;height:${g.h * cell}px;--c:${cell}px"></div>`);
    if (locked) {
      const board = $(`<div class="board" style="width:${FULL_W * cell}px;height:${FULL_H * cell}px;--c:${cell}px"></div>`);
      board.appendChild(el);
      for (const r of lockRegions()) {
        const thin = r.w * cell < r.h * cell * 0.7 ? ' thin' : '';
        board.appendChild($(`<div class="lock${thin}" style="left:${r.x * cell}px;top:${r.y * cell}px;width:${r.w * cell}px;height:${r.h * cell}px"><span>${r.label}</span></div>`));
      }
      box.appendChild(board);
    } else box.appendChild(el);
    mid.appendChild(box);
    grids.push({ g, el, cell });
    for (const s of g.items) el.appendChild(itemEl(s, g, cell));
  };
  mk(G.inv, 'Inventario', true);
  if (openCont) mk(openCont.grid, openCont.grid.name, false);
  renderDetail();
}
function mixHex(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function renderDetail() {
  const d = panel?.querySelector('#det') as HTMLElement | null;
  if (!d) return;
  if (!selected) { d.innerHTML = '<div class="vitrine bare"></div><div class="ds empty">Seleziona un oggetto per ispezionarlo. Il doppio clic lo usa, lo indossa o lo impugna.</div>'; return; }
  const { s, g } = selected;
  const it = ITEMS[s.id];
  const wide = it.w > it.h;
  const badges = [`<span><i>Ingombro</i>${it.w}×${it.h}</span>`];
  if (it.stack > 1) badges.push(`<span><i>Pila</i>${s.n}/${it.stack}</span>`);
  if (it.insul) badges.push(`<span><i>Isolamento</i>${Math.round(it.insul * 100)}%</span>`);
  if (s.id === 'axe') badges.push(`<span><i>Filo</i>${Math.round(G.axeDur)}%</span>`);
  if (s.id === 'bow') badges.push(`<span><i>Durata</i>${Math.round(s.dur ?? 100)}%</span>`);
  if (s.id === 'rifle') badges.push('<span><i>Danno</i>Distanza</span>');
  if (s.id === 'axe' || s.id === 'hammer') badges.push('<span><i>Danno</i>Mischia</span>');
  if (s.id === 'bow') badges.push('<span><i>Danno</i>Silenzioso</span>');
  if (s.dur != null && s.id !== 'bow') badges.push(`<span><i>Durata</i>${Math.round(s.dur)}%</span>`);
  d.innerHTML = `<div class="vitrine ${wide ? 'wide' : ''}">${ico(s.id)}</div><div class="rule"></div><div class="nm"><b>${it.name}</b>${s.n > 1 ? '<em>×' + s.n + '</em>' : ''}</div><div class="ds">${it.desc}</div><div class="badges">${badges.join('')}</div><div class="acts"></div>`;
  const row = d.lastElementChild as HTMLElement;
  const btn = (t: string, f: () => void) => { const b = $(`<button class="btn">${t}</button>`); b.addEventListener('click', () => { f(); sfx.click(); renderInv(); }); row.appendChild(b); };
  if (g === G.inv) {
    if (it.wear) btn('EQUIPAGGIA', () => { useStack(s); selected = null; });
    else if (it.use || ['torch', 'rifle', 'axe', 'bow', 'raw'].includes(s.id)) btn('USA', () => { useStack(s); if (!G.inv.items.includes(s)) selected = null; });
  }
  btn('RUOTA', () => { const sz = g.size({ id: s.id, rot: !s.rot }); if (g.fits(s.x, s.y, sz.w, sz.h, s)) s.rot = !s.rot; });
  if (openCont) btn(g === G.inv ? 'SPOSTA' : 'PRENDI', () => { const to = g === G.inv ? openCont!.grid : G.inv; const left = to.add(s.id, s.n, s.dur); if (left < s.n) { s.n = left; if (s.n <= 0) { g.items.splice(g.items.indexOf(s), 1); selected = null; } } });
  btn('GETTA', () => { dropStack(s, g); selected = null; });
}
function itemEl(s: Stack, g: Grid, cell: number) {
  const it = ITEMS[s.id];
  const sz = g.size(s);
  const sw = sz.w * cell, sh = sz.h * cell;
  const turned = s.rot && it.w !== it.h;
  const el = $(`<div class="item${selected?.s === s ? ' sel' : ''}" style="left:${s.x * cell}px;top:${s.y * cell}px;width:${sw}px;height:${sh}px;--sw:${sw}px;--sh:${sh}px;--tint:${it.color}"><span class="ico">${ico(s.id, turned)}</span>${s.n > 1 ? `<span class="cnt">${s.n}</span>` : ''}</div>`);
  el.title = it.name;
  let lastTap = 0;
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    const now = performance.now();
    if (now - lastTap < 320 && g === G.inv) { useStack(s); renderInv(); return; }
    lastTap = now;
    selected = { s, g };
    startDrag(e, s, g, el, cell);
  });
  return el;
}
let drag: null | { s: Stack; g: Grid; rot: boolean; ghost: HTMLElement | null; sx: number; sy: number; ox: number; oy: number; cell: number; hl: HTMLElement | null; moved: boolean } = null;
function startDrag(e: PointerEvent, s: Stack, g: Grid, el: HTMLElement, cell: number) {
  const r = el.getBoundingClientRect();
  drag = { s, g, rot: s.rot, ghost: null, sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, cell, hl: null, moved: false };
  const move = (ev: PointerEvent) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 6) return;
    if (!drag.moved) { drag.moved = true; drag.ghost = el.cloneNode(true) as HTMLElement; drag.ghost.classList.add('ghost'); document.body.appendChild(drag.ghost); el.style.opacity = '0.3'; }
    positionGhost(ev.clientX, ev.clientY);
  };
  const up = (ev: PointerEvent) => {
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('keydown', rot);
    if (!drag) return;
    const d = drag; drag = null;
    d.ghost?.remove(); d.hl?.remove();
    if (!d.moved) { renderInv(); return; }
    const tgt = targetCell(ev.clientX, ev.clientY, d);
    const winEl = panel?.querySelector('.win');
    const wr = winEl?.getBoundingClientRect();
    const overWin = wr && ev.clientX > wr.left && ev.clientX < wr.right && ev.clientY > wr.top && ev.clientY < wr.bottom;
    const wearEl = (document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null)?.closest('.wear') as HTMLElement | null;
    if (wearEl && d.g === G.inv && ITEMS[d.s.id].wear && wearEl.dataset.slot === ITEMS[d.s.id].wear) { useStack(d.s); selected = null; }
    else if (tgt && tgt.ok) {
      const other = tgt.g.at(tgt.x, tgt.y);
      if (other && other !== d.s && other.id === d.s.id && other.n < ITEMS[other.id].stack) {
        const k = Math.min(d.s.n, ITEMS[other.id].stack - other.n); other.n += k; d.s.n -= k;
        if (d.s.n <= 0) d.g.items.splice(d.g.items.indexOf(d.s), 1);
      } else {
        d.g.items.splice(d.g.items.indexOf(d.s), 1);
        d.s.x = tgt.x; d.s.y = tgt.y; d.s.rot = d.rot;
        tgt.g.items.push(d.s);
        selected = { s: d.s, g: tgt.g };
      }
      sfx.click();
    } else if (!overWin) { dropStack(d.s, d.g); selected = null; sfx.thump(); }
    renderInv();
  };
  const rot = (ke: KeyboardEvent) => {
    if (ke.code !== 'KeyR' || !drag) return;
    drag.rot = !drag.rot; take('rotate');
    if (!drag.ghost) return;
    const it = ITEMS[drag.s.id];
    const w = drag.rot ? it.h : it.w, h = drag.rot ? it.w : it.h;
    const sw = w * drag.cell, sh = h * drag.cell;
    drag.ghost.style.width = sw + 'px';
    drag.ghost.style.height = sh + 'px';
    drag.ghost.style.setProperty('--sw', sw + 'px');
    drag.ghost.style.setProperty('--sh', sh + 'px');
    drag.ox = sw / 2; drag.oy = sh / 2;
    const img = drag.ghost.querySelector('img.itico');
    if (img) img.classList.toggle('turned', drag.rot && it.w !== it.h);
  };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('keydown', rot);
}
function positionGhost(x: number, y: number) {
  if (!drag || !drag.ghost) return;
  drag.ghost.style.left = x - drag.ox + 'px'; drag.ghost.style.top = y - drag.oy + 'px';
  const t = targetCell(x, y, drag);
  drag.hl?.remove(); drag.hl = null;
  if (t) {
    const it = ITEMS[drag.s.id]; const w = drag.rot ? it.h : it.w, h = drag.rot ? it.w : it.h;
    const hl = $(`<div class="hl ${t.ok ? '' : 'bad'}" style="left:${t.x * t.cell}px;top:${t.y * t.cell}px;width:${w * t.cell}px;height:${h * t.cell}px"></div>`);
    t.el.appendChild(hl); drag.hl = hl;
  }
}
function targetCell(x: number, y: number, d: NonNullable<typeof drag>) {
  for (const gr of grids) {
    const r = gr.el.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
    const it = ITEMS[d.s.id]; const w = d.rot ? it.h : it.w, h = d.rot ? it.w : it.h;
    const cx = Math.round((x - d.ox - r.left) / gr.cell), cy = Math.round((y - d.oy - r.top) / gr.cell);
    const other = gr.g.at(Math.floor((x - r.left) / gr.cell), Math.floor((y - r.top) / gr.cell));
    const merge = !!other && other !== d.s && other.id === d.s.id && other.n < ITEMS[other.id].stack;
    if (merge) return { g: gr.g, x: Math.floor((x - r.left) / gr.cell), y: Math.floor((y - r.top) / gr.cell), ok: true, el: gr.el, cell: gr.cell };
    return { g: gr.g, x: cx, y: cy, ok: gr.g.fits(cx, cy, w, h, d.s), el: gr.el, cell: gr.cell };
  }
  return null;
}

// ---------------- crafting ----------------
const CRAFT_SECS: Record<string, number> = {
  snow: 0.6, bandage: 0.9, hbandage: 1.2, torch: 1.2, arrow: 1.4,
  campfire: 2.2, bowl: 2.2, sharpen: 2.4, ammo: 2.5, tea: 2.5, repairaxe: 2.8, hammer: 2.8, snare: 3.0, melt: 3.0,
  cook: 4.0, bow: 4.2, fur: 4.5, battery: 4.8, kit: 5.0, shelter: 6.0,
};
const CRAFT_CATS: { id: string; short: string; name: string; ids: string[] | null }[] = [
  { id: 'all', short: 'Tutto', name: 'Tutto', ids: null },
  { id: 'fire', short: 'Fuoco', name: 'Fuoco & Riparo', ids: ['torch', 'campfire', 'shelter'] },
  { id: 'arms', short: 'Armi', name: 'Armi & Munizioni', ids: ['bow', 'arrow', 'ammo'] },
  { id: 'heal', short: 'Cure', name: 'Cure & Cucina', ids: ['bandage', 'hbandage', 'cook', 'melt', 'tea', 'snow'] },
  { id: 'tools', short: 'Attrezzi', name: 'Attrezzi & Riparazioni', ids: ['bowl', 'hammer', 'sharpen', 'repairaxe', 'snare', 'fur', 'battery', 'kit'] },
];
let craftCat = 'all';
let craftOnly = false;
let craftSel = 'torch';
let craftKeyWas = false;
let craftHold: { id: string; t: number; dur: number; pointer: boolean; kick: number; pulse: number } | null = null;
let craftClock = 0;
let craftAnimOn = false;
const CRAFT_ANIM = 'crafting oggetto';

function craftClip() {
  return clipByName(CRAFT_ANIM) ?? library().find((c) => c.name.trim().toLowerCase() === CRAFT_ANIM) ?? null;
}
function startCraftPose() {
  P.craftPose = true;
  if (craftAnimOn) return;
  const clip = craftClip();
  if (!clip || !playCustomLibrary(P, clip.name)) return;
  craftAnimOn = true;
  const run = customRun(P);
  if (!run) return;
  run.clip.loop = true;
  run.fadeOut = 0.2;
}
function endCraftPose(fade = 0.2) {
  P.craftPose = false;
  if (!craftAnimOn) return;
  craftAnimOn = false;
  stopCustomLibrary(P, fade);
}

function craftDur(id: string) { return CRAFT_SECS[id] ?? 2; }
function craftSecs(id: string) { return craftDur(id).toFixed(1) + 's'; }
function matsReady(r: Recipe) {
  for (const k in r.needs) if (G.inv.count(k) < r.needs[k]) return false;
  for (const t of r.tools ?? []) if (!G.inv.count(t)) return false;
  return true;
}
function craftState(r: Recipe): 'go' | 'wait' | 'lack' {
  if (!matsReady(r)) return 'lack';
  return canCraft(r) ? 'go' : 'wait';
}
function craftMark(r: Recipe) {
  if (r.out) return ico(r.out[0]);
  if (r.place === 'campfire') return itemIcon('campfire');
  if (r.place === 'shelter') return itemIcon('shelter');
  if (r.place === 'hut') return itemIcon('hut');
  return itemIcon('axe');
}
function recipesShown() {
  const cat = CRAFT_CATS.find((c) => c.id === craftCat) ?? CRAFT_CATS[0];
  return RECIPES.filter((r) => (!cat.ids || cat.ids.includes(r.id)) && (!craftOnly || matsReady(r)));
}
function reqHtml(r: Recipe) {
  const rows: string[] = [];
  for (const [k, n] of Object.entries(r.needs)) {
    const have = G.inv.count(k);
    rows.push(`<div class="req ${have >= n ? 'ok' : 'no'}">${ico(k)}<span>${ITEMS[k].name}</span><b>${have}/${n}</b></div>`);
  }
  if (r.logs) {
    const n = nearLogs().length;
    rows.push(`<div class="req ${n >= r.logs ? 'ok' : 'no'}">${itemIcon('log')}<span>Tronchi vicini</span><b>${n}/${r.logs}</b></div>`);
  }
  for (const t of r.tools ?? []) {
    const have = G.inv.count(t) > 0;
    rows.push(`<div class="req ${have ? 'ok' : 'no'}">${ico(t)}<span>${ITEMS[t].name}</span><b>${have ? '1/1' : '0/1'}</b></div>`);
  }
  if (r.fire) {
    const fire = !!nearFireObj();
    rows.push(`<div class="req ${fire ? 'ok' : 'no'}">${itemIcon('campfire')}<span>Vicino al falò</span><b>${fire ? 'sì' : 'no'}</b></div>`);
  }
  if (r.outdoor) {
    const out = !G.insideB && !P.inCar;
    rows.push(`<div class="req ${out ? 'ok' : 'no'}">${itemIcon('pine')}<span>All'aperto</span><b>${out ? 'sì' : 'no'}</b></div>`);
  }
  if (r.special === 'sharpen') rows.push(`<div class="req ${G.inv.count('axe') && G.axeDur < 100 ? 'ok' : 'no'}">${itemIcon('axe')}<span>Filo ascia</span><b>${Math.round(G.axeDur)}%</b></div>`);
  if (r.special === 'repairaxe') rows.push(`<div class="req ${G.inv.count('axe') ? 'ok' : 'no'}">${itemIcon('axe')}<span>Ascia da riparare</span><b>${G.inv.count('axe') ? 'sì' : 'no'}</b></div>`);
  return rows.join('') || `<div class="req ok"><span>Nessun materiale</span><b>—</b></div>`;
}
function cancelCraftHold() {
  craftHold = null;
  endCraftPose();
  const bar = document.getElementById('craft-prog');
  if (bar) bar.hidden = true;
  const fill = document.getElementById('craft-fill');
  if (fill) fill.style.width = '0%';
  document.querySelector('.craft-go')?.classList.remove('hot');
}
function paintHold() {
  if (!craftHold) return;
  const k = Math.max(0, Math.min(1, craftHold.t / craftHold.dur));
  const bar = document.getElementById('craft-prog');
  const fill = document.getElementById('craft-fill');
  const pct = document.getElementById('craft-pct');
  const left = document.getElementById('craft-left');
  if (bar) bar.hidden = false;
  if (fill) fill.style.width = (k * 100).toFixed(1) + '%';
  if (pct) pct.textContent = Math.round(k * 100) + '%';
  if (left) left.textContent = Math.max(0, craftHold.dur - craftHold.t).toFixed(1) + 's';
  document.querySelector('.craft-go')?.classList.add('hot');
}
function beginCraftHold(r: Recipe, pointer: boolean) {
  if (G.uiOpen !== 'craft' || !canCraft(r)) return;
  if (craftHold && craftHold.id === r.id) { craftHold.pointer = craftHold.pointer || pointer; return; }
  craftHold = { id: r.id, t: 0, dur: craftDur(r.id), pointer, kick: G.woundKick, pulse: 0.12 };
  startCraftPose();
  paintHold();
}
function finishCraft() {
  const id = craftHold?.id;
  craftHold = null;
  endCraftPose(0);
  const r = RECIPES.find((x) => x.id === id);
  if (!r || !canCraft(r)) { renderCraft(); return; }
  sfx.craftDone();
  const place = !!(r.place || r.special === 'firegame');
  if (!craft(r)) { renderCraft(); return; }
  if (place) closePanel();
  else renderCraft();
}
function movingNow() {
  const k = inp.keys;
  if (k.has('KeyW') || k.has('KeyA') || k.has('KeyS') || k.has('KeyD') || k.has('ArrowUp') || k.has('ArrowDown') || k.has('ArrowLeft') || k.has('ArrowRight')) return true;
  return inp.joy.active && Math.hypot(inp.joy.x, inp.joy.y) > 0.28;
}
function craftKeyDown() {
  const ae = document.activeElement;
  if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return false;
  return inp.keys.has('Space') || inp.keys.has('KeyE');
}
function stepCraftHold() {
  if (G.uiOpen !== 'craft') {
    if (craftHold || P.craftPose || craftAnimOn) endCraftPose();
    craftHold = null;
    craftKeyWas = false;
    craftClock = G.t;
    return;
  }
  take('interact');
  take('unhook');
  const now = G.t;
  const dt = craftClock > 0 ? Math.min(0.05, Math.max(0.001, now - craftClock)) : 0.016;
  craftClock = now;
  const key = craftKeyDown();
  if (key && !craftKeyWas && !craftHold) {
    const r = RECIPES.find((x) => x.id === craftSel);
    if (r) beginCraftHold(r, false);
  }
  craftKeyWas = key;
  if (!craftHold) return;
  if (movingNow()) { cancelCraftHold(); return; }
  if (G.woundKick > craftHold.kick + 0.01) {
    cancelCraftHold();
    closePanel();
    return;
  }
  if (!craftHold.pointer && !key) { cancelCraftHold(); return; }
  const r = RECIPES.find((x) => x.id === craftHold!.id);
  if (!r || !canCraft(r)) { cancelCraftHold(); renderCraft(); return; }
  craftHold.t += dt;
  craftHold.pulse -= dt;
  if (craftHold.pulse <= 0) {
    sfx.craftPulse(Math.min(1, craftHold.t / craftHold.dur));
    craftHold.pulse = 0.26;
  }
  if (craftHold.t >= craftHold.dur) finishCraft();
  else paintHold();
}
function openCraft() {
  closePanel();
  G.uiOpen = 'craft';
  const tabs = CRAFT_CATS.map((c) => `<button type="button" class="craft-tab${c.id === craftCat ? ' on' : ''}" data-cat="${c.id}" title="${c.name}">${c.short}</button>`).join('');
  panel = $(`<div class="panel craft-stage"><div class="craft-glass" role="dialog" aria-label="Crafting">
    <header class="craft-head">
      <div><div class="kicker">SOPRAVVIVENZA</div><h3>Crafting</h3></div>
      <button type="button" class="btn" id="c-close">Chiudi</button>
    </header>
    <div class="craft-tabs">${tabs}<label class="craft-only"><input type="checkbox" id="craft-only"${craftOnly ? ' checked' : ''}> Solo creabili</label></div>
    <div class="craft-cat" id="craft-cat"></div>
    <div class="craft-split"><div class="craft-list" id="rl"></div><div class="craft-detail" id="cd"></div></div>
  </div></div>`);
  root().appendChild(panel);
  panel.querySelector('#c-close')!.addEventListener('click', () => closePanel());
  panel.addEventListener('pointerdown', (e) => { if (e.target === panel) closePanel(); });
  panel.querySelectorAll<HTMLButtonElement>('.craft-tab').forEach((b) => b.addEventListener('click', () => {
    craftCat = b.dataset.cat || 'all';
    cancelCraftHold();
    renderCraft();
  }));
  panel.querySelector('#craft-only')!.addEventListener('change', (e) => {
    craftOnly = (e.target as HTMLInputElement).checked;
    cancelCraftHold();
    renderCraft();
  });
  renderCraft();
}
function renderCraft() {
  const glass = panel?.querySelector('.craft-glass');
  const rl = panel?.querySelector('#rl') as HTMLElement | null;
  const cd = panel?.querySelector('#cd') as HTMLElement | null;
  const catEl = panel?.querySelector('#craft-cat');
  if (!glass || !rl || !cd) return;
  glass.querySelectorAll<HTMLButtonElement>('.craft-tab').forEach((b) => b.classList.toggle('on', b.dataset.cat === craftCat));
  const cat = CRAFT_CATS.find((c) => c.id === craftCat) ?? CRAFT_CATS[0];
  if (catEl) catEl.textContent = cat.name;
  const list = recipesShown();
  if (!list.some((r) => r.id === craftSel) && list[0]) craftSel = list[0].id;
  rl.innerHTML = list.map((r) => {
    const st = craftState(r);
    return `<button type="button" class="crow ${st}${r.id === craftSel ? ' on' : ''}" data-id="${r.id}"><span class="ric">${craftMark(r)}</span><span class="nm">${r.name}</span><span class="tm">${craftSecs(r.id)}</span><i class="dot"></i></button>`;
  }).join('') || `<div class="craft-empty">Niente da creare in questa lista.</div>`;
  rl.querySelectorAll<HTMLButtonElement>('.crow').forEach((b) => b.addEventListener('click', () => {
    if (craftSel === b.dataset.id) return;
    craftSel = b.dataset.id || craftSel;
    cancelCraftHold();
    renderCraft();
  }));
  const r = list.find((x) => x.id === craftSel) ?? null;
  if (!r) {
    cd.innerHTML = `<div class="craft-empty">Scegli una ricetta, oppure togli il filtro.</div>`;
    return;
  }
  const st = craftState(r);
  const place = !!(r.place || r.special === 'firegame');
  const cook = r.id === 'cook';
  cd.innerHTML = `<div class="craft-hero"><span class="ric">${craftMark(r)}</span><div><h4>${r.name}</h4><div class="sub">${craftSecs(r.id)} · ${st === 'go' ? 'Pronto' : st === 'wait' ? 'Manca una condizione' : 'Materiali insufficienti'}</div></div></div>
    <p class="craft-desc">${r.desc}</p>
    <div class="craft-reqs">${reqHtml(r)}</div>
    ${cook ? `<div class="cbar" id="cook-card" hidden><span class="cap"></span><div class="trk"><div class="fil"></div></div></div>` : ''}
    <div class="craft-prog" id="craft-prog" hidden><div class="top"><span id="craft-pct">0%</span><span id="craft-left">${craftSecs(r.id)}</span></div><div class="trk"><i id="craft-fill"></i></div></div>
    <button type="button" class="btn craft-go" id="${cook ? 'cook-btn' : 'craft-go'}"${canCraft(r) ? '' : ' disabled'}>Crea</button>
    <div class="craft-hint">${place ? 'Tieni premuto. Al 100% il menu si chiude e parte il piazzamento.' : 'Tieni premuto Crea, Spazio o E. Se molli, corri o vieni colpito, non consuma nulla.'}</div>`;
  const go = cd.querySelector('.craft-go') as HTMLButtonElement | null;
  const press = (e: PointerEvent) => {
    if (!go || go.disabled || !canCraft(r)) return;
    e.preventDefault();
    e.stopPropagation();
    go.setPointerCapture?.(e.pointerId);
    beginCraftHold(r, true);
  };
  const lift = () => { if (craftHold?.pointer) { craftHold.pointer = false; if (!craftKeyDown()) cancelCraftHold(); } };
  go?.addEventListener('pointerdown', press);
  go?.addEventListener('pointerup', lift);
  go?.addEventListener('pointercancel', lift);
  syncCookCard();
}
function syncCookCard() {
  const el = document.getElementById('cook-card');
  const btn = document.getElementById('cook-btn') as HTMLButtonElement | null;
  const recipe = RECIPES.find((r) => r.id === 'cook');
  if (btn && recipe && !craftHold) btn.disabled = !canCraft(recipe);
  if (!el) return;
  const v = cookView();
  if (!v) { el.hidden = true; return; }
  el.hidden = false;
  el.className = 'cbar ' + v.phase;
  const cap = el.querySelector('.cap');
  if (cap && cap.textContent !== v.label) cap.textContent = v.label;
  const fil = el.querySelector('.fil') as HTMLElement | null;
  if (fil) fil.style.width = Math.max(0, Math.min(100, v.k * 100)).toFixed(1) + '%';
}
export function uiKeys() {
  if (G.mode === 'title') return;
  if (noteOpen()) {
    const shut = take('close');
    const use = take('interact');
    if (shut || use) closeNote();
    take('inv');
    take('craft');
    return;
  }
  if (G.uiOpen === 'fire') { take('inv'); take('craft'); return; }
  if (take('inv')) toggle('inv');
  if (take('craft')) toggle('craft');
  if (take('close')) {
    if (G.uiOpen) closePanel();
    else if (shackPlacing()) cancelShackPlace();
    else if (G.mode === 'play') openPause();
  }
}

// ---------------- pause menu (Esc): save the game ----------------
const AO_CHOICES: [AoLevel, string][] = [['off', 'Spenta'], ['light', 'Leggera'], ['medium', 'Media'], ['high', 'Alta']];
const RES_CHOICES: [ResLevel, string][] = [['native', 'Nativo (100%)'], ['quality', 'Qualità (85%)'], ['balanced', 'Bilanciato (75%)'], ['performance', 'Prestazioni (65%)']];
function optionChoices(group: 'ao' | 'res', items: [string, string][], pause: boolean) {
  const btn = pause ? ' class="btn"' : '';
  return `<div class="opt-k">${group === 'res' ? 'Risoluzione 3D (Upscaling)' : 'Occlusione ambientale (AO)'}</div><div class="opt-choices${pause ? '' : ' menu-col'}" data-opt="${group}">${items.map(([v, n]) => `<button type="button"${btn} data-v="${v}">${n}</button>`).join('')}</div>`;
}
function optionsHtml(pause: boolean) {
  return `${optionChoices('res', RES_CHOICES, pause)}${optionChoices('ao', AO_CHOICES, pause)}<label class="opt-check"><input type="checkbox" data-opt="trees"${treeCoverOn() ? ' checked' : ''}> Copertura alberi per nemici</label>`;
}
function markOption(b: HTMLButtonElement, on: boolean) {
  b.classList.toggle('on', on);
}
function bindOptions(root: ParentNode, sound: boolean) {
  const paint = () => {
    const ao = readAo(), res = readRes();
    root.querySelectorAll<HTMLButtonElement>('[data-opt="ao"] button').forEach((b) => markOption(b, b.dataset.v === ao));
    root.querySelectorAll<HTMLButtonElement>('[data-opt="res"] button').forEach((b) => markOption(b, b.dataset.v === res));
    root.querySelectorAll<HTMLInputElement>('input[data-opt="trees"]').forEach((el) => { if (document.activeElement !== el) el.checked = treeCoverOn(); });
  };
  paint();
  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    const group = b?.parentElement?.getAttribute('data-opt');
    const v = b?.dataset.v;
    if (!group || !v) return;
    if (group === 'ao' && (v === 'off' || v === 'light' || v === 'medium' || v === 'high')) {
      if (sound) sfx.click();
      applyAo(v);
      paint();
    } else if (group === 'res' && (v === 'native' || v === 'quality' || v === 'balanced' || v === 'performance')) {
      if (sound) sfx.click();
      applyRes(v);
      paint();
    }
  });
  root.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el?.dataset?.opt !== 'trees') return;
    setTreeCover(!!el.checked);
    if (sound) sfx.click();
  });
}
const when = (h: number, d: number) => `giorno ${d}, ore ${hh(h)}`;
function savedLine() {
  const i = saveInfo();
  if (!i) return 'Nessuna partita salvata.';
  const dt = new Date(i.at);
  return `Ultimo salvataggio: ${when(i.hour, i.day)} <span style="opacity:.6">(${dt.toLocaleDateString('it-IT')} ${dt.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })})</span>`;
}
export function openPause() {
  if (G.mode !== 'play') return;
  closePanel();
  G.uiOpen = 'pause';
  panel = $(`<div class="panel"><div class="win" style="width:min(380px,92vw);text-align:center">
    <h3>PAUSA</h3>
    <div style="display:flex;flex-direction:column;gap:10px;margin:14px 0">
      <button class="btn big" id="pz-go">Riprendi</button>
      <button class="btn big" id="pz-save">💾 Salva partita</button>
      <div style="text-align:left">${optionsHtml(true)}</div>
      <button class="btn" id="pz-menu">Torna al menu iniziale</button>
    </div>
    <div id="pz-info" style="font-size:12px;opacity:.85;min-height:32px;line-height:1.5">${savedLine()}</div></div></div>`);
  root().appendChild(panel);
  const info = panel.querySelector('#pz-info') as HTMLElement;
  panel.querySelector('#pz-go')!.addEventListener('click', () => { closePanel(); sfx.click(); });
  panel.querySelector('#pz-save')!.addEventListener('click', () => {
    sfx.click();
    if (P.dead) { info.textContent = 'Non puoi salvare adesso.'; return; }
    if (saveGame()) { info.innerHTML = `<b style="color:#9c6">Partita salvata ✓</b><br>${savedLine()}`; sfx.pick(); }
    else info.innerHTML = '<b style="color:#e66">Non riesco a salvare in questo browser.</b>';
  });
  bindOptions(panel, true);
  const menuB = panel.querySelector('#pz-menu') as HTMLButtonElement;
  let sure = false;
  menuB.addEventListener('click', () => {
    sfx.click();
    if (!sure) { sure = true; menuB.textContent = 'Sicuro? Quello che non hai salvato andrà perso'; return; }
    location.reload();
  });
  panel.addEventListener('pointerdown', (e) => { if (e.target === panel) closePanel(); });
}

// ---------------- fire-lighting minigame ----------------
interface FireGameOpts { windy: number; spark: (hit: boolean) => void; damp: () => boolean; done: (ok: boolean) => void }
function fireGame(o: FireGameOpts) {
  closePanel();
  G.uiOpen = 'fire';
  const el = $(`<div class="panel firegame" style="background:rgba(4,7,11,.15);backdrop-filter:none;align-items:flex-end;padding-bottom:6vh"><div class="win" style="width:min(520px,92vw);text-align:center">
    <h3>ACCENDI IL FUOCO</h3>
    <div style="font-size:13px;opacity:.8;margin-bottom:10px">Sfrega la pietra sui rametti secchi: premi <b>Spazio</b> o <b>clic</b> quando il segno è nella zona chiara.</div>
    <div id="fg-bar" style="position:relative;height:34px;background:linear-gradient(90deg,#1a1410,#2a1c12,#1a1410);border:1px solid rgba(255,255,255,.25);border-radius:4px;overflow:hidden;cursor:pointer">
      <div id="fg-zone" style="position:absolute;top:0;bottom:0;background:linear-gradient(90deg,rgba(255,170,60,.25),rgba(255,210,120,.65),rgba(255,170,60,.25));border-left:1px solid #fc6;border-right:1px solid #fc6"></div>
      <div id="fg-mark" style="position:absolute;top:-2px;bottom:-2px;width:4px;background:#fff;box-shadow:0 0 8px #fff"></div>
    </div>
    <div style="display:flex;align-items:center;gap:8px;margin-top:12px;font-size:12px"><span>🔥 Brace</span><div style="flex:1;height:8px;background:rgba(0,0,0,.5);border-radius:4px;overflow:hidden"><div id="fg-heat" style="height:100%;width:0;background:linear-gradient(90deg,#a33,#f93,#fd6);transition:width .15s"></div></div></div>
    <div id="fg-msg" style="min-height:18px;font-size:13px;margin-top:8px;opacity:.9"></div>
    <button class="btn" id="fg-x" style="margin-top:8px">Rinuncia (Esc)</button></div></div>`);
  root().appendChild(el);
  const bar = el.querySelector('#fg-bar') as HTMLElement, zone = el.querySelector('#fg-zone') as HTMLElement, mark = el.querySelector('#fg-mark') as HTMLElement;
  const heatEl = el.querySelector('#fg-heat') as HTMLElement, msg = el.querySelector('#fg-msg') as HTMLElement;
  let p = 0, dir = 1, speed = 0.75, heat = 0, misses = 0, zw = Math.max(0.09, 0.2 - o.windy * 0.08), zx = 0.4, over = false, cool = 0;
  const placeZone = () => { zx = 0.08 + Math.random() * (0.84 - zw); zone.style.left = zx * 100 + '%'; zone.style.width = zw * 100 + '%'; };
  placeZone();
  let last = performance.now();
  const end = (ok: boolean) => {
    if (over) return; over = true;
    window.removeEventListener('keydown', key, true);
    msg.textContent = ok ? 'La scintilla prende... il fuoco si accende!' : 'Hai rinunciato.';
    setTimeout(() => { el.remove(); if (G.uiOpen === 'fire') G.uiOpen = ''; o.done(ok); }, ok ? 700 : 150);
  };
  const strike = () => {
    if (over || cool > 0) return;
    cool = 0.18;
    const inZone = p >= zx && p <= zx + zw;
    if (inZone) {
      const centre = 1 - Math.abs(p - (zx + zw / 2)) / (zw / 2);
      heat = Math.min(100, heat + 26 + centre * 14);
      misses = 0; speed += 0.22; zw = Math.max(0.07, zw * 0.92);
      msg.textContent = heat >= 100 ? '' : centre > 0.6 ? 'Scintille! La brace si scalda.' : 'Una scintilla...';
      o.spark(true); placeZone();
      if (heat >= 100) end(true);
    } else {
      heat = Math.max(0, heat - 14); misses++;
      msg.textContent = 'Colpo a vuoto.';
      o.spark(false);
      if (misses >= 3) { misses = 0; if (!o.damp()) { msg.textContent = 'Non hai più abbastanza rametti secchi.'; setTimeout(() => end(false), 900); over = true; window.removeEventListener('keydown', key, true); setTimeout(() => { el.remove(); if (G.uiOpen === 'fire') G.uiOpen = ''; o.done(false); }, 900); return; } }
    }
    heatEl.style.width = heat + '%';
  };
  const key = (e: KeyboardEvent) => {
    if (e.code === 'Space') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) strike(); }
    else if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false); }
  };
  window.addEventListener('keydown', key, true);
  bar.addEventListener('pointerdown', (e) => { e.preventDefault(); strike(); });
  el.querySelector('#fg-x')!.addEventListener('click', () => end(false));
  const tick = () => {
    if (over) return;
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    cool -= dt;
    p += dir * speed * dt;
    if (p > 1) { p = 1; dir = -1; } else if (p < 0) { p = 0; dir = 1; }
    heat = Math.max(0, heat - dt * 3); heatEl.style.width = heat + '%';
    mark.style.left = `calc(${p * 100}% - 2px)`;
    if (G.mode !== 'play') { end(false); return; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
window.addEventListener('fireGame', (e) => fireGame((e as CustomEvent).detail as FireGameOpts));
window.addEventListener('openCraft', () => { if (G.mode === 'play') openCraft(); });

// ---------------- boot screens: splash, then loading, then the menu. Never together. ----------------
export function waitLoadingScreen() {
  return new Promise<void>((resolve) => {
    const w = window as unknown as { __valangaLoading?: boolean };
    if (w.__valangaLoading) { resolve(); return; }
    const done = () => resolve();
    window.addEventListener('valanga-loading', done, { once: true });
    if (w.__valangaLoading) { window.removeEventListener('valanga-loading', done); resolve(); }
  });
}
export function setLoading(f: number) {
  const k = Math.max(0, Math.min(1, f));
  const fill = document.getElementById('boot-fill');
  const pct = document.getElementById('boot-pct');
  if (fill) (fill as HTMLElement).style.width = (k * 100).toFixed(1) + '%';
  if (pct) pct.textContent = Math.round(k * 100) + '%';
}
export function showMainMenu(onStart: (cont: boolean) => void) {
  const load = document.getElementById('boot-loading') as HTMLElement | null;
  if (load) { load.hidden = true; load.style.display = 'none'; }
  document.getElementById('boot-menu')?.remove();
  const saved = saveInfo();
  const t = $(`<div id="boot-menu" class="boot-screen menu">
    <img class="menu-bg" alt="" src="assets/ui/menu_bg.jpg" />
    <div class="menu-vignette"></div>
    <div class="menu-snow"></div>
    <div class="menu-stack">
      <h1>VALANGA</h1>
      <p>Ti risvegli sotto la neve. Il freddo non aspetta.</p>
      <div class="menu-col">
        <button type="button" id="m-new">NUOVA PARTITA</button>
        <button type="button" id="m-load" ${saved ? '' : 'disabled'}>CARICA PARTITA</button>
        <button type="button" id="m-opt">OPZIONI</button>
        <button type="button" id="m-quit">ESCI DAL GIOCO</button>
      </div>
    </div>
  </div>`);
  root().appendChild(t);
  requestAnimationFrame(() => t.classList.add('in'));
  const begin = (cont: boolean) => {
    document.body.classList.add('in-game');
    const game = document.getElementById('game');
    if (game) game.style.visibility = 'visible';
    t.remove();
    onStart(cont);
  };
  t.querySelector('#m-new')!.addEventListener('click', () => begin(false));
  const loadBtn = t.querySelector('#m-load') as HTMLButtonElement;
  if (!loadBtn.disabled) loadBtn.addEventListener('click', () => begin(true));
  t.querySelector('#m-opt')!.addEventListener('click', () => {
    if (t.querySelector('#opt-panel')) return;
    const panel = $(`<div id="opt-panel" class="opt-panel"><div class="opt-card"><h2>OPZIONI</h2>${optionsHtml(false)}<div class="menu-col" style="margin-top:14px"><button type="button" id="opt-close">Chiudi</button></div></div></div>`);
    t.appendChild(panel);
    bindOptions(panel, false);
    panel.querySelector('#opt-close')!.addEventListener('click', () => panel.remove());
  });
  t.querySelector('#m-quit')!.addEventListener('click', () => {
    window.close();
    setTimeout(() => {
      if (document.visibilityState === 'hidden') return;
      const stack = t.querySelector('.menu-stack');
      if (!stack) return;
      stack.innerHTML = `<p class="bye">Sessione terminata</p><div class="menu-col"><button type="button" id="m-back">Torna al menu</button></div>`;
      stack.querySelector('#m-back')!.addEventListener('click', () => showMainMenu(onStart));
    }, 280);
  });
}
export function showDeath() {
  closePanel();
  const t = $(`<div class="title death"><h1>SEI MORTO</h1><p>${G.deathCause}. Sei sopravvissuto ${G.day} ${G.day === 1 ? 'giorno' : 'giorni'} nella valle.</p><button class="btn big" id="d-go">${saveInfo() ? 'TORNA AL MENU' : 'RICOMINCIA'}</button>${saveInfo() ? '<div style="font-size:12px;opacity:.7;margin-top:8px">Dal menu puoi riprendere l\'ultima partita salvata.</div>' : ''}</div>`);
  setTimeout(() => root().appendChild(t), 2200);
  t.querySelector('#d-go')!.addEventListener('click', () => location.reload());
}

// ---------------- touch ----------------
export function buildTouch() {
  const r = root();
  const joy = $(`<div class="joy touch-only"><div class="base"><div class="knob"></div></div></div>`);
  r.appendChild(joy);
  const base = joy.querySelector('.base') as HTMLElement, knob = joy.querySelector('.knob') as HTMLElement;
  let id: number | null = null, cx = 0, cy = 0;
  joy.addEventListener('pointerdown', (e) => {
    if (id !== null) return;
    id = e.pointerId; cx = e.clientX; cy = e.clientY;
    joy.setPointerCapture(e.pointerId);
    const jr = joy.getBoundingClientRect();
    base.style.display = 'block'; base.style.left = cx - jr.left - 60 + 'px'; base.style.top = cy - jr.top - 60 + 'px';
    inp.joy.active = true; inp.joy.x = 0; inp.joy.y = 0;
  });
  joy.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy), m = 50;
    if (l > m) { dx *= m / l; dy *= m / l; }
    knob.style.left = 33 + dx + 'px'; knob.style.top = 33 + dy + 'px';
    inp.joy.x = dx / m; inp.joy.y = -dy / m;
  });
  const end = (e: PointerEvent) => { if (e.pointerId !== id) return; id = null; inp.joy.active = false; inp.joy.x = inp.joy.y = 0; base.style.display = 'none'; knob.style.left = '33px'; knob.style.top = '33px'; };
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  const tb = $(`<div class="tbtns touch-only"><button class="tb" id="tb-torch">Torcia</button><button class="tb" id="tb-run">Corri</button><button class="tb" id="tb-act">Azione</button><button class="tb main" id="tb-atk">Attacca</button></div>`);
  r.appendChild(tb);
  const on = (sel: string, f: () => void) => tb.querySelector(sel)!.addEventListener('pointerdown', (e) => { e.preventDefault(); f(); });
  on('#tb-atk', () => press('attack'));
  on('#tb-act', () => press('interact'));
  on('#tb-torch', () => press('torch'));
  on('#tb-run', () => { inp.sprintToggle = !inp.sprintToggle; tb.querySelector('#tb-run')!.classList.toggle('on', inp.sprintToggle); });
  // device detection: show touch layer per the input used
  const setTouch = (t: boolean) => { G.isTouch = t; document.body.classList.toggle('touch', t); };
  const fine = matchMedia('(any-pointer: fine)');
  setTouch(navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches && !fine.matches);
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') setTouch(true);
    else if (e.pointerType === 'mouse' && fine.matches) setTouch(false);
  }, true);
}
