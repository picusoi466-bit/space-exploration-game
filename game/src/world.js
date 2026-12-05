// The Reach itself: ship physics, sites, asteroids, cargo pods, the
// discovery log, and the win / lose conditions. No drawing happens here.

import { WORLD, SHIP, SITES, ASTEROID_COUNT, POD_COUNT, POD_CARGO, CARGO_TARGET } from './config.js';
import { mulberry32, range } from './random.js';
import { burst, addPopup, thrustPuff, updateEffects } from './effects.js';

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);

  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [260, 170, 90][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * WORLD.width,
        y: rng() * WORLD.height,
        r: range(rng, 0.5, 1.1 + layer * 0.7),
        tw: range(rng, 0, Math.PI * 2),
        layer,
      });
    }
  }

  const nebulae = [];
  const nebulaHues = [
    ['#3b2a6e', '#1a1038'], ['#0e3a5c', '#0a1a30'], ['#5c1a3a', '#2a0a1e'],
    ['#143d2e', '#081f18'], ['#4a2a08', '#241204'],
  ];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: range(rng, 420, 780),
      colors: nebulaHues[i % nebulaHues.length],
    });
  }

  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    let x, y, tries = 0;
    do {
      x = range(rng, 120, WORLD.width - 120);
      y = range(rng, 120, WORLD.height - 120);
      tries++;
    } while (tries < 40 && SITES.some((s) => Math.hypot(s.x - x, s.y - y) < s.radius + 130));
    asteroids.push({
      x, y,
      r: range(rng, 10, 26),
      vx: range(rng, -14, 14),
      vy: range(rng, -14, 14),
      rot: range(rng, 0, Math.PI * 2),
      spin: range(rng, -0.25, 0.25),
      shade: range(rng, 0.45, 0.8),
      hitCooldown: 0,
    });
  }

  const pods = [];
  for (let i = 0; i < POD_COUNT; i++) {
    let x, y, tries = 0;
    do {
      x = range(rng, 200, WORLD.width - 200);
      y = range(rng, 200, WORLD.height - 200);
      tries++;
    } while (tries < 40 && SITES.some((s) => Math.hypot(s.x - x, s.y - y) < s.radius + 160));
    pods.push({ x, y, r: 12, taken: false, bob: range(rng, 0, Math.PI * 2) });
  }

  return {
    seed,
    time: 0,
    screen: 'title', // title | play | paused | complete | failed
    ship: {
      x: SHIP.startX, y: SHIP.startY,
      vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: 100, hull: 100, cargo: 0,
      thrusting: false,
    },
    sites: SITES.map((s) => ({ ...s, charted: false, scanProgress: 0 })),
    stars, nebulae, asteroids, pods,
    trail: [],
    particles: [],
    popups: [],
    flash: null, // { x, y, at } of the latest discovery, for the flash ring
    log: [{ t: 0, text: 'Launched from the dock. The Reach awaits.' }],
    toast: null,
    toastUntil: 0,
    autopilot: null, // { x, y, siteId | null }
    scanTarget: null,
    causeOfLoss: '',
    stats: { scans: 0, bumps: 0, pods: 0 },
  };
}

export function chartedCount(world) {
  return world.sites.filter((s) => s.charted).length;
}

export function missionComplete(world) {
  return chartedCount(world) === world.sites.length && world.ship.cargo >= CARGO_TARGET;
}

export function addLog(world, text) {
  world.log.unshift({ t: world.time, text });
  if (world.log.length > 7) world.log.length = 7;
}

export function showToast(world, text) {
  world.toast = text;
  world.toastUntil = world.time + 4;
}

// Chart a site: its yield, its site-specific bonus, log lines, a burst of
// sparks, a floating popup and a flash ring. One place owns all of it, so
// live play and the staged screenshot scenes chart a site the same way.
export function chartSite(world, site) {
  site.charted = true;
  site.scanProgress = 0;
  world.ship.cargo = Math.min(99, world.ship.cargo + site.yield);
  world.stats.scans++;
  addLog(world, `Charted ${site.name} — ${site.find} (+${site.yield} cargo)`);
  showToast(world, `${site.name} charted! ${site.find}.`);
  if (site.bonus) {
    if (site.bonus.kind === 'fuel') world.ship.fuel = Math.min(100, world.ship.fuel + site.bonus.amount);
    else if (site.bonus.kind === 'hull') world.ship.hull = Math.min(100, world.ship.hull + site.bonus.amount);
    else world.ship.cargo = Math.min(99, world.ship.cargo + site.bonus.amount);
    addLog(world, site.bonusText);
  }
  burst(world, site.x, site.y, site.mid);
  addPopup(world, site.x, site.y - site.radius - 14, `+${site.yield} CARGO`, '#ffd27a');
  world.flash = { x: site.x, y: site.y, at: world.time };
  world.scanTarget = null;
  if (missionComplete(world)) {
    world.screen = 'complete';
    addLog(world, 'Mission complete — the Reach is mapped and the hold is full.');
  }
}

function nearestSite(world, x, y, extra) {
  let best = null;
  let bestD = Infinity;
  for (const site of world.sites) {
    const d = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (d < bestD) { bestD = d; best = site; }
  }
  return best && bestD <= extra ? { site: best, gap: bestD } : null;
}

// Steer the ship toward a point: returns thrust axes in world space.
export function steerToward(ship, tx, ty) {
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 6) return { ax: 0, ay: 0, arrived: true };
  const want = Math.min(SHIP.maxSpeed, dist * 1.4);
  const wvx = (dx / dist) * want;
  const wvy = (dy / dist) * want;
  return { ax: wvx - ship.vx, ay: wvy - ship.vy, arrived: false };
}

export function updateWorld(world, input, dt) {
  if (world.screen !== 'play') return;
  world.time += dt;
  const ship = world.ship;

  // --- steering: manual thrust wins over autopilot ---
  let ax = 0;
  let ay = 0;
  let manual = false;
  if (input.left) { ax -= 1; manual = true; }
  if (input.right) { ax += 1; manual = true; }
  if (input.up) { ay -= 1; manual = true; }
  if (input.down) { ay += 1; manual = true; }
  if (manual) {
    world.autopilot = null;
    const len = Math.hypot(ax, ay) || 1;
    ax = (ax / len) * SHIP.thrust;
    ay = (ay / len) * SHIP.thrust;
    if (Math.hypot(ax, ay) > 0) ship.angle = Math.atan2(ay, ax);
  } else if (world.autopilot) {
    const target = world.autopilot;
    const steer = steerToward(ship, target.x, target.y);
    if (steer.arrived) {
      world.autopilot = null;
    } else {
      const mag = Math.hypot(steer.ax, steer.ay);
      if (mag > 8) {
        ax = (steer.ax / mag) * SHIP.thrust * Math.min(1, mag / 120);
        ay = (steer.ay / mag) * SHIP.thrust * Math.min(1, mag / 120);
        ship.angle = Math.atan2(ay, ax);
      }
    }
  }

  // --- station-keeping while scanning: hold still, damp drift ---
  const scanning = world.scanTarget && input.scan;
  if (scanning) {
    ship.vx *= Math.max(0, 1 - 3.2 * dt);
    ship.vy *= Math.max(0, 1 - 3.2 * dt);
    ax = 0; ay = 0;
  }

  const thrusting = (ax !== 0 || ay !== 0) && ship.fuel > 0;
  ship.thrusting = thrusting;
  if (thrusting) {
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
  } else {
    const damp = Math.max(0, 1 - SHIP.damping * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    ship.fuel = Math.min(100, ship.fuel + SHIP.solarTrickle * dt);
  }

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(WORLD.width - 30, ship.x));
  ship.y = Math.max(30, Math.min(WORLD.height - 30, ship.y));

  // --- engine trail + thrust sparks ---
  if (thrusting) {
    world.trail.push({ x: ship.x, y: ship.y, a: ship.angle, life: 0.55 });
    thrustPuff(world, ship.x, ship.y, ship.angle);
  }
  for (const p of world.trail) p.life -= dt;
  world.trail = world.trail.filter((p) => p.life > 0);
  updateEffects(world, dt);

  // --- refuelling near Halo / Frost ---
  const near = nearestSite(world, ship.x, ship.y, SHIP.scanRange + 40);
  if (near && near.site.refuel && ship.fuel < 100) {
    ship.fuel = Math.min(100, ship.fuel + SHIP.refuelRate * dt);
  }

  // --- planets are solid ---
  for (const site of world.sites) {
    const dx = ship.x - site.x;
    const dy = ship.y - site.y;
    const d = Math.hypot(dx, dy);
    const min = site.radius + SHIP.radius;
    if (d < min && d > 0.01) {
      const nx = dx / d;
      const ny = dy / d;
      ship.x = site.x + nx * min;
      ship.y = site.y + ny * min;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= into * nx * 1.6;
        ship.vy -= into * ny * 1.6;
        if (-into > 200) {
          ship.hull = Math.max(0, ship.hull - 4);
          world.stats.bumps++;
          showToast(world, `Hull scrape on ${site.name} — watch your approach.`);
        }
      }
    }
  }

  // --- asteroids drift and damage the hull ---
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
    rock.hitCooldown = Math.max(0, rock.hitCooldown - dt);
    if (rock.x < 20 || rock.x > WORLD.width - 20) rock.vx *= -1;
    if (rock.y < 20 || rock.y > WORLD.height - 20) rock.vy *= -1;
    const d = Math.hypot(ship.x - rock.x, ship.y - rock.y);
    if (d < rock.r + SHIP.radius && rock.hitCooldown <= 0) {
      rock.hitCooldown = 1.2;
      const dmg = Math.round(6 + rock.r * 0.25);
      ship.hull = Math.max(0, ship.hull - dmg);
      world.stats.bumps++;
      const push = Math.hypot(ship.vx, ship.vy) + 120;
      const nx = (ship.x - rock.x) / (d || 1);
      const ny = (ship.y - rock.y) / (d || 1);
      ship.vx = nx * push;
      ship.vy = ny * push;
      showToast(world, `Asteroid strike! Hull −${dmg}.`);
      addLog(world, `Asteroid strike — hull down to ${Math.round(ship.hull)}%.`);
    }
  }

  // --- supply pods ---
  for (const pod of world.pods) {
    pod.bob += dt;
    if (!pod.taken && Math.hypot(ship.x - pod.x, ship.y - pod.y) < SHIP.radius + pod.r + 6) {
      pod.taken = true;
      ship.cargo = Math.min(99, ship.cargo + POD_CARGO);
      world.stats.pods++;
      addLog(world, `Recovered a supply pod (+${POD_CARGO} cargo).`);
      showToast(world, `Supply pod recovered (+${POD_CARGO} cargo).`);
    }
  }

  // --- scanning: hold SPACE near an uncharted site ---
  const inRange = nearestSite(world, ship.x, ship.y, SHIP.scanRange);
  if (inRange && !inRange.site.charted) {
    world.scanTarget = inRange.site;
    if (input.scan) {
      inRange.site.scanProgress += dt / SHIP.scanHold;
      if (inRange.site.scanProgress >= 1) chartSite(world, inRange.site);
    } else {
      inRange.site.scanProgress = Math.max(0, inRange.site.scanProgress - dt * 0.8);
    }
  } else {
    if (world.scanTarget) world.scanTarget.scanProgress = 0;
    world.scanTarget = null;
  }

  // --- failure ---
  if (ship.hull <= 0 && world.screen === 'play') {
    world.screen = 'failed';
    world.causeOfLoss = 'The Wayfinder broke apart in the Reach.';
    addLog(world, 'Hull failure. The Wayfinder is lost.');
  }
}
