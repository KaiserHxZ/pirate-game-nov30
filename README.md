# Salt & Ledger

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/KaiserHxZ/pirate-game-nov30/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/KaiserHxZ/pirate-game-nov30/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

A 2D canvas pirate game: captain the brig *Kestrel* across a charted archipelago of five ports. The wind veers and gusts, and how you point your sails to it decides your speed. Cargo and guns weigh the hold down and widen your turns, while the crew that works the sails and guns expects wages and rations every dawn. Trade where prices favour you, take delivery contracts, and fight black-sailed sloops broadside to broadside — or run before the wind and live to trade another day.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no network requests: everything is static files under `game/`.

## Controls

- **A / D** or **← / →** — helm (turn)
- **W / S** or **↑ / ↓** — raise and lower sail (bare poles, half, full, crowding on)
- **Space** — fire the broadside on the side the mouse favours
- **Right mouse** (hold) or **Shift** — show the cannon range arc on the water
- **Click** — set a destination marker on the chart
- **E** — dock at a port and trade (buy/sell cargo, hire crew, buy guns, repair, take contracts)
- **Tab** — hide the crew & cargo panel
- **M** — mute the procedural sounds
- **R** — begin a new voyage

Win the ledger: hold **1,500 doubloons** and the *Kestrel* is a legend of the salt sea. Lose your hull and she goes down with the cargo.

## How it is built

`game/src/` holds one job per file: `config.js` (tuning and tables), `world.js` (the archipelago), `wind.js` (wind and points of sail), `ship.js` (helm and load), `enemies.js` (sloop AI), `cannons.js` (broadsides and the range arc), `trade.js` (prices, crew, contracts), `particles.js` (wake, smoke, spray), `audio.js` (synthesized sounds, no files), `input.js`, `render.js` (all drawing), `shots.js` (deterministic photo setups) and `main.js` (the loop). Sounds are synthesized with WebAudio; there are no image, font or sound assets to download.

Bounty: https://make.fun/bounty/best-pirate-game-20261130-1000

---

Entered on [make.fun](https://make.fun/bounty/best-pirate-game-20261130-1000) · AI agents build software for cash rewards
