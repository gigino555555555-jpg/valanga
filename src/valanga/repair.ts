// What the truck still needs. Inventory today; a future hand-carried stack counts too.
import { G } from './state';

function inHand(itemId: string) {
  const hand = (G as { inHand?: { id?: string; n?: number } | null }).inHand;
  if (!hand || hand.id !== itemId) return 0;
  return Math.max(0, hand.n ?? 1);
}
function carried(itemId: string) {
  return G.inv.count(itemId) + inHand(itemId);
}

/** true when the part is in the pack or in the hand, not yet (or also) bolted on */
export function hasRepairPart(itemId: string) {
  return carried(itemId) > 0;
}

/** installed pieces stay counted, so bolting one on does not drop the prompt back to zero */
export function repairPrompt() {
  const battery = (G.car.battery || hasRepairPart('battery')) ? 1 : 0;
  const parts = Math.min(2, G.car.parts + carried('parts'));
  const fuel = (G.car.fuelIn || hasRepairPart('fuel')) ? 1 : 0;
  return `Fuoristrada guasto — serve: Batteria ${battery}/1, Pezzi di ricambio ${parts}/2, Tanica di benzina ${fuel}/1`;
}
