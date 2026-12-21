// The game clock. One in-game hour lasts HOUR_SECONDS of simulation time,
// the same pace as the day/night cycle (a full day is 20 real minutes).
//
// Rule: anything measured in minutes or hours (fire, cooking, torches,
// drying, snares, food spoilage, hypothermia, sleep) advances with
// gameDelta(simDt). Player reaction windows stay on wall-clock realDelta
// so a sped-up clock cannot erase the time needed to reach the fire.
//
// Sleep or fast-forward, when added, must raise clock.extra (or pass a
// larger simDt). Do not add a second clock.

/** Real seconds of the simulation clock that make one in-game hour. */
export const HOUR_SECONDS = 50;
/** In-game seconds that pass for each real second. gameDelta = realDelta * TIME_SCALE. */
export const TIME_SCALE = 3600 / HOUR_SECONDS;

/** Extra pace for a future sleep / time skip. 1 is the normal day cycle. */
export const clock = { extra: 1 };

/** In-game seconds elapsed during this simulation step. */
export function gameDelta(realDelta: number) {
  return realDelta * TIME_SCALE * clock.extra;
}
