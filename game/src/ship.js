// The player's brig: helm, sails, speed, and how cargo, guns and crew
// weigh on her. Pure motion — drawing lives in render.js.

import { SHIP_TUNING, CREW_TUNING } from './config.js';
import { pointOfSailFactor, windSpeedFactor } from './wind.js';
import { collideWithLand, clampToWorld } from './world.js';

export function createPlayerShip(x, y) {
  return {
    kind: 'player',
    name: 'Kestrel',
    x, y,
    heading: -Math.PI / 2,
    speed: 0,
    sailStep: 2, // 0 bare poles, 1 half, 2 full, 3 crowding on
    hull: 100,
    maxHull: 100,
    gold: 120,
    crew: CREW_TUNING.startCrew,
    guns: 2,
    cargo: { spice: 0, rum: 4, timber: 0, silk: 0, provisions: 12 },
    holdUsed: 0,
    reloadLeft: 0,
    reloadTotal: 1,
    wakeTimer: 0,
    grounded: false,
    sinking: false,
    morale: 80,
  };
}

export function cargoWeight(ship) {
  const weights = { spice: 2, rum: 2, timber: 4, silk: 1, provisions: 1 };
  return Object.entries(ship.cargo).reduce((sum, [id, n]) => sum + (weights[id] ?? 1) * n, 0);
}

export function updatePlayerShip(ship, input, wind, world, dt, onGrounding) {
  if (ship.sinking) return;

  // Helm: turning answers at once, but the rate follows speed and load.
  const load = cargoWeight(ship);
  const loadTurn = 1 - Math.min(0.45, load * SHIP_TUNING.loadTurnPenalty);
  const crewHandling = 1 + (ship.crew - CREW_TUNING.startCrew) * CREW_TUNING.sailHandlingPerCrew;
  const speedRatio = Math.min(1, Math.abs(ship.speed) / 40 + 0.25);
  const turn = input.turn * SHIP_TUNING.turnRate * loadTurn * crewHandling * speedRatio;
  ship.heading += turn * dt;

  // Sails: target speed from the point of sail, the wind's strength and the load.
  const sailFraction = SHIP_TUNING.sailSteps[ship.sailStep];
  const sailPower = pointOfSailFactor(ship.heading, wind.direction) * windSpeedFactor(wind.knots);
  const loadSpeed = 1 - Math.min(0.5, load * SHIP_TUNING.loadSpeedPenalty + ship.guns * SHIP_TUNING.gunSpeedPenalty);
  const target = SHIP_TUNING.maxSpeed * sailFraction * sailPower * loadSpeed;
  const rate = target > ship.speed ? SHIP_TUNING.accel : SHIP_TUNING.accel * 1.6;
  ship.speed += Math.max(-rate * dt, Math.min(rate * dt, target - ship.speed));
  if (sailFraction === 0) ship.speed -= ship.speed * SHIP_TUNING.drag * dt;

  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;

  const clamped = clampToWorld(world, ship.x, ship.y, 30);
  ship.x = clamped.x; ship.y = clamped.y;

  const hit = collideWithLand(world, ship.x, ship.y, 26);
  if (hit) {
    ship.x += hit.pushX; ship.y += hit.pushY;
    if (Math.abs(ship.speed) > 30) {
      ship.hull = Math.max(0, ship.hull - SHIP_TUNING.collideDamagePerSec * dt * 3);
      ship.speed *= 0.4;
      if (onGrounding) onGrounding();
    }
    ship.grounded = true;
  } else {
    ship.grounded = false;
  }

  if (ship.reloadLeft > 0) ship.reloadLeft = Math.max(0, ship.reloadLeft - dt);
  ship.wakeTimer -= dt;
  if (ship.hull <= 0) ship.sinking = true;
}

export function reloadSeconds(ship) {
  return Math.max(
    CREW_TUNING.reloadMinSec,
    CREW_TUNING.reloadBaseSec - ship.crew * CREW_TUNING.reloadPerCrewSec,
  );
}

export function holdCapacityUsed(ship) {
  return cargoWeight(ship);
}
