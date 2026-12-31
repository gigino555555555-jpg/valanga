/** Campfire cube shadow: two frames at 60 Hz, so a 144 Hz display does not redraw on every refresh. */
const FIRE_SLOT = 0.031;

/** Sun and moon share one shadow map. Same rate standing still, walking or running. */
export const SUN_SHADOW_HZ = 25;
export const SUN_SHADOW_SLOT = 1 / SUN_SHADOW_HZ;

/** When the sun/moon shadow map is worth redrawing.
 *  Steady 25 Hz whenever the clock is running, so an idle pose does not freeze and then pop.
 *  A teleport draws now. A frozen clock (pause) stays quiet unless the camera actually moved (the editor). */
export function sunShadowDue(moved2: number, _turned: boolean, held: number, dt: number): boolean {
  if (moved2 > 2.25) return true;
  if (!(dt > 0)) return moved2 > 1e-4;
  return held >= SUN_SHADOW_SLOT;
}

/** Keep the leftover past 1/25 s so the average stays 25 Hz instead of snapping down to the frame grid. */
export function sunShadowHoldAfter(held: number, moved2: number): number {
  if (moved2 > 2.25) return 0;
  const left = held - SUN_SHADOW_SLOT;
  return left > 0 ? left : 0;
}

/** The campfire is a point light: one update draws the world six times.
 *  Same 30 Hz cap, unless the flame itself jumps. A paused clock does not keep redrawing it. */
export function fireShadowDue(moved2: number, held: number, dt: number): boolean {
  if (moved2 > 0.0025) return true;
  if (!(dt > 0)) return false;
  return held >= FIRE_SLOT;
}
