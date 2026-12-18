// Round minimap (above the objectives, bottom-left) and full valley map (M).
// Both are turned like the isometric camera: what is up on the screen is up on the map,
// and the player stays in the centre of the small one.
import { G } from './state';
import { axePoint } from './worldaxe';
import { survivalPhase } from './objectives';
import { heightAt, onRiver, POI, PLAY, HUTS, roadAt, waterDepth } from './terrain';
import { trees, buildings, pathDist } from './world';
import { fires } from './entities';
import { car } from './vehicle';

let EXT = 300, SZ = 768, MPP = (EXT * 2) / SZ; // world metres per map pixel (set from the valley size)
let world: HTMLCanvasElement;
let mini: HTMLCanvasElement, mctx: CanvasRenderingContext2D;
let big: HTMLDivElement, bctx: CanvasRenderingContext2D, bigOn = false;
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

export function repaintMinimap() { if (world) paintWorld(); }
export function initMinimap() {
  paintWorld();
  setupIcons();
  const wrap = document.createElement('div');
  wrap.className = 'minimap';
  mini = document.createElement('canvas');
  mini.width = mini.height = 200;
  wrap.appendChild(mini);
  wrap.appendChild(vitalRing());
  const hint = document.createElement('div'); hint.className = 'mm-hint'; hint.textContent = 'M - mappa';
  wrap.appendChild(hint);
  (document.getElementById('ui') ?? document.body).appendChild(wrap);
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
}

const VITALS: { id: string; a0: number; a1: number; from: string; to: string }[] = [
  { id: 'hp', a0: -126, a1: -65, from: '#b91c1c', to: '#f87171' },
  { id: 'food', a0: -54, a1: 7, from: '#b45309', to: '#fde047' },
  { id: 'water', a0: 18, a1: 79, from: '#1d4ed8', to: '#60a5fa' },
  { id: 'sta', a0: 90, a1: 151, from: '#cbd5e1', to: '#ffffff' },
  { id: 'warm', a0: 162, a1: 223, from: '#0284c7', to: '#a5f3fc' },
];
const RING_R = 106;
const ICON_R = RING_R + 3.5 + 15;

function polar(deg: number, r: number) {
  const a = deg * Math.PI / 180;
  return [+(r * Math.cos(a)).toFixed(2), +(r * Math.sin(a)).toFixed(2)] as const;
}
function arcD(a0: number, a1: number, r: number) {
  const [x0, y0] = polar(a0, r);
  const [x1, y1] = polar(a1, r);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M${x0} ${y0}A${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
}

const VITAL_ICONS: Record<string, string> = {
  hp: `<path fill="url(#ig-hp)" d="M8 14.2C8 14.2 1.2 9.4 1.2 5.4 1.2 3.1 3.05 1.5 5.15 1.5c1.25 0 2.3.62 2.85 1.6.55-.98 1.6-1.6 2.85-1.6 2.1 0 3.95 1.6 3.95 3.9C14.8 9.4 8 14.2 8 14.2z"/>`,
  food: `<ellipse cx="6.3" cy="10.5" rx="4.55" ry="3.15" transform="rotate(-38 6.3 10.5)" fill="url(#ig-food)"/><path d="M8.7 7.15 12.35 3.35" stroke="#fffbeb" stroke-width="1.7" stroke-linecap="round"/><circle cx="13.15" cy="2.45" r="1.55" fill="#fffbeb"/><circle cx="13.85" cy="1.65" r=".72" fill="#fde68a"/>`,
  water: `<path fill="url(#ig-water)" d="M8 1.15C8 1.15 2.05 6.9 2.05 10.25 2.05 13.35 4.7 14.9 8 14.9s5.95-1.55 5.95-4.65C13.95 6.9 8 1.15 8 1.15z"/><path d="M5.55 9.15c-.7.85-.6 1.85.15 2.4" stroke="#e0f2fe" stroke-width="1.15" stroke-linecap="round" fill="none"/>`,
  sta: `<path fill="url(#ig-sta)" d="M9.55.7 3.05 8.55h4.15L5.85 15.3 13.35 6.55H8.95z"/>`,
  warm: `<rect x="6.15" y="1.05" width="3.3" height="9.1" rx="1.65" fill="#082f49" stroke="url(#ig-warm)" stroke-width="1.05"/><circle cx="7.8" cy="12.55" r="2.65" fill="url(#ig-warm)"/><rect x="7.25" y="5.15" width="1.1" height="5.35" rx=".55" fill="#ecfeff"/><path d="M10.15 3.15h1.7M10.15 5.35h1.15M10.15 7.55h1.7" stroke="#a5f3fc" stroke-width=".75" stroke-linecap="butt"/>`,
};

function vitalRing() {
  const grads = VITALS.map((v) => {
    const [x0, y0] = polar(v.a0, RING_R);
    const [x1, y1] = polar(v.a1, RING_R);
    return `<linearGradient id="vg-${v.id}" gradientUnits="userSpaceOnUse" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"><stop offset="0" stop-color="${v.from}"/><stop offset="1" stop-color="${v.to}"/></linearGradient>`;
  }).join('');
  const iconGrads = `
    <linearGradient id="ig-hp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fecaca"/><stop offset="1" stop-color="#b91c1c"/></linearGradient>
    <linearGradient id="ig-food" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef9c3"/><stop offset="1" stop-color="#b45309"/></linearGradient>
    <linearGradient id="ig-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dbeafe"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient>
    <linearGradient id="ig-sta" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient>
    <linearGradient id="ig-warm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ecfeff"/><stop offset="1" stop-color="#0284c7"/></linearGradient>`;
  const tracks = VITALS.map((v) => {
    const d = arcD(v.a0, v.a1, RING_R);
    return `<path d="${d}" class="mm-rim"/><path d="${d}" class="mm-track"/>`;
  }).join('');
  const fills = VITALS.map((v) => `<path class="vit" data-vit="${v.id}" stroke="url(#vg-${v.id})" stroke-linecap="butt"/><path class="vit-tip" data-vit="${v.id}" stroke="${v.to}" stroke-linecap="butt"/><path class="vit-core" data-vit="${v.id}" stroke="#ffffff" stroke-linecap="butt"/>`).join('');
  const icons = VITALS.map((v) => {
    const mid = (v.a0 + v.a1) * 0.5;
    const [x, y] = polar(mid, ICON_R);
    return `<g class="mm-ico" transform="translate(${x} ${y})"><g transform="translate(-8 -8)">${VITAL_ICONS[v.id]}</g></g>`;
  }).join('');
  const sep = `<circle class="sep-band" r="94.2"/><circle class="sep-in" r="91.6"/><circle class="sep-out" r="97.2"/>`;
  const svgHost = document.createElement('div');
  svgHost.innerHTML = `<svg class="mm-ring" viewBox="-150 -150 300 300" aria-hidden="true"><defs>${grads}${iconGrads}<filter id="tip-blur" x="-80%" y="-80%" width="260%" height="260%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="1.25"/></filter></defs>${sep}<g>${tracks}</g>${fills}<g>${icons}</g></svg>`;
  return svgHost.firstElementChild as SVGSVGElement;
}

const shownVit: Record<string, number> = {};
let vitAt = 0;
/** 0..100 fills, smoothed. Below 20 the arc pulses. The bright tip sits on the leading edge. */
export function updateVitalRing(s: { hp: number; warmth: number; stamina: number; food: number; water: number }) {
  const now = performance.now();
  const dt = vitAt ? Math.min(0.05, (now - vitAt) / 1000) : 0.016;
  vitAt = now;
  const k = 1 - Math.exp(-dt / 0.12);
  const vals: Record<string, number> = { hp: s.hp, food: s.food, water: s.water, sta: s.stamina, warm: s.warmth };
  for (const v of VITALS) {
    const target = Math.max(0, Math.min(100, vals[v.id]));
    const prev = shownVit[v.id];
    const p = prev == null ? target : prev + (target - prev) * k;
    shownVit[v.id] = p;
    const fill = document.querySelector<SVGPathElement>(`.mm-ring .vit[data-vit="${v.id}"]`);
    const tip = document.querySelector<SVGPathElement>(`.mm-ring .vit-tip[data-vit="${v.id}"]`);
    const core = document.querySelector<SVGPathElement>(`.mm-ring .vit-core[data-vit="${v.id}"]`);
    if (!fill || !tip || !core) return;
    const span = v.a1 - v.a0;
    const ang = span * p / 100;
    const on = ang >= 0.4;
    fill.classList.toggle('empty', !on);
    tip.classList.toggle('empty', !on);
    core.classList.toggle('empty', !on);
    fill.classList.toggle('low', p < 20 && on);
    if (!on) continue;
    fill.setAttribute('d', arcD(v.a0, v.a0 + ang, RING_R));
    const tipSpan = Math.min(3, ang);
    const dTip = arcD(v.a0 + ang - tipSpan, v.a0 + ang, RING_R);
    tip.setAttribute('d', dTip);
    core.setAttribute('d', dTip);
  }
}

let tick = 0;
export function updateMinimap(px: number, pz: number, heading: number, show: boolean) {
  if (!mini) return;
  (mini.parentElement as HTMLElement).style.display = show ? 'block' : 'none';
  if (!show) return;
  if ((tick++ & 1) === 0) {
    const W = 200, c = W / 2, rad = W / 2 - 4, s = rad / 62; // about 62 m around you
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, W, W);
    mctx.save();
    mctx.beginPath(); mctx.arc(c, c, rad, 0, Math.PI * 2); mctx.clip();
    mctx.fillStyle = '#9aa6b2'; mctx.fillRect(0, 0, W, W);
    drawMap(mctx, c, c, s, px, pz);
    drawIcons(mctx, c, c, s, px, pz, rad - 6, false);
    markObjective(mctx, c, c, s, px, pz, rad - 6);
    mctx.restore();
    arrow(mctx, c, c, heading, 9);
    north(mctx, c, c, rad);
  }
  if (bigOn) {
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
}
