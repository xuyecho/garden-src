// GARDENBLOOM — shots.js
// Screenshot staging: ?shot=cover|water|shop|harvest builds a fixed, rich,
// deterministic garden state so the maker can capture real renders of the
// running game. The game itself is unchanged; only the state is staged.

import { CROPS } from './config.js';
import { rollQuests } from './quests.js';

// One bed: which crop, how grown (0..1), how wet (0..100).
function stageBed(plot, cropId, growth, water) {
  plot.crop = cropId;
  plot.growth = growth;
  plot.water = water;
  plot.fertilized = false;
  plot.weed = false;
  plot.pest = false;
  plot.dead = false;
}

// Fill every bed from a growth pattern and a rotating crop list.
function fillGarden(state, pattern, ids) {
  state.plots.forEach((plot, i) => {
    const p = pattern[i % pattern.length];
    stageBed(plot, ids[i % ids.length], p.growth, p.water);
  });
}

// A mixed garden: sprouts, young plants, growing bushes and ripe crops.
const MIXED = [
  { growth: 0.1, water: 80 }, { growth: 0.45, water: 90 }, { growth: 0.75, water: 60 },
  { growth: 1, water: 70 }, { growth: 0.3, water: 85 }, { growth: 1, water: 55 },
  { growth: 0.6, water: 95 }, { growth: 1, water: 40 }, { growth: 0.2, water: 75 },
  { growth: 0.9, water: 65 }, { growth: 1, water: 80 }, { growth: 0.5, water: 90 },
  { growth: 1, water: 70 }, { growth: 0.35, water: 60 }, { growth: 0.8, water: 85 },
  { growth: 1, water: 50 }, { growth: 0.15, water: 95 }, { growth: 0.7, water: 70 },
  { growth: 1, water: 65 }, { growth: 0.4, water: 80 }, { growth: 0.95, water: 55 },
  { growth: 1, water: 75 }, { growth: 0.25, water: 90 }, { growth: 0.6, water: 60 },
];

const ALL_CROPS = ['carrot', 'tomato', 'lettuce', 'pumpkin', 'strawberry', 'corn', 'potato', 'eggplant', 'sunflower', 'watermelon', 'chili', 'blueberry'];

function setCounts(state, field, amounts) {
  for (const crop of CROPS) state[field][crop.id] = amounts[crop.id] ?? 0;
}

export function stageShot(shot, seed, state, ui, particles) {
  // Common rich base: mid-game progress, quests, coins and XP.
  state.coins = 486;
  state.xp = 210;
  state.fertilizer = 4;
  state.compost = 2;
  state.night = false;
  state.day = 6;
  state.quests = rollQuests(state.day);
  state.quests[0].progress = 2;
  state.quests[1].progress = 40;
  state.totalHarvested = 42;
  state.totalEarned = 380;
  state.questsDone = 3;
  window.__shotWeather = 'sunny';
  setCounts(state, 'seeds', { carrot: 6, lettuce: 5, tomato: 4, corn: 3, pumpkin: 2, strawberry: 3, potato: 4, eggplant: 2, sunflower: 3, watermelon: 1, chili: 2, blueberry: 1 });
  setCounts(state, 'harvest', { carrot: 8, tomato: 6, lettuce: 4, strawberry: 5, corn: 2 });

  if (shot === 'cover') {
    // Shot 1: lush spring day, every growth stage visible, HUD complete.
    state.decorations = ['fence'];
    fillGarden(state, MIXED, ALL_CROPS);
    ui.tool = 'water';
    ui.selectedCrop = 'tomato';
  } else if (shot === 'water') {
    // Shot 2: watering in action — droplets flying, a pest and weeds to clear.
    state.day = 4;
    state.decorations = ['fence'];
    fillGarden(state, MIXED, ['carrot', 'tomato', 'lettuce', 'corn', 'strawberry', 'potato']);
    state.plots[7].weed = true;
    state.plots[13].pest = true;
    state.plots[2].fertilized = true;
    ui.tool = 'water';
    ui.selectedCrop = 'carrot';
    ui.wateringPlot = 7;
    ui.mouse = { x: 96 + 1 * 118 + 54, y: 118 + 1 * 92 + 40 };
    const waterAt = () => particles.burstWater(96 + 1 * 118 + 54, 118 + 1 * 92 + 40);
    waterAt();
    window.__gardenbloomFx = setInterval(waterAt, 450);
  } else if (shot === 'shop') {
    // Shot 3: autumn night, shop open, lantern glowing, fireflies out.
    state.day = 18; // Autumn, day 4 of the season.
    state.night = true;
    window.__shotWeather = 'cloudy';
    state.coins = 640;
    state.decorations = ['fence', 'lantern', 'scarecrow', 'pond'];
    fillGarden(state, MIXED, ['pumpkin', 'chili', 'blueberry', 'potato', 'corn', 'tomato']);
    ui.panel = 'shop';
    ui.tool = 'plant';
  } else if (shot === 'harvest') {
    // Shot 4: summer harvest festival — many ripe crops, full basket, upgrades.
    state.day = 12; // Summer, day 5.
    state.coins = 1280;
    state.xp = 520;
    state.decorations = ['fence', 'scarecrow', 'pond', 'lantern'];
    state.hasSprinkler = true;
    state.extraRows = 1;
    while (state.plots.length < 30) {
      state.plots.push({ crop: null, growth: 0, water: 0, fertilized: false, weed: false, pest: false, dead: false });
    }
    const ripeIds = ['pumpkin', 'watermelon', 'tomato', 'corn', 'strawberry', 'sunflower', 'chili', 'blueberry'];
    state.plots.forEach((plot, i) => {
      stageBed(plot, ripeIds[i % ripeIds.length], i % 4 === 0 ? 0.7 : 1, 80);
    });
    setCounts(state, 'harvest', { carrot: 12, tomato: 9, pumpkin: 4, watermelon: 3, strawberry: 8, corn: 6, blueberry: 5, chili: 4 });
    state.totalHarvested = 148;
    state.totalEarned = 2140;
    state.questsDone = 9;
    ui.tool = 'harvest';
    ui.selectedCrop = 'pumpkin';
    const sparkle = () => particles.burstHarvest(300 + Math.random() * 500, 220 + Math.random() * 160);
    sparkle();
    window.__gardenbloomFx = setInterval(sparkle, 700);
  }
  void seed;
}
