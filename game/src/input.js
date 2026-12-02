// Four Seasons Garden — mouse and keyboard input, translated to canvas points.
// Mouse: click tools, shop rows, plots, and the End Day button. Keyboard: 1-4 tools,
// arrows/WASD move a garden cursor, Enter/Space uses the tool, N ends the day, M mutes.

import { GRID } from './config.js';
import { plotAtPoint, shopAtPoint, toolAtPoint, UI } from './render.js';

export function makeInput(canvas) {
  const state = {
    mouse: { x: -1, y: -1, inside: false },
    cursor: { row: 2, col: 3 },   // keyboard garden cursor
    clicks: [],                   // queued clicks, one consumed per frame
    key: null,                    // last key pressed, consumed once
  };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { state.mouse.inside = false; });
  canvas.addEventListener('click', (event) => {
    state.clicks.push(toCanvas(event));
  });
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    state.key = event.key;
  });
  return state;
}

/**
 * Consume one frame of input and describe what the player did:
 * { type: 'tool', id } | { type: 'shop', id } | { type: 'plot', row, col } |
 * { type: 'end-day' } | { type: 'start' } | { type: 'continue' } | { type: 'mute' } |
 * { type: 'crop', id } | null. The keyboard cursor moves with arrows/WASD.
 */
export function readInput(input, world) {
  const key = input.key;
  input.key = null;
  if (key !== null) {
    const lower = key.toLowerCase();
    if (lower === 'm') return { type: 'mute' };
    if (!world.started) return { type: 'start' };
    if (world.dayDone) {
      if (key === 'Enter' || key === ' ') return { type: 'continue' };
      return null;
    }
    if (lower === 'n') return { type: 'end-day' };
    if (['1', '2', '3', '4'].includes(key)) return { type: 'tool', id: ['hoe', 'seeds', 'water', 'harvest'][Number(key) - 1] };
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], w: [-1, 0], s: [1, 0], a: [0, -1], d: [0, 1] };
    if (moves[key] || moves[lower]) {
      const [dr, dc] = moves[key] || moves[lower];
      input.cursor.row = Math.max(0, Math.min(GRID.rows - 1, input.cursor.row + dr));
      input.cursor.col = Math.max(0, Math.min(GRID.cols - 1, input.cursor.col + dc));
      return { type: 'cursor' };
    }
    if (key === 'Enter' || key === ' ') return { type: 'plot', row: input.cursor.row, col: input.cursor.col };
    return null;
  }

  const click = input.clicks.shift() || null;
  if (click === null) return null;
  if (!world.started) return { type: 'start' };
  if (world.dayDone) return { type: 'continue' };
  const { x, y } = click;
  if (x >= UI.END_DAY.x && x <= UI.END_DAY.x + UI.END_DAY.w && y >= UI.END_DAY.y && y <= UI.END_DAY.y + UI.END_DAY.h) {
    return { type: 'end-day' };
  }
  const tool = toolAtPoint(x, y);
  if (tool) return { type: 'tool', id: tool };
  const shop = shopAtPoint(x, y);
  if (shop) return { type: 'shop', id: shop };
  const plot = plotAtPoint(world, x, y);
  if (plot) return { type: 'plot', row: plot.row, col: plot.col };
  return null;
}

/** The plot the mouse is hovering, or the keyboard cursor when the mouse is away. */
export function hoverPlot(input, world) {
  if (input.mouse.inside) {
    const plot = plotAtPoint(world, input.mouse.x, input.mouse.y);
    if (plot) return plot;
  }
  return { row: input.cursor.row, col: input.cursor.col };
}
