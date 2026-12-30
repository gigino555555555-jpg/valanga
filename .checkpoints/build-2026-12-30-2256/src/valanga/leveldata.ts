// Level the game is born with. Salva il mondo writes public/assets/level/edits.json and every new game starts from that file.
export interface LightPreset {
  h: number; // hour of the day this look is reached
  sunAz: number; sunEl: number; sunI: number; sunCol: string;
  moonAz: number; moonEl: number; moonI: number; moonCol: string;
  sky: string; ground: string; ambI: number; envI: number;
  fogCol: string; fogDen: number;
  exposure: number; contrast: number; sat: number; cold: number; shafts: number;
}
export type PresetKey = 'mattina' | 'pomeriggio' | 'sera' | 'notte';
export const PRESET_KEYS: PresetKey[] = ['mattina', 'pomeriggio', 'sera', 'notte'];
export interface TreeEdit { i: number; ox: number; oz: number; p?: number[]; q?: number[]; s?: number[]; del?: boolean }
export interface TreeAdd { type: 'pine' | 'dead' | 'poplar'; p: (number | null)[]; q: number[]; s: number[] }
export interface PropEdit { l: number; k: string; i: number; ox: number; oz: number; p?: number[]; q?: number[]; s?: number[]; del?: boolean }
/** a rock, bush or grass clump the editor copied: l is the layer, p/q/s the pose. Not an edit of one that was already there. */
export interface PropAdd { l: number; p: number[]; q: number[]; s: number[]; del?: boolean }
export interface ModelOpts { height: number; solid: boolean; pickable: boolean; container: boolean; loot: string; physics: boolean; house: boolean; cut: number; tree: boolean }
export interface ModelDef { id: string; name: string; file: string; opts: ModelOpts }
export interface ModelPlace {
  id: string; p: (number | null)[]; q: number[]; s: number[];
  explorable?: boolean;
  /** the placed copy does not stop the player */
  noCol?: boolean;
  /** picked up as one inventory item. Mutually exclusive with container. */
  pickup?: boolean;
  item?: string;
  /** searched like a crate. Mutually exclusive with pickup. */
  container?: boolean;
  /** the player can shove it, carry it and load it on the truck. Loot stays. */
  physics?: boolean;
  /** contents are a random draw from every item in the game */
  random?: boolean;
  lootItems?: string[];
}
export const defaultOpts = (): ModelOpts => ({ height: 0, solid: true, pickable: false, container: false, loot: 'mix', physics: false, house: false, cut: 2.4, tree: false });
/** a painted road: t 0 mud, 1 gravel, 2 asphalt; w width; g verges; sh brush shape; a visibility 0..1; p x,z pairs */
export interface RoadStroke { t: number; w: number; g: boolean; p: number[]; sh?: number; a?: number }
/** a horizontal cave stroke dug into an editor mountain. Each dab is 10 numbers: mouth x,y,z, inward ix,iz, outward nx,ny,nz, radius, depth */
export interface CaveStroke { p: number[] }
/** a sculpt stroke: s 0 round, 1 rocky, 2 square; r radius m; h height m (negative digs, water fills); a square angle; p dabs x,z */
export interface SculptStroke { s: number; r: number; h: number; a: number; p: number[] }
/** a walkable mountain ramp from A to B. The centre is the road; the banks are blocked rock.
 *  s 0 round, 1 rocky, 2 square; w road width; bank scarp width; h arrival offset; snap 1 locks A to the ground; ya,yb world heights */
export interface RampStroke { s: number; w: number; bank: number; h: number; snap: number; ya: number; yb: number; ax: number; az: number; bx: number; bz: number }
/** one pond the editor dug: waterLevel is the surface, min/max is its Box3 (bottom to the surface) */
export interface WaterBody { waterLevel: number; min: [number, number, number]; max: [number, number, number] }
/** a dry-grass brush stroke: r radius m; d density 0..1; sc scale; e 1 erases; p dabs x,z */
export interface GrassStroke { r: number; d: number; sc: number; e: number; p: number[] }
/** painted snow: sh 0 round, 1 jagged, 2 wind crest, 3 clumps; w width m; h thickness m; e 1 removes; a wind angle; seed stable along the stroke; p dabs x,z */
export interface SnowStroke { sh: number; w: number; h: number; e: number; a: number; seed: number; p: number[] }
/** things placed in the Entities tab: enemies, enemy and animal zones, triggers, houses and objects.
 *  p position, r turn (radians), s size (zones: s[0] radius; triggers: box w,h,d), o options (see ENT_DEFAULTS) */
export type EntKind = 'enemy' | 'ezone' | 'azone' | 'trigger' | 'house' | 'object';
export const ENT_KINDS: EntKind[] = ['enemy', 'ezone', 'azone', 'trigger', 'house', 'object'];
export type EntVal = number | string | boolean;
export interface PatrolStop { x: number; z: number; pause: number; look: boolean }
export interface PatrolRoute { mode: 'loop' | 'ping'; stops: PatrolStop[] }
export interface EntPlace { id: string; k: EntKind; name: string; p: number[]; r: number; s: number[]; o: Record<string, EntVal>; patrol?: PatrolRoute }
export const ENT_DEFAULTS: Record<EntKind, Record<string, EntVal>> = {
  enemy: { hostile: true, weapon: 'rifle', ammo: 6, hp: 90, roam: 4, loot: true, wait: false },
  ezone: { on: true, count: 3, days: 2, hFrom: 0, hTo: 24, weapon: 'mix', ammo: 5, hostile: true, respawn: 0 },
  azone: { on: true, count: 4, rabbit: true, deer: true, boar: false, wolf: false, bear: false, hFrom: 0, hTo: 24, respawn: 6 },
  trigger: { on: true, once: true, delay: 0, when: 'sempre', who: 'piedi', sound: '', msg: '', spawn: '', spawnN: 1, alert: false, toggle: '', toggleMode: 'on', hour: -1, weather: '' },
  house: { kind: 1, seed: 1, crates: true, loot: 'mix' },
  object: { item: 'crate', n: 1, loot: 'mix', wait: false },
};
export interface PostLook {
  bloom: number; bloomR: number; bloomT: number; bloomNight: number;
  vig: number; vigSoft: number;
  grain: number; grainSize: number;
  chroma: number; distort: number; sharp: number; tilt: number; fxaa: number;
  gamma: number; lift: number; gain: number; hue: number; vibrance: number; fade: number;
  split: number; shadCol: string; highCol: string;
  bars: number; dither: number; frost: number; flash: number;
}
export function defaultPost(): PostLook {
  return {
    bloom: 0.45, bloomR: 0.55, bloomT: 2.2, bloomNight: 0.5,
    vig: 0.9, vigSoft: 1, grain: 0.025, grainSize: 1,
    chroma: 0, distort: 0, sharp: 0, tilt: 1, fxaa: 0,
    gamma: 1, lift: 0, gain: 1, hue: 0, vibrance: 0, fade: 0,
    split: 0, shadCol: '#6e88a8', highCol: '#ffd2a8',
    bars: 0, dither: 0, frost: 1, flash: 0.5,
  };
}
export interface AxeSpawn { x: number; z: number; h: number }
export interface SpawnPoint { x: number; z: number; h: number }
/** worn backpack, in the bone's own space: p position, q quaternion, s scale */
export interface PackFit { bone: string; p: number[]; q: number[]; s: number[] }
export const PACK_BONES = ['UpperChest', 'Chest', 'Spine'] as const;
export function defaultPackFit(): PackFit {
  // straps face the back, the bag hangs under the shoulders
  return { bone: 'UpperChest', p: [0, -0.12, -0.12], q: [0, 1, 0, 0], s: [0.38, 0.38, 0.38] };
}
/** rifle on a bone, one pose per clip so each animation can hold it differently.
 *  arms, when set, replace that clip's arm pose while the rifle is out. */
export interface ArmPose { p: number[]; q: number[] }
/** upper-body keys for the enemy axe swing. t is seconds from the start, dur is the whole move (1–5s). */
export interface SwingKey { t: number; arms: Record<string, ArmPose> }
export interface SwingClip { dur: number; keys: SwingKey[] }
export interface RifleGrip { bone: string; p: number[]; q: number[]; s: number[]; yaw?: number; arms?: Record<string, ArmPose>; freezeArms?: boolean; freezeRight?: boolean; freezeLeft?: boolean; freezeBones?: string[]; swing?: SwingClip; laserH?: number; laserGun?: boolean; laserLen?: number }
export const RIFLE_BONES = ['RightHand', 'LeftHand', 'RightLowerArm', 'LeftLowerArm', 'RightUpperArm', 'LeftUpperArm', 'UpperChest', 'Chest', 'Spine'] as const;
export const ARM_BONES = ['RightShoulder', 'RightUpperArm', 'RightLowerArm', 'RightHand', 'LeftShoulder', 'LeftUpperArm', 'LeftLowerArm', 'LeftHand'] as const;
export const TORSO_BONES = ['Spine', 'Chest', 'UpperChest'] as const;
const SWING_BONES = new Set<string>([...ARM_BONES, ...TORSO_BONES]);
export function parsePatrol(raw: unknown): PatrolRoute | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const p = raw as Record<string, unknown>;
  if (!Array.isArray(p.stops)) return undefined;
  const stops: PatrolStop[] = [];
  for (const s of p.stops) {
    if (!s || typeof s !== 'object' || stops.length >= 24) continue;
    const o = s as Record<string, unknown>;
    if (typeof o.x !== 'number' || typeof o.z !== 'number' || !isFinite(o.x) || !isFinite(o.z)) continue;
    const pause = typeof o.pause === 'number' && isFinite(o.pause) ? Math.max(0, Math.min(6, Math.round(o.pause * 10) / 10)) : 2;
    stops.push({ x: Math.round(o.x * 100) / 100, z: Math.round(o.z * 100) / 100, pause, look: o.look !== false });
  }
  if (!stops.length) return undefined;
  return { mode: p.mode === 'ping' ? 'ping' : 'loop', stops };
}
export function parseSwing(raw: unknown): SwingClip | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const s = raw as Record<string, unknown>;
  const dur = typeof s.dur === 'number' && isFinite(s.dur) ? Math.min(5, Math.max(1, Math.round(s.dur * 10) / 10)) : 2;
  const keys: SwingKey[] = [];
  if (Array.isArray(s.keys)) {
    for (const item of s.keys) {
      if (!item || typeof item !== 'object' || keys.length >= 32) continue;
      const k = item as Record<string, unknown>;
      if (typeof k.t !== 'number' || !isFinite(k.t) || !k.arms || typeof k.arms !== 'object') continue;
      const arms: Record<string, ArmPose> = {};
      for (const [bn, ar] of Object.entries(k.arms as Record<string, unknown>)) {
        if (!SWING_BONES.has(bn) || !ar || typeof ar !== 'object') continue;
        const a = ar as Record<string, unknown>;
        const ok = (v: unknown, n: number) => Array.isArray(v) && v.length === n && v.every((x) => typeof x === 'number' && isFinite(x) && Math.abs(x) < 8);
        if (!ok(a.p, 3) || !ok(a.q, 4)) continue;
        arms[bn] = { p: (a.p as number[]).slice(), q: (a.q as number[]).slice() };
      }
      if (Object.keys(arms).length) keys.push({ t: Math.min(dur, Math.max(0, k.t)), arms });
    }
  }
  keys.sort((a, b) => a.t - b.t);
  return { dur, keys };
}
export interface GearBook {
  player: { rifle: Record<string, RifleGrip>; axe: Record<string, RifleGrip>; bow: Record<string, RifleGrip>; arrow: Record<string, RifleGrip> };
  enemy: { rifle: Record<string, RifleGrip>; axe: Record<string, RifleGrip> };
}
export function emptyGear(): GearBook {
  return { player: { rifle: {}, axe: {}, bow: {}, arrow: {} }, enemy: { rifle: {}, axe: {} } };
}
/** where the offroad sits at the start of a new game. s is a uniform size: 1 = the model as it is now */
export interface VehicleSpawn { x: number; z: number; h: number; s: number }
/** one spot in the pickup bed, in the truck's own space (x right, y up, z forward) */
export interface BedSlot { x: number; y: number; z: number; rx: number; ry: number; rz: number }
/** the bed holds either up to 6 logs or up to 6 crates, in this order.
 *  logS / crateS are one uniform size for every log and every crate in the game. */
export const BED_LOGS = 6;
export const BED_CRATES = 6;
export interface BedLayout { logs: BedSlot[]; crates: BedSlot[]; logS: number; crateS: number }
export function defaultBed(): BedLayout {
  const logs: BedSlot[] = [];
  for (let i = 0; i < BED_LOGS; i++) {
    const layer = Math.floor(i / 3), along = i % 3;
    logs.push({ x: 0, y: 1.02 + layer * 0.42, z: -0.5 - along * 0.5, rx: 0, ry: 0, rz: 0 });
  }
  const crates: BedSlot[] = [];
  for (let i = 0; i < 6; i++) {
    const col = i % 2, row = Math.floor(i / 2);
    crates.push({ x: col ? 0.42 : -0.42, y: 0.92, z: -0.55 - row * 0.62, rx: 0, ry: 0, rz: 0 });
  }
  return { logs, crates, logS: 1, crateS: 1 };
}
export function cargoScale(kind: 'logs' | 'crates') {
  const b = level.bed;
  const s = b ? (kind === 'logs' ? b.logS : b.crateS) : 1;
  return typeof s === 'number' && isFinite(s) && s > 0 ? s : 1;
}
/** climb wall: base centre (x,y,z). yaw / rx / rz are a YXZ euler, local +Z is the face normal, local +Y the climb-up */
export interface RockWall { id: string; x: number; y: number; z: number; yaw: number; rx: number; rz: number; w: number; h: number; deck?: boolean }
/** invisible barrier. Visible only in the editor. Local +Y is up, +Z is thickness. */
export interface GateWall { id: string; x: number; y: number; z: number; yaw: number; rx: number; rz: number; w: number; h: number; d: number; msgOn?: boolean; msg?: string }
/** shelter volume. Visible only in the editor. Local +Y is up. Rates are per real second, from -0.5 to 0.5. */
export interface ShelterZone { id: string; x: number; y: number; z: number; yaw: number; rx: number; rz: number; w: number; h: number; d: number; cave?: boolean; storm?: boolean; tempOn?: boolean; temp?: number; stamOn?: boolean; stam?: number; hpOn?: boolean; hp?: number; zoom?: boolean }
/** tactical pocket for raiders only. Local +Z faces the wall. Invisible in play. */
export interface CoverZone { id: string; x: number; y: number; z: number; yaw: number; rx: number; rz: number; w: number; h: number; d: number }
/** one log of the shack blueprint, in the shack's own space (y up from the floor) */
export interface HutPose { x: number; y: number; z: number; rx: number; ry: number; rz: number; sx: number; sy: number; sz: number }
/** shelter volume in the same local space. Rates match a map Zona Riparo. */
export interface HutShelterLocal { x: number; y: number; z: number; yaw: number; rx: number; rz: number; w: number; h: number; d: number; storm?: boolean; tempOn?: boolean; temp?: number; stamOn?: boolean; stam?: number; hpOn?: boolean; hp?: number }
/** future workbench mount, saved but not used in game yet */
export interface HutAnchor { x: number; y: number; z: number; ry: number }
export interface HutBlueprint { corners: HutPose[]; slots: HutPose[]; shelter: HutShelterLocal; bench: HutAnchor | null }
function hutPose(x: number, y: number, z: number, rx: number, ry: number, rz: number): HutPose {
  return { x, y, z, rx, ry, rz, sx: 1, sy: 1, sz: 1 };
}
export function defaultHutShelter(): HutShelterLocal {
  return { x: 0, y: 0, z: 0, yaw: 0, rx: 0, rz: 0, w: 4.2, h: 2.8, d: 3.8, storm: true, tempOn: false, temp: 0, stamOn: false, stam: 0, hpOn: false, hp: 0 };
}
/** Slot 1: four corner posts. Extra wall logs are added in the editor. */
export function defaultHut(): HutBlueprint {
  const post = (x: number, z: number) => hutPose(x, 1.2, z, 0, 0, Math.PI / 2);
  return {
    corners: [post(-1.55, -1.25), post(1.55, -1.25), post(-1.55, 1.25), post(1.55, 1.25)],
    slots: [],
    shelter: defaultHutShelter(),
    bench: null,
  };
}
function numIn(v: unknown, lim: number) { return typeof v === 'number' && isFinite(v) && Math.abs(v) <= lim; }
function parseHutPose(raw: unknown): HutPose | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (!numIn(o.x, 40) || !numIn(o.y, 40) || !numIn(o.z, 40)) return null;
  const ang = (k: string) => numIn(o[k], 20) ? o[k] as number : 0;
  const sc = (k: string) => numIn(o[k], 12) ? Math.min(8, Math.max(0.05, Math.abs(o[k] as number))) : 1;
  return { x: o.x as number, y: o.y as number, z: o.z as number, rx: ang('rx'), ry: ang('ry'), rz: ang('rz'), sx: sc('sx'), sy: sc('sy'), sz: sc('sz') };
}
function parseHutPoses(raw: unknown, max: number): HutPose[] | null {
  if (!Array.isArray(raw)) return null;
  const out: HutPose[] = [];
  for (const it of raw) {
    const p = parseHutPose(it);
    if (p) out.push(p);
    if (out.length >= max) break;
  }
  return out;
}
export function parseHut(raw: unknown): HutBlueprint | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const corners = parseHutPoses(o.corners, 4);
  if (!corners || corners.length !== 4) return null;
  const slots = parseHutPoses(o.slots, 200) ?? [];
  const sh = (o.shelter && typeof o.shelter === 'object') ? o.shelter as Record<string, unknown> : null;
  const shelter = defaultHutShelter();
  if (sh) {
    const ang = (k: string) => numIn(sh[k], 20) ? sh[k] as number : 0;
    const rate = (k: string) => numIn(sh[k], 2) ? Math.max(-0.5, Math.min(0.5, sh[k] as number)) : 0;
    if (numIn(sh.x, 40)) shelter.x = sh.x as number;
    if (numIn(sh.y, 40)) shelter.y = sh.y as number;
    if (numIn(sh.z, 40)) shelter.z = sh.z as number;
    shelter.yaw = ang('yaw'); shelter.rx = ang('rx'); shelter.rz = ang('rz');
    if (numIn(sh.w, 80)) shelter.w = Math.max(0.4, sh.w as number);
    if (numIn(sh.h, 40)) shelter.h = Math.max(0.4, sh.h as number);
    if (numIn(sh.d, 80)) shelter.d = Math.max(0.4, sh.d as number);
    shelter.storm = sh.storm !== false;
    shelter.tempOn = sh.tempOn === true; shelter.temp = rate('temp');
    shelter.stamOn = sh.stamOn === true; shelter.stam = rate('stam');
    shelter.hpOn = sh.hpOn === true; shelter.hp = rate('hp');
  }
  let bench: HutAnchor | null = null;
  if (o.bench && typeof o.bench === 'object') {
    const b = o.bench as Record<string, unknown>;
    if (numIn(b.x, 40) && numIn(b.y, 40) && numIn(b.z, 40)) bench = { x: b.x as number, y: b.y as number, z: b.z as number, ry: numIn(b.ry, 20) ? b.ry as number : 0 };
  }
  return { corners, slots, shelter, bench };
}
export interface Cleared { trees: boolean; rocks: boolean; plants: boolean }
export function defaultRifleGrip(): RifleGrip {
  return { bone: 'RightHand', p: [0, 0, 0], q: [-0.079197, -0.143697, 0.684089, 0.710705], s: [1, 1, 1] };
}
export interface SiteEdit { id: string; p?: number[]; q?: number[]; s?: number[]; del?: boolean; from?: string }
/** a house, tent, crate or campfire the editor moved: same shape as a site edit */
export type FixtureEdit = SiteEdit;
export interface HudPlace { x: number; y: number; s: number }
export interface HudBar { x: number; y: number; s: number; ix: number; iy: number; is: number }
export const HUD_BARS = ['hp', 'food', 'water', 'sta', 'warm'] as const;
export type HudBarId = typeof HUD_BARS[number];
/** screen layout. rel 2: x/y are percentages. Map and ring x/y are the center, so they stay aligned in a window and in fullscreen. basisW/basisH is the window where scale 1 was chosen; the graphics grow and shrink with the window from there. */
export interface HudLayout {
  map: HudPlace;
  ring: HudPlace;
  hint: { x: number; y: number };
  bars: Record<HudBarId, HudBar>;
  obj: HudPlace;
  zoom: number;
  clock: HudPlace;
  feed: HudPlace;
  banner: HudPlace;
  prompt: HudPlace;
  menu: HudPlace;
  hot: HudPlace;
  rel?: 1 | 2;
  basisW?: number;
  basisH?: number;
}
function pixelHud(): HudLayout {
  const bar = (): HudBar => ({ x: 0, y: 0, s: 1, ix: 0, iy: 0, is: 1 });
  return {
    map: { x: 50, y: 204, s: 1 },
    ring: { x: -16, y: 138, s: 1 },
    hint: { x: 118, y: 214 },
    bars: { hp: bar(), food: bar(), water: bar(), sta: bar(), warm: bar() },
    obj: { x: 12, y: 14, s: 1 },
    zoom: 1,
    clock: { x: 16, y: 12, s: 1 },
    feed: { x: 16, y: 158, s: 1 },
    banner: { x: 0, y: 16, s: 1 },
    prompt: { x: 0, y: 120, s: 1 },
    menu: { x: 14, y: 80, s: 1 },
    hot: { x: 14, y: 14, s: 1 },
  };
}
export function defaultHudLayout(): HudLayout {
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  const X = (px: number) => Math.round(px / w * 10000) / 100;
  const Y = (px: number) => Math.round(px / h * 10000) / 100;
  const L = pixelHud();
  L.map = { x: X(50 + 84), y: Y(204 + 84), s: 1 };
  L.ring = { x: X(-16 + 150), y: Y(138 + 150), s: 1 };
  L.obj = { x: X(12), y: Y(12), s: 1 };
  L.clock = { x: X(16), y: Y(12), s: 1 };
  L.feed = { x: X(16), y: Y(158), s: 1 };
  L.banner = { x: 0, y: Y(16), s: 1 };
  L.prompt = { x: 0, y: Y(120), s: 1 };
  L.menu = { x: X(14), y: Y(80), s: 1 };
  L.hot = { x: X(14), y: Y(14), s: 1 };
  L.basisW = w;
  L.basisH = h;
  L.rel = 2;
  return L;
}
function hudNum(v: unknown, a: number, b: number, f: number) {
  return typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : f;
}
export function parseHud(raw: unknown): HudLayout | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const rel = o.rel === 2 ? 2 : o.rel === 1 ? 1 : 0;
  const f = rel ? defaultHudLayout() : pixelHud();
  const span = rel ? [-40, 140] as const : [-1200, 2200] as const;
  const place = (src: unknown, d: HudPlace): HudPlace => {
    const p = (src && typeof src === 'object') ? src as Record<string, unknown> : {};
    return { x: hudNum(p.x, span[0], span[1], d.x), y: hudNum(p.y, span[0], span[1], d.y), s: hudNum(p.s, 0.35, 2.6, d.s) };
  };
  const bars = {} as HudLayout['bars'];
  const rawBars = (o.bars && typeof o.bars === 'object') ? o.bars as Record<string, unknown> : {};
  for (const id of HUD_BARS) {
    const p = (rawBars[id] && typeof rawBars[id] === 'object') ? rawBars[id] as Record<string, unknown> : {};
    bars[id] = {
      x: hudNum(p.x, -220, 220, 0), y: hudNum(p.y, -220, 220, 0), s: hudNum(p.s, 0.35, 2.6, 1),
      ix: hudNum(p.ix, -120, 120, 0), iy: hudNum(p.iy, -120, 120, 0), is: hudNum(p.is, 0.35, 2.6, 1),
    };
  }
  const h = (o.hint && typeof o.hint === 'object') ? o.hint as Record<string, unknown> : {};
  const out: HudLayout = {
    map: place(o.map, f.map),
    ring: place(o.ring, f.ring),
    hint: { x: hudNum(h.x, -80, 360, f.hint.x), y: hudNum(h.y, -80, 420, f.hint.y) },
    bars,
    obj: place(o.obj, f.obj),
    zoom: hudNum(o.zoom, 0.35, 4, 1),
    clock: place(o.clock, f.clock),
    feed: place(o.feed, f.feed),
    banner: place(o.banner, f.banner),
    prompt: place(o.prompt, f.prompt),
    menu: place(o.menu, f.menu),
    hot: place(o.hot, f.hot),
  };
  if (rel) out.rel = rel;
  if (typeof o.basisW === 'number' && isFinite(o.basisW)) out.basisW = Math.min(8000, Math.max(320, o.basisW));
  if (typeof o.basisH === 'number' && isFinite(o.basisH)) out.basisH = Math.min(8000, Math.max(320, o.basisH));
  return out;
}
export interface SkyWeather { kind: string; icon: string; wind: number; snow: number; fog: number; tempOff: number }
export interface GameCam { dist: number; yaw: number; pitch: number }
/** the one fixed shot outside: distance in metres, yaw and pitch in degrees. 45° / 56° is the original framing. */
export function defaultGameCam(): GameCam { return { dist: 36, yaw: 45, pitch: 56 }; }
export interface CustomFrame { time: number; bones: Record<string, [number, number, number, number]> }
export interface CustomClip {
  name: string;
  target: 'hero' | 'raider';
  category: 'pose' | 'anim';
  bodyMask: 'full' | 'upper';
  facingMode: 'keep' | 'faceTarget' | 'backToTarget';
  facingYawOffset: number;
  loop: boolean;
  duration: number;
  speed: number;
  fadeIn: number;
  fadeOut: number;
  frames: CustomFrame[];
  footIk?: boolean;
}
export interface LevelData { v: number; light: Record<PresetKey, LightPreset>; post: PostLook; hour: number | null; weather: SkyWeather | null; cam: GameCam; spawn: SpawnPoint | null; axe: AxeSpawn | null; pack: PackFit | null; rifle: Record<string, RifleGrip> | null; gear: GearBook | null; vehicle: VehicleSpawn | null; bed: BedLayout | null; trees: { edits: TreeEdit[]; added: TreeAdd[] }; clear: Cleared; mapScale: number; props: { edits: PropEdit[]; added: PropAdd[] }; models: { defs: ModelDef[]; placed: ModelPlace[] }; roads: RoadStroke[]; sculpt: SculptStroke[]; ramps: RampStroke[]; caves: CaveStroke[]; waters: WaterBody[]; grass: GrassStroke[]; snow: SnowStroke[]; walls: RockWall[]; gates: GateWall[]; shelters: ShelterZone[]; covers: CoverZone[]; hut: HutBlueprint | null; ents: EntPlace[]; entsInit: boolean; sites: SiteEdit[]; fixtures: FixtureEdit[]; nav: string; navBlock: boolean; hud: HudLayout | null; customLibrary: CustomClip[] | null }

export function defaultLight(): Record<PresetKey, LightPreset> {
  return {
    mattina: { h: 8, sunAz: 73, sunEl: 14, sunI: 2.5, sunCol: '#f4e2cc', moonAz: 220, moonEl: 30, moonI: 0, moonCol: '#8aa6d8', sky: '#b4c8e4', ground: '#8e9aae', ambI: 0.62, envI: 0.5, fogCol: '#b6c3d3', fogDen: 0.0045, exposure: 0.86, contrast: 1.08, sat: 0.86, cold: 0.6, shafts: 0.9 },
    pomeriggio: { h: 15, sunAz: 313, sunEl: 24, sunI: 2.8, sunCol: '#ffd6a0', moonAz: 220, moonEl: 30, moonI: 0, moonCol: '#8aa6d8', sky: '#cbcdd6', ground: '#a09a98', ambI: 0.6, envI: 0.5, fogCol: '#c9c2bc', fogDen: 0.004, exposure: 0.8, contrast: 1.1, sat: 0.95, cold: 0.32, shafts: 1.2 },
    sera: { h: 18, sunAz: 272, sunEl: 3, sunI: 1.1, sunCol: '#ff9654', moonAz: 140, moonEl: 8, moonI: 0.05, moonCol: '#8aa6d8', sky: '#6c7092', ground: '#3a4050', ambI: 0.34, envI: 0.28, fogCol: '#8c8090', fogDen: 0.0065, exposure: 1.0, contrast: 1.08, sat: 0.9, cold: 0.45, shafts: 1.4 },
    notte: { h: 22, sunAz: 270, sunEl: -20, sunI: 0, sunCol: '#ff9654', moonAz: 219, moonEl: 49, moonI: 0.2, moonCol: '#8aa6d8', sky: '#24365a', ground: '#1a2230', ambI: 0.08, envI: 0.1, fogCol: '#0d1626', fogDen: 0.008, exposure: 1.15, contrast: 1.08, sat: 0.84, cold: 0.6, shafts: 0 },
  };
}
export function emptyLevel(): LevelData { return { v: 1, light: defaultLight(), post: defaultPost(), hour: null, weather: null, cam: defaultGameCam(), spawn: null, axe: null, pack: null, rifle: null, gear: null, vehicle: null, bed: null, trees: { edits: [], added: [] }, clear: { trees: false, rocks: false, plants: false }, mapScale: 1, props: { edits: [], added: [] }, models: { defs: [], placed: [] }, roads: [], sculpt: [], ramps: [], caves: [], waters: [], grass: [], snow: [], walls: [], gates: [], shelters: [], covers: [], hut: null, ents: [], entsInit: false, sites: [], fixtures: [], nav: '', navBlock: true, hud: null, customLibrary: null }; }

/** the level in use; the editor changes it in place */
export const level: LevelData = emptyLevel();
const LS = 'valanga_editor';
export interface Store { active: LevelData | null; versions: { name: string; t: number; data: LevelData }[] }
export function readStore(): Store {
  try {
    const raw = localStorage.getItem(LS);
    if (!raw) return { active: null, versions: [] };
    const j = JSON.parse(raw);
    return { active: j && typeof j.active === 'object' ? j.active : null, versions: Array.isArray(j?.versions) ? j.versions : [] };
  } catch { return { active: null, versions: [] }; }
}
export function writeStore(s: Store) {
  try { localStorage.setItem(LS, JSON.stringify(s)); return true; } catch { return false; }
}
const STUDIO_BONE_OK = new Set(['Hips', 'Spine', 'Chest', 'UpperChest', 'Neck', 'Head', 'LeftShoulder', 'RightShoulder', 'LeftUpperArm', 'RightUpperArm', 'LeftLowerArm', 'RightLowerArm', 'LeftHand', 'RightHand', 'LeftUpperLeg', 'RightUpperLeg', 'LeftLowerLeg', 'RightLowerLeg', 'LeftFoot', 'RightFoot']);
function parseCustomLibrary(raw: unknown): CustomClip[] | null {
  if (!Array.isArray(raw)) return null;
  const out: CustomClip[] = [];
  const names = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object' || out.length >= 64) continue;
    const o = item as Record<string, unknown>;
    const name = typeof o.name === 'string' ? o.name.trim().slice(0, 48) : '';
    if (!name || names.has(name)) continue;
    const target = o.target === 'raider' ? 'raider' : o.target === 'hero' ? 'hero' : null;
    const category = o.category === 'anim' ? 'anim' : o.category === 'pose' ? 'pose' : null;
    if (!target || !category) continue;
    const frames: CustomFrame[] = [];
    if (Array.isArray(o.frames)) for (const fr of o.frames) {
      if (!fr || typeof fr !== 'object' || frames.length >= 32) continue;
      const f = fr as Record<string, unknown>;
      const time = typeof f.time === 'number' && isFinite(f.time) ? Math.max(0, Math.min(10, f.time)) : 0;
      const bones: Record<string, [number, number, number, number]> = {};
      if (f.bones && typeof f.bones === 'object') {
        for (const [bn, q] of Object.entries(f.bones as Record<string, unknown>)) {
          if (!STUDIO_BONE_OK.has(bn) || !Array.isArray(q) || q.length < 4) continue;
          const n = q.slice(0, 4).map((x) => typeof x === 'number' && isFinite(x) ? x : 0);
          if (n.length < 4) continue;
          bones[bn] = [n[0], n[1], n[2], n[3]];
        }
      }
      if (Object.keys(bones).length) frames.push({ time, bones });
    }
    frames.sort((a, b) => a.time - b.time);
    if (!frames.length) continue;
    if (category === 'pose') frames.splice(1);
    const num = (v: unknown, a: number, b: number, f: number) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : f;
    names.add(name);
    out.push({
      name,
      target,
      category,
      bodyMask: o.bodyMask === 'upper' ? 'upper' : 'full',
      facingMode: o.facingMode === 'faceTarget' || o.facingMode === 'backToTarget' ? o.facingMode : 'keep',
      facingYawOffset: num(o.facingYawOffset, -180, 180, 0),
      loop: o.loop === true,
      duration: num(o.duration, 0.2, 10, 1),
      speed: num(o.speed, 0.25, 2.5, 1),
      fadeIn: num(o.fadeIn, 0.15, 1.2, 0.35),
      fadeOut: num(o.fadeOut, 0.15, 1.2, 0.35),
      frames: category === 'pose' ? [{ time: 0, bones: frames[0].bones }] : frames,
      footIk: o.footIk !== false,
    });
  }
  return out.length ? out : null;
}
/** copy a loaded level into `level`, keeping defaults for anything missing or of the wrong type */
export function adopt(src: unknown) {
  const d = emptyLevel();
  const j = (src ?? {}) as Partial<LevelData>;
  if (j.light && typeof j.light === 'object') {
    for (const k of PRESET_KEYS) {
      const p = (j.light as unknown as Record<string, Record<string, unknown>>)[k];
      if (!p) continue;
      const dp = d.light[k] as unknown as Record<string, unknown>;
      for (const f in dp) if (typeof p[f] === typeof dp[f]) dp[f] = p[f];
    }
  }
  if (j.trees && typeof j.trees === 'object') {
    if (Array.isArray(j.trees.edits)) d.trees.edits = j.trees.edits.filter((e) => e && typeof e.i === 'number');
    if (Array.isArray(j.trees.added)) d.trees.added = j.trees.added.filter((a) => a && Array.isArray(a.p) && Array.isArray(a.q) && Array.isArray(a.s)).map((a) => ({ type: (a.type === 'dead' ? 'dead' : 'pine') as TreeAdd['type'], p: a.p, q: a.q, s: a.s }));
  }
  if (j.props && typeof j.props === 'object') {
    if (Array.isArray(j.props.edits)) d.props.edits = j.props.edits.filter((e) => e && typeof e.l === 'number' && typeof e.i === 'number' && typeof e.k === 'string');
    if (Array.isArray(j.props.added)) d.props.added = j.props.added.filter((a) => a && typeof a.l === 'number' && Array.isArray(a.p) && a.p.length >= 3 && Array.isArray(a.q) && Array.isArray(a.s)).map((a) => ({ l: a.l, p: a.p.slice(0, 3), q: a.q.slice(0, 4), s: a.s.slice(0, 3), ...(a.del ? { del: true } : {}) }));
  }
  if (j.models && typeof j.models === 'object') {
    const D = defaultOpts() as unknown as Record<string, unknown>;
    if (Array.isArray(j.models.defs)) for (const m of j.models.defs) {
      if (!m || typeof m.id !== 'string' || typeof m.file !== 'string') continue;
      const o = defaultOpts() as unknown as Record<string, unknown>;
      const src = (m.opts ?? {}) as unknown as Record<string, unknown>;
      for (const f in D) if (typeof src[f] === typeof D[f]) o[f] = src[f];
      d.models.defs.push({ id: m.id, name: typeof m.name === 'string' ? m.name : m.id, file: m.file, opts: o as unknown as ModelOpts });
    }
    if (Array.isArray(j.models.placed)) d.models.placed = j.models.placed.filter((a) => a && typeof a.id === 'string' && Array.isArray(a.p) && Array.isArray(a.q) && Array.isArray(a.s))
      .map((a) => {
        const o: ModelPlace = { id: a.id, p: a.p, q: a.q, s: a.s };
        if (a.explorable === true) o.explorable = true;
        if (a.noCol === true) o.noCol = true;
        if (a.pickup === true) o.pickup = true;
        if (a.pickup === false) o.pickup = false;
        if (typeof a.item === 'string') o.item = a.item;
        if (a.container === true) o.container = true;
        if (a.container === false) o.container = false;
        if (a.physics === true) o.physics = true;
        if (a.physics === false) o.physics = false;
        if (a.random === true) o.random = true;
        if (a.random === false) o.random = false;
        if (Array.isArray(a.lootItems)) o.lootItems = a.lootItems.filter((x: unknown) => typeof x === 'string');
        return o;
      });
  }
  if (Array.isArray(j.roads)) d.roads = j.roads.filter((r) => r && typeof r.t === 'number' && typeof r.w === 'number' && Array.isArray(r.p) && r.p.length >= 2 && r.p.every((n) => typeof n === 'number' && isFinite(n)))
    .map((r) => ({ t: Math.max(0, Math.min(2, Math.round(r.t))), w: Math.max(1, Math.min(30, r.w)), g: r.g !== false, p: r.p.slice(0, r.p.length & ~1) }));
  if (Array.isArray(j.sculpt)) d.sculpt = j.sculpt.filter((r) => r && typeof r.h === 'number' && typeof r.r === 'number' && Array.isArray(r.p) && r.p.length >= 2 && r.p.every((n) => typeof n === 'number' && isFinite(n)))
    .map((r) => ({ s: Math.max(0, Math.min(2, Math.round(r.s || 0))), r: Math.max(0.5, Math.min(80, r.r)), h: Math.max(-30, Math.min(60, r.h)), a: typeof r.a === 'number' ? r.a : 0, p: r.p.slice(0, r.p.length & ~1) }));
  if (Array.isArray(j.ramps)) d.ramps = j.ramps.filter((r) => r && typeof r.ya === 'number' && typeof r.yb === 'number' && [r.ax, r.az, r.bx, r.bz, r.w, r.bank].every((n) => typeof n === 'number' && isFinite(n)))
    .map((r) => ({
      s: Math.max(0, Math.min(2, Math.round(r.s || 0))),
      w: Math.max(2, Math.min(12, r.w)),
      bank: Math.max(1.5, Math.min(10, r.bank)),
      h: Math.max(-8, Math.min(20, r.h || 0)),
      snap: r.snap === 0 ? 0 : 1,
      ya: r.ya, yb: r.yb, ax: r.ax, az: r.az, bx: r.bx, bz: r.bz,
    }));
  if (Array.isArray(j.caves)) {
    d.caves = [];
    for (const s of j.caves as { p?: unknown }[]) {
      if (!s || !Array.isArray(s.p)) continue;
      const src = s.p.filter((n): n is number => typeof n === 'number' && isFinite(n));
      const p: number[] = [];
      for (let i = 0; i + 9 < src.length; i += 10) {
        const r = Math.max(0.8, Math.min(14, src[i + 8]));
        const dep = Math.max(0.8, Math.min(30, src[i + 9]));
        let ix = src[i + 3], iz = src[i + 4];
        const hl = Math.hypot(ix, iz) || 1;
        ix /= hl; iz /= hl;
        let nx = src[i + 5], ny = src[i + 6], nz = src[i + 7];
        const nl = Math.hypot(nx, ny, nz) || 1;
        p.push(+src[i].toFixed(3), +src[i + 1].toFixed(3), +src[i + 2].toFixed(3), +ix.toFixed(4), +iz.toFixed(4), +(nx / nl).toFixed(4), +(ny / nl).toFixed(4), +(nz / nl).toFixed(4), +r.toFixed(2), +dep.toFixed(2));
      }
      if (p.length >= 10) d.caves.push({ p });
    }
  }
  if (Array.isArray(j.waters)) d.waters = j.waters.filter((w) => w && typeof w.waterLevel === 'number' && isFinite(w.waterLevel) && Array.isArray(w.min) && Array.isArray(w.max) && w.min.length >= 3 && w.max.length >= 3 && [...w.min, ...w.max].every((n) => typeof n === 'number' && isFinite(n)))
    .map((w) => ({ waterLevel: w.waterLevel, min: [w.min[0], w.min[1], w.min[2]] as [number, number, number], max: [w.max[0], w.max[1], w.max[2]] as [number, number, number] }));
  if (Array.isArray(j.grass)) d.grass = j.grass.filter((g) => g && typeof g.r === 'number' && Array.isArray(g.p) && g.p.length >= 2 && g.p.every((n) => typeof n === 'number' && isFinite(n)))
    .map((g) => ({ r: Math.max(0.4, Math.min(30, g.r)), d: Math.max(0, Math.min(1, typeof g.d === 'number' ? g.d : 0.5)), sc: Math.max(0.2, Math.min(3, typeof g.sc === 'number' ? g.sc : 1)), e: g.e ? 1 : 0, p: g.p.slice(0, g.p.length & ~1) }));
  if (Array.isArray(j.snow)) d.snow = j.snow.filter((s) => s && typeof s.w === 'number' && typeof s.h === 'number' && Array.isArray(s.p) && s.p.length >= 2 && s.p.every((n) => typeof n === 'number' && isFinite(n)))
    .map((s) => ({ sh: Math.max(0, Math.min(3, Math.round(s.sh || 0))), w: Math.max(0.01, Math.min(10, s.w)), h: Math.max(0, Math.min(48, s.h)), e: s.e ? 1 : 0, a: typeof s.a === 'number' && isFinite(s.a) ? s.a : 0, seed: typeof s.seed === 'number' && isFinite(s.seed) ? s.seed : 1, p: s.p.slice(0, s.p.length & ~1) }));
  if (Array.isArray(j.sites)) d.sites = j.sites.filter((s) => s && typeof s.id === 'string').map((s) => ({ id: s.id, ...(Array.isArray(s.p) ? { p: s.p.slice(0, 3) } : {}), ...(Array.isArray(s.q) ? { q: s.q.slice(0, 4) } : {}), ...(Array.isArray(s.s) ? { s: s.s.slice(0, 3) } : {}), ...(s.del ? { del: true } : {}), ...(typeof s.from === 'string' ? { from: s.from } : {}) }));
  if (Array.isArray(j.fixtures)) d.fixtures = j.fixtures.filter((s) => s && typeof s.id === 'string').map((s) => ({ id: s.id, ...(Array.isArray(s.p) ? { p: s.p.slice(0, 3) } : {}), ...(Array.isArray(s.q) ? { q: s.q.slice(0, 4) } : {}), ...(Array.isArray(s.s) ? { s: s.s.slice(0, 3) } : {}), ...(s.del ? { del: true } : {}) }));
  if (Array.isArray(j.walls)) {
    const keys = ['x', 'y', 'z', 'yaw', 'w', 'h'] as const;
    d.walls = j.walls.filter((w): w is RockWall => !!w && typeof w.id === 'string' && keys.every((k) => typeof w[k] === 'number' && isFinite(w[k])))
      .map((w) => {
        const o = w as RockWall & { rx?: number; rz?: number; deck?: boolean };
        const ang = (v: unknown) => typeof v === 'number' && isFinite(v) ? v : 0;
        return { id: o.id, x: o.x, y: o.y, z: o.z, yaw: o.yaw, rx: ang(o.rx), rz: ang(o.rz), w: Math.max(1.2, Math.min(40, o.w)), h: Math.max(1.2, Math.min(40, o.h)), ...(o.deck === true ? { deck: true as const } : {}) };
      });
  }
  if (Array.isArray(j.gates)) {
    const keys = ['x', 'y', 'z', 'yaw', 'w', 'h', 'd'] as const;
    d.gates = j.gates.filter((w): w is GateWall => !!w && typeof w.id === 'string' && keys.every((k) => typeof (w as GateWall)[k] === 'number' && isFinite((w as GateWall)[k])))
      .map((w) => {
        const ang = (v: unknown) => typeof v === 'number' && isFinite(v) ? v : 0;
        const msg = typeof w.msg === 'string' ? w.msg.slice(0, 180) : '';
        return {
          id: w.id, x: w.x, y: w.y, z: w.z, yaw: w.yaw, rx: ang(w.rx), rz: ang(w.rz),
          w: Math.max(0.4, Math.min(80, w.w)), h: Math.max(0.4, Math.min(40, w.h)), d: Math.max(0.05, Math.min(30, w.d)),
          ...(w.msgOn ? { msgOn: true as const } : {}),
          ...(msg ? { msg } : {}),
        };
      });
  }
  if (Array.isArray(j.shelters)) {
    const keys = ['x', 'y', 'z', 'yaw', 'w', 'h', 'd'] as const;
    const rate = (v: unknown) => typeof v === 'number' && isFinite(v) ? Math.max(-0.5, Math.min(0.5, v)) : 0;
    d.shelters = j.shelters.filter((w): w is ShelterZone => !!w && typeof w.id === 'string' && keys.every((k) => typeof (w as ShelterZone)[k] === 'number' && isFinite((w as ShelterZone)[k])))
      .map((w) => {
        const ang = (v: unknown) => typeof v === 'number' && isFinite(v) ? v : 0;
        return {
          id: w.id, x: w.x, y: w.y, z: w.z, yaw: w.yaw, rx: ang(w.rx), rz: ang(w.rz),
          w: Math.max(0.8, Math.min(80, w.w)), h: Math.max(0.8, Math.min(40, w.h)), d: Math.max(0.8, Math.min(80, w.d)),
          cave: w.cave === true, storm: w.storm !== false,
          tempOn: w.tempOn === true, temp: rate(w.temp),
          stamOn: w.stamOn === true, stam: rate(w.stam),
          hpOn: w.hpOn === true, hp: rate(w.hp),
          zoom: w.zoom === true,
        };
      });
  }
  if (Array.isArray(j.covers)) {
    const keys = ['x', 'y', 'z', 'yaw', 'w', 'h', 'd'] as const;
    d.covers = j.covers.filter((w): w is CoverZone => !!w && typeof w.id === 'string' && keys.every((k) => typeof (w as CoverZone)[k] === 'number' && isFinite((w as CoverZone)[k])))
      .map((w) => {
        const ang = (v: unknown) => typeof v === 'number' && isFinite(v) ? v : 0;
        return {
          id: w.id, x: w.x, y: w.y, z: w.z, yaw: w.yaw, rx: ang(w.rx), rz: ang(w.rz),
          w: Math.max(0.8, Math.min(40, w.w)), h: Math.max(0.8, Math.min(12, w.h)), d: Math.max(0.6, Math.min(20, w.d)),
        };
      });
  }
  d.hut = parseHut(j.hut);
  if (Array.isArray(j.ents)) for (const e of j.ents) {
    if (!e || typeof e.id !== 'string' || !ENT_KINDS.includes(e.k) || !Array.isArray(e.p) || e.p.length < 3 || !e.p.every((n) => typeof n === 'number' && isFinite(n))) continue;
    const D = ENT_DEFAULTS[e.k], o: Record<string, EntVal> = { ...D };
    const src = (e.o ?? {}) as Record<string, unknown>;
    for (const f in D) if (typeof src[f] === typeof D[f]) o[f] = src[f] as EntVal;
    const sz = Array.isArray(e.s) && e.s.length === 3 && e.s.every((n) => typeof n === 'number' && isFinite(n) && n > 0) ? e.s.slice() : [1, 1, 1];
    const ent: EntPlace = { id: e.id, k: e.k, name: typeof e.name === 'string' ? e.name : e.id, p: e.p.slice(0, 3), r: typeof e.r === 'number' && isFinite(e.r) ? e.r : 0, s: sz, o };
    const route = parsePatrol((e as { patrol?: unknown }).patrol);
    if (route) ent.patrol = route;
    d.ents.push(ent);
  }
  if (typeof j.entsInit === 'boolean') d.entsInit = j.entsInit;
  if (j.clear && typeof j.clear === 'object') for (const k of ['trees', 'rocks', 'plants'] as const) if (typeof j.clear[k] === 'boolean') d.clear[k] = j.clear[k];
  if (typeof j.mapScale === 'number' && isFinite(j.mapScale)) d.mapScale = Math.min(4, Math.max(1, j.mapScale));
  if (j.post && typeof j.post === 'object') {
    const src = j.post as unknown as Record<string, unknown>;
    const dp = d.post as unknown as Record<string, unknown>;
    for (const f in dp) if (typeof src[f] === typeof dp[f]) dp[f] = src[f];
  }
  if (j.spawn && typeof j.spawn === 'object') {
    const s = j.spawn as unknown as Record<string, unknown>;
    if (typeof s.x === 'number' && typeof s.z === 'number' && isFinite(s.x) && isFinite(s.z)) d.spawn = { x: s.x, z: s.z, h: typeof s.h === 'number' && isFinite(s.h) ? s.h : 0 };
  }
  if (j.axe && typeof j.axe === 'object') {
    const s = j.axe as unknown as Record<string, unknown>;
    if (typeof s.x === 'number' && typeof s.z === 'number' && isFinite(s.x) && isFinite(s.z)) d.axe = { x: s.x, z: s.z, h: typeof s.h === 'number' && isFinite(s.h) ? s.h : 0 };
  }
  if (j.pack && typeof j.pack === 'object') {
    const pk = j.pack as unknown as Record<string, unknown>;
    const nums = (v: unknown, n: number, lo = -Infinity, hi = Infinity) => Array.isArray(v) && v.length === n && v.every((x) => typeof x === 'number' && isFinite(x) && x >= lo && x <= hi);
    if (typeof pk.bone === 'string' && (PACK_BONES as readonly string[]).includes(pk.bone) && nums(pk.p, 3, -5, 5) && nums(pk.q, 4, -2, 2) && nums(pk.s, 3, 0.02, 8)) {
      d.pack = { bone: pk.bone, p: (pk.p as number[]).slice(), q: (pk.q as number[]).slice(), s: (pk.s as number[]).slice() };
    }
  }
  if (j.rifle && typeof j.rifle === 'object') {
    const nums = (v: unknown, n: number, lo = -Infinity, hi = Infinity) => Array.isArray(v) && v.length === n && v.every((x) => typeof x === 'number' && isFinite(x) && x >= lo && x <= hi);
    const out: Record<string, RifleGrip> = {};
    for (const [k, raw] of Object.entries(j.rifle as Record<string, unknown>)) {
      if (!raw || typeof raw !== 'object') continue;
      const g = raw as Record<string, unknown>;
      if (typeof g.bone !== 'string' || !(RIFLE_BONES as readonly string[]).includes(g.bone)) continue;
      if (!nums(g.p, 3, -5, 5) || !nums(g.q, 4, -2, 2) || !nums(g.s, 3, 0.02, 8)) continue;
      const grip: RifleGrip = { bone: g.bone, p: (g.p as number[]).slice(), q: (g.q as number[]).slice(), s: (g.s as number[]).slice() };
      if (g.freezeArms === true) grip.freezeArms = true;
      if (g.freezeRight === true || g.freezeRight === false) grip.freezeRight = g.freezeRight === true;
      if (g.freezeLeft === true || g.freezeLeft === false) grip.freezeLeft = g.freezeLeft === true;
      if (Array.isArray(g.freezeBones)) {
        const bones = g.freezeBones.filter((n): n is string => typeof n === 'string' && (ARM_BONES as readonly string[]).includes(n));
        if (bones.length) grip.freezeBones = [...new Set(bones)];
      }
      if (typeof g.laserH === 'number' && isFinite(g.laserH)) grip.laserH = Math.max(-0.8, Math.min(1.2, g.laserH));
      if (g.laserGun === true) grip.laserGun = true;
      if (typeof g.laserLen === 'number' && isFinite(g.laserLen)) grip.laserLen = Math.max(0.05, Math.min(12, g.laserLen));
      if (g.arms && typeof g.arms === 'object') {
        const arms: Record<string, ArmPose> = {};
        for (const [bn, raw] of Object.entries(g.arms as Record<string, unknown>)) {
          if (!/^[A-Za-z0-9_]{1,48}$/.test(bn) || !raw || typeof raw !== 'object') continue;
          const a = raw as Record<string, unknown>;
          if (!nums(a.q, 4, -2, 2) || !nums(a.p, 3, -5, 5)) continue;
          arms[bn] = { p: (a.p as number[]).slice(), q: (a.q as number[]).slice() };
        }
        if (Object.keys(arms).length) grip.arms = arms;
      }
      const swing = parseSwing(g.swing);
      if (swing) grip.swing = swing;
      out[k] = grip;
    }
    if (Object.keys(out).length) d.rifle = out;
  }
  const takeGrips = (raw: unknown) => {
    const grips: Record<string, RifleGrip> = {};
    if (!raw || typeof raw !== 'object') return grips;
    const nums = (v: unknown, n: number, lo = -Infinity, hi = Infinity) => Array.isArray(v) && v.length === n && v.every((x) => typeof x === 'number' && isFinite(x) && x >= lo && x <= hi);
    for (const [k, item] of Object.entries(raw as Record<string, unknown>)) {
      if (!item || typeof item !== 'object') continue;
      const g = item as Record<string, unknown>;
      if (typeof g.bone !== 'string' || !(RIFLE_BONES as readonly string[]).includes(g.bone)) continue;
      if (!nums(g.p, 3, -5, 5) || !nums(g.q, 4, -2, 2) || !nums(g.s, 3, 0.02, 8)) continue;
      const grip: RifleGrip = { bone: g.bone, p: (g.p as number[]).slice(), q: (g.q as number[]).slice(), s: (g.s as number[]).slice() };
      if (g.freezeArms === true) grip.freezeArms = true;
      if (g.freezeRight === true || g.freezeRight === false) grip.freezeRight = g.freezeRight === true;
      if (g.freezeLeft === true || g.freezeLeft === false) grip.freezeLeft = g.freezeLeft === true;
      if (Array.isArray(g.freezeBones)) {
        const bones = g.freezeBones.filter((n): n is string => typeof n === 'string' && (ARM_BONES as readonly string[]).includes(n));
        if (bones.length) grip.freezeBones = [...new Set(bones)];
      }
      if (typeof g.laserH === 'number' && isFinite(g.laserH)) grip.laserH = Math.max(-0.8, Math.min(1.2, g.laserH));
      if (g.laserGun === true) grip.laserGun = true;
      if (typeof g.laserLen === 'number' && isFinite(g.laserLen)) grip.laserLen = Math.max(0.05, Math.min(12, g.laserLen));
      if (g.arms && typeof g.arms === 'object') {
        const arms: Record<string, ArmPose> = {};
        for (const [bn, ar] of Object.entries(g.arms as Record<string, unknown>)) {
          if (!/^[A-Za-z0-9_]{1,48}$/.test(bn) || !ar || typeof ar !== 'object') continue;
          const a = ar as Record<string, unknown>;
          if (!nums(a.q, 4, -2, 2) || !nums(a.p, 3, -5, 5)) continue;
          arms[bn] = { p: (a.p as number[]).slice(), q: (a.q as number[]).slice() };
        }
        if (Object.keys(arms).length) grip.arms = arms;
      }
      const swing = parseSwing(g.swing);
      if (swing) grip.swing = swing;
      grips[k] = grip;
    }
    return grips;
  };
  if (!d.rifle && j.rifle) d.rifle = takeGrips(j.rifle);
  if (j.gear && typeof j.gear === 'object') {
    const g = j.gear as { player?: { rifle?: unknown; axe?: unknown; bow?: unknown; arrow?: unknown }; enemy?: { rifle?: unknown; axe?: unknown } };
    const book = emptyGear();
    book.player.rifle = takeGrips(g.player?.rifle);
    book.player.axe = takeGrips(g.player?.axe);
    book.player.bow = takeGrips(g.player?.bow);
    book.player.arrow = takeGrips(g.player?.arrow);
    book.enemy.rifle = takeGrips(g.enemy?.rifle);
    book.enemy.axe = takeGrips(g.enemy?.axe);
    if (!Object.keys(book.player.rifle).length && d.rifle) book.player.rifle = d.rifle;
    d.gear = book;
  } else if (d.rifle) {
    d.gear = emptyGear();
    d.gear.player.rifle = d.rifle;
  }
  if (j.vehicle && typeof j.vehicle === 'object') {
    const s = j.vehicle as unknown as Record<string, unknown>;
    if (typeof s.x === 'number' && typeof s.z === 'number' && isFinite(s.x) && isFinite(s.z) && Math.abs(s.x) < 8000 && Math.abs(s.z) < 8000) {
      const h = typeof s.h === 'number' && isFinite(s.h) ? s.h : -0.6;
      const sc = typeof s.s === 'number' && isFinite(s.s) ? Math.min(4, Math.max(0.25, s.s)) : 1;
      d.vehicle = { x: s.x, z: s.z, h, s: sc };
    }
  }
  if (j.bed && typeof j.bed === 'object') {
    const raw = j.bed as { logs?: unknown; crates?: unknown };
    const take = (arr: unknown, n: number, fallback: BedSlot[]) => {
      const out: BedSlot[] = [];
      if (Array.isArray(arr)) for (const s of arr) {
        if (!s || typeof s !== 'object') continue;
        const o = s as Record<string, unknown>;
        const num = (k: string) => typeof o[k] === 'number' && isFinite(o[k] as number) && Math.abs(o[k] as number) < 30;
        if (!num('x') || !num('y') || !num('z')) continue;
        out.push({
          x: o.x as number, y: o.y as number, z: o.z as number,
          rx: num('rx') ? o.rx as number : 0, ry: num('ry') ? o.ry as number : 0, rz: num('rz') ? o.rz as number : 0,
        });
        if (out.length >= n) break;
      }
      while (out.length < n) out.push({ ...fallback[out.length] });
      return out;
    };
    const dfl = defaultBed();
    const sc = (v: unknown) => typeof v === 'number' && isFinite(v) ? Math.min(2.5, Math.max(0.3, v)) : 1;
    d.bed = { logs: take(raw.logs, BED_LOGS, dfl.logs), crates: take(raw.crates, BED_CRATES, dfl.crates), logS: sc((raw as { logS?: unknown }).logS), crateS: sc((raw as { crateS?: unknown }).crateS) };
  }
  if (j.cam && typeof j.cam === 'object') {
    const c = j.cam as unknown as Record<string, unknown>;
    const n = (k: string, a: number, b: number, f: number) => (typeof c[k] === 'number' && isFinite(c[k] as number) ? Math.min(b, Math.max(a, c[k] as number)) : f);
    const f = defaultGameCam();
    d.cam = { dist: n('dist', 8, 70, f.dist), yaw: ((n('yaw', -720, 720, f.yaw) % 360) + 360) % 360, pitch: n('pitch', 12, 78, f.pitch) };
  }
  if (typeof j.hour === 'number' && isFinite(j.hour)) d.hour = ((j.hour % 24) + 24) % 24;
  if (j.weather && typeof j.weather === 'object') {
    const w = j.weather as unknown as Record<string, unknown>;
    const num = (k: string) => typeof w[k] === 'number' && isFinite(w[k] as number);
    if (typeof w.kind === 'string' && num('wind') && num('snow') && num('fog') && num('tempOff')) {
      d.weather = { kind: w.kind.slice(0, 40), icon: typeof w.icon === 'string' ? w.icon.slice(0, 8) : '', wind: w.wind as number, snow: w.snow as number, fog: w.fog as number, tempOff: w.tempOff as number };
    }
  }
  if (typeof j.nav === 'string' && j.nav.length < 8000000) d.nav = j.nav;
  d.navBlock = j.navBlock === false ? false : true;
  d.hud = parseHud(j.hud);
  d.customLibrary = parseCustomLibrary((j as { customLibrary?: unknown }).customLibrary);
  level.v = 1; level.light = d.light; level.post = d.post; level.hour = d.hour; level.weather = d.weather; level.cam = d.cam; level.spawn = d.spawn; level.axe = d.axe; level.pack = d.pack; level.rifle = d.rifle; level.gear = d.gear; level.vehicle = d.vehicle; level.bed = d.bed; level.trees = d.trees; level.clear = d.clear; level.mapScale = d.mapScale; level.props = d.props; level.models = d.models; level.roads = d.roads; level.sculpt = d.sculpt; level.ramps = d.ramps; level.caves = d.caves; level.waters = d.waters; level.grass = d.grass; level.snow = d.snow; level.walls = d.walls; level.gates = d.gates; level.shelters = d.shelters; level.covers = d.covers; level.hut = d.hut; level.ents = d.ents; level.entsInit = d.entsInit; level.sites = d.sites; level.fixtures = d.fixtures; level.nav = d.nav; level.navBlock = d.navBlock; level.hud = d.hud; level.customLibrary = d.customLibrary;
}
export function snapshot(): LevelData { return JSON.parse(JSON.stringify(level)); }

/** a saved world file, not the empty placeholder */
function isWorld(b: unknown): boolean {
  if (!b || typeof b !== 'object') return false;
  const o = b as Record<string, unknown>;
  return !!(o.light || o.sculpt || o.ramps || o.caves || o.roads || o.models || o.trees || o.grass || o.snow || o.ents || o.props || o.walls || o.gates || o.shelters || o.covers || o.hut || o.sites || o.fixtures || o.nav);
}
/** at boot the file written by Salva il mondo IS the game. A leftover copy in this browser must not cover it. */
export async function loadLevel() {
  let baked: unknown = null;
  const pull = async (url: string) => {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) return null;
    return await r.json();
  };
  try { baked = await pull('/__level?t=' + Date.now()); } catch { /* dev endpoint down */ }
  if (!isWorld(baked)) {
    try { const file = await pull('assets/level/edits.json?t=' + Date.now()); if (isWorld(file) || baked == null) baked = file; } catch { /* no baked edits */ }
  }
  const st = readStore();
  adopt(isWorld(baked) ? baked : (st.active ?? baked));
  return { baked, local: !isWorld(baked) && !!st.active };
}
export let bakedLevel: unknown = null;
export function setBaked(b: unknown) { bakedLevel = b; }
