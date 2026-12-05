// Everything the player sees: the Reach, the ship, and the HUD.
// Drawing only — all game state lives in world.js.

import { WORLD, VIEW, SHIP, COLORS, CARGO_TARGET } from './config.js';
import { chartedCount, formatTime } from './world.js';
import { drawParticles, drawPopups } from './effects.js';

const FONT = (px, weight = 600) => `${weight} ${px}px "Segoe UI", system-ui, -apple-system, sans-serif`;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, world, cam, t) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // A distant sun, low and bright on the Reach's edge.
  const sunX = 3850 - cam.x * 0.12;
  const sunY = 260 - cam.y * 0.12;
  if (sunX > -300 && sunX < VIEW.width + 300 && sunY > -300 && sunY < VIEW.height + 300) {
    const sun = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 260);
    sun.addColorStop(0, 'rgba(255, 236, 180, 0.5)');
    sun.addColorStop(0.25, 'rgba(255, 200, 110, 0.16)');
    sun.addColorStop(1, 'rgba(255, 200, 110, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nebula washes, slow and deep.
  for (const neb of world.nebulae) {
    const sx = neb.x - cam.x * 0.55;
    const sy = neb.y - cam.y * 0.55;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, neb.r);
    g.addColorStop(0, neb.colors[0] + '55');
    g.addColorStop(0.6, neb.colors[0] + '22');
    g.addColorStop(1, neb.colors[1] + '00');
    ctx.fillStyle = g;
    ctx.fillRect(sx - neb.r, sy - neb.r, neb.r * 2, neb.r * 2);
  }

  // Starfield in three parallax layers, twinkling.
  for (const star of world.stars) {
    const par = 0.25 + star.layer * 0.25;
    let sx = (star.x - cam.x * par) % WORLD.width;
    let sy = (star.y - cam.y * par) % WORLD.height;
    if (sx < 0) sx += WORLD.width;
    if (sy < 0) sy += WORLD.height;
    if (sx > VIEW.width || sy > VIEW.height) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(t * 1.6 + star.tw);
    ctx.globalAlpha = twinkle * (0.5 + star.layer * 0.25);
    ctx.fillStyle = star.layer === 2 ? '#cfe0ff' : '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
    ctx.fill();
    // The brightest stars sparkle with a four-point cross.
    if (star.layer === 2 && star.r > 1.5) {
      ctx.strokeStyle = 'rgba(207, 224, 255, 0.8)';
      ctx.lineWidth = 1;
      const s = star.r * 4;
      ctx.beginPath();
      ctx.moveTo(sx - s, sy);
      ctx.lineTo(sx + s, sy);
      ctx.moveTo(sx, sy - s);
      ctx.lineTo(sx, sy + s);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawSite(ctx, site, cam, t) {
  const sx = site.x - cam.x;
  const sy = site.y - cam.y;
  if (sx < -site.radius - 260 || sx > VIEW.width + site.radius + 260 ||
      sy < -site.radius - 260 || sy > VIEW.height + site.radius + 260) return;

  // Scan-range ring for uncharted sites.
  if (!site.charted) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 210, 122, 0.4)';
    ctx.setLineDash([6, 10]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, site.radius + SHIP.scanRange, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const glow = ctx.createRadialGradient(sx, sy, site.radius * 0.4, sx, sy, site.radius * 1.9);
  glow.addColorStop(0, site.mid + '44');
  glow.addColorStop(1, site.mid + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - site.radius * 2, sy - site.radius * 2, site.radius * 4, site.radius * 4);

  const body = ctx.createRadialGradient(
    sx - site.radius * 0.35, sy - site.radius * 0.4, site.radius * 0.1,
    sx, sy, site.radius,
  );
  body.addColorStop(0, site.core);
  body.addColorStop(0.55, site.mid);
  body.addColorStop(1, site.rim);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, site.radius, 0, Math.PI * 2);
  ctx.fill();

  // Surface character per kind.
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, site.radius, 0, Math.PI * 2);
  ctx.clip();
  if (site.detail === 'lava') {
    ctx.strokeStyle = 'rgba(255, 220, 120, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - site.radius * 0.7, sy + site.radius * 0.1);
    ctx.bezierCurveTo(sx - site.radius * 0.2, sy - site.radius * 0.35, sx + site.radius * 0.2, sy + site.radius * 0.4, sx + site.radius * 0.75, sy - site.radius * 0.05);
    ctx.stroke();
    ctx.fillStyle = 'rgba(60, 10, 0, 0.35)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(sx - site.radius * 0.5 + i * site.radius * 0.28, sy - site.radius * 0.45 + (i % 2) * site.radius * 0.5, site.radius * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.detail === 'jungle') {
    ctx.fillStyle = 'rgba(10, 60, 25, 0.5)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(sx - site.radius * 0.6 + i * site.radius * 0.2, sy + Math.sin(i * 1.7) * site.radius * 0.4, site.radius * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(220, 255, 200, 0.35)';
    ctx.beginPath();
    ctx.arc(sx + site.radius * 0.3, sy - site.radius * 0.35, site.radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.detail === 'ice') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(sx, sy - site.radius * 0.82, site.radius * 0.75, site.radius * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(sx - site.radius * 0.7, sy - site.radius * 0.2 + i * site.radius * 0.3);
      ctx.lineTo(sx + site.radius * 0.7, sy - site.radius * 0.05 + i * site.radius * 0.28);
      ctx.stroke();
    }
  } else if (site.detail === 'desert') {
    ctx.strokeStyle = 'rgba(120, 60, 10, 0.45)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(sx - site.radius, sy - site.radius * 0.5 + i * site.radius * 0.4);
      ctx.bezierCurveTo(sx - site.radius * 0.3, sy - site.radius * 0.7 + i * site.radius * 0.4, sx + site.radius * 0.3, sy - site.radius * 0.3 + i * site.radius * 0.4, sx + site.radius, sy - site.radius * 0.5 + i * site.radius * 0.4);
      ctx.stroke();
    }
  } else if (site.detail === 'rings') {
    ctx.strokeStyle = 'rgba(255, 220, 140, 0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(sx - site.radius * 0.5, sy - site.radius * 0.4 + i * site.radius * 0.2);
      ctx.bezierCurveTo(sx, sy - site.radius * 0.15 + i * site.radius * 0.2, sx + site.radius * 0.5, sy - site.radius * 0.5 + i * site.radius * 0.2, sx + site.radius * 0.8, sy - site.radius * 0.1 + i * site.radius * 0.2);
      ctx.stroke();
    }
  } else if (site.detail === 'station') {
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, site.radius * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - site.radius, sy);
    ctx.lineTo(sx + site.radius, sy);
    ctx.moveTo(sx, sy - site.radius);
    ctx.lineTo(sx, sy + site.radius);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 220, 130, 0.9)';
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + t * 0.1;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * site.radius * 0.55, sy + Math.sin(a) * site.radius * 0.55, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.detail === 'crystal') {
    ctx.fillStyle = 'rgba(240, 220, 255, 0.75)';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const bx = sx + Math.cos(a) * site.radius * 0.55;
      const by = sy + Math.sin(a) * site.radius * 0.55;
      ctx.beginPath();
      ctx.moveTo(bx - 8, by + 10);
      ctx.lineTo(bx, by - site.radius * 0.42);
      ctx.lineTo(bx + 8, by + 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Living surface detail: embers, spores and glints that move with time.
  if (site.detail === 'lava') {
    ctx.fillStyle = 'rgba(255, 214, 120, 0.9)';
    for (let i = 0; i < 4; i++) {
      const ex = sx - site.radius * 0.5 + i * site.radius * 0.28;
      const ey = sy + Math.sin(t * 2.2 + i * 1.9) * site.radius * 0.3;
      ctx.beginPath();
      ctx.arc(ex, ey, 2.5 + Math.sin(t * 3 + i) * 1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.detail === 'jungle') {
    ctx.fillStyle = 'rgba(190, 255, 170, 0.55)';
    for (let i = 0; i < 5; i++) {
      const px = sx - site.radius * 0.6 + ((t * 12 + i * 47) % (site.radius * 1.2));
      const py = sy - site.radius * 0.4 + Math.sin(t * 1.4 + i * 2.1) * site.radius * 0.35;
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.detail === 'ice') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const gx = sx - site.radius * 0.4 + i * site.radius * 0.4;
      const gy = sy + Math.sin(i * 2.4) * site.radius * 0.3;
      const gl = 5 + 3 * Math.sin(t * 2 + i * 1.3);
      ctx.beginPath();
      ctx.moveTo(gx - gl, gy);
      ctx.lineTo(gx + gl, gy);
      ctx.moveTo(gx, gy - gl);
      ctx.lineTo(gx, gy + gl);
      ctx.stroke();
    }
  } else if (site.detail === 'desert') {
    ctx.fillStyle = 'rgba(60, 25, 5, 0.3)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + site.radius * 0.55, site.radius * 0.9, site.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.detail === 'crystal') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + t * 0.15;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * site.radius * 0.3, sy + Math.sin(a) * site.radius * 0.3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Atmosphere rim, a soft ring of light hugging the planet's edge.
  const rim = ctx.createRadialGradient(sx, sy, site.radius * 0.8, sx, sy, site.radius * 1.28);
  rim.addColorStop(0, site.mid + '00');
  rim.addColorStop(0.65, site.mid + '30');
  rim.addColorStop(1, site.mid + '00');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(sx, sy, site.radius * 1.28, 0, Math.PI * 2);
  ctx.fill();

  // Halo's rings, drawn over the body.
  if (site.detail === 'rings') {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(255, 214, 130, 0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius * 1.85, site.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius * 2.15, site.radius * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Label + charted tick, clamped so it never slides under the top bar —
  // and only when the site itself is on screen, so a far planet's name
  // never floats over the HUD or the log panel.
  const onScreen = sx > -site.radius && sx < VIEW.width + site.radius &&
    sy > -site.radius && sy < VIEW.height + site.radius;
  if (onScreen) {
    ctx.font = FONT(15, 700);
    ctx.textAlign = 'center';
    ctx.fillStyle = site.charted ? COLORS.gold : 'rgba(238, 243, 255, 0.85)';
    const labelX = Math.max(90, Math.min(VIEW.width - 90, sx));
    const labelY = Math.min(VIEW.height - 26, Math.max(70, sy - site.radius - (site.detail === 'rings' ? 26 : 12)));
    ctx.fillText((site.charted ? '✓ ' : '◇ ') + site.name, labelX, labelY);
    if (site.charted) {
      ctx.font = FONT(11, 600);
      ctx.fillStyle = 'rgba(255, 210, 122, 0.8)';
      ctx.fillText(site.find.toUpperCase(), labelX, labelY + 16);
    }
  }
}

function drawShip(ctx, world, cam, t) {
  const ship = world.ship;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;

  // Engine trail.
  for (const p of world.trail) {
    const px = p.x - cam.x;
    const py = p.y - cam.y;
    const alpha = Math.max(0, p.life / 0.55) * 0.7;
    ctx.strokeStyle = `rgba(120, 200, 255, ${alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px - Math.cos(p.a) * 10, py - Math.sin(p.a) * 10);
    ctx.lineTo(px - Math.cos(p.a) * 34, py - Math.sin(p.a) * 34);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.shadowColor = '#7cc4ff';
  ctx.shadowBlur = 18;
  ctx.rotate(ship.angle + Math.PI / 2);
  // Hull: a swept survey dart.
  const hull = ctx.createLinearGradient(0, -20, 0, 14);
  hull.addColorStop(0, '#f4f8ff');
  hull.addColorStop(0.55, '#b9cbe8');
  hull.addColorStop(1, '#5f7ba8');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(11, 10);
  ctx.lineTo(5, 6);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 6);
  ctx.lineTo(-11, 10);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Cockpit + gold trim.
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.arc(0, -6, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 122, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-8, 4);
  ctx.lineTo(8, 4);
  ctx.stroke();
  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flick = 10 + Math.random() * 8;
    const flame = ctx.createLinearGradient(0, 10, 0, 10 + flick + 12);
    flame.addColorStop(0, 'rgba(255, 240, 170, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 150, 60, 0.8)');
    flame.addColorStop(1, 'rgba(255, 80, 30, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-5, 10);
    ctx.lineTo(0, 10 + flick + 12);
    ctx.lineTo(5, 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Scan beam + progress ring.
  if (world.scanTarget) {
    const site = world.scanTarget;
    const tx = site.x - cam.x;
    const ty = site.y - cam.y;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 210, 122, 0.75)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(tx, ty, site.radius + 18, -Math.PI / 2, -Math.PI / 2 + site.scanProgress * Math.PI * 2);
    ctx.stroke();
    ctx.font = FONT(13, 700);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(`SCANNING ${site.name} ${Math.floor(site.scanProgress * 100)}%`, tx, ty + site.radius + 42);
    // Expanding scan pulse rings, two waves chasing each other outward.
    for (let i = 0; i < 2; i++) {
      const phase = (t * 0.7 + i * 0.5) % 1;
      const rr = site.radius + 18 + phase * 90;
      ctx.strokeStyle = `rgba(255, 210, 122, ${0.55 * (1 - phase)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(tx, ty, rr, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawBar(ctx, x, y, w, h, label, value, max, color, text) {
  ctx.font = FONT(11, 700);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(label, x, y + 11);
  ctx.fillStyle = 'rgba(10, 16, 32, 0.9)';
  roundRect(ctx, x + 52, y, w, h, 3);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x + 52, y, Math.max(4, (w * value) / max), h, 3);
  ctx.fill();
  ctx.font = FONT(11, 700);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(text, x + 52 + w + 6, y + 11);
}

function drawHud(ctx, world) {
  const ship = world.ship;
  const charted = chartedCount(world);

  // Top bar.
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, VIEW.width, 52);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, 52, VIEW.width, 1);

  ctx.font = FONT(19, 800);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText('STARLIGHT CARTOGRAPHER', 16, 22);
  ctx.font = FONT(10, 600);
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('AURELIA REACH  ·  SURVEY SHIP WAYFINDER', 16, 38);

  drawBar(ctx, 330, 8, 110, 15, 'FUEL', ship.fuel, 100, COLORS.fuel, `${Math.round(ship.fuel)}%`);
  drawBar(ctx, 330, 30, 110, 15, 'HULL', ship.hull, 100, COLORS.hull, `${Math.round(ship.hull)}%`);
  drawBar(ctx, 540, 8, 110, 15, 'CARGO', ship.cargo, CARGO_TARGET, COLORS.cargo, `${Math.floor(ship.cargo)}/${CARGO_TARGET}`);
  drawBar(ctx, 540, 30, 110, 15, 'CHARTED', charted, 7, COLORS.gold, `${charted}/7`);

  ctx.font = FONT(12, 700);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(`◆  TIME ${formatTime(world.time)}`, VIEW.width - 16, 22);
  ctx.font = FONT(11, 600);
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('WASD / ARROWS thrust · SPACE scan · CLICK set course · P pause', VIEW.width - 16, 40);
  ctx.textAlign = 'left';

  // Discovery log, right side.
  const logX = VIEW.width - 296;
  const logY = 64;
  const logW = 280;
  const logH = 24 + world.log.length * 34;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, logX, logY, logW, logH, 6);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.stroke();
  ctx.font = FONT(12, 800);
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('✦  DISCOVERY LOG', logX + 12, logY + 18);
  ctx.font = FONT(12, 600);
  world.log.forEach((entry, i) => {
    const y = logY + 40 + i * 34;
    ctx.fillStyle = COLORS.dim;
    ctx.fillText(`[${formatTime(entry.t)}]`, logX + 12, y);
    ctx.fillStyle = COLORS.ink;
    wrapText(ctx, entry.text, logX + 62, y, logW - 74, 15);
  });

  // Star-map minimap, bottom left.
  const mapX = 16;
  const mapY = VIEW.height - 168;
  const mapW = 200;
  const mapH = 152;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, mapX, mapY, mapW, mapH, 6);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.stroke();
  ctx.font = FONT(11, 800);
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('STAR MAP', mapX + 10, mapY + 16);
  const mx = (x) => mapX + 10 + (x / WORLD.width) * (mapW - 20);
  const my = (y) => mapY + 24 + (y / WORLD.height) * (mapH - 34);
  ctx.strokeStyle = 'rgba(150, 180, 230, 0.25)';
  ctx.strokeRect(mapX + 10, mapY + 24, mapW - 20, mapH - 34);
  for (const site of world.sites) {
    ctx.fillStyle = site.charted ? COLORS.gold : site.mid;
    ctx.beginPath();
    ctx.arc(mx(site.x), my(site.y), site.charted ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (site.charted) {
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx(site.x), my(site.y), 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx(ship.x), my(ship.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.beginPath();
  ctx.arc(mx(ship.x), my(ship.y), 6.5, 0, Math.PI * 2);
  ctx.stroke();

  // Toast banner.
  if (world.toast && world.time < world.toastUntil) {
    ctx.font = FONT(15, 700);
    const w = ctx.measureText(world.toast).width + 36;
    const tx = (VIEW.width - w) / 2;
    ctx.fillStyle = 'rgba(20, 16, 4, 0.88)';
    roundRect(ctx, tx, 96, w, 32, 6);
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(world.toast, VIEW.width / 2, 117);
    ctx.textAlign = 'left';
  }

  // Objective tracker, bottom centre above the hint line.
  ctx.font = FONT(13, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(`◆  OBJECTIVE — Chart all 7 sites   •   Sites ${charted}/7   •   Cargo ${Math.floor(ship.cargo)}/${CARGO_TARGET}`, VIEW.width / 2, VIEW.height - 38);
  ctx.textAlign = 'left';

  // Guidance beacon: a gold arrow at the screen edge toward the nearest
  // uncharted site, so the player always knows where to fly next.
  if (world.screen === 'play') {
    let target = null;
    let best = Infinity;
    for (const site of world.sites) {
      if (site.charted) continue;
      const d = Math.hypot(site.x - ship.x, site.y - ship.y);
      if (d < best) { best = d; target = site; }
    }
    if (target) {
      const cam = cameraFor(world);
      const tx = target.x - cam.x;
      const ty = target.y - cam.y;
      if (tx < 40 || tx > VIEW.width - 40 || ty < 90 || ty > VIEW.height - 40) {
        const ang = Math.atan2(ty - VIEW.height / 2, tx - VIEW.width / 2);
        const ax = VIEW.width / 2 + Math.cos(ang) * (VIEW.width / 2 - 70);
        const ay = Math.max(120, Math.min(VIEW.height - 130, VIEW.height / 2 + Math.sin(ang) * (VIEW.height / 2 - 70)));
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = COLORS.gold;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-10, -10);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-10, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.font = FONT(12, 800);
        ctx.textAlign = 'center';
        ctx.fillStyle = COLORS.gold;
        ctx.fillText(`NEXT: ${target.name}`, ax, ay - 22);
        ctx.textAlign = 'left';
      }
    }
  }

  // Autopilot / scan hints, bottom centre.
  ctx.font = FONT(13, 600);
  ctx.textAlign = 'center';
  if (world.scanTarget) {
    ctx.fillStyle = 'rgba(255, 210, 122, 0.95)';
    ctx.fillText('Hold SPACE to scan — station-keeping engaged', VIEW.width / 2, VIEW.height - 16);
  } else if (world.autopilot) {
    ctx.fillStyle = 'rgba(160, 200, 255, 0.95)';
    ctx.fillText('Autopilot engaged — flying to your marker. Click anywhere to retarget.', VIEW.width / 2, VIEW.height - 16);
  } else {
    ctx.fillStyle = 'rgba(159, 176, 208, 0.85)';
    ctx.fillText('Goal: chart all 7 sites and fill the hold to 60 cargo', VIEW.width / 2, VIEW.height - 16);
  }
  ctx.textAlign = 'left';
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, ly);
      line = word;
      ly += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, ly);
}

function overlay(ctx, title, lines, accent, prompt = '—  PRESS ENTER OR CLICK TO LAUNCH  —', accentLine = '') {
  ctx.fillStyle = 'rgba(4, 7, 15, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = FONT(46, 800);
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(title, VIEW.width / 2, 250);
  let y = 300;
  if (accentLine) {
    ctx.font = FONT(18, 800);
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(accentLine, VIEW.width / 2, y);
    y += 38;
  }
  ctx.font = FONT(17, 600);
  ctx.fillStyle = COLORS.dim;
  for (const line of lines) {
    ctx.fillText(line, VIEW.width / 2, y);
    y += 30;
  }
  ctx.font = FONT(16, 800);
  ctx.fillStyle = accent;
  ctx.fillText(prompt, VIEW.width / 2, y + 36);
  ctx.textAlign = 'left';
}

function drawScreen(ctx, world) {
  if (world.screen === 'title') {
    overlay(ctx, 'STARLIGHT CARTOGRAPHER', [
      'The Aurelia Reach is unmapped. You fly the survey ship Wayfinder.',
      'Chart all seven sites, fill the cargo hold, and bring the map home.',
      '',
      'WASD / ARROWS — thrust      SPACE — scan a site      CLICK — set a course',
      'P — pause      R — restart      Fuel burns as you thrust; HALO and FROST refuel you.',
    ], COLORS.gold, undefined, '◆  OBJECTIVE — Chart all 7 sites  •  Fill cargo to 60  ◆');
  } else if (world.screen === 'paused') {
    overlay(ctx, 'PAUSED', [
      'The Reach waits. Your charts are safe.',
      '',
      'P — resume      R — restart the survey',
    ], COLORS.gold, '—  PRESS P TO RESUME  —');
  } else if (world.screen === 'complete') {
    overlay(ctx, 'MISSION COMPLETE', [
      `All 7 sites charted in ${formatTime(world.time)} — cargo ${Math.floor(world.ship.cargo)} / ${CARGO_TARGET}.`,
      `Scans: ${world.stats.scans}   Supply pods: ${world.stats.pods}   Hull: ${Math.round(world.ship.hull)}%`,
      '',
      'The Aurelia Reach is mapped. The Wayfinder flies home a cartographer.',
    ], COLORS.gold, '—  PRESS ENTER OR CLICK TO FLY AGAIN  —');
  } else if (world.screen === 'failed') {
    overlay(ctx, 'SURVEY LOST', [
      world.causeOfLoss,
      `Charted ${chartedCount(world)} of 7 sites before the Wayfinder was lost.`,
      '',
      'R — try the Reach again',
    ], COLORS.hull, '—  PRESS ENTER OR CLICK TO FLY AGAIN  —');
  }
}

export function cameraFor(world) {
  const x = Math.max(0, Math.min(WORLD.width - VIEW.width, world.ship.x - VIEW.width / 2));
  const y = Math.max(0, Math.min(WORLD.height - VIEW.height, world.ship.y - VIEW.height / 2));
  return { x, y };
}

export function render(ctx, world, t) {
  const cam = cameraFor(world);
  drawBackground(ctx, world, cam, t);
  for (const site of world.sites) drawSite(ctx, site, cam, t);
  // Pods.
  for (const pod of world.pods) {
    if (pod.taken) continue;
    const px = pod.x - cam.x;
    const py = pod.y - cam.y + Math.sin(pod.bob) * 3;
    if (px < -20 || px > VIEW.width + 20 || py < -20 || py > VIEW.height + 20) continue;
    ctx.save();
    ctx.shadowColor = COLORS.gold;
    ctx.shadowBlur = 12;
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(px, py, pod.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#20160a';
    ctx.font = FONT(11, 800);
    ctx.textAlign = 'center';
    ctx.fillText('+4', px, py + 4);
    ctx.restore();
  }
  // Asteroids.
  for (const rock of world.asteroids) {
    const rx = rock.x - cam.x;
    const ry = rock.y - cam.y;
    if (rx < -40 || rx > VIEW.width + 40 || ry < -40 || ry > VIEW.height + 40) continue;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(rock.rot);
    ctx.fillStyle = `rgb(${Math.round(150 * rock.shade)}, ${Math.round(140 * rock.shade)}, ${Math.round(130 * rock.shade)})`;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rr = rock.r * (0.78 + 0.22 * Math.sin(i * 2.7 + rock.r));
      const vx = Math.cos(a) * rr;
      const vy = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  drawShip(ctx, world, cam, t);
  // Discovery flash: a gold ring still expanding from the latest chart.
  if (world.flash) {
    const age = world.time - world.flash.at;
    if (age >= 0 && age < 1.2) {
      const fx = world.flash.x - cam.x;
      const fy = world.flash.y - cam.y;
      ctx.strokeStyle = `rgba(255, 210, 122, ${0.6 * (1 - age / 1.2)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(fx, fy, 60 + age * 220, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  drawParticles(ctx, world, cam);
  drawPopups(ctx, world, cam);
  drawHud(ctx, world);
  if (world.screen !== 'play') drawScreen(ctx, world);
}
