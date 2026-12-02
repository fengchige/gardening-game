// Four Seasons Garden — the world: plots, crops, days, seasons, weather, coins.
// Rules are deliberately gentle: a plant never dies, an unwatered plant simply
// waits, and winter only slows growth. There is no way to lose the garden.

import {
  CROPS, CROP_ORDER, GRID, SEASONS, SEASON_DAYS, START_COINS, START_SEEDS,
  WEATHERS, growthPerNight,
} from './config.js';
import { makeRng, pick, range } from './random.js';

export const PLOT_GRASS = 'grass';
export const PLOT_SOIL = 'soil';

export function freshWorld(seed) {
  const rng = makeRng(seed);
  const plots = [];
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      plots.push({ row, col, kind: PLOT_GRASS, crop: null, growth: 0, watered: false, sparkle: 0 });
    }
  }
  return {
    seed,
    rng,
    day: 1,            // day inside the current season, 1..10
    year: 1,
    seasonIndex: 0,    // 0 spring, 1 summer, 2 autumn, 3 winter
    weather: 'sunny',
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvested: {},     // cropId -> total picked, the harvest inventory
    earned: 0,         // coins earned from selling, all time
    pickedToday: 0,
    grownToday: 0,
    plots,
    floats: [],        // floating "+9" texts over plots
    log: [],           // gentle one-line diary entries
    started: false,    // title screen until the first click / key
    dayDone: false,    // night summary card showing
    muted: false,
  };
}

export function seasonOf(world) {
  return SEASONS[world.seasonIndex];
}

/** Day number across the whole game, for the calendar. */
export function absoluteDay(world) {
  return (world.year - 1) * SEASONS.length * SEASON_DAYS + world.seasonIndex * SEASON_DAYS + world.day;
}

export function plotAt(world, row, col) {
  if (row < 0 || row >= GRID.rows || col < 0 || col >= GRID.cols) return null;
  return world.plots[row * GRID.cols + col];
}

/** Growth stage 0..3 of a planted plot, from its fractional growth. */
export function stageOf(plot) {
  if (!plot.crop) return 0;
  const crop = CROPS[plot.crop];
  const frac = plot.growth / crop.days;
  if (frac >= 1) return 3;
  if (frac >= 0.66) return 2;
  if (frac >= 0.33) return 1;
  return 0;
}

export function isRipe(plot) {
  return plot.crop !== null && plot.growth >= CROPS[plot.crop].days;
}

/** What the active tool would do on this plot, for the hint line and cursor. */
export function toolAction(world, tool, cropId, plot) {
  if (!plot) return null;
  if (tool === 'hoe') return plot.kind === PLOT_GRASS ? 'Till this grass into soft soil' : null;
  if (tool === 'seeds') {
    if (plot.kind !== PLOT_SOIL || plot.crop) return null;
    if ((world.seeds[cropId] || 0) <= 0) return `No ${CROPS[cropId].name} seeds left — buy more in the shop`;
    return `Sow ${CROPS[cropId].name} here`;
  }
  if (tool === 'water') {
    if (!plot.crop) return null;
    if (plot.watered) return 'Already watered today';
    return isRipe(plot) ? 'This one is ripe — pick it!' : `Water the ${CROPS[plot.crop].name}`;
  }
  if (tool === 'harvest') return isRipe(plot) ? `Pick the ${CROPS[plot.crop].name} (+${CROPS[plot.crop].sellPrice} coins)` : null;
  return null;
}

/**
 * Use `tool` on a plot. Returns a short message for the hint line, or null
 * when nothing happened. Every real action also nudges the diary.
 */
export function useTool(world, tool, cropId, row, col) {
  const plot = plotAt(world, row, col);
  if (!plot) return null;
  if (tool === 'hoe' && plot.kind === PLOT_GRASS) {
    plot.kind = PLOT_SOIL;
    plot.sparkle = 1;
    return 'Tilled a soft patch of soil.';
  }
  if (tool === 'seeds') {
    if (plot.kind !== PLOT_SOIL || plot.crop) return null;
    if ((world.seeds[cropId] || 0) <= 0) return `Out of ${CROPS[cropId].name} seeds — visit the shop.`;
    world.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.growth = 0;
    plot.watered = false;
    plot.sparkle = 1;
    return `Planted ${CROPS[cropId].name} seeds.`;
  }
  if (tool === 'water') {
    if (!plot.crop || plot.watered) return null;
    plot.watered = true;
    plot.sparkle = 1;
    return `Watered the ${CROPS[plot.crop].name}. It will grow tonight.`;
  }
  if (tool === 'harvest') {
    if (!isRipe(plot)) return null;
    const crop = CROPS[plot.crop];
    world.coins += crop.sellPrice;
    world.earned += crop.sellPrice;
    world.harvested[plot.crop] = (world.harvested[plot.crop] || 0) + 1;
    world.pickedToday += 1;
    world.floats.push({ row, col, text: `+${crop.sellPrice}`, life: 1 });
    plot.crop = null;
    plot.growth = 0;
    plot.watered = false;
    plot.kind = PLOT_SOIL;
    plot.sparkle = 1;
    return `Picked a ${crop.name} — sold for ${crop.sellPrice} coins.`;
  }
  return null;
}

/** Buy one seed of a crop from the shop panel. */
export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (world.coins < crop.seedPrice) return `Not enough coins for ${crop.name} seeds (${crop.seedPrice}).`;
  world.coins -= crop.seedPrice;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + 1;
  return `Bought ${crop.name} seeds.`;
}

/** Roll tomorrow's weather from the seeded rng. Rain waters every planted plot. */
function rollWeather(world) {
  const season = seasonOf(world).id;
  let table;
  if (season === 'winter') table = ['snowy', 'snowy', 'cloudy', 'sunny'];
  else if (season === 'summer') table = ['sunny', 'sunny', 'rainy', 'cloudy'];
  else if (season === 'autumn') table = ['cloudy', 'rainy', 'sunny', 'cloudy'];
  else table = ['sunny', 'rainy', 'cloudy', 'sunny'];
  world.weather = pick(world.rng, table);
  if (WEATHERS[world.weather].waters) {
    for (const plot of world.plots) if (plot.crop) plot.watered = true;
  }
}

/** End the day: plants grow overnight, the season may turn, diary is written. */
export function endDay(world) {
  const season = seasonOf(world);
  let grown = 0;
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    if (plot.watered) {
      plot.growth += growthPerNight(plot.crop, season.id);
      grown += 1;
    }
    plot.watered = false;
  }
  world.grownToday = grown;
  const picked = world.pickedToday;
  world.pickedToday = 0;

  world.day += 1;
  if (world.day > SEASON_DAYS) {
    world.day = 1;
    world.seasonIndex += 1;
    if (world.seasonIndex >= SEASONS.length) {
      world.seasonIndex = 0;
      world.year += 1;
      world.log.unshift(`Year ${world.year} begins — the garden wakes up again.`);
    } else {
      world.log.unshift(`${seasonOf(world).name} arrives. The garden changes its colours.`);
    }
  }
  if (grown > 0) world.log.unshift(`${grown} plant${grown === 1 ? '' : 's'} grew overnight.`);
  if (picked > 0) world.log.unshift(`Sold ${picked} crop${picked === 1 ? '' : 's'} at the market today.`);
  world.log = world.log.slice(0, 4);
  rollWeather(world);
  world.dayDone = true;
}

/** How many plots hold each growth stage — for the shot stager and the journal. */
export function stageCounts(world) {
  const counts = [0, 0, 0, 0];
  for (const plot of world.plots) if (plot.crop) counts[stageOf(plot)] += 1;
  return counts;
}

/** Total crops picked so far, for the journal. */
export function totalHarvested(world) {
  return Object.values(world.harvested).reduce((sum, n) => sum + n, 0);
}

/** The shop's full seed list, in display order. */
export function shopList(world) {
  return CROP_ORDER.map((id) => ({
    id, ...CROPS[id], owned: world.seeds[id] || 0, affordable: world.coins >= CROPS[id].seedPrice,
  }));
}

/** One random garden visitor for the sky: a butterfly, a bird, a falling leaf. */
export function nextVisitor(world) {
  const season = seasonOf(world).id;
  const roll = world.rng();
  if (season === 'autumn' && roll < 0.5) return { kind: 'leaf', x: range(world.rng, 60, 1220), y: -20, speed: range(world.rng, 18, 34) };
  if (season === 'winter' && roll < 0.5) return { kind: 'flake', x: range(world.rng, 60, 1220), y: -10, speed: range(world.rng, 12, 26) };
  if (roll < 0.45) return { kind: 'butterfly', x: range(world.rng, 80, 1200), y: range(world.rng, 60, 150), speed: range(world.rng, 12, 24) };
  return { kind: 'bird', x: -40, y: range(world.rng, 40, 110), speed: range(world.rng, 30, 55) };
}
