// GARDENBLOOM — plants.js
// Everything about a single garden bed: planting, growth, water, weeds,
// pests, harvest and spoilage. Pure logic, no drawing.

import { CROP_BY_ID, PLOT_COLS, PLOT_ROWS, sellPriceOf } from './config.js';

export function emptyPlot() {
  return { crop: null, growth: 0, water: 0, fertilized: false, weed: false, pest: false, dead: false };
}

export function newGarden(extraRows = 0) {
  const plots = [];
  for (let i = 0; i < PLOT_COLS * (PLOT_ROWS + extraRows); i++) plots.push(emptyPlot());
  return plots;
}

export function plotAt(plots, col, row) {
  return plots[row * PLOT_COLS + col];
}

// Growth stage shown by the renderer: 0 sprout, 1 young, 2 growing, 3 ripe.
export function growthStage(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 3;
  return Math.min(2, Math.floor(plot.growth * 3));
}

export function isRipe(plot) {
  return !!plot.crop && plot.growth >= 1;
}

export function plantSeed(plot, cropId) {
  if (plot.crop || plot.weed) return false;
  plot.crop = cropId;
  plot.growth = 0;
  plot.water = Math.max(plot.water, 25);
  plot.fertilized = false;
  plot.dead = false;
  return true;
}

export function waterPlot(plot) {
  if (!plot.crop && !plot.weed) return false;
  plot.water = 100;
  return true;
}

export function fertilizePlot(plot) {
  if (!plot.crop || plot.fertilized || plot.growth >= 1) return false;
  plot.fertilized = true;
  return true;
}

// One night passes: crops grow if they were watered, water dries out,
// rain waters everything, pests and weeds may appear.
export function advanceDay(plots, weather, rng, hasScarecrow, hasSprinkler) {
  const events = [];
  for (const plot of plots) {
    if (plot.crop && !plot.dead) {
      const crop = CROP_BY_ID[plot.crop];
      let rate = 0;
      if (plot.water >= 30) rate = 1 / crop.grow;
      else if (plot.water > 0) rate = 0.5 / crop.grow;
      if (plot.fertilized) rate *= 2;
      if (plot.pest) rate = 0;
      plot.growth = Math.min(1, plot.growth + rate);
      plot.fertilized = false;
      // Unwatered, unfertilized crops in a storm can drown and spoil.
      if (weather.id === 'storm' && rng() < 0.06) {
        plot.dead = true;
        events.push('storm');
      }
    }
    if (weather.id === 'rain' || weather.id === 'storm') plot.water = 100;
    else if (hasSprinkler) plot.water = 100;
    else plot.water = Math.max(0, plot.water - 45);
    // Weeds and pests creep in overnight.
    if (!plot.weed && rng() < 0.05) { plot.weed = true; events.push('weed'); }
    if (plot.crop && !plot.pest && rng() < (hasScarecrow ? 0.03 : 0.07)) {
      plot.pest = true;
      events.push('pest');
    }
  }
  return events;
}

export function harvestPlot(plot, seasonId) {
  if (!isRipe(plot)) return null;
  const crop = CROP_BY_ID[plot.crop];
  const amount = crop.yield;
  const value = sellPriceOf(crop, seasonId) * amount;
  const id = plot.crop;
  Object.assign(plot, emptyPlot());
  return { cropId: id, amount, value };
}

export function clearPlot(plot) {
  const hadSomething = !!(plot.crop || plot.weed || plot.pest || plot.dead);
  const wasDead = plot.dead;
  Object.assign(plot, emptyPlot());
  return { cleared: hadSomething, compost: wasDead };
}

export function ripeCount(plots) {
  return plots.filter(isRipe).length;
}

export function plantedCount(plots) {
  return plots.filter((p) => p.crop).length;
}
