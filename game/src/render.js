// Four Seasons Garden — all canvas drawing: sky, hills, fence, beds, crops, panels.
// Everything is drawn with code (no image files), in a warm storybook palette.

import { CROPS, CROP_ORDER, GRID, SEASONS, SEASON_DAYS, TOOLS, VIEW, WEATHERS } from './config.js';
import { isRipe, plotAt, seasonOf, stageOf } from './world.js';

const TOP = 64;                 // top bar height
const BELT = { x: 16, y: 168, w: 64, h: 76, gap: 12 };
const PANEL = { x: 800, y: 168, w: 464, h: 420 };
const END_DAY = { x: 1050, y: 636, w: 214, h: 52 };
const HINT = { x: 96, y: 636, w: 920, h: 52 };

export const UI = { BELT, PANEL, END_DAY, HINT };

/** Plot pixel rect from row/col. */
export function plotRect(row, col) {
  return {
    x: GRID.x + col * (GRID.cell + GRID.gap),
    y: GRID.y + row * (GRID.cell + GRID.gap),
    w: GRID.cell, h: GRID.cell,
  };
}

/** Which plot (if any) sits under a canvas point. */
export function plotAtPoint(world, x, y) {
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const r = plotRect(row, col);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { row, col };
    }
  }
  return null;
}

/** Which tool-belt button (if any) sits under a canvas point. */
export function toolAtPoint(x, y) {
  for (let i = 0; i < TOOLS.length; i += 1) {
    const r = { x: BELT.x, y: BELT.y + i * (BELT.h + BELT.gap), w: BELT.w, h: BELT.h };
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return TOOLS[i].id;
  }
  return null;
}

/** Which shop row (if any) sits under a canvas point, for buying seeds. */
export function shopAtPoint(x, y) {
  const top = PANEL.y + 74;
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const r = { x: PANEL.x + 14, y: top + i * 34, w: PANEL.w - 28, h: 30 };
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return CROP_ORDER[i];
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- sky & land

function drawSky(ctx, world, time) {
  const season = seasonOf(world);
  const grad = ctx.createLinearGradient(0, 0, 0, 420);
  grad.addColorStop(0, season.sky[0]);
  grad.addColorStop(1, season.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, 430);

  // Sun (or pale winter sun) with a soft halo.
  const sunX = 1140, sunY = 92;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 70);
  halo.addColorStop(0, 'rgba(255, 236, 160, 0.9)');
  halo.addColorStop(1, 'rgba(255, 236, 160, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 70, sunY - 70, 140, 140);
  ctx.fillStyle = season.id === 'winter' ? '#fff8e0' : '#ffd94a';
  circle(ctx, sunX, sunY, 30);

  // Drifting clouds, positions from time so they never jump.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((time * (6 + i * 3) + i * 420) % 1500) - 120;
    const cy = 66 + i * 34;
    ellipse(ctx, cx, cy, 46, 16);
    ellipse(ctx, cx + 34, cy + 4, 36, 13);
    ellipse(ctx, cx - 36, cy + 5, 30, 11);
  }

  // Rain streaks on rainy days, snow dots on snowy ones.
  if (world.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(120, 160, 220, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 42; i += 1) {
      const rx = ((i * 173 + time * 260) % 1360) - 40;
      const ry = ((i * 97 + time * 420) % 430);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }
  if (world.weather === 'snowy') {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    for (let i = 0; i < 60; i += 1) {
      const sx = ((i * 211 + time * 14) % 1300) - 10;
      const sy = ((i * 131 + time * 46) % 430);
      circle(ctx, sx, sy, 2.2);
    }
  }

  // Rolling hills behind the fence.
  ctx.fillStyle = season.hill;
  ctx.beginPath();
  ctx.moveTo(0, 420);
  ctx.bezierCurveTo(220, 330, 420, 400, 640, 356);
  ctx.bezierCurveTo(860, 316, 1080, 396, 1280, 344);
  ctx.lineTo(1280, 430);
  ctx.lineTo(0, 430);
  ctx.fill();
  ctx.fillStyle = season.ground;
  ctx.fillRect(0, 420, VIEW.width, VIEW.height - 420);
}

// ---------------------------------------------------------------- the garden

function drawFence(ctx, world) {
  const season = seasonOf(world);
  const y0 = 128, y1 = 168;
  ctx.strokeStyle = season.id === 'winter' ? '#d8c9b0' : '#b08954';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(60, y0 + 14); ctx.lineTo(790, y0 + 14);
  ctx.moveTo(60, y0 + 30); ctx.lineTo(790, y0 + 30);
  ctx.stroke();
  ctx.fillStyle = season.id === 'winter' ? '#e6d9bd' : '#c69a63';
  for (let x = 66; x <= 786; x += 42) {
    ctx.fillRect(x, y0, 9, y1 - y0);
  }
}

function drawPlot(ctx, world, plot, time) {
  const r = plotRect(plot.row, plot.col);
  const cx = r.x + r.w / 2;
  const ground = r.y + r.h - 12;

  if (plot.kind === 'grass') {
    ctx.fillStyle = seasonOf(world).id === 'winter' ? '#e8eef4' : '#9ed07f';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    // Tufts of grass: little curved blades, not slashes.
    for (let i = 0; i < 3; i += 1) {
      const gx = r.x + 14 + i * 20 + ((plot.row * 7 + plot.col * 3 + i) % 5);
      leaf(ctx, gx, r.y + r.h - 10, 16, -1.2 - i * 0.25, seasonOf(world).id === 'winter' ? '#c3d2de' : '#7cb85e');
    }
    return;
  }

  // Tilled soil: soft brown, darker and glossy when watered.
  ctx.fillStyle = plot.watered ? '#6d4a2f' : '#8a5f3d';
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.14)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + i * 18);
    ctx.lineTo(r.x + r.w - 8, r.y + i * 18);
    ctx.stroke();
  }
  if (plot.watered) {
    ctx.fillStyle = 'rgba(140, 200, 255, 0.5)';
    circle(ctx, r.x + 18, r.y + 16, 2.5);
    circle(ctx, r.x + 52, r.y + 30, 2);
    circle(ctx, r.x + 34, r.y + 52, 2.5);
  }

  if (!plot.crop) return;
  const crop = CROPS[plot.crop];
  const stage = stageOf(plot);
  const ripe = isRipe(plot);
  const sway = Math.sin(time * 1.6 + plot.row * 1.3 + plot.col * 0.7) * 1.5;

  if (ripe) {
    // A golden glow says "pick me" — the garden's only urgency, and a happy one.
    const glow = ctx.createRadialGradient(cx, ground - 20, 4, cx, ground - 20, 44);
    glow.addColorStop(0, 'rgba(255, 214, 90, 0.55)');
    glow.addColorStop(1, 'rgba(255, 214, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 44, ground - 64, 88, 88);
  }

  if (stage === 0) {
    // Freshly sown: a little mound and two seed dots.
    ctx.fillStyle = '#5d3d24';
    ellipse(ctx, cx, ground - 2, 12, 4);
    ctx.fillStyle = crop.color;
    circle(ctx, cx - 4, ground - 5, 2.5);
    circle(ctx, cx + 5, ground - 4, 2.5);
    return;
  }
  if (stage === 1) {
    // Sprout: two brave leaves.
    ctx.strokeStyle = '#4e9a51';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx, ground); ctx.lineTo(cx, ground - 12); ctx.stroke();
    leaf(ctx, cx, ground - 12, 14, -0.6, '#6fbf5a');
    leaf(ctx, cx, ground - 12, 14, -2.5, '#7cc96a');
    return;
  }

  // Stages 2 and 3: the crop itself, bigger when ripe.
  const grow = stage === 3 ? 1 : 0.72;
  const h = crop.height * grow;
  ctx.save();
  ctx.translate(cx + sway, ground);
  if (plot.crop === 'lettuce') {
    // A leafy rosette: overlapping leaves, darker heart, pale tips.
    ctx.fillStyle = '#5d9b4e';
    ellipse(ctx, 0, -h * 0.4, 21 * grow, 13 * grow);
    ctx.fillStyle = '#7fb069';
    ellipse(ctx, -7, -h * 0.5, 13 * grow, 10 * grow);
    ellipse(ctx, 8, -h * 0.5, 12 * grow, 10 * grow);
    ctx.fillStyle = '#a8d08d';
    ellipse(ctx, -6, -h * 0.62, 10 * grow, 7 * grow);
    ellipse(ctx, 7, -h * 0.6, 9 * grow, 7 * grow);
    ctx.fillStyle = '#c9e6a8';
    ellipse(ctx, 0, -h * 0.66, 7 * grow, 5 * grow);
  } else if (plot.crop === 'carrot') {
    ctx.fillStyle = '#4e9a51';
    leaf(ctx, 0, -6, 20 * grow, -1.1, '#5da85a');
    leaf(ctx, 0, -6, 20 * grow, -1.9, '#6fbf5a');
    leaf(ctx, 0, -6, 18 * grow, -1.5, '#4e9a51');
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(-7 * grow, -4);
    ctx.lineTo(7 * grow, -4);
    ctx.lineTo(2, 8 * grow);
    ctx.lineTo(-2, 8 * grow);
    ctx.closePath();
    ctx.fill();
  } else if (plot.crop === 'sunflower') {
    ctx.strokeStyle = '#4e9a51';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    leaf(ctx, 0, -h * 0.5, 16 * grow, -0.5, '#6fbf5a');
    leaf(ctx, 0, -h * 0.35, 16 * grow, -2.6, '#5da85a');
    const fy = -h - 4;
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * 15 * grow, fy + Math.sin(a) * 15 * grow, 8 * grow, 4.5 * grow);
    }
    ctx.fillStyle = '#7a4a21';
    circle(ctx, 0, fy, 11 * grow);
    ctx.fillStyle = '#a8763e';
    circle(ctx, -3, fy - 2, 2); circle(ctx, 4, fy + 3, 2); circle(ctx, 2, fy - 5, 1.6);
  } else if (plot.crop === 'tomato') {
    ctx.strokeStyle = '#4e9a51';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -h * 0.5, 2, -h); ctx.stroke();
    leaf(ctx, -2, -h * 0.55, 18 * grow, -0.7, '#5da85a');
    leaf(ctx, 2, -h * 0.75, 16 * grow, -2.4, '#6fbf5a');
    ctx.fillStyle = stage === 3 ? crop.fruit : '#e8a13c';
    circle(ctx, -9, -h * 0.42, 7.5 * grow);
    circle(ctx, 10, -h * 0.6, 7 * grow);
    circle(ctx, 1, -h * 0.85, 8 * grow);
  } else if (plot.crop === 'strawberry') {
    ctx.fillStyle = '#4e9a51';
    ellipse(ctx, 0, -h * 0.4, 19 * grow, 11 * grow);
    leaf(ctx, 0, -h * 0.6, 14 * grow, -0.9, '#6fbf5a');
    leaf(ctx, 0, -h * 0.6, 14 * grow, -2.2, '#5da85a');
    ctx.fillStyle = stage === 3 ? crop.fruit : '#f2a0ae';
    circle(ctx, -8, -h * 0.35, 5 * grow);
    circle(ctx, 8, -h * 0.42, 5.5 * grow);
    circle(ctx, 0, -h * 0.28, 5 * grow);
  } else if (plot.crop === 'pumpkin') {
    ctx.strokeStyle = '#4e9a51';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(12, -8, 18, -4); ctx.stroke();
    leaf(ctx, 8, -6, 16 * grow, -0.6, '#5da85a');
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, 0, -h * 0.32, 17 * grow, 13 * grow);
    ctx.strokeStyle = '#d96f1e';
    ctx.lineWidth = 1.5;
    for (const off of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.ellipse(off * grow, -h * 0.32, 4 * grow, 12 * grow, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4e9a51';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, -h * 0.62); ctx.quadraticCurveTo(4, -h * 0.8, 8, -h * 0.78); ctx.stroke();
  }
  ctx.restore();

  // A fresh sparkle when a plot was just worked.
  if (plot.sparkle > 0) {
    ctx.fillStyle = `rgba(255, 240, 170, ${0.7 * plot.sparkle})`;
    for (const [dx, dy] of [[-14, -26], [12, -34], [0, -44]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, dy + ground - 6);
      ctx.lineTo(cx + dx + 3, dy + ground);
      ctx.lineTo(cx + dx, dy + ground + 6);
      ctx.lineTo(cx + dx - 3, dy + ground);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawVisitors(ctx, world, visitors, time) {
  for (const v of visitors) {
    if (v.kind === 'butterfly') {
      const flap = Math.sin(time * 14 + v.x) * 0.5;
      ctx.fillStyle = '#f2a0c0';
      ctx.save();
      ctx.translate(v.x, v.y + Math.sin(time * 2 + v.x) * 6);
      ctx.rotate(flap * 0.2);
      ellipse(ctx, -4, 0, 6, 4);
      ellipse(ctx, 4, 0, 6, 4);
      ctx.fillStyle = '#5b4a68';
      ellipse(ctx, 0, 0, 2, 5);
      ctx.restore();
    } else if (v.kind === 'bird') {
      ctx.strokeStyle = '#5b4a68';
      ctx.lineWidth = 2.5;
      const bx = v.x + Math.sin(time) * 4;
      ctx.beginPath();
      ctx.arc(bx - 6, v.y, 6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.arc(bx + 6, v.y, 6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (v.kind === 'leaf') {
      ctx.fillStyle = '#d9822b';
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(time + v.x);
      ellipse(ctx, 0, 0, 7, 4);
      ctx.restore();
    } else if (v.kind === 'flake') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      circle(ctx, v.x, v.y, 3);
    }
  }
}

// ---------------------------------------------------------------- panels

function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(255, 251, 240, 0.94)';
  ctx.fillRect(0, 0, VIEW.width, TOP);
  ctx.fillStyle = '#e8dcc3';
  ctx.fillRect(0, TOP - 2, VIEW.width, 2);

  ctx.fillStyle = '#5b4a68';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌱 Four Seasons Garden', 20, TOP / 2 + 1);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#8a7a63';
  ctx.fillText('a slow garden — plant, water, watch it grow', 20, TOP - 12);

  // Seasonal calendar: four seasons, ten day-dots each, today lit up.
  // Compact (445..831) so it never touches the weather/day text on the right.
  const calX = 445, calY = 10;
  ctx.font = 'bold 13px Georgia, serif';
  for (let s = 0; s < SEASONS.length; s += 1) {
    const season = SEASONS[s];
    const x = calX + s * 96;
    const active = s === world.seasonIndex;
    ctx.fillStyle = active ? '#5b4a68' : '#b8a88f';
    ctx.fillText(`${season.zh} ${season.name}`, x, calY + 7);
    for (let d = 0; d < SEASON_DAYS; d += 1) {
      const dx = x + 8 + d * 10;
      const dy = calY + 26;
      const isToday = active && d === world.day - 1;
      const isPast = active ? d < world.day - 1 : s < world.seasonIndex;
      ctx.fillStyle = isToday ? '#e8833a' : isPast ? season.leaf : '#e0d5c0';
      circle(ctx, dx, dy, isToday ? 5 : 3.6);
    }
  }

  // Weather, day and coins on the right.
  const weather = WEATHERS[world.weather];
  ctx.textAlign = 'right';
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#5b4a68';
  ctx.fillText(`${weather.icon} ${weather.name}`, 1010, 24);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#8a7a63';
  ctx.fillText(`Year ${world.year} · Day ${world.day} of ${seasonOf(world).name}`, 1010, 46);
  ctx.fillStyle = '#fff3c4';
  roundRect(ctx, 1040, 12, 220, 40, 12);
  ctx.fill();
  ctx.strokeStyle = '#e8c85a';
  ctx.lineWidth = 2;
  roundRect(ctx, 1040, 12, 220, 40, 12);
  ctx.stroke();
  ctx.fillStyle = '#8a6d1f';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`🪙 ${world.coins} coins`, 1250, 33);
  ctx.textAlign = 'left';
}

function drawToolBelt(ctx, world, ui) {
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = '#5b4a68';
  ctx.textAlign = 'center';
  ctx.fillText('TOOLS', BELT.x + BELT.w / 2, BELT.y - 12);
  for (let i = 0; i < TOOLS.length; i += 1) {
    const tool = TOOLS[i];
    const r = { x: BELT.x, y: BELT.y + i * (BELT.h + BELT.gap), w: BELT.w, h: BELT.h };
    const selected = ui.tool === tool.id;
    ctx.fillStyle = selected ? '#ffe9b8' : 'rgba(255, 251, 240, 0.94)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e8833a' : '#d8c9a8';
    ctx.lineWidth = selected ? 3 : 2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.stroke();
    ctx.font = '26px Georgia, serif';
    ctx.fillText({ hoe: '⛏', seeds: '🌰', water: '🚿', harvest: '🧺' }[tool.id], r.x + r.w / 2, r.y + 30);
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = '#5b4a68';
    ctx.fillText(tool.name, r.x + r.w / 2, r.y + 52);
    ctx.fillStyle = '#b8a88f';
    ctx.fillText(`key ${tool.key}`, r.x + r.w / 2, r.y + 66);
  }
  ctx.textAlign = 'left';
}

function drawPanel(ctx, world, ui) {
  ctx.fillStyle = 'rgba(255, 251, 240, 0.94)';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#e0d5c0';
  ctx.lineWidth = 2;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16);
  ctx.stroke();

  ctx.fillStyle = '#5b4a68';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('🌰 Seed shop', PANEL.x + 16, PANEL.y + 26);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#8a7a63';
  ctx.fillText('click a row to buy · then pick Seeds and sow', PANEL.x + 16, PANEL.y + 46);

  const top = PANEL.y + 74;
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const id = CROP_ORDER[i];
    const crop = CROPS[id];
    const y = top + i * 34;
    const selected = ui.tool === 'seeds' && ui.crop === id;
    if (selected) {
      ctx.fillStyle = '#ffe9b8';
      roundRect(ctx, PANEL.x + 14, y, PANEL.w - 28, 30, 8);
      ctx.fill();
    }
    ctx.fillStyle = crop.color;
    circle(ctx, PANEL.x + 30, y + 15, 8);
    ctx.fillStyle = '#5b4a68';
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name} · ${crop.zh}`, PANEL.x + 46, y + 19);
    ctx.fillStyle = '#8a7a63';
    ctx.font = '12px Georgia, serif';
    ctx.fillText(`${crop.days}d · ${SEASONS.find((s) => s.id === crop.season).name} · sells ${crop.sellPrice}`, PANEL.x + 170, y + 19);
    ctx.textAlign = 'right';
    ctx.fillStyle = world.coins >= crop.seedPrice ? '#4e9a51' : '#c0392b';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(`${crop.seedPrice}🪙 ×${world.seeds[id] || 0}`, PANEL.x + PANEL.w - 16, y + 19);
    ctx.textAlign = 'left';
  }

  // Harvest inventory.
  const invY = top + CROP_ORDER.length * 34 + 14;
  ctx.fillStyle = '#5b4a68';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('🧺 Harvest basket', PANEL.x + 16, invY);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#8a7a63';
  const entries = CROP_ORDER.filter((id) => (world.harvested[id] || 0) > 0);
  if (entries.length === 0) {
    ctx.fillText('Nothing picked yet — ripe crops will wait patiently for you.', PANEL.x + 16, invY + 24);
  } else {
    ctx.fillText(entries.map((id) => `${CROPS[id].name} ×${world.harvested[id]}`).join('   '), PANEL.x + 16, invY + 24);
  }
  ctx.fillText(`Earned from the market so far: ${world.earned} coins`, PANEL.x + 16, invY + 48);

  // Garden journal — the last few diary lines.
  const diaryY = invY + 78;
  ctx.fillStyle = '#5b4a68';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('📖 Garden journal', PANEL.x + 16, diaryY);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#8a7a63';
  const lines = world.log.length > 0 ? world.log : ['A new garden, a new year. The soil is waiting.'];
  // Two lines only: the panel ends just below them.
  lines.slice(0, 2).forEach((line, i) => ctx.fillText(`· ${line}`, PANEL.x + 16, diaryY + 22 + i * 20));
}

function drawBottomBar(ctx, world, ui) {
  // Hint line.
  ctx.fillStyle = 'rgba(255, 251, 240, 0.94)';
  roundRect(ctx, HINT.x, HINT.y, HINT.w, HINT.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#e0d5c0';
  ctx.lineWidth = 2;
  roundRect(ctx, HINT.x, HINT.y, HINT.w, HINT.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#5b4a68';
  ctx.font = '16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(ui.hint || 'Pick a tool, then click a garden bed.', HINT.x + 18, HINT.y + 32);

  // End Day button.
  ctx.fillStyle = '#e8833a';
  roundRect(ctx, END_DAY.x, END_DAY.y, END_DAY.w, END_DAY.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 End the day  (N)', END_DAY.x + END_DAY.w / 2, END_DAY.y + 33);
  ctx.textAlign = 'left';
}

function drawHover(ctx, world, ui) {
  if (!ui.hover || ui.tool === null) return;
  const plot = plotAt(world, ui.hover.row, ui.hover.col);
  if (!plot) return;
  const r = plotRect(plot.row, plot.col);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 3;
  roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14);
  ctx.stroke();
  // Watering-can cursor: a little can and falling drops over the plot.
  // (Skipped in staged screenshots, where the outline alone is cleaner.)
  if (ui.tool === 'water' && plot.crop && !plot.watered && !ui.shot) {
    ctx.fillStyle = '#7fb069';
    ctx.font = '30px Georgia, serif';
    ctx.fillText('🚿', r.x + r.w / 2 - 15, r.y - 8);
    ctx.fillStyle = 'rgba(120, 180, 255, 0.9)';
    circle(ctx, r.x + 20, r.y + 20, 2.5);
    circle(ctx, r.x + 40, r.y + 34, 2);
    circle(ctx, r.x + 56, r.y + 18, 2.5);
  }
}

function drawFloats(ctx, world) {
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    const r = plotRect(f.row, f.col);
    ctx.fillStyle = `rgba(212, 144, 20, ${Math.max(0, f.life)})`;
    ctx.fillText(f.text, r.x + r.w / 2, r.y + 10 - (1 - f.life) * 30);
  }
  ctx.textAlign = 'left';
}

// ---------------------------------------------------------------- overlays

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(60, 45, 30, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(255, 251, 240, 0.97)';
  roundRect(ctx, 300, 130, 680, 430, 24);
  ctx.fill();
  ctx.strokeStyle = '#e8c85a';
  ctx.lineWidth = 3;
  roundRect(ctx, 300, 130, 680, 430, 24);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#5b4a68';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('🌱 Four Seasons Garden', 640, 205);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = '#8a7a63';
  ctx.fillText('a slow garden game — no timers, no failing, just growing', 640, 244);

  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#5b4a68';
  const lines = [
    '⛏  Till the grass into soft soil, then sow seeds.',
    '🚿  Water each plant once a day — rain does it for you.',
    '🌙  End the day and watch everything grow overnight.',
    '🧺  Pick ripe crops; the market pays you in coins.',
    '🍂  Four seasons turn, ten days each. Winter only slows things down.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 296 + i * 32));

  ctx.fillStyle = '#e8833a';
  roundRect(ctx, 500, 478, 280, 54, 14);
  ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Begin gardening', 640, 513);
  ctx.textAlign = 'left';
}

function drawNightCard(ctx, world) {
  ctx.fillStyle = 'rgba(60, 45, 30, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(255, 251, 240, 0.97)';
  roundRect(ctx, 390, 190, 500, 300, 24);
  ctx.fill();
  ctx.strokeStyle = '#e8c85a';
  ctx.lineWidth = 3;
  roundRect(ctx, 390, 190, 500, 300, 24);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#5b4a68';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('🌙 The day ends', 640, 248);
  ctx.font = '17px Georgia, serif';
  const season = seasonOf(world);
  const lines = [
    `${world.grownToday} plant${world.grownToday === 1 ? '' : 's'} grew overnight.`,
    `Tomorrow: ${WEATHERS[world.weather].icon} ${WEATHERS[world.weather].name} — ${WEATHERS[world.weather].waters ? 'the rain will water everything' : 'a good day for the watering can'}.`,
    `It is ${season.name}, day ${world.day} of ${SEASON_DAYS}.`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 296 + i * 30));
  ctx.fillStyle = '#e8833a';
  roundRect(ctx, 540, 404, 200, 50, 12);
  ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Continue  →', 640, 436);
  ctx.textAlign = 'left';
}

/** Draw one whole frame. `ui` carries the hover plot, selected tool/crop, hint and particles. */
export function draw(ctx, world, ui, visitors, time) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, world, time);
  drawFence(ctx, world);
  for (const plot of world.plots) drawPlot(ctx, world, plot, time);
  drawVisitors(ctx, world, visitors, time);
  drawToolBelt(ctx, world, ui);
  drawPanel(ctx, world, ui);
  drawBottomBar(ctx, world, ui);
  drawTopBar(ctx, world);
  drawHover(ctx, world, ui);
  drawFloats(ctx, world);
  if (!world.started) drawTitle(ctx, world);
  else if (world.dayDone) drawNightCard(ctx, world);
}
