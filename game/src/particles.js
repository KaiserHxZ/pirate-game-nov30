// Short-lived marks on the water and air: wake foam, bow spray,
// cannon smoke, splashes, drifting loot and sinking wreckage.

export function createParticles() {
  return [];
}

export function addWake(particles, x, y, heading, speed) {
  if (particles.length > 420) return;
  const side = Math.random() < 0.5 ? -1 : 1;
  particles.push({
    kind: 'wake',
    x: x - Math.cos(heading) * 26 + Math.cos(heading + Math.PI / 2) * side * 12,
    y: y - Math.sin(heading) * 26 + Math.sin(heading + Math.PI / 2) * side * 12,
    vx: -Math.cos(heading) * speed * 0.25,
    vy: -Math.sin(heading) * speed * 0.25,
    life: 1.4, maxLife: 1.4, size: 5 + Math.random() * 7,
  });
}

export function addSpray(particles, x, y, heading, speed) {
  if (particles.length > 420) return;
  particles.push({
    kind: 'spray',
    x: x + Math.cos(heading) * 30,
    y: y + Math.sin(heading) * 30,
    vx: Math.cos(heading) * speed * 0.4 + (Math.random() - 0.5) * 30,
    vy: Math.sin(heading) * speed * 0.4 + (Math.random() - 0.5) * 30,
    life: 0.7, maxLife: 0.7, size: 3 + Math.random() * 4,
  });
}

export function addSmoke(particles, x, y) {
  for (let i = 0; i < 4; i++) {
    particles.push({
      kind: 'smoke',
      x: x + (Math.random() - 0.5) * 18,
      y: y + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 26,
      vy: -18 - Math.random() * 22,
      life: 1.1 + Math.random() * 0.5, maxLife: 1.6, size: 8 + Math.random() * 8,
    });
  }
}

export function addSplash(particles, x, y, big) {
  const n = big ? 12 : 7;
  for (let i = 0; i < n; i++) {
    particles.push({
      kind: 'splash',
      x, y,
      vx: (Math.random() - 0.5) * 70,
      vy: -40 - Math.random() * 70,
      life: 0.6 + Math.random() * 0.4, maxLife: 1.0, size: 3 + Math.random() * 5,
    });
  }
}

export function addDebris(particles, x, y) {
  for (let i = 0; i < 10; i++) {
    particles.push({
      kind: 'debris',
      x: x + (Math.random() - 0.5) * 40,
      y: y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 20,
      vy: (Math.random() - 0.5) * 20,
      life: 5 + Math.random() * 4, maxLife: 9, size: 4 + Math.random() * 6,
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'smoke') p.size += dt * 8;
    if (p.life <= 0) particles.splice(i, 1);
  }
}
