# Farelight

A 2D gravity-and-thruster cab game for the browser. You fly a lantern-fish cab, pick up odd passengers and set them down gently, over ten shifts that run from a seaside sunrise to a black hole. It belongs to the same family of games as the 1980s thruster-taxi classics, but the name, cab, characters, levels, art, sound and music are all its own.

No build step and no dependencies. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

## Controls

| | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Thrust | WASD or arrows | Left stick | Left half of the screen |
| Boost | Space or Shift | A | Boost |
| Pulse (shoves hazards away) | E or X | X | Pulse |
| Pause | P or Esc | Start | Pause button |

## How a shift works

- Land at a stop where someone is waiting, let them board, then land where the lamp, arrow and light column point.
- Feather landings raise your Glow. Each point adds 10% to every fare. Crashes and lost riders cost you Glow.
- Riders differ: some are in a hurry, some carry cake, some want near misses, some are asleep.
- Stars are for finishing, for hitting the pay target and for finding all five motes. Pay buys garage upgrades.
- Finished shifts can be flown again twelve hours later (or on the dark side, in space) with wilder hazards and 1.5x pay.

## Code

| File | Job |
|---|---|
| `js/levels.js` | The ten shifts as data |
| `js/game.js` | Simulation: physics, riders, hazards. No drawing |
| `js/gl.js` | WebGL2 sky, time of day, lighting, bloom, lensing (with a plain 2D fallback) |
| `js/art.js` | Terrain, cab, passengers, particles, weather |
| `js/audio.js` | Synthesised effects and generative music |
| `js/main.js` | Menus, input, camera, HUD, main loop |

## Tests

A bot flies every shift four times and checks that each stop and mote can be reached:

```bash
node tests/sim.test.js
```

With Playwright installed, this opens the real page, fails on any script error and saves screenshots:

```bash
node tests/shots.js . title 0 3 9 ride done
```
