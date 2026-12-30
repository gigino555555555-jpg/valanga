/** Two frames at 60 Hz, so a 144 Hz display does not redraw the shadow on every refresh. */
const SLOT = 0.031;

/** When the sun shadow map is worth redrawing.
 *  moved2: metres squared from the last baked, texel-snapped target.
 *  A still player draws nothing. Walking tops out near 30 Hz.
 *  A teleport, a real sun swing, or a frozen clock that is still moving the camera (the editor) draws now. */
export function sunShadowDue(moved2: number, turned: boolean, held: number, dt: number): boolean {
  if (turned || moved2 > 2.25) return true;
  if (moved2 <= 1e-4) return false;
  if (!(dt > 0)) return true;
  return held >= SLOT;
}

/** The campfire is a point light: one update draws the world six times.
 *  Same 30 Hz cap, unless the flame itself jumps. A paused clock does not keep redrawing it. */
export function fireShadowDue(moved2: number, held: number, dt: number): boolean {
  if (moved2 > 0.0025) return true;
  if (!(dt > 0)) return false;
  return held >= SLOT;
}
