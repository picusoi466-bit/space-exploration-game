// Starlight Cartographer: The Aurelia Reach — tuning and world layout.
// One file, one job: every number the game balances on lives here.

export const WORLD = { width: 4200, height: 2600 };

export const VIEW = { width: 1280, height: 800 };

export const SHIP = {
  startX: 2100,
  startY: 2250,
  radius: 14,
  thrust: 260, // px / s^2
  maxSpeed: 360, // px / s
  damping: 0.55, // velocity lost per second while coasting
  fuelBurn: 5.2, // fuel per second while thrusting
  solarTrickle: 0.9, // fuel per second while coasting
  refuelRate: 16, // fuel per second near a refuelling site
  scanHold: 2.4, // seconds of held scan to chart a site
  scanRange: 150, // extra reach beyond a site's edge
};

export const CARGO_TARGET = 60;

// A site is a place worth reaching: position, size, look, and what it yields.
export const SITES = [
  {
    id: 'ember', name: 'EMBER', kind: 'lava world',
    x: 620, y: 520, radius: 96,
    core: '#ff7a1a', mid: '#e63e12', rim: '#7a1500',
    detail: 'lava', yield: 12,
    find: 'Ferrite veins',
    bonus: { kind: 'fuel', amount: 25 },
    bonusText: 'Fuel cache recovered (+25 fuel).',
    blurb: 'Rivers of molten ferrite run under a cracked basalt crust.',
  },
  {
    id: 'verdant', name: 'VERDANT', kind: 'jungle world',
    x: 3450, y: 640, radius: 112,
    core: '#7fe08a', mid: '#2f9e4f', rim: '#0c4a22',
    detail: 'jungle', yield: 10,
    find: 'Xenospore cultures',
    bonus: { kind: 'cargo', amount: 4 },
    bonusText: 'Bonus find: spore samples (+4 cargo).',
    blurb: 'A canopy world. Spore clouds drift for kilometres above the treeline.',
  },
  {
    id: 'frost', name: 'FROST', kind: 'ice world',
    x: 3250, y: 1980, radius: 100,
    core: '#dff4ff', mid: '#7cc4e8', rim: '#1d5f8a',
    detail: 'ice', yield: 9, refuel: true,
    find: 'Cryo-ice cores',
    bonus: { kind: 'hull', amount: 15 },
    bonusText: 'Ice-melt repairs (+15 hull).',
    blurb: 'Glacier plains hide cores of ancient ice — melt them for fuel.',
  },
  {
    id: 'rust', name: 'RUST', kind: 'desert world',
    x: 820, y: 1990, radius: 92,
    core: '#f2c078', mid: '#c67a3a', rim: '#6e3410',
    detail: 'desert', yield: 8,
    find: 'Buried relic fields',
    bonus: { kind: 'cargo', amount: 6 },
    bonusText: 'Relic artifact recovered (+6 cargo).',
    blurb: 'Dune seas bury the ruins of a survey fleet that came before.',
  },
  {
    id: 'halo', name: 'HALO', kind: 'ringed giant',
    x: 2100, y: 1280, radius: 175,
    core: '#ffe9b0', mid: '#d9a441', rim: '#7a4d12',
    detail: 'rings', yield: 7, refuel: true,
    find: 'Ring ice harvest',
    bonus: { kind: 'fuel', amount: 25 },
    bonusText: 'Ring ice refined (+25 fuel).',
    blurb: 'A banded giant. Its rings are water ice — scoop it and refine fuel.',
  },
  {
    id: 'cinder', name: 'CINDER STATION', kind: 'orbital station',
    x: 2080, y: 380, radius: 56,
    core: '#ffd27a', mid: '#b98a2e', rim: '#5c4312',
    detail: 'station', yield: 8,
    find: 'Salvaged star-charts',
    bonus: { kind: 'cargo', amount: 4 },
    bonusText: 'Chart archive bonus (+4 cargo).',
    blurb: 'A dark station, crew long gone, its chart archive still warm.',
  },
  {
    id: 'shard', name: 'THE SHARD', kind: 'crystal field',
    x: 950, y: 1280, radius: 82,
    core: '#e6c8ff', mid: '#9a5fd0', rim: '#3d1a66',
    detail: 'crystal', yield: 9,
    find: 'Resonant crystals',
    bonus: { kind: 'cargo', amount: 6 },
    bonusText: 'Resonant crystal bonus (+6 cargo).',
    blurb: 'A field of singing crystal spires, grown in the vacuum.',
  },
];

export const ASTEROID_COUNT = 26;
export const POD_COUNT = 4;
export const POD_CARGO = 4;

export const COLORS = {
  ink: '#eef3ff',
  dim: '#9fb0d0',
  gold: '#ffd27a',
  fuel: '#3ddc84',
  hull: '#ff7a5c',
  cargo: '#6db7ff',
  panel: 'rgba(8, 14, 30, 0.82)',
  panelEdge: 'rgba(150, 180, 230, 0.28)',
};
