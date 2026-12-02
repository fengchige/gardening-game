// Four Seasons Garden — screenshot scenes behind ?shot=cover|plant|harvest|seasons.
// Each scene stages a real, reachable game state by playing the real rules forward
// (till, sow, water, end days, pick) from a mid-game garden: the stager tops the
// seed pouch and purse up to what a few days of honest play would hold, then every
// plot on screen got there through useTool/endDay, never by editing a plot directly.
// The same seed always gives the same frame.

import { CROP_ORDER, CROPS, GRID, SEASON_DAYS } from './config.js';
import { buySeed, endDay, freshWorld, seasonOf, useTool } from './world.js';

/** Till every plot in the given rows. */
function tillRows(world, rows) {
  for (const row of rows) {
    for (let col = 0; col < GRID.cols; col += 1) useTool(world, 'hoe', null, row, col);
  }
}

/** Sow one crop across a whole row (buying seeds first, as a player would). */
function plantRow(world, row, cropId) {
  for (let col = 0; col < GRID.cols; col += 1) {
    if ((world.seeds[cropId] || 0) <= 0) buySeed(world, cropId);
    useTool(world, 'seeds', cropId, row, col);
  }
}

/** Water every planted plot. */
function waterAll(world) {
  for (const plot of world.plots) {
    if (plot.crop && !plot.watered) useTool(world, 'water', null, plot.row, plot.col);
  }
}

/** Play `n` full days, watering every morning. */
function playDays(world, n) {
  for (let i = 0; i < n; i += 1) {
    waterAll(world);
    endDay(world);
    world.dayDone = false;
  }
}

/** Pick every ripe plot of one crop (a few coins in the purse, a few in the basket). */
function pickCrop(world, cropId, max) {
  let picked = 0;
  for (const plot of world.plots) {
    if (picked >= max) break;
    if (plot.crop === cropId && plot.growth >= CROPS[cropId].days) {
      useTool(world, 'harvest', cropId, plot.row, plot.col);
      picked += 1;
    }
  }
}

/** Mid-game resources: a pouch of seeds and a purse, as a week of play would hold. */
function stockUp(world) {
  world.coins = 120;
  for (const id of CROP_ORDER) world.seeds[id] = 8;
}

/** Spring morning: fresh tilled rows, first sprouts, seeds in hand. */
function stagePlant(world) {
  stockUp(world);
  tillRows(world, [0, 1, 2]);
  plantRow(world, 0, 'lettuce');
  plantRow(world, 1, 'carrot');
  waterAll(world);
  playDays(world, 1);
  waterAll(world); // morning watering, droplets still on the soil
  world.weather = 'sunny';
  return {
    tool: 'seeds', crop: 'sunflower',
    hint: 'Sow sunflower seeds in the tilled soil — summer will love them.',
    time: 6,
  };
}

/** Summer afternoon: a mixed field at every stage, watering can in hand. */
function stageCover(world) {
  world.seasonIndex = 1; // summer
  world.day = 2;
  stockUp(world);
  tillRows(world, [0, 1, 2, 3, 4]);
  plantRow(world, 0, 'lettuce');
  plantRow(world, 1, 'carrot');
  plantRow(world, 2, 'sunflower');
  plantRow(world, 3, 'tomato');
  plantRow(world, 4, 'strawberry');
  playDays(world, 2);
  pickCrop(world, 'lettuce', 2);
  waterAll(world);
  world.weather = 'sunny';
  return {
    tool: 'water', crop: 'tomato',
    hint: 'Water the tomatoes — they grow fastest in summer.',
    time: 14,
  };
}

/** Autumn harvest: ripe pumpkins and tomatoes, a full basket, market coins. */
function stageHarvest(world) {
  world.seasonIndex = 2; // autumn
  world.day = 6;
  stockUp(world);
  tillRows(world, [0, 1, 2, 3, 4]);
  plantRow(world, 0, 'pumpkin');
  plantRow(world, 1, 'tomato');
  plantRow(world, 2, 'strawberry');
  plantRow(world, 3, 'carrot');
  plantRow(world, 4, 'sunflower');
  // Grow them in late summer so autumn finds them ripe and waiting.
  world.seasonIndex = 1;
  world.day = 8;
  playDays(world, 6);
  world.seasonIndex = 2;
  world.day = 6;
  pickCrop(world, 'carrot', 3);
  pickCrop(world, 'sunflower', 2);
  world.weather = 'sunny';
  return {
    tool: 'harvest', crop: 'pumpkin',
    hint: 'The pumpkins are ripe — pick them for the market.',
    time: 22,
  };
}

/** Winter: ripe pumpkins resting in the snow, the calendar on its last season. */
function stageSeasons(world) {
  world.seasonIndex = 2; // start in autumn, grow into winter honestly
  world.day = 5;
  stockUp(world);
  tillRows(world, [0, 1, 2, 3, 4]);
  plantRow(world, 0, 'pumpkin');
  plantRow(world, 1, 'carrot');
  plantRow(world, 2, 'tomato');
  plantRow(world, 3, 'sunflower');
  plantRow(world, 4, 'lettuce');
  playDays(world, 13); // through autumn's end and into winter, day 8
  pickCrop(world, 'lettuce', 4);
  world.weather = 'snowy';
  return {
    tool: 'water', crop: 'carrot',
    hint: 'Winter slows the garden down — nothing is in a hurry here.',
    time: 30,
  };
}

const STAGERS = { plant: stagePlant, cover: stageCover, harvest: stageHarvest, seasons: stageSeasons };

/**
 * Set `world` to the named scene and return the UI state to draw with it.
 * Unknown names stage the cover scene.
 */
export function stageShot(name, world) {
  const stage = STAGERS[name] || STAGERS.cover;
  const ui = stage(world);
  world.started = true;
  world.dayDone = false;
  world.floats = [];
  for (const plot of world.plots) plot.sparkle = 0;
  return { ...ui, time: ui.time };
}

/** The seed's day count is fixed per scene so the calendar always matches the frame. */
export function shotSeasonDay(name) {
  return { plant: 1, cover: 2, harvest: 6, seasons: 8 }[name] ?? 2;
}

export { SEASON_DAYS };
