// GARDENBLOOM — input.js
// Mouse and keyboard: tools, seed picking, plot clicks, shop buttons,
// HUD buttons and hotkeys. Turns clicks into game actions; the rules
// themselves live in plants.js, shop.js and quests.js.

import { CROPS, CROP_BY_ID, TOOLS, seasonOfDay } from './config.js';
import { plotAtPoint, toolRect, seedRect, buttonRects } from './render.js';
import { plantSeed, waterPlot, fertilizePlot, harvestPlot, clearPlot, isRipe } from './plants.js';
import { buySeedPack, buyShopItem } from './shop.js';
import { noteAction } from './quests.js';
import { addCoins, addXp, saveGame, sellAllHarvest } from './state.js';

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function createUi() {
  return {
    screen: 'title',
    tool: 'plant',
    selectedCrop: 'carrot',
    panel: null,
    hover: null,
    toast: '',
    toastAge: 99,
    mouse: { x: 0, y: 0 },
    wateringPlot: -1,
  };
}

export function showToast(ui, text) {
  ui.toast = text;
  ui.toastAge = 0;
}

export function handleCanvasClick(state, ui, weather, particles, sounds, x, y) {
  sounds.ensure();
  if (ui.screen === 'title') {
    if (x >= 510 && x <= 770 && y >= 420 && y <= 476) {
      ui.screen = 'game';
      showToast(ui, 'Welcome to your garden! Plant a seed to begin.');
      sounds.day();
    }
    return;
  }
  // Shop panel clicks.
  if (ui.panel === 'shop') {
    const panelX = 240;
    const panelY = 70;
    CROPS.forEach((crop, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const bx = panelX + 24 + col * 192;
      const by = panelY + 88 + row * 96;
      if (inRect(x, y, { x: bx, y: by, w: 182, h: 84 })) {
        const res = buySeedPack(state, crop.id);
        if (res.ok) { showToast(ui, res.message); sounds.coin(); }
        else { showToast(ui, res.reason); sounds.error(); }
      }
    });
    const items = [
      { kind: 'fertilizer' }, { kind: 'compost' }, { kind: 'scarecrow' }, { kind: 'pond' },
      { kind: 'fence' }, { kind: 'lantern' }, { kind: 'plots' }, { kind: 'sprinkler' },
    ];
    items.forEach((item, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const bx = panelX + 24 + col * 192;
      const by = panelY + 410 + row * 56;
      if (inRect(x, y, { x: bx, y: by, w: 182, h: 46 })) {
        const res = buyShopItem(state, item.kind);
        if (res.ok) {
          showToast(ui, res.message);
          sounds.coin();
          if (item.kind === 'plots') {
            // Extra beds are appended by main.js via growGarden().
            if (typeof window !== 'undefined' && window.__gardenbloomGrow) window.__gardenbloomGrow();
          }
        } else { showToast(ui, res.reason); sounds.error(); }
      }
    });
    saveGame(state);
    return;
  }
  if (ui.panel === 'quests') {
    ui.panel = null;
    return;
  }
  // HUD buttons.
  const buttons = buttonRects();
  if (inRect(x, y, buttons.shop)) { ui.panel = 'shop'; sounds.coin(); return; }
  if (inRect(x, y, buttons.quests)) { ui.panel = 'quests'; return; }
  if (inRect(x, y, buttons.sell)) {
    const res = sellAllHarvest(state, seasonOfDay(state.day).id);
    if (res.sold > 0) {
      showToast(ui, `Sold ${res.sold} crops for ${res.earned} coins!`);
      sounds.coin();
      noteAction(state, 'earn', { amount: res.earned });
    } else showToast(ui, 'Harvest basket is empty — harvest ripe crops first.');
    saveGame(state);
    return;
  }
  if (inRect(x, y, buttons.endDay)) {
    if (typeof window !== 'undefined' && window.__gardenbloomEndDay) window.__gardenbloomEndDay();
    return;
  }
  if (inRect(x, y, buttons.sound)) {
    state.muted = !state.muted;
    sounds.muted = state.muted;
    saveGame(state);
    return;
  }
  // Tool buttons.
  for (let i = 0; i < TOOLS.length; i++) {
    if (inRect(x, y, toolRect(i))) {
      ui.tool = TOOLS[i].id;
      showToast(ui, TOOLS[i].hint);
      return;
    }
  }
  // Seed bar.
  for (let i = 0; i < CROPS.length; i++) {
    if (inRect(x, y, seedRect(i))) {
      const crop = CROPS[i];
      ui.tool = 'plant';
      ui.selectedCrop = crop.id;
      showToast(ui, `${crop.name}: ${crop.grow} days, sells for ${crop.sell}c${crop.season === seasonOfDay(state.day).id ? ' (+25% in season!)' : ''}.`);
      return;
    }
  }
  // Garden plots.
  const plotIndex = plotAtPoint(state, x, y);
  if (plotIndex >= 0) applyTool(state, ui, weather, particles, sounds, plotIndex, x, y);
}

function applyTool(state, ui, weather, particles, sounds, plotIndex, x, y) {
  const plot = state.plots[plotIndex];
  const rect = { x, y };
  if (ui.tool === 'plant') {
    const crop = CROP_BY_ID[ui.selectedCrop];
    if ((state.seeds[crop.id] || 0) <= 0) {
      showToast(ui, `No ${crop.name} seeds left — buy more in the Shop.`);
      sounds.error();
      return;
    }
    if (plantSeed(plot, crop.id)) {
      state.seeds[crop.id] -= 1;
      particles.burstLeaves(x, y);
      sounds.plant();
      addXp(state, 2);
      noteAction(state, 'plant', {});
      showToast(ui, `Planted ${crop.name} — water it to help it grow!`);
    } else {
      showToast(ui, plot.weed ? 'Clear the weeds first!' : 'This bed is already planted.');
      sounds.error();
    }
  } else if (ui.tool === 'water') {
    if (waterPlot(plot)) {
      particles.burstWater(x, y);
      sounds.water();
      addXp(state, 1);
      noteAction(state, 'water', {});
      ui.wateringPlot = plotIndex;
    } else {
      showToast(ui, 'Nothing to water here.');
      sounds.error();
    }
  } else if (ui.tool === 'fertilize') {
    if (state.fertilizer <= 0) {
      showToast(ui, 'Out of fertilizer — buy a bag in the Shop (6c).');
      sounds.error();
      return;
    }
    if (fertilizePlot(plot)) {
      state.fertilizer -= 1;
      particles.burstHarvest(x, y, '#ffca28');
      sounds.plant();
      showToast(ui, 'Fertilized! This crop grows twice as fast today.');
    } else {
      showToast(ui, 'Fertilizer only works on a growing crop.');
      sounds.error();
    }
  } else if (ui.tool === 'harvest') {
    if (!isRipe(plot)) {
      showToast(ui, plot.crop ? 'Not ripe yet — wait for the gold glow.' : 'Nothing to harvest here.');
      sounds.error();
      return;
    }
    const result = harvestPlot(plot, seasonOfDay(state.day).id);
    if (result) {
      state.harvest[result.cropId] = (state.harvest[result.cropId] || 0) + result.amount;
      state.totalHarvested += result.amount;
      particles.burstHarvest(x, y);
      particles.floatText(x, y - 20, `+${result.amount} ${CROP_BY_ID[result.cropId].name}`);
      sounds.harvest();
      addXp(state, 5);
      noteAction(state, 'harvest', { cropId: result.cropId, amount: result.amount });
      showToast(ui, `Harvested ${result.amount} ${CROP_BY_ID[result.cropId].name}! Sell them from the basket.`);
    }
  } else if (ui.tool === 'shovel') {
    const res = clearPlot(plot);
    if (res.cleared) {
      if (res.compost && state.hasCompostBin) {
        state.compost += 1;
        showToast(ui, 'Spoiled crop composted! +1 compost.');
      } else showToast(ui, 'Bed cleared.');
      particles.burstLeaves(x, y);
      sounds.plant();
    } else {
      showToast(ui, 'This bed is already clear.');
      sounds.error();
    }
  }
  saveGame(state);
}

export function handleKey(state, ui, key) {
  if (key === 'Escape') {
    ui.panel = null;
    return;
  }
  if (ui.screen === 'title' && (key === 'Enter' || key === ' ')) {
    ui.screen = 'game';
    return;
  }
  const tool = TOOLS.find((t) => t.key === key);
  if (tool) { ui.tool = tool.id; showToast(ui, tool.hint); return; }
  if (key === 's' || key === 'S') { ui.panel = ui.panel === 'shop' ? null : 'shop'; return; }
  if (key === 'q' || key === 'Q') { ui.panel = ui.panel === 'quests' ? null : 'quests'; return; }
  if (key === 'n' || key === 'N') {
    state.night = !state.night;
    showToast(ui, state.night ? 'Night falls — fireflies are out, lanterns glow.' : 'Morning light returns to the garden.');
    saveGame(state);
    return;
  }
  if (key === ' ' && ui.screen === 'game' && !ui.panel) {
    if (typeof window !== 'undefined' && window.__gardenbloomEndDay) window.__gardenbloomEndDay();
  }
}
