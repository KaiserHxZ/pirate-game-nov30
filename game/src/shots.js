// Photo setups: deterministic scenes for the screenshots, built from
// the game's own state so every shot is a real render of the game.

import { addSmoke, addSplash, addWake } from './particles.js';

function placeEnemyNear(state, dx, dy, hullFraction) {
  const e = state.enemies[0];
  e.x = state.player.x + dx;
  e.y = state.player.y + dy;
  e.heading = Math.atan2(state.player.y - e.y, state.player.x - e.x) + 0.4;
  e.hull = Math.max(4, Math.floor(e.maxHull * hullFraction));
  e.state = 'chase';
  return e;
}

export function applyShotSetup(state, params) {
  const shot = params.get('shot');
  if (!shot) return;
  state.shotMode = shot;
  state.frozen = true;
  const p = state.player;

  if (shot === 'cover') {
    p.x = 1800; p.y = 1500;
    p.heading = 0.35;
    p.speed = 90;
    p.sailStep = 3;
    state.wind.direction = 0.9;
    state.wind.knots = 11;
    state.aiming = true;
    state.aimSide = -1; // port broadside, up toward the enemy
    state.camera.x = p.x + 210;
    state.camera.y = p.y - 140;
    const e = placeEnemyNear(state, 380, -240, 0.8);
    e.heading = Math.PI - 0.5;
    state.balls.push({
      fromX: p.x, fromY: p.y, x: p.x + 158, y: p.y - 100,
      angle: -0.564, dist: 430, t: 0.55, flight: 1.15,
      owner: 'player', damage: 10, trail: 0,
    });
    // Powder smoke drifts off the firing broadside, clear of the hull.
    addSmoke(state.particles, p.x + Math.cos(p.heading - Math.PI / 2) * 40, p.y + Math.sin(p.heading - Math.PI / 2) * 40);
    addSplash(state.particles, p.x + 290, p.y - 185, false);
    addWake(state.particles, p.x, p.y, p.heading, 90);
    addWake(state.particles, p.x - 30, p.y - 12, p.heading, 90);
    state.loot.push({ x: p.x - 260, y: p.y + 190, gold: 25, goodId: 'rum', qty: 2 });
    state.log.push('A black sail on the horizon — the Widow\'s Grin, off the port bow.');
  }

  if (shot === 'trade') {
    const port = state.world.ports[0];
    p.x = port.x + 60; p.y = port.y + 90;
    p.heading = -2.2;
    p.speed = 0;
    p.sailStep = 0;
    p.gold = 342;
    p.cargo = { spice: 6, rum: 4, timber: 2, silk: 3, provisions: 9 };
    state.dockedPort = port;
    state.mode = 'trade';
    state.camera.x = p.x;
    state.camera.y = p.y;
    state.log.push('Docked at Port Salina. The market favours spice today.');
  }

  if (shot === 'battle') {
    p.x = 1600; p.y = 1100;
    p.heading = -0.5;
    p.speed = 70;
    p.sailStep = 2;
    p.hull = 74;
    state.wind.direction = -0.5;
    state.wind.knots = 12;
    state.aiming = true;
    state.aimSide = 1; // starboard broadside, down toward the enemy
    const e = placeEnemyNear(state, 330, 80, 0.35);
    e.heading = Math.PI + 0.15;
    state.camera.x = p.x + 90;
    state.camera.y = p.y + 20;
    state.balls.push(
      { fromX: p.x, fromY: p.y, x: p.x + 77, y: p.y + 140, angle: 1.07, dist: 430, t: 0.5, flight: 1.15, owner: 'player', damage: 11, trail: 0 },
      { fromX: p.x, fromY: p.y, x: p.x + 96, y: p.y + 175, angle: 1.07, dist: 430, t: 0.62, flight: 1.15, owner: 'player', damage: 9, trail: 0 },
      { fromX: e.x, fromY: e.y, x: e.x - 130, y: e.y - 40, angle: 2.6, dist: 430, t: 0.45, flight: 1.15, owner: 'enemy', damage: 10, trail: 0 },
    );
    addSmoke(state.particles, p.x + 26, p.y + 34);
    addSmoke(state.particles, e.x - 20, e.y - 26);
    addSplash(state.particles, p.x + 280, p.y + 110, true);
    addSplash(state.particles, e.x - 90, e.y - 60, false);
    state.log.push('Broadside away! The Black Anemone is breaking up.');
  }

  if (shot === 'chart') {
    p.x = 2600; p.y = 1800;
    p.heading = -0.7;
    p.speed = 60;
    p.sailStep = 2;
    state.camera.zoom = 0.34;
    state.camera.x = 2600;
    state.camera.y = 1800;
    state.enemies[1].x = 3900; state.enemies[1].y = 700;
    state.enemies[2].x = 1050; state.enemies[2].y = 2700;
    state.enemies[3].x = 4350; state.enemies[3].y = 2150;
    state.log.push('The whole chart: five ports, black sails abroad, and a fair wind.');
  }
}
