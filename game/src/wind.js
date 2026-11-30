// The wind: direction and strength drift slowly, with gusts, and the
// point-of-sail curve that turns a heading into sailing efficiency.

import { WIND_TUNING } from './config.js';

export function createWind(rng) {
  return {
    direction: rng() * Math.PI * 2, // where the wind blows TOWARD
    knots: 8 + rng() * 4,
    time: 0,
    gustPhase: rng() * Math.PI * 2,
  };
}

export function updateWind(wind, dt) {
  wind.time += dt;
  wind.direction += Math.sin(wind.time * 0.05) * WIND_TUNING.driftPerSec * dt * 8;
  const gust = Math.sin(wind.time * ((Math.PI * 2) / WIND_TUNING.gustPeriodSec) + wind.gustPhase);
  const target = 9 + gust * WIND_TUNING.gustStrength;
  wind.knots += (target - wind.knots) * Math.min(1, dt * 0.25);
  wind.knots = Math.max(WIND_TUNING.minKnots, Math.min(WIND_TUNING.maxKnots, wind.knots));
}

// How well the sails draw for a heading, given where the wind blows to.
// diff 0 = running before the wind, PI = dead into the wind (in irons).
export function pointOfSailFactor(heading, windDirection) {
  let diff = Math.abs(heading - windDirection);
  while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
  if (diff > Math.PI - 0.5) return 0.04; // in irons: barely steerage way
  if (diff > 2.4) return 0.35; // close hauled
  if (diff > 1.8) return 0.68; // close reach
  if (diff > 0.9) return 0.95; // beam reach
  if (diff > 0.35) return 1.0; // broad reach
  return 0.92; // dead run: sails blanket each other a little
}

export function windSpeedFactor(knots) {
  return 0.45 + (knots / WIND_TUNING.maxKnots) * 0.75;
}

export function compassPoint(angle) {
  const points = ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'];
  const idx = Math.round(angle / (Math.PI / 4)) % 8;
  return points[(idx + 8) % 8];
}
