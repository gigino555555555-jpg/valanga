// Round minimap (above the objectives, bottom-left) and full valley map (M).
// Both are turned like the isometric camera: what is up on the screen is up on the map,
// and the player stays in the centre of the small one.
import { G, STAMINA_MAX } from './state';
import * as THREE from 'three';
import { axePoint } from './worldaxe';
import { isHudEditing, applyHudLayout, hudMapZoom } from './hudlayout';
import { survivalPhase } from './objectives';
import { heightAt, onRiver, POI, PLAY, HUTS, roadAt, waterDepth } from './terrain';
import { trees, buildings, pathDist } from './world';
import { fires } from './entities';
import { car } from './vehicle';
import { raiders } from './actors';

let EXT = 300, SZ = 768, MPP = (EXT * 2) / SZ; // world metres per map pixel (set from the valley size)
let world: HTMLCanvasElement;
let mini: HTMLCanvasElement, mctx: CanvasRenderingContext2D;
let big: HTMLDivElement, bctx: CanvasRenderingContext2D, bigOn = false;
let ringEl: SVGSVGElement | null = null;
export function mapOpen() { return bigOn; }
const R2 = Math.SQRT1_2;

function paintWorld() {
  EXT = PLAY + 50; SZ = PLAY > 400 ? 1280 : PLAY > 300 ? 1024 : 768; MPP = (EXT * 2) / SZ;
  world = document.createElement('canvas');
  world.width = world.height = SZ;
  const g = world.getContext('2d')!;
  const img = g.createImageData(SZ, SZ);
  const d = img.data;
  for (let j = 0; j < SZ; j++)
    for (let i = 0; i < SZ; i++) {
      const x = -EXT + (i + 0.5) * MPP, z = -EXT + (j + 0.5) * MPP;
      const h = heightAt(x, z);
      const hx = heightAt(x + MPP, z) - h, hz = heightAt(x, z + MPP) - h;
      // hill shading, light from the upper-left of the screen
      const shade = Math.max(0.45, Math.min(1.15, 0.92 + (hx + hz) * 0.9 / MPP * 0.35));
      const slope = Math.hypot(hx, hz) / MPP;
      const rk = Math.min(1, Math.max(0, (slope - 0.45) * 2.2)) * 0.8;
      let r = 222, gg = 230, b = 240;
      r = r * (1 - rk) + 120 * rk; gg = gg * (1 - rk) + 128 * rk; b = b * (1 - rk) + 140 * rk;
      const rd = roadAt(x, z)[0];
      if (onRiver(x, z)) { r = 150; gg = 192; b = 214; }
      else if (waterDepth(x, z) > 0.05) { r = 70; gg = 130; b = 140; }
      else if (rd > 0.35) { r = 112; gg = 100; b = 88; }
      else if (pathDist(x, z) < 1.4 && Math.hypot(x, z) < PLAY) { r *= 0.86; gg *= 0.86; b *= 0.88; }
      const out = Math.hypot(x, z) > PLAY ? 0.72 : 1;
      const k = (j * SZ + i) * 4;
      d[k] = r * shade * out; d[k + 1] = gg * shade * out; d[k + 2] = b * shade * out; d[k + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  // forest
  g.fillStyle = 'rgba(38,58,58,0.55)';
  for (const t of trees) {
    if (!t.alive) continue;
    g.beginPath(); g.arc((t.x + EXT) / MPP, (t.z + EXT) / MPP, 1.6, 0, Math.PI * 2); g.fill();
  }
  // buildings
  g.fillStyle = '#4a3a2c';
  for (const b of buildings) {
    if (b.name === 'cave') continue;
    g.fillRect((b.minX + EXT) / MPP, (b.minZ + EXT) / MPP, Math.max(2, (b.maxX - b.minX) / MPP), Math.max(2, (b.maxZ - b.minZ) / MPP));
  }
}

const ICONS: { x: number; z: number; ic: string; label: string }[] = [];
function setupIcons() {
  ICONS.push({ ...POI.cabin, ic: '🏠', label: 'Baita' }, { ...POI.shack, ic: '🏚️', label: 'Capanno del cacciatore' },
    { ...POI.mine, ic: '⛏️', label: 'Miniera' }, { ...POI.cave, ic: '🕳️', label: 'Grotta' }, { ...POI.camp, ic: '⛺', label: 'Campo dei predoni' });
  for (const h of HUTS) ICONS.push({ x: h.x, z: h.z, ic: '🛖', label: 'Baracca' });
}

/** world offset (dx, dz) -> screen offset, turned like the camera (camera looks toward -x,-z) */
function toScreen(dx: number, dz: number, s: number) { return [(dx - dz) * R2 * s, (dx + dz) * R2 * s]; }

function drawMap(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, px: number, pz: number) {
  // canvas pixel (u, v) -> world (u*MPP-EXT, v*MPP-EXT) -> relative to (px, pz) -> turned and scaled
  const k = MPP * R2 * s;
  const ox = -EXT - px, oz = -EXT - pz;
  ctx.setTransform(k, k, -k, k, cx + (ox - oz) * R2 * s, cy + (ox + oz) * R2 * s);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(world, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
function drawIcons(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, px: number, pz: number, rad: number, labels: boolean) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const put = (x: number, z: number, f: (sx: number, sy: number) => void) => {
    const [sx, sy] = toScreen(x - px, z - pz, s);
    if (sx * sx + sy * sy > rad * rad) return;
    f(cx + sx, cy + sy);
  };
  ctx.font = labels ? '18px sans-serif' : '13px sans-serif';
  for (const ic of ICONS) put(ic.x, ic.z, (x, y) => {
    ctx.fillText(ic.ic, x, y);
    if (labels) { ctx.font = '11px sans-serif'; ctx.fillStyle = 'rgba(10,14,20,.85)'; ctx.fillText(ic.label, x, y + 15); ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif'; }
  });
  for (const f of fires) if (f.fuel > 0) put(f.pos.x, f.pos.z, (x, y) => { ctx.fillStyle = '#ffa040'; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill(); });
  put(car.pos.x, car.pos.z, (x, y) => { ctx.font = labels ? '16px sans-serif' : '12px sans-serif'; ctx.fillText('🚙', x, y); });
}
function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, size: number) {
  const [fx, fy] = toScreen(Math.sin(h), Math.cos(h), 1);
  const a = Math.atan2(fy, fx);
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = '#ffd84a'; ctx.strokeStyle = '#1a1206'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(size, 0); ctx.lineTo(-size * 0.7, size * 0.65); ctx.lineTo(-size * 0.35, 0); ctx.lineTo(-size * 0.7, -size * 0.65); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
}
function markObjective(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, px: number, pz: number, rad: number) {
  const phase = survivalPhase();
  let xw = 0, zw = 0, icon = '';
  if (phase === 'FIND_AXE') {
    const a = axePoint(); if (!a) return;
    xw = a.x; zw = a.z; icon = '🪓';
  } else if (phase === 'INSPECT_VEHICLE') {
    xw = car.pos.x; zw = car.pos.z; icon = '🚙';
  } else return;
  let [sx, sy] = toScreen(xw - px, zw - pz, s);
  const d = Math.hypot(sx, sy);
  const edge = d > rad - 16;
  if (edge && d > 0.001) { sx = sx / d * (rad - 16); sy = sy / d * (rad - 16); }
  const x = cx + sx, y = cy + sy;
  const pulse = 0.55 + Math.sin(G.t * 5) * 0.45;
  ctx.save();
  ctx.strokeStyle = `rgba(255, 196, 60, ${0.45 + pulse * 0.5})`;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 9 + pulse * 3, 0, Math.PI * 2); ctx.stroke();
  ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(icon, x, y);
  if (edge) {
    const ang = Math.atan2(sy, sx);
    ctx.fillStyle = '#ffc43c';
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * 14, y + Math.sin(ang) * 14);
    ctx.lineTo(x + Math.cos(ang + 2.4) * 7, y + Math.sin(ang + 2.4) * 7);
    ctx.lineTo(x + Math.cos(ang - 2.4) * 7, y + Math.sin(ang - 2.4) * 7);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function north(ctx: CanvasRenderingContext2D, cx: number, cy: number, rad: number) {
  const [nx, ny] = toScreen(0, -1, 1);
  const x = cx + nx * (rad - 11), y = cy + ny * (rad - 11);
  ctx.fillStyle = 'rgba(10,14,20,.75)'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8eef5'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('N', x, y + 0.5);
}

function drawCones(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, px: number, pz: number, rad: number) {
  for (const r of raiders) {
    if (!r || r.dead || r.stormHide) continue;
    const rifle = r.weapon === 'rifle';
    const half = (rifle ? 48 : 44) * Math.PI / 180;
    const reach = rifle ? 21 : 12;
    const [sx, sy] = toScreen(r.pos.x - px, r.pos.z - pz, s);
    const far = rad + reach * s + 8;
    if (sx * sx + sy * sy > far * far) continue;
    const h = r.headYaw ?? r.heading ?? 0;
    const [fx, fy] = toScreen(Math.sin(h), Math.cos(h), 1);
    const ang = Math.atan2(fy, fx);
    const ox = cx + sx, oy = cy + sy, len = reach * s;
    const alert = r.alert ?? 0;
    const col = alert >= 2 ? [220, 42, 36] : alert === 1 ? [240, 196, 48] : [56, 206, 170];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.arc(ox, oy, len, ang - half, ang + half);
    ctx.closePath();
    ctx.clip();
    const g = ctx.createRadialGradient(ox, oy, len * 0.04, ox, oy, len);
    g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},0.10)`);
    g.addColorStop(0.62, `rgba(${col[0]},${col[1]},${col[2]},0.40)`);
    g.addColorStop(0.9, `rgba(${col[0]},${col[1]},${col[2]},0.24)`);
    g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(ox - len - 1, oy - len - 1, len * 2 + 2, len * 2 + 2);
    ctx.restore();
    ctx.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},0.9)`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(ang - half) * len, oy + Math.sin(ang - half) * len);
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(ang + half) * len, oy + Math.sin(ang + half) * len);
    ctx.stroke();
    const dot = rad * 0.46;
    if (sx * sx + sy * sy > dot * dot) continue;
    ctx.fillStyle = '#e23b3b';
    ctx.beginPath();
    ctx.arc(ox, oy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}
export function repaintMinimap() { if (world) paintWorld(); }
export function initMinimap() {
  paintWorld();
  setupIcons();
  const wrap = document.createElement('div');
  wrap.className = 'minimap';
  mini = document.createElement('canvas');
  mini.width = mini.height = 200;
  const ring = vitalRing();
  wrap.appendChild(mini);
  const hint = document.createElement('div'); hint.className = 'mm-hint'; hint.textContent = 'M - mappa';
  wrap.appendChild(hint);
  const ui = document.getElementById('ui') ?? document.body;
  ui.appendChild(ring);
  ui.appendChild(wrap);
  mctx = mini.getContext('2d')!;
  big = document.createElement('div');
  big.className = 'bigmap';
  const bc = document.createElement('canvas'); bc.width = bc.height = 720;
  big.innerHTML = '<div class="bm-title">LA VALLE <span>M o Esc per chiudere</span></div>';
  big.appendChild(bc);
  document.body.appendChild(big);
  bctx = bc.getContext('2d')!;
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && !e.repeat) {
      if (G.mode === 'title') return;
      bigOn = !bigOn; big.classList.toggle('on', bigOn);
    }
    else if (e.code === 'Escape' && bigOn) { bigOn = false; big.classList.remove('on'); }
  });
  big.addEventListener('pointerdown', () => { bigOn = false; big.classList.remove('on'); });
  applyHudLayout();
}

const VITALS: { id: string; a0: number; a1: number; from: string; to: string }[] = [
  { id: 'hp', a0: -126, a1: -64, from: '#dc2626', to: '#f87171' },
  { id: 'food', a0: -54, a1: 8, from: '#d97706', to: '#facc15' },
  { id: 'water', a0: 18, a1: 80, from: '#2563eb', to: '#38bdf8' },
  { id: 'sta', a0: 90, a1: 152, from: '#cbd5e1', to: '#ffffff' },
  { id: 'warm', a0: 162, a1: 224, from: '#0284c7', to: '#7dd3fc' },
];
const RING_R = 108;

function polar(deg: number, r: number) {
  const a = deg * Math.PI / 180;
  return [+(r * Math.cos(a)).toFixed(2), +(r * Math.sin(a)).toFixed(2)] as const;
}
function arcD(a0: number, a1: number, r: number) {
  const [x0, y0] = polar(a0, r);
  const [x1, y1] = polar(a1, r);
  return `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}`;
}

const VITAL_ICONS: Record<string, string> = {
  hp: `<path d="M7 12.5C7 12.5 1.15 8.15 1.15 4.7 1.15 2.55 2.85 1.25 4.55 1.25c1.05 0 1.95.5 2.45 1.35.5-.85 1.4-1.35 2.45-1.35 1.7 0 3.4 1.3 3.4 3.45C12.85 8.15 7 12.5 7 12.5z" fill="#f87171"/>`,
  food: `<ellipse cx="6.1" cy="8.6" rx="4.15" ry="3" transform="rotate(-36 6.1 8.6)" fill="#facc15"/><path d="M8.15 6.15 11.15 3.35" stroke="#fde68a" stroke-width="1.7" stroke-linecap="round"/><circle cx="11.7" cy="2.85" r="1.55" fill="#fde68a"/><circle cx="12.55" cy="1.7" r="0.95" fill="#fff7d6"/>`,
  water: `<path d="M7 1.05C7 1.05 1.7 6.35 1.7 9.25 1.7 12.15 4.05 13.7 7 13.7s5.3-1.55 5.3-4.45C12.3 6.35 7 1.05 7 1.05z" fill="#38bdf8"/><path d="M5.15 8.7c-.65.75-.7 1.55-.25 2.15" stroke="#e0f2fe" stroke-width="1" stroke-linecap="round" fill="none"/>`,
  sta: `<path d="M8.35.7 2.85 7.7h3.55L5.15 13.3 11.7 5.65H8z" fill="#ffffff"/>`,
  warm: `<rect x="5.55" y="1.15" width="2.9" height="8.15" rx="1.45" fill="#082f49" stroke="#7dd3fc" stroke-width="1"/><circle cx="7" cy="11.15" r="2.45" fill="#0284c7" stroke="#7dd3fc" stroke-width="1"/><rect x="6.55" y="4.7" width="0.9" height="4.7" rx="0.45" fill="#e0f2fe"/>`,
};

function vitalRing() {
  const grads = VITALS.map((v) => {
    const [x0, y0] = polar(v.a0, RING_R);
    const [x1, y1] = polar(v.a1, RING_R);
    return `<linearGradient id="vg-${v.id}" gradientUnits="userSpaceOnUse" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"><stop offset="0" stop-color="${v.from}"/><stop offset="1" stop-color="${v.to}"/></linearGradient>`;
  }).join('');
  const tracks = VITALS.map((v) => {
    const d = arcD(v.a0, v.a1, RING_R);
    const mid = (v.a0 + v.a1) * 0.5;
    const [mx, my] = polar(mid, RING_R);
    const [ix, iy] = polar(mid, RING_R + 14);
    return `<g class="vit-slot" data-slot="${v.id}" data-mx="${mx}" data-my="${my}" data-ix="${ix}" data-iy="${iy}"><path d="${d}" class="vit-hit"/><g filter="url(#mm-frame-sh)"><path d="${d}" class="mm-rim"/><path d="${d}" class="mm-frame"/></g><path d="${d}" class="vit-glow" data-vit="${v.id}" stroke="url(#vg-${v.id})" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/><path d="${d}" class="vit" data-vit="${v.id}" stroke="url(#vg-${v.id})" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/><g class="mm-ico" data-ico="${v.id}" filter="url(#mm-ico-sh)" transform="translate(${ix} ${iy})">${VITAL_ICONS[v.id]}</g></g>`;
  }).join('');
  const svgHost = document.createElement('div');
  svgHost.innerHTML = `<svg class="mm-ring" viewBox="-150 -150 300 300" aria-hidden="true"><defs>${grads}<filter id="mm-ico-sh" x="-80%" y="-80%" width="260%" height="260%"><feDropShadow dx="0" dy="1" stdDeviation="1.1" flood-color="#000" flood-opacity="0.9"/></filter><filter id="mm-frame-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.4" flood-color="#000" flood-opacity="0.55"/></filter></defs><circle class="ring-grip" cx="0" cy="0" r="96"/>${tracks}</svg>`;
  ringEl = svgHost.firstElementChild as SVGSVGElement;
  return ringEl;
}

const vitEls = new Map<string, SVGPathElement[]>();
/** 0..100 fills. Below 20 the arc pulses. Hidden with the minimap outside play. */
export function updateVitalRing(s: { hp: number; warmth: number; stamina: number; food: number; water: number }) {
  const vals: Record<string, number> = { hp: s.hp, food: s.food, water: s.water, sta: s.stamina * (100 / STAMINA_MAX), warm: s.warmth };
  if (!vitEls.size && ringEl) {
    for (const id in vals) vitEls.set(id, [...ringEl.querySelectorAll<SVGPathElement>(`[data-vit="${id}"]`)]);
  }
  for (const id in vals) {
    const v = Math.max(0, Math.min(100, vals[id]));
    const list = vitEls.get(id) ?? document.querySelectorAll<SVGPathElement>(`.mm-ring [data-vit="${id}"]`);
    list.forEach((el) => {
      el.style.strokeDashoffset = String(100 - v);
      el.classList.toggle('empty', v < 0.5);
      el.classList.toggle('low', v < 20 && v >= 0.5);
    });
  }
}

let tick = 0;
let bigWas = false;
const _threat = new THREE.Vector3();
let threatHost: HTMLDivElement | null = null;
const threatEls: HTMLDivElement[] = [];
function paintThreats(px: number, pz: number, show: boolean) {
  if (!threatHost) {
    threatHost = document.createElement('div');
    threatHost.className = 'threats';
    (document.getElementById('ui') ?? document.body).appendChild(threatHost);
  }
  const cam = G.camera;
  const canvas = G.renderer?.domElement;
  if (!show || !cam || !canvas || G.mode !== 'play') {
    threatHost.style.display = 'none';
    return;
  }
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (w < 8 || h < 8) { threatHost.style.display = 'none'; return; }
  const near: { d: number; ang: number }[] = [];
  for (const r of raiders) {
    if (!r || r.dead || r.stormHide || r.obj?.visible === false) continue;
    const d = Math.hypot(r.pos.x - px, r.pos.z - pz);
    if (d > 40 || d < 0.4) continue;
    _threat.set(r.pos.x, (r.pos.y || 0) + 1.45, r.pos.z).project(cam);
    const behind = _threat.z > 1;
    let x = _threat.x, y = -_threat.y;
    if (behind) { x = -x; y = -y; }
    const on = !behind && _threat.x > -0.9 && _threat.x < 0.9 && _threat.y > -0.86 && _threat.y < 0.86;
    if (on) continue;
    const ang = Math.atan2(y, x);
    near.push({ d, ang });
  }
  near.sort((a, b) => a.d - b.d);
  if (near.length > 6) near.length = 6;
  threatHost.style.display = near.length ? 'block' : 'none';
  const rx = w * 0.5 - 30, ry = h * 0.5 - 30;
  for (let i = 0; i < near.length; i++) {
    let el = threatEls[i];
    if (!el) {
      el = document.createElement('div');
      el.className = 'threat';
      el.innerHTML = '<i></i>';
      threatHost.appendChild(el);
      threatEls.push(el);
    }
    const cos = Math.cos(near[i].ang), sin = Math.sin(near[i].ang);
    const t = 1 / Math.sqrt((cos * cos) / (rx * rx) + (sin * sin) / (ry * ry));
    const x = w * 0.5 + cos * t, y = h * 0.5 + sin * t;
    const hot = Math.max(0.5, Math.min(1, (40 - near[i].d) / 26));
    const pulse = 0.78 + Math.sin(G.t * 5 + near[i].d) * 0.22;
    el.style.display = 'block';
    el.style.opacity = (hot * pulse).toFixed(2);
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(near[i].ang * 180 / Math.PI).toFixed(1)}deg)`;
  }
  for (let i = near.length; i < threatEls.length; i++) threatEls[i].style.display = 'none';
}
export function updateMinimap(px: number, pz: number, heading: number, show: boolean) {
  if (!mini) return;
  const wrap = mini.parentElement as HTMLElement;
  const editing = isHudEditing();
  const vis = show || editing;
  const disp = vis ? 'block' : 'none';
  if (wrap.style.display !== disp) wrap.style.display = disp;
  if (ringEl && ringEl.style.display !== disp) ringEl.style.display = disp;
  if (!show && !editing) { paintThreats(px, pz, false); return; }
  const paint = (tick++ & 1) === 0;
  if (paint) {
    const W = 200, c = W / 2, rad = W / 2 - 4, s = rad / (62 / hudMapZoom());
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, W, W);
    mctx.save();
    mctx.beginPath(); mctx.arc(c, c, rad, 0, Math.PI * 2); mctx.clip();
    mctx.fillStyle = '#9aa6b2'; mctx.fillRect(0, 0, W, W);
    drawMap(mctx, c, c, s, px, pz);
    drawIcons(mctx, c, c, s, px, pz, rad - 6, false);
    drawCones(mctx, c, c, s, px, pz, rad - 6);
    markObjective(mctx, c, c, s, px, pz, rad - 6);
    mctx.restore();
    arrow(mctx, c, c, heading, 9);
    north(mctx, c, c, rad);
  }
  const opened = bigOn && !bigWas;
  bigWas = bigOn;
  if (bigOn && (paint || opened)) {
    const W = 720, c = W / 2, s = (W / 2 - 20) / (PLAY + 40);
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.clearRect(0, 0, W, W);
    bctx.save();
    bctx.beginPath(); bctx.arc(c, c, W / 2 - 4, 0, Math.PI * 2); bctx.clip();
    bctx.fillStyle = '#7d8996'; bctx.fillRect(0, 0, W, W);
    drawMap(bctx, c, c, s, 0, 0);
    bctx.fillStyle = '#fff';
    drawIcons(bctx, c, c, s, 0, 0, W / 2, true);
    markObjective(bctx, c, c, s, 0, 0, W / 2 - 8);
    bctx.restore();
    const [sx, sy] = toScreen(px, pz, s);
    arrow(bctx, c + sx, c + sy, heading, 11);
    north(bctx, c, c, W / 2 - 4);
  }
  paintThreats(px, pz, show && !bigOn && !G.uiOpen && !editing);
}
