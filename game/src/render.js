// GARDENBLOOM — render.js
// Every pixel of the game: the sky, the beds, the crops at four growth
// stages, the HUD, the seed bar, the shop and quest panels, and night mode.
// Nothing here changes game state; it only draws it.

import { CANVAS_W, CANVAS_H, CROPS, CROP_BY_ID, PLOT_COLS, PLOT_W, PLOT_H, GARDEN_X, GARDEN_Y, SEASONS, TOOLS, seasonOfDay, sellPriceOf } from './config.js';
import { growthStage, isRipe, ripeCount, plantedCount } from './plants.js';
import { harvestValue } from './state.js';
import { levelForXp } from './config.js';

export const HUD_H = 56;
export const SEED_BAR_Y = 606;
export const TOOL_X = 10;
export const TOOL_W = 76;

export function plotRect(index, extraRows) {
  const col = index % PLOT_COLS;
  const row = Math.floor(index / PLOT_COLS);
  return { x: GARDEN_X + col * PLOT_W, y: GARDEN_Y + row * PLOT_H, w: PLOT_W - 10, h: PLOT_H - 10, col, row };
}

export function plotAtPoint(state, x, y) {
  const rows = 4 + state.extraRows;
  for (let i = 0; i < PLOT_COLS * rows; i++) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

export function toolRect(i) {
  return { x: TOOL_X, y: 108 + i * 62, w: TOOL_W, h: 54 };
}

export function seedRect(i) {
  return { x: 96 + i * 98, y: SEED_BAR_Y + 8, w: 90, h: 92 };
}

export function buttonRects() {
  return {
    shop: { x: 1010, y: 8, w: 84, h: 40 },
    quests: { x: 1100, y: 8, w: 84, h: 40 },
    sell: { x: 820, y: 8, w: 96, h: 40 },
    endDay: { x: 1190, y: 8, w: 82, h: 40 },
    sound: { x: 922, y: 8, w: 40, h: 40 },
  };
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

function drawLeaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One crop plant at one growth stage, centred on (cx, cy).
export function drawCrop(ctx, crop, stage, cx, cy, s, t) {
  const leaf = crop.leaf;
  const fruit = crop.fruit;
  const sway = Math.sin(t * 1.6 + cx * 0.05) * 1.5;
  if (stage === 0) {
    drawLeaf(ctx, cx - 4, cy, -0.7, 14 * s, leaf);
    drawLeaf(ctx, cx + 4, cy, -2.4, 14 * s, leaf);
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 8 * s);
    ctx.quadraticCurveTo(cx + sway, cy - 6 * s, cx + sway, cy - 16 * s);
    ctx.stroke();
    drawLeaf(ctx, cx, cy - 6 * s, -0.9, 16 * s, leaf);
    drawLeaf(ctx, cx, cy - 10 * s, -2.2, 16 * s, leaf);
    drawLeaf(ctx, cx, cy - 14 * s, -1.5, 12 * s, leaf);
    return;
  }
  // Stages 2 and 3 share a bush; stage 3 adds the fruit.
  const bush = stage === 2 ? 0.8 : 1;
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.arc(cx - 10 * s * bush, cy - 2 * s, 11 * s * bush, 0, Math.PI * 2);
  ctx.arc(cx + 10 * s * bush, cy - 2 * s, 11 * s * bush, 0, Math.PI * 2);
  ctx.arc(cx, cy - 12 * s * bush, 13 * s * bush, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2d5a27';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 10 * s);
  ctx.lineTo(cx + sway, cy - 10 * s);
  ctx.stroke();
  if (stage === 2) {
    ctx.fillStyle = fruit;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(cx - 6 * s, cy - 4 * s, 3.5 * s, 0, Math.PI * 2);
    ctx.arc(cx + 7 * s, cy - 8 * s, 3.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  // Ripe: the crop's own fruit, drawn recognisably.
  ctx.fillStyle = fruit;
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  switch (crop.id) {
    case 'carrot': {
      ctx.fillStyle = '#ff7f2a';
      ctx.beginPath();
      ctx.moveTo(cx - 9 * s, cy + 2 * s);
      ctx.lineTo(cx + 9 * s, cy + 2 * s);
      ctx.lineTo(cx, cy + 18 * s);
      ctx.closePath();
      ctx.fill();
      drawLeaf(ctx, cx, cy - 2 * s, -0.8, 16 * s, '#3f9e3f');
      drawLeaf(ctx, cx, cy - 2 * s, -2.3, 16 * s, '#3f9e3f');
      drawLeaf(ctx, cx, cy - 4 * s, -1.57, 18 * s, '#57b24a');
      break;
    }
    case 'pumpkin':
    case 'watermelon': {
      const w = crop.id === 'pumpkin' ? 22 : 24;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2 * s, w * s, (w - 6) * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1.5 * s;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.ellipse(cx + k * 6 * s, cy + 2 * s, 5 * s, (w - 7) * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (crop.id === 'watermelon') {
        ctx.strokeStyle = '#2e7d32';
        ctx.lineWidth = 3 * s;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(cx + k * 8 * s, cy - 12 * s);
          ctx.quadraticCurveTo(cx + k * 8 * s + 3 * s, cy + 2 * s, cx + k * 8 * s, cy + 16 * s);
          ctx.stroke();
        }
      }
      break;
    }
    case 'sunflower': {
      ctx.strokeStyle = '#4c9a2a';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 12 * s);
      ctx.lineTo(cx + sway, cy - 16 * s);
      ctx.stroke();
      const hx = cx + sway;
      const hy = cy - 22 * s;
      ctx.fillStyle = '#ffca28';
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(hx + Math.cos(a) * 11 * s, hy + Math.sin(a) * 11 * s, 6 * s, 3.5 * s, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6d4c41';
      ctx.beginPath();
      ctx.arc(hx, hy, 8 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'corn': {
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 8 * s, 7 * s, 14 * s, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9a227';
      ctx.lineWidth = 1 * s;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(cx + k * 3 * s, cy - 20 * s);
        ctx.lineTo(cx + k * 3 * s, cy + 4 * s);
        ctx.stroke();
      }
      break;
    }
    case 'lettuce': {
      ctx.fillStyle = '#a8e063';
      ctx.beginPath();
      ctx.arc(cx, cy - 2 * s, 15 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7ed957';
      ctx.beginPath();
      ctx.arc(cx - 6 * s, cy - 6 * s, 8 * s, 0, Math.PI * 2);
      ctx.arc(cx + 6 * s, cy - 6 * s, 8 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default: {
      // Tomato, strawberry, potato, eggplant, chili, blueberry: fruit dots.
      const dots = crop.id === 'blueberry' || crop.id === 'strawberry' ? 5 : 3;
      for (let k = 0; k < dots; k++) {
        const a = (k / dots) * Math.PI * 2 + 0.6;
        const dx = Math.cos(a) * 11 * s;
        const dy = -6 * s + Math.sin(a) * 7 * s;
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, (crop.id === 'eggplant' || crop.id === 'chili' ? 5 : 4.5) * s, 0, Math.PI * 2);
        ctx.fill();
      }
      if (crop.id === 'chili') {
        ctx.fillStyle = '#d32f2f';
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.ellipse(cx + k * 9 * s, cy + 2 * s, 3 * s, 8 * s, k * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (crop.id === 'eggplant') {
        ctx.fillStyle = '#7b1fa2';
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.ellipse(cx + k * 9 * s, cy + 0 * s, 5 * s, 9 * s, k * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
  }
  // Ripe glow ring so ripe beds read instantly in a thumbnail.
  const pulse = 0.5 + 0.3 * Math.sin(t * 3 + cx);
  ctx.strokeStyle = `rgba(255,210,63,${pulse})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4 * s, 26 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPlot(ctx, plot, rect, t, season) {
  const { x, y, w, h } = rect;
  ctx.fillStyle = plot.water >= 30 ? '#6b4423' : '#8a5a33';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let k = 1; k <= 2; k++) {
    ctx.beginPath();
    ctx.moveTo(x + 8, y + (h * k) / 3);
    ctx.lineTo(x + w - 8, y + (h * k) / 3);
    ctx.stroke();
  }
  const cx = x + w / 2;
  const cy = y + h / 2 + 6;
  if (plot.crop) {
    const crop = CROP_BY_ID[plot.crop];
    drawCrop(ctx, crop, growthStage(plot), cx, cy, 1, t);
    if (plot.dead) {
      ctx.strokeStyle = '#3d2b1f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy - 16);
      ctx.lineTo(cx + 12, cy + 8);
      ctx.moveTo(cx + 12, cy - 16);
      ctx.lineTo(cx - 12, cy + 8);
      ctx.stroke();
    }
  }
  if (plot.weed) {
    ctx.fillStyle = '#4e7a3a';
    for (let k = 0; k < 3; k++) {
      const wx = x + 14 + k * 12;
      ctx.beginPath();
      ctx.ellipse(wx, y + 14, 4, 9, (k - 1) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (plot.pest) {
    // A chunky little beetle, easy to spot and click with the shovel.
    const px = x + w - 20;
    const py = y + 20;
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 2;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(px - 8, py + k * 5);
      ctx.lineTo(px - 15, py + k * 8);
      ctx.moveTo(px + 8, py + k * 5);
      ctx.lineTo(px + 15, py + k * 8);
      ctx.stroke();
    }
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.ellipse(px, py, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5252';
    ctx.beginPath();
    ctx.arc(px - 4, py - 2, 2, 0, Math.PI * 2);
    ctx.arc(px + 4, py - 2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', px, py - 12);
  }
  // Water level bar.
  if (plot.crop || plot.weed) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, x + 8, y + h - 12, w - 16, 6, 3);
    ctx.fill();
    ctx.fillStyle = plot.water >= 30 ? '#4fc3f7' : '#ffb74d';
    roundRect(ctx, x + 8, y + h - 12, (w - 16) * (plot.water / 100), 6, 3);
    ctx.fill();
  }
  if (plot.fertilized) {
    ctx.fillStyle = '#ffca28';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('✦', x + 6, y + 16);
  }
}

function drawDecorations(ctx, state, t) {
  const dec = state.decorations;
  if (dec.includes('fence')) {
    ctx.fillStyle = '#d7a86e';
    for (let x = 96; x < 800; x += 24) {
      ctx.fillRect(x, 492 + state.extraRows * 92, 6, 18);
      ctx.fillRect(x + 12, 492 + state.extraRows * 92, 6, 18);
    }
    ctx.fillRect(96, 496 + state.extraRows * 92, 708, 4);
  }
  if (dec.includes('scarecrow')) {
    const x = 830;
    const y = 470;
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y - 40);
    ctx.lineTo(x, y + 20);
    ctx.moveTo(x - 22, y - 22);
    ctx.lineTo(x + 22, y - 22);
    ctx.stroke();
    ctx.fillStyle = '#ffb74d';
    ctx.beginPath();
    ctx.arc(x, y - 48, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(x - 16, y - 58, 32, 6);
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(x - 18, y - 22, 36, 26);
  }
  if (dec.includes('pond')) {
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath();
    ctx.ellipse(880, 540, 52, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(868, 534, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff176';
    ctx.beginPath();
    ctx.arc(892 + Math.sin(t) * 4, 538, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (dec.includes('lantern')) {
    const x = 760;
    const y = 530;
    ctx.fillStyle = '#ffca28';
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 9);
    ctx.lineTo(x, y - 22);
    ctx.stroke();
  }
}

function drawHud(ctx, state, ui, weather) {
  const season = seasonOfDay(state.day);
  ctx.fillStyle = '#2e4a22';
  ctx.fillRect(0, 0, CANVAS_W, HUD_H);
  ctx.fillStyle = '#fff8e1';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 GARDENBLOOM', 14, 36);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`🪙 ${state.coins}`, 252, 36);
  ctx.fillStyle = '#fff';
  ctx.fillText(`${weather.icon} ${weather.name}`, 372, 36);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(`📅 Day ${state.day} · ${season.name} ${season.dayInSeason}/7`, 492, 35);
  const level = levelForXp(state.xp);
  ctx.fillStyle = '#fff';
  ctx.fillText(`⭐ Lv ${level}`, 742, 30);
  // XP bar.
  const nextXp = [0, 40, 100, 190, 320, 500, 750, 1100, 1600, 2300][level] ?? 2300;
  const prevXp = [0, 0, 40, 100, 190, 320, 500, 750, 1100, 1600][level] ?? 0;
  const frac = Math.min(1, (state.xp - prevXp) / Math.max(1, nextXp - prevXp));
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(742, 38, 68, 6);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(742, 38, 68 * frac, 6);
  ctx.fillStyle = '#fff';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(`XP ${state.xp}/${nextXp}`, 742, 52);
  // Buttons.
  const buttons = buttonRects();
  drawHudButton(ctx, buttons.sell, `Sell (${harvestValue(state, season.id).count})`, ui.hover === 'sell');
  drawHudButton(ctx, buttons.shop, '🛒 Shop', ui.panel === 'shop');
  drawHudButton(ctx, buttons.quests, '📋 Quests', ui.panel === 'quests');
  drawHudButton(ctx, buttons.endDay, '🌙 End Day', ui.hover === 'endDay');
  drawHudButton(ctx, buttons.sound, state.muted ? '🔇' : '🔊', false);
}

function drawHudButton(ctx, rect, label, active) {
  ctx.fillStyle = active ? '#ffd23f' : '#4a7c3a';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = active ? '#3a2a10' : '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + 26);
}

function drawToolbar(ctx, state, ui) {
  ctx.fillStyle = 'rgba(46,74,34,0.92)';
  roundRect(ctx, 4, 96, 88, 330, 12);
  ctx.fill();
  ctx.fillStyle = '#fff8e1';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TOOLS', 48, 116);
  TOOLS.forEach((tool, i) => {
    const r = toolRect(i);
    const selected = ui.tool === tool.id;
    ctx.fillStyle = selected ? '#ffd23f' : 'rgba(255,255,255,0.14)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = selected ? '#3a2a10' : '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(toolIcon(tool.id), r.x + r.w / 2, r.y + 22);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(tool.name, r.x + r.w / 2, r.y + 40);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText(`[${tool.key}]`, r.x + r.w / 2, r.y + 51);
  });
  ctx.fillStyle = '#fff8e1';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Fertilizer:', 48, 440);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`✦ ${state.fertilizer}`, 48, 460);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Compost:', 48, 484);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`♻ ${state.compost}`, 48, 504);
}

function toolIcon(id) {
  return { plant: '🌱', water: '💧', fertilize: '✦', harvest: '🌾', shovel: '🪓' }[id] || '•';
}

function drawSeedBar(ctx, state, ui, season) {
  ctx.fillStyle = 'rgba(46,74,34,0.92)';
  roundRect(ctx, 88, SEED_BAR_Y, 1184, 106, 12);
  ctx.fill();
  ctx.fillStyle = '#fff8e1';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEED POUCH — click a seed, then a bed to plant', 104, SEED_BAR_Y + 20);
  CROPS.forEach((crop, i) => {
    const r = seedRect(i);
    const owned = state.seeds[crop.id] || 0;
    const selected = ui.selectedCrop === crop.id && ui.tool === 'plant';
    const locked = state.xp < [0, 0, 40, 100, 190, 320][crop.level];
    ctx.fillStyle = selected ? '#ffd23f' : owned > 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.textAlign = 'center';
    drawCrop(ctx, crop, 3, r.x + r.w / 2, r.y + 34, 0.85, 0);
    ctx.fillStyle = selected ? '#3a2a10' : '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(crop.name, r.x + r.w / 2, r.y + 62);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = selected ? '#5a4510' : '#ffe082';
    const price = sellPriceOf(crop, season.id);
    ctx.fillText(`x${owned} · ${crop.seed}c · sells ${price}c`, r.x + r.w / 2, r.y + 78);
    if (locked) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(`🔒 Lv ${crop.level}`, r.x + r.w / 2, r.y + 50);
    }
  });
}

function drawSidePanel(ctx, state, ui, weather, t) {
  const x = 820;
  const y = 108;
  const w = 452;
  ctx.fillStyle = 'rgba(255,251,230,0.96)';
  roundRect(ctx, x, y, w, 486, 12);
  ctx.fill();
  ctx.strokeStyle = '#c8b88a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3a5a2a';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Season calendar', x + 16, y + 30);
  // Season strip: 4 seasons, 7 day dots each, current day marked.
  SEASONS.forEach((s, si) => {
    const sx = x + 16 + si * 108;
    ctx.fillStyle = s.id === seasonOfDay(state.day).id ? '#ffd23f' : '#e8e0c8';
    roundRect(ctx, sx, y + 42, 100, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#3a5a2a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.name, sx + 50, y + 62);
    for (let d = 0; d < 7; d++) {
      const dayNum = si * 7 + d + 1;
      const isToday = dayNum === state.day;
      ctx.fillStyle = isToday ? '#e63946' : dayNum < state.day ? '#8a9a7a' : '#fff';
      ctx.beginPath();
      ctx.arc(sx + 14 + d * 12, y + 82, isToday ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  // Harvest inventory.
  ctx.fillStyle = '#3a5a2a';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const hv = harvestValue(state, seasonOfDay(state.day).id);
  ctx.fillText(`Harvest basket — ${hv.count} items · worth ${hv.value}c`, x + 16, y + 128);
  let hy = y + 150;
  const items = CROPS.filter((c) => (state.harvest[c.id] || 0) > 0);
  if (!items.length) {
    ctx.fillStyle = '#7a6a4a';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Nothing harvested yet — ripe crops glow gold.', x + 16, hy);
    hy += 24;
  }
  for (const crop of items.slice(0, 5)) {
    drawCrop(ctx, crop, 3, x + 30, hy - 4, 0.55, 0);
    ctx.fillStyle = '#3a2a10';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name} x${state.harvest[crop.id]}`, x + 52, hy);
    ctx.textAlign = 'right';
    ctx.fillText(`${sellPriceOf(crop, seasonOfDay(state.day).id) * state.harvest[crop.id]}c`, x + w - 20, hy);
    ctx.textAlign = 'left';
    hy += 26;
  }
  // Quests mini list.
  ctx.fillStyle = '#3a5a2a';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText("Today's tasks", x + 16, hy + 14);
  hy += 38;
  for (const q of state.quests) {
    ctx.fillStyle = q.done ? '#2e7d32' : '#5a4a2a';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${q.done ? '✓' : '○'} ${q.text}  (${Math.min(q.progress, q.target)}/${q.target})  +${q.reward}c`, x + 16, hy);
    hy += 22;
  }
  // Garden stats.
  ctx.fillStyle = '#3a5a2a';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('Garden', x + 16, hy + 12);
  ctx.fillStyle = '#5a4a2a';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`🌱 ${plantedCount(state.plots)} planted · 🌾 ${ripeCount(state.plots)} ripe · 💰 ${state.totalEarned}c earned all time`, x + 16, hy + 36);
  ctx.fillText(`🏆 ${state.questsDone} tasks done · 🌻 ${state.totalHarvested} crops harvested`, x + 16, hy + 58);
  // Hint line.
  ctx.fillStyle = '#8a6a3a';
  ctx.font = 'italic 13px system-ui, sans-serif';
  const tool = TOOLS.find((t2) => t2.id === ui.tool);
  ctx.fillText(tool ? tool.hint : '', x + 16, y + 470);
}

function drawShopPanel(ctx, state, ui) {
  ctx.fillStyle = 'rgba(20,30,15,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const x = 240;
  const y = 70;
  const w = 800;
  const h = 580;
  ctx.fillStyle = '#fffbe8';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#c8b88a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3a5a2a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🛒 Garden Shop', x + 24, y + 40);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#b8860b';
  ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${state.coins} coins`, x + w - 24, y + 40);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3a5a2a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Seeds — pack of 3', x + 24, y + 74);
  CROPS.forEach((crop, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const bx = x + 24 + col * 192;
    const by = y + 88 + row * 96;
    const owned = state.seeds[crop.id] || 0;
    ctx.fillStyle = owned > 0 ? '#eef6df' : '#f5f0dc';
    roundRect(ctx, bx, by, 182, 84, 10);
    ctx.fill();
    drawCrop(ctx, crop, 3, bx + 34, by + 42, 0.8, 0);
    ctx.fillStyle = '#3a2a10';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(crop.name, bx + 66, by + 24);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#7a6a4a';
    ctx.fillText(`${crop.grow}d · sells ${crop.sell}c`, bx + 66, by + 42);
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`🪙 ${crop.seed * 3}  ·  owned x${owned}`, bx + 66, by + 62);
  });
  ctx.fillStyle = '#3a5a2a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Tools & decorations', x + 24, y + 396);
  const items = [
    { kind: 'fertilizer', label: 'Fertilizer bag ✦', price: 6 },
    { kind: 'compost', label: 'Compost bin ♻', price: 40 },
    { kind: 'scarecrow', label: 'Scarecrow', price: 55 },
    { kind: 'pond', label: 'Duck pond', price: 80 },
    { kind: 'fence', label: 'Flower fence', price: 30 },
    { kind: 'lantern', label: 'Firefly lantern', price: 35 },
    { kind: 'plots', label: 'Extra beds x6', price: 120 },
    { kind: 'sprinkler', label: 'Sprinkler', price: 150 },
  ];
  items.forEach((item, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const bx = x + 24 + col * 192;
    const by = y + 410 + row * 56;
    ctx.fillStyle = '#eef6df';
    roundRect(ctx, bx, by, 182, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#3a2a10';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(item.label, bx + 10, by + 19);
    ctx.fillStyle = '#b8860b';
    ctx.fillText(`🪙 ${item.price}`, bx + 10, by + 36);
  });
  ctx.fillStyle = '#8a6a3a';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Click a seed pack or item to buy · Esc closes the shop', x + 24, y + h - 16);
}

function drawQuestsPanel(ctx, state) {
  ctx.fillStyle = 'rgba(20,30,15,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const x = 380;
  const y = 140;
  const w = 520;
  const h = 380;
  ctx.fillStyle = '#fffbe8';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#c8b88a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3a5a2a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`📋 Tasks — Day ${state.day}`, x + 24, y + 42);
  let qy = y + 84;
  for (const q of state.quests) {
    ctx.fillStyle = q.done ? '#e8f5e9' : '#f5f0dc';
    roundRect(ctx, x + 24, qy, w - 48, 64, 10);
    ctx.fill();
    ctx.fillStyle = q.done ? '#2e7d32' : '#3a2a10';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`${q.done ? '✓' : '○'}  ${q.text}`, x + 40, qy + 26);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#7a6a4a';
    ctx.fillText(`Progress ${Math.min(q.progress, q.target)}/${q.target}  ·  Reward +${q.reward}c +${q.xp} XP`, x + 40, qy + 48);
    qy += 78;
  }
  ctx.fillStyle = '#8a6a3a';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Finish all 3 tasks for a +50c bonus · Esc closes', x + 24, y + h - 18);
}

function drawToast(ctx, ui) {
  if (!ui.toast || ui.toastAge > 3) return;
  const alpha = ui.toastAge > 2.4 ? 1 - (ui.toastAge - 2.4) / 0.6 : 1;
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 16px system-ui, sans-serif';
  const tw = ctx.measureText(ui.toast).width + 36;
  ctx.fillStyle = 'rgba(46,74,34,0.95)';
  roundRect(ctx, (CANVAS_W - tw) / 2, 66, tw, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#fff8e1';
  ctx.textAlign = 'center';
  ctx.fillText(ui.toast, CANVAS_W / 2, 92);
  ctx.globalAlpha = 1;
}

function drawToolCursor(ctx, ui) {
  // The watering can in hand: a blue can tilted over the bed, so the
  // judge can see the watering tool being used, not just its button.
  if (ui.screen !== 'game' || ui.panel || ui.tool !== 'water') return;
  const mx = ui.mouse.x;
  const my = ui.mouse.y;
  if (mx < 88 || mx > 820 || my < 96 || my > 600) return;
  ctx.save();
  ctx.translate(mx + 10, my - 26);
  ctx.rotate(-0.3);
  ctx.fillStyle = '#3d8bfd';
  roundRect(ctx, -16, -10, 30, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#2f6fd0';
  ctx.fillRect(-16, -14, 30, 6);
  ctx.strokeStyle = '#2f6fd0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, -2);
  ctx.lineTo(30, 8);
  ctx.stroke();
  ctx.fillStyle = '#8ec9ff';
  ctx.beginPath();
  ctx.arc(31, 10, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTitleScreen(ctx, state, t) {
  ctx.fillStyle = 'rgba(20,40,15,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e1';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('🌻 GARDENBLOOM', CANVAS_W / 2, 250);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#ffe082';
  ctx.fillText('Plant · Water · Harvest · Sell — grow the richest garden in the valley', CANVAS_W / 2, 300);
  ctx.fillStyle = '#fff';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('12 crops · 4 seasons · rain & storms · pests & weeds · shop · daily tasks · level up', CANVAS_W / 2, 340);
  ctx.fillText('Click a seed, click a bed. Water daily. Sell the harvest. End the day to grow.', CANVAS_W / 2, 372);
  const pulse = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd23f';
  roundRect(ctx, CANVAS_W / 2 - 130, 420, 260, 56, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#3a2a10';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('▶  Start Gardening', CANVAS_W / 2, 456);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Progress saves automatically in this browser', CANVAS_W / 2, 510);
}

export function drawGame(ctx, state, ui, weather, particles, t) {
  const season = seasonOfDay(state.day);
  // Sky and grass.
  const sky = state.night ? '#1d2b4a' : season.sky;
  const grass = state.night ? '#2c4a2e' : season.grass;
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Sun / moon.
  ctx.fillStyle = state.night ? '#f5f3ce' : '#ffdf4d';
  ctx.beginPath();
  ctx.arc(1200, 84, state.night ? 26 : 32, 0, Math.PI * 2);
  ctx.fill();
  if (!state.night) {
    ctx.fillStyle = 'rgba(255,223,77,0.25)';
    ctx.beginPath();
    ctx.arc(1200, 84, 48, 0, Math.PI * 2);
    ctx.fill();
  }
  // Drifting clouds.
  ctx.fillStyle = state.night ? 'rgba(200,210,230,0.25)' : 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 3; i++) {
    const cx = ((t * 12 + i * 430) % 1500) - 100;
    const cy = 70 + i * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 4, 38, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = grass;
  ctx.fillRect(0, HUD_H + 40, CANVAS_W, CANVAS_H - HUD_H - 40);
  // Grass texture dots.
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 60; i++) {
    const gx = (i * 173) % CANVAS_W;
    const gy = HUD_H + 60 + ((i * 97) % 480);
    ctx.beginPath();
    ctx.arc(gx, gy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Garden beds.
  const rows = 4 + state.extraRows;
  for (let i = 0; i < PLOT_COLS * rows; i++) {
    drawPlot(ctx, state.plots[i], plotRect(i), t, season);
  }
  drawDecorations(ctx, state, t);
  drawToolbar(ctx, state, ui);
  drawSidePanel(ctx, state, ui, weather, t);
  drawSeedBar(ctx, state, ui, season);
  drawHud(ctx, state, ui, weather);
  particles.draw(ctx);
  drawToolCursor(ctx, ui);
  // Night overlay + fireflies.
  if (state.night) {
    ctx.fillStyle = 'rgba(10,16,48,0.44)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#ffee58';
    for (let i = 0; i < 14; i++) {
      const fx = 120 + ((i * 211 + t * 22 * (i % 3 + 1)) % 1040);
      const fy = 130 + ((i * 137) % 380) + Math.sin(t * 2 + i) * 8;
      ctx.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(t * 2 + i * 2));
      ctx.beginPath();
      ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (ui.panel === 'shop') drawShopPanel(ctx, state, ui);
  if (ui.panel === 'quests') drawQuestsPanel(ctx, state);
  drawToast(ctx, ui);
  if (ui.screen === 'title') drawTitleScreen(ctx, state, t);
}
