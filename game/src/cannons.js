// Cannon fire: broadsides with weight, arcing shot, splashes, and the
// range arc drawn on the water so the player can aim by eye.

export const CANNON_RANGE = 430;
export const CANNON_FLIGHT_SEC = 1.15;
export const CANNON_ARC_HALF_ANGLE = 0.42;

export function fireBroadside(shooter, side, now, balls) {
  // side: -1 port, +1 starboard. Shot leaves abeam, with a little spread.
  const baseAngle = shooter.heading + side * (Math.PI / 2);
  const count = Math.max(1, shooter.guns ?? 2);
  for (let i = 0; i < count; i++) {
    const spread = (i - (count - 1) / 2) * 0.09;
    const angle = baseAngle + spread;
    const dist = CANNON_RANGE * (0.82 + 0.18 * ((i * 37) % 10) / 10);
    balls.push({
      fromX: shooter.x, fromY: shooter.y,
      x: shooter.x, y: shooter.y,
      angle,
      dist,
      t: 0,
      flight: CANNON_FLIGHT_SEC,
      owner: shooter.kind,
      damage: 9 + ((i * 13) % 6),
      trail: 0,
    });
  }
  return count;
}

export function updateCannonballs(balls, ships, dt, events) {
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    b.t += dt / b.flight;
    b.trail += dt;
    const eased = b.t * b.t * (3 - 2 * b.t); // smoothstep: lobbed flight
    b.x = b.fromX + Math.cos(b.angle) * b.dist * eased;
    b.y = b.fromY + Math.sin(b.angle) * b.dist * eased;
    if (b.t >= 1) {
      // Splash down: check for a hit on any ship that is not the shooter.
      let hitShip = null;
      for (const s of ships) {
        if (s.kind === b.owner || s.sinking) continue;
        if (Math.hypot(s.x - b.x, s.y - b.y) < 34) { hitShip = s; break; }
      }
      if (hitShip) {
        hitShip.hull = Math.max(0, hitShip.hull - b.damage);
        if (hitShip.hull <= 0) hitShip.sinking = true;
        events.push({ type: 'hit', x: b.x, y: b.y, ship: hitShip, damage: b.damage });
      } else {
        events.push({ type: 'splash', x: b.x, y: b.y });
      }
      balls.splice(i, 1);
    }
  }
}

// The arc the helm sees: a sector on the water from the broadside, out
// to the cannon's range, so range and fall of shot can be judged.
export function cannonArcPoints(ship, side) {
  const baseAngle = ship.heading + side * (Math.PI / 2);
  const points = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const a = baseAngle - CANNON_ARC_HALF_ANGLE + (2 * CANNON_ARC_HALF_ANGLE * i) / steps;
    points.push({
      x: ship.x + Math.cos(a) * CANNON_RANGE,
      y: ship.y + Math.sin(a) * CANNON_RANGE,
    });
  }
  return { originX: ship.x, originY: ship.y, points, baseAngle };
}
