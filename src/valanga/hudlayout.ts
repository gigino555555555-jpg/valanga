// Play HUD layout edited from the Interfaccia tab. Saved with the world.
import { level, defaultHudLayout, HUD_BARS, type HudBarId, type HudLayout } from './leveldata';

const BAR_NAME: Record<HudBarId, string> = {
  hp: 'Salute', food: 'Fame', water: 'Sete', sta: 'Stamina', warm: 'Calore corporeo',
};

export function isHudEditing() { return document.body.classList.contains('hud-edit'); }

function shown(): HudLayout { return level.hud ?? defaultHudLayout(); }

function live(): HudLayout {
  if (!level.hud) level.hud = defaultHudLayout();
  return level.hud;
}

function readKey(L: HudLayout, key: string): number {
  const [a, b, c] = key.split('.');
  if (a === 'bars') return (L.bars[b as HudBarId] as unknown as Record<string, number>)[c];
  if (a === 'hint') return L.hint[b as 'x' | 'y'];
  return (L[a as 'map' | 'ring' | 'obj'] as unknown as Record<string, number>)[b];
}

function writeKey(L: HudLayout, key: string, v: number) {
  const [a, b, c] = key.split('.');
  if (a === 'bars') (L.bars[b as HudBarId] as unknown as Record<string, number>)[c] = v;
  else if (a === 'hint') L.hint[b as 'x' | 'y'] = v;
  else (L[a as 'map' | 'ring' | 'obj'] as unknown as Record<string, number>)[b] = v;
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
  const L = src ?? shown();
  const map = document.querySelector<HTMLElement>('.minimap');
  if (map) {
    map.style.left = L.map.x + 'px';
    map.style.bottom = L.map.y + 'px';
    map.style.top = 'auto';
    map.style.transform = `scale(${L.map.s})`;
    map.style.transformOrigin = 'center center';
    const hint = map.querySelector<HTMLElement>('.mm-hint');
    if (hint) { hint.style.left = L.hint.x + 'px'; hint.style.top = L.hint.y + 'px'; }
  }
  const ring = document.querySelector<HTMLElement>('.mm-ring');
  if (ring) {
    ring.style.left = L.ring.x + 'px';
    ring.style.bottom = L.ring.y + 'px';
    ring.style.top = 'auto';
    ring.style.width = '300px';
    ring.style.height = '300px';
    ring.style.transform = `scale(${L.ring.s})`;
    ring.style.transformOrigin = 'center center';
  }
  const obj = document.getElementById('h-obj');
  if (obj) {
    obj.style.left = L.obj.x + 'px';
    obj.style.bottom = L.obj.y + 'px';
    obj.style.top = 'auto';
    obj.style.transform = `scale(${L.obj.s})`;
    obj.style.transformOrigin = 'left bottom';
  }
  placeBars(L);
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
    el.value = el.step === '0.01' ? v.toFixed(2) : String(Math.round(v));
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
    ${row('Barra X', `bars.${id}.x`, -180, 180, 1)}
    ${row('Barra Y', `bars.${id}.y`, -180, 180, 1)}
    ${row('Scala barra', `bars.${id}.s`, 0.4, 2.2, 0.01)}
    ${row('Icona X', `bars.${id}.ix`, -90, 90, 1)}
    ${row('Icona Y', `bars.${id}.iy`, -90, 90, 1)}
    ${row('Scala icona', `bars.${id}.is`, 0.4, 2.2, 0.01)}
  `)).join('');
  host.innerHTML = `
    <div class="dz-help">Trascina sullo schermo. La minimappa, l'anello, ogni barra, ogni icona e gli obiettivi si muovono da soli. Il cerchio tratteggiato tra mappa e barre sposta tutto l'anello. Poi <b>Salva il mondo</b>: restano così in ogni partita.</div>
    ${block('Minimappa', true, `
      ${row('X da sinistra', 'map.x', -200, 1600, 1)}
      ${row('Y dal basso', 'map.y', -200, 1200, 1)}
      ${row('Scala', 'map.s', 0.4, 2.2, 0.01)}
      <div class="dz-help">La scala della mappa non cambia le barre.</div>
    `)}
    ${block('Etichetta M - mappa', false, `
      ${row('X nella mappa', 'hint.x', -40, 280, 1)}
      ${row('Y nella mappa', 'hint.y', -40, 320, 1)}
      <div class="dz-help">Resta attaccata alla minimappa e la segue.</div>
    `)}
    ${block('Anello delle barre', true, `
      ${row('X da sinistra', 'ring.x', -200, 1600, 1)}
      ${row('Y dal basso', 'ring.y', -200, 1200, 1)}
      ${row('Scala anello', 'ring.s', 0.4, 2.2, 0.01)}
      <div class="dz-help">Posizione e scala di tutte le barre insieme, separate dalla mappa.</div>
    `)}
    ${bars}
    ${block('Obiettivi SOPRAVVIVENZA', true, `
      ${row('X da sinistra', 'obj.x', -200, 1600, 1)}
      ${row('Y dal basso', 'obj.y', -200, 1200, 1)}
      ${row('Scala', 'obj.s', 0.4, 2.2, 0.01)}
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
type Drag = { kind: 'map' | 'ring' | 'obj' | 'hint' | 'bar' | 'icon'; id?: HudBarId; x: number; y: number; ox: number; oy: number; moved: boolean };
let drag: Drag | null = null;
let dragOn = false;

function pick(t: EventTarget | null): { kind: Drag['kind']; id?: HudBarId } | null {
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
    let ox = 0, oy = 0;
    if (hit.kind === 'map') { ox = L.map.x; oy = L.map.y; }
    else if (hit.kind === 'ring') { ox = L.ring.x; oy = L.ring.y; }
    else if (hit.kind === 'obj') { ox = L.obj.x; oy = L.obj.y; }
    else if (hit.kind === 'hint') { ox = L.hint.x; oy = L.hint.y; }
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
    const L = live();
    if (drag.kind === 'map') { L.map.x = clamp(Math.round(drag.ox + dx), -200, 1600); L.map.y = clamp(Math.round(drag.oy - dy), -200, 1200); }
    else if (drag.kind === 'ring') { L.ring.x = clamp(Math.round(drag.ox + dx), -200, 1600); L.ring.y = clamp(Math.round(drag.oy - dy), -200, 1200); }
    else if (drag.kind === 'obj') { L.obj.x = clamp(Math.round(drag.ox + dx), -200, 1600); L.obj.y = clamp(Math.round(drag.oy - dy), -200, 1200); }
    else if (drag.kind === 'hint') {
      const k = 1 / Math.max(0.35, L.map.s);
      L.hint.x = clamp(Math.round(drag.ox + dx * k), -40, 280);
      L.hint.y = clamp(Math.round(drag.oy + dy * k), -40, 320);
    } else if (drag.id) {
      const b = L.bars[drag.id];
      const k = 1 / Math.max(0.35, L.ring.s * (drag.kind === 'icon' ? b.s : 1));
      if (drag.kind === 'icon') { b.ix = clamp(Math.round(drag.ox + dx * k), -90, 90); b.iy = clamp(Math.round(drag.oy + dy * k), -90, 90); }
      else { b.x = clamp(Math.round(drag.ox + dx * k), -180, 180); b.y = clamp(Math.round(drag.oy + dy * k), -180, 180); }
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
