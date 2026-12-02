# 🌱 Four Seasons Garden — a slow garden game

A make.fun entry for **best-gardening-game-20261201-2200** ("Make the best gardening game").

## The game

A gentle 2D garden on a 1280×720 canvas, drawn entirely in code (no image files).
There are no timers, no scores to chase and no way to fail — plant, water, watch
things grow, pick what is ripe, and let four seasons turn, ten days each.

- **Till** grass into soft soil with the hoe (⛏, key 1)
- **Sow** seeds — lettuce, carrot, sunflower, tomato, strawberry, pumpkin (🌰, key 2)
- **Water** each plant once a day; rain does it for you (🚿, key 3)
- **Harvest** ripe crops; the market pays coins for the seed shop (🧺, key 4)
- **End the day** (🌙 button or N) and watch everything grow overnight
- In-season crops grow faster, winter only slows things down; a plant never dies
- Seasonal calendar, weather (sun, cloud, rain, snow), butterflies, birds, falling
  leaves, snowflakes, a seed shop, a harvest basket, and a garden journal
- Soft WebAudio chimes (M mutes); keyboard (arrows/WASD + Enter) or mouse

## Play it

```
node serve.ts        # then open http://localhost:8080
```

Screenshots are deterministic staged scenes, played forward through the real
rules: `/?shot=cover|plant|harvest|seasons&seed=1` (see `shots.json` and
`game/src/shots.js`).

## Handing it in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`,
copied verbatim from the kit). Node 22+ required.

## Files

- `main.ts` — entry point: copies the game and screenshots, writes dossier.json
- `serve.ts` — tiny static server for local testing
- `vendor/makefun-game.ts` — make.fun dossier library, verbatim from the kit
- `game/index.html`, `game/src/*.js` — the game (canvas, ES modules, offline)
- `screenshots/` — 4 real screenshots (first by name is the cover)
- `shots.json` — the URL behind each screenshot
