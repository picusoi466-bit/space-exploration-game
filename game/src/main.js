// Starlight Cartographer: The Aurelia Reach — entry point.
// Owns the loop, the screens, click-to-set-course, and the deterministic
// screenshot scenes (?shot=cover|play|scan|complete&seed=N).

import { VIEW, SHIP, CARGO_TARGET } from './config.js';
import { createWorld, updateWorld, addLog, showToast, missionComplete, chartedCount } from './world.js';
import { createInput, bindInput, consumePress, clearPresses } from './input.js';
import { render, cameraFor } from './render.js';
import { addPopup } from './effects.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '20261204');
const shot = params.get('shot');

let world = createWorld(seed);
const input = createInput();

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
window.addEventListener('resize', resize);

function screenToWorld(sx, sy) {
  const cam = cameraFor(world);
  return { x: sx + cam.x, y: sy + cam.y };
}

// Click sets a course: near a site, hold station in scan range of it;
// anywhere else, fly to the clicked point.
function onClick(sx, sy) {
  if (world.screen === 'title' || world.screen === 'complete' || world.screen === 'failed') {
    startGame();
    return;
  }
  if (world.screen !== 'play') return;
  const p = screenToWorld(sx, sy);
  let target = { x: p.x, y: p.y, siteId: null };
  for (const site of world.sites) {
    const d = Math.hypot(site.x - p.x, site.y - p.y);
    if (d < site.radius + SHIP.scanRange + 80) {
      const dir = Math.atan2(p.y - site.y, p.x - site.x);
      const hold = site.radius + 80;
      target = { x: site.x + Math.cos(dir) * hold, y: site.y + Math.sin(dir) * hold, siteId: site.id };
      break;
    }
  }
  world.autopilot = target;
  const site = target.siteId ? world.sites.find((s) => s.id === target.siteId) : null;
  showToast(world, site ? `Course set: ${site.name} — autopilot will hold in scan range.` : 'Course set — autopilot engaged.');
}

bindInput(input, canvas, { onClick });

function startGame() {
  const keepSeed = world.seed;
  world = createWorld(keepSeed);
  world.screen = 'play';
  addLog(world, 'Launched from the dock. The Reach awaits.');
}

function restart() {
  startGame();
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

// --- deterministic screenshot scenes -------------------------------------
// Each scene builds a real play state from the same world code the player
// gets, so the screenshots are renders of the game itself.

function sceneCover() {
  // Mid-survey: three sites charted, ship burning toward Ember, log full.
  world.screen = 'play';
  world.time = 188;
  const chart = (id, t, text) => {
    const site = world.sites.find((s) => s.id === id);
    site.charted = true;
    world.ship.cargo += site.yield;
    world.log.unshift({ t, text });
    if (site.bonus && site.bonus.kind === 'cargo') {
      world.ship.cargo += site.bonus.amount;
      world.log.unshift({ t: t + 1, text: site.bonusText });
    }
  };
  world.log = [];
  chart('ember', 93, 'Charted EMBER — Ferrite veins (+12 cargo)');
  chart('verdant', 140, 'Charted VERDANT — Xenospore cultures (+10 cargo)');
  chart('frost', 187, 'Charted FROST — Cryo-ice cores (+9 cargo)');
  world.log.unshift({ t: 46, text: 'Launched from the dock. The Reach awaits.' });
  world.ship.x = 1000;
  world.ship.y = 720;
  world.ship.vx = 190;
  world.ship.vy = 90;
  world.ship.angle = Math.atan2(90, 190);
  world.ship.fuel = 67;
  world.ship.hull = 96;
  world.ship.thrusting = true;
  for (let i = 0; i < 14; i++) {
    world.trail.push({ x: 1000 - i * 16, y: 720 - i * 8, a: world.ship.angle, life: 0.55 - i * 0.03 });
  }
  world.autopilot = { x: 620, y: 520, siteId: 'ember' };
  showToast(world, 'FROST charted! Cryo-ice cores.');
  world.toastUntil = world.time + 4;
  // Discovery flash at EMBER, the visible destination planet; the cargo
  // popup floats by the ship so it reads at a glance.
  world.flash = { x: 620, y: 520, at: world.time };
  addPopup(world, 1000, 720 - 34, '+12 CARGO', '#ffd27a');
}

function scenePlay() {
  // Deep in the survey: four charted, ship coasting past Halo's rings.
  world.screen = 'play';
  world.time = 322;
  for (const id of ['ember', 'verdant', 'frost', 'rust']) {
    const site = world.sites.find((s) => s.id === id);
    site.charted = true;
    world.ship.cargo += site.yield;
  }
  world.ship.cargo += 4; // verdant spore bonus
  world.log = [
    { t: 318, text: 'Charted RUST — Buried relic fields (+8 cargo)' },
    { t: 240, text: 'Recovered a supply pod (+4 cargo).' },
    { t: 187, text: 'Charted FROST — Cryo-ice cores (+9 cargo)' },
    { t: 141, text: 'Bonus find: spore samples (+4 cargo).' },
    { t: 140, text: 'Charted VERDANT — Xenospore cultures (+10 cargo)' },
    { t: 93, text: 'Charted EMBER — Ferrite veins (+12 cargo)' },
    { t: 46, text: 'Launched from the dock. The Reach awaits.' },
  ];
  world.ship.x = 2400;
  world.ship.y = 1560;
  world.ship.vx = 120;
  world.ship.vy = -40;
  world.ship.angle = Math.atan2(-40, 120);
  world.ship.fuel = 74;
  world.ship.hull = 91;
  world.autopilot = { x: 2080, y: 380, siteId: 'cinder' };
}

function sceneScan() {
  // The scan itself: holding station at the Shard, beam live, ring at 68%.
  world.screen = 'play';
  world.time = 410;
  for (const id of ['ember', 'verdant', 'frost', 'rust', 'halo']) {
    const site = world.sites.find((s) => s.id === id);
    site.charted = true;
    world.ship.cargo += site.yield;
  }
  world.ship.cargo += 4; // verdant spore bonus
  world.log = [
    { t: 402, text: 'Charted HALO — Ring ice harvest (+7 cargo)' },
    { t: 318, text: 'Charted RUST — Buried relic fields (+8 cargo)' },
    { t: 187, text: 'Charted FROST — Cryo-ice cores (+9 cargo)' },
    { t: 141, text: 'Bonus find: spore samples (+4 cargo).' },
    { t: 140, text: 'Charted VERDANT — Xenospore cultures (+10 cargo)' },
    { t: 93, text: 'Charted EMBER — Ferrite veins (+12 cargo)' },
    { t: 46, text: 'Launched from the dock. The Reach awaits.' },
  ];
  const shard = world.sites.find((s) => s.id === 'shard');
  world.ship.x = shard.x + shard.radius + 95;
  world.ship.y = shard.y - 30;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.angle = Math.atan2(shard.y - world.ship.y, shard.x - world.ship.x);
  world.ship.fuel = 58;
  world.ship.hull = 88;
  world.scanTarget = shard;
  shard.scanProgress = 0.68;
}

function sceneComplete() {
  world.screen = 'play';
  world.time = 486;
  for (const site of world.sites) {
    site.charted = true;
    world.ship.cargo += site.yield;
  }
  world.ship.cargo = 83; // 63 yield + 20 cargo bonuses across the seven sites
  world.ship.x = 2100;
  world.ship.y = 1280;
  world.ship.fuel = 41;
  world.ship.hull = 84;
  world.stats = { scans: 7, bumps: 2, pods: 1 };
  world.log = [
    { t: 486, text: 'Mission complete — the Reach is mapped and the hold is full.' },
    { t: 480, text: 'Charted CINDER STATION — Salvaged star-charts (+8 cargo)' },
    { t: 410, text: 'Charted THE SHARD — Resonant crystals (+9 cargo)' },
    { t: 402, text: 'Charted HALO — Ring ice harvest (+7 cargo)' },
    { t: 318, text: 'Charted RUST — Buried relic fields (+8 cargo)' },
  ];
  world.screen = 'complete';
}

if (shot === 'cover') sceneCover();
else if (shot === 'play') scenePlay();
else if (shot === 'scan') { sceneScan(); input.scan = true; }
else if (shot === 'complete') sceneComplete();

// --- test hook: lets automation drive a real playthrough ------------------
window.__aurelia = {
  world: () => world,
  state: () => ({
    screen: world.screen,
    charted: chartedCount(world),
    cargo: Math.floor(world.ship.cargo),
    fuel: Math.round(world.ship.fuel),
    hull: Math.round(world.ship.hull),
    time: Math.round(world.time),
    ship: { x: Math.round(world.ship.x), y: Math.round(world.ship.y) },
    missionComplete: missionComplete(world),
    cargoTarget: CARGO_TARGET,
  }),
  launch: () => { if (world.screen === 'title') startGame(); },
  clickWorld: (x, y) => {
    const cam = cameraFor(world);
    onClick(x - cam.x, y - cam.y);
  },
  setScan: (on) => { input.scan = on; },
};

// --- main loop ------------------------------------------------------------
let last = performance.now();
let elapsed = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;

  if (consumePress(input, 'Enter') || consumePress(input, 'Space')) {
    if (world.screen === 'title' || world.screen === 'complete' || world.screen === 'failed') startGame();
  }
  if (consumePress(input, 'KeyP')) {
    if (world.screen === 'play') world.screen = 'paused';
    else if (world.screen === 'paused') world.screen = 'play';
  }
  if (consumePress(input, 'KeyR')) restart();
  clearPresses(input);

  if (world.screen === 'play') updateWorld(world, input, dt);

  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  render(ctx, world, elapsed);

  if (world.screen === 'play') {
    setStatus(`Fuel ${Math.round(world.ship.fuel)} percent, hull ${Math.round(world.ship.hull)} percent, cargo ${Math.floor(world.ship.cargo)} of ${CARGO_TARGET}, ${chartedCount(world)} of 7 sites charted.`);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
