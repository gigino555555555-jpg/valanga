// Item definitions, Tetris-style grid inventories and crafting recipes.
export interface ItemDef { id: string; name: string; w: number; h: number; stack: number; color: string; icon: string; desc: string; use?: string; wear?: WearSlot; insul?: number; }
export type WearSlot = 'jacket' | 'suit' | 'bag' | 'backpack';
export const ITEMS: Record<string, ItemDef> = {
  axe: { id: 'axe', name: 'Ascia da escursionista', w: 1, h: 3, stack: 1, color: '#7a5a3a', icon: '🪓', desc: 'Taglia alberi e si difende. Si consuma: affilala e riparala.' },
  stick: { id: 'stick', name: 'Rametti secchi', w: 1, h: 2, stack: 8, color: '#6b4f33', icon: '🥢', desc: 'Per torce, attrezzi e ripari. Il falò vuole legna da ardere.' },
  firewood: { id: 'firewood', name: 'Legna da ardere', w: 2, h: 1, stack: 8, color: '#6b3e24', icon: '🪵', desc: 'Pezzi di tronco. Accendono e alimentano il falò.' },
  bowl: { id: 'bowl', name: 'Ciotola di legno', w: 1, h: 1, stack: 1, color: '#8a6238', icon: '🥣', desc: 'Serve a sciogliere la neve al falò.' },
  snow: { id: 'snow', name: 'Neve raccolta', w: 1, h: 1, stack: 4, color: '#c8d8e8', icon: '❄️', desc: 'Da sciogliere al falò in una ciotola di legno.' },
  stone: { id: 'stone', name: 'Pietra', w: 1, h: 1, stack: 6, color: '#777', icon: '🪨', desc: 'Per falò e per affilare l\'ascia.' },
  herb: { id: 'herb', name: 'Erbe selvatiche', w: 1, h: 1, stack: 6, color: '#5a7040', icon: '🌿', desc: 'Medicinali: bende alle erbe e tisane.' },
  raw: { id: 'raw', name: 'Carne cruda', w: 2, h: 1, stack: 3, color: '#a33', icon: '🥩', desc: 'Va cotta al fuoco. Il suo odore attira i lupi!' },
  cooked: { id: 'cooked', name: 'Carne cotta', w: 2, h: 1, stack: 3, color: '#8a4a22', icon: '🍖', desc: 'Sazia molto.', use: 'eat' },
  can: { id: 'can', name: 'Scatoletta', w: 1, h: 1, stack: 4, color: '#889', icon: '🥫', desc: 'Cibo conservato.', use: 'eat' },
  water: { id: 'water', name: 'Acqua', w: 1, h: 1, stack: 3, color: '#6ab', icon: '💧', desc: 'Neve sciolta al fuoco.', use: 'drink' },
  tea: { id: 'tea', name: 'Tisana calda', w: 1, h: 1, stack: 3, color: '#a85', icon: '🍵', desc: 'Scalda il corpo e cura un po\'.', use: 'drink' },
  hide: { id: 'hide', name: 'Pelle', w: 2, h: 2, stack: 2, color: '#8a6a4a', icon: '🟫', desc: 'Per vestiti pesanti.' },
  cloth: { id: 'cloth', name: 'Stoffa', w: 1, h: 1, stack: 6, color: '#998877', icon: '🧶', desc: 'Per bende e torce.' },
  bandage: { id: 'bandage', name: 'Bende', w: 1, h: 1, stack: 4, color: '#ddd', icon: '🩹', desc: 'Curano le ferite.', use: 'heal' },
  torch: { id: 'torch', name: 'Torcia', w: 1, h: 2, stack: 1, color: '#c84', icon: '🔥', desc: 'Luce e un po\' di calore. Tiene lontani i lupi. [T]' },
  rifle: { id: 'rifle', name: 'Fucile da caccia', w: 1, h: 4, stack: 1, color: '#4a3a2a', icon: '🔫', desc: 'Potente ma rumoroso. Munizioni rarissime. [2]' },
  ammo: { id: 'ammo', name: 'Munizioni', w: 1, h: 1, stack: 10, color: '#b93', icon: '•', desc: 'Cartucce per il fucile.' },
  bow: { id: 'bow', name: 'Arco', w: 1, h: 3, stack: 1, color: '#6a4a28', icon: '🏹', desc: 'Silenzioso. Si consuma e poi si spezza: non si ripara, va rifatto. [3]' },
  arrow: { id: 'arrow', name: 'Frecce', w: 1, h: 2, stack: 20, color: '#8a7048', icon: '➳', desc: 'Quattro frecce per volta. Senza frecce l\'arco resta scarico.' },
  powder: { id: 'powder', name: 'Polvere da sparo', w: 1, h: 1, stack: 5, color: '#333', icon: '⚫', desc: 'Serve per costruire munizioni.' },
  scrap: { id: 'scrap', name: 'Rottami', w: 1, h: 1, stack: 6, color: '#776', icon: '⚙️', desc: 'Metallo per riparazioni e munizioni.' },
  wire: { id: 'wire', name: 'Cavi', w: 1, h: 1, stack: 6, color: '#a63', icon: '〰️', desc: 'Per trappole e batterie.' },
  battery: { id: 'battery', name: 'Batteria', w: 2, h: 2, stack: 1, color: '#333', icon: '🔋', desc: 'Serve al fuoristrada.' },
  parts: { id: 'parts', name: 'Pezzi di ricambio', w: 2, h: 1, stack: 2, color: '#556', icon: '🔧', desc: 'Il fuoristrada ne richiede 2.' },
  fuel: { id: 'fuel', name: 'Tanica di benzina', w: 2, h: 2, stack: 1, color: '#a22', icon: '⛽', desc: 'Carburante per il fuoristrada.' },
  jacket: { id: 'jacket', name: 'Giaccone imbottito', w: 2, h: 2, stack: 1, color: '#46505a', icon: '🧥', desc: 'Indossalo: resistenza al freddo +30%.', wear: 'jacket', insul: 0.3 },
  fur: { id: 'fur', name: 'Pelliccia', w: 2, h: 3, stack: 1, color: '#7a5a3a', icon: '🦺', desc: 'Indossala: resistenza al freddo +40%.', wear: 'jacket', insul: 0.4 },
  suit: { id: 'suit', name: 'Tuta termica', w: 2, h: 3, stack: 1, color: '#2a3a4a', icon: '🥼', desc: 'Strato termico: resistenza al freddo +35%.', wear: 'suit', insul: 0.35 },
  snare: { id: 'snare', name: 'Trappola', w: 2, h: 2, stack: 1, color: '#664', icon: '🪤', desc: 'Piazzala per catturare conigli.', use: 'place' },
  kit: { id: 'kit', name: 'Kit riparazione', w: 2, h: 1, stack: 2, color: '#669', icon: '🧰', desc: 'Ripara il fuoristrada.' },
  rope: { id: 'rope', name: 'Pezzo di corda', w: 1, h: 1, stack: 4, color: '#a8885a', icon: '🪢', desc: 'Corda robusta: serve per legare il martello.' },
  hammer: { id: 'hammer', name: 'Martello di pietra', w: 1, h: 2, stack: 1, color: '#6a6a66', icon: '🔨', desc: 'Pietra legata a un manico: serve per costruire e smontare baracche.' },
  backpack: { id: 'backpack', name: 'Zaino grande', w: 2, h: 2, stack: 1, color: '#554', icon: '🎒', desc: 'Si indossa sulle spalle. Da solo l\'inventario passa a 24 posti. Con la borsa, a 32.', wear: 'backpack' },
  bag: { id: 'bag', name: 'Borsa', w: 2, h: 2, stack: 1, color: '#6a5340', icon: '👜', desc: 'Si indossa. Da sola porta l\'inventario a 20 posti. Con lo zaino, insieme, a 32.', wear: 'bag' },
};
export interface Stack { id: string; n: number; x: number; y: number; rot: boolean; dur?: number; uid: number }
let UID = 1;
/** a fresh id for a stack loaded from a save */
export function newUid() { return UID++; }
export class Grid {
  items: Stack[] = [];
  constructor(public w: number, public h: number, public name = 'Inventario') {}
  size(s: { id: string; rot: boolean }) {
    const d = ITEMS[s.id];
    return s.rot ? { w: d.h, h: d.w } : { w: d.w, h: d.h };
  }
  fits(x: number, y: number, w: number, h: number, ignore?: Stack) {
    if (x < 0 || y < 0 || x + w > this.w || y + h > this.h) return false;
    for (const it of this.items) {
      if (it === ignore) continue;
      const s = this.size(it);
      if (x < it.x + s.w && x + w > it.x && y < it.y + s.h && y + h > it.y) return false;
    }
    return true;
  }
  at(x: number, y: number) {
    return this.items.find((it) => { const s = this.size(it); return x >= it.x && x < it.x + s.w && y >= it.y && y < it.y + s.h; });
  }
  count(id: string) { return this.items.filter((i) => i.id === id).reduce((a, b) => a + b.n, 0); }
  find(id: string) { return this.items.find((i) => i.id === id); }
  /** add n items; returns how many could not fit */
  add(id: string, n = 1, dur?: number): number {
    const d = ITEMS[id];
    for (const it of this.items) {
      if (n <= 0) break;
      if (it.id === id && it.n < d.stack) { const k = Math.min(n, d.stack - it.n); it.n += k; n -= k; }
    }
    while (n > 0) {
      const spot = this.freeSpot(id);
      if (!spot) break;
      const k = Math.min(n, d.stack);
      this.items.push({ id, n: k, x: spot.x, y: spot.y, rot: spot.rot, dur, uid: UID++ });
      n -= k;
    }
    return n;
  }
  freeSpot(id: string) {
    const d = ITEMS[id];
    for (const rot of [false, true]) {
      const w = rot ? d.h : d.w, h = rot ? d.w : d.h;
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.fits(x, y, w, h)) return { x, y, rot };
    }
    return null;
  }
  remove(id: string, n = 1) {
    for (let i = this.items.length - 1; i >= 0 && n > 0; i--) {
      const it = this.items[i];
      if (it.id !== id) continue;
      const k = Math.min(n, it.n);
      it.n -= k; n -= k;
      if (it.n <= 0) this.items.splice(i, 1);
    }
    return n === 0;
  }
  /** grow or shrink the grid, keeping items where they already sit */
  resize(w: number, h: number) { this.w = w; this.h = h; }
}
/** player inventory: 12 bare (4×3), 20 with the bag (5×4), 24 with the backpack (6×4), 32 with both (8×4) */
export function carrySize(pack: boolean, bag: boolean) {
  if (pack && bag) return { w: 8, h: 4 };
  if (pack) return { w: 6, h: 4 };
  if (bag) return { w: 5, h: 4 };
  return { w: 4, h: 3 };
}
export interface Recipe { id: string; name: string; needs: Record<string, number>; out?: [string, number]; fire?: boolean; logs?: number; place?: string; desc: string; special?: string; tools?: string[]; outdoor?: boolean; icon?: string }
export const RECIPES: Recipe[] = [
  { id: 'torch', name: 'Torcia', needs: { stick: 1, cloth: 1 }, out: ['torch', 1], desc: 'Luce, poco calore, spaventa i lupi.' },
  { id: 'campfire', name: 'Accendi un falò', needs: { firewood: 4, stone: 3 }, place: 'campfire', special: 'firegame', outdoor: true, desc: 'Quattro pezzi di legna da ardere e tre pietre. Calore forte entro pochi metri.' },
  { id: 'bowl', name: 'Ciotola di legno', needs: { stick: 3 }, tools: ['axe'], out: ['bowl', 1], desc: 'Intagliata con l\'ascia. Serve per sciogliere la neve.' },
  { id: 'snow', name: 'Raccogli neve', needs: {}, outdoor: true, out: ['snow', 1], desc: 'Una manciata di neve pulita da sciogliere.' },
  { id: 'hammer', name: 'Martello di pietra', needs: { stone: 1, stick: 2, rope: 1 }, out: ['hammer', 1], desc: 'Una pietra legata a un manico con la corda. Serve per costruire.' },
  { id: 'bow', name: 'Arco', needs: { rope: 2, stick: 5 }, out: ['bow', 1], desc: 'Due pezzi di corda e cinque rametti. Si usura e si spezza: non si ripara.' },
  { id: 'arrow', name: 'Frecce', needs: { stick: 2, stone: 2 }, out: ['arrow', 4], desc: 'Due rametti e due pietre: quattro frecce.' },
  { id: 'hut', name: 'Baracca di tronchi', needs: {}, logs: 5, tools: ['hammer'], place: 'hut', special: 'hut', outdoor: true, icon: '🛖', desc: 'Raggruppa 5 tronchi vicini, scegli dove sorgerà e martellala. Ripara un po\' dal freddo, di più con un fuoco vicino.' },
  { id: 'shelter', name: 'Riparo di tronchi', needs: { stick: 6 }, logs: 3, place: 'shelter', desc: 'Servono 3 tronchi a terra qui vicino. Ferma il vento.' },
  { id: 'bandage', name: 'Bende', needs: { cloth: 2 }, out: ['bandage', 1], desc: 'Curano 30 di salute.' },
  { id: 'hbandage', name: 'Bende alle erbe', needs: { cloth: 1, herb: 1 }, out: ['bandage', 1], desc: 'Bende con erbe medicinali.' },
  { id: 'sharpen', name: 'Affila l\'ascia', needs: { stone: 1 }, special: 'sharpen', desc: '+35 filo all\'ascia.' },
  { id: 'repairaxe', name: 'Ripara l\'ascia', needs: { stick: 2, cloth: 1, scrap: 1 }, special: 'repairaxe', desc: 'Manico e lama come nuovi.' },
  { id: 'snare', name: 'Trappola', needs: { stick: 3, wire: 1 }, out: ['snare', 1], desc: 'Cattura conigli col tempo.' },
  { id: 'fur', name: 'Pelliccia', needs: { hide: 3, cloth: 2 }, out: ['fur', 1], desc: 'Vestito pesante: +40% resistenza al gelo.' },
  { id: 'ammo', name: 'Munizioni', needs: { powder: 1, scrap: 1 }, out: ['ammo', 1], desc: 'Una cartuccia fatta a mano.' },
  { id: 'battery', name: 'Batteria di fortuna', needs: { scrap: 4, wire: 3 }, out: ['battery', 1], desc: 'Alternativa alla batteria della miniera.' },
  { id: 'kit', name: 'Kit riparazione', needs: { scrap: 2, wire: 1 }, out: ['kit', 1], desc: 'Ripara il fuoristrada di 40.' },
  { id: 'cook', name: 'Cuoci la carne', needs: { raw: 1 }, out: ['cooked', 1], fire: true, desc: 'Quaranta minuti sul falò. Girala con Q ogni 5 minuti, o si brucia.' },
  { id: 'melt', name: 'Sciogli la neve', needs: { snow: 1 }, tools: ['bowl'], out: ['water', 1], fire: true, desc: 'Al falò, nella ciotola: acqua da bere.' },
  { id: 'tea', name: 'Tisana calda', needs: { herb: 1, water: 1 }, tools: ['bowl'], out: ['tea', 1], fire: true, desc: 'Al falò, nella ciotola: scalda e cura.' },
];
