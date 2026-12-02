// Four Seasons Garden — boot and game loop.
// Interactive play runs on requestAnimationFrame; ?shot=<name>&seed=<n> renders one
// fixed, deterministic frame for screenshots.

import { TOOLS, VIEW } from './config.js';
import { buySeed, endDay, freshWorld, isRipe, nextVisitor, seasonOf, toolAction, useTool } from './world.js';
import { draw } from './render.js';
import { hoverPlot, makeInput, readInput } from './input.js';
import { setMuted, sfx } from './sound.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');
const world = freshWorld(seed);
const input = makeInput(canvas);

const ui = {
  tool: 'water',
  crop: 'lettuce',
  hint: 'Pick a tool, then click a garden bed.',
  hover: null,
  visitors: [],
  spawnIn: 2,
};

function playSoundFor(tool, message) {
  if (!message) { sfx.error(); return; }
  if (tool === 'hoe') sfx.till();
  else if (tool === 'seeds') sfx.plant();
  else if (tool === 'water') sfx.water();
  else if (tool === 'harvest') { sfx.harvest(); sfx.coin(); }
}

/** Apply one player action; returns nothing, updates hint/sound/state. */
function act(action) {
  if (action === null) return;
  if (action.type === 'mute') {
    world.muted = !world.muted;
    setMuted(world.muted);
    ui.hint = world.muted ? 'Sound off — the garden is quiet.' : 'Sound on — birds and chimes.';
    return;
  }
  if (action.type === 'start') {
    world.started = true;
    ui.hint = 'Welcome! Till some grass, sow some seeds, water them well.';
    sfx.plant();
    return;
  }
  if (action.type === 'continue') {
    world.dayDone = false;
    return;
  }
  if (action.type === 'end-day') {
    endDay(world);
    sfx.night();
    return;
  }
  if (action.type === 'tool') {
    ui.tool = action.id;
    const tool = TOOLS.find((t) => t.id === action.id);
    ui.hint = tool.hint;
    return;
  }
  if (action.type === 'shop') {
    const message = buySeed(world, action.id);
    ui.crop = action.id;
    ui.tool = 'seeds';
    ui.hint = message;
    if (message.startsWith('Bought')) sfx.coin();
    else sfx.error();
    return;
  }
  if (action.type === 'plot') {
    const message = useTool(world, ui.tool, ui.crop, action.row, action.col);
    if (message) {
      ui.hint = message;
      playSoundFor(ui.tool, message);
    } else {
      const plot = world.plots[action.row * 8 + action.col];
      ui.hint = toolAction(world, ui.tool, ui.crop, plot) || 'Nothing to do here — try another tool.';
    }
  }
}

function tick(dt, time) {
  // Floating "+9" texts rise and fade; sparkles fade.
  for (const f of world.floats) f.life -= dt * 0.9;
  world.floats = world.floats.filter((f) => f.life > 0);
  for (const plot of world.plots) if (plot.sparkle > 0) plot.sparkle = Math.max(0, plot.sparkle - dt * 1.4);

  // Garden visitors drift in on their own schedule.
  ui.spawnIn -= dt;
  if (ui.spawnIn <= 0 && ui.visitors.length < 3) {
    ui.visitors.push(nextVisitor(world));
    ui.spawnIn = 4 + world.rng() * 4;
  }
  for (const v of ui.visitors) {
    v.x += v.speed * dt * (v.kind === 'bird' ? 1 : 0.3);
    if (v.kind === 'leaf' || v.kind === 'flake') v.y += v.speed * dt;
    if (v.kind === 'butterfly') v.x += Math.sin(time * 2 + v.y) * 8 * dt;
  }
  ui.visitors = ui.visitors.filter((v) => v.x < 1340 && v.y < 760);

  act(readInput(input, world));
  ui.hover = world.started && !world.dayDone ? hoverPlot(input, world) : null;
  if (ui.hover && world.started && !world.dayDone) {
    const plot = world.plots[ui.hover.row * 8 + ui.hover.col];
    const action = toolAction(world, ui.tool, ui.crop, plot);
    if (action) ui.hint = action;
  }

  // Screen-reader status line: day, season, coins, ripe crops waiting.
  const ripe = world.plots.filter((p) => isRipe(p)).length;
  const text = world.started
    ? `${seasonOf(world).name}, day ${world.day}. ${world.coins} coins. ${ripe} ripe crop${ripe === 1 ? '' : 's'} waiting to be picked.`
    : 'Four Seasons Garden. A slow garden game. Click to begin.';
  if (statusEl.textContent !== text) statusEl.textContent = text;
}

if (shotName) {
  // Screenshot mode: one deterministic frame, no loop, no sound.
  const staged = stageShot(shotName, world);
  ui.tool = staged.tool;
  ui.crop = staged.crop;
  ui.hint = staged.hint;
  ui.shot = true;
  ui.hover = { row: 2, col: 3 };
  // A couple of visitors placed by the seeded rng, frozen mid-flight.
  ui.visitors = [nextVisitor(world), nextVisitor(world)].filter((v) => v.kind === 'butterfly' || v.kind === 'bird');
  for (const v of ui.visitors) { v.x = 200 + world.rng() * 800; v.y = 80 + world.rng() * 60; }
  draw(ctx, world, ui, ui.visitors, staged.time);
  document.title = `Four Seasons Garden — ${shotName}`;
  window.__shotReady = true;
} else {
  // Interactive mode.
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    tick(dt, now / 1000);
    draw(ctx, world, ui, ui.visitors, now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Keep the canvas fitted to the window without changing its 1280x720 drawing.
function fit() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fit);
fit();
