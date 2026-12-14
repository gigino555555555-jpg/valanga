// World bars: one HUD layer, moved on the GPU. Health stays on the entity; the bar only shows after a hit.
import * as THREE from 'three';
import { G } from './state';
import { P, downed, worldChannel } from './player';
import { trees } from './world';
import { fires, logs } from './entities';
import { animals, raiders, ACFG } from './actors';
import { heightAt } from './terrain';
import { cookView } from './cook';

interface Item {
  key: string;
  x: number; y: number; z: number;
  k: number;
  kind: string;
  label: string;
  wide: boolean;
  show: 'show' | 'fade';
  dy?: number;
}
const _w = new THREE.Vector3();
const _box = new THREE.Box3();
let host: HTMLElement | null = null;
const els = new Map<string, HTMLElement>();
const ids = new WeakMap<object, string>();
let seq = 1;

const PREY: Record<string, string> = { deer: 'CERVO', rabbit: 'CONIGLIO' };
const HUNT: Record<string, string> = { wolf: 'LUPO', bear: 'ORSO', boar: 'CINGHIALE' };

function kid(o: object, prefix: string) {
  let k = ids.get(o);
  if (!k) { k = prefix + (++seq); ids.set(o, k); }
  return k;
}
/** show only right after a hit; the hp itself stays on the object */
function pulse(o: object, k: number, hold: number): 'show' | 'fade' | 'hide' {
  const at = (o as { barT?: number }).barT || 0;
  if (k <= 0.001 || at <= 0) return 'hide';
  const age = G.t - at;
  if (age < hold) return 'show';
  if (age < hold + 0.45) return 'fade';
  return 'hide';
}
function near(x: number, z: number, r: number) { return Math.hypot(x - P.pos.x, z - P.pos.z) < r; }
function headY(obj: THREE.Object3D, lift: number, fallback: number) {
  const ud = obj.userData as { barBone?: THREE.Object3D | null; barTop?: number };
  if (ud.barBone === undefined) {
    let bone: THREE.Object3D | null = null;
    obj.traverse((o) => {
      if (bone || !(o as THREE.Bone).isBone) return;
      const n = o.name.toLowerCase();
      if (n === 'head' || n.endsWith(':head') || n.endsWith('head')) bone = o;
    });
    ud.barBone = bone;
    if (!bone) {
      _box.setFromObject(obj);
      ud.barTop = Math.max(0.4, _box.max.y - obj.position.y);
    }
  }
  if (ud.barBone) {
    ud.barBone.getWorldPosition(_w);
    return _w.y + lift;
  }
  return obj.position.y + (ud.barTop || fallback) + lift;
}
function clock(sec: number) {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return `FALÒ • ${p(h)}H:${p(m)}M:${p(s)}S`;
}

function gather(out: Item[]) {
  for (const t of trees) {
    if (!t.alive || t.hp >= t.maxHp - 0.01 || !near(t.x, t.z, 22)) continue;
    const show = pulse(t, t.hp / t.maxHp, 4);
    if (show === 'hide') continue;
    const y = heightAt(t.x, t.z) + 1.05 + t.s * 1.55;
    out.push({ key: kid(t, 'pine'), x: t.x, y, z: t.z, k: t.hp / t.maxHp, kind: 'wood', label: t.kind === 'poplar' ? 'PIOPPO' : 'PINO', wide: false, show });
  }
  for (const d of downed) {
    if (d.hp <= 0 || !near(d.x, d.z, 22)) continue;
    const show = pulse(d, d.hp / 2, 4);
    if (show === 'hide') continue;
    const len = 5.2 * d.s;
    out.push({
      key: kid(d, 'down'),
      x: d.x + Math.sin(d.dir) * len * 0.4,
      y: heightAt(d.x, d.z) + 0.62,
      z: d.z + Math.cos(d.dir) * len * 0.4,
      k: d.hp / 2, kind: 'wood', label: 'TRONCO', wide: false, show,
    });
  }
  for (const l of logs) {
    if (l.state !== 'ground' || l.cuts <= 0 || !near(l.pos.x, l.pos.z, 22)) continue;
    const k = (2 - l.cuts) / 2;
    const show = pulse(l, k, 4);
    if (show === 'hide') continue;
    out.push({ key: kid(l, 'log'), x: l.pos.x, y: l.pos.y + 0.38, z: l.pos.z, k, kind: 'wood', label: 'LEGNA DA ARDERE', wide: false, show });
  }
  for (const f of fires) {
    if (f.raider || f.fuel <= 0 || f.pos.distanceTo(P.pos) > 8) continue;
    const sec = f.fuel * 3600;
    out.push({ key: kid(f, 'fire'), x: f.pos.x, y: f.pos.y + 1.35, z: f.pos.z, k: Math.min(1, sec / (4 * 3600)), kind: 'fire', label: clock(sec), wide: false, show: 'show' });
  }
  const meat = cookView();
  if (meat && Math.hypot(meat.x - P.pos.x, meat.z - P.pos.z) < 18) {
    const kind = meat.phase === 'ready' ? 'cookok' : meat.phase === 'flip' ? 'cookhot' : 'cook';
    out.push({ key: 'cookmeat', x: meat.x, y: meat.y, z: meat.z, k: meat.k, kind, label: meat.label, wide: false, show: 'show', dy: -34 });
  }
  const c = worldChannel();
  if (c) out.push({ key: 'crate', x: c.x, y: c.y, z: c.z, k: c.t / c.dur, kind: 'crate', label: 'APERTURA CASSA...', wide: false, show: 'show' });
  for (const a of animals) {
    if (a.dead || a.pos.distanceTo(P.pos) > 22) continue;
    const max = ACFG[a.type].hp;
    const k = Math.max(0, a.hp / max);
    if (k >= 0.999) continue;
    const show = pulse(a, k, 4.5);
    if (show === 'hide') continue;
    const prey = !!PREY[a.type];
    const label = PREY[a.type] || HUNT[a.type] || String(ACFG[a.type].name || a.type).toUpperCase();
    const lift = prey ? 0.35 : 0.4;
    out.push({
      key: kid(a, 'an'),
      x: a.pos.x, y: headY(a.obj, lift, 0.8 + ACFG[a.type].scale), z: a.pos.z,
      k, kind: prey ? 'prey' : 'foe', label, wide: a.type === 'bear', show,
    });
  }
  for (const r of raiders) {
    if (r.dead || r.pos.distanceTo(P.pos) > 22) continue;
    const k = Math.max(0, r.hp / (r.maxHp || 1));
    if (k >= 0.999) continue;
    const show = pulse(r, k, 4.5);
    if (show === 'hide') continue;
    out.push({ key: kid(r, 'rd'), x: r.pos.x, y: headY(r.obj, 0.4, 1.75), z: r.pos.z, k, kind: 'foe', label: 'NEMICO', wide: false, show });
  }
}

function elFor(key: string) {
  let el = els.get(key);
  if (el) return el;
  el = document.createElement('div');
  el.className = 'wbar';
  el.innerHTML = '<span class="cap"></span><div class="trk"><div class="ghost"></div><div class="fil"></div></div>';
  (el as HTMLElement & { gk: number; gw: number }).gk = 1;
  (el as HTMLElement & { gk: number; gw: number }).gw = 0;
  host!.appendChild(el);
  els.set(key, el);
  return el;
}

export function updateBars(dt = 0) {
  if (!host) {
    host = document.createElement('div');
    host.className = 'wbars';
    document.getElementById('ui')?.appendChild(host);
  }
  const list: Item[] = [];
  if (G.mode === 'play' && G.uiOpen !== 'pause' && P.obj) gather(list);
  const cam = G.camera, canvas = G.renderer?.domElement;
  const w = canvas?.clientWidth ?? 1, h = canvas?.clientHeight ?? 1;
  const live = new Set<string>();
  for (const it of list) {
    if (!cam) continue;
    if (Math.hypot(it.x - P.pos.x, it.z - P.pos.z) > 22) continue;
    _w.set(it.x, it.y, it.z).project(cam);
    if (_w.z > 1) continue;
    const el = elFor(it.key) as HTMLElement & { gk: number; gw: number };
    live.add(it.key);
    const x = (_w.x * 0.5 + 0.5) * w;
    const y = (-_w.y * 0.5 + 0.5) * h + (it.dy || 0);
    el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) translate(-50%,-100%)';
    el.className = 'wbar ' + it.kind + (it.wide ? ' wide' : '') + (it.show === 'fade' ? ' out' : ' on');
    const cap = el.firstElementChild as HTMLElement;
    if (cap.textContent !== it.label) cap.textContent = it.label;
    const fil = el.querySelector('.fil') as HTMLElement;
    const ghost = el.querySelector('.ghost') as HTMLElement;
    const pct = Math.max(0, Math.min(100, it.k * 100));
    fil.style.width = pct.toFixed(1) + '%';
    if (it.k < el.gk - 0.004) el.gw = Math.min(0.3, el.gw + dt);
    else { el.gk = it.k; el.gw = 0; }
    if (el.gw >= 0.3) el.gk += (it.k - el.gk) * Math.min(1, dt * 7);
    ghost.style.width = Math.max(pct, el.gk * 100).toFixed(1) + '%';
  }
  for (const [key, el] of els) {
    if (live.has(key)) continue;
    if (!el.classList.contains('out') && el.classList.contains('on')) el.className = 'wbar out';
  }
}
