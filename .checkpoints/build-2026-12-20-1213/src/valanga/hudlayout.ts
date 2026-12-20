// Play HUD layout edited from the Interfaccia tab. Saved with the world.
import { level, defaultHudLayout, HUD_BARS, type HudBarId, type HudLayout } from './leveldata';

const BAR_NAME: Record<HudBarId, string> = {
  hp: 'Salute', food: 'Fame', water: 'Sete', sta: 'Stamina', warm: 'Calore corporeo',
};

export function isHudEditing() { return document.body.classList.contains('hud-edit'); }

/** 1 shows about 62 m around the player. Higher looks closer inside the circle. */
export function hudMapZoom() {
  const z = level.hud?.zoom;
  return typeof z === 'number' && isFinite(z) ? Math.min(4, Math.max(0.35, z)) : 1;
}

function shown(): HudLayout {
  if (!level.hud) return defaultHudLayout();
  return ensureRel(level.hud);
}

function live(): HudLayout {
  if (!level.hud) level.hud = defaultHudLayout();
  return ensureRel(level.hud);
}

function pctOf(px: number, size: number) {
  return Math.round(px / Math.max(1, size) * 10000) / 100;
}
function fitOf(L: HudLayout) {
  const bw = L.basisW || window.innerWidth || 1;
  const bh = L.basisH || window.innerHeight || 1;
  return Math.min(window.innerWidth / bw, window.innerHeight / bh) || 1;
}
function vis(s: number, L: HudLayout) { return s * fitOf(L); }
const WIDGET_SCALE = /^(map|ring|obj|clock|feed|banner|prompt|menu|hot)\.s$/;

/** old saves stored an edge in pixels or percent. Map and ring are now anchored on their center, and scale follows the window. */
function ensureRel(L: HudLayout): HudLayout {
  if (L.rel === 2 && L.basisW && L.basisH) return L;
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  if (L.rel !== 1 && L.rel !== 2) {
    L.map = { x: pctOf(L.map.x + 84, w), y: pctOf(L.map.y + 84, h), s: L.map.s };
    L.ring = { x: pctOf(L.ring.x + 150, w), y: pctOf(L.ring.y + 150, h), s: L.ring.s };
    const fromTop = h - L.obj.y;
    const topPx = fromTop < h * 0.55 ? 12 : Math.max(0, fromTop - (document.getElementById('h-obj')?.offsetHeight || 140));
    L.obj = { x: pctOf(L.obj.x, w), y: pctOf(topPx, h), s: L.obj.s };
    const box = (p: { x: number; y: number; s: number }) => ({ x: pctOf(p.x, w), y: pctOf(p.y, h), s: p.s });
    L.clock = box(L.clock);
    L.feed = box(L.feed);
    L.banner = box(L.banner);
    L.prompt = box(L.prompt);
    L.menu = box(L.menu);
    L.hot = box(L.hot);
  } else if (L.rel === 1) {
    L.map = { ...L.map, x: pctOf(L.map.x / 100 * w + 84, w), y: pctOf(L.map.y / 100 * h + 84, h) };
    L.ring = { ...L.ring, x: pctOf(L.ring.x / 100 * w + 150, w), y: pctOf(L.ring.y / 100 * h + 150, h) };
  }
  if (!L.basisW || !L.basisH) { L.basisW = w; L.basisH = h; }
  L.rel = 2;
  return L;
}

function readKey(L: HudLayout, key: string): number {
  if (key === 'zoom') return L.zoom;
  const [a, b, c] = key.split('.');
  if (a === 'bars') return (L.bars[b as HudBarId] as unknown as Record<string, number>)[c];
  if (a === 'hint') return L.hint[b as 'x' | 'y'];
  const v = (L[a as 'map'] as unknown as Record<string, number>)[b];
  return WIDGET_SCALE.test(key) ? vis(v, L) : v;
}

function writeKey(L: HudLayout, key: string, v: number) {
  if (key === 'zoom') { L.zoom = v; return; }
  const [a, b, c] = key.split('.');
  const stored = WIDGET_SCALE.test(key) ? v / fitOf(L) : v;
  if (a === 'bars') (L.bars[b as HudBarId] as unknown as Record<string, number>)[c] = v;
  else if (a === 'hint') L.hint[b as 'x' | 'y'] = v;
  else (L[a as 'map'] as unknown as Record<string, number>)[b] = stored;
}

function placeBars(L: HudLayout) {
  for (const id of HUD_BARS) {
    const g = document.querySelector<SVGGElement>(`.vit-slot[data-slot="${id}"]`);
    if (!g) continue;
    const b = L.bars[id];
    const mx = +(g.dataset.mx || 0), my = +(g.dataset.my || 0);
    const ix = +(g.dataset.ix || 0), iy = +(g.dataset.iy || 0);
    g.setAttribute('transform', `translate(${+(mx + b.x).toFixed(2)} ${+(my + b.y).toFixed(2)}) scale(${b.s}) translate(${-mx} ${-my})`);
    const ico = g.querySelector('.mm-ico');
    ico?.setAttribute('transform', `translate(${+(ix + b.ix).toFixed(2)} ${+(iy + b.iy).toFixed(2)}) scale(${b.is}) translate(-7 -7)`);
  }
}

/** puts the saved (or default) layout on the minimap, the arcs and the objectives */
export function applyHudLayout(src?: HudLayout | null) {
  const L = src ? ensureRel(src) : shown();
  watchResize();
  const map = document.querySelector<HTMLElement>('.minimap');
  if (map) {
    map.style.left = L.map.x + '%';
    map.style.bottom = L.map.y + '%';
    map.style.right = 'auto';
    map.style.top = 'auto';
    map.style.transformOrigin = 'center center';
    map.style.transform = `translate(-50%, 50%) scale(${vis(L.map.s, L)})`;
    const hint = map.querySelector<HTMLElement>('.mm-hint');
    if (hint) { hint.style.left = L.hint.x + 'px'; hint.style.top = L.hint.y + 'px'; }
  }
  const ring = document.querySelector<HTMLElement>('.mm-ring');
  if (ring) {
    ring.style.left = L.ring.x + '%';
    ring.style.bottom = L.ring.y + '%';
    ring.style.right = 'auto';
    ring.style.top = 'auto';
    ring.style.width = '300px';
    ring.style.height = '300px';
    ring.style.transformOrigin = 'center center';
    ring.style.transform = `translate(-50%, 50%) scale(${vis(L.ring.s, L)})`;
  }
  const obj = document.getElementById('h-obj');
  if (obj) {
    obj.style.left = L.obj.x + '%';
    obj.style.top = L.obj.y + '%';
    obj.style.bottom = 'auto';
    obj.style.right = 'auto';
    obj.style.transform = `scale(${vis(L.obj.s, L)})`;
    obj.style.transformOrigin = 'left top';
  }
  placeBars(L);
  const feed = document.getElementById('h-feed');
  const ui = document.getElementById('ui');
  if (feed && ui && feed.parentElement !== ui) ui.appendChild(feed);
  placeEdge(document.querySelector<HTMLElement>('.hud-tr'), L.clock, 'tr', L);
  placeEdge(feed, L.feed, 'tr', L);
  placeEdge(document.getElementById('h-blizzard'), L.banner, 'tc', L);
  placeEdge(document.getElementById('h-prompt'), L.prompt, 'bc', L);
  placeEdge(document.querySelector<HTMLElement>('#ui > .btns'), L.menu, 'br', L);
  placeEdge(document.getElementById('h-hot'), L.hot, 'br', L);
}

type Edge = 'tr' | 'br' | 'tc' | 'bc';
function placeEdge(el: HTMLElement | null, p: { x: number; y: number; s: number }, edge: Edge, L: HudLayout) {
  if (!el) return;
  const sc = `scale(${vis(p.s, L)})`;
  if (edge === 'tr') {
    el.style.right = p.x + '%'; el.style.top = p.y + '%'; el.style.left = 'auto'; el.style.bottom = 'auto';
    el.style.transform = sc; el.style.transformOrigin = 'top right';
  } else if (edge === 'br') {
    el.style.right = p.x + '%'; el.style.bottom = p.y + '%'; el.style.left = 'auto'; el.style.top = 'auto';
    el.style.transform = sc; el.style.transformOrigin = 'bottom right';
  } else if (edge === 'tc') {
    el.style.left = `calc(50% + ${p.x}%)`; el.style.top = p.y + '%'; el.style.right = 'auto'; el.style.bottom = 'auto';
    el.style.transform = `translateX(-50%) ${sc}`; el.style.transformOrigin = 'top center';
  } else {
    el.style.left = `calc(50% + ${p.x}%)`; el.style.bottom = p.y + '%'; el.style.right = 'auto'; el.style.top = 'auto';
    el.style.transform = `translateX(-50%) ${sc}`; el.style.transformOrigin = 'center bottom';
  }
}

let resizeOn = false;
function watchResize() {
  if (resizeOn) return;
  resizeOn = true;
  window.addEventListener('resize', () => { applyHudLayout(); syncInputs(); });
}
let panel: HTMLElement | null = null;
let onChange: () => void = () => {};
let filling = false;

function syncInputs() {
  if (!panel) return;
  filling = true;
  const L = shown();
  panel.querySelectorAll<HTMLInputElement>('[data-hud]').forEach((el) => {
    const v = readKey(L, el.dataset.hud!);
    el.value = el.step === '0.01' ? v.toFixed(2) : el.step === '0.1' ? v.toFixed(1) : String(Math.round(v));
  });
  filling = false;
}

function row(label: string, key: string, a: number, b: number, step: number) {
  return `<label class="dz-row"><span>${label}</span><input type="range" data-hud="${key}" min="${a}" max="${b}" step="${step}"><input type="number" data-hud="${key}" min="${a}" max="${b}" step="${step}"></label>`;
}
function block(title: string, open: boolean, body: string) {
  return `<details class="dz-fold"${open ? ' open' : ''}><summary>${title}</summary>${body}</details>`;
}

export function mountHudEditor(host: HTMLElement, changed: () => void) {
  panel = host;
  onChange = changed;
  const bars = HUD_BARS.map((id) => block(BAR_NAME[id], false, `
    <div class="dz-help">La barra e, sotto, solo la sua icona.</div>
    ${row('Barra X', `bars.${id}.x`, -180, 180, 0.1)}
    ${row('Barra Y', `bars.${id}.y`, -180, 180, 0.1)}
    ${row('Scala barra', `bars.${id}.s`, 0.4, 2.2, 0.01)}
    ${row('Icona X', `bars.${id}.ix`, -90, 90, 0.1)}
    ${row('Icona Y', `bars.${id}.iy`, -90, 90, 0.1)}
    ${row('Scala icona', `bars.${id}.is`, 0.4, 2.2, 0.01)}
  `)).join('');
  host.innerHTML = `
    <div class="dz-help">Ogni posizione si muove al centesimo. Minimappa e barre sono agganciate dal centro e crescono insieme alla finestra, anche a schermo intero. Poi <b>Salva il mondo</b>.</div>
    ${block('Minimappa', true, `
      ${row('X % centro', 'map.x', -20, 100, 0.01)}
      ${row('Y % centro dal basso', 'map.y', -20, 100, 0.01)}
      ${row('Scala', 'map.s', 0.4, 2.2, 0.01)}
      ${row('Zoom interno', 'zoom', 0.4, 3.5, 0.01)}
      <div class="dz-help">La scala è quella che vedi ora: in una finestra più piccola o a schermo intero la mappa e le barre cambiano insieme e restano concentriche.</div>
    `)}
    ${block('Etichetta M - mappa', false, `
      ${row('X nella mappa', 'hint.x', -40, 280, 0.1)}
      ${row('Y nella mappa', 'hint.y', -40, 320, 0.1)}
      <div class="dz-help">Resta attaccata alla minimappa e la segue.</div>
    `)}
    ${block('Anello delle barre', true, `
      ${row('X % centro', 'ring.x', -20, 100, 0.01)}
      ${row('Y % centro dal basso', 'ring.y', -20, 100, 0.01)}
      ${row('Scala anello', 'ring.s', 0.4, 2.2, 0.01)}
      <div class="dz-help">Stessi numeri della minimappa = centrate. Il passo è 0.01.</div>
    `)}
    ${bars}
    ${block('Obiettivi SOPRAVVIVENZA', true, `
      ${row('X % da sinistra', 'obj.x', -20, 100, 0.01)}
      ${row('Y % dall\'alto', 'obj.y', -10, 90, 0.01)}
      ${row('Scala', 'obj.s', 0.4, 2.2, 0.01)}
      <div class="dz-help">Agganciata in alto a sinistra. Se gli obiettivi aumentano, la lista scende e la scritta SOPRAVVIVENZA resta ferma.</div>
    `)}
    ${block('Meteo e orologio', false, `
      ${row('X % da destra', 'clock.x', -10, 80, 0.01)}
      ${row('Y % dall\'alto', 'clock.y', -10, 80, 0.01)}
      ${row('Scala', 'clock.s', 0.4, 2.2, 0.01)}
    `)}
    ${block('Messaggi', false, `
      ${row('X % da destra', 'feed.x', -10, 80, 0.01)}
      ${row('Y % dall\'alto', 'feed.y', -10, 80, 0.01)}
      ${row('Scala', 'feed.s', 0.4, 2.2, 0.01)}
    `)}
    ${block('Banner bufera', false, `
      ${row('X % dal centro', 'banner.x', -50, 50, 0.01)}
      ${row('Y % dall\'alto', 'banner.y', -10, 60, 0.01)}
      ${row('Scala', 'banner.s', 0.4, 2.2, 0.01)}
    `)}
    ${block('Prompt azioni', false, `
      ${row('X % dal centro', 'prompt.x', -50, 50, 0.01)}
      ${row('Y % dal basso', 'prompt.y', -10, 80, 0.01)}
      ${row('Scala', 'prompt.s', 0.4, 2.2, 0.01)}
    `)}
    ${block('Pulsanti Menu', false, `
      ${row('X % da destra', 'menu.x', -10, 80, 0.01)}
      ${row('Y % dal basso', 'menu.y', -10, 80, 0.01)}
      ${row('Scala', 'menu.s', 0.4, 2.2, 0.01)}
    `)}
    ${block('Barra rapida', false, `
      ${row('X % da destra', 'hot.x', -10, 80, 0.01)}
      ${row('Y % dal basso', 'hot.y', -10, 80, 0.01)}
      ${row('Scala', 'hot.s', 0.4, 2.2, 0.01)}
    `)}
    <div class="dz-btns"><button id="dz-hudreset" class="warn" type="button">Ripristina interfaccia</button></div>
  `;
  host.querySelectorAll<HTMLInputElement>('[data-hud]').forEach((el) => {
    el.oninput = () => {
      if (filling) return;
      const v = parseFloat(el.value);
      if (!isFinite(v)) return;
      writeKey(live(), el.dataset.hud!, v);
      applyHudLayout();
      syncInputs();
      onChange();
    };
  });
  host.querySelector<HTMLButtonElement>('#dz-hudreset')!.onclick = () => {
    level.hud = null;
    applyHudLayout();
    syncInputs();
    onChange();
  };
  syncInputs();
  installDrag();
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
type DragKind = 'map' | 'ring' | 'obj' | 'hint' | 'bar' | 'icon' | 'clock' | 'feed' | 'banner' | 'prompt' | 'menu' | 'hot';
type Drag = { kind: DragKind; id?: HudBarId; x: number; y: number; ox: number; oy: number; moved: boolean };
let drag: Drag | null = null;
let dragOn = false;

function pick(t: EventTarget | null): { kind: DragKind; id?: HudBarId } | null {
  if (!(t instanceof Element) || t.closest('.dz')) return null;
  const ico = t.closest('.mm-ico');
  if (ico) return { kind: 'icon', id: (ico.getAttribute('data-ico') || 'hp') as HudBarId };
  if (t.closest('.vit-hit, .mm-rim, .mm-frame, .vit, .vit-glow')) {
    const slot = t.closest('.vit-slot');
    return { kind: 'bar', id: (slot?.getAttribute('data-slot') || 'hp') as HudBarId };
  }
  if (t.closest('.ring-grip')) return { kind: 'ring' };
  if (t.closest('.mm-hint')) return { kind: 'hint' };
  if (t.closest('.minimap')) return { kind: 'map' };
  if (t.closest('#h-feed')) return { kind: 'feed' };
  if (t.closest('.hud-tr')) return { kind: 'clock' };
  if (t.closest('#h-blizzard')) return { kind: 'banner' };
  if (t.closest('#h-prompt')) return { kind: 'prompt' };
  if (t.closest('.btns')) return { kind: 'menu' };
  if (t.closest('#h-hot')) return { kind: 'hot' };
  if (t.closest('#h-obj')) return { kind: 'obj' };
  return null;
}

function installDrag() {
  if (dragOn) return;
  dragOn = true;
  window.addEventListener('pointerdown', (e) => {
    if (!isHudEditing() || e.button !== 0) return;
    const hit = pick(e.target);
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    const L = shown();
    const box = (hit.kind === 'clock' || hit.kind === 'feed' || hit.kind === 'banner' || hit.kind === 'prompt' || hit.kind === 'menu' || hit.kind === 'hot') ? L[hit.kind] : null;
    let ox = 0, oy = 0;
    if (hit.kind === 'map') { ox = L.map.x; oy = L.map.y; }
    else if (hit.kind === 'ring') { ox = L.ring.x; oy = L.ring.y; }
    else if (hit.kind === 'obj') { ox = L.obj.x; oy = L.obj.y; }
    else if (hit.kind === 'hint') { ox = L.hint.x; oy = L.hint.y; }
    else if (box) { ox = box.x; oy = box.y; }
    else if (hit.id) {
      const b = L.bars[hit.id];
      ox = hit.kind === 'icon' ? b.ix : b.x;
      oy = hit.kind === 'icon' ? b.iy : b.y;
    }
    drag = { kind: hit.kind, id: hit.id, x: e.clientX, y: e.clientY, ox, oy, moved: false };
    document.body.classList.add('hud-grab');
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 2) return;
    drag.moved = true;
    const dxp = dx / Math.max(1, window.innerWidth) * 100;
    const dyp = dy / Math.max(1, window.innerHeight) * 100;
    const L = live();
    const edge = (k: DragKind) => k === 'clock' || k === 'feed' ? 'tr' : k === 'menu' || k === 'hot' ? 'br' : k === 'banner' ? 'tc' : k === 'prompt' ? 'bc' : '';
    const ed = edge(drag.kind);
    const lim = (v: number, a: number, b: number) => clamp(Math.round(v * 100) / 100, a, b);
    const tenth = (v: number) => Math.round(v * 10) / 10;
    if (drag.kind === 'map') { L.map.x = lim(drag.ox + dxp, -20, 100); L.map.y = lim(drag.oy - dyp, -20, 100); }
    else if (drag.kind === 'ring') { L.ring.x = lim(drag.ox + dxp, -20, 100); L.ring.y = lim(drag.oy - dyp, -20, 100); }
    else if (drag.kind === 'obj') { L.obj.x = lim(drag.ox + dxp, -20, 100); L.obj.y = lim(drag.oy + dyp, -10, 90); }
    else if (drag.kind === 'hint') {
      const k = 1 / Math.max(0.35, vis(L.map.s, L));
      L.hint.x = clamp(tenth(drag.ox + dx * k), -40, 280);
      L.hint.y = clamp(tenth(drag.oy + dy * k), -40, 320);
    } else if (ed && (drag.kind === 'clock' || drag.kind === 'feed' || drag.kind === 'banner' || drag.kind === 'prompt' || drag.kind === 'menu' || drag.kind === 'hot')) {
      const b = L[drag.kind];
      if (ed === 'tr') { b.x = lim(drag.ox - dxp, -10, 80); b.y = lim(drag.oy + dyp, -10, 80); }
      else if (ed === 'br') { b.x = lim(drag.ox - dxp, -10, 80); b.y = lim(drag.oy - dyp, -10, 80); }
      else if (ed === 'tc') { b.x = lim(drag.ox + dxp, -50, 50); b.y = lim(drag.oy + dyp, -10, 60); }
      else { b.x = lim(drag.ox + dxp, -50, 50); b.y = lim(drag.oy - dyp, -10, 80); }
    } else if (drag.id) {
      const b = L.bars[drag.id];
      const k = 1 / Math.max(0.35, vis(L.ring.s, L) * (drag.kind === 'icon' ? b.s : 1));
      if (drag.kind === 'icon') { b.ix = clamp(tenth(drag.ox + dx * k), -90, 90); b.iy = clamp(tenth(drag.oy + dy * k), -90, 90); }
      else { b.x = clamp(tenth(drag.ox + dx * k), -180, 180); b.y = clamp(tenth(drag.oy + dy * k), -180, 180); }
    }
    applyHudLayout();
    syncInputs();
  });
  window.addEventListener('pointerup', () => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    document.body.classList.remove('hud-grab');
    if (moved) onChange();
  });
}

export function setHudEditing(on: boolean) {
  document.body.classList.toggle('dbg-ui', on);
  document.body.classList.toggle('hud-edit', on);
  if (!on) return;
  const map = document.querySelector<HTMLElement>('.minimap');
  const ring = document.querySelector<HTMLElement>('.mm-ring');
  if (map) map.style.display = 'block';
  if (ring) ring.style.display = 'block';
  syncInputs();
}
