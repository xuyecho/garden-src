// GARDENBLOOM — state.js
// The whole save game: coins, day, seeds, harvest, decorations, quests,
// and the garden beds. Saved to localStorage after every change.

import { CROPS, SEASONS } from './config.js';
import { newGarden } from './plants.js';

export const SAVE_KEY = 'gardenbloom-save-v1';

export function freshState() {
  const seeds = {};
  const harvest = {};
  for (const crop of CROPS) { seeds[crop.id] = 0; harvest[crop.id] = 0; }
  seeds.carrot = 4;
  seeds.lettuce = 4;
  seeds.tomato = 2;
  return {
    coins: 120,
    day: 1,
    xp: 0,
    fertilizer: 1,
    compost: 0,
    plots: newGarden(0),
    extraRows: 0,
    seeds,
    harvest,
    decorations: [], // e.g. 'scarecrow', 'pond', 'fence', 'lantern'
    hasCompostBin: false,
    hasSprinkler: false,
    quests: [],
    questsDone: 0,
    totalHarvested: 0,
    totalEarned: 0,
    night: false,
    muted: false,
  };
}

export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked (hosted page): the game keeps running in memory.
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.plots) || typeof data.coins !== 'number') return null;
    const fresh = freshState();
    const merged = { ...fresh, ...data };
    merged.seeds = { ...fresh.seeds, ...(data.seeds || {}) };
    merged.harvest = { ...fresh.harvest, ...(data.harvest || {}) };
    return merged;
  } catch {
    return null;
  }
}

export function seasonName(day) {
  return SEASONS[Math.floor((day - 1) / 7) % 4].name;
}

export function addCoins(state, amount) {
  state.coins = Math.max(0, state.coins + amount);
  if (amount > 0) state.totalEarned += amount;
}

export function addXp(state, amount) {
  state.xp += amount;
}

export function sellAllHarvest(state, seasonId) {
  // Sells every harvested crop at its (possibly seasonal) price.
  let earned = 0;
  let sold = 0;
  for (const crop of CROPS) {
    const count = state.harvest[crop.id] || 0;
    if (count <= 0) continue;
    const price = crop.season === seasonId ? Math.round(crop.sell * 1.25) : crop.sell;
    earned += price * count;
    sold += count;
    state.harvest[crop.id] = 0;
  }
  if (state.decorations.includes('pond')) earned = Math.round(earned * 1.05);
  addCoins(state, earned);
  return { earned, sold };
}

export function harvestValue(state, seasonId) {
  let value = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id] || 0;
    if (!n) continue;
    const price = crop.season === seasonId ? Math.round(crop.sell * 1.25) : crop.sell;
    value += price * n;
    count += n;
  }
  return { value, count };
}
