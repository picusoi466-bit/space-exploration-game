[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/picusoi466-bit/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/picusoi466-bit/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Starlight Cartographer: The Aurelia Reach

A 2D canvas space exploration game. You fly the survey ship **Wayfinder**
through the Aurelia Reach — seven unmapped sites, drifting asteroids, and a
cargo hold to fill. Chart every site and bring the map home.

## The goal

- **Chart all 7 sites** — hold SPACE near a site to scan it. Each charted site
  adds its find to your cargo, plus a site-specific bonus: a fuel cache on
  Ember and Halo, hull repairs on Frost, extra cargo finds on Verdant, Rust,
  Cinder Station and the Shard.
- **Fill the hold to 60 cargo** — site yields and bonuses plus recovered
  supply pods.
- Chart all 7 and reach 60 cargo and the mission is complete. A gold arrow at
  the screen edge always points at the nearest uncharted site, and the
  objective tracker under the HUD shows your progress at a glance.

## The seven sites

| Site | World | Find |
| --- | --- | --- |
| Ember | Lava world | Ferrite veins (+12) |
| Verdant | Jungle world | Xenospore cultures (+10) |
| Frost | Ice world | Cryo-ice cores (+9) — refuels you |
| Rust | Desert world | Buried relic fields (+8) |
| Halo | Ringed giant | Ring ice harvest (+7) — refuels you |
| Cinder Station | Orbital station | Salvaged star-charts (+8) |
| The Shard | Crystal field | Resonant crystals (+9) |

## Controls

- **WASD / arrow keys** — thrust (burns fuel)
- **SPACE (hold)** — scan a nearby site; station-keeping holds you steady
- **Click** — set a course; the autopilot flies there and holds station in scan range
- **P** — pause · **R** — restart · **Enter / click** — launch

## Flying well

Fuel burns while you thrust, trickles back from the sun while you coast, and
refills fast near Halo and Frost. Asteroids damage your hull on impact, and
planets are solid — a fast approach costs hull. Every find is written to the
on-screen discovery log, and the star-map minimap tracks your charts.

## Play it

Open `game/index.html` in desktop Chrome (serve the `game/` folder from any
static server; the game makes no network requests and uses no libraries), or
run `node serve.ts` and open http://localhost:8080.

## Layout

- `game/src/config.js` — tuning and the seven sites
- `game/src/random.js` — seeded randomness for stars, nebulae, asteroids
- `game/src/world.js` — physics, scanning, collisions, log, win/lose
- `game/src/effects.js` — engine sparks, discovery bursts, floating popups
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — all drawing: space, planets, ship, HUD, screens
- `game/src/main.js` — loop, screens, click-to-course, screenshot scenes
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `/output/dossier.json`
- `screenshots/` — renders of the game itself (cover first)

MIT licensed.
