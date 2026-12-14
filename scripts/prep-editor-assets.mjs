// Turns the zips in "assets per editor" into the files the game loads:
// the full model, a small collision mesh, and a hover preview.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { MeshoptSimplifier } from 'meshoptimizer';

const root = process.argv[2] || '/tmp/valanga-repo/assets per editor';
const out = process.argv[3] || '/workspace/public/assets/models/editor';
const extra = [
  ['lib_cassa', '/workspace/public/assets/models/crate.glb', 0],
  ['lib_casse', '/workspace/public/assets/models/crates_stack.glb', 1.15],
  ['lib_roccia', '/workspace/public/assets/models/rock_snow.glb', 0],
  ['lib_roccia2', '/workspace/public/assets/models/rock_bare.glb', 0],
  ['lib_sacco', '/workspace/public/assets/models/sleeping_bag.glb', 0],
  ['lib_staccionata', '/workspace/public/assets/models/fence.glb', 1],
  ['prev_fire', '/workspace/public/assets/models/campfire.glb', 0],
  ['prev_axe', '/workspace/public/assets/models/axe.glb', 0],
  ['prev_pine', '/workspace/public/assets/models/pine.glb', 0],
  ['prev_dead', '/workspace/public/assets/models/dead_pine.glb', 0],
];
const named = [
  ['ed_frana', 'Frozen_Stonefall.glb', 0],
  ['ed_morto', 'albero morto spezzato.glb', 0],
  ['ed_ceppi', 'ceppi e legna con ascia.glb', 0],
  ['ed_cemento', 'concrete floor.glb', 0],
  ['ed_detriti', 'debris.glb', 0],
  ['ed_rami', 'gruppo di rami.glb', 0],
  ['ed_lampione', 'lampione.glb', 0],
  ['ed_mensole', 'mensole metallo.glb', 0],
  ['ed_molo', 'molo di legno.glb', 0],
  ['ed_muretto', 'muretto mattoni innevato.glb', 0],
  ['ed_pali', 'pali corrente.glb', 0],
  ['ed_acciaio', 'parete acciaio innevata arrug.glb', 0],
  ['ed_mattoni', 'parete mattoni innevata.glb', 0],
  ['ed_pianta', 'pianta secca.glb', 0],
  ['ed_pioppo', 'pioppo.glb', 12],
  ['ed_ramo2', 'ramo morto secco 2.glb', 0],
  ['ed_ramo', 'ramo morto secco.glb', 0],
  ['ed_relitto', 'relitto industriale.glb', 0],
  ['ed_roccia', 'roccia piatta innevata.glb', 0],
  ['ed_tanica', 'tanica benzina.glb', 0],
  ['ed_tank', 'tank con gomme.glb', 0],
  ['ed_tenda', 'tenda.glb', 0],
  ['ed_tronco', 'tronco marcio secco.glb', 0],
];

function readGlb(file) {
  const data = fs.readFileSync(file);
  if (data.toString('utf8', 0, 4) !== 'glTF') throw new Error('not glb ' + file);
  const jsonLen = data.readUInt32LE(12);
  const json = JSON.parse(data.toString('utf8', 20, 20 + jsonLen));
  const binOff = 20 + jsonLen;
  const binLen = data.readUInt32LE(binOff);
  const bin = data.subarray(binOff + 8, binOff + 8 + binLen);
  return { json, bin };
}
function accessor(json, bin, index) {
  const a = json.accessors[index];
  const view = json.bufferViews[a.bufferView];
  const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const size = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const start = (view.byteOffset || 0) + (a.byteOffset || 0);
  const stride = view.byteStride || comps * size;
  const out = new Float32Array(a.count * comps);
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const norm = !!a.normalized;
  for (let i = 0; i < a.count; i++) {
    const o = start + i * stride;
    for (let c = 0; c < comps; c++) {
      const p = o + c * size;
      let v = 0;
      if (a.componentType === 5126) v = dv.getFloat32(p, true);
      else if (a.componentType === 5125) v = dv.getUint32(p, true);
      else if (a.componentType === 5123) v = dv.getUint16(p, true);
      else if (a.componentType === 5121) v = dv.getUint8(p);
      else if (a.componentType === 5122) v = dv.getInt16(p, true);
      else v = dv.getInt8(p);
      if (norm) {
        const signed = a.componentType === 5120 || a.componentType === 5122;
        v = signed ? Math.max(v / 32767, -1) : v / (size === 1 ? 255 : 65535);
      }
      out[i * comps + c] = v;
    }
  }
  return out;
}
function nodeWorld(json, index, parent) {
  const n = json.nodes[index];
  const m = new Float32Array(16);
  if (n.matrix) m.set(n.matrix);
  else {
    const t = n.translation || [0, 0, 0];
    const r = n.rotation || [0, 0, 0, 1];
    const s = n.scale || [1, 1, 1];
    const [x, y, z, w] = r;
    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2;
    const yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;
    m[0] = (1 - (yy + zz)) * s[0]; m[1] = (xy + wz) * s[0]; m[2] = (xz - wy) * s[0]; m[3] = 0;
    m[4] = (xy - wz) * s[1]; m[5] = (1 - (xx + zz)) * s[1]; m[6] = (yz + wx) * s[1]; m[7] = 0;
    m[8] = (xz + wy) * s[2]; m[9] = (yz - wx) * s[2]; m[10] = (1 - (xx + yy)) * s[2]; m[11] = 0;
    m[12] = t[0]; m[13] = t[1]; m[14] = t[2]; m[15] = 1;
  }
  if (parent) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = parent[r] * m[c * 4] + parent[4 + r] * m[c * 4 + 1] + parent[8 + r] * m[c * 4 + 2] + parent[12 + r] * m[c * 4 + 3];
    }
    return o;
  }
  return m;
}
function apply(m, x, y, z) {
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ];
}
function gatherPrims(json, bin) {
  const prims = [];
  const addMesh = (mesh, world) => {
    for (const prim of mesh.primitives || []) {
      if (prim.mode != null && prim.mode !== 4) continue;
      if (prim.attributes?.POSITION == null) continue;
      const p = accessor(json, bin, prim.attributes.POSITION);
      const u = prim.attributes.TEXCOORD_0 != null ? accessor(json, bin, prim.attributes.TEXCOORD_0) : null;
      const src = prim.indices != null ? accessor(json, bin, prim.indices) : null;
      prims.push({ world, p, u, src, nidx: src ? src.length : p.length / 3 });
    }
  };
  const walk = (index, parent) => {
    const world = nodeWorld(json, index, parent);
    const n = json.nodes[index];
    if (n.mesh != null) addMesh(json.meshes[n.mesh], world);
    for (const c of n.children || []) walk(c, world);
  };
  const scene = json.scene ?? 0;
  const roots = json.scenes?.[scene]?.nodes || [];
  for (const r of roots) walk(r, null);
  if (!prims.length && json.meshes) {
    json.meshes.forEach((mesh, mi) => {
      const node = json.nodes?.find((n) => n.mesh === mi);
      const wi = node ? json.nodes.indexOf(node) : -1;
      const world = wi >= 0 ? nodeWorld(json, wi, null) : new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
      addMesh(mesh, world);
    });
  }
  return prims;
}
function collect(json, bin, triCap = 100000) {
  const prims = gatherPrims(json, bin);
  let total = 0;
  for (const pr of prims) total += Math.floor(pr.nidx / 3);
  const step = total > triCap ? Math.ceil(total / triCap) : 1;
  const cap = Math.ceil(total / step) || 0;
  const pos = new Float32Array(cap * 9);
  const uv = new Float32Array(cap * 6);
  const idx = new Uint32Array(cap * 3);
  let w = 0;
  for (const pr of prims) {
    const { world, p, u, src } = pr;
    const ntri = Math.floor(pr.nidx / 3);
    for (let t = 0; t < ntri; t += step) {
      const ia = src ? src[t * 3] | 0 : t * 3;
      const ib = src ? src[t * 3 + 1] | 0 : t * 3 + 1;
      const ic = src ? src[t * 3 + 2] | 0 : t * 3 + 2;
      const A = apply(world, p[ia * 3], p[ia * 3 + 1], p[ia * 3 + 2]);
      const B = apply(world, p[ib * 3], p[ib * 3 + 1], p[ib * 3 + 2]);
      const C = apply(world, p[ic * 3], p[ic * 3 + 1], p[ic * 3 + 2]);
      const o = w * 9, q = w * 6, k = w * 3;
      pos[o] = A[0]; pos[o + 1] = A[1]; pos[o + 2] = A[2];
      pos[o + 3] = B[0]; pos[o + 4] = B[1]; pos[o + 5] = B[2];
      pos[o + 6] = C[0]; pos[o + 7] = C[1]; pos[o + 8] = C[2];
      uv[q] = u ? u[ia * 2] : 0; uv[q + 1] = u ? u[ia * 2 + 1] : 0;
      uv[q + 2] = u ? u[ib * 2] : 0; uv[q + 3] = u ? u[ib * 2 + 1] : 0;
      uv[q + 4] = u ? u[ic * 2] : 0; uv[q + 5] = u ? u[ic * 2 + 1] : 0;
      idx[k] = w * 3; idx[k + 1] = w * 3 + 1; idx[k + 2] = w * 3 + 2;
      w++;
    }
  }
  // soup: position is xyzxyzxyz per triangle, so the vertex buffer is w*3 verts
  const flat = new Float32Array(w * 9);
  const fuv = new Float32Array(w * 6);
  flat.set(pos.subarray(0, w * 9));
  fuv.set(uv.subarray(0, w * 6));
  const fidx = new Uint32Array(w * 3);
  for (let i = 0; i < w * 3; i++) fidx[i] = i;
  return { pos: flat, uv: fuv, idx: fidx, total };
}
function fit(pos, height) {
  let minX = 1e9, minY = 1e9, minZ = 1e9, maxX = -1e9, maxY = -1e9, maxZ = -1e9;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  const sy = maxY - minY;
  let f = 1;
  if (height > 0 && sy > 0.0001) f = height / sy;
  else if (sy > 60 || sy < 0.05) f = 1 / Math.max(0.0001, sy);
  for (let i = 0; i < pos.length; i += 3) { pos[i] *= f; pos[i + 1] *= f; pos[i + 2] *= f; }
  minX *= f; maxX *= f; minY *= f; maxY *= f; minZ *= f; maxZ *= f;
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  for (let i = 0; i < pos.length; i += 3) { pos[i] -= cx; pos[i + 1] -= minY; pos[i + 2] -= cz; }
}
function baseColor(json, bin, file) {
  const mat = json.materials?.[0];
  const tex = mat?.pbrMetallicRoughness?.baseColorTexture;
  if (!tex) return null;
  const im = json.images?.[json.textures[tex.index].source];
  if (!im || im.bufferView == null) return null;
  const view = json.bufferViews[im.bufferView];
  const start = view.byteOffset || 0;
  const bytes = Buffer.from(bin.subarray(start, start + view.byteLength));
  const ext = (im.mimeType || '').includes('png') ? 'png' : 'jpg';
  const dest = file + '.' + ext;
  fs.writeFileSync(dest, bytes);
  return dest;
}
function weld(pos, uv, idx) {
  let minX = 1e9, minY = 1e9, minZ = 1e9, maxX = -1e9, maxY = -1e9, maxZ = -1e9;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  const ext = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1e-4);
  const inv = 12000 / ext;
  const map = new Map();
  const npos = [];
  const nuv = [];
  const nidx = new Uint32Array(idx.length);
  for (let i = 0; i < idx.length; i++) {
    const v = idx[i];
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    const key = Math.round(x * inv) + ',' + Math.round(y * inv) + ',' + Math.round(z * inv);
    let m = map.get(key);
    if (m == null) {
      m = npos.length / 3;
      map.set(key, m);
      npos.push(x, y, z);
      nuv.push(uv[v * 2] || 0, uv[v * 2 + 1] || 0);
    }
    nidx[i] = m;
  }
  return { pos: new Float32Array(npos), uv: new Float32Array(nuv), idx: nidx };
}
function compact(pos, uv, idx) {
  const map = new Map();
  const npos = [], nuv = [], nidx = [];
  for (let i = 0; i < idx.length; i++) {
    const v = idx[i];
    let m = map.get(v);
    if (m == null) {
      m = npos.length / 3;
      map.set(v, m);
      npos.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
      nuv.push(uv[v * 2] || 0, uv[v * 2 + 1] || 0);
    }
    nidx.push(m);
  }
  return { pos: new Float32Array(npos), uv: new Float32Array(nuv), idx: new Uint32Array(nidx) };
}
async function simplify(pos, idx, tris) {
  const target = Math.max(12, tris * 3);
  if (idx.length <= target * 1.05) return idx;
  await MeshoptSimplifier.ready;
  let cur = idx;
  let error = 0.01;
  for (let pass = 0; pass < 4 && cur.length > target * 1.15; pass++) {
    const out = MeshoptSimplifier.simplify(cur, pos, 3, target, error);
    const ni = out[0];
    if (!ni || ni.length < 3 || ni.length >= cur.length * 0.98) error = Math.min(0.45, error * 4);
    else cur = ni;
  }
  if (cur.length > target * 1.25) {
    const out = MeshoptSimplifier.simplifySloppy(cur, pos, 3, null, target, 0.08);
    const ni = out[0];
    if (ni && ni.length >= 3) cur = ni;
  }
  return cur;
}
function png(w, h, rgba) {
  // minimal PNG, no extra dependency
  const { deflateSync } = process.getBuiltinModule ? null : {};
  return null;
}

const jobs = [];
fs.mkdirSync(path.join(out, 'col'), { recursive: true });
fs.mkdirSync(path.join(out, 'preview'), { recursive: true });
fs.mkdirSync('/tmp/editor-src', { recursive: true });
execFileSync('python3', ['-c', `
import zipfile, os, shutil
root = ${JSON.stringify(root)}
dst = "/tmp/editor-src"
os.makedirs(dst, exist_ok=True)
for name in os.listdir(root):
    if not name.endswith(".zip"): continue
    z = zipfile.ZipFile(os.path.join(root, name))
    for n in z.namelist():
        if n.lower().endswith(".glb"):
            data = z.read(n)
            open(os.path.join(dst, os.path.basename(n)), "wb").write(data)
            print(os.path.basename(n), len(data))
`]);

await MeshoptSimplifier.ready;
for (const [id, file, height] of named) {
  const src = path.join('/tmp/editor-src', file);
  const glbDest = path.join(out, id + '.glb');
  fs.copyFileSync(src, glbDest);
  jobs.push([id, glbDest, height, true]);
}
for (const [id, file, height] of extra) jobs.push([id, file, height, false]);

const pyTris = [];
for (const [id, file, height, full] of jobs) {
  const t0 = Date.now();
  try {
  const { json, bin } = readGlb(file);
  const mesh = collect(json, bin);
  if (mesh.idx.length < 3) { console.log('SKIP', id); continue; }
  fit(mesh.pos, height);
  const welded = weld(mesh.pos, mesh.uv, mesh.idx);
  const have = welded.idx.length / 3;
  const colTarget = have <= 2200 ? Math.ceil(have) : (full ? 1600 : 900);
  const colIdx = await simplify(welded.pos, welded.idx, colTarget);
  const col = [];
  for (let i = 0; i < colIdx.length; i += 3) {
    const a = colIdx[i] * 3, b = colIdx[i + 1] * 3, c = colIdx[i + 2] * 3;
    col.push(welded.pos[a], welded.pos[a + 1], welded.pos[a + 2], welded.pos[b], welded.pos[b + 1], welded.pos[b + 2], welded.pos[c], welded.pos[c + 1], welded.pos[c + 2]);
  }
  const raw = new Float32Array(col);
  fs.writeFileSync(path.join(out, 'col', id + '.bin'), Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength));
  const prevIdx = await simplify(welded.pos, welded.idx, 2400);
  const shot = compact(welded.pos, welded.uv, prevIdx);
  const tex = baseColor(json, bin, path.join('/tmp/editor-src', id));
  const dump = path.join('/tmp/editor-src', id + '.prev.bin');
  const head = Buffer.alloc(8);
  head.writeUInt32LE(shot.pos.length / 3, 0);
  head.writeUInt32LE(shot.idx.length, 4);
  fs.writeFileSync(dump, Buffer.concat([
    head,
    Buffer.from(shot.pos.buffer, shot.pos.byteOffset, shot.pos.byteLength),
    Buffer.from(shot.uv.buffer, shot.uv.byteOffset, shot.uv.byteLength),
    Buffer.from(shot.idx.buffer, shot.idx.byteOffset, shot.idx.byteLength),
  ]));
  pyTris.push({ id, dump, verts: shot.pos.length / 3, tris: shot.idx.length / 3, tex: tex || '' });
  console.log(id, 'tris', mesh.total, 'weld', welded.idx.length / 3, '->', colIdx.length / 3, (Date.now() - t0) + 'ms', full ? 'full' : 'preview');
  } catch (err) { console.log('FAIL', id, err && err.message ? err.message : err); }
}
fs.writeFileSync('/tmp/editor-src/manifest.json', JSON.stringify(pyTris));
console.log('MESH_OK', pyTris.length);
