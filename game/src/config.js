// GARDENBLOOM — config.js
// Every tunable number of the game lives here: the 12 crops, the 4 seasons,
// tools, shop stock, quests and level curve. No DOM or canvas code here.

export const GAME_TITLE = 'GARDENBLOOM';
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// One garden bed is a plot; the garden starts with 24 and can grow to 32.
export const PLOT_COLS = 6;
export const PLOT_ROWS = 4;
export const PLOT_W = 118;
export const PLOT_H = 92;
export const GARDEN_X = 96;
export const GARDEN_Y = 118;

// A season lasts 7 days. Crops planted in their favourite season grow
// one day faster and sell for +25%.
export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 7, grass: '#7ec850', sky: '#bfe8ff', soil: '#8a5a33' },
  { id: 'summer', name: 'Summer', days: 7, grass: '#5fb53f', sky: '#a5dcff', soil: '#7d4f2c' },
  { id: 'autumn', name: 'Autumn', days: 7, grass: '#c98a3d', sky: '#f2d8a0', soil: '#6e4526' },
  { id: 'winter', name: 'Winter', days: 7, grass: '#cfe3d8', sky: '#dfe9f2', soil: '#5d3d22' },
];

// id, display name, seed cost, days to grow, sell price, yield per harvest,
// favourite season, unlock level, palette used by the renderer.
export const CROPS = [
  { id: 'carrot',     name: 'Carrot',     seed: 4,  grow: 2, sell: 12, yield: 2, season: 'spring', level: 1, leaf: '#3f9e3f', fruit: '#ff7f2a' },
  { id: 'lettuce',    name: 'Lettuce',    seed: 3,  grow: 1, sell: 8,  yield: 1, season: 'spring', level: 1, leaf: '#7ed957', fruit: '#a8e063' },
  { id: 'tomato',     name: 'Tomato',     seed: 8,  grow: 3, sell: 24, yield: 3, season: 'summer', level: 1, leaf: '#2f7d32', fruit: '#e63946' },
  { id: 'corn',       name: 'Corn',       seed: 10, grow: 4, sell: 34, yield: 2, season: 'summer', level: 1, leaf: '#4c9a2a', fruit: '#ffd23f' },
  { id: 'pumpkin',    name: 'Pumpkin',    seed: 14, grow: 5, sell: 55, yield: 1, season: 'autumn', level: 2, leaf: '#2e7d32', fruit: '#ff8c1a' },
  { id: 'strawberry', name: 'Strawberry', seed: 12, grow: 3, sell: 30, yield: 3, season: 'spring', level: 2, leaf: '#388e3c', fruit: '#ff2e63' },
  { id: 'potato',     name: 'Potato',     seed: 6,  grow: 3, sell: 18, yield: 3, season: 'autumn', level: 1, leaf: '#558b2f', fruit: '#d9a05b' },
  { id: 'eggplant',   name: 'Eggplant',   seed: 11, grow: 4, sell: 38, yield: 2, season: 'summer', level: 3, leaf: '#33691e', fruit: '#7b1fa2' },
  { id: 'sunflower',  name: 'Sunflower',  seed: 9,  grow: 3, sell: 26, yield: 1, season: 'summer', level: 2, leaf: '#33691e', fruit: '#ffca28' },
  { id: 'watermelon', name: 'Watermelon', seed: 18, grow: 5, sell: 70, yield: 1, season: 'summer', level: 4, leaf: '#2e7d32', fruit: '#43a047' },
  { id: 'chili',      name: 'Chili',      seed: 13, grow: 4, sell: 44, yield: 3, season: 'autumn', level: 3, leaf: '#1b5e20', fruit: '#d32f2f' },
  { id: 'blueberry',  name: 'Blueberry',  seed: 16, grow: 5, sell: 60, yield: 4, season: 'autumn', level: 5, leaf: '#2d6a4f', fruit: '#4361ee' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const TOOLS = [
  { id: 'plant',    name: 'Plant',    key: '1', hint: 'Click a bed to plant the selected seed' },
  { id: 'water',    name: 'Water',    key: '2', hint: 'Click a bed to water it — crops only grow when watered' },
  { id: 'fertilize',name: 'Fertilize',key: '3', hint: 'Fertilizer doubles growth for one day (costs 6 coins)' },
  { id: 'harvest',  name: 'Harvest',  key: '4', hint: 'Click a ripe crop to harvest it' },
  { id: 'shovel',   name: 'Shovel',   key: '5', hint: 'Clear weeds, pests and dead crops' },
];

// Shop stock: seeds are bought in packs, plus tools and decorations.
export const SHOP_ITEMS = [
  { kind: 'fertilizer', name: 'Fertilizer bag', desc: '+1 use, doubles one bed growth for a day', price: 6 },
  { kind: 'compost',    name: 'Compost bin',    desc: 'Turns spoiled crops into free fertilizer', price: 40 },
  { kind: 'scarecrow',  name: 'Scarecrow',      desc: 'Halves pest visits while placed', price: 55 },
  { kind: 'pond',       name: 'Duck pond',      desc: 'Pretty water feature, +5% sell prices', price: 80 },
  { kind: 'fence',      name: 'Flower fence',   desc: 'Decorates the garden edge, +50 XP', price: 30 },
  { kind: 'lantern',    name: 'Firefly lantern',desc: 'Lights the garden at night, +50 XP', price: 35 },
  { kind: 'plots',      name: 'Extra beds x6',  desc: 'Adds a new row of 6 beds (once)', price: 120 },
  { kind: 'sprinkler',  name: 'Sprinkler',      desc: 'Waters every bed automatically each morning', price: 150 },
];

export const WEATHERS = [
  { id: 'sunny',  name: 'Sunny',  weight: 46, water: 0,  icon: '☀' },
  { id: 'cloudy', name: 'Cloudy', weight: 26, water: 10, icon: '☁' },
  { id: 'rain',   name: 'Rain',   weight: 20, water: 100, icon: '🌧' },
  { id: 'storm',  name: 'Storm',  weight: 8,  water: 100, icon: '⛈' },
];

// XP needed to reach each level (cumulative).
export const LEVEL_XP = [0, 40, 100, 190, 320, 500, 750, 1100, 1600, 2300];

export function levelForXp(xp) {
  let level = 1;
  for (let i = 1; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) level = i + 1;
  return level;
}

export function seasonOfDay(day) {
  const index = Math.floor((day - 1) / 7) % 4;
  const dayInSeason = ((day - 1) % 7) + 1;
  return { ...SEASONS[index], index, dayInSeason };
}

export function sellPriceOf(crop, seasonId) {
  return crop.season === seasonId ? Math.round(crop.sell * 1.25) : crop.sell;
}
