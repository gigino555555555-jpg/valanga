// Shared 256×256 navigation mask. Empty mask: wolves, raiders and animals move exactly as before.
import * as THREE from 'three';
import { WORLD, heightAt, waterDepth, liftAt, terrainFaceAt } from './terrain';
import { rampZone, RAMP_WALK_NY } from './ramp';
import { level } from './leveldata';
import { layers } from './world';
import { wallAxes, WALL_THICK } from './rockwall';
import { fires } from './entities';
import { props } from './custom';
import { G } from './state';

export const NAV = 512;
const CELLS = NAV * NAV;
const INF = 65535;

/** 0 neutral, 1 green, 2 no fauna, 4 no raiders, 8 red. Brushes replace the cell. */
const mask = new Uint8Array(CELLS);
/** cells a solid prop, wall, gate or rock occupies. The paint brush cannot open these. */
const occ = new Uint8Array(CELLS);
let distF = new Uint16Array(CELLS);
let distR = new Uint16Array(CELLS);
let dxF = new Int8Array(CELLS);
let dzF = new Int8Array(CELLS);
let dxR = new Int8Array(CELLS);
let dzR = new Int8Array(CELLS);
let patF = new Uint8Array(CELLS);
let patR = new Uint8Array(CELLS);
let bakeDistF = new Uint16Array(CELLS);
let bakeDistR = new Uint16Array(CELLS);
let bakeDxF = new Int8Array(CELLS);
let bakeDzF = new Int8Array(CELLS);
let bakeDxR = new Int8Array(CELLS);
let bakeDzR = new Int8Array(CELLS);
let bakePatF = new Uint8Array(CELLS);
let bakePatR = new Uint8Array(CELLS);
const seen = new Uint8Array(CELLS);
const queue = new Int32Array(CELLS);

const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

export type NavKind = 'fauna' | 'raider';

let nzCount = 0;
let greenCount = 0;
let flowBuilt = false;
let flowDirty = true;
let acc = 0;
let sig = -1;
let qh = 0;
let qt = 0;
let navPX = 0;
let navPZ = 0;
const mouthSeen = new Uint8Array(CELLS);
let mouthList: { x: number; z: number }[] = [];
let mouthKey = Number.NaN;

let mesh: THREE.Mesh | null = null;
let geo: THREE.BufferGeometry | null = null;
let tex: THREE.DataTexture | null = null;
let texData: Uint8Array | null = null;

const COL: Record<number, [number, number, number, number]> = {
  0: [0, 0, 0, 0],
  1: [52, 208, 86, 160],
  2: [232, 164, 42, 165],
  4: [64, 138, 232, 165],
  8: [214, 48, 42, 170],
};

function bitOf(kind: NavKind) { return kind === 'fauna' ? (2 | 8) : (4 | 8); }
function forbidden(kind: NavKind, v: number) { return (v & bitOf(kind)) !== 0; }
function blocksNav() { return level.navBlock !== false; }
/** painted red/forbidden, or a scene object sitting on the cell while Blocca percorso is on */
function shut(i: number, bit: number) {
  return ((mask[i] & bit) !== 0) || (blocksNav() && occ[i] !== 0);
}
export function setNavBlock(on: boolean) {
  level.navBlock = on;
  flowDirty = true;
}

function indexAt(x: number, z: number) {
  const span = WORLD * 2 || 1;
  let ix = Math.floor(((x + WORLD) / span) * NAV);
  let iz = Math.floor(((z + WORLD) / span) * NAV);
  if (ix < 0) ix = 0; else if (ix >= NAV) ix = NAV - 1;
  if (iz < 0) iz = 0; else if (iz >= NAV) iz = NAV - 1;
  return iz * NAV + ix;
}

export function navMaskOn() { return nzCount > 0; }

export function navCounts() {
  let g = 0, r = 0, f = 0, p = 0;
  for (let i = 0; i < CELLS; i++) {
    const v = mask[i];
    if (v === 1) g++;
    else if (v === 8) r++;
    else if (v === 2) f++;
    else if (v === 4) p++;
  }
  return { n: nzCount, g, r, f, p };
}

function recount() {
  nzCount = 0; greenCount = 0;
  for (let i = 0; i < CELLS; i++) {
    if (mask[i]) nzCount++;
    if (mask[i] & 1) greenCount++;
  }
}

function writeCell(i: number, v: number) {
  const val = v & 15;
  if (mask[i] === val) return;
  mask[i] = val;
  if (!texData) return;
  const c = COL[val] ?? COL[0];
  const o = i * 4;
  texData[o] = c[0]; texData[o + 1] = c[1]; texData[o + 2] = c[2]; texData[o + 3] = c[3];
}

function upload() {
  if (!texData) return;
  for (let i = 0; i < CELLS; i++) {
    const c = COL[mask[i]] ?? COL[0];
    const o = i * 4;
    texData[o] = c[0]; texData[o + 1] = c[1]; texData[o + 2] = c[2]; texData[o + 3] = c[3];
  }
  if (tex) tex.needsUpdate = true;
}

function encode(): string {
  if (nzCount === 0) return '';
  const bytes: number[] = [];
  let i = 0;
  while (i < CELLS) {
    const v = mask[i] & 15;
    let c = 1;
    const end = Math.min(CELLS, i + 65535);
    while (i + c < end && (mask[i + c] & 15) === v) c++;
    bytes.push((c >> 8) & 255, c & 255, v);
    i += c;
  }
  const raw = new Uint8Array(bytes);
  let s = '';
  const CH = 8192;
  for (let k = 0; k < raw.length; k += CH) {
    const slice = raw.subarray(k, Math.min(raw.length, k + CH));
    s += String.fromCharCode.apply(null, slice as unknown as number[]);
  }
  return 'v3:' + btoa(s);
}

/** reload the mask from the world file. Does nothing visible until the editor opens. */
export function loadNav(src: string | undefined | null) {
  mask.fill(0);
  if (src && src.length < 8000000) {
    try {
      if (src.startsWith('v3:')) decodeRuns(atob(src.slice(3)), mask, CELLS);
      else if (src.startsWith('v2:')) downsample1024(atob(src.slice(3)));
      else upsample256(atob(src));
    } catch { mask.fill(0); }
  }
  recount();
  flowDirty = true;
  flowBuilt = false;
  upload();
}
function decodeRuns(bin: string, into: Uint8Array, cap: number) {
  let o = 0;
  for (let i = 0; i + 2 < bin.length && o < cap; i += 3) {
    const c = ((bin.charCodeAt(i) & 255) << 8) | (bin.charCodeAt(i + 1) & 255);
    const v = bin.charCodeAt(i + 2) & 15;
    const n = Math.min(c, cap - o);
    if (v) into.fill(v, o, o + n);
    o += n;
  }
  return o;
}
/** a mask saved on the old 256 grid, stretched so each cell becomes a 2×2 block */
function upsample256(bin: string) {
  const oldN = 256;
  const old = new Uint8Array(oldN * oldN);
  decodeRuns(bin, old, old.length);
  const k = NAV / oldN;
  for (let z = 0; z < oldN; z++) {
    for (let x = 0; x < oldN; x++) {
      const v = old[z * oldN + x];
      if (!v) continue;
      const x0 = x * k, z0 = z * k;
      for (let dz = 0; dz < k; dz++) mask.fill(v, (z0 + dz) * NAV + x0, (z0 + dz) * NAV + x0 + k);
    }
  }
}
/** a mask saved at 1024, folded so each 2×2 block becomes one cell */
function downsample1024(bin: string) {
  const n = 1024;
  const src = new Uint8Array(n * n);
  decodeRuns(bin, src, src.length);
  const k = n / NAV;
  for (let z = 0; z < NAV; z++) {
    for (let x = 0; x < NAV; x++) {
      let v = 0;
      for (let dz = 0; dz < k && !v; dz++) {
        const row = (z * k + dz) * n + x * k;
        for (let dx = 0; dx < k; dx++) if (src[row + dx]) { v = src[row + dx]; break; }
      }
      if (v) mask[z * NAV + x] = v;
    }
  }
}

export function commitNav() {
  recount();
  level.nav = encode();
  flowDirty = true;
  if (tex) tex.needsUpdate = true;
}

export function paintNavDisc(x: number, z: number, radius: number, value: number) {
  const v = value & 15;
  const cell = (WORLD * 2) / NAV;
  const r = Math.max(0, radius);
  const r2 = r * r;
  writeCell(indexAt(x, z), v);
  if (r > 0) {
    const pad = r + cell;
    const span = WORLD * 2;
    let ix0 = Math.floor(((x - pad + WORLD) / span) * NAV);
    let ix1 = Math.floor(((x + pad + WORLD) / span) * NAV);
    let iz0 = Math.floor(((z - pad + WORLD) / span) * NAV);
    let iz1 = Math.floor(((z + pad + WORLD) / span) * NAV);
    if (ix0 < 0) ix0 = 0; if (iz0 < 0) iz0 = 0;
    if (ix1 >= NAV) ix1 = NAV - 1; if (iz1 >= NAV) iz1 = NAV - 1;
    for (let iz = iz0; iz <= iz1; iz++) {
      const cz = -WORLD + (iz + 0.5) * cell;
      const dz = cz - z;
      for (let ix = ix0; ix <= ix1; ix++) {
        const cx = -WORLD + (ix + 0.5) * cell;
        const dx = cx - x;
        if (dx * dx + dz * dz <= r2) writeCell(iz * NAV + ix, v);
      }
    }
  }
  if (tex) tex.needsUpdate = true;
}

export function clearNavMask() {
  mask.fill(0);
  nzCount = 0;
  greenCount = 0;
  level.nav = '';
  flowDirty = true;
  flowBuilt = false;
  upload();
}

const _n = new THREE.Vector3();
const _p = new THREE.Vector3();
function autoRed(x: number, z: number) {
  if (waterDepth(x, z) > 0.08) return true;
  const zone = rampZone(x, z);
  if (zone === 'bank') return true;
  if (zone === 'road') {
    if (!terrainFaceAt(x, z, _n, _p)) return false;
    return _n.y < RAMP_WALK_NY;
  }
  if (liftAt(x, z) < 0.45) return false;
  if (!terrainFaceAt(x, z, _n, _p)) return false;
  return _n.y < 0.82;
}

function stampCircle(x: number, z: number, r: number) {
  const cell = (WORLD * 2) / NAV;
  const lim = r + 0.2;
  const lim2 = lim * lim;
  const span = WORLD * 2;
  const pad = lim + cell;
  let ix0 = Math.floor(((x - pad + WORLD) / span) * NAV);
  let ix1 = Math.floor(((x + pad + WORLD) / span) * NAV);
  let iz0 = Math.floor(((z - pad + WORLD) / span) * NAV);
  let iz1 = Math.floor(((z + pad + WORLD) / span) * NAV);
  if (ix0 < 0) ix0 = 0; if (iz0 < 0) iz0 = 0;
  if (ix1 >= NAV) ix1 = NAV - 1; if (iz1 >= NAV) iz1 = NAV - 1;
  writeCell(indexAt(x, z), 8);
  for (let iz = iz0; iz <= iz1; iz++) {
    const cz = -WORLD + (iz + 0.5) * cell;
    for (let ix = ix0; ix <= ix1; ix++) {
      const cx = -WORLD + (ix + 0.5) * cell;
      const dx = cx - x, dz = cz - z;
      if (dx * dx + dz * dz <= lim2) writeCell(iz * NAV + ix, 8);
    }
  }
}

/** water, unwalkable sculpt and ramp banks, F9 rocks and rock walls. Does not clear the rest. */
export function prefillNavRed() {
  const cell = (WORLD * 2) / NAV;
  for (let iz = 0; iz < NAV; iz++) {
    const z = -WORLD + (iz + 0.5) * cell;
    for (let ix = 0; ix < NAV; ix++) {
      const x = -WORLD + (ix + 0.5) * cell;
      if (autoRed(x, z)) writeCell(iz * NAV + ix, 8);
    }
  }
  for (const c of layers.rockCols) {
    if (!c.active || c.r < 0.35) continue;
    stampCircle(c.x, c.z, c.r);
  }
  for (const w of level.walls) {
    if (w.deck) continue;
    const a = wallAxes(w);
    const reach = Math.hypot(w.w * 0.5, 0.8) + cell;
    const span = WORLD * 2;
    let ix0 = Math.floor(((w.x - reach + WORLD) / span) * NAV);
    let ix1 = Math.floor(((w.x + reach + WORLD) / span) * NAV);
    let iz0 = Math.floor(((w.z - reach + WORLD) / span) * NAV);
    let iz1 = Math.floor(((w.z + reach + WORLD) / span) * NAV);
    if (ix0 < 0) ix0 = 0; if (iz0 < 0) iz0 = 0;
    if (ix1 >= NAV) ix1 = NAV - 1; if (iz1 >= NAV) iz1 = NAV - 1;
    for (let iz = iz0; iz <= iz1; iz++) {
      const z = -WORLD + (iz + 0.5) * cell;
      for (let ix = ix0; ix <= ix1; ix++) {
        const x = -WORLD + (ix + 0.5) * cell;
        const dx = x - w.x, dz = z - w.z;
        const lx = dx * a.rx + dz * a.rz;
        const lz = dx * a.nx + dz * a.nz;
        if (Math.abs(lx) <= w.w * 0.5 + cell * 0.25 && Math.abs(lz) <= 0.85) writeCell(iz * NAV + ix, 8);
      }
    }
  }
  commitNav();
}

export function mountNav(scene: THREE.Scene) {
  if (mesh) return;
  const span = WORLD * 2;
  const view = 256;
  const g = new THREE.PlaneGeometry(span, span, view, view);
  g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  texData = new Uint8Array(CELLS * 4);
  tex = new THREE.DataTexture(texData, NAV, NAV, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({
    map: tex, transparent: true, depthWrite: false, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  mesh = new THREE.Mesh(g, mat);
  mesh.name = 'nav-mask';
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.visible = false;
  mesh.userData.noAO = true;
  mesh.raycast = () => { /* ground brush uses the height field, not this overlay */ };
  geo = g;
  scene.add(mesh);
  upload();
  refreshNavGround();
}

export function setNavEditor(on: boolean) {
  if (!mesh) return;
  mesh.visible = on;
  if (on) refreshNavGround();
}

export function refreshNavGround() {
  if (!geo) return;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, heightAt(x, z) + 0.28);
  }
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
}

const _fr = new THREE.Frustum();
const _fm = new THREE.Matrix4();
const _fp = new THREE.Vector3();
/** true when the point is outside the camera, or the camera is not ready yet */
export function navOffCamera(x: number, z: number) {
  const cam = G.camera;
  if (!cam) return true;
  _fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  _fr.setFromProjectionMatrix(_fm);
  _fp.set(x, heightAt(x, z) + 0.9, z);
  return !_fr.containsPoint(_fp);
}

/** 0 reject, 1 allowed but not preferred, 2 take it. Mask off always returns 2. */
export function navSpawnRank(kind: NavKind, x: number, z: number): 0 | 1 | 2 {
  if (nzCount === 0) return 2;
  const i = indexAt(x, z);
  if (forbidden(kind, mask[i]) || (blocksNav() && occ[i] !== 0)) return 0;
  const dist = kind === 'fauna' ? distF : distR;
  if (flowBuilt && dist[i] >= INF) return 0;
  if (greenCount > 0) return (mask[i] & 1) ? 2 : 1;
  return 2;
}

function enq(i: number) { queue[qt++] = i; }

function floodForbid(start: number, bit: number, into: number[]) {
  const stack = [start];
  seen[start] = 1;
  into.push(start);
  while (stack.length) {
    const c = stack.pop() as number;
    const ix = c % NAV, iz = (c / NAV) | 0;
    for (let k = 0; k < 4; k++) {
      const jx = ix + D4[k][0], jz = iz + D4[k][1];
      if (jx < 0 || jz < 0 || jx >= NAV || jz >= NAV) continue;
      const n = jz * NAV + jx;
      if (seen[n] || !shut(n, bit)) continue;
      seen[n] = 1;
      into.push(n);
      stack.push(n);
    }
  }
}

let occReady = false;
let jobPhase = 0;
let jobKind = 0;
let jobScan = 0;
let jobGoals: number[] = [];
const jobComp: number[] = [];
const jobBorders: number[] = [];
const FLOW_STEP = 2800;

function bakePack(kind: NavKind) {
  return kind === 'fauna'
    ? { dist: bakeDistF, dirX: bakeDxF, dirZ: bakeDzF, pat: bakePatF }
    : { dist: bakeDistR, dirX: bakeDxR, dirZ: bakeDzR, pat: bakePatR };
}
function commitBake() {
  const dF = distF; distF = bakeDistF; bakeDistF = dF;
  const dR = distR; distR = bakeDistR; bakeDistR = dR;
  const xF = dxF; dxF = bakeDxF; bakeDxF = xF;
  const zF = dzF; dzF = bakeDzF; bakeDzF = zF;
  const xR = dxR; dxR = bakeDxR; bakeDxR = xR;
  const zR = dzR; dzR = bakeDzR; bakeDzR = zR;
  const pF = patF; patF = bakePatF; bakePatF = pF;
  const pR = patR; patR = bakePatR; bakePatR = pR;
  flowBuilt = true;
}
function seedKind(kind: NavKind, goals: number[]) {
  const bit = bitOf(kind);
  const b = bakePack(kind);
  b.dist.fill(INF);
  b.dirX.fill(0); b.dirZ.fill(0); b.pat.fill(0);
  qh = 0; qt = 0;
  seen.fill(0);
  jobComp.length = 0;
  for (const g of goals) {
    if (!shut(g, bit)) {
      if (b.dist[g] === INF) { b.dist[g] = 0; enq(g); }
      continue;
    }
    if (seen[g]) continue;
    jobComp.length = 0;
    floodForbid(g, bit, jobComp);
    const greens: number[] = [];
    const anys: number[] = [];
    for (let ci = 0; ci < jobComp.length; ci++) {
      const c = jobComp[ci];
      const ix = c % NAV, iz = (c / NAV) | 0;
      for (let k = 0; k < 4; k++) {
        const jx = ix + D4[k][0], jz = iz + D4[k][1];
        if (jx < 0 || jz < 0 || jx >= NAV || jz >= NAV) continue;
        const n = jz * NAV + jx;
        if (shut(n, bit)) continue;
        if (mask[n] & 1) greens.push(n); else anys.push(n);
      }
    }
    const use = greens.length ? greens : anys;
    for (let u = 0; u < use.length; u++) {
      const m = use[u];
      if (b.dist[m] === 0 && !b.pat[m]) continue;
      if (b.dist[m] === INF) { b.dist[m] = 0; b.pat[m] = 1; enq(m); }
    }
  }
}
function floodOpen(kind: NavKind, left: number) {
  const bit = bitOf(kind);
  const b = bakePack(kind);
  let n = 0;
  while (qh < qt && n < left) {
    const c = queue[qh++];
    const ix = c % NAV, iz = (c / NAV) | 0;
    for (let k = 0; k < 8; k++) {
      const ox = D8[k][0], oz = D8[k][1];
      const jx = ix + ox, jz = iz + oz;
      if (jx < 0 || jz < 0 || jx >= NAV || jz >= NAV) continue;
      if (ox !== 0 && oz !== 0) {
        const a = iz * NAV + jx, bb = jz * NAV + ix;
        if (shut(a, bit) && shut(bb, bit)) continue;
      }
      const m = jz * NAV + jx;
      if (shut(m, bit)) continue;
      if (b.dist[m] !== INF) continue;
      b.dist[m] = b.dist[c] + 1;
      b.dirX[m] = Math.sign(ix - jx);
      b.dirZ[m] = Math.sign(iz - jz);
      enq(m);
    }
    n++;
  }
  return n;
}
function floodPocket(kind: NavKind, left: number) {
  const bit = bitOf(kind);
  const b = bakePack(kind);
  let n = 0;
  while (qh < qt && n < left) {
    const c = queue[qh++];
    const ix = c % NAV, iz = (c / NAV) | 0;
    for (let k = 0; k < 4; k++) {
      const jx = ix + D4[k][0], jz = iz + D4[k][1];
      if (jx < 0 || jz < 0 || jx >= NAV || jz >= NAV) continue;
      const m = jz * NAV + jx;
      if (!shut(m, bit)) continue;
      if (b.dist[m] !== INF) continue;
      b.dist[m] = b.dist[c] + 1;
      b.dirX[m] = Math.sign(ix - jx);
      b.dirZ[m] = Math.sign(iz - jz);
      enq(m);
    }
    n++;
  }
  return n;
}
function beginFlow(goals: number[]) {
  jobGoals = goals;
  jobKind = 0;
  jobScan = 0;
  seedKind('fauna', goals);
  jobPhase = 1;
}
/** a slice of the flow, so a full 512 grid never lands in one frame */
function pumpFlow(budget: number) {
  let left = budget;
  while (left > 0 && jobPhase !== 0) {
    const kind: NavKind = jobKind === 0 ? 'fauna' : 'raider';
    const bit = bitOf(kind);
    const b = bakePack(kind);
    if (jobPhase === 1) {
      const n = floodOpen(kind, left);
      left -= Math.max(1, n);
      if (qh < qt) return;
      jobPhase = 2;
      jobScan = 0;
    } else if (jobPhase === 2) {
      const iz1 = Math.min(NAV, jobScan + 24);
      for (let iz = jobScan; iz < iz1; iz++) {
        for (let ix = 0; ix < NAV; ix++) {
          const i = iz * NAV + ix;
          if (!b.pat[i]) continue;
          let inx = 0, inz = 0;
          for (let k = 0; k < 4; k++) {
            const jx = ix + D4[k][0], jz = iz + D4[k][1];
            if (jx < 0 || jz < 0 || jx >= NAV || jz >= NAV) continue;
            if (shut(jz * NAV + jx, bit)) { inx += D4[k][0]; inz += D4[k][1]; }
          }
          let sx = Math.sign(-inz), sz = Math.sign(inx);
          if (sx === 0 && sz === 0) { sx = 1; sz = 0; }
          const jx = ix + sx, jz = iz + sz;
          const ok = jx >= 0 && jz >= 0 && jx < NAV && jz < NAV && !shut(jz * NAV + jx, bit);
          if (!ok) { sx = -sx || 1; sz = -sz; }
          b.dirX[i] = sx; b.dirZ[i] = sz;
        }
      }
      jobScan = iz1;
      left -= 24 * 40;
      if (jobScan < NAV) return;
      jobPhase = 3;
      jobScan = 0;
      qh = 0; qt = 0;
      seen.fill(0);
    } else if (jobPhase === 3) {
      const end = Math.min(CELLS, jobScan + 6000);
      for (let i = jobScan; i < end; i++) {
        if (seen[i] || !shut(i, bit)) continue;
        jobComp.length = 0;
        floodForbid(i, bit, jobComp);
        let greens = 0;
        jobBorders.length = 0;
        for (let ci = 0; ci < jobComp.length; ci++) {
          const c = jobComp[ci];
          const ix = c % NAV, iz = (c / NAV) | 0;
          for (let k = 0; k < 4; k++) {
            const jx = ix + D4[k][0], jz = iz + D4[k][1];
            if (jx < 0 || jz < 0 || jx >= NAV || jz >= NAV) continue;
            const n = jz * NAV + jx;
            if (shut(n, bit)) continue;
            const g = (mask[n] & 1) !== 0;
            if (g) greens++;
            jobBorders.push(c, D4[k][0], D4[k][1], g ? 1 : 0);
          }
        }
        for (let u = 0; u < jobBorders.length; u += 4) {
          const c = jobBorders[u], ox = jobBorders[u + 1], oz = jobBorders[u + 2], g = jobBorders[u + 3];
          if (greens > 0 && !g) continue;
          if (b.dist[c] !== INF) continue;
          b.dist[c] = 1;
          b.dirX[c] = Math.sign(ox) || (ox !== 0 ? 1 : 0);
          b.dirZ[c] = Math.sign(oz) || (oz !== 0 ? 1 : 0);
          enq(c);
        }
      }
      jobScan = end;
      left = 0;
      if (jobScan < CELLS) return;
      jobPhase = 4;
    } else if (jobPhase === 4) {
      const n = floodPocket(kind, left);
      left -= Math.max(1, n);
      if (qh < qt) return;
      if (jobKind === 0) {
        jobKind = 1;
        jobScan = 0;
        seedKind('raider', jobGoals);
        jobPhase = 1;
      } else {
        commitBake();
        jobPhase = 0;
      }
    } else jobPhase = 0;
  }
}

function rebuild(px: number, pz: number, fx: number | null, fz: number | null) {
  const goals = [indexAt(px, pz)];
  if (fx != null && fz != null) {
    const f = indexAt(fx, fz);
    if (f !== goals[0]) goals.push(f);
  }
  beginFlow(goals);
  pumpFlow(FLOW_STEP);
}

/** the field is rebuilt in small slices, never as one hitch while you walk */
export function tickNav(dt: number, px: number, pz: number) {
  navPX = px; navPZ = pz;
  if (nzCount === 0) { flowBuilt = false; jobPhase = 0; return; }
  acc += dt;
  if (flowDirty && jobPhase !== 0) jobPhase = 0;
  if (jobPhase !== 0) {
    // A short slice. The old 1.4–2.6 ms budget landed on the same frames as the render and read as a stutter.
    const t0 = performance.now();
    const cap = flowBuilt ? 0.35 : 0.7;
    pumpFlow(700);
    if (jobPhase !== 0 && performance.now() - t0 < cap) pumpFlow(700);
    return;
  }
  let fx: number | null = null, fz: number | null = null, best = 1e18;
  for (let i = 0; i < fires.length; i++) {
    const f = fires[i];
    if (f.fuel <= 0) continue;
    const d = (f.pos.x - px) * (f.pos.x - px) + (f.pos.z - pz) * (f.pos.z - pz);
    if (d < best) { best = d; fx = f.pos.x; fz = f.pos.z; }
  }
  const pc = coarseGoal(px, pz);
  const fc = fx == null ? -1 : coarseGoal(fx, fz as number);
  const s = pc + (fc + 1) * CELLS;
  if (flowBuilt && !flowDirty && s === sig) return;
  if (flowBuilt && !flowDirty && acc < 1.2) return;
  acc = 0; sig = s;
  if (flowDirty || !occReady) { rebuildOcc(); occReady = true; }
  flowDirty = false;
  rebuild(px, pz, fx, fz);
}
function coarseGoal(x: number, z: number) {
  const i = indexAt(x, z);
  const ix = (i % NAV) & ~3;
  const iz = ((i / NAV) | 0) & ~3;
  return iz * NAV + ix;
}
function stampOcc(i: number) { if (i >= 0 && i < CELLS) occ[i] = 1; }
function stampAabb(minX: number, maxX: number, minZ: number, maxZ: number) {
  const span = WORLD * 2 || 1;
  let ix0 = Math.floor(((minX + WORLD) / span) * NAV);
  let ix1 = Math.floor(((maxX + WORLD) / span) * NAV);
  let iz0 = Math.floor(((minZ + WORLD) / span) * NAV);
  let iz1 = Math.floor(((maxZ + WORLD) / span) * NAV);
  if (ix0 < 0) ix0 = 0; if (iz0 < 0) iz0 = 0;
  if (ix1 >= NAV) ix1 = NAV - 1; if (iz1 >= NAV) iz1 = NAV - 1;
  for (let iz = iz0; iz <= iz1; iz++) {
    const z = -WORLD + (iz + 0.5) * (span / NAV);
    if (z < minZ || z > maxZ) continue;
    for (let ix = ix0; ix <= ix1; ix++) {
      const x = -WORLD + (ix + 0.5) * (span / NAV);
      if (x < minX || x > maxX) continue;
      stampOcc(iz * NAV + ix);
    }
  }
}
function stampObb(cx: number, cz: number, ax: number, az: number, nx: number, nz: number, hx: number, hz: number) {
  const span = WORLD * 2 || 1;
  const cell = span / NAV;
  const reach = Math.hypot(hx, hz) + cell;
  let ix0 = Math.floor(((cx - reach + WORLD) / span) * NAV);
  let ix1 = Math.floor(((cx + reach + WORLD) / span) * NAV);
  let iz0 = Math.floor(((cz - reach + WORLD) / span) * NAV);
  let iz1 = Math.floor(((cz + reach + WORLD) / span) * NAV);
  if (ix0 < 0) ix0 = 0; if (iz0 < 0) iz0 = 0;
  if (ix1 >= NAV) ix1 = NAV - 1; if (iz1 >= NAV) iz1 = NAV - 1;
  const al = Math.hypot(ax, az) || 1, nl = Math.hypot(nx, nz) || 1;
  const c = ax / al, s = az / al, nc = nx / nl, ns = nz / nl;
  for (let iz = iz0; iz <= iz1; iz++) {
    const z = -WORLD + (iz + 0.5) * cell;
    for (let ix = ix0; ix <= ix1; ix++) {
      const x = -WORLD + (ix + 0.5) * cell;
      const dx = x - cx, dz = z - cz;
      if (Math.abs(dx * c + dz * s) <= hx && Math.abs(dx * nc + dz * ns) <= hz) stampOcc(iz * NAV + ix);
    }
  }
}
function occCircle(x: number, z: number, r: number) {
  stampAabb(x - r, x + r, z - r, z + r);
}
const _occE = new THREE.Euler();
const _occQ = new THREE.Quaternion();
const _occA = new THREE.Vector3();
const _occN = new THREE.Vector3();
function rebuildOcc() {
  occ.fill(0);
  if (!blocksNav()) return;
  for (const w of level.walls) {
    if (w.deck) continue;
    const a = wallAxes(w);
    stampObb(w.x, w.z, a.rx, a.rz, a.nx, a.nz, w.w * 0.5, Math.max(WALL_THICK * 0.5, 0.35));
  }
  for (const g of level.gates ?? []) {
    _occE.set(g.rx || 0, g.yaw || 0, g.rz || 0, 'YXZ');
    _occQ.setFromEuler(_occE);
    _occA.set(1, 0, 0).applyQuaternion(_occQ);
    _occN.set(0, 0, 1).applyQuaternion(_occQ);
    stampObb(g.x, g.z, _occA.x, _occA.z, _occN.x, _occN.z, g.w * 0.5, Math.max(0.2, g.d * 0.5));
  }
  for (const c of layers.rockCols) {
    if (!c.active || c.r < 0.35) continue;
    occCircle(c.x, c.z, c.r);
  }
  for (const pr of props) {
    if (pr.taken || pr.place.noCol || !pr.def.opts.solid || pr.def.opts.tree) continue;
    const col = pr.col;
    if (col && (col.kind === 'b' || col.kind === 'p')) stampAabb(col.minX, col.maxX, col.minZ, col.maxZ);
    else if (col && col.kind === 'c') occCircle(col.x, col.z, Math.max(0.4, col.r));
    else {
      const hx = Math.max(0.4, pr.size.x * Math.abs(pr.obj.scale.x) * 0.5);
      const hz = Math.max(0.4, pr.size.z * Math.abs(pr.obj.scale.z) * 0.5);
      _occE.setFromQuaternion(pr.obj.quaternion, 'YXZ');
      const yaw = _occE.y, c = Math.cos(yaw), s = Math.sin(yaw);
      stampObb(pr.obj.position.x, pr.obj.position.z, c, -s, s, c, hx, hz);
    }
    for (const ex of pr.extra) {
      if (ex.kind === 'c') occCircle(ex.x, ex.z, Math.max(0.35, ex.r));
    }
  }
}

function stepOk(kind: NavKind, ox: number, oz: number, nx: number, nz: number, inside: boolean) {
  const bit = bitOf(kind);
  if (!inside) {
    for (let s = 1; s <= 3; s++) {
      const t = s / 3;
      if (shut(indexAt(ox + (nx - ox) * t, oz + (nz - oz) * t), bit)) return false;
    }
    return true;
  }
  const dist = kind === 'fauna' ? distF : distR;
  const d0 = dist[indexAt(ox, oz)];
  for (let s = 1; s <= 3; s++) {
    const t = s / 3;
    const j = indexAt(ox + (nx - ox) * t, oz + (nz - oz) * t);
    if (shut(j, bit) && dist[j] > d0) return false;
  }
  const j1 = indexAt(nx, nz);
  if (!shut(j1, bit)) return true;
  return dist[j1] < d0 && dist[j1] < INF;
}

function slideAlong(kind: NavKind, ox: number, oz: number, step: number, inside: boolean) {
  const i = indexAt(ox, oz);
  const dist = kind === 'fauna' ? distF : distR;
  const dirX = kind === 'fauna' ? dxF : dxR;
  const dirZ = kind === 'fauna' ? dzF : dzR;
  const d0 = dist[i];
  const vx = dirX[i], vz = dirZ[i];
  const len = Math.hypot(vx, vz);
  if (len > 0.01) {
    const sx = ox + (vx / len) * step, sz = oz + (vz / len) * step;
    if (stepOk(kind, ox, oz, sx, sz, inside)) return { x: sx, z: sz };
  }
  if (inside) return null;
  let best: { x: number; z: number } | null = null;
  let bd = d0;
  for (let k = 0; k < 8; k++) {
    const oxd = D8[k][0], ozd = D8[k][1];
    const l = Math.hypot(oxd, ozd);
    const sx = ox + (oxd / l) * step, sz = oz + (ozd / l) * step;
    if (!stepOk(kind, ox, oz, sx, sz, false)) continue;
    const d1 = dist[indexAt(sx, sz)];
    if (d1 < bd) { bd = d1; best = { x: sx, z: sz }; }
  }
  return best;
}

/**
 * Keep the step when it stays legal. A step into a forbidden cell slides along the flow
 * instead of crossing. An entity already inside may only move toward a lower distance or out.
 */
export function steerNav(kind: NavKind, ox: number, oz: number, nx: number, nz: number) {
  if (nzCount === 0 || !flowBuilt) return { x: nx, z: nz };
  const step = Math.hypot(nx - ox, nz - oz);
  if (step < 1e-5) return { x: nx, z: nz };
  const bit = bitOf(kind);
  const i0 = indexAt(ox, oz);
  const inside = shut(i0, bit);
  if (!inside) {
    if (stepOk(kind, ox, oz, nx, nz, false)) return { x: nx, z: nz };
    return slideAlong(kind, ox, oz, step, false) ?? { x: ox, z: oz };
  }
  if (stepOk(kind, ox, oz, nx, nz, true)) return { x: nx, z: nz };
  return slideAlong(kind, ox, oz, step, true) ?? { x: ox, z: oz };
}

/** steps × cell size. 65535 means this cell cannot reach the player or a fire. */
export const NAV_FAR = INF;

/** true when any 0.5 m sample of the segment sits in a cell forbidden for this kind */
export function navLineBlocked(kind: NavKind, x0: number, z0: number, x1: number, z1: number) {
  if (nzCount === 0 || !flowBuilt) return false;
  const bit = bitOf(kind);
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.ceil(len / 0.5));
  for (let s = 0; s <= n; s++) {
    const t = s / n;
    if (shut(indexAt(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t), bit)) return true;
  }
  return false;
}

/** bilinear blend of the 8-direction field so the shore turn is not a hard 90° */
function flowSample(kind: NavKind, x: number, z: number) {
  if (nzCount === 0 || !flowBuilt) return { x: 0, z: 0, dist: INF };
  const dist = kind === 'fauna' ? distF : distR;
  const dirX = kind === 'fauna' ? dxF : dxR;
  const dirZ = kind === 'fauna' ? dzF : dzR;
  const cell = (WORLD * 2 || 1) / NAV;
  const gx = (x + WORLD) / cell - 0.5;
  const gz = (z + WORLD) / cell - 0.5;
  const ix = Math.floor(gx), iz = Math.floor(gz);
  const fx = gx - ix, fz = gz - iz;
  const wts = [(1 - fx) * (1 - fz), fx * (1 - fz), (1 - fx) * fz, fx * fz];
  const oxs = [0, 1, 0, 1];
  const ozs = [0, 0, 1, 1];
  let sx = 0, sz = 0, best = INF;
  for (let k = 0; k < 4; k++) {
    const w = wts[k];
    if (w < 1e-6) continue;
    const cx = ix + oxs[k], cz = iz + ozs[k];
    if (cx < 0 || cz < 0 || cx >= NAV || cz >= NAV) continue;
    const i = cz * NAV + cx;
    const d = dist[i];
    if (d < best) best = d;
    if (d >= INF) continue;
    const vx = dirX[i], vz = dirZ[i];
    if (vx === 0 && vz === 0) continue;
    sx += vx * w;
    sz += vz * w;
  }
  if (best >= INF) return { x: 0, z: 0, dist: INF };
  const len = Math.hypot(sx, sz);
  if (len < 1e-5) return { x: 0, z: 0, dist: best };
  return { x: sx / len, z: sz / len, dist: best };
}

export function navFlowAt(kind: NavKind, x: number, z: number) {
  return flowSample(kind, x, z);
}

function cellPos(i: number) {
  const cell = (WORLD * 2 || 1) / NAV;
  const ix = i % NAV, iz = (i / NAV) | 0;
  return { x: -WORLD + (ix + 0.5) * cell, z: -WORLD + (iz + 0.5) * cell };
}
function collectMouths(start: number, bit: number) {
  mouthSeen.fill(0);
  const q = [start];
  mouthSeen[start] = 1;
  const out: { x: number; z: number }[] = [];
  const seenM = new Set<number>();
  let qi = 0, guard = 0;
  while (qi < q.length && guard < 2500) {
    guard++;
    const c = q[qi++];
    const ix = c % NAV, iz = (c / NAV) | 0;
    for (let k = 0; k < 4; k++) {
      const jx = ix + D4[k][0], jz = iz + D4[k][1];
      if (jx < 0 || jz < 0 || jx >= NAV || jz >= NAV) continue;
      const n = jz * NAV + jx;
      if (shut(n, bit)) {
        if (!mouthSeen[n]) { mouthSeen[n] = 1; q.push(n); }
      } else if (!seenM.has(n)) {
        seenM.add(n);
        out.push(cellPos(n));
      }
    }
  }
  return out;
}
/** nearest legal cell on the edge of the forbidden pocket the player is standing in. Null when the player is not in one. */
export function raiderMouth(x: number, z: number): { x: number; z: number } | null {
  if (!flowBuilt || nzCount === 0) return null;
  const bit = bitOf('raider');
  const pc = indexAt(navPX, navPZ);
  if (!shut(pc, bit)) return null;
  const key = sig + pc * 0.001;
  if (key !== mouthKey) {
    mouthKey = key;
    mouthList = collectMouths(pc, bit);
  }
  let best: { x: number; z: number } | null = null, bd = 1e9;
  for (const m of mouthList) {
    const d = (m.x - x) * (m.x - x) + (m.z - z) * (m.z - z);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}

/**
 * direct: the straight line stays out of forbidden cells.
 * detour: follow the flow (x,z is a point 4 m along it).
 * none: too far for the aggro gate, or no finite route under pathMax.
 */
export function navChase(
  kind: NavKind, x: number, z: number, tx: number, tz: number,
  opt?: { aggro?: number; pathMax?: number },
) {
  if (opt?.aggro != null && Math.hypot(tx - x, tz - z) > opt.aggro) return { mode: 'none' as const, x: tx, z: tz, dist: INF };
  if (!navLineBlocked(kind, x, z, tx, tz)) return { mode: 'direct' as const, x: tx, z: tz, dist: 0 };
  const flow = flowSample(kind, x, z);
  const metres = flow.dist * ((WORLD * 2) / NAV);
  if (flow.dist >= INF || (flow.x === 0 && flow.z === 0) || (opt?.pathMax != null && metres > opt.pathMax)) {
    return { mode: 'none' as const, x: tx, z: tz, dist: flow.dist };
  }
  return { mode: 'detour' as const, x: x + flow.x * 4, z: z + flow.z * 4, dist: flow.dist };
}

/** F9 wolves: within aggro metres, and either a clear line or a walk of at most pathMax. */
export function navMayChase(kind: NavKind, x: number, z: number, tx: number, tz: number, aggro = 14, pathMax = 28) {
  if (Math.hypot(tx - x, tz - z) > aggro) return false;
  return navChase(kind, x, z, tx, tz, { aggro, pathMax }).mode !== 'none';
}

/** tangent of a red edge that lowers the BFS distance. Never points back into the wall. */
export function navShoreDir(kind: NavKind, x: number, z: number) {
  if (nzCount === 0 || !flowBuilt) return null;
  const bit = bitOf(kind);
  const i = indexAt(x, z);
  const dist = kind === 'fauna' ? distF : distR;
  const d0 = dist[i];
  if (d0 >= INF) return { x: 0, z: 0, dist: INF };
  const ix = i % NAV, iz = (i / NAV) | 0;
  let inx = 0, inz = 0, n = 0;
  for (let k = 0; k < 4; k++) {
    const jx = ix + D4[k][0], jz = iz + D4[k][1];
    if (jx < 0 || jz < 0 || jx >= NAV || jz >= NAV) continue;
    if (!shut(jz * NAV + jx, bit)) continue;
    inx += D4[k][0];
    inz += D4[k][1];
    n++;
  }
  const step = 1.25;
  const tryDir = (dx: number, dz: number) => {
    const len = Math.hypot(dx, dz);
    if (len < 1e-5) return null;
    const sx = x + (dx / len) * step, sz = z + (dz / len) * step;
    if (shut(indexAt(sx, sz), bit)) return null;
    const d1 = dist[indexAt(sx, sz)];
    if (d1 >= d0 || d1 >= INF) return null;
    return { x: dx / len, z: dz / len, dist: d1 };
  };
  if (n > 0) {
    const a = tryDir(-inz, inx);
    const b = tryDir(inz, -inx);
    if (a && b) return a.dist <= b.dist ? a : b;
    if (a) return a;
    if (b) return b;
  }
  const flow = flowSample(kind, x, z);
  if (flow.x === 0 && flow.z === 0) return null;
  if (shut(indexAt(x + flow.x * step, z + flow.z * step), bit)) return null;
  return flow;
}

const redStuck = new WeakMap<object, { t: number; m: number }>();

/** 0.4 s against a red edge with under 0.15 m of travel: slide, or give up when the field is infinite */
export function navRedStuck(who: object, kind: NavKind, x: number, z: number, dt: number, moved: number, pressing: boolean) {
  if (!pressing || nzCount === 0 || !flowBuilt) { redStuck.delete(who); return 'ok' as const; }
  let s = redStuck.get(who);
  if (!s) { s = { t: 0, m: 0 }; redStuck.set(who, s); }
  s.t += dt;
  s.m += moved;
  if (s.m >= 0.15) { s.t = 0; s.m = 0; return 'ok' as const; }
  if (s.t < 0.4) return 'ok' as const;
  s.t = 0;
  s.m = 0;
  const dist = kind === 'fauna' ? distF : distR;
  return dist[indexAt(x, z)] >= INF ? 'giveup' as const : 'slide' as const;
}
