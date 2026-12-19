// Keyboard / mouse / touch-stick state. Edge-triggered actions are consumed by the game.
export const inp = {
  keys: new Set<string>(),
  joy: { x: 0, y: 0, active: false },
  mouse: { x: 0, y: 0, has: false, right: false, buttons: 0 },
  sprintToggle: false,
  edges: new Set<string>(),
};
/** set by the game: true while Esc belongs to something else (the editor, the big map) */
export const escOwner = { busy: () => false };
export function press(a: string) { inp.edges.add(a); }
export function take(a: string) { const h = inp.edges.has(a); inp.edges.delete(a); return h; }
const MAP: Record<string, string> = {
  KeyE: 'interact', KeyF: 'interact', KeyT: 'torch', Digit1: 'axe', Digit2: 'rifle', Digit3: 'bow',
  KeyI: 'inv', Tab: 'inv', KeyC: 'craft', Escape: 'close', KeyR: 'rotate', KeyQ: 'drop', KeyB: 'build',
};
export function initInput(canvas: HTMLElement) {
  const overUi = (t: EventTarget | null) => t instanceof Element && !!t.closest('.dz, .panel, button, input, textarea, select, a');
  const sync = (e: MouseEvent) => {
    inp.mouse.buttons = e.buttons;
    inp.mouse.right = (e.buttons & 2) !== 0;
    inp.mouse.x = e.clientX;
    inp.mouse.y = e.clientY;
    inp.mouse.has = true;
  };
  const editorOn = () => document.body.classList.contains('dbg-on');
  window.addEventListener('keydown', (e) => {
    if (e.code === 'AltLeft' || e.code === 'AltRight') e.preventDefault();
    if (e.repeat) { if (e.code !== 'Space') return; }
    inp.keys.add(e.code);
    if (e.code === 'Space' && !e.repeat) { press('unhook'); e.preventDefault(); return; }
    const a = MAP[e.code];
    if (a === 'close' && escOwner.busy()) return;
    if (a && !e.repeat) { press(a); if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); }
    if (e.code === 'KeyF' && !e.repeat) press('stealth');
  });
  window.addEventListener('keyup', (e) => inp.keys.delete(e.code));
  window.addEventListener('blur', () => { inp.keys.clear(); inp.mouse.right = false; inp.mouse.buttons = 0; });
  const aimFire = (e: MouseEvent) => {
    sync(e);
    if (editorOn() || overUi(e.target)) return;
    if (e.button !== 0) return;
    if (e.target === canvas || canvas.contains(e.target as Node) || (e.buttons & 2) !== 0) press('attack');
  };
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') sync(e); });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    sync(e);
    if (e.button === 2) {
      e.preventDefault();
      if (!editorOn() && !overUi(e.target)) press('rclick');
      return;
    }
  });
  window.addEventListener('pointerdown', (e) => { if (!e.pointerType || e.pointerType === 'mouse') aimFire(e); });
  window.addEventListener('pointerup', (e) => { sync(e); });
  window.addEventListener('pointermove', (e) => { if (!e.pointerType || e.pointerType === 'mouse') { inp.mouse.buttons = e.buttons; inp.mouse.right = (e.buttons & 2) !== 0; } });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
export function moveAxes(opts?: { sideArrows?: boolean }) {
  let x = 0, y = 0;
  const k = inp.keys;
  const side = opts?.sideArrows !== false;
  if (k.has('KeyW') || k.has('ArrowUp')) y += 1;
  if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;
  if (k.has('KeyA') || (side && k.has('ArrowLeft'))) x -= 1;
  if (k.has('KeyD') || (side && k.has('ArrowRight'))) x += 1;
  if (inp.joy.active) { x = inp.joy.x; y = inp.joy.y; }
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  return { x, y, sprint: k.has('ShiftLeft') || k.has('ShiftRight') || inp.sprintToggle, walk: k.has('AltLeft') || k.has('AltRight') };
}
