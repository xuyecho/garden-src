// GARDENBLOOM — shop.js
// The seed shop, tools and decorations: what can be bought, for how much,
// and what each purchase does to the game state.

import { CROPS, SHOP_ITEMS, CROP_BY_ID } from './config.js';
import { addXp } from './state.js';

export function shopSeedList(state) {
  // Seeds are sold in packs of 3; unlocked crops only.
  return CROPS.map((crop) => ({
    ...crop,
    owned: state.seeds[crop.id] || 0,
    packPrice: crop.seed * 3,
    locked: state.xp < levelXpFor(crop.level),
  }));
}

function levelXpFor(level) {
  return [0, 0, 40, 100, 190, 320][level] ?? 0;
}

export function buySeedPack(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return { ok: false, reason: 'Unknown seed.' };
  if (state.coins < crop.seed * 3) return { ok: false, reason: 'Not enough coins.' };
  state.coins -= crop.seed * 3;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 3;
  return { ok: true, message: `Bought 3 ${crop.name} seeds.` };
}

export function buyShopItem(state, kind) {
  const item = SHOP_ITEMS.find((i) => i.kind === kind);
  if (!item) return { ok: false, reason: 'Unknown item.' };
  if (state.coins < item.price) return { ok: false, reason: 'Not enough coins.' };
  if (kind === 'plots' && state.extraRows >= 1) return { ok: false, reason: 'Extra beds already bought.' };
  if (kind === 'sprinkler' && state.hasSprinkler) return { ok: false, reason: 'Sprinkler already owned.' };
  if (kind === 'compost' && state.hasCompostBin) return { ok: false, reason: 'Compost bin already owned.' };
  if (kind === 'scarecrow' && state.decorations.includes('scarecrow')) return { ok: false, reason: 'Scarecrow already placed.' };
  if (kind === 'pond' && state.decorations.includes('pond')) return { ok: false, reason: 'Pond already placed.' };
  if (kind === 'fence' && state.decorations.includes('fence')) return { ok: false, reason: 'Fence already placed.' };
  if (kind === 'lantern' && state.decorations.includes('lantern')) return { ok: false, reason: 'Lantern already placed.' };
  state.coins -= item.price;
  if (kind === 'fertilizer') state.fertilizer += 1;
  else if (kind === 'compost') state.hasCompostBin = true;
  else if (kind === 'sprinkler') state.hasSprinkler = true;
  else if (kind === 'plots') state.extraRows = 1;
  else state.decorations.push(kind);
  if (kind === 'fence' || kind === 'lantern') addXp(state, 50);
  return { ok: true, message: `Bought ${item.name}.` };
}

export function shopItems(state) {
  return SHOP_ITEMS.map((item) => ({
    ...item,
    owned:
      (item.kind === 'plots' && state.extraRows >= 1) ||
      (item.kind === 'sprinkler' && state.hasSprinkler) ||
      (item.kind === 'compost' && state.hasCompostBin) ||
      state.decorations.includes(item.kind),
  }));
}
