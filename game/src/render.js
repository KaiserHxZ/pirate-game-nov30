// Every brush stroke: the sea, the chart, the islands, the ships, the
// cannon arc, the panels and the screens. No game logic lives here
// beyond choosing what to show for a state.

import { VIEW_W, VIEW_H, PALETTE, GOODS, HOLD_CAPACITY, WIN_GOLD } from './config.js';
import { cargoWeight } from './ship.js';
import { cannonArcPoints, CANNON_ARC_HALF_ANGLE } from './cannons.js';
import { compassPoint } from './wind.js';
import { portPrice } from './trade.js';

function parchmentPanel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = PALETTE.parchment;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(43,29,18,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 5);
  ctx.stroke();
  ctx.restore();
}

function drawCompassRose(ctx, cx, cy, r, rotation) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(43,29,18,0.55)';
  ctx.fillStyle = 'rgba(242,227,179,0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + rotation;
    const long = i % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r * (long ? 0.92 : 0.55), Math.sin(a) * r * (long ? 0.92 : 0.55));
    ctx.lineTo(Math.cos(a + 0.16) * r * 0.3, Math.sin(a + 0.16) * r * 0.3);
    ctx.closePath();
    ctx.fillStyle = i === 0 ? PALETTE.flagRed : 'rgba(43,29,18,0.7)';
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.ink; ctx.fill();
  ctx.restore();
}

function drawShipShape(ctx, ship, isPlayer, time) {
  const heel = Math.sin(time * 1.3) * 0.02;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading + heel * 0.4);
  if (ship.sinking) ctx.rotate(Math.min(0.5, (1 - ship.hull / ship.maxHull) * 0.4));

  const sail = isPlayer ? PALETTE.sailCream : PALETTE.enemySail;
  const sailShade = isPlayer ? PALETTE.sailShade : PALETTE.enemySailShade;
  const billow = 1 + Math.sin(time * 2 + ship.x * 0.01) * 0.06;

  // Hull: a long wooden shape with a raised stern castle.
  ctx.fillStyle = PALETTE.hullWoodDark;
  ctx.beginPath();
  ctx.moveTo(38, 0);
  ctx.quadraticCurveTo(20, -13, -18, -11);
  ctx.quadraticCurveTo(-36, -8, -38, 0);
  ctx.quadraticCurveTo(-36, 8, -18, 11);
  ctx.quadraticCurveTo(20, 13, 38, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.hullWood;
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.quadraticCurveTo(18, -10, -16, -9);
  ctx.quadraticCurveTo(-32, -6, -34, 0);
  ctx.quadraticCurveTo(-32, 6, -16, 9);
  ctx.quadraticCurveTo(18, 10, 34, 0);
  ctx.closePath(); ctx.fill();
  // Deck stripe and stern castle.
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-30, -6); ctx.lineTo(28, -6); ctx.stroke();
  ctx.fillStyle = PALETTE.hullWoodDark;
  ctx.fillRect(-38, -9, 12, 18);

  // Bowsprit.
  ctx.strokeStyle = PALETTE.hullWoodDark;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(36, 0); ctx.lineTo(52, 0); ctx.stroke();

  if (isPlayer) {
    // Brig: two square sails on two masts.
    drawSquareSail(ctx, -14, sail, sailShade, 26, billow, 1);
    drawSquareSail(ctx, 14, sail, sailShade, 22, billow, 0.8);
    // Jib.
    ctx.fillStyle = sail;
    ctx.beginPath();
    ctx.moveTo(20, 0); ctx.lineTo(50, -7 * billow); ctx.lineTo(50, 7 * billow);
    ctx.closePath(); ctx.fill();
  } else {
    // Sloop: one great lateen sail, a different silhouette.
    ctx.fillStyle = sail;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(18, -26 * billow);
    ctx.lineTo(30, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = sailShade;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(18, 26 * billow);
    ctx.lineTo(30, 0);
    ctx.closePath(); ctx.fill();
  }

  // Masts.
  ctx.strokeStyle = PALETTE.hullWoodDark;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(-14, 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -8); ctx.lineTo(14, 8); ctx.stroke();

  // Flag at the stern.
  const wave = Math.sin(time * 5 + ship.y * 0.02) * 3;
  ctx.fillStyle = isPlayer ? PALETTE.flagTeal : PALETTE.flagRed;
  ctx.beginPath();
  ctx.moveTo(-38, -8);
  ctx.lineTo(-52, -8 + wave);
  ctx.lineTo(-38, -2);
  ctx.closePath(); ctx.fill();

  ctx.restore();
}

function drawSquareSail(ctx, mastX, sail, shade, halfW, billow, scale) {
  const w = halfW * scale;
  ctx.fillStyle = sail;
  ctx.beginPath();
  ctx.moveTo(mastX - 3, -w);
  ctx.quadraticCurveTo(mastX, -w - 8 * billow, mastX + 3, -w);
  ctx.lineTo(mastX + 3, w);
  ctx.quadraticCurveTo(mastX, w + 8 * billow, mastX - 3, w);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade;
  ctx.fillRect(mastX - 3, -w, 2, w * 2);
  ctx.strokeStyle = 'rgba(43,29,18,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(mastX - 3, 0); ctx.lineTo(mastX + 3, 0); ctx.stroke();
}

function drawCannonArc(ctx, ship, side, visible) {
  if (!visible) return;
  const arc = cannonArcPoints(ship, side);
  ctx.save();
  ctx.fillStyle = 'rgba(255,215,106,0.13)';
  ctx.strokeStyle = PALETTE.arc;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(arc.originX, arc.originY);
  ctx.lineTo(arc.points[0].x, arc.points[0].y);
  for (const p of arc.points) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  // Fall-of-shot ring at the far edge.
  const end = arc.points[Math.floor(arc.points.length / 2)];
  ctx.strokeStyle = 'rgba(255,215,106,0.8)';
  ctx.beginPath();
  ctx.ellipse(end.x, end.y, 26, 12, arc.baseAngle, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawWorld(ctx, state, time) {
  const { world, camera } = state;
  ctx.save();
  // Sea.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, PALETTE.seaMid);
  grad.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.translate(VIEW_W / 2 - camera.x * camera.zoom, VIEW_H / 2 - camera.y * camera.zoom);
  ctx.scale(camera.zoom, camera.zoom);

  // Chart grid: faint lat/long lines over the whole sea.
  ctx.strokeStyle = 'rgba(242,227,179,0.10)';
  ctx.lineWidth = 1 / camera.zoom;
  for (let gx = 0; gx <= world.bounds.w; gx += 400) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, world.bounds.h); ctx.stroke();
  }
  for (let gy = 0; gy <= world.bounds.h; gy += 400) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(world.bounds.w, gy); ctx.stroke();
  }

  // Swell: long drifting curves that never take control away.
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2 / camera.zoom;
  for (let i = 0; i < 26; i++) {
    const baseY = ((i * 173) % world.bounds.h) + Math.sin(time * 0.4 + i) * 14;
    ctx.beginPath();
    for (let x = -100; x <= world.bounds.w + 100; x += 90) {
      const y = baseY + Math.sin(x * 0.006 + time * 0.7 + i * 1.7) * 16;
      if (x === -100) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Trade routes, dotted, as a chart would show them.
  ctx.strokeStyle = 'rgba(242,227,179,0.35)';
  ctx.setLineDash([4 / camera.zoom, 14 / camera.zoom]);
  ctx.lineWidth = 1.5 / camera.zoom;
  for (const [a, b] of world.routes) {
    ctx.beginPath();
    ctx.moveTo(world.ports[a].x, world.ports[a].y);
    ctx.lineTo(world.ports[b].x, world.ports[b].y);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Reefs: broken water and dark rock teeth, low-key so they read as
  // hazards rather than decoration.
  for (const reef of world.reefs) {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.5 / camera.zoom;
    ctx.beginPath(); ctx.arc(reef.x, reef.y, reef.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(60,52,44,0.85)';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + reef.x * 0.01;
      const rx = reef.x + Math.cos(a) * reef.r * 0.55;
      const ry = reef.y + Math.sin(a) * reef.r * 0.55;
      ctx.beginPath();
      ctx.moveTo(rx - 7, ry + 5); ctx.lineTo(rx, ry - 8); ctx.lineTo(rx + 7, ry + 5);
      ctx.closePath(); ctx.fill();
    }
  }

  // Islands: sand ring, grass, palms, rock.
  for (const isl of world.islands) {
    ctx.fillStyle = PALETTE.sand;
    ctx.beginPath();
    ctx.moveTo(isl.points[0].x, isl.points[0].y);
    for (const p of isl.points) ctx.lineTo(p.x, p.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.grass;
    ctx.beginPath();
    ctx.moveTo(isl.x, isl.y - isl.r * 0.55);
    for (let i = 0; i < isl.points.length; i++) {
      const p = isl.points[i];
      ctx.lineTo(isl.x + (p.x - isl.x) * 0.72, isl.y + (p.y - isl.y) * 0.72);
    }
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < isl.palms; i++) {
      const a = (i / isl.palms) * Math.PI * 2 + 0.4;
      const px = isl.x + Math.cos(a) * isl.r * 0.4;
      const py = isl.y + Math.sin(a) * isl.r * 0.32;
      ctx.fillStyle = PALETTE.palm;
      ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5a4632';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px, py + 6); ctx.lineTo(px, py + 14); ctx.stroke();
    }
  }

  // Ports: dock, rooftops, name on the chart.
  ctx.textAlign = 'center';
  for (const port of world.ports) {
    ctx.fillStyle = PALETTE.sandEdge;
    ctx.fillRect(port.x - 46, port.y - 10, 92, 20);
    ctx.fillStyle = PALETTE.flagRed;
    for (let i = 0; i < 3; i++) ctx.fillRect(port.x - 36 + i * 28, port.y - 34, 20, 24);
    ctx.fillStyle = PALETTE.hullWoodDark;
    for (let i = 0; i < 3; i++) ctx.fillRect(port.x - 36 + i * 28, port.y - 40, 20, 6);
    ctx.fillStyle = 'rgba(242,227,179,0.95)';
    ctx.font = `600 ${15 / camera.zoom}px Georgia, serif`;
    ctx.fillText(port.name, port.x, port.y - 52);
    ctx.strokeStyle = 'rgba(242,227,179,0.5)';
    ctx.setLineDash([3 / camera.zoom, 6 / camera.zoom]);
    ctx.beginPath(); ctx.arc(port.x, port.y, port.dockRadius, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Loot: floating barrels from sunk ships.
  for (const loot of state.loot) {
    ctx.fillStyle = PALETTE.hullWood;
    ctx.beginPath(); ctx.arc(loot.x, loot.y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(loot.x, loot.y, 10, 0, Math.PI * 2); ctx.stroke();
  }

  // Particles under the ships.
  drawParticles(ctx, state.particles, time, false);

  // Cannon arcs on the water, before the ships so hulls sit on top.
  const showArc = state.aiming || state.shotMode === 'cover' || state.shotMode === 'battle';
  if (showArc && !state.player.sinking) {
    drawCannonArc(ctx, state.player, state.aimSide, true);
  }

  // Ships, enemies first so the player's brig reads on top.
  for (const e of state.enemies) {
    if (e.sinkTimer > 2.2) continue;
    ctx.save();
    if (e.sinking) ctx.globalAlpha = Math.max(0, 1 - e.sinkTimer / 2.2);
    drawShipShape(ctx, e, false, time);
    ctx.restore();
  }
  if (!state.player.sinking || state.player.sinkTimer < 2.2) {
    drawShipShape(ctx, state.player, true, time);
  }

  // Cannonballs in flight, with a shadow on the water below.
  for (const b of state.balls) {
    const height = Math.sin(b.t * Math.PI) * 46;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(b.x, b.y, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14141a';
    ctx.beginPath(); ctx.arc(b.x, b.y - height, 6, 0, Math.PI * 2); ctx.fill();
  }

  drawParticles(ctx, state.particles, time, true);

  // Destination marker from a mouse click.
  if (state.marker) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2 / camera.zoom;
    ctx.beginPath(); ctx.arc(state.marker.x, state.marker.y, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(state.marker.x - 20, state.marker.y);
    ctx.lineTo(state.marker.x + 20, state.marker.y);
    ctx.moveTo(state.marker.x, state.marker.y - 20);
    ctx.lineTo(state.marker.x, state.marker.y + 20);
    ctx.stroke();
  }

  ctx.restore();
}

function drawParticles(ctx, particles, time, upper) {
  for (const p of particles) {
    const isUpper = p.kind === 'smoke' || p.kind === 'splash';
    if (isUpper !== upper) continue;
    const alpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'wake' || p.kind === 'spray') {
      ctx.fillStyle = `rgba(255,255,255,${0.35 * alpha})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - alpha * 0.6), 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'smoke') {
      ctx.fillStyle = `rgba(220,220,220,${0.5 * alpha})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'splash') {
      ctx.fillStyle = `rgba(230,245,250,${0.8 * alpha})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'debris') {
      ctx.fillStyle = `rgba(107,74,44,${alpha})`;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 4, p.size, p.size / 2);
    }
  }
}

function drawStatusStrip(ctx, state) {
  const p = state.player;
  parchmentPanel(ctx, 14, 12, 330, 74);
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText(`⚓ ${p.name} — Day ${state.day}`, 26, 36);
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Gold ${Math.floor(p.gold)} doubloons`, 26, 58);
  ctx.fillText(`Hull ${Math.floor(p.hull)}/${p.maxHull}`, 190, 58);
  // Hull bar.
  ctx.fillStyle = '#8a7a5e';
  ctx.fillRect(190, 64, 132, 8);
  ctx.fillStyle = p.hull > 40 ? PALETTE.ok : PALETTE.danger;
  ctx.fillRect(190, 64, 132 * Math.max(0, p.hull / p.maxHull), 8);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Goal: ${WIN_GOLD} doubloons`, 26, 78);
}

function drawCargoPanel(ctx, state) {
  const p = state.player;
  const x = VIEW_W - 268, y = 12, w = 254, h = 242;
  parchmentPanel(ctx, x, y, w, h);
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('Crew & Cargo', x + 14, y + 26);
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Crew ${p.crew} / 24   Morale ${Math.floor(p.morale)}`, x + 14, y + 48);
  ctx.fillText(`Guns ${p.guns}   Reload ${p.reloadLeft > 0 ? p.reloadLeft.toFixed(1) + 's' : 'ready'}`, x + 14, y + 68);
  const used = cargoWeight(p);
  ctx.fillText(`Hold ${used} / ${HOLD_CAPACITY} weight`, x + 14, y + 88);
  ctx.fillStyle = '#8a7a5e';
  ctx.fillRect(x + 14, y + 94, w - 28, 8);
  ctx.fillStyle = used > HOLD_CAPACITY * 0.85 ? PALETTE.danger : PALETTE.gold;
  ctx.fillRect(x + 14, y + 94, (w - 28) * Math.min(1, used / HOLD_CAPACITY), 8);
  let row = y + 124;
  ctx.fillStyle = PALETTE.ink;
  for (const g of GOODS) {
    const n = p.cargo[g.id] ?? 0;
    ctx.fillText(`${g.name}`, x + 14, row);
    ctx.textAlign = 'right';
    ctx.fillText(`${n}`, x + w - 14, row);
    ctx.textAlign = 'left';
    row += 19;
  }
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText('Heavy hold: slower, wider turns.', x + 14, y + h - 10);
}

function drawWindCompass(ctx, state) {
  const cx = 74, cy = VIEW_H - 74;
  drawCompassRose(ctx, cx, cy, 44, 0);
  const w = state.wind;
  const arrowAngle = w.direction;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(arrowAngle);
  ctx.fillStyle = PALETTE.flagTeal;
  ctx.beginPath();
  ctx.moveTo(38, 0); ctx.lineTo(14, -8); ctx.lineTo(14, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText(`Wind ${Math.round(w.knots)} kn ${compassPoint(w.direction)}`, 132, cy - 18);
  ctx.font = '14px Georgia, serif';
  const sails = ['Bare poles', 'Half sail', 'Full sail', 'Crowding on'];
  ctx.fillText(`Sails: ${sails[state.player.sailStep]}`, 132, cy + 4);
  ctx.fillText(`Speed ${Math.round(Math.abs(state.player.speed) * 0.12)} kn`, 132, cy + 26);
  if (state.player.grounded) {
    ctx.fillStyle = PALETTE.danger;
    ctx.fillText('AGROUND!', 132, cy + 48);
  }
}

function drawChartMinimap(ctx, state) {
  const w = 190, h = 132;
  const x = VIEW_W - w - 14, y = VIEW_H - h - 14;
  parchmentPanel(ctx, x, y, w, h);
  const sx = w / state.world.bounds.w;
  const sy = h / state.world.bounds.h;
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 6, y + 6, w - 12, h - 12); ctx.clip();
  ctx.fillStyle = PALETTE.seaMid;
  ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
  for (const isl of state.world.islands) {
    ctx.fillStyle = PALETTE.sand;
    ctx.beginPath(); ctx.arc(x + 6 + isl.x * sx, y + 6 + isl.y * sy, Math.max(3, isl.r * sx), 0, Math.PI * 2); ctx.fill();
  }
  for (const port of state.world.ports) {
    ctx.fillStyle = PALETTE.flagRed;
    ctx.fillRect(x + 6 + port.x * sx - 3, y + 6 + port.y * sy - 3, 6, 6);
  }
  for (const e of state.enemies) {
    if (e.sinking) continue;
    ctx.fillStyle = '#14141a';
    ctx.beginPath(); ctx.arc(x + 6 + e.x * sx, y + 6 + e.y * sy, 3, 0, Math.PI * 2); ctx.fill();
  }
  const p = state.player;
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(x + 6 + p.x * sx, y + 6 + p.y * sy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.beginPath(); ctx.arc(x + 6 + p.x * sx, y + 6 + p.y * sy, 4, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Chart', x + 10, y + 16);
}

function drawLog(ctx, state) {
  ctx.textAlign = 'left';
  ctx.font = '14px Georgia, serif';
  let y = VIEW_H - 176;
  const lines = state.log.slice(-4);
  for (const line of lines) {
    const width = ctx.measureText(line).width + 18;
    ctx.fillStyle = 'rgba(11,30,40,0.55)';
    ctx.beginPath(); ctx.roundRect(14, y - 16, width, 22, 6); ctx.fill();
    ctx.fillStyle = '#f2e3b3';
    ctx.fillText(line, 23, y);
    y += 26;
  }
}

function drawHintBar(ctx, state) {
  ctx.textAlign = 'center';
  ctx.font = '13px Georgia, serif';
  const text = state.dockedPort
    ? 'E — trade at port   •   Tab — hide panel'
    : 'A/D steer   W/S sails   Space / click — fire broadside   Right mouse — aim arc   E — dock   M — sound';
  ctx.fillStyle = 'rgba(11,30,40,0.6)';
  const w = ctx.measureText(text).width + 24;
  ctx.beginPath(); ctx.roundRect((VIEW_W - w) / 2, VIEW_H - 30, w, 22, 6); ctx.fill();
  ctx.fillStyle = '#f2e3b3';
  ctx.fillText(text, VIEW_W / 2, VIEW_H - 14);
}

function drawContractBanner(ctx, state) {
  if (!state.contract || state.contract.done) return;
  const c = state.contract;
  ctx.textAlign = 'left';
  ctx.font = '14px Georgia, serif';
  const text = `Contract: carry ${c.qty} ${c.goodName} to ${c.to} — ${c.reward} doubloons`;
  parchmentPanel(ctx, 14, 96, ctx.measureText(text).width + 28, 30);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(text, 28, 116);
}

export function drawHud(ctx, state) {
  drawStatusStrip(ctx, state);
  if (!state.hidePanel) drawCargoPanel(ctx, state);
  drawWindCompass(ctx, state);
  drawChartMinimap(ctx, state);
  drawLog(ctx, state);
  drawHintBar(ctx, state);
  drawContractBanner(ctx, state);
  if (state.dockedPort) {
    ctx.textAlign = 'center';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillStyle = PALETTE.gold;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 3;
    const text = `Docked at ${state.dockedPort.name} — press E to trade`;
    ctx.strokeText(text, VIEW_W / 2, 116);
    ctx.fillText(text, VIEW_W / 2, 116);
  }
  if (state.player.gold >= WIN_GOLD && !state.wonShown) {
    ctx.textAlign = 'center';
    ctx.font = '700 26px Georgia, serif';
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText('A LEGEND OF THE SALT SEA!', VIEW_W / 2, 160);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#f2e3b3';
    ctx.fillText('You hold 1,500 doubloons. Sail on, or press R to begin a new voyage.', VIEW_W / 2, 186);
  }
}

function drawCenteredCard(ctx, title, lines, footnote) {
  ctx.fillStyle = 'rgba(8,24,32,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  parchmentPanel(ctx, VIEW_W / 2 - 330, VIEW_H / 2 - 190, 660, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText(title, VIEW_W / 2, VIEW_H / 2 - 138);
  ctx.font = '17px Georgia, serif';
  let y = VIEW_H / 2 - 96;
  for (const line of lines) {
    ctx.fillText(line, VIEW_W / 2, y);
    y += 28;
  }
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(footnote, VIEW_W / 2, VIEW_H / 2 + 158);
}

export function drawTitleScreen(ctx, state) {
  drawWorld(ctx, state, state.time);
  drawCenteredCard(ctx, 'SALT & LEDGER', [
    'A brig, a changing wind, and five ports that never pay the same twice.',
    'Sail the chart, trade cargo against speed and guns,',
    'and mind your crew: wages and rations come due every dawn.',
    '',
    'A / D — helm      W / S — sails      Space — broadside',
    'Right mouse — cannon arc      E — dock and trade',
  ], 'Click or press Enter to set sail');
}

export function drawGameOverScreen(ctx, state) {
  drawWorld(ctx, state, state.time);
  drawCenteredCard(ctx, 'THE KESTREL IS LOST', [
    `She went down on day ${state.day} with ${Math.floor(state.player.gold)} doubloons aboard.`,
    'The sea keeps the ledger now.',
  ], 'Press R to begin a new voyage');
}

export function drawTradeModal(ctx, state) {
  const port = state.dockedPort;
  if (!port) return;
  const p = state.player;
  const x = VIEW_W / 2 - 340, y = 66, w = 680, h = 560;
  ctx.fillStyle = 'rgba(8,24,32,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  parchmentPanel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(`${port.name} — Harbour Market`, x + 24, y + 40);
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`Gold ${Math.floor(p.gold)}   Crew ${p.crew}   Guns ${p.guns}   Hull ${Math.floor(p.hull)}/${p.maxHull}`, x + 24, y + 66);

  // Goods table with buy/sell buttons.
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('Goods', x + 24, y + 100);
  ctx.fillText('Price', x + 200, y + 100);
  ctx.fillText('Hold', x + 280, y + 100);
  let row = y + 126;
  ctx.font = '15px Georgia, serif';
  state.tradeButtons = [];
  for (const g of GOODS) {
    const price = portPrice(port, g, state.day);
    ctx.fillText(g.name, x + 24, row);
    ctx.fillText(`${price}`, x + 200, row);
    ctx.fillText(`${p.cargo[g.id] ?? 0}`, x + 280, row);
    const buyBtn = { x: x + 340, y: row - 18, w: 62, h: 24, label: 'Buy 1', action: `buy:${g.id}` };
    const sellBtn = { x: x + 412, y: row - 18, w: 62, h: 24, label: 'Sell 1', action: `sell:${g.id}` };
    const buy5Btn = { x: x + 484, y: row - 18, w: 62, h: 24, label: 'Buy 5', action: `buy5:${g.id}` };
    const sellAllBtn = { x: x + 556, y: row - 18, w: 86, h: 24, label: 'Sell all', action: `sellall:${g.id}` };
    for (const b of [buyBtn, sellBtn, buy5Btn, sellAllBtn]) {
      ctx.fillStyle = PALETTE.parchmentDark;
      ctx.strokeStyle = PALETTE.ink;
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + 17);
      ctx.textAlign = 'left';
      state.tradeButtons.push(b);
    }
    row += 34;
  }

  // Crew, guns, repairs.
  row += 8;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('Ship', x + 24, row);
  row += 26;
  ctx.font = '15px Georgia, serif';
  const actions = [
    { label: `Hire a hand — ${12} gold`, action: 'hire' },
    { label: `Buy a cannon — ${45} gold (${p.guns}/6)`, action: 'cannon' },
    { label: `Repair hull — ${2} gold per point`, action: 'repair' },
    { label: 'Take a delivery contract', action: 'contract' },
  ];
  for (const a of actions) {
    const b = { x: x + 24, y: row - 18, w: 320, h: 24, label: a.label, action: a.action };
    ctx.fillStyle = PALETTE.parchmentDark;
    ctx.strokeStyle = PALETTE.ink;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(a.label, b.x + 12, b.y + 17);
    state.tradeButtons.push(b);
    row += 32;
  }
  if (state.contract && !state.contract.done) {
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(`Contract: ${state.contract.qty} ${state.contract.goodName} to ${state.contract.to} — ${state.contract.reward} doubloons`, x + 24, row + 6);
  }

  const closeBtn = { x: x + w - 118, y: y + h - 44, w: 94, h: 30, label: 'Set sail (E)', action: 'close' };
  ctx.fillStyle = PALETTE.flagTeal;
  ctx.beginPath(); ctx.roundRect(closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h, 5); ctx.fill();
  ctx.fillStyle = '#f2e3b3';
  ctx.textAlign = 'center';
  ctx.fillText(closeBtn.label, closeBtn.x + closeBtn.w / 2, closeBtn.y + 20);
  ctx.textAlign = 'left';
  state.tradeButtons.push(closeBtn);

  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText('Heavy cargo slows the Kestrel and widens her turns. Guns do the same — and save her.', x + 24, y + h - 18);
}
