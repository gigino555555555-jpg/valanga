import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { softDot, smokeTex, canvasTex } from './materials';
import { heightAt, normalAt } from './terrain';
import { G } from './state';
import { fireShadowDue } from './shadowbudget';

// ---------------- particle pools ----------------
interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; s0: number; s1: number; a: number; r: number; g: number; b: number; drag: number; grav: number; rot: number; mist?: boolean }
export class Particles {
  mesh: THREE.InstancedMesh; ps: P[] = []; max: number;
  aCol: THREE.InstancedBufferAttribute; aDat: THREE.InstancedBufferAttribute;
  /** multiplies particles marked mist, so ground vapour can fade with the blizzard */
  mistGain = 1;
  constructor(scene: THREE.Scene, max: number, additive: boolean, map: THREE.Texture, public lit = 1) {
    this.max = max;
    const g = new THREE.PlaneGeometry(1, 1);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    this.aDat = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    g.setAttribute('aCol', this.aCol); g.setAttribute('aDat', this.aDat);
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, uLight: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: `attribute vec4 aCol; attribute vec4 aDat; varying vec4 vC; varying vec2 vUv; uniform vec3 uLight;
      void main(){ vUv = uv; vC = vec4(aCol.rgb * mix(vec3(1.0), uLight, aDat.w), aCol.a);
        vec4 mv = viewMatrix * vec4(aDat.xyz, 1.0);
        float s = instanceMatrix[0][0]; float r = instanceMatrix[1][0];
        vec2 p = position.xy * s; p = vec2(p.x*cos(r)-p.y*sin(r), p.x*sin(r)+p.y*cos(r));
        mv.xy += p; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; varying vec4 vC; varying vec2 vUv;
      void main(){ vec4 t = texture2D(map, vUv); gl_FragColor = vec4(vC.rgb, vC.a * t.a * t.r); if (gl_FragColor.a < 0.003) discard; }`,
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.mesh = new THREE.InstancedMesh(g, mat, max);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.renderOrder = additive ? 5 : 4;
    this.mesh.userData.noAO = true;
    scene.add(this.mesh);
  }
  emit(o: Partial<P> & { x: number; y: number; z: number }) {
    if (this.ps.length >= this.max) this.ps.shift();
    this.ps.push({ vx: 0, vy: 0, vz: 0, life: 0, max: 1, s0: 0.3, s1: 0.6, a: 1, r: 1, g: 1, b: 1, drag: 0.5, grav: 0, rot: Math.random() * 6.28, ...o });
  }
  /** ground vapour does not exist inside a shelter volume */
  cullMist(inside: (x: number, y: number, z: number) => boolean) {
    for (let i = this.ps.length - 1; i >= 0; i--) {
      const p = this.ps[i];
      if (p.mist && inside(p.x, p.y, p.z)) this.ps.splice(i, 1);
    }
  }
  update(dt: number, wind: THREE.Vector3) {
    const m = this.mesh, arr = m.instanceMatrix.array as Float32Array;
    let w = 0;
    for (let i = 0; i < this.ps.length; i++) {
      const p = this.ps[i];
      p.life += dt;
      if (p.life < p.max) this.ps[w++] = p;
    }
    this.ps.length = w;
    let n = 0;
    for (const p of this.ps) {
      const k = Math.exp(-p.drag * dt);
      p.vx = p.vx * k + wind.x * dt * 0.6; p.vz = p.vz * k + wind.z * dt * 0.6; p.vy = p.vy * k - p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const t = p.life / p.max;
      const s = p.s0 + (p.s1 - p.s0) * t;
      const fade = Math.min(1, t * 6) * (1 - t);
      const alpha = p.mist ? p.a * this.mistGain : p.a;
      arr[n * 16] = s; arr[n * 16 + 1] = p.rot + t * 0.8;
      this.aCol.setXYZW(n, p.r, p.g, p.b, alpha * fade);
      this.aDat.setXYZW(n, p.x, p.y, p.z, this.lit);
      n++;
    }
    // store rotation in [1][0] => index 4
    for (let i = 0; i < n; i++) { arr[i * 16 + 4] = arr[i * 16 + 1]; }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    this.aCol.needsUpdate = true; this.aDat.needsUpdate = true;
  }
}

// ---------------- falling snow ----------------
export function makeSnowfall(scene: THREE.Scene) {
  const N = 14000;
  const pos = new Float32Array(N * 3), rnd = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = Math.random() * 70; pos[i * 3 + 1] = Math.random() * 40; pos[i * 3 + 2] = Math.random() * 70; rnd[i] = Math.random(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aR', new THREE.BufferAttribute(rnd, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector3(1, 0, 0.5) }, uFall: { value: 1.2 }, uScale: { value: 400 }, uCol: { value: new THREE.Color(1, 1, 1) }, uAlpha: { value: 0.8 }, uFocus: { value: 20 } },
    vertexShader: `attribute float aR; uniform float uTime; uniform vec3 uCenter; uniform vec3 uWind; uniform float uFall; uniform float uScale; uniform float uFocus; varying float vA; varying float vBlur;
    void main(){ vec3 B = vec3(70.0, 40.0, 70.0);
      vec3 p = position + vec3(uWind.x, -uFall * (0.7 + aR * 0.6), uWind.z) * uTime + vec3(sin(uTime * (1.0 + aR) + aR * 30.0) * 0.4, 0.0, cos(uTime * 0.8 + aR * 20.0) * 0.4);
      p = mod(p - uCenter + B * 0.5, B) + uCenter - B * 0.5;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      float d = -mv.z; vBlur = clamp(abs(d - uFocus) / uFocus, 0.0, 1.0);
      gl_PointSize = clamp(uScale * (0.035 + aR * 0.05) / d * (1.0 + vBlur * 2.5), 1.0, 64.0);
      vA = (1.0 - vBlur * 0.75) * smoothstep(1.0, 4.0, d);
      gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uCol; uniform float uAlpha; varying float vA; varying float vBlur;
    void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, mix(0.15, 0.0, vBlur), r * (1.0 + vBlur * 0.0));
      a = 1.0 - a; gl_FragColor = vec4(uCol, (1.0 - smoothstep(0.1 + vBlur*0.1, 0.5, r)) * vA * uAlpha); }`,
    transparent: true, depthWrite: false,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 6;
  pts.userData.noAO = true;
  scene.add(pts);
  return { pts, mat, geo: g, N };
}

// ---------------- footprints / tyre tracks (multiply-blended decals) ----------------
export class Tracks {
  static surface: (x: number, z: number) => number = (x, z) => heightAt(x, z) + 0.04;
  mesh: THREE.InstancedMesh; aInfo: THREE.InstancedBufferAttribute; i = 0; max = 1400; clock = { value: 0 }; real = { value: 0 };
  constructor(scene: THREE.Scene) {
    const atlas = canvasTex(256, 256, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
      const boot = (ox: number, oy: number) => {
        // boot sole: soft-edged forefoot + heel, then tread lugs (white = pressed deeper)
        for (let k = 0; k < 6; k++) {
          g.fillStyle = `rgba(255,255,255,${0.2})`;
          g.beginPath(); g.ellipse(ox + 64, oy + 44, 27 - k * 2, 36 - k * 2.5, 0, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.ellipse(ox + 64, oy + 98, 22 - k * 1.6, 23 - k * 2, 0, 0, Math.PI * 2); g.fill();
          g.fillRect(ox + 49 + k, oy + 68, 30 - k * 2, 18);
        }
        g.save();
        g.beginPath(); g.ellipse(ox + 64, oy + 44, 22, 30, 0, 0, Math.PI * 2); g.ellipse(ox + 64, oy + 98, 17, 18, 0, 0, Math.PI * 2); g.clip();
        g.fillStyle = 'rgba(0,0,0,0.45)';
        for (let y = 18; y < 116; y += 9) { if (y > 72 && y < 82) continue; g.fillRect(ox + 38, oy + y, 23, 3); g.fillRect(ox + 67, oy + y + 4, 23, 3); }
        g.restore();
      };
      boot(0, 0);
      // paw prints
      g.fillStyle = 'rgba(255,255,255,0.7)';
      g.beginPath(); g.ellipse(192, 80, 16, 14, 0, 0, Math.PI * 2); g.fill();
      for (const [dx, dy] of [[-16, -22], [-6, -32], [6, -32], [16, -22]]) { g.beginPath(); g.ellipse(192 + dx, 80 + dy, 6, 8, 0, 0, Math.PI * 2); g.fill(); }
      // tyre tread
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(16, 140, 96, 112);
      g.fillStyle = 'rgba(255,255,255,0.9)';
      for (let y = 140; y < 252; y += 14) { g.fillRect(20, y, 38, 7); g.fillRect(70, y + 7, 38, 7); }
      // drag furrow (deep snow)
      const gr = g.createLinearGradient(128, 0, 256, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(140, 140, 104, 112);
    }, false);
    const g = new THREE.PlaneGeometry(1, 1);
    g.rotateX(-Math.PI / 2);
    this.aInfo = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4);
    g.setAttribute('aInfo', this.aInfo);
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: atlas }, uClock: this.clock, uReal: this.real },
      vertexShader: `attribute vec4 aInfo; varying vec2 vUv; varying float vF; varying float vD; uniform float uClock; uniform float uReal;
      void main(){ float k = aInfo.x; vec2 o = vec2(mod(k, 2.0), 1.0 - floor(k / 2.0)) * 0.5; vUv = o + vec2(uv.x, uv.y - 1.0) * 0.5 + vec2(0.0, 0.5);
        vF = clamp(1.0 - (uClock - aInfo.y) / 140.0, 0.0, 1.0) * smoothstep(0.0, 0.45, uReal - aInfo.w); vD = aInfo.z;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vF; varying float vD;
      void main(){ float m = texture2D(map, vUv).r * vF; vec3 press = mix(vec3(0.62, 0.69, 0.83), vec3(0.5, 0.58, 0.75), vD);
        gl_FragColor = vec4(mix(vec3(1.0), press, m), 1.0); }`,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendEquation: THREE.AddEquation,
    });
    this.mesh = new THREE.InstancedMesh(g, mat, this.max);
    for (let i = 0; i < this.max; i++) { this.mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); this.aInfo.setXYZW(i, 0, -999, 0, -999); }
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    scene.add(this.mesh);
  }
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private up = new THREE.Vector3(0, 1, 0);
  /** kind: 0 boot, 1 paw, 2 tyre, 3 furrow */
  add(x: number, z: number, heading: number, kind: number, w: number, l: number, depth: number) {
    const n = normalAt(x, z);
    this.q.setFromUnitVectors(this.up, n);
    this.q2.setFromAxisAngle(this.up, heading);
    this.q.multiply(this.q2);
    this.m.compose(new THREE.Vector3(x, Tracks.surface(x, z) + 0.025, z), this.q, new THREE.Vector3(w, 1, l));
    this.mesh.setMatrixAt(this.i, this.m);
    this.aInfo.setXYZW(this.i, kind, this.clock.value, depth, this.real.value);
    this.i = (this.i + 1) % this.max;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.aInfo.needsUpdate = true;
  }
}

// ---------------- god rays (light shafts) ----------------
const shaftMat = () => new THREE.ShaderMaterial({
  uniforms: { uCol: { value: new THREE.Color(1, 0.9, 0.7) }, uI: { value: 0.0 }, uTime: { value: 0 }, uSeed: { value: Math.random() * 10 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform vec3 uCol; uniform float uI; uniform float uTime; uniform float uSeed; varying vec2 vUv;
  void main(){ float edge = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
    float len = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
    float n = 0.65 + 0.35 * sin(vUv.x * 9.0 + uSeed + uTime * 0.3) * sin(vUv.y * 4.0 - uTime * 0.2 + uSeed);
    gl_FragColor = vec4(uCol * uI * edge * len * n, 1.0); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
export class Shafts {
  list: { mesh: THREE.Mesh; base: THREE.Vector3; w: number; L: number; fixed: boolean; normal?: THREE.Vector3; mat: THREE.ShaderMaterial; k: number; fade: number }[] = [];
  constructor(public scene: THREE.Scene) {
    for (let i = 0; i < 12; i++) this.addShaft(new THREE.Vector3(), 0.8 + Math.random() * 1.6, 9 + Math.random() * 6, false);
  }
  addShaft(base: THREE.Vector3, w: number, L: number, fixed: boolean, normal?: THREE.Vector3) {
    const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0);
    const mat = shaftMat();
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.matrixAutoUpdate = false;
    mesh.userData.noAO = true;
    this.scene.add(mesh);
    this.list.push({ mesh, base: base.clone(), w, L, fixed, normal, mat, k: 0.5 + Math.random() * 0.5, fade: fixed ? 1 : 0 });
  }
  private x = new THREE.Vector3(); private y = new THREE.Vector3(); private z = new THREE.Vector3(); private mm = new THREE.Matrix4(); private start = new THREE.Vector3();
  update(center: THREE.Vector3, sunDir: THREE.Vector3, sunCol: THREE.Color, intensity: number, camPos: THREE.Vector3, time: number, interior: number) {
    const dt = Math.min(0.05, Math.max(0, time - this.prevT));
    this.prevT = time;
    for (const s of this.list) {
      if (!s.fixed) {
        const outside = s.base.y === 0 || s.base.distanceToSquared(center) > 34 * 34;
        if (outside && (s.fade <= 0.02 || s.base.y === 0)) {
          const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 26;
          s.base.set(center.x + Math.cos(a) * r, 0, center.z + Math.sin(a) * r);
          s.base.y = heightAt(s.base.x, s.base.z) + 0.01;
          s.fade = 0;
        } else if (outside) s.fade = Math.max(0, s.fade - dt * 1.4);
        else s.fade = Math.min(1, s.fade + dt * 0.8);
      }
      let I = s.fixed ? interior : intensity * s.fade;
      if (s.fixed && s.normal) I *= Math.max(0, s.normal.x * sunDir.x + s.normal.z * sunDir.z) > 0.15 ? 1 : 0;
      s.mat.uniforms.uI.value = I * s.k * (s.fixed ? 0.45 : 0.022);
      s.mat.uniforms.uCol.value.copy(sunCol);
      s.mat.uniforms.uTime.value = time;
      s.mesh.visible = I > 0.01;
      if (!s.mesh.visible) continue;
      this.y.copy(sunDir);
      this.z.subVectors(camPos, s.base);
      if (this.z.lengthSq() < 1e-8) this.z.set(0, 0, 1); else this.z.normalize();
      this.x.crossVectors(this.y, this.z);
      if (this.x.lengthSq() < 1e-8) this.x.set(1, 0, 0); else this.x.normalize();
      this.z.crossVectors(this.x, this.y).normalize();
      this.x.multiplyScalar(s.w);
      this.y.multiplyScalar(s.L);
      this.mm.makeBasis(this.x, this.y, this.z);
      this.start.copy(s.base);
      if (s.fixed) this.start.addScaledVector(sunDir, -s.L * 0.9);
      this.mm.setPosition(this.start);
      s.mesh.matrix.copy(this.mm);
    }
  }
  private prevT = -1;
}

// ---------------- low fog banks ----------------
export class FogBanks {
  mesh: THREE.InstancedMesh; items: { x: number; z: number; y: number; s: number; a: number; r: number }[] = []; aCol: THREE.InstancedBufferAttribute;
  constructor(scene: THREE.Scene) {
    const n = 46;
    const g = new THREE.PlaneGeometry(1, 1);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    g.setAttribute('aCol', this.aCol);
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: smokeTex } },
      vertexShader: `attribute vec4 aCol; varying vec4 vC; varying vec2 vUv; void main(){ vUv = uv; vC = aCol;
        vec4 mv = viewMatrix * vec4(instanceMatrix[3].xyz, 1.0); float s = instanceMatrix[0][0]; mv.xy += position.xy * s; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; varying vec4 vC; varying vec2 vUv; void main(){ float a = texture2D(map, vUv).a * vC.a; gl_FragColor = vec4(vC.rgb, a); }`,
      transparent: true, depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(g, mat, n);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.userData.noAO = true;
    scene.add(this.mesh);
    for (let i = 0; i < n; i++) this.items.push({ x: 0, z: 0, y: -999, s: 10, a: 0, r: Math.random() });
  }
  private m = new THREE.Matrix4();
  update(dt: number, center: THREE.Vector3, wind: THREE.Vector3, col: THREE.Color, density: number) {
    this.items.forEach((f, i) => {
      f.x += wind.x * dt * 0.5; f.z += wind.z * dt * 0.5;
      const dx = f.x - center.x, dz = f.z - center.z;
      const far = dx * dx + dz * dz > 48 * 48;
      if (f.y === -999 || (far && f.a <= 0.02)) {
        const a = Math.random() * Math.PI * 2, r = 10 + Math.random() * 34;
        f.x = center.x + Math.cos(a) * r; f.z = center.z + Math.sin(a) * r; f.a = 0;
        f.s = 9 + Math.random() * 14;
        f.y = 0;
      } else if (far) f.a = Math.max(0, f.a - dt * 1.15);
      const h = heightAt(f.x, f.z);
      f.y = h + 1.2 + f.r * 2;
      const low = Math.max(0, Math.min(1, (4 - h) / 10)) * 0.6 + 0.4; // valleys denser
      if (!far) f.a = Math.min(1, f.a + dt * 0.3);
      this.m.makeScale(f.s, f.s, f.s); this.m.setPosition(f.x, f.y, f.z);
      this.mesh.setMatrixAt(i, this.m);
      this.aCol.setXYZW(i, col.r, col.g, col.b, f.a * density * low * 0.22);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.aCol.needsUpdate = true;
  }
}

// ---------------- light pool ----------------
export interface LightSrc { pos: THREE.Vector3; color: THREE.Color; intensity: number; range: number; flicker: number; on: boolean; seed: number; casts: boolean }
export class LightPool {
  lights: THREE.PointLight[] = []; srcs: LightSrc[] = [];
  private act: LightSrc[] = [];
  private rest: LightSrc[] = [];
  private fireAt = new THREE.Vector3(1e9, 1e9, 1e9);
  private fireHold = 0;
  private litT = -1;
  constructor(scene: THREE.Scene, n: number) {
    for (let i = 0; i < n; i++) {
      const l = new THREE.PointLight(0xffaa55, 0, 10, 1.6);
      if (i === 0) {
        // stays a shadow light for the whole session, so a new fire never recompiles the world
        l.castShadow = true;
        l.shadow.mapSize.set(512, 512);
        l.shadow.bias = -0.006;
        l.shadow.normalBias = 0.08;
        l.shadow.camera.near = 0.3;
        l.shadow.camera.far = 12;
        l.shadow.radius = 2;
        l.shadow.autoUpdate = false;
      }
      scene.add(l);
      this.lights.push(l);
    }
  }
  add(pos: THREE.Vector3, color: number, intensity: number, range: number, flicker = 1): LightSrc {
    const s = { pos, color: new THREE.Color(color), intensity, range, flicker, on: true, seed: Math.random() * 100, casts: false };
    this.srcs.push(s);
    return s;
  }
  remove(s: LightSrc) { const i = this.srcs.indexOf(s); if (i >= 0) this.srcs.splice(i, 1); }
  update(center: THREE.Vector3, t: number, shadowOK: boolean) {
    const dt = this.litT < 0 ? 0.016 : Math.min(0.1, Math.max(0, t - this.litT));
    this.litT = t;
    const act = this.act, srcs = this.srcs;
    act.length = 0;
    for (let i = 0; i < srcs.length; i++) if (srcs[i].on) act.push(srcs[i]);
    const dist2 = (s: LightSrc) => {
      const dx = s.pos.x - center.x, dy = s.pos.y - center.y, dz = s.pos.z - center.z;
      return dx * dx + dy * dy + dz * dz;
    };
    for (let i = 1; i < act.length; i++) {
      const s = act[i];
      const sd = dist2(s);
      let j = i;
      while (j > 0 && dist2(act[j - 1]) > sd) { act[j] = act[j - 1]; j--; }
      act[j] = s;
    }
    let fire: LightSrc | null = null;
    if (shadowOK) for (let i = 0; i < act.length; i++) if (act[i].casts && dist2(act[i]) < 484) { fire = act[i]; break; }
    const rest = this.rest;
    let ri = 0;
    for (let i = 0; i < act.length; i++) if (act[i] !== fire) rest[ri++] = act[i];
    rest.length = ri;
    const sh = this.lights[0];
    // a point shadow is six full scene draws. Keep it off the per-frame path.
    sh.shadow.autoUpdate = false;
    this.lights.forEach((l, i) => {
      const s = i === 0 ? fire : rest[i - 1];
      if (!s || dist2(s) > 2025) { l.intensity = 0; l.visible = true; return; }
      l.visible = true;
      const f = s.flicker ? 1 + (Math.sin(t * 13 + s.seed) * 0.08 + Math.sin(t * 27.3 + s.seed * 2) * 0.06 + Math.sin(t * 5.1 + s.seed) * 0.08) * s.flicker : 1;
      l.position.copy(s.pos);
      if (i !== 0 && s.flicker) { l.position.x += Math.sin(t * 9 + s.seed) * 0.05 * s.flicker; l.position.z += Math.cos(t * 7 + s.seed) * 0.05 * s.flicker; }
      l.color.copy(s.color);
      l.intensity = s.intensity * f * (i === 0 ? 1.15 : 1);
      l.distance = s.range;
      if (i === 0 && fire) {
        this.fireHold += dt;
        if (fireShadowDue(this.fireAt.distanceToSquared(l.position), this.fireHold, dt)) {
          sh.shadow.needsUpdate = true;
          if (G.renderer) G.renderer.shadowMap.needsUpdate = true;
          this.fireAt.copy(l.position);
          this.fireHold = 0;
        }
      }
    });
  }
}

// ---------------- post processing ----------------
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
    uTilt: { value: 1 }, uVig: { value: 0.9 }, uVigSoft: { value: 1 }, uCold: { value: 0.5 },
    uFrost: { value: 0 }, uWet: { value: 0 }, uFlash: { value: 0 }, uWhite: { value: 0 }, uContrast: { value: 1.08 }, uSat: { value: 0.88 },
    uGrain: { value: 0.025 }, uGrainSize: { value: 1 }, uChroma: { value: 0 }, uDistort: { value: 0 },
    uSharp: { value: 0 }, uFxaa: { value: 0 }, uGamma: { value: 1 }, uLift: { value: 0 }, uGain: { value: 1 },
    uHue: { value: 0 }, uVibrance: { value: 0 }, uFade: { value: 0 }, uSplit: { value: 0 },
    uShadCol: { value: new THREE.Color('#6e88a8') }, uHighCol: { value: new THREE.Color('#ffd2a8') },
    uBars: { value: 0 }, uDither: { value: 0 }, uStorm: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uTime, uTilt, uVig, uVigSoft, uCold, uFrost, uWet, uFlash, uWhite, uContrast, uSat;
  uniform float uGrain, uGrainSize, uChroma, uDistort, uSharp, uFxaa, uGamma, uLift, uGain, uHue, uVibrance, uFade, uSplit, uBars, uDither, uStorm;
  uniform vec3 uShadCol, uHighCol; varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 sampleAt(vec2 uv){
    if (uChroma < 0.00001) return texture2D(tDiffuse, uv).rgb;
    vec2 dir = (uv - 0.5) * uChroma;
    return vec3(texture2D(tDiffuse, uv + dir).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - dir).b);
  }
  void main(){
    vec2 cuv = vUv - 0.5;
    vec2 uv = vUv + cuv * dot(cuv, cuv) * uDistort;
    float b = smoothstep(0.18, 0.5, abs(uv.y - 0.52)) * uTilt;
    vec3 c = sampleAt(uv);
    if (b > 0.01) {
      vec3 acc = c; float wsum = 1.0;
      for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996; float r = sqrt(float(i) + 0.5) / 3.5;
        vec2 o = vec2(cos(a), sin(a)) * r * b * 7.0 / uRes; acc += sampleAt(uv + o); wsum += 1.0; }
      c = acc / wsum;
    }
    if (uFxaa > 0.01) {
      vec2 px = 1.0 / uRes;
      vec3 lN = sampleAt(uv + vec2(0.0, px.y)), rN = sampleAt(uv - vec2(0.0, px.y));
      vec3 uN = sampleAt(uv + vec2(px.x, 0.0)), dN = sampleAt(uv - vec2(px.x, 0.0));
      float lc = dot(c, vec3(0.299, 0.587, 0.114));
      float edge = max(max(abs(dot(lN, vec3(0.299, 0.587, 0.114)) - lc), abs(dot(rN, vec3(0.299, 0.587, 0.114)) - lc)), max(abs(dot(uN, vec3(0.299, 0.587, 0.114)) - lc), abs(dot(dN, vec3(0.299, 0.587, 0.114)) - lc)));
      c = mix(c, (lN + rN + uN + dN) * 0.25, clamp(edge * 6.0, 0.0, 1.0) * uFxaa);
    }
    if (uSharp > 0.001) {
      vec2 px = 1.0 / uRes;
      vec3 blur = (sampleAt(uv + vec2(px.x, 0.0)) + sampleAt(uv - vec2(px.x, 0.0)) + sampleAt(uv + vec2(0.0, px.y)) + sampleAt(uv - vec2(0.0, px.y))) * 0.25;
      c += (c - blur) * uSharp;
    }
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    vec3 cold = c * vec3(0.92, 0.98, 1.08) + vec3(-0.005, 0.0, 0.02) * (1.0 - l);
    c = mix(c, cold, uCold);
    c = (c - 0.5) * uContrast + 0.5;
    c = mix(vec3(l), c, uSat);
    float ang = uHue * 0.0174533; float cs = cos(ang), sn = sin(ang); vec3 k = vec3(0.57735);
    c = c * cs + cross(k, c) * sn + k * dot(k, c) * (1.0 - cs);
    l = dot(c, vec3(0.299, 0.587, 0.114));
    float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
    c = mix(vec3(l), c, 1.0 + uVibrance * (1.0 - clamp(mx - mn, 0.0, 1.0)));
    c = c + uLift * (1.0 - c);
    c = pow(max(c, 0.0), vec3(1.0 / max(uGamma, 0.05))) * uGain;
    l = dot(max(c, 0.0), vec3(0.299, 0.587, 0.114));
    c = mix(c, uShadCol, uSplit * (1.0 - l));
    c = mix(c, uHighCol, uSplit * l);
    c = mix(c, vec3(0.55, 0.55, 0.52), uFade);
    vec2 d = uv - 0.5;
    float v = 1.0 - pow(max(dot(d, d), 0.0), max(uVigSoft, 0.15)) * uVig * 1.6;
    c *= clamp(v, 0.0, 1.0);
    float stormR = length(d * vec2(1.12, 1.38));
    float stormV = smoothstep(0.2, 0.58, stormR);
    c = mix(c, vec3(0.0), stormV * uStorm);
    float fn = sin(uv.x * 41.0 + sin(uv.y * 29.0) * 2.0) * sin(uv.y * 37.0 + sin(uv.x * 23.0) * 2.0) * 0.5 + sin(uv.x * 97.0 + uv.y * 61.0) * 0.2;
    float fe = smoothstep(0.3, 0.8, length(d * vec2(1.0, 0.8)) + fn * 0.1);
    float wr = smoothstep(0.16, 0.72, length(d * vec2(1.12, 0.96)));
    c = mix(c, vec3(0.58, 0.74, 0.94), wr * uWet * 0.7);
    c *= mix(vec3(1.0), vec3(0.8, 0.88, 1.08), uWet * 0.4);
    c = mix(c, vec3(0.82, 0.9, 1.0), fe * uFrost * 0.6);
    c += uFlash * vec3(0.6, 0.0, 0.0) * (0.5 + dot(d, d) * 2.0);
    c = mix(c, vec3(1.0), uWhite);
    vec2 gp = floor(uv * uRes / max(uGrainSize, 0.25));
    c += (hash(gp + uTime) - 0.5) * uGrain;
    c += (hash(uv * uRes + uTime) - 0.5) * uDither;
    if (uv.y < uBars || uv.y > 1.0 - uBars) c = vec3(0.0);
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }`,
};

const AO_LS = 'valanga-ao';
const RES_LS = 'valanga-res';
export type AoLevel = 'off' | 'light' | 'medium' | 'high';
export type ResLevel = 'native' | 'quality' | 'balanced' | 'performance';
const RES_SCALE: Record<ResLevel, number> = { native: 1, quality: 0.85, balanced: 0.75, performance: 0.65 };
let gtaoPass: GTAOPass | null = null;
let composerRef: EffectComposer | null = null;
let bloomRef: UnrealBloomPass | null = null;
let fsrRef: FsrPass | null = null;
let view = { w: 1, h: 1, pr: 1 };

export function readAo(): AoLevel {
  try {
    const v = localStorage.getItem(AO_LS);
    if (v === 'off' || v === 'light' || v === 'medium' || v === 'high') return v;
  } catch { /* private mode */ }
  return 'medium';
}
export function readRes(): ResLevel {
  try {
    const v = localStorage.getItem(RES_LS);
    if (v === 'native' || v === 'quality' || v === 'balanced' || v === 'performance') return v;
  } catch { /* private mode */ }
  return 'balanced';
}
function scaleOf(level: ResLevel) { return RES_SCALE[level]; }

/** Spenta / Leggera / Media / Alta. Radius stays snow-tuned except on Alta. */
export function applyAo(level: AoLevel, persist = true) {
  if (persist) { try { localStorage.setItem(AO_LS, level); } catch { /* quota */ } }
  if (!gtaoPass) return;
  if (level === 'off') { gtaoPass.enabled = false; return; }
  gtaoPass.enabled = true;
  const snow = { radius: 0.42, distanceExponent: 1.8, thickness: 1, scale: 1 };
  if (level === 'light') {
    gtaoPass.blendIntensity = 0.4;
    gtaoPass.updateGtaoMaterial({ ...snow, samples: 8 });
  } else if (level === 'high') {
    gtaoPass.blendIntensity = 0.8;
    gtaoPass.updateGtaoMaterial({ radius: 0.48, distanceExponent: 1.9, thickness: 1, scale: 1, samples: 20 });
  } else {
    gtaoPass.blendIntensity = 0.62;
    gtaoPass.updateGtaoMaterial({ ...snow, samples: 12 });
  }
}
export function applyRes(level: ResLevel, persist = true) {
  if (persist) { try { localStorage.setItem(RES_LS, level); } catch { /* quota */ } }
  layoutPost(view.w, view.h, view.pr);
}

const fsQuad = new FullScreenQuad();
const rtOpts = { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false, colorSpace: THREE.NoColorSpace };
const PASSTHROUGH_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const EASU_FRAG = `uniform sampler2D tDiffuse; uniform vec2 uSrcSize; uniform vec2 uDstSize; varying vec2 vUv;
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
float lanczos(float x){
  x = abs(x);
  if (x < 0.0001) return 1.0;
  if (x >= 2.0) return 0.0;
  float p = 3.14159265 * x;
  return sin(p) / p * sin(p * 0.5) / (p * 0.5);
}
vec3 tapAt(vec2 center){
  vec2 uv = clamp(center / uSrcSize, 0.5 / uSrcSize, 1.0 - 0.5 / uSrcSize);
  return texture2D(tDiffuse, uv).rgb;
}
void accum(inout vec3 acc, inout float wsum, vec3 c, vec2 tap, vec2 p, vec2 edge, vec2 dir, float alongR, float acrossR){
  vec2 d = tap - p;
  float w = clamp(lanczos(dot(d, edge) / alongR) * lanczos(dot(d, dir) / acrossR), -0.08, 1.0);
  acc += c * w; wsum += w;
}
void main(){
  vec2 p = vUv * uSrcSize;
  vec2 o = floor(p) - vec2(1.0);
  vec3 t0 = tapAt(o + vec2(0.5, 0.5));
  vec3 t1 = tapAt(o + vec2(1.5, 0.5));
  vec3 t2 = tapAt(o + vec2(2.5, 0.5));
  vec3 t3 = tapAt(o + vec2(3.5, 0.5));
  vec3 t4 = tapAt(o + vec2(0.5, 1.5));
  vec3 t5 = tapAt(o + vec2(1.5, 1.5));
  vec3 t6 = tapAt(o + vec2(2.5, 1.5));
  vec3 t7 = tapAt(o + vec2(3.5, 1.5));
  vec3 t8 = tapAt(o + vec2(0.5, 2.5));
  vec3 t9 = tapAt(o + vec2(1.5, 2.5));
  vec3 t10 = tapAt(o + vec2(2.5, 2.5));
  vec3 t11 = tapAt(o + vec2(3.5, 2.5));
  float l5 = luma(t5), l6 = luma(t6), l9 = luma(t9), l10 = luma(t10);
  vec2 g = vec2((l6 + l10) - (l5 + l9), (l9 + l10) - (l5 + l6));
  float gl = length(g);
  vec2 dir = gl > 0.0001 ? g / gl : vec2(1.0, 0.0);
  vec2 edge = vec2(-dir.y, dir.x);
  float stretch = clamp(gl * 6.0, 0.0, 1.0);
  float alongR = mix(1.05, 1.55, stretch);
  float acrossR = mix(1.05, 0.62, stretch);
  vec3 acc = vec3(0.0); float wsum = 0.0;
  accum(acc, wsum, t0, o + vec2(0.5, 0.5), p, edge, dir, alongR, acrossR);
  accum(acc, wsum, t1, o + vec2(1.5, 0.5), p, edge, dir, alongR, acrossR);
  accum(acc, wsum, t2, o + vec2(2.5, 0.5), p, edge, dir, alongR, acrossR);
  accum(acc, wsum, t3, o + vec2(3.5, 0.5), p, edge, dir, alongR, acrossR);
  accum(acc, wsum, t4, o + vec2(0.5, 1.5), p, edge, dir, alongR, acrossR);
  accum(acc, wsum, t5, o + vec2(1.5, 1.5), p, edge, dir, alongR, acrossR);
  accum(acc, wsum, t6, o + vec2(2.5, 1.5), p, edge, dir, alongR, acrossR);
  accum(acc, wsum, t7, o + vec2(3.5, 1.5), p, edge, dir, alongR, acrossR);
  accum(acc, wsum, t8, o + vec2(0.5, 2.5), p, edge, dir, alongR, acrossR);
  accum(acc, wsum, t9, o + vec2(1.5, 2.5), p, edge, dir, alongR, acrossR);
  accum(acc, wsum, t10, o + vec2(2.5, 2.5), p, edge, dir, alongR, acrossR);
  accum(acc, wsum, t11, o + vec2(3.5, 2.5), p, edge, dir, alongR, acrossR);
  vec3 col = acc / max(wsum, 0.0001);
  vec3 lo = min(min(t5, t6), min(t9, t10));
  vec3 hi = max(max(t5, t6), max(t9, t10));
  gl_FragColor = vec4(clamp(col, lo, hi), 1.0);
}`;
const RCAS_FRAG = `uniform sampler2D tDiffuse; uniform vec2 uTexel; uniform float uSharp; varying vec2 vUv;
void main(){
  vec3 a = texture2D(tDiffuse, vUv + vec2(0.0, -uTexel.y)).rgb;
  vec3 b = texture2D(tDiffuse, vUv + vec2(-uTexel.x, 0.0)).rgb;
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  vec3 d = texture2D(tDiffuse, vUv + vec2(uTexel.x, 0.0)).rgb;
  vec3 e = texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y)).rgb;
  vec3 mn = min(c, min(min(a, b), min(d, e)));
  vec3 mx = max(c, max(max(a, b), max(d, e)));
  vec3 blur = (a + b + d + e) * 0.25;
  gl_FragColor = vec4(clamp(c + (c - blur) * uSharp, mn, mx), 1.0);
}`;

function makeMat(fragment: string, uniforms: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    uniforms, vertexShader: PASSTHROUGH_VERT, fragmentShader: fragment,
    depthTest: false, depthWrite: false,
  });
}
function drawMat(renderer: THREE.WebGLRenderer, mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
  const prev = renderer.autoClear;
  renderer.autoClear = false;
  renderer.setRenderTarget(target);
  if (target) renderer.clear(true, false, false);
  fsQuad.material = mat;
  fsQuad.render(renderer);
  renderer.autoClear = prev;
}

class FsrPass extends Pass {
  sw = 1; sh = 1; nw = 1; nh = 1; scale = 1;
  bloom: UnrealBloomPass | null = null;
  easuTarget = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  rcasTarget = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  outTarget = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  easu = makeMat(EASU_FRAG, {
    tDiffuse: { value: null },
    uSrcSize: { value: new THREE.Vector2(1, 1) },
    uDstSize: { value: new THREE.Vector2(1, 1) },
  });
  rcas = makeMat(RCAS_FRAG, {
    tDiffuse: { value: null },
    uTexel: { value: new THREE.Vector2(1, 1) },
    uSharp: { value: 0.16 },
  });
  color: THREE.Texture | null = null;
  constructor() { super(); this.needsSwap = false; this.clear = false; }
  setView(sw: number, sh: number, nw: number, nh: number, scale: number) {
    this.sw = sw; this.sh = sh; this.nw = nw; this.nh = nh; this.scale = scale;
    this.easuTarget.setSize(nw, nh);
    this.rcasTarget.setSize(nw, nh);
    this.outTarget.setSize(nw, nh);
  }
  render(renderer: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget, dt?: number, mask?: boolean) {
    if (this.bloom && this.bloom.enabled) {
      this.bloom.renderToScreen = false;
      this.bloom.render(renderer, write, read, dt ?? 0, !!mask);
    }
    const src = read.texture;
    const native = this.scale >= 0.999;
    if (native) {
      this.rcas.uniforms.tDiffuse.value = src;
      this.rcas.uniforms.uTexel.value.set(1 / this.nw, 1 / this.nh);
      this.rcas.uniforms.uSharp.value = 0.16;
      drawMat(renderer, this.rcas, this.rcasTarget);
    } else {
      this.easu.uniforms.tDiffuse.value = src;
      this.easu.uniforms.uSrcSize.value.set(this.sw, this.sh);
      this.easu.uniforms.uDstSize.value.set(this.nw, this.nh);
      drawMat(renderer, this.easu, this.easuTarget);
      this.rcas.uniforms.tDiffuse.value = this.easuTarget.texture;
      this.rcas.uniforms.uTexel.value.set(1 / this.nw, 1 / this.nh);
      this.rcas.uniforms.uSharp.value = 0.32;
      drawMat(renderer, this.rcas, this.rcasTarget);
    }
    this.color = this.rcasTarget.texture;
  }
}

/** Scaled scene buffers, native canvas. Call on resize and when the upscale option changes. */
export function layoutPost(cssW: number, cssH: number, pr: number) {
  view = { w: Math.max(1, cssW), h: Math.max(1, cssH), pr: Math.max(0.1, pr) };
  const nw = Math.max(1, Math.round(view.w * view.pr));
  const nh = Math.max(1, Math.round(view.h * view.pr));
  const scale = scaleOf(readRes());
  const sw = Math.max(1, Math.round(nw * scale));
  const sh = Math.max(1, Math.round(nh * scale));
  if (composerRef) {
    composerRef.setPixelRatio(1);
    composerRef.setSize(sw, sh);
  }
  // AO is a soft screen-space darkening. Half resolution reads the same and skips three quarter of that pass.
  if (gtaoPass) gtaoPass.setSize(Math.max(1, Math.round(sw / 2)), Math.max(1, Math.round(sh / 2)));
  fsrRef?.setView(sw, sh, nw, nh, scale);
  if (bloomRef) bloomRef.setSize(sw, sh);
}

function skipAo(object: THREE.Object3D) {
  const u = object.userData;
  if (u?.noAO || u?.objOutline || u?.xray || object.name === 'obj-outline') return true;
  const tagged = object as THREE.Object3D & { isTransformControlsPlane?: boolean; isTransformControlsRoot?: boolean; isTransformControlsGizmo?: boolean };
  if (tagged.isTransformControlsPlane || tagged.isTransformControlsRoot || tagged.isTransformControlsGizmo) return true;
  const o = object as THREE.Object3D & { isPoints?: boolean; isLine?: boolean; isLine2?: boolean; isSprite?: boolean; material?: THREE.Material | THREE.Material[] };
  if (o.isPoints || o.isLine || o.isLine2 || o.isSprite) return true;
  const mat = o.material;
  if (!mat) return false;
  const list = Array.isArray(mat) ? mat : [mat];
  // material.visible is ignored once the AO pass overrides the material, so a
  // hidden helper (the editor's 100 km drag plane) would draw as a black slab.
  return list.some((m) => !!m && (m.visible === false || m.alphaTest > 0 || (m.transparent && m.depthWrite === false)));
}

/** AO darkens RGB only. Alpha stays 1 so SMAA and the upscale never see a hole. */
function lockAoAlpha(gtao: GTAOPass) {
  const blend = gtao.blendMaterial;
  blend.fragmentShader = `
    uniform float intensity;
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      gl_FragColor = vec4(mix(vec3(1.0), texel.rgb, intensity), 1.0);
    }`;
  blend.blendSrcAlpha = THREE.OneFactor;
  blend.blendDstAlpha = THREE.ZeroFactor;
  blend.needsUpdate = true;
}

export function makeComposer(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  const draw = new THREE.Vector2();
  renderer.getDrawingBufferSize(draw);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, Math.max(1, Math.round(draw.x)), Math.max(1, Math.round(draw.y)));
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.updateGtaoMaterial({ radius: 0.42, distanceExponent: 1.8, thickness: 1, scale: 1, samples: 12 });
  gtao.blendIntensity = 0.55;
  lockAoAlpha(gtao);
  const pass = gtao as GTAOPass & { _visibilityCache: THREE.Object3D[]; _overrideVisibility: () => void; scene: THREE.Scene };
  // Hidden only while the normal/depth buffer is drawn. GTAOPass restores them before the AO is composited.
  // The skip list is the same meshes every frame (snow points, foliage cards, helpers). Rescan a few times a second, not 60.
  const aoSkip: THREE.Object3D[] = [];
  let aoChildren = -1;
  let aoTick = 0;
  pass._overrideVisibility = function () {
    const scene = this.scene;
    const n = scene.children.length;
    if (n !== aoChildren || aoTick >= 90) {
      aoTick = 0;
      aoChildren = n;
      aoSkip.length = 0;
      scene.traverse((object) => { if (skipAo(object)) aoSkip.push(object); });
    } else aoTick++;
    const cache = this._visibilityCache;
    for (let i = 0; i < aoSkip.length; i++) {
      const object = aoSkip[i];
      if (!object.visible || !object.parent) continue;
      object.visible = false;
      cache.push(object);
    }
  };
  composer.addPass(gtao);
  gtaoPass = gtao;
  applyAo(readAo(), false);
  composer.addPass(new SMAAPass());
  const fsr = new FsrPass();
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.45, 0.55, 2.2);
  fsr.bloom = bloom;
  composer.addPass(fsr);
  const output = new OutputPass();
  composer.addPass(output);
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);
  const origOut = output.render.bind(output);
  output.render = function (renderer, writeBuffer, readBuffer, deltaTime, maskActive) {
    const read = fsr.color ? { texture: fsr.color } as typeof readBuffer : readBuffer;
    const toScreen = this.renderToScreen;
    this.renderToScreen = false;
    origOut(renderer, fsr.outTarget, read, deltaTime, maskActive);
    this.renderToScreen = toScreen;
  };
  const origGrade = grade.render.bind(grade);
  grade.render = function (renderer, writeBuffer, readBuffer, deltaTime, maskActive) {
    const read = { texture: fsr.outTarget.texture } as typeof readBuffer;
    origGrade(renderer, writeBuffer, read, deltaTime, maskActive);
  };
  composerRef = composer;
  bloomRef = bloom;
  fsrRef = fsr;
  const sz = new THREE.Vector2();
  renderer.getSize(sz);
  layoutPost(sz.x, sz.y, renderer.getPixelRatio());
  return { composer, bloom, grade, gtao };
}
export { softDot };
