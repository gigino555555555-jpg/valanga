import * as THREE from 'three';
import { heightAt, snowThick, terrainMaterial, roadAt, liftAt, refreshTerrainThick, waterDepth } from './terrain';
import { snowPaintAt } from './snowpaint';
import { Tracks } from './fx';
import { smooth } from './util';

// A deformable snow blanket that follows the player: footsteps, paws and tyres carve real trenches
// (with a small berm of pushed snow) that slowly fill again as it snows.
// Blanket is wider than the game camera (dist 30, pitch 55, fov 30 sees ~28 m past the player).
// The fade, and the rebuild, stay outside that view plus a margin. Texels stay 12.5 cm.
const S = 144, N = 1152, SEG = 432;
const SNOW_FADE = 10;
const SNOW_MARGIN = 18;
const data = new Uint8Array(N * N);
const val = new Float32Array(N * N); // shown: -0.35 (berm) .. 1 (pressed)
const tgt = new Float32Array(N * N); // where the snow is heading: stamps set it, the shown value sinks toward it over a moment
const tex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.UnsignedByteType);
tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
const origin = new THREE.Vector2(1e9, 1e9);
const _reachRay = new THREE.Raycaster();
const _reachNdc = new THREE.Vector2();
const _reachPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _reachHit = new THREE.Vector3();
const REACH_CORNERS: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]];
/** Furthest ground point this camera can see, in metres from the player, plus a little for slopes. */
export function cameraGroundReach(cam: THREE.Camera, px: number, pz: number, groundY: number) {
  _reachPlane.constant = -groundY;
  let far = 0;
  for (let i = 0; i < REACH_CORNERS.length; i++) {
    _reachNdc.set(REACH_CORNERS[i][0], REACH_CORNERS[i][1]);
    _reachRay.setFromCamera(_reachNdc, cam as THREE.PerspectiveCamera);
    if (!_reachRay.ray.intersectPlane(_reachPlane, _reachHit)) continue;
    const d = Math.hypot(_reachHit.x - px, _reachHit.z - pz);
    if (d > far) far = d;
  }
  return (far > 1 ? far : 28) + 6;
}
/** How far the player may walk from the blanket centre before it must rebuild, so the fade stays off-screen. */
export function snowRecenterLimit(reach: number) {
  return Math.max(4, S / 2 - SNOW_FADE - SNOW_MARGIN - reach);
}
let mesh: THREE.Mesh;
let geo: THREE.PlaneGeometry;
let dirty = false;
export const persistent: { x: number; z: number; r: number }[] = [];

export function makeSnowLayer(scene: THREE.Scene) {
  geo = new THREE.PlaneGeometry(S, S, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  geo.setAttribute('aLift', new THREE.BufferAttribute(new Float32Array((SEG + 1) * (SEG + 1)), 1));
  geo.setAttribute('aGroundNY', new THREE.BufferAttribute(new Float32Array((SEG + 1) * (SEG + 1)), 1));
  geo.setAttribute('aSnow', new THREE.BufferAttribute(new Float32Array((SEG + 1) * (SEG + 1) * 3), 3));
  geo.setAttribute('aPaint', new THREE.BufferAttribute(new Float32Array((SEG + 1) * (SEG + 1)), 1));
  const mat = terrainMaterial(`
    vec2 tuv = position.xz / ${S.toFixed(1)} + 0.5;
    float tr = texture2D(uTrail, tuv).r * 1.35 - 0.35;
    float th = aSnow.y < 0.0 ? 0.0 : aSnow.x * aSnow.y;
    // prints show even in ankle-deep snow: a step always sinks at least a few centimetres
    float pd = max(th, 0.065 * (1.0 - aSnow.z)) * 0.92; // on a road a step only presses the thin film
    float berm = max(-tr, 0.0);
    // the cover itself (0.03 + thickness) is in the vertex Y, so sun, moon and torch shadows see the mound
    float snowDispY = -pd * tr + berm * pd * 0.42;
    vTUV = tuv; vPD = min(pd, 0.3);
    // rock follows the ground under the blanket, not the side of a tall painted drift
    baseNY = aGroundNY;
    if (aSnow.y < 0.0) digAmt = 4.0;
    vPaint = max(aPaint, 0.0);
  `, 'uniform sampler2D uTrail; attribute vec3 aSnow; attribute float aGroundNY; attribute float aPaint; varying vec2 vTUV; varying float vPD; varying float vPaint;', { uTrail: { value: tex }, uTexel: { value: 1 / N } },
  'uniform sampler2D uTrail; uniform float uTexel; varying vec2 vTUV; varying float vPD; varying float vPaint;\n#define USE_SNOWBLANKET',
  `{ // per-pixel slope of the dug snow: crisp boot prints, paw prints, ruts and berms
    float e = uTexel;
    float gx = (texture2D(uTrail, vTUV + vec2(e, 0.0)).r - texture2D(uTrail, vTUV - vec2(e, 0.0)).r) * 1.35;
    float gz = (texture2D(uTrail, vTUV + vec2(0.0, e)).r - texture2D(uTrail, vTUV - vec2(0.0, e)).r) * 1.35;
    float k = 2.4 * vPD / (2.0 * e * ${S.toFixed(1)});
    nws = normalize(nws + vec3(gx * k, 0.0, gz * k));
  }`,
  `{ // pressed snow is compacted and sits in its own shade (reads in sun and under the trees alike); berms catch light
    if (vDig > 2.5) discard;
    float trf = texture2D(uTrail, vTUV).r * 1.35 - 0.35;
    float dd = max(trf, 0.0) * vPD;
    vec3 shade = mix(vec3(0.84, 0.88, 0.95), vec3(0.52, 0.6, 0.76), smoothstep(0.02, 0.3, dd));
    diffuseColor.rgb *= mix(vec3(1.0), shade, smoothstep(0.03, 0.25, trf) * (1.0 - roadK * 0.85));
    diffuseColor.rgb *= 1.0 + max(-trf, 0.0) * 0.48 * (1.0 - roadK);
  }`);
  mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  // after the x-ray pass, so the blanket hides feet without lighting them up
  mesh.renderOrder = 5;
  scene.add(mesh);
  makeClumps(scene);
  // decals sit just above the drawn snow: a small print is finer than the blanket's mesh, so they stay on its top
  Tracks.surface = (x: number, z: number) => { const th = snowThick(x, z); const press = pressDepth(x, z, th) * trailAt(x, z); return surfaceY(x, z) + Math.min(0.22, press) + 0.01; };
}
function idx(x: number, z: number) {
  const i = Math.floor(((x - origin.x) / S + 0.5) * N), j = Math.floor(((z - origin.y) / S + 0.5) * N);
  if (i < 0 || j < 0 || i >= N || j >= N) return -1;
  return j * N + i;
}
export function trailAt(x: number, z: number) { const k = idx(x, z); return k < 0 ? 0 : Math.max(0, tgt[k]); }
/** how deep a print can sink: at least a few centimetres in snow, only the thin film on a road */
function pressDepth(x: number, z: number, th: number) { return Math.max(th, 0.065 * (1 - roadAt(x, z)[0])) * 0.92; }
export function surfaceY(x: number, z: number) { const th = snowThick(x, z); return heightAt(x, z) + 0.03 + th - pressDepth(x, z, th) * trailAt(x, z); }
/** slope of the ground, before the painted drift. 1 is flat. A tall snow wall must not read as rock. */
function groundNY(x: number, z: number) {
  const e = 0.8;
  const dx = heightAt(x + e, z) - heightAt(x - e, z);
  const dz = heightAt(x, z + e) - heightAt(x, z - e);
  return (2 * e) / Math.hypot(dx, dz, 2 * e);
}

const shiftScratch = new Float32Array(N * N);
function shift(arr: Float32Array, di: number, dj: number) {
  shiftScratch.set(arr);
  arr.fill(0);
  if (Math.abs(di) < N && Math.abs(dj) < N) {
    for (let j = 0; j < N; j++) {
      const oj = j + dj; if (oj < 0 || oj >= N) continue;
      const row = j * N, orow = oj * N;
      for (let i = 0; i < N; i++) {
        const oi = i + di; if (oi < 0 || oi >= N) continue;
        arr[row + i] = shiftScratch[orow + oi];
      }
    }
  }
}
// regions where the shown snow is still moving toward its target
const active: { i0: number; i1: number; j0: number; j1: number; t: number }[] = [];
const VERTS = (SEG + 1) * (SEG + 1);
/** vertices of a follow rebuilt in one frame while sprinting. The blanket still lands on the same points. */
const RECENTER_STEP = 4000;
const rebY = new Float32Array(VERTS);
const rebLift = new Float32Array(VERTS);
const rebGny = new Float32Array(VERTS);
const rebSnow = new Float32Array(VERTS * 3);
const rebPaint = new Float32Array(VERTS);
let rebI = -1;
let rebX = 0, rebZ = 0;

function blanketVerts(nx: number, nz: number, i0: number, i1: number) {
  const pos = (geo.attributes.position as THREE.BufferAttribute).array as Float32Array;
  for (let i = i0; i < i1; i++) {
    const lx = pos[i * 3], lz = pos[i * 3 + 2], wx = lx + nx, wz = lz + nz;
    const fade = waterDepth(wx, wz) > 0.02 ? -1 : smooth(S / 2, S / 2 - SNOW_FADE, Math.max(Math.abs(lx), Math.abs(lz)));
    const th = snowThick(wx, wz);
    rebY[i] = heightAt(wx, wz) + 0.03 + th * fade;
    rebLift[i] = liftAt(wx, wz);
    rebGny[i] = groundNY(wx, wz);
    const o = i * 3;
    rebSnow[o] = th; rebSnow[o + 1] = fade; rebSnow[o + 2] = roadAt(wx, wz)[0];
    rebPaint[i] = Math.max(0, snowPaintAt(wx, wz));
  }
}
function commitBlanket(nx: number, nz: number) {
  fillK = -1;
  const trail = S / N;
  const di = Math.round((nx - origin.x) / trail), dj = Math.round((nz - origin.y) / trail);
  shift(val, di, dj); shift(tgt, di, dj);
  for (let k = 0; k < val.length; k++) data[k] = Math.max(0, Math.min(255, ((val[k] + 0.35) / 1.35) * 255));
  for (const r of active) { r.i0 -= di; r.i1 -= di; r.j0 -= dj; r.j1 -= dj; }
  origin.set(nx, nz);
  mesh.position.set(nx, 0, nz);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const pa = pos.array as Float32Array;
  const lift = geo.attributes.aLift as THREE.BufferAttribute;
  const gny = geo.attributes.aGroundNY as THREE.BufferAttribute;
  const snow = geo.attributes.aSnow as THREE.BufferAttribute;
  const paint = geo.attributes.aPaint as THREE.BufferAttribute;
  for (let i = 0; i < VERTS; i++) pa[i * 3 + 1] = rebY[i];
  (lift.array as Float32Array).set(rebLift);
  (gny.array as Float32Array).set(rebGny);
  (snow.array as Float32Array).set(rebSnow);
  (paint.array as Float32Array).set(rebPaint);
  pos.needsUpdate = true; lift.needsUpdate = true; gny.needsUpdate = true; snow.needsUpdate = true; paint.needsUpdate = true;
  geo.computeVertexNormals();
  dirty = true;
}
function recenter(cx: number, cz: number) {
  // 1 m is a whole number of mesh cells (1/3 m) and of footprint texels (1/8 m), so a rebuild
  // lands on the same world points. Painted snow does not slide.
  rebI = -1;
  const nx = Math.round(cx), nz = Math.round(cz);
  blanketVerts(nx, nz, 0, VERTS);
  commitBlanket(nx, nz);
}
function pumpBlanket() {
  if (rebI < 0 || !geo) return;
  if (rebI >= VERTS) { commitBlanket(rebX, rebZ); rebI = -1; return; }
  const end = Math.min(VERTS, rebI + RECENTER_STEP);
  blanketVerts(rebX, rebZ, rebI, end);
  rebI = end;
}
const _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3(), _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _vc = new THREE.Vector3(), _nn = new THREE.Vector3();
/** normals only around the vertices that just moved, so a big stroke does not rebuild the whole blanket */
function normalsIn(ix0: number, ix1: number, iy0: number, iy1: number) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const nor = geo.attributes.normal as THREE.BufferAttribute;
  const stride = SEG + 1;
  const x0 = Math.max(0, ix0), x1 = Math.min(SEG, ix1), y0 = Math.max(0, iy0), y1 = Math.min(SEG, iy1);
  for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) nor.setXYZ(iy * stride + ix, 0, 0, 0);
  const add = (ia: number, ib: number, ic: number) => {
    _va.fromBufferAttribute(pos, ia); _vb.fromBufferAttribute(pos, ib); _vc.fromBufferAttribute(pos, ic);
    _e1.subVectors(_vb, _va); _e2.subVectors(_vc, _va); _nn.crossVectors(_e1, _e2);
    const put = (k: number) => {
      const ix = k % stride, iy = (k / stride) | 0;
      if (ix < x0 || ix > x1 || iy < y0 || iy > y1) return;
      nor.setXYZ(k, nor.getX(k) + _nn.x, nor.getY(k) + _nn.y, nor.getZ(k) + _nn.z);
    };
    put(ia); put(ib); put(ic);
  };
  const fx0 = Math.max(0, x0 - 1), fx1 = Math.min(SEG - 1, x1);
  const fy0 = Math.max(0, y0 - 1), fy1 = Math.min(SEG - 1, y1);
  for (let iy = fy0; iy <= fy1; iy++) for (let ix = fx0; ix <= fx1; ix++) {
    const a = iy * stride + ix, b = a + stride, d = a + 1, c = b + 1;
    add(a, b, d); add(b, c, d);
  }
  for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) {
    const k = iy * stride + ix;
    _nn.set(nor.getX(k), nor.getY(k), nor.getZ(k));
    if (_nn.lengthSq() < 1e-8) _nn.set(0, 1, 0); else _nn.normalize();
    if (_nn.y < 0) _nn.negate();
    nor.setXYZ(k, _nn.x, _nn.y, _nn.z);
  }
  nor.needsUpdate = true;
}
function cellWindow(x0: number, z0: number, x1: number, z1: number) {
  const step = S / SEG;
  const ix = (x: number) => (x - origin.x + S / 2) / step;
  const iy = (z: number) => (z - origin.y + S / 2) / step;
  return {
    ix0: Math.max(0, Math.floor(ix(x0)) - 1), ix1: Math.min(SEG, Math.ceil(ix(x1)) + 1),
    iy0: Math.max(0, Math.floor(iy(z0)) - 1), iy1: Math.min(SEG, Math.ceil(iy(z1)) + 1),
  };
}
/** the ground changed under the blanket (a road was painted): rebuild its depth in that box */
export function refreshSnowArea(x0: number, z0: number, x1: number, z1: number, ground = false) {
  refreshTerrainThick(x0, z0, x1, z1);
  if (!geo || x1 < origin.x - S / 2 || x0 > origin.x + S / 2 || z1 < origin.y - S / 2 || z0 > origin.y + S / 2) return;
  const a = geo.attributes.aSnow as THREE.BufferAttribute, p = geo.attributes.position as THREE.BufferAttribute, lfa = geo.attributes.aLift as THREE.BufferAttribute;
  const gny = geo.attributes.aGroundNY as THREE.BufferAttribute, paint = geo.attributes.aPaint as THREE.BufferAttribute;
  const w = cellWindow(x0, z0, x1, z1);
  const stride = SEG + 1;
  for (let iy = w.iy0; iy <= w.iy1; iy++) for (let ix = w.ix0; ix <= w.ix1; ix++) {
    const i = iy * stride + ix;
    const wx = p.getX(i) + origin.x, wz = p.getZ(i) + origin.y;
    if (wx < x0 - 0.4 || wx > x1 + 0.4 || wz < z0 - 0.4 || wz > z1 + 0.4) continue;
    const th = snowThick(wx, wz);
    let fade = a.getY(i);
    if (fade < 0) fade = 1;
    const wet = waterDepth(wx, wz) > 0.02;
    a.setX(i, th); a.setZ(i, roadAt(wx, wz)[0]); a.setY(i, wet ? -1 : fade);
    paint.setX(i, Math.max(0, snowPaintAt(wx, wz)));
    p.setY(i, heightAt(wx, wz) + 0.03 + th * fade);
    if (ground) { lfa.setX(i, liftAt(wx, wz)); gny.setX(i, groundNY(wx, wz)); }
  }
  a.needsUpdate = true; p.needsUpdate = true; paint.needsUpdate = true;
  if (ground) { lfa.needsUpdate = true; gny.needsUpdate = true; }
  normalsIn(w.ix0, w.ix1, w.iy0, w.iy1);
}
/** move the blanket to (cx, cz) only when the brush would leave it. Same lattice, so the snow already placed stays put. */
export function focusSnow(cx: number, cz: number) {
  if (!geo) return;
  const edge = S * 0.5 - 6;
  if (origin.x < 1e8 && Math.abs(cx - origin.x) <= edge && Math.abs(cz - origin.y) <= edge) return;
  recenter(cx, cz);
}
function region(x: number, z: number, R: number) {
  const i0 = Math.max(0, Math.floor(((x - R - origin.x) / S + 0.5) * N)), i1 = Math.min(N - 1, Math.ceil(((x + R - origin.x) / S + 0.5) * N));
  const j0 = Math.max(0, Math.floor(((z - R - origin.y) / S + 0.5) * N)), j1 = Math.min(N - 1, Math.ceil(((z + R - origin.y) / S + 0.5) * N));
  return { i0, i1, j0, j1 };
}
function touch(rg: { i0: number; i1: number; j0: number; j1: number }) {
  if (rg.i1 < rg.i0 || rg.j1 < rg.j0) return;
  // merge with an overlapping live region so a walk keeps a handful of boxes, not hundreds
  for (const r of active) {
    if (rg.i0 <= r.i1 + 2 && rg.i1 >= r.i0 - 2 && rg.j0 <= r.j1 + 2 && rg.j1 >= r.j0 - 2 && (Math.max(r.i1, rg.i1) - Math.min(r.i0, rg.i0)) < 48 && (Math.max(r.j1, rg.j1) - Math.min(r.j0, rg.j0)) < 48) {
      r.i0 = Math.min(r.i0, rg.i0); r.i1 = Math.max(r.i1, rg.i1); r.j0 = Math.min(r.j0, rg.j0); r.j1 = Math.max(r.j1, rg.j1); r.t = 0; return;
    }
  }
  active.push({ ...rg, t: 0 });
}
/** press the snow: r radius in metres, amount 0..1; berm adds a ridge around it.
 *  The snow does not jump: it sinks toward the new shape over a short moment. */
export function stamp(x: number, z: number, r: number, amount = 1, berm = true) {
  stampOval(x, z, 0, r, r, amount, berm);
}
/** an oval press (boot sole, body plough) rotated to heading h: hw half-width, hl half-length.
 *  instant writes the shown snow too, so a pose can already sit in a hollow on the first frame. */
export function stampOval(x: number, z: number, h: number, hw: number, hl: number, amount = 1, berm = true, instant = false) {
  const step = S / N;
  hw = Math.max(0.04, hw); hl = Math.max(0.04, hl);
  const flankW = Math.max(0.2, Math.min(hw, hl) * 0.9);
  const rr = Math.max(hw, hl), R = rr + (berm ? flankW : 0);
  const rg = region(x, z, R);
  const sh = Math.sin(h), ch = Math.cos(h);
  for (let j = rg.j0; j <= rg.j1; j++)
    for (let i = rg.i0; i <= rg.i1; i++) {
      const wx = origin.x + (i + 0.5 - N / 2) * step - x, wz = origin.y + (j + 0.5 - N / 2) * step - z;
      const lf = wx * sh + wz * ch, ls = wx * ch - wz * sh; // along heading, sideways
      const e = Math.hypot(lf / hl, ls / hw); // 1 = rim of the oval
      const k = j * N + i;
      if (e < 1) tgt[k] = Math.max(tgt[k], amount * smooth(1, 0.45, e));
      else if (berm && tgt[k] < 0.18) {
        const d = (e - 1) * Math.min(hw, hl);
        if (d < flankW) {
          // snow pushed aside: a lip along the flanks, only a hint at the nose and the tail
          const flank = smooth(0.28, 1.02, Math.abs(ls) / hw) * (1 - 0.7 * smooth(0.72, 1.2, Math.abs(lf) / hl));
          const lip = -0.35 * Math.sin((d / flankW) * Math.PI) * amount * flank;
          if (lip < tgt[k]) tgt[k] = lip;
        }
      }
      if (instant) {
        val[k] = tgt[k];
        data[k] = Math.max(0, Math.min(255, ((val[k] + 0.35) / 1.35) * 255));
      }
    }
  if (instant) dirty = true;
  touch(rg);
}
let acc = 0;
let fillK = -1;
let fillR = 0;
const TRAIL_FILL = 65536;
export function updateSnowLayer(dt: number, cx: number, cz: number, refill: number, cam?: THREE.Camera | null, groundY = 0) {
  const reach = cam ? cameraGroundReach(cam, cx, cz, groundY) : 28;
  const limit = snowRecenterLimit(reach);
  if (rebI < 0 && (Math.abs(cx - origin.x) > limit || Math.abs(cz - origin.y) > limit)) {
    rebX = Math.round(cx); rebZ = Math.round(cz); rebI = 0;
  }
  if (rebI >= 0) pumpBlanket();
  // the shown snow eases toward its target: boots sink in over a fraction of a second, a trench opens as you push
  const sinkStep = dt * 3.2, rise = dt * 2.2;
  for (let n = active.length - 1; n >= 0; n--) {
    const r = active[n];
    let moving = false;
    for (let j = r.j0; j <= r.j1; j++) {
      const row = j * N;
      for (let i = r.i0; i <= r.i1; i++) {
        const k = row + i, d = tgt[k] - val[k];
        if (d === 0) { continue; }
        moving = true;
        const st = d > 0 ? sinkStep : rise;
        val[k] = Math.abs(d) <= st ? tgt[k] : val[k] + Math.sign(d) * st * (0.35 + 0.65 * Math.min(1, Math.abs(d) * 2.5));
        data[k] = Math.max(0, Math.min(255, ((val[k] + 0.35) / 1.35) * 255));
      }
    }
    r.t += dt;
    if (moving) dirty = true;
    if (!moving || r.t > 3) active.splice(n, 1);
  }
  acc += dt;
  if (fillK < 0 && acc > 0.25) {
    fillR = refill * acc;
    acc = 0;
    for (const p of persistent) stamp(p.x, p.z, p.r, 1, false);
    fillK = 0;
  }
  if (fillK >= 0) {
    const end = Math.min(val.length, fillK + TRAIL_FILL);
    const r = fillR;
    for (let k = fillK; k < end; k++) {
      let v = val[k];
      if (v > 0) v = Math.max(0, v - r); else if (v < 0) v = Math.min(0, v + r * 0.6);
      val[k] = v;
      const t = tgt[k];
      tgt[k] = t > 0 ? Math.max(0, t - r) : t < 0 ? Math.min(0, t + r * 0.6) : 0;
      data[k] = Math.max(0, Math.min(255, ((v + 0.35) / 1.35) * 255));
    }
    fillK = end >= val.length ? -1 : end;
    if (fillK < 0) dirty = true;
  }
  if (dirty) {
    tex.needsUpdate = true;
    dirty = false;
  }
  updateClumps(dt);
}

// ---- snow clods thrown to the side of a boot, a paw or a dragged log ----
const CLUMPS = 180;
interface Clump {
  on: number; x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  life: number; max: number; sc: number; fade: number;
  landed: number; spin: number; rx: number; rz: number;
}
const clumps: Clump[] = [];
let clumpMesh: THREE.InstancedMesh | null = null;
let clumpFade: THREE.InstancedBufferAttribute | null = null;
const _cM = new THREE.Matrix4();
const _cP = new THREE.Vector3();
const _cQ = new THREE.Quaternion();
const _cS = new THREE.Vector3();
const _cE = new THREE.Euler();

function clumpGeo() {
  const g = new THREE.IcosahedronGeometry(0.085, 1);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 0.66 + Math.abs(Math.sin(x * 47.2 + z * 19.4) * Math.cos(y * 28.1 + x * 9.7)) * 0.7;
    p.setXYZ(i, x * n * 1.25, y * n * 0.58, z * n * 0.92);
  }
  g.computeVertexNormals();
  return g;
}
function makeClumps(scene: THREE.Scene) {
  for (let i = 0; i < CLUMPS; i++) clumps.push({ on: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, sc: 1, fade: 0, landed: 0, spin: 0, rx: 0, rz: 0 });
  const g = clumpGeo();
  clumpFade = new THREE.InstancedBufferAttribute(new Float32Array(CLUMPS), 1);
  clumpFade.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aFade', clumpFade);
  const mat = new THREE.MeshStandardMaterial({ color: 0xe7eef6, roughness: 0.9, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFade;\nvarying float vClumpFade;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvClumpFade = aFade;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vClumpFade;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        if (vClumpFade < 0.985) {
          float bayer = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
          if (bayer > vClumpFade) discard;
        }`);
  };
  mat.customProgramCacheKey = () => 'snowClump1';
  clumpMesh = new THREE.InstancedMesh(g, mat, CLUMPS);
  clumpMesh.count = 0;
  clumpMesh.frustumCulled = false;
  clumpMesh.castShadow = false;
  clumpMesh.receiveShadow = true;
  scene.add(clumpMesh);
}
function takeClump() {
  for (const c of clumps) if (!c.on) return c;
  let best = clumps[0];
  for (const c of clumps) if (c.life / c.max > best.life / best.max) best = c;
  return best;
}
/** throw n irregular clods sideways off a track. side: 1 right, -1 left, 0 either. */
export function tossClumps(x: number, z: number, heading: number, n = 1, power = 1, side = 0) {
  if (!clumpMesh) return;
  const th = snowThick(x, z);
  if (th < 0.1 || roadAt(x, z)[0] > 0.62) return;
  const fx = Math.sin(heading), fz = Math.cos(heading);
  for (let i = 0; i < n; i++) {
    const c = takeClump();
    const s = side === 0 ? (Math.random() < 0.5 ? 1 : -1) : side;
    const rx = Math.cos(heading) * s, rz = -Math.sin(heading) * s;
    const sp = (0.85 + Math.random() * 1.15) * power;
    c.on = 1;
    c.x = x + rx * (0.08 + Math.random() * 0.1);
    c.z = z + rz * (0.08 + Math.random() * 0.1);
    c.y = surfaceY(c.x, c.z) + 0.04;
    c.vx = rx * sp + fx * (0.15 + Math.random() * 0.45) * power;
    c.vz = rz * sp + fz * (0.15 + Math.random() * 0.45) * power;
    c.vy = (1.15 + Math.random() * 1.05) * Math.min(1.35, 0.55 + power * 0.55);
    c.life = 0;
    c.max = 2.3 + Math.random() * 1.4;
    c.sc = (0.5 + Math.random() * 0.75) * (0.75 + Math.min(0.45, th));
    c.fade = 1;
    c.landed = 0;
    c.spin = Math.random() * 6.28;
    c.rx = (Math.random() - 0.5) * 9;
    c.rz = (Math.random() - 0.5) * 9;
  }
}
function updateClumps(dt: number) {
  const mesh = clumpMesh, fade = clumpFade;
  if (!mesh || !fade || dt <= 0) return;
  let n = 0;
  for (const c of clumps) {
    if (!c.on) continue;
    c.life += dt;
    if (c.life >= c.max) { c.on = 0; continue; }
    if (!c.landed) {
      c.vy -= 8.2 * dt;
      c.vx *= Math.exp(-dt * 0.45);
      c.vz *= Math.exp(-dt * 0.45);
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      const floor = surfaceY(c.x, c.z) + c.sc * 0.035;
      if (c.y <= floor) { c.y = floor; c.vy = 0; c.vx *= 0.25; c.vz *= 0.25; c.landed = 1; }
    } else {
      c.vx *= Math.exp(-dt * 8);
      c.vz *= Math.exp(-dt * 8);
      c.x += c.vx * dt; c.z += c.vz * dt;
      c.y = surfaceY(c.x, c.z) + c.sc * 0.03;
    }
    const t = c.life / c.max;
    c.fade = t > 0.7 ? Math.max(0, 1 - (t - 0.7) / 0.3) : 1;
    if (c.landed && t > 0.7) c.y -= (1 - c.fade) * 0.05;
    _cE.set(c.rx * c.life, c.spin + c.life * 0.6, c.rz * c.life);
    _cQ.setFromEuler(_cE);
    _cS.set(c.sc, c.sc * (c.landed ? 0.82 : 1), c.sc);
    _cP.set(c.x, c.y, c.z);
    mesh.setMatrixAt(n, _cM.compose(_cP, _cQ, _cS));
    fade.setX(n, c.fade);
    n++;
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  fade.needsUpdate = true;
}
