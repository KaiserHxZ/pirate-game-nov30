// The charted sea: islands, reefs, ports and trade routes, generated
// from a seed, plus the collision tests the ships sail against.

import { WORLD_W, WORLD_H, PORT_NAMES } from './config.js';
import { makeRng, rangeRandom, pickRandom } from './random.js';

export function buildArchipelago(seed) {
  const rng = makeRng(seed);
  const islands = [];
  const spots = [
    { x: 700, y: 620, r: 210 }, { x: 1650, y: 420, r: 170 },
    { x: 2650, y: 700, r: 240 }, { x: 3900, y: 480, r: 190 },
    { x: 4700, y: 1050, r: 230 }, { x: 1050, y: 1650, r: 260 },
    { x: 2350, y: 1750, r: 190 }, { x: 3600, y: 1650, r: 250 },
    { x: 4600, y: 2150, r: 180 }, { x: 800, y: 2700, r: 200 },
    { x: 1950, y: 2750, r: 230 }, { x: 3200, y: 2800, r: 210 },
    { x: 4350, y: 3000, r: 240 }, { x: 1500, y: 3300, r: 160 },
  ];
  for (const spot of spots) {
    const points = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = spot.r * rangeRandom(rng, 0.78, 1.12);
      points.push({ x: spot.x + Math.cos(a) * rr, y: spot.y + Math.sin(a) * rr * 0.82 });
    }
    islands.push({ ...spot, points, palms: Math.floor(rangeRandom(rng, 3, 9)) });
  }

  const reefs = [];
  for (let i = 0; i < 16; i++) {
    const x = rangeRandom(rng, 200, WORLD_W - 200);
    const y = rangeRandom(rng, 200, WORLD_H - 200);
    if (islands.some((isl) => Math.hypot(isl.x - x, isl.y - y) < isl.r + 190)) continue;
    reefs.push({ x, y, r: rangeRandom(rng, 45, 95) });
  }

  const portSpots = [
    { x: 700, y: 880 }, { x: 2650, y: 470 }, { x: 3900, y: 700 },
    { x: 1050, y: 1420 }, { x: 4350, y: 2780 },
  ];
  const ports = portSpots.map((spot, i) => ({
    id: i,
    name: PORT_NAMES[i],
    x: spot.x,
    y: spot.y,
    dockRadius: 130,
    // Each port favours two goods (cheap) and shuns one (dear).
    cheap: [i % 5, (i + 2) % 5],
    dear: (i + 3) % 5,
    priceDrift: rangeRandom(rng, 0.85, 1.15),
  }));

  const routes = [
    [0, 3], [3, 1], [1, 2], [2, 4], [4, 0], [1, 4], [3, 2],
  ];

  return { islands, reefs, ports, routes, bounds: { w: WORLD_W, h: WORLD_H } };
}

// Push a circle (the ship) out of islands and reefs. Returns true on contact.
export function collideWithLand(world, x, y, radius) {
  for (const isl of world.islands) {
    const dx = x - isl.x, dy = y - isl.y;
    const d = Math.hypot(dx, dy);
    const min = isl.r * 0.86 + radius;
    if (d < min && d > 0.001) return { pushX: (dx / d) * (min - d), pushY: (dy / d) * (min - d) };
  }
  for (const reef of world.reefs) {
    const dx = x - reef.x, dy = y - reef.y;
    const d = Math.hypot(dx, dy);
    const min = reef.r + radius;
    if (d < min && d > 0.001) return { pushX: (dx / d) * (min - d), pushY: (dy / d) * (min - d) };
  }
  return null;
}

export function portAt(world, x, y) {
  return world.ports.find((p) => Math.hypot(p.x - x, p.y - y) < p.dockRadius) ?? null;
}

export function clampToWorld(world, x, y, margin) {
  return {
    x: Math.max(margin, Math.min(world.bounds.w - margin, x)),
    y: Math.max(margin, Math.min(world.bounds.h - margin, y)),
  };
}
