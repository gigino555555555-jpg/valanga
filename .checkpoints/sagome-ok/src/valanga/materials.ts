import * as THREE from 'three';
import { tex, sharedUniforms } from './terrain';

const cache = new Map<string, THREE.MeshStandardMaterial>();
/** PBR material from assets/materials/<id>. UVs expected in metres (see boxUV). */
export function pbr(id: string, rpm: number, opts: { tint?: number; rough?: number; metal?: number; ao?: boolean } = {}) {
  const key = id + JSON.stringify(opts);
  const c = cache.get(key);
  if (c) return c;
  const base = `assets/materials/${id}/`;
  const set = (t: THREE.Texture) => { t.repeat.set(rpm, rpm); return t; };
  const m = new THREE.MeshStandardMaterial({
    map: set(tex(base + 'color.jpg', true)),
    normalMap: set(tex(base + 'normal_gl.jpg')),
    roughnessMap: set(tex(base + 'roughness.jpg')),
    roughness: opts.rough ?? 1,
    metalness: opts.metal ?? 0,
    color: opts.tint ?? 0xffffff,
  });
  if (opts.ao !== false) m.aoMap = set(tex(base + 'ao.jpg'));
  cache.set(key, m);
  return m;
}
/** world-metre box UVs (axis aligned geometry, position offset) */
export function boxUV(geo: THREE.BufferGeometry, ox = 0, oy = 0, oz = 0) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz;
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    if (ny >= nx && ny >= nz) uv.setXY(i, x, z);
    else if (nx >= nz) uv.setXY(i, z, y);
    else uv.setXY(i, x, y);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Adds world-space snow on upward faces (works with instancing and skinning).
 * amount: 0..1 coverage bias.
 */
export function addSnowCover(src: THREE.MeshStandardMaterial, amount = 0.5, extra = '') {
  const again = !!src.userData.snowed;
  const mat = again ? src.clone() : src;
  mat.userData.snowed = true;
  const U = { uSnowAmt: { value: amount }, ...sharedUniforms };
  const prev = again ? () => {} : mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    (prev as (a: typeof sh, b: typeof r) => void).call(mat, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSWPos; varying vec3 vSWN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
{
  mat4 mm = modelMatrix;
  #ifdef USE_INSTANCING
  mm = modelMatrix * instanceMatrix;
  #endif
  vSWPos = (mm * vec4(transformed, 1.0)).xyz;
  vSWN = normalize(mat3(mm) * objectNormal);
}
${extra}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vSWPos; varying vec3 vSWN; uniform float uSnowAmt; uniform float uTime; uniform vec3 uSunCol;
float sh21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float svn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(sh21(i),sh21(i+vec2(1,0)),f.x), mix(sh21(i+vec2(0,1)),sh21(i+vec2(1,1)),f.x), f.y); }
`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
float snowN = svn(vSWPos.xz * 3.0 + vSWPos.y) * 0.5 + svn(vSWPos.xz * 11.0) * 0.25;
float snowF = smoothstep(0.75 - uSnowAmt, 0.95 - uSnowAmt * 0.9, normalize(vSWN).y + (snowN - 0.4) * 0.6);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.92, 0.98) * (0.9 + snowN * 0.2), snowF);
roughnessFactor = mix(roughnessFactor, 0.55, snowF);
metalnessFactor = mix(metalnessFactor, 0.0, snowF);
normal = normalize(mix(normal, normalize((viewMatrix * vec4(normalize(vSWN), 0.0)).xyz), snowF * 0.8));
`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float g = sh21(floor(vSWPos.xz * 26.0 + vSWPos.y * 13.0)); float tw = 0.5 + 0.5 * sin(uTime * 3.0 + g * 50.0);
  totalEmissiveRadiance += uSunCol * step(0.988, g) * tw * snowF * 0.8; }
`);
  };
  mat.customProgramCacheKey = () => 'snow' + amount + extra.length;
  return mat;
}

/** see-through for occluders between the camera and the player (needs addSnowCover first) */
export function addOccFade(mat: THREE.MeshStandardMaterial) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    (prev as (a: typeof sh, b: typeof r) => void).call(mat, sh, r);
    sh.uniforms.uPlayerP = sharedUniforms.uPlayerP;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uPlayerP;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
{ vec3 ca = cameraPosition - uPlayerP; float L = length(ca); vec3 dir = ca / L; vec3 rel = vSWPos - uPlayerP;
  float along = dot(rel, dir); float perp = length(rel - dir * along);
  if (along > 0.8 && along < L && perp < 4.2) { vec2 q = mod(floor(gl_FragCoord.xy), 4.0); float dith = (mod(q.x * 2.0 + q.y * 3.0, 4.0) + mod(q.y, 2.0) * 0.5) / 4.5; if (dith < 1.05 * smoothstep(4.2, 2.2, perp)) discard; } }`);
  };
  const key = mat.customProgramCacheKey;
  mat.customProgramCacheKey = () => key.call(mat) + 'occ';
  return mat;
}
/** Canvas texture helper */
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const softDot = canvasTex(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
}, false);
export const smokeTex = canvasTex(128, 128, (g) => {
  for (let i = 0; i < 26; i++) {
    const x = 64 + (Math.random() - 0.5) * 50, y = 64 + (Math.random() - 0.5) * 50, r = 16 + Math.random() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.22)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }
  // fade edges
  const gr = g.createRadialGradient(64, 64, 30, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
}, false);
