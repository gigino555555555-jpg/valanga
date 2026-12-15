import * as THREE from 'three';
import { G, notify } from './state';
import { heightAt, POI, mapEdge, onRiver, snowThick } from './terrain';
import { gltfs } from './models';
import { query, type Col } from './collide';
import { Grid } from './items';
import { clamp } from './util';
import { sfx } from './audio';
import type { Log, Container } from './entities';
import { stamp } from './snowlayer';
import { level, defaultBed, cargoScale, type BedLayout, type BedSlot, type VehicleSpawn } from './leveldata';
import { attachXray } from './xray';

export const car = {
  obj: new THREE.Group(), body: null as THREE.Object3D | null, pos: new THREE.Vector3(), heading: -0.6, speed: 0, lat: 0, steer: 0, hp: 55, fuel: 0,
  running: false, logs: [] as Log[], crates: [] as Container[], trunk: new Grid(6, 4, 'Bagagliaio'), lights: [] as THREE.SpotLight[], cones: [] as THREE.Mesh[], tail: null as THREE.Object3D | null,
  trackD: 0, pitch: 0, roll: 0, chains: false,
};

const WHEELBASE = 2.56;
const RIM_OFF: Record<string, [number, number]> = {
  WheelFR: [0.062, 0.007], WheelFL: [0.062, 0.005], WheelRR: [0.054, -0.013], WheelRL: [0.056, -0.012],
};
interface WheelRig { steer: THREE.Group; spin: THREE.Group; front: boolean; restY: number }
const wheels: WheelRig[] = [];
const _v = new THREE.Vector3();
const _up = new THREE.Vector3();
const _hits: Col[] = [];

function rigWheels(root: THREE.Object3D) {
  wheels.length = 0;
  for (const name of ['WheelFL', 'WheelFR', 'WheelRL', 'WheelRR']) {
    const mesh = root.getObjectByName(name) as THREE.Mesh | undefined;
    if (!mesh || !mesh.parent) continue;
    const parent = mesh.parent;
    const steer = new THREE.Group();
    steer.name = name + '_steer';
    const [cy, cz] = RIM_OFF[name] ?? [0.06, 0];
    steer.position.copy(mesh.position);
    steer.quaternion.copy(mesh.quaternion);
    steer.scale.copy(mesh.scale);
    steer.position.y += cy;
    steer.position.z += cz;
    const spin = new THREE.Group();
    spin.name = name + '_spin';
    mesh.position.set(0, -cy, -cz);
    mesh.quaternion.identity();
    mesh.scale.set(1, 1, 1);
    parent.remove(mesh);
    spin.add(mesh);
    steer.add(spin);
    parent.add(steer);
    wheels.push({ steer, spin, front: name.startsWith('WheelF'), restY: steer.position.y });
  }
}

export function makeCar() {
  const g = car.obj;
  const x = POI.vehicle.x, z = POI.vehicle.z;
  car.pos.set(x, heightAt(x, z), z);
  G.scene.add(g);
  const src = gltfs.offroad;
  if (src) {
    const b = src.scene.clone(true);
    rigWheels(b);
    b.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true;
      const mt = m.material as THREE.MeshStandardMaterial;
      if (mt?.isMeshStandardMaterial) { mt.metalness = Math.min(mt.metalness, 0.55); mt.roughness = Math.max(mt.roughness, 0.55); }
    });
    g.add(b);
    car.body = b;
  } else {
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.6, 4.54), new THREE.MeshStandardMaterial({ color: 0x3a4038 }));
    b.position.y = 1.15; g.add(b); car.body = b;
  }
  // lamp glass sits just behind the bumper: x ±0.57, y 0.96, z 1.85
  const coneG = new THREE.ConeGeometry(2.4, 14, 20, 1, true);
  coneG.translate(0, -7, 0); coneG.rotateX(-Math.PI / 2);
  const coneM = new THREE.ShaderMaterial({
    uniforms: { uI: { value: 0 } },
    vertexShader: `varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ vZ = position.z / 14.0; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uI; varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ float e = pow(abs(dot(vN, vV)), 1.5); float a = (1.0 - vZ) * (1.0 - vZ) * e * uI; gl_FragColor = vec4(vec3(1.0, 0.95, 0.82) * a, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  for (const sx of [-0.57, 0.57]) {
    const l = new THREE.SpotLight(0xfff0d0, 0, 42, 0.4, 0.55, 1.3);
    l.position.set(sx, 0.96, 1.84);
    l.target.position.set(sx * 0.15, 0.2, 16);
    l.castShadow = false;
    g.add(l); g.add(l.target);
    car.lights.push(l);
    const c = new THREE.Mesh(coneG, coneM);
    c.position.set(sx, 0.96, 1.9); c.rotation.x = 0.05; c.renderOrder = 8;
    g.add(c); car.cones.push(c);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.09, 14), new THREE.MeshBasicMaterial({ color: 0x222222 }));
    lens.position.set(sx, 0.96, 1.88); lens.name = 'lens'; g.add(lens);
  }
  const tailMat = new THREE.MeshBasicMaterial({ color: 0x330000 });
  const tail = new THREE.Group();
  for (const sx of [-0.56, 0.56]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.04), tailMat);
    m.position.set(sx, 0.83, -2.24); m.name = 'tail'; tail.add(m);
  }
  g.add(tail); car.tail = tail;
  car.trunk.add('kit', 1); car.trunk.add('scrap', 1);
  attachXray(g, 'vehicle');
  applyVehicleSpawn(level.vehicle);
}
/** size the collision and the roof rack follow. 1 is the model as shipped. */
function userScale() { return Math.max(0.2, car.obj.scale.x || 1); }

type Hull = { minX: number; maxX: number; minZ: number; maxZ: number };
let hull: Hull | null = null;
const _hullBox = new THREE.Box3();
const _hullOne = new THREE.Box3();
const _hullInv = new THREE.Matrix4();
/** footprint of the body in the truck's own XZ, scale removed. Cones and glass stay out of it. */
function carHull(): Hull {
  if (hull) return hull;
  _hullBox.makeEmpty();
  const root = car.body ?? car.obj;
  root.updateWorldMatrix(true, true);
  car.obj.updateWorldMatrix(true, false);
  _hullInv.copy(car.obj.matrixWorld).invert();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry) return;
    if (m.name === 'lens' || m.name === 'tail' || m.name === 'xray' || m.name === 'obj-outline') return;
    if (m.userData.xray || m.userData.objOutline) return;
    if (m.geometry.type === 'ConeGeometry') return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox;
    if (!bb) return;
    _hullOne.copy(bb).applyMatrix4(m.matrixWorld).applyMatrix4(_hullInv);
    _hullBox.union(_hullOne);
  });
  hull = _hullBox.isEmpty()
    ? { minX: -1.075, maxX: 1.075, minZ: -2.27, maxZ: 2.27 }
    : { minX: _hullBox.min.x, maxX: _hullBox.max.x, minZ: _hullBox.min.z, maxZ: _hullBox.max.z };
  return hull;
}
/** Collision sits a few centimetres inside the outermost vertex, so you meet the panels, not an invisible box. */
const SKIN = 0.03;
function hitHull(): Hull {
  const b = carHull();
  const k = 0.05;
  return {
    minX: b.minX + k, maxX: b.maxX - k,
    minZ: b.minZ + k, maxZ: b.maxZ - k,
  };
}
/** Gameplay circles are fat enough for a person. The truck should meet the wood, the stone, the prop. */
function contactR(c: { r: number; tag?: string }) {
  const r = c.r;
  if (c.tag === 'tree') return Math.max(0.05, r * 0.3);
  if (c.tag === 'rock') return Math.max(0.08, r * 0.5);
  if (c.tag === 'prop') return Math.max(0.05, r * 0.4);
  return Math.max(0.05, r * 0.5);
}
/** metres from (x, z) to the truck's footprint. 0 when you are standing inside it. */
export function distToCarEdge(x: number, z: number) {
  const b = carHull();
  const sc = userScale();
  const dx = x - car.pos.x, dz = z - car.pos.z;
  const h = car.heading;
  const lx = (dx * Math.cos(h) - dz * Math.sin(h)) / sc;
  const lz = (dx * Math.sin(h) + dz * Math.cos(h)) / sc;
  const ox = lx < b.minX ? b.minX - lx : lx > b.maxX ? lx - b.maxX : 0;
  const oz = lz < b.minZ ? b.minZ - lz : lz > b.maxZ ? lz - b.maxZ : 0;
  return Math.hypot(ox, oz) * sc;
}
/** how close you must be to the pickup bed to load or unload. The nose of the truck does not count. */
export const BED_REACH = 1;
/** metres from (x, z) to the open bed at the back. 0 when you are standing in it. */
export function distToBed(x: number, z: number) {
  const b = carHull();
  const sc = userScale();
  const dx = x - car.pos.x, dz = z - car.pos.z;
  const h = car.heading;
  const lx = (dx * Math.cos(h) - dz * Math.sin(h)) / sc;
  const lz = (dx * Math.sin(h) + dz * Math.cos(h)) / sc;
  // +Z is the nose. The bed is the rear, from the tailgate to the first cargo slot.
  const zRear = b.minZ;
  const zFront = -0.4;
  const ox = lx < b.minX ? b.minX - lx : lx > b.maxX ? lx - b.maxX : 0;
  const oz = lz < zRear ? zRear - lz : lz > zFront ? lz - zFront : 0;
  return Math.hypot(ox, oz) * sc;
}
function placeCar(snap = false) {
  const sc = userScale();
  const h = car.heading, fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
  const L = (WHEELBASE * 0.5) * sc, W = 0.85 * sc;
  const hf = heightAt(car.pos.x + fx * L, car.pos.z + fz * L), hb = heightAt(car.pos.x - fx * L, car.pos.z - fz * L);
  const hr = heightAt(car.pos.x + rx * W, car.pos.z + rz * W), hl = heightAt(car.pos.x - rx * W, car.pos.z - rz * W);
  const tp = Math.atan2(hb - hf, 2 * L), tr = Math.atan2(hr - hl, 2 * W);
  if (snap) { car.pitch = tp; car.roll = tr; }
  else { car.pitch += (tp - car.pitch) * 0.3; car.roll += (tr - car.roll) * 0.3; }
  car.pos.y = (hf + hb + hr + hl) / 4;
  car.obj.position.copy(car.pos);
  car.obj.rotation.set(0, 0, 0);
  car.obj.rotateY(h); car.obj.rotateX(car.pitch); car.obj.rotateZ(car.roll);
}
function updateWheels(dt: number) {
  const sc = userScale();
  for (const wh of wheels) {
    // the mesh's steer axis is mirrored: positive steer yaws the nose left, so the tyre turns the other way
    wh.steer.rotation.y = wh.front ? -car.steer : 0;
    wh.spin.rotation.x += (car.speed / (wh.restY * sc)) * dt;
  }
}
function plantWheels() {
  if (!wheels.length) return;
  const sc = userScale();
  for (const w of wheels) w.steer.position.y = w.restY;
  car.obj.updateMatrixWorld(true);
  _up.set(0, 1, 0).applyQuaternion(car.obj.quaternion);
  const k = Math.max(0.35, _up.y);
  for (const w of wheels) {
    w.steer.getWorldPosition(_v);
    const ground = heightAt(_v.x, _v.z);
    const delta = (ground + w.restY * sc - _v.y) / k / sc;
    w.steer.position.y = clamp(w.restY + delta, w.restY - 0.18, w.restY + 0.18);
  }
}
let vehTouched = false;
export function touchVehicle() { vehTouched = true; }
/** drop the car on the ground, facing h (radians), at uniform size s (1 = as it is now) */
export function poseVehicle(x: number, z: number, h: number, s: number) {
  car.heading = h;
  car.speed = 0;
  car.lat = 0;
  car.steer = 0;
  car.obj.scale.setScalar(Math.max(0.25, Math.min(4, s || 1)));
  car.pos.x = x;
  car.pos.z = z;
  placeCar(true);
  for (const w of wheels) w.steer.rotation.y = 0;
  plantWheels();
  layoutLogs();
}
export function applyVehicleSpawn(v: VehicleSpawn | null) {
  const d = v ?? { x: POI.vehicle.x, z: POI.vehicle.z, h: -0.6, s: 1 };
  poseVehicle(d.x, d.z, d.h, d.s);
}
export function readVehicle(): VehicleSpawn {
  const sc = car.obj.scale;
  const s = (sc.x + sc.y + sc.z) / 3;
  const r = (n: number, k = 100) => Math.round(n * k) / k;
  return { x: r(car.pos.x), z: r(car.pos.z), h: r(car.heading, 1000), s: r(Math.max(0.25, Math.min(4, s || 1)), 1000) };
}
/** write the live pose into the level. Without force, only if the gizmo moved it. */
export function commitVehicle(force = false): boolean {
  if (!force && !vehTouched) return false;
  const v = readVehicle();
  car.obj.scale.setScalar(v.s);
  level.vehicle = v;
  vehTouched = false;
  return true;
}
/** back to the valley's default spot; a new game follows the map again */
export function resetVehicleSpawn() {
  vehTouched = false;
  level.vehicle = null;
  applyVehicleSpawn(null);
}
export function setLights(on: boolean, night: number, fog: number) {
  for (const l of car.lights) l.intensity = on ? 120 : 0;
  for (const c of car.cones) { (c.material as THREE.ShaderMaterial).uniforms.uI.value = on ? 0.05 + night * 0.25 + fog * 0.12 : 0; c.visible = on; }
  car.obj.traverse((o) => { if (o.name === 'lens') ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(on ? 0xfff6dd : 0x222222); });
  if (car.tail) car.tail.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.MeshBasicMaterial).color.set(on ? 0xff2010 : 0x330000); });
}
export function carReady() { return G.car.battery && G.car.parts >= 2 && G.car.fuelIn; }
let testDrive = false;
/** the editor's prova: the truck stays drivable after you step out, until Fine prova */
export function setTestDrive(on: boolean) { testDrive = on; }
export function isTestDrive() { return testDrive; }
export function canDrive() { return testDrive || carReady(); }

export function ensureBed(): BedLayout {
  if (!level.bed) level.bed = defaultBed();
  return level.bed;
}
export function resetBed() { level.bed = defaultBed(); }
function bedSlot(kind: 'logs' | 'crates', i: number): BedSlot {
  const lay = level.bed ?? defaultBed();
  return lay[kind][i] ?? defaultBed()[kind][i];
}
const _bed = new THREE.Vector3();
const _bq = new THREE.Quaternion();
const _eq = new THREE.Quaternion();
/** a crate on the bed draws after the truck silhouette, so it does not turn the vehicle into an xray */
function bedCrateDraw(obj: THREE.Object3D, onBed: boolean) {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData.xray) return;
    if (onBed) {
      if (mesh.userData._bedOrd == null) mesh.userData._bedOrd = mesh.renderOrder;
      if (mesh.renderOrder < 4.5) mesh.renderOrder = 4.5;
    } else if (mesh.userData._bedOrd != null) {
      mesh.renderOrder = mesh.userData._bedOrd as number;
      delete mesh.userData._bedOrd;
    }
  });
}
export function releaseBedCrate(obj: THREE.Object3D) { bedCrateDraw(obj, false); }
function putOnBed(obj: THREE.Object3D, slot: BedSlot, kind: 'logs' | 'crates', keepScale = false) {
  car.obj.updateMatrix();
  _bed.set(slot.x, slot.y, slot.z).applyMatrix4(car.obj.matrix);
  obj.position.copy(_bed);
  _eq.setFromEuler(new THREE.Euler(slot.rx, slot.ry, slot.rz));
  _bq.copy(car.obj.quaternion).multiply(_eq);
  obj.quaternion.copy(_bq);
  if (!keepScale) obj.scale.setScalar(cargoScale(kind));
  if (kind === 'crates') bedCrateDraw(obj, true);
}
export function layoutLogs() {
  car.logs.forEach((l, i) => putOnBed(l.obj, bedSlot('logs', i), 'logs'));
  car.crates.forEach((c, i) => putOnBed(c.obj, bedSlot('crates', i), 'crates', c.name === 'model'));
}

/** 0 ignore, 1 stop softly, 2 a real hit (tree, boulder, wall) */
function blocker(c: Col): 0 | 1 | 2 {
  if (c.kind === 'c') {
    if (c.tag === 'fire') return 0;
    if (c.tag === 'tree') return c.r >= 0.18 ? 2 : 0;
    if (c.tag === 'rock') return c.r >= 0.9 ? 2 : 0;
    if (c.tag === 'prop') return c.r >= 0.9 ? 1 : 0;
    if (c.r >= 1.5) return 2;
    if (c.r >= 1.15) return 1;
    return 0;
  }
  const sx = c.maxX - c.minX, sz = c.maxZ - c.minZ;
  const small = Math.min(sx, sz), big = Math.max(sx, sz);
  if (small <= 0.42 && big >= 1.6) return 2;
  if (small >= 1.7 && big >= 1.7) return 2;
  return 0;
}
function separate(p: { x: number; z: number }, r: number) {
  query(p.x, p.z, r + 2.4, _hits);
  let hit = false, hard = false, nx = 0, nz = 0;
  for (const c of _hits) {
    if (c.kind === 'c') continue; // trunks and boulders are the hull's job; these probes are walls and boxes
    const kind = blocker(c);
    if (!kind) continue;
    const qx = Math.max(c.minX, Math.min(p.x, c.maxX)), qz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
    const dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
    if (d < r) {
      hit = true; if (kind === 2) hard = true;
      if (d > 1e-5) { nx = dx / d; nz = dz / d; p.x = qx + nx * r; p.z = qz + nz * r; }
      else {
        const l = p.x - c.minX, rr = c.maxX - p.x, t = p.z - c.minZ, b = c.maxZ - p.z, m = Math.min(l, rr, t, b);
        if (m === l) { p.x = c.minX - r; nx = -1; nz = 0; }
        else if (m === rr) { p.x = c.maxX + r; nx = 1; nz = 0; }
        else if (m === t) { p.z = c.minZ - r; nx = 0; nz = -1; }
        else { p.z = c.maxZ + r; nx = 0; nz = 1; }
      }
    }
  }
  return { hit, hard, nx, nz };
}
/** The whole footprint, not eight corner spheres: a trunk used to slip between the probes. */
function separateHull() {
  const b = hitHull();
  const sc = userScale();
  const hdg = car.heading;
  const co = Math.cos(hdg), si = Math.sin(hdg);
  const reach = (Math.hypot(Math.max(-b.minX, b.maxX), Math.max(-b.minZ, b.maxZ)) + 1.2) * sc;
  query(car.pos.x, car.pos.z, reach, _hits);
  let hit = false, hard = false, nx = 0, nz = 0, deepest = 0;
  for (const col of _hits) {
    if (col.kind !== 'c') continue;
    const kind = blocker(col);
    if (!kind) continue;
    const dx = col.x - car.pos.x, dz = col.z - car.pos.z;
    const lx = (dx * co - dz * si) / sc;
    const lz = (dx * si + dz * co) / sc;
    const cr = contactR(col) / sc;
    const qx = Math.max(b.minX, Math.min(lx, b.maxX));
    const qz = Math.max(b.minZ, Math.min(lz, b.maxZ));
    const ex = lx - qx, ez = lz - qz, dist = Math.hypot(ex, ez);
    if (dist >= cr) continue;
    let ux: number, uz: number, pen: number;
    if (dist > 1e-4) { ux = ex / dist; uz = ez / dist; pen = cr - dist; }
    else {
      const L = lx - b.minX, Rgt = b.maxX - lx, Dn = lz - b.minZ, Up = b.maxZ - lz, m = Math.min(L, Rgt, Dn, Up);
      pen = m + cr;
      if (m === L) { ux = -1; uz = 0; }
      else if (m === Rgt) { ux = 1; uz = 0; }
      else if (m === Dn) { ux = 0; uz = -1; }
      else { ux = 0; uz = 1; }
    }
    const wx = co * ux + si * uz, wz = -si * ux + co * uz;
    const push = pen * sc;
    car.pos.x -= wx * push;
    car.pos.z -= wz * push;
    hit = true;
    if (kind === 2) hard = true;
    if (push > deepest) { deepest = push; nx = -wx; nz = -wz; }
  }
  return { hit, hard, nx, nz };
}
/** On foot the truck is solid, including while it is parked. */
export function pushOutOfCar(x: number, y: number, z: number, _r: number) {
  const sc = userScale();
  if (y > car.pos.y + 2.2 * sc) return { x, z };
  const b = hitHull();
  const hdg = car.heading;
  const co = Math.cos(hdg), si = Math.sin(hdg);
  const dx = x - car.pos.x, dz = z - car.pos.z;
  if (dx * dx + dz * dz > (6 * sc) * (6 * sc)) return { x, z };
  let px = x, pz = z;
  const cr = SKIN / sc;
  for (let n = 0; n < 2; n++) {
    const lx = ((px - car.pos.x) * co - (pz - car.pos.z) * si) / sc;
    const lz = ((px - car.pos.x) * si + (pz - car.pos.z) * co) / sc;
    const qx = Math.max(b.minX, Math.min(lx, b.maxX));
    const qz = Math.max(b.minZ, Math.min(lz, b.maxZ));
    const ex = lx - qx, ez = lz - qz, dist = Math.hypot(ex, ez);
    if (dist >= cr) break;
    let ux: number, uz: number, pen: number;
    if (dist > 1e-4) { ux = ex / dist; uz = ez / dist; pen = cr - dist; }
    else {
      const L = lx - b.minX, Rgt = b.maxX - lx, Dn = lz - b.minZ, Up = b.maxZ - lz, m = Math.min(L, Rgt, Dn, Up);
      pen = m + cr;
      if (m === L) { ux = -1; uz = 0; }
      else if (m === Rgt) { ux = 1; uz = 0; }
      else if (m === Dn) { ux = 0; uz = -1; }
      else { ux = 0; uz = 1; }
    }
    px += (co * ux + si * uz) * pen * sc;
    pz += (-si * ux + co * uz) * pen * sc;
  }
  return { x: px, z: pz };
}

/** returns damage dealt to the car this frame */
export function driveCar(dt: number, throttle: number, steerIn: number) {
  const powered = car.hp > 0 && car.fuel > 0;
  const maxV = car.chains ? 15 : 12.5;
  if (car.fuel <= 0 && Math.abs(throttle) > 0.1 && Math.random() < dt) notify('Il fuoristrada è senza benzina.', 'bad');
  const ice = onRiver(car.pos.x, car.pos.z);
  const snow = ice ? 0 : snowThick(car.pos.x, car.pos.z);
  // brake to a stop before the gearbox will take reverse (and the other way round)
  const braking = (throttle < 0 && car.speed > 0.45) || (throttle > 0 && car.speed < -0.45);
  if (!powered) car.speed -= car.speed * dt * 0.6;
  else if (braking) {
    const s = Math.sign(car.speed) || 1;
    car.speed -= s * 11 * dt;
    if (s * car.speed < 0) car.speed = 0;
  } else if (throttle > 0) {
    car.speed += 4.6 * (1 - clamp(car.speed / (maxV * 1.05), 0, 1)) * dt;
  } else if (throttle < 0) {
    car.speed -= 3.2 * (1 - clamp(-car.speed / 5.2, 0, 1)) * dt;
  }
  const drag = 0.42 + snow * 0.55 + (throttle === 0 || braking ? 0.5 : 0.06);
  car.speed -= car.speed * drag * dt;
  const roll = (0.22 + snow * 1.05) * dt;
  if (Math.abs(car.speed) <= roll) car.speed = 0; else car.speed -= Math.sign(car.speed) * roll;
  car.speed = clamp(car.speed, -5.2, car.hp > 0 ? maxV : 0);

  const steerMax = 0.55 / (1 + Math.abs(car.speed) * 0.055);
  car.steer += (clamp(steerIn, -1, 1) * steerMax - car.steer) * Math.min(1, dt * 7);

  let fx = Math.sin(car.heading), fz = Math.cos(car.heading);
  let rx = Math.cos(car.heading), rz = -Math.sin(car.heading);
  let vx = fx * car.speed + rx * car.lat;
  let vz = fz * car.speed + rz * car.lat;
  const sc = userScale();
  // bicycle: the same wheel angle yaws the other way once the truck is rolling backwards
  car.heading -= Math.tan(car.steer) * (car.speed / (WHEELBASE * sc)) * dt;
  fx = Math.sin(car.heading); fz = Math.cos(car.heading);
  rx = Math.cos(car.heading); rz = -Math.sin(car.heading);
  car.speed = vx * fx + vz * fz;
  car.lat = vx * rx + vz * rz;
  const grip = (ice ? 1.6 : 6.5) * (1 - Math.min(0.5, snow));
  car.lat *= Math.exp(-dt * grip);
  car.lat = clamp(car.lat, -6, 6);
  vx = fx * car.speed + rx * car.lat;
  vz = fz * car.speed + rz * car.lat;
  car.pos.x += vx * dt;
  car.pos.z += vz * dt;
  if (!braking && throttle !== 0 && car.fuel > 0) car.fuel = Math.max(0, car.fuel - Math.abs(throttle) * dt * 0.12);

  let dmg = 0;
  const pr = SKIN * sc;
  const hbSkin = hitHull();
  const rim: [number, number][] = [];
  for (let i = 0; i <= 6; i++) {
    const x = hbSkin.minX + (hbSkin.maxX - hbSkin.minX) * (i / 6);
    rim.push([hbSkin.minZ, x], [hbSkin.maxZ, x]);
  }
  for (let i = 1; i <= 5; i++) {
    const z = hbSkin.minZ + (hbSkin.maxZ - hbSkin.minZ) * (i / 6);
    rim.push([z, hbSkin.minX], [z, hbSkin.maxX]);
  }
  for (let iter = 0; iter < 3; iter++) {
    fx = Math.sin(car.heading); fz = Math.cos(car.heading);
    rx = Math.cos(car.heading); rz = -Math.sin(car.heading);
    const hull = separateHull();
    if (hull.hit) {
      const into = -(vx * hull.nx + vz * hull.nz);
      if (into > 0) {
        vx += hull.nx * into; vz += hull.nz * into;
        if (hull.hard && into > 7.5) {
          dmg = Math.max(dmg, (into - 7.5) * 2.4);
          sfx.thump();
          G.shake = Math.max(G.shake, 0.28);
        }
      }
    }
    for (const [lz, lx] of rim) {
      const ox = (fx * lz + rx * lx) * sc, oz = (fz * lz + rz * lx) * sc;
      const p = { x: car.pos.x + ox, z: car.pos.z + oz };
      const x0 = p.x, z0 = p.z;
      const sep = separate(p, pr);
      if (!sep.hit) continue;
      car.pos.x += p.x - x0; car.pos.z += p.z - z0;
      const into = -(vx * sep.nx + vz * sep.nz);
      if (into > 0) {
        vx += sep.nx * into; vz += sep.nz * into;
        if (sep.hard && into > 7.5) {
          dmg = Math.max(dmg, (into - 7.5) * 2.4);
          sfx.thump();
          G.shake = Math.max(G.shake, 0.28);
        }
      }
    }
  }
  fx = Math.sin(car.heading); fz = Math.cos(car.heading);
  rx = Math.cos(car.heading); rz = -Math.sin(car.heading);
  car.speed = vx * fx + vz * fz;
  car.lat = vx * rx + vz * rz;

  // the whole body, not just the centre: a long nose was driving past the ring
  const edge = mapEdge();
  const hb = carHull();
  let worst = 0, ox = 0, oz = 0;
  for (const [lx, lz] of [[hb.minX, hb.minZ], [hb.maxX, hb.minZ], [hb.minX, hb.maxZ], [hb.maxX, hb.maxZ], [0, 0]] as [number, number][]) {
    const x = car.pos.x + (rx * lx + fx * lz) * sc, z = car.pos.z + (rz * lx + fz * lz) * sc;
    const rr = Math.hypot(x, z);
    if (rr > edge && rr - edge > worst) { worst = rr - edge; ox = x / rr; oz = z / rr; }
  }
  if (worst > 0) {
    car.pos.x -= ox * worst; car.pos.z -= oz * worst;
    const out = vx * ox + vz * oz;
    if (out > 0) { vx -= ox * out; vz -= oz * out; }
    car.speed = vx * fx + vz * fz; car.lat = vx * rx + vz * rz;
  }
  car.hp = Math.max(0, car.hp - dmg);
  placeCar();
  updateWheels(dt);
  plantWheels();
  car.trackD += Math.abs(car.speed) * dt;
  if (car.trackD > 0.5) {
    car.trackD = 0;
    for (const lz of [1.26, -1.3]) for (const lx of [-0.85, 0.85]) {
      const wx = car.pos.x + (rx * lx + fx * lz) * sc, wz = car.pos.z + (rz * lx + fz * lz) * sc;
      stamp(wx, wz, 0.32 * Math.min(sc, 2), 1);
      G.tracks.add(wx, wz, car.heading, 2, 0.38, 0.7, 1);
    }
  }
  if (Math.abs(car.speed) > 2) {
    for (const lx of [-0.86, 0.86]) {
      const wx = car.pos.x + (rx * lx - fx * 1.3) * sc, wz = car.pos.z + (rz * lx - fz * 1.3) * sc;
      if (Math.random() < dt * Math.abs(car.speed) * 1.6) G.smoke.emit({ x: wx, y: car.pos.y + 0.15, z: wz, vx: -fx * 2 + (Math.random() - 0.5), vy: 1 + Math.random(), vz: -fz * 2 + (Math.random() - 0.5), max: 1.2, s0: 0.3, s1: 1.4, r: 0.92, g: 0.95, b: 1, a: 0.5, drag: 1.5, grav: 1 });
    }
  }
  if (car.running && Math.random() < dt * 6) {
    const ex = 0.45 * sc, ez = -2.15 * sc;
    G.smoke.emit({ x: car.pos.x + rx * ex + fx * ez, y: car.pos.y + 0.45 * sc, z: car.pos.z + rz * ex + fz * ez, vx: -fx * 0.5, vy: 0.4, vz: -fz * 0.5, max: 2, s0: 0.15, s1: 0.9, r: 0.6, g: 0.6, b: 0.62, a: 0.3, drag: 0.8 });
  }
  layoutLogs();
  return dmg;
}
export function carIdle() { placeCar(); plantWheels(); layoutLogs(); }
