// Enemy sloops: black sails, patrol routes, a chase when the player is
// rich or close, broadside attacks, and a panicked flight when broken.

import { ENEMY_NAMES, SHIP_TUNING } from './config.js';
import { makeRng, rangeRandom, pickRandom } from './random.js';
import { collideWithLand, clampToWorld } from './world.js';
import { fireBroadside } from './cannons.js';

export function spawnEnemies(world, seed) {
  const rng = makeRng(seed + 77);
  return world.ports.map((port, i) => {
    const angle = rng() * Math.PI * 2;
    const dist = 420 + rng() * 260;
    return {
      kind: 'enemy',
      name: ENEMY_NAMES[i % ENEMY_NAMES.length],
      x: port.x + Math.cos(angle) * dist,
      y: port.y + Math.sin(angle) * dist,
      heading: rng() * Math.PI * 2,
      speed: 0,
      sailStep: 2,
      hull: 46 + i * 6,
      maxHull: 46 + i * 6,
      guns: 2,
      crew: 6,
      cargo: {},
      reloadLeft: rangeRandom(rng, 0, 2),
      state: 'patrol',
      patrolTarget: pickRandom(rng, world.ports),
      wakeTimer: 0,
      sinking: false,
      sinkTimer: 0,
      lootDropped: false,
      aggro: 0,
    };
  });
}

function steerToward(ship, tx, ty, dt, maxTurn) {
  const want = Math.atan2(ty - ship.y, tx - ship.x);
  let diff = want - ship.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-maxTurn * dt, Math.min(maxTurn * dt, diff));
  ship.heading += turn;
  return Math.abs(diff);
}

export function updateEnemies(enemies, player, world, wind, balls, dt, events) {
  for (const e of enemies) {
    if (e.sinking) {
      e.sinkTimer += dt;
      continue;
    }
    const distToPlayer = Math.hypot(player.x - e.x, player.y - e.y);
    const playerRich = player.gold > 300 || Object.values(player.cargo).some((n) => n > 6);

    if (e.state === 'patrol') {
      if (distToPlayer < 640 && (playerRich || distToPlayer < 320)) {
        e.state = 'chase';
        e.aggro = 1;
      } else {
        const arrived = steerToward(e, e.patrolTarget.x, e.patrolTarget.y, dt, 0.9);
        if (arrived < 0.2 || Math.hypot(e.patrolTarget.x - e.x, e.patrolTarget.y - e.y) < 120) {
          e.patrolTarget = world.ports[Math.floor(Math.random() * world.ports.length)];
        }
      }
    } else if (e.state === 'chase') {
      // Hold a broadside lane off the player's beam, then fire.
      const side = Math.sign(Math.sin(player.heading - e.heading)) || 1;
      const laneAngle = player.heading + side * (Math.PI / 2);
      const tx = player.x + Math.cos(laneAngle) * 300;
      const ty = player.y + Math.sin(laneAngle) * 300;
      steerToward(e, tx, ty, dt, 1.3);
      if (distToPlayer < 470 && e.reloadLeft <= 0) {
        const aimSide = Math.sin(Math.atan2(player.y - e.y, player.x - e.x) - e.heading) > 0 ? 1 : -1;
        fireBroadside(e, aimSide, 0, balls);
        e.reloadLeft = 3.6;
        events.push({ type: 'enemyFire', x: e.x, y: e.y });
      }
      if (e.hull < e.maxHull * 0.3) e.state = 'flee';
      if (distToPlayer > 900) e.state = 'patrol';
    } else if (e.state === 'flee') {
      steerToward(e, e.x + (e.x - player.x), e.y + (e.y - player.y), dt, 1.5);
      if (distToPlayer > 1000) e.state = 'patrol';
    }

    const target = e.state === 'patrol' ? 95 : 125;
    e.speed += (target - e.speed) * Math.min(1, dt * 0.8);
    e.x += Math.cos(e.heading) * e.speed * dt;
    e.y += Math.sin(e.heading) * e.speed * dt;
    const clamped = clampToWorld(world, e.x, e.y, 30);
    e.x = clamped.x; e.y = clamped.y;
    const hit = collideWithLand(world, e.x, e.y, 24);
    if (hit) { e.x += hit.pushX; e.y += hit.pushY; e.speed *= 0.5; }
    if (e.reloadLeft > 0) e.reloadLeft -= dt;
    e.wakeTimer -= dt;
    if (e.hull <= 0) { e.sinking = true; e.sinkTimer = 0; }
  }
}
