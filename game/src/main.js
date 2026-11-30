// Salt & Ledger: boot, the game loop, and the rules that join the
// other modules — sailing, fighting, trading, days and defeat.

import { VIEW_W, VIEW_H, DAY_LENGTH_SEC, WIN_GOLD, CREW_TUNING } from './config.js';
import { buildArchipelago, portAt } from './world.js';
import { createWind, updateWind } from './wind.js';
import { createPlayerShip, updatePlayerShip, reloadSeconds } from './ship.js';
import { spawnEnemies, updateEnemies } from './enemies.js';
import { fireBroadside, updateCannonballs } from './cannons.js';
import { createParticles, addWake, addSpray, addSmoke, addSplash, addDebris, updateParticles } from './particles.js';
import { createInput, readTurnInput, consumePress, endFrameInput } from './input.js';
import { drawWorld, drawHud, drawTitleScreen, drawGameOverScreen, drawTradeModal } from './render.js';
import { applyShotSetup } from './shots.js';
import { portPrice, buyCargo, sellCargo, hireCrew, buyCannon, repairHull, makeContract, deliverContract, startNewDay } from './trade.js';
import { GOODS } from './config.js';
import { unlockAudio, toggleMute, playCannonBoom, playSplash, playHit, playCoin, playBell } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7);

function createGameState() {
  const world = buildArchipelago(seed);
  const startPort = world.ports[0];
  const player = createPlayerShip(startPort.x + 80, startPort.y + 110);
  return {
    world,
    wind: createWind(Math.random),
    player,
    enemies: spawnEnemies(world, seed),
    balls: [],
    particles: createParticles(),
    loot: [],
    camera: { x: player.x, y: player.y, zoom: 1, shake: 0 },
    time: 0,
    day: 1,
    dayTimer: 0,
    mode: 'title', // title | play | trade | over
    log: ['Salt & Ledger — a brig, a wind, and five ports.'],
    marker: null,
    aiming: false,
    aimSide: 1,
    dockedPort: null,
    hidePanel: false,
    contract: null,
    tradeButtons: [],
    frozen: false,
    shotMode: null,
    wonShown: false,
    rng: Math.random,
  };
}

let state = createGameState();
const input = createInput(canvas);
applyShotSetup(state, params);
if (state.shotMode) state.mode = state.mode === 'trade' ? 'trade' : 'play';

function addLog(text) {
  state.log.push(text);
  if (state.log.length > 8) state.log.shift();
}

function firePlayerBroadside() {
  const p = state.player;
  if (p.reloadLeft > 0 || p.sinking) return;
  const side = state.aimSide;
  fireBroadside(p, side, state.time, state.balls);
  p.reloadLeft = reloadSeconds(p);
  p.reloadTotal = p.reloadLeft;
  p.speed *= 0.94; // the broadside kicks the brig sideways
  state.camera.shake = 0.22;
  addSmoke(state.particles, p.x + Math.cos(p.heading + side * Math.PI / 2) * 26, p.y + Math.sin(p.heading + side * Math.PI / 2) * 26);
  playCannonBoom();
  addLog(side > 0 ? 'Starboard guns — fire!' : 'Port guns — fire!');
}

function handleTradeClick(click) {
  const buttons = state.tradeButtons;
  for (const b of buttons) {
    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
      const [action, arg] = b.action.split(':');
      const p = state.player;
      const port = state.dockedPort;
      if (action === 'close') {
        state.mode = 'play';
        addLog(`Cast off from ${port.name}.`);
        return;
      }
      if (action === 'buy' || action === 'buy5') {
        const good = GOODS.find((g) => g.id === arg);
        const qty = action === 'buy5' ? 5 : 1;
        const took = buyCargo(p, good, qty, portPrice(port, good, state.day));
        if (took > 0) { playCoin(); addLog(`Bought ${took} ${good.name} at ${port.name}.`); }
        return;
      }
      if (action === 'sell' || action === 'sellall') {
        const good = GOODS.find((g) => g.id === arg);
        const qty = action === 'sellall' ? 99 : 1;
        const gave = sellCargo(p, good, qty, portPrice(port, good, state.day));
        if (gave > 0) { playCoin(); addLog(`Sold ${gave} ${good.name} at ${port.name}.`); }
        return;
      }
      if (action === 'hire') {
        if (hireCrew(p, 1) > 0) { playCoin(); addLog('A new hand signs the articles.'); }
        return;
      }
      if (action === 'cannon') {
        if (buyCannon(p)) { playCoin(); addLog('A new cannon is hauled aboard.'); }
        return;
      }
      if (action === 'repair') {
        const fixed = repairHull(p);
        if (fixed > 0) { playCoin(); addLog(`Carpenters patch ${fixed} points of hull.`); }
        return;
      }
      if (action === 'contract') {
        state.contract = makeContract(state.rng, state.world.ports, state.day);
        addLog(`Contract taken: ${state.contract.qty} ${state.contract.goodName} to ${state.contract.to}.`);
        return;
      }
    }
  }
}

function updatePlay(dt) {
  const p = state.player;
  readTurnInput(input);

  // Sails.
  if (consumePress(input, 'w') || consumePress(input, 'arrowup')) {
    p.sailStep = Math.min(3, p.sailStep + 1);
  }
  if (consumePress(input, 's') || consumePress(input, 'arrowdown')) {
    p.sailStep = Math.max(0, p.sailStep - 1);
  }

  // Aim: right mouse held, or the Shift key.
  state.aiming = input.rightDown || input.keys.has('shift');
  // Which broadside the mouse favours: the side of the ship it sits on.
  const relX = input.mouseX - VIEW_W / 2;
  const relY = input.mouseY - VIEW_H / 2;
  const cross = Math.cos(p.heading) * relY - Math.sin(p.heading) * relX;
  state.aimSide = cross > 0 ? 1 : -1;

  // Fire: Space, or a click on open water.
  if (consumePress(input, ' ')) firePlayerBroadside();

  const nearPort = portAt(state.world, p.x, p.y);
  if (consumePress(input, 'e') && nearPort) {
    state.dockedPort = nearPort;
    state.mode = 'trade';
    playBell();
    if (state.contract && !state.contract.done && state.contract.toId === nearPort.id) {
      if (deliverContract(p, state.contract)) {
        playCoin();
        addLog(`Contract fulfilled: ${state.contract.reward} doubloons at ${nearPort.name}.`);
      }
    }
    addLog(`Docked at ${nearPort.name}.`);
  }
  if (consumePress(input, 'tab')) state.hidePanel = !state.hidePanel;
  if (consumePress(input, 'm')) toggleMute();
  if (consumePress(input, 'r')) {
    state = createGameState();
    applyShotSetup(state, params);
    return;
  }

  // Click on the water: set a destination marker (and fire if armed by click).
  for (const click of input.clicks) {
    const worldX = state.camera.x + (click.x - VIEW_W / 2) / state.camera.zoom;
    const worldY = state.camera.y + (click.y - VIEW_H / 2) / state.camera.zoom;
    state.marker = { x: worldX, y: worldY };
  }

  updateWind(state.wind, dt);
  updatePlayerShip(p, input, state.wind, state.world, dt, () => {
    addLog('The Kestrel grounds — hull groans on rock.');
    playHit();
  });

  // Wake and spray follow speed.
  if (Math.abs(p.speed) > 20 && p.wakeTimer <= 0) {
    addWake(state.particles, p.x, p.y, p.heading, p.speed);
    p.wakeTimer = 0.09;
    if (Math.abs(p.speed) > 90) addSpray(state.particles, p.x, p.y, p.heading, p.speed);
  }

  const events = [];
  updateEnemies(state.enemies, p, state.world, state.wind, state.balls, dt, events);
  for (const e of events) {
    if (e.type === 'enemyFire') playCannonBoom();
  }
  updateCannonballs(state.balls, [p, ...state.enemies], dt, events);
  for (const e of events) {
    if (e.type === 'splash') { addSplash(state.particles, e.x, e.y, false); playSplash(); }
    if (e.type === 'hit') {
      addSplash(state.particles, e.x, e.y, true);
      addDebris(state.particles, e.x, e.y);
      playHit();
      addLog(`${e.ship.name} takes ${e.damage} — hull ${Math.floor(e.ship.hull)}.`);
      if (e.ship.sinking && e.ship.kind === 'enemy' && !e.ship.lootDropped) {
        e.ship.lootDropped = true;
        state.loot.push({ x: e.ship.x, y: e.ship.y, gold: 40 + Math.floor(Math.random() * 40), goodId: 'spice', qty: 3 });
        addLog(`${e.ship.name} strikes her colours and goes down!`);
        playCoin();
      }
      if (e.ship.sinking && e.ship.kind === 'player') {
        state.mode = 'over';
        addLog('The Kestrel is lost.');
      }
    }
  }
  updateParticles(state.particles, dt);

  // Loot pickup.
  for (let i = state.loot.length - 1; i >= 0; i--) {
    const loot = state.loot[i];
    if (Math.hypot(loot.x - p.x, loot.y - p.y) < 46) {
      p.gold += loot.gold;
      p.cargo[loot.goodId] = (p.cargo[loot.goodId] ?? 0) + loot.qty;
      addLog(`Salvaged ${loot.gold} doubloons and ${loot.qty} ${loot.goodId}.`);
      playCoin();
      state.loot.splice(i, 1);
    }
  }

  // Days turn over: wages, rations, morale.
  state.dayTimer += dt;
  if (state.dayTimer >= DAY_LENGTH_SEC) {
    state.dayTimer = 0;
    state.day += 1;
    const note = startNewDay(p);
    addLog(`Dawn of day ${state.day}. Wages paid, rations shared.`);
    if (note) addLog(note);
    if (p.crew <= 0) {
      p.sailStep = 0;
      addLog('No hands left to work the sails.');
    }
  }

  if (p.gold >= WIN_GOLD && !state.wonShown) {
    state.wonShown = true;
    playBell();
  }

  // Camera follows, with a kick of shake after firing.
  state.camera.x += (p.x - state.camera.x) * Math.min(1, dt * 3.2);
  state.camera.y += (p.y - state.camera.y) * Math.min(1, dt * 3.2);
  if (state.camera.shake > 0) state.camera.shake -= dt;
}

function updateTitle(dt) {
  updateWind(state.wind, dt);
  if (consumePress(input, 'enter') || input.clicks.length > 0) {
    state.mode = 'play';
    unlockAudio();
    playBell();
    addLog('The Kestrel clears the harbour mouth.');
  }
}

function updateTrade(dt) {
  for (const click of input.clicks) handleTradeClick(click);
  if (consumePress(input, 'e') || consumePress(input, 'escape')) {
    state.mode = 'play';
    addLog(`Cast off from ${state.dockedPort.name}.`);
  }
  if (consumePress(input, 'm')) toggleMute();
}

function updateOver(dt) {
  if (consumePress(input, 'r')) {
    state = createGameState();
    state.mode = 'play';
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  unlockAudio();

  if (!state.frozen) {
    if (state.mode === 'title') updateTitle(dt);
    else if (state.mode === 'play') updatePlay(dt);
    else if (state.mode === 'trade') updateTrade(dt);
    else if (state.mode === 'over') updateOver(dt);
  }

  // Draw.
  ctx.save();
  if (state.camera.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.camera.shake * 30, (Math.random() - 0.5) * state.camera.shake * 30);
  }
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.mode === 'title') {
    drawTitleScreen(ctx, state);
  } else if (state.mode === 'over') {
    drawGameOverScreen(ctx, state);
  } else {
    drawWorld(ctx, state, state.time);
    drawHud(ctx, state);
    if (state.mode === 'trade') drawTradeModal(ctx, state);
  }
  ctx.restore();

  endFrameInput(input);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
