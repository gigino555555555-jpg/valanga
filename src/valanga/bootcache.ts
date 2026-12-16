// Everything the valley, the player and the F9 editor will ask for, fetched once before the menu.
import * as THREE from 'three';
import { ICON_FILES } from './icons';
import { EDITOR_ASSETS, MAP_PREVIEWS } from './mapassets';
import { BUILDING_LIB } from './buildings';
import { level } from './leveldata';

export const assetCache = new Map<string, ArrayBuffer | HTMLImageElement>();

const HERO_ANIMS = ['Idle', 'Walk', 'Jog', 'Sprint', 'Carry', 'Chop', 'Attack', 'Axe', 'Drive', 'PickUp', 'Death', 'Wake', 'Torch', 'Hit', 'Bandage', 'Eat', 'Fix', 'Tired', 'Aim', 'Shoot', 'Interact', 'Stagger', 'DeepWalk', 'ClimbUp', 'ClimbDown', 'ClimbTop'];
const RAIDER_ANIMS = ['Idle', 'Walk', 'Jog', 'Attack', 'Hit', 'Death', 'Aim', 'Shoot'];
const CHARS = ['hero', 'raider', 'wolf', 'deer', 'bear', 'boar', 'rabbit'];
const PBR = ['bark014', 'planks025c', 'rock022', 'woodsiding006'];

function collect(): string[] {
  const urls = new Set<string>();
  const add = (u: string | undefined | null) => {
    if (!u || u.startsWith('local:') || u.startsWith('blob:') || u.startsWith('data:')) return;
    urls.add(u.replace(/^\//, ''));
  };
  add('assets/ui/menu_bg.jpg');
  for (const f of ICON_FILES) add('assets/ui/items/' + f);
  for (const c of CHARS) add(`assets/characters/${c}/${c}.glb`);
  add('assets/props/vehicles/offroad.glb');
  add('assets/materials/drygrass.png');
  add('erba_secca.png');
  for (const f of ['axe', 'campfire', 'backpack', 'rifle', 'bow', 'arrow', 'pine', 'pine_lo', 'pioppo', 'dead_pine', 'bush', 'stone', 'twigs', 'log', 'crate', 'log_wall', 'crates_stack', 'rock_snow', 'rock_bare', 'sleeping_bag', 'fence']) add('assets/models/' + f + '.glb');
  for (const n of HERO_ANIMS) add(`assets/anims/hero/${n}.json`);
  for (const n of RAIDER_ANIMS) add(`assets/anims/raider/${n}.json`);
  for (const id of PBR) for (const m of ['color.jpg', 'normal_gl.jpg', 'roughness.jpg', 'ao.jpg']) add(`assets/materials/${id}/${m}`);
  for (const u of [
    'assets/materials/roadpack/color.jpg', 'assets/materials/roadpack/normal_rough.jpg', 'assets/materials/roadpack/noise.png',
    'assets/materials/snowfull/color.jpg', 'assets/materials/snowfull/normal_rough.jpg',
    'assets/materials/snowthin/color.jpg', 'assets/materials/snowthin/normal_rough.jpg',
    'assets/materials/snow008a/ao.jpg', 'assets/materials/userrock/color.jpg', 'assets/materials/userrock/normal_height.png',
    'assets/materials/ice/color.png', 'assets/materials/ice/normal.png', 'assets/materials/ice/roughness.png', 'assets/materials/ice/depth.png',
  ]) add(u);
  for (const a of EDITOR_ASSETS) { add(a.file); add(a.preview); if (a.poly) add(a.col); }
  for (const p of MAP_PREVIEWS) add(p.src);
  for (const b of BUILDING_LIB) add(b.file);
  for (const d of level.models.defs) add(d.file);
  for (const id of ['lib_cassa', 'lib_casse', 'lib_roccia', 'lib_roccia2', 'lib_sacco', 'lib_staccionata']) add(`assets/models/editor/col/${id}.bin`);
  return [...urls];
}

const isImage = (u: string) => /\.(png|jpe?g|webp)$/i.test(u);

/** Fetch every known asset into memory. GLBs stay in THREE.Cache so the loaders do not download them again. */
export async function preloadAssetCache(onProgress: (f: number) => void) {
  THREE.Cache.enabled = true;
  const urls = collect();
  const total = Math.max(1, urls.length);
  let done = 0;
  onProgress(0);
  const pending = urls.slice();
  const one = async (url: string) => {
    try {
      const key = `file:${url}`;
      if (assetCache.has(url) || (!isImage(url) && THREE.Cache.get(key))) return;
      if (isImage(url)) {
        const img = new Image();
        img.decoding = 'async';
        await new Promise<void>((res) => { img.onload = () => res(); img.onerror = () => res(); img.src = url; });
        if (img.complete && img.naturalWidth > 0) assetCache.set(url, img);
      } else {
        const r = await fetch(url);
        if (r.ok) {
          const buf = await r.arrayBuffer();
          THREE.Cache.add(key, buf);
          assetCache.set(url, buf);
        }
      }
    } catch { /* a missing file must not stop the valley */ }
  };
  const lane = async () => {
    for (;;) {
      const url = pending.pop();
      if (!url) return;
      await one(url);
      done++;
      onProgress(done / total);
    }
  };
  const lanes = Math.min(6, pending.length);
  await Promise.all(Array.from({ length: lanes }, () => lane()));
  onProgress(1);
}
