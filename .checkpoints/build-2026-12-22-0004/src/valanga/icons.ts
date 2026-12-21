// Real studio photographs for every inventory item. The old procedural painter is gone.

const PHOTO: Record<string, string> = {
  axe: 'axe.png',
  rifle: 'rifle.png',
  ammo: 'ammo.png',
  bow: 'bow.png',
  arrow: 'arrow.png',
  torch: 'torch.png',
  stick: 'stick.png',
  firewood: 'firewood.png',
  stone: 'stone.png',
  cloth: 'cloth.png',
  hide: 'hide.png',
  rope: 'rope.png',
  wire: 'wire.png',
  scrap: 'scrap.png',
  powder: 'powder.png',
  raw: 'raw.png',
  cooked: 'cooked.png',
  can: 'can.png',
  snow: 'snow.png',
  bowl: 'bowl.png',
  water: 'water.png',
  tea: 'tea.png',
  herb: 'herb.png',
  bandage: 'bandage.png',
  jacket: 'jacket.png',
  fur: 'fur.png',
  suit: 'suit.png',
  backpack: 'backpack.png',
  bag: 'bag.png',
  battery: 'battery.png',
  parts: 'parts.png',
  fuel: 'fuel.png',
  kit: 'kit.png',
  hammer: 'hammer.png',
  snare: 'snare.png',
  // marks used only by the crafting list, not inventory stacks
  log: 'log.png',
  campfire: 'campfire.png',
  pine: 'pine.png',
  hut: 'hut.png',
  shelter: 'shelter.png',
};

export const ICON_FILES = Object.values(PHOTO);

export function itemIcon(id: string, turned = false): string {
  const file = PHOTO[id];
  if (!file) return '';
  const cls = turned ? 'itico turned' : 'itico';
  return `<img class="${cls}" src="/assets/ui/items/${file}" alt="" draggable="false" />`;
}

export function slotIcon(slot: 'jacket' | 'suit' | 'bag' | 'backpack'): string {
  return itemIcon(slot);
}
