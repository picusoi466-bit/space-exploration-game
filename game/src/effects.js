// Starlight Cartographer v2 — transient effects: engine sparks, discovery
// bursts, and floating popups. Drawing + state only; the world owns when
// they spawn, this file owns how they age and look.

const FONT = (px, weight = 700) => `${weight} ${px}px "Segoe UI", system-ui, -apple-system, sans-serif`;

export function spawnParticles(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.35 + Math.random() * 0.4,
      maxLife: 0.75,
      size: 1.5 + Math.random() * 2.5,
      color,
    });
  }
}

// A bright burst where a site is charted: gold sparks flying outward.
export function burst(world, x, y, color) {
  spawnParticles(world, x, y, '#ffd27a', 18, 150);
  spawnParticles(world, x, y, color, 10, 110);
}

// Two hot sparks at the engine nozzle, called every frame while thrusting.
export function thrustPuff(world, x, y, angle) {
  const nx = x - Math.cos(angle) * 16;
  const ny = y - Math.sin(angle) * 16;
  spawnParticles(world, nx, ny, '#ffb347', 2, 70);
}

export function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color, life: 2.2, maxLife: 2.2 });
}

export function updateEffects(world, dt) {
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.max(0, 1 - 2.2 * dt);
    p.vy *= Math.max(0, 1 - 2.2 * dt);
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const p of world.popups) {
    p.life -= dt;
    p.y -= 26 * dt;
  }
  world.popups = world.popups.filter((p) => p.life > 0);
}

export function drawParticles(ctx, world, cam) {
  for (const p of world.particles) {
    const px = p.x - cam.x;
    const py = p.y - cam.y;
    if (px < -10 || px > 1290 || py < -10 || py > 810) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(px, py, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawPopups(ctx, world, cam) {
  ctx.textAlign = 'center';
  for (const p of world.popups) {
    const px = p.x - cam.x;
    const py = p.y - cam.y;
    if (px < -60 || px > 1340 || py < -20 || py > 820) continue;
    const a = Math.min(1, p.life / 0.8);
    ctx.globalAlpha = a;
    ctx.font = FONT(17, 800);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, px, py);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}
