import * as THREE from 'three';
import { G, notify } from './state';
import { loadGame } from './save';
import { initShack } from './shack';
import { props, refreshCol, updatePropLods } from './custom';
import { resolve } from './collide';
import { buildHeights, makeTerrain, makeRiver, sharedUniforms, POI, snowThick, setMapScale, heightAt, refreshTerrainThick, setIceEnvironment } from './terrain';
import { buildVegetation, buildStructures, buildings, trees, layers, updateTreeLod } from './world';
import { initMinimap, updateMinimap, mapOpen } from './minimap';
import { loadLevel, setBaked, level } from './leveldata';
import { loadNav, tickNav } from './nav';
import { agentSteer } from './steer';
import { loadGear } from './gear';
import { initProps, updateProps } from './custom';
import { cutCam, buildingZoom } from './buildings';
import { initRoadMask, initRoadWorld } from './roads';
import { initGrass } from './grass';
import { initSculptBoot, treesInBox } from './terraform';
import { initSnowPaint } from './snowpaint';
import { initWater, updateWater, renderReflection } from './water';
import { updateLogs, updateCrates } from './physics';
import { updateRope } from './rope';
import { initWalls } from './rockwall';
import { initGates } from './gate';
import { initShelters, updateShelters, shelterZoomNow, shelterProtects, shelterCovers } from './shelter';
import { initCovers, updateTracers } from './cover';
import { updateBlizzard, resetBlizzard, blizzardBed, blizzardVeil } from './blizzard';
import { initCaves } from './caves';
import { initEditor, updateEditor, dbg, initTreeEdit, applyLevelTrees, setCamTargetRef, restoreCopiedSites } from './editor';
import { Particles, Tracks, Shafts, FogBanks, LightPool, makeSnowfall, makeComposer, layoutPost } from './fx';
import { softDot, smokeTex } from './materials';
import { patchFog, makeLights, updateEnv, env, bindSkyBake } from './env';
import { bootRagdoll } from './ragdoll';
import { loadAll, loadProps } from './models';
import { preloadMapPreviews } from './mapassets';
import { populate, updateFires, updateSnares, fires, logs, spawnLog, pickups, spawnFire, retireFire } from './entities';
import { populateAnimals, updateAnimals, updateRaiders } from './actors';
import { makeCar, car, setLights } from './vehicle';
import { initWorldAxe, syncAxe, axeObject } from './worldaxe';
import { registerObjectiveHighlight, bootObjectiveHighlights, updateObjectiveHighlights } from './objectives';
import { createPlayer, updatePlayer, P, hurt, wound, setCarTrunk, tesana, giveItem, die } from './player';
import { initBlood, updateBlood } from './blood';
import { initEnts, updateEnts, alignAnimalSpawns } from './spawns';
import { preloadAssetCache } from './bootcache';
import { buildHUD, updateHUD, uiKeys, setLoading, showMainMenu, showDeath, waitLoadingScreen, paintBowCharge } from './ui';
import { updateBars } from './bars';
import { updateCook } from './cook';
import { initInput, inp, escOwner } from './input';
import { sfx } from './audio';
import { makeSnowLayer, updateSnowLayer, trailAt, focusSnow } from './snowlayer';

function gameHost() {
  const el = document.getElementById('game');
  if (!el) throw new Error('manca il contenitore del gioco');
  return el;
}
/** Native device pixels, never above 1920×1080 and never reduced later. */
function pixelRatio1080(cssW: number, cssH: number) {
  const dpr = window.devicePixelRatio || 1;
  const natW = cssW * dpr, natH = cssH * dpr;
  const fit = Math.min(1, 1920 / Math.max(natW, 1), 1080 / Math.max(natH, 1));
  return dpr * fit;
}
async function waitSize(host: HTMLElement) {
  while (host.clientWidth < 2 || host.clientHeight < 2) await new Promise((r) => requestAnimationFrame(r));
}
async function boot() {
  await waitLoadingScreen();
  setLoading(0);
  const paint = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
  await paint();
  const rag = bootRagdoll();
  const host = gameHost();
  await waitSize(host);
  const lv = await loadLevel(); setBaked(lv.baked);
  loadNav(level.nav);
  if (typeof level.hour === 'number' && isFinite(level.hour)) G.hour = level.hour;
  if (level.weather) {
    const w = level.weather;
    G.weather.kind = w.kind; G.weather.icon = w.icon; G.weather.wind = w.wind; G.weather.snow = w.snow; G.weather.fog = w.fog; G.weather.tempOff = w.tempOff;
    G.weather.target = { wind: w.wind, snow: w.snow, fog: w.fog, tempOff: w.tempOff };
    G.weather.next = 240;
  }
  await loadGear();
  setLoading(0.03);
  await preloadAssetCache((f) => setLoading(0.03 + f * 0.5));
  setMapScale(level.mapScale);
  patchFog();
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio1080(host.clientWidth, host.clientHeight));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.shadowMap.enabled = true;
  // r185 turns PCFSoft into PCF on the first shadow pass and recompiles every material. Start on PCF.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xaab8c8);
  const camera = new THREE.PerspectiveCamera(30, host.clientWidth / host.clientHeight, 0.5, 700);
  G.scene = scene; G.camera = camera; G.renderer = renderer;
  // scene.environment stays the soft sky the rest of the world (and the liquid water) already uses.
  // The frozen ice gets its own probe, rebaked from the real atmosphere so night reflections go deep blue.
  {
    const pm = new THREE.PMREMGenerator(renderer);
    const es0 = new THREE.Scene();
    es0.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = mix(vec3(0.55,0.6,0.68), vec3(0.75,0.82,0.92), smoothstep(-0.2, 0.6, h)); gl_FragColor = vec4(c, 1.0); }' })));
    scene.environment = pm.fromScene(es0, 0.04).texture;
    scene.environmentIntensity = 0.5;
    const uTop = { value: new THREE.Color(0.62, 0.72, 0.86) };
    const uHor = { value: new THREE.Color(0.45, 0.52, 0.62) };
    const es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { uTop, uHor },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vP; uniform vec3 uTop; uniform vec3 uHor; void main(){ float h = normalize(vP).y; vec3 c = mix(uHor, uTop, smoothstep(-0.05, 0.55, h)); gl_FragColor = vec4(c, 1.0); }',
    })));
    let last = 0;
    let iceEnv: THREE.Texture | null = null;
    const prev = new THREE.Color(), prevH = new THREE.Color();
    const bake = (top: THREE.Color, hor: THREE.Color) => {
      const now = performance.now();
      if (now - last < 1800) return;
      if (iceEnv && Math.hypot(prev.r - top.r, prev.g - top.g, prev.b - top.b) < 0.02 && Math.hypot(prevH.r - hor.r, prevH.g - hor.g, prevH.b - hor.b) < 0.02) { last = now; return; }
      last = now; prev.copy(top); prevH.copy(hor);
      uTop.value.copy(top); uHor.value.copy(hor);
      const next = pm.fromScene(es, 0.04).texture;
      setIceEnvironment(next);
      if (iceEnv) iceEnv.dispose();
      iceEnv = next;
    };
    bake(uTop.value, uHor.value);
    last = 0;
    bindSkyBake(bake);
  }
  makeLights(scene);
  G.add = new Particles(scene, 900, true, softDot, 0);
  G.smoke = new Particles(scene, 1600, false, smokeTex, 1);
  G.tracks = new Tracks(scene);
  G.lights = new LightPool(scene, 6);
  setLoading(0.55);
  await paint();
  buildHeights();
  await rag;
  setLoading(0.56);
  await paint();
  await initSculptBoot((f) => setLoading(0.56 + f * 0.04));
  setLoading(0.61);
  await paint();
  initRoadMask();
  initSnowPaint();
  scene.add(makeTerrain());
  scene.add(makeRiver());
  setLoading(0.64);
  await paint();
  initWalls(scene);
  initGates(scene);
  initShelters(scene);
  initCovers(scene);
  initShack(scene);
  initCaves(scene);
  initWater(scene);
  initBlood(scene);
  makeSnowLayer(scene);
  focusSnow(level.spawn?.x ?? POI.start.x, level.spawn?.z ?? POI.start.z);
  setLoading(0.68);
  await paint();
  await loadProps();
  setLoading(0.72);
  await paint();
  buildVegetation(scene);
  updateTreeLod();
  initTreeEdit(scene);
  applyLevelTrees();
  initRoadWorld(scene);
  initGrass(scene);
  treesInBox(null);
  setLoading(0.7);
  await paint();
  await initProps(scene);
  setLoading(0.76);
  await paint();
  buildStructures(scene);
  restoreCopiedSites();
  const snow = makeSnowfall(scene);
  const shafts = new Shafts(scene);
  for (const b of buildings) for (const w of b.windows) shafts.addShaft(w.p, w.w * 0.9, 5, true, w.n);
  const banks = new FogBanks(scene);
  const fills = buildings.map((b) => { const s = G.lights.add(new THREE.Vector3((b.minX + b.maxX) / 2, b.group.position.y + 2.3, (b.minZ + b.maxZ) / 2), 0xffd2a0, 7, 12, 0); s.on = false; return { b, s }; });
  // building lanterns
  for (const b of buildings) for (const l of b.lights) {
    G.lights.add(l, 0xffb060, 5, 11, 0.6);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.16), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.6, 1.2) }));
    const off = b.lightOff?.[b.lights.indexOf(l)];
    lamp.position.copy(off ?? l.clone().sub(b.group.position));
    b.group.add(lamp);
  }
  const { composer, bloom, grade } = makeComposer(renderer, scene, camera);
  buildHUD();
  initInput(renderer.domElement);
  escOwner.busy = () => dbg.on || mapOpen();
  let started = false;
  const beginGame = (cont: boolean) => {
    const resumed = cont && loadGame();
    if (!resumed) {
      G.hour = 12;
      G.day = 0;
      resetBlizzard();
      alignAnimalSpawns();
      if (cont) notify('Non sono riuscito a caricare la partita salvata: ne inizia una nuova.', 'bad');
      giveItem('can', 1);
    } else notify(`Bentornato: giorno ${G.day}.`, 'good');
    bootObjectiveHighlights();
    if (cont) { camTarget.copy(P.pos); whiteT = 4; grade.uniforms.uWhite.value = 0; }
    started = true;
    sfx.start();
    G.mode = 'play';
    grade.uniforms.uWhite.value = 1;
    tesana.gameplay.levelStart({ levelId: 'valle', levelIndex: 0 });
    agentSteer.rebuild();
  };
  setLoading(0.8);
  await loadAll((f) => setLoading(0.8 + f * 0.1));
  await preloadMapPreviews((f) => setLoading(0.9 + f * 0.03));
  populate();
  populateAnimals();
  initEnts(scene);
  agentSteer.rebuild();
  treesInBox(null); // nothing stays in sculpted ponds or on raised rock
  refreshTerrainThick();
  makeCar(); setCarTrunk();
  createPlayer();
  P.anim.update(0.02);
  P.obj.updateMatrixWorld(true);
  setLoading(0.95);
  await paint();
  initWorldAxe(scene);
  registerObjectiveHighlight('FIND_AXE', axeObject(), { optional: false, thickness: 0.025 });
  registerObjectiveHighlight('INSPECT_VEHICLE', car.obj, { optional: false, thickness: 0.045 });
  const warm = spawnFire(1e6, 1e6);
  warm.obj.position.set(P.pos.x + 1.2, P.pos.y, P.pos.z + 1.2);
  warm.light.pos.set(P.pos.x + 1.2, P.pos.y + 0.9, P.pos.z + 1.2);
  const sh = G.lights.lights[0];
  sh.position.set(P.pos.x, P.pos.y + 1.4, P.pos.z);
  sh.intensity = 6;
  sh.shadow.camera.far = 36;
  sh.shadow.camera.updateProjectionMatrix();
  sh.shadow.autoUpdate = true;
  sh.shadow.needsUpdate = true;
  renderer.shadowMap.needsUpdate = true;
  // pose the menu camera first, so the warmup frame only draws pines the camera frames at full detail
  {
    const sx = level.spawn?.x ?? POI.start.x, sz = level.spawn?.z ?? POI.start.z;
    const pitch = THREE.MathUtils.degToRad(56), D = 30;
    const ty = P.pos.y + 1;
    camera.position.set(sx + Math.cos(pitch) * D * 0.7071, ty + Math.sin(pitch) * D, sz - 10 + Math.cos(pitch) * D * 0.7071);
    camera.lookAt(sx, ty, sz - 10);
    camera.updateMatrixWorld();
    updateTreeLod(camera);
  }
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
  sh.intensity = 0;
  sh.shadow.camera.far = 12;
  sh.shadow.camera.updateProjectionMatrix();
  sh.shadow.autoUpdate = false;
  retireFire(warm);
  setLoading(0.98);
  window.addEventListener('dead', () => showDeath());
  initMinimap();
  initEditor(scene, camera, renderer.domElement);
  (window as any).__q = { G, P, car, buildings, snowThick, trailAt, trees, camera, layers, logs, spawnLog, heightAt, pickups, props, resolve, refreshCol };

  // camera rig. Gameplay zoom is locked: far outside, close inside an explorable building or a shelter that asks for it.
  let zoom = 18, zoomT = 18;
  renderer.domElement.addEventListener('wheel', (e) => {
    if (dbg.on) return;
    if (started) { e.preventDefault(); return; }
    zoomT = THREE.MathUtils.clamp(zoomT + Math.sign(e.deltaY) * 2.5, 10, 36);
  }, { passive: false });
  const camTarget = new THREE.Vector3().copy(P.pos);
  setCamTargetRef(camTarget);
  const lookAhead = new THREE.Vector2();
  const smoothedNdc = new THREE.Vector2();
  const lead = new THREE.Vector3();
  const want = new THREE.Vector3();
  const litCol = new THREE.Color();
  const litWhite = new THREE.Color(1, 1, 1);
  const fogCol = new THREE.Color();
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2();
  let viewRect = renderer.domElement.getBoundingClientRect();
  let rectFrame = 0;
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (w < 2 || h < 2) return;
    const pr = pixelRatio1080(w, h);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h);
    layoutPost(w, h, pr);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    grade.uniforms.uRes.value.set(w, h);
    viewRect = renderer.domElement.getBoundingClientRect();
  };
  new ResizeObserver(resize).observe(host);
  resize();
  const clock = new THREE.Clock();
  let whiteT = 0;
  let aimOver = true;
  let aimMx = Number.NaN, aimMy = Number.NaN;
  setLoading(1);
  await paint();
  await new Promise((r) => setTimeout(r, 160));
  showMainMenu(beginGame);
  const loop = () => {
    requestAnimationFrame(loop);
    const rdt = Math.min(clock.getDelta(), 0.1);
    const dt = dbg.on || G.uiOpen === 'pause' ? 0 : G.uiOpen && G.uiOpen !== 'fire' && G.uiOpen !== 'inv' ? rdt * 0.25 : rdt; // inventory stays live; only the pause menu and the editor freeze the world
    let playDt = dt;
    if (!dbg.on && G.hitStop > 0) {
      G.hitStop = Math.max(0, G.hitStop - rdt);
      playDt = 0;
    }
    if (G.aim.crit > 0) G.aim.crit = Math.max(0, G.aim.crit - rdt);
    if (G.aim.mark > 0) G.aim.mark = Math.max(0, G.aim.mark - rdt);
    if (G.hitShake > 0) G.hitShake = Math.max(0, G.hitShake - rdt);
    if (G.shotKick > 0) G.shotKick = Math.max(0, G.shotKick - rdt);
    if (G.woundKick > 0) G.woundKick = Math.max(0, G.woundKick - rdt);
    G.t += dt;
    sharedUniforms.uTime.value = G.t;
    sharedUniforms.uPlayerP.value.set(P.pos.x, P.pos.y + 1, P.pos.z);
    if (dbg.on) sharedUniforms.uPlayerP.value.set(0, -9999, 0); // nothing turns see-through while editing
    if (!dbg.on) uiKeys();
    const playing = started && G.mode !== 'title' && !dbg.on;
    let pointerOn = false;
    if (inp.mouse.has && playing && !G.uiOpen) {
      if (inp.mouse.x !== aimMx || inp.mouse.y !== aimMy) {
        aimMx = inp.mouse.x; aimMy = inp.mouse.y;
        const el = document.elementFromPoint(aimMx, aimMy);
        aimOver = !el || el === renderer.domElement || renderer.domElement.contains(el);
      }
      if (aimOver) {
        if ((rectFrame++ & 31) === 0) viewRect = renderer.domElement.getBoundingClientRect();
        ndc.set(((aimMx - viewRect.left) / viewRect.width) * 2 - 1, -((aimMy - viewRect.top) / viewRect.height) * 2 + 1);
        pointerOn = true;
        ray.setFromCamera(ndc, camera);
        plane.constant = -(P.pos.y + 1.1);
        ray.ray.intersectPlane(plane, P.aim);
      }
    }
    if (!playing && renderer.domElement.style.cursor) renderer.domElement.style.cursor = '';
    cutCam.copy(camera.position);
    if (playing) {
      tickNav(dt, P.pos.x, P.pos.z);
      updatePlayer(playDt);
      updateAnimals(playDt, { pos: P.pos, heading: P.heading, hurt, noise: P.noise, torch: G.torchLit, inCar: P.inCar, carPos: car.pos, carSpeed: Math.abs(car.speed), speed: P.speed, aiming: P.aiming });
      updateRaiders(playDt, { pos: P.pos, hurt, wound, inCar: P.inCar, speed: P.speed, aiming: P.aiming, lock: P.lock });
      updateEnts(dt, P.pos.x, P.pos.z, P.inCar);
      updateFires(dt);
      updateCook(dt, G.uiOpen === 'pause' ? 0 : rdt);
      updateSnares(dt);
      updateProps(dt, P.pos.x, P.pos.z, P.pos.y);
      updateLogs(dt, P.pos.x, P.pos.z, P.inCar ? Math.sin(car.heading) * car.speed : Math.sin(P.heading) * P.speed, P.inCar ? Math.cos(car.heading) * car.speed : Math.cos(P.heading) * P.speed);
      updateCrates(dt, P.pos.x, P.pos.z, P.inCar ? Math.sin(car.heading) * car.speed : Math.sin(P.heading) * P.speed, P.inCar ? Math.cos(car.heading) * car.speed : Math.cos(P.heading) * P.speed, { on: P.inCar, x: car.pos.x, z: car.pos.z, h: car.heading, vx: Math.sin(car.heading) * car.speed, vz: Math.cos(car.heading) * car.speed, sc: Math.max(0.2, car.obj.scale.x || 1) });
      updateRope(dt);
      const liveDt = G.uiOpen === 'pause' ? 0 : rdt;
      const zCause = updateShelters(liveDt, P.pos.x, P.pos.y, P.pos.z);
      const bCause = updateBlizzard(liveDt);
      if (zCause) die(zCause);
      else if (bCause) die(bCause);
    } else if (P.anim) { P.anim.update(0); P.obj.position.copy(P.pos); }
    updateEnv(playing ? dt : dt * 0.2, dbg.on ? dbg.target : camTarget);
    updateWater(rdt);
    updateBlood(dt);
    updateSnowLayer(dt, dbg.on ? dbg.target.x : P.pos.x, dbg.on ? dbg.target.z : P.pos.z, 0.004 + G.weather.snow * 0.02 + G.weather.wind * 0.006, camera, dbg.on ? dbg.target.y : P.pos.y);
    // camera
    const closeCam = started && !dbg.on && (buildingZoom || shelterZoomNow());
    const shot = level.cam;
    const camZ = !started ? 30 : closeCam ? 10 : dbg.on ? zoom : shot.dist;
    zoom += (camZ - zoom) * Math.min(1, rdt * 2.5);
    const leadK = P.inCar ? car.speed * 0.45 : P.speed * 0.35;
    const leadY = P.inCar ? car.heading : P.heading;
    lead.set(Math.sin(leadY) * leadK, 0, Math.cos(leadY) * leadK);
    want.copy(P.pos).add(lead);
    want.y = P.pos.y + 1;
    if (!started) { const a = G.t * 0.05; const sx = level.spawn?.x ?? POI.start.x, sz = level.spawn?.z ?? POI.start.z; want.set(sx + Math.cos(a) * 6, P.pos.y + 1, sz - 10 + Math.sin(a) * 6); zoom = 30; }
    camTarget.lerp(want, Math.min(1, rdt * 4));
    const pitch = THREE.MathUtils.degToRad(started && !dbg.on ? shot.pitch : (P.inCar ? 52 : 56));
    const yaw = started && !dbg.on ? THREE.MathUtils.degToRad(shot.yaw) : Math.PI / 4;
    const D = zoom;
    const mapOn = mapOpen();
    const indoors = buildingZoom || shelterZoomNow();
    const aimCam = started && !dbg.on && !mapOn && !indoors && G.uiOpen !== 'inv' && G.uiOpen !== 'craft' && G.uiOpen !== 'pause' && !P.inCar && inp.mouse.right && (G.held === 'rifle' || G.held === 'bow' || G.held === 'axe');
    const ndcK = 1 - Math.exp(-3.2 * rdt);
    const ntx = aimCam ? ndc.x : 0, nty = aimCam ? ndc.y : 0;
    smoothedNdc.x += (ntx - smoothedNdc.x) * ndcK;
    smoothedNdc.y += (nty - smoothedNdc.y) * ndcK;
    let wantX = 0, wantZ = 0;
    if (aimCam) {
      const len = Math.hypot(smoothedNdc.x, smoothedNdc.y);
      if (len >= 0.12) {
        const sy = Math.sin(yaw), cy = Math.cos(yaw);
        const rx = cy, rz = -sy;
        const fx = -sy, fz = -cy;
        const dx = rx * smoothedNdc.x + fx * smoothedNdc.y, dz = rz * smoothedNdc.x + fz * smoothedNdc.y;
        const dl = Math.hypot(dx, dz) || 1;
        const reach = (G.held === 'axe' ? 3 : 7.5) * Math.min(1, len / 0.85);
        wantX = dx / dl * reach;
        wantZ = dz / dl * reach;
      }
    }
    const lookK = 1 - Math.exp(-(aimCam ? 2.6 : 3.4) * rdt);
    lookAhead.x += (wantX - lookAhead.x) * lookK;
    lookAhead.y += (wantZ - lookAhead.y) * lookK;
    const lx = lookAhead.x, lz = lookAhead.y;
    camera.position.set(camTarget.x + lx + Math.cos(pitch) * D * Math.sin(yaw), camTarget.y + Math.sin(pitch) * D, camTarget.z + lz + Math.cos(pitch) * D * Math.cos(yaw));
    if (G.shotKick > 0 && G.shotKickDur > 0) {
      const k = G.shotKick / G.shotKickDur;
      const mag = G.shotKickAmp * k;
      camera.position.x += (Math.random() - 0.5) * 2 * mag;
      camera.position.y += (Math.random() - 0.5) * 2 * mag * 0.7;
    }
    if (G.shake > 0) { G.shake = Math.max(0, G.shake - rdt); camera.position.x += (Math.random() - 0.5) * G.shake * 0.6; camera.position.y += (Math.random() - 0.5) * G.shake * 0.6; }
    if (G.hitShake > 0) {
      const k = G.hitShake / 0.14;
      const mag = G.hitMag * k;
      camera.position.x += (Math.random() - 0.5) * mag;
      camera.position.y += (Math.random() - 0.5) * mag * 0.65;
    }
    if (G.woundKick > 0) {
      const k = G.woundKick / 0.16;
      camera.position.y += k * 0.09;
      camera.position.x += Math.sin(G.t * 28) * k * 0.025;
    }
    camera.lookAt(camTarget.x + lx, camTarget.y, camTarget.z + lz);
    if (G.wet > 0.04) {
      const m = 0.016 * G.wet * (G.stats.warmth < 22 ? 1.7 : 1);
      camera.position.x += Math.sin(G.t * 19) * m;
      camera.position.y += Math.cos(G.t * 31) * m * 0.5;
    }
    updateBars(playing ? rdt : 0);
    updateEditor(rdt);
    camera.updateMatrixWorld();
    if (pointerOn) {
      ray.setFromCamera(ndc, camera);
      plane.constant = -(P.pos.y + 1.1);
      ray.ray.intersectPlane(plane, P.aim);
    }
    updateTreeLod(camera);
    updatePropLods(camera);
    syncAxe(dbg.on);
    if (playing) updateObjectiveHighlights(rdt, camera, P.pos);
    // effects
    const W = G.weather;
    snow.mat.uniforms.uTime.value = G.t;
    snow.mat.uniforms.uCenter.value.copy(camera.position).lerp(camTarget, 0.55);
    snow.mat.uniforms.uWind.value.copy(G.windVec).multiplyScalar(1.4);
    snow.mat.uniforms.uFall.value = 1.0 + W.snow * 1.6 + W.wind * 0.8;
    snow.mat.uniforms.uFocus.value = camera.position.distanceTo(camTarget);
    snow.mat.uniforms.uScale.value = renderer.domElement.height * 0.9;
    snow.mat.uniforms.uCol.value.setScalar(0.55 + env.light * 0.45);
    const flake = W.kind === 'Sereno' ? 0
      : W.kind === 'Nevicata leggera' ? 0.14 * Math.min(1, W.snow / 0.45)
      : W.kind === 'Vento gelido' ? 0.46
      : W.kind === 'Bufera di neve' ? Math.min(1, Math.max(W.snow, 0.35))
      : Math.min(0.08, W.snow);
    snow.mat.uniforms.uAlpha.value = W.kind === 'Bufera di neve' ? 0.92 : W.kind === 'Vento gelido' ? 0.78 : 0.62;
    snow.geo.setDrawRange(0, Math.floor((G.quality === 0 ? 4000 : snow.N) * flake));
    G.tracks.real.value += dt;
    G.tracks.clock.value += dt * (0.25 + W.snow * 1.6 + W.wind * 0.9);
    litCol.copy(env.hemi.color).multiplyScalar(env.hemi.intensity * 0.8).lerp(litWhite, 0.15);
    (G.smoke.mesh.material as THREE.ShaderMaterial).uniforms.uLight.value.copy(litCol);
    G.add.update(dt, G.windVec); 
    const stormBed = playing ? blizzardBed() : 0;
    G.smoke.mistGain = stormBed;
    if (stormBed > 0.01) G.smoke.cullMist((x, y, z) => shelterCovers(x, y, z));
    G.smoke.update(dt, G.windVec);
    updateTracers(dt);
    // windblown snow off the ground. In a blizzard this vapour fades with the storm and never enters a shelter.
    if (playing && W.wind > 0.35 && Math.random() < dt * W.wind * W.wind * 34) {
      const a = Math.random() * 6.28, rr = 4 + Math.random() * 18;
      const x = camTarget.x + Math.cos(a) * rr, z = camTarget.z + Math.sin(a) * rr;
      const y = P.pos.y + 0.2;
      const inStorm = stormBed > 0;
      if (!(inStorm && shelterCovers(x, y, z))) {
        G.smoke.emit({ x, y, z, vx: G.windVec.x * 1.5, vy: 0.5, vz: G.windVec.z * 1.5, max: 2.5, s0: 0.5, s1: 3, r: 0.95, g: 0.97, b: 1, a: 0.22 * W.wind, drag: 0.2, mist: inStorm });
      }
    }
    if (stormBed > 0) {
      const n = Math.min(G.quality === 0 ? 4 : 8, Math.ceil(dt * (G.quality === 0 ? 14 : 32)));
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28, rr = 1.5 + Math.random() * 24;
        const x = camTarget.x + Math.cos(a) * rr, z = camTarget.z + Math.sin(a) * rr;
        const y = heightAt(x, z) + 0.08 + Math.random() * 0.35;
        if (shelterCovers(x, y, z)) continue;
        const along = 0.7 + Math.random() * 0.55;
        G.smoke.emit({
          x, y, z,
          vx: G.windVec.x * along, vy: 0.04 + Math.random() * 0.12, vz: G.windVec.z * along,
          max: 1.4 + Math.random() * 1.3, s0: 1.1 + Math.random() * 0.8, s1: 2.6 + Math.random() * 1.6,
          r: 0.94, g: 0.97, b: 1, a: 0.22 + Math.random() * 0.16, drag: 0.12, grav: 0.22, mist: true,
        });
      }
    }
    // chimney smoke at the cabin
    shafts.update(camTarget, env.sunDir, env.sunCol, env.shaftI, camera.position, G.t, env.interiorI);
    banks.update(dt, camTarget, G.windVec, fogCol.copy(env.fog.color).lerp(litWhite, 0.15 * env.light), 0.3 + W.fog * 0.9);
    for (const f of fills) {
      f.s.on = f.b.inside && f.b.group.visible;
      f.s.pos.set((f.b.minX + f.b.maxX) / 2, f.b.group.position.y + 2.3, (f.b.minZ + f.b.maxZ) / 2);
    }
    // houses placed in the editor get the same warm light inside
    for (const b of buildings) if (b.inside && !fills.some((f) => f.b === b)) { const s = G.lights.add(new THREE.Vector3((b.minX + b.maxX) / 2, b.group.position.y + 2.3, (b.minZ + b.maxZ) / 2), 0xffd2a0, 7, 12, 0); fills.push({ b, s }); }
    G.lights.update(camTarget, G.t, G.quality > 0 || env.night > 0.45);
    // post fx — the saved look, plus the bits the body still drives (frost, damage, fade-in)
    const post = level.post, gu = grade.uniforms;
    gu.uTime.value = G.t;
    gu.uContrast.value = env.contrast; gu.uSat.value = env.sat; gu.uCold.value = env.cold;
    gu.uTilt.value = G.quality === 0 ? 0 : post.tilt;
    gu.uVig.value = post.vig; gu.uVigSoft.value = post.vigSoft;
    gu.uStorm.value = playing ? blizzardVeil() : 0;
    gu.uGrain.value = post.grain; gu.uGrainSize.value = post.grainSize;
    gu.uChroma.value = post.chroma; gu.uDistort.value = post.distort;
    gu.uSharp.value = post.sharp; gu.uFxaa.value = post.fxaa;
    gu.uGamma.value = post.gamma; gu.uLift.value = post.lift; gu.uGain.value = post.gain;
    gu.uHue.value = post.hue; gu.uVibrance.value = post.vibrance; gu.uFade.value = post.fade;
    gu.uSplit.value = post.split; gu.uBars.value = post.bars; gu.uDither.value = post.dither;
    (gu.uShadCol.value as THREE.Color).set(post.shadCol); (gu.uHighCol.value as THREE.Color).set(post.highCol);
    gu.uFrost.value = Math.max(THREE.MathUtils.clamp((35 - G.stats.warmth) / 35, 0, 1), (G.wet || 0) * 0.85) * post.frost;
    gu.uWet.value = G.wet || 0;
    G.flash = Math.max(0, G.flash - rdt * 2);
    gu.uFlash.value = G.flash * post.flash;
    if (started && whiteT < 4) { whiteT += rdt; gu.uWhite.value = Math.max(0, 1 - whiteT / 3.5); }
    bloom.enabled = G.quality > 0;
    bloom.strength = post.bloom + env.night * post.bloomNight;
    bloom.radius = post.bloomR; bloom.threshold = post.bloomT;
    renderReflection(renderer, scene, camera, dbg.on ? dbg.target : camTarget);
    // sound
    let fireNear = 0;
    for (let i = 0; i < fires.length; i++) {
      const f = fires[i];
      if (f.fuel > 0) fireNear = Math.max(fireNear, Math.max(0, 1 - f.pos.distanceTo(P.pos) / 12));
    }
    sfx.setAmb(W.wind, !!G.insideB || P.inCar, fireNear, P.inCar && car.running ? 1 : 0, Math.abs(car.speed), playing ? blizzardBed() : 0, playing && shelterProtects() && blizzardBed() > 0.02);
    if (!P.inCar) setLights(false, 0, 0);
    if (playing) updateHUD();
    paintBowCharge();
    updateMinimap(P.inCar ? car.pos.x : P.pos.x, P.inCar ? car.pos.z : P.pos.z, P.inCar ? car.heading : P.heading, playing);
    composer.render(rdt);
  };
  loop();
}
export function startValanga() {
  if (typeof document === 'undefined') return;
  const w = window as unknown as { __valangaBoot?: boolean };
  if (w.__valangaBoot) return;
  w.__valangaBoot = true;
  void boot();
}
