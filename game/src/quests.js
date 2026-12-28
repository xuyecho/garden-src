// GARDENBLOOM — quests.js
// Three fresh tasks every morning: harvest a crop, earn coins, plant beds.
// Finishing one pays coins and XP at once; finishing all three pays a bonus.

import { CROPS } from './config.js';
import { addCoins, addXp } from './state.js';
import { mulberry32 } from './weather.js';

const QUEST_KINDS = ['harvestCrop', 'earnCoins', 'plantBeds', 'waterBeds'];

export function rollQuests(day) {
  const rng = mulberry32(424242 + day * 104729);
  const quests = [];
  const shuffled = [...QUEST_KINDS].sort(() => rng() - 0.5);
  for (let i = 0; i < 3; i++) {
    const kind = shuffled[i];
    if (kind === 'harvestCrop') {
      const crop = CROPS[Math.floor(rng() * 6)];
      const target = 3 + Math.floor(rng() * 4);
      quests.push({ id: `q${day}-${i}`, kind, cropId: crop.id, target, progress: 0, reward: 25 + target * 5, xp: 15, text: `Harvest ${target} ${crop.name}s` });
    } else if (kind === 'earnCoins') {
      const target = 60 + Math.floor(rng() * 5) * 20;
      quests.push({ id: `q${day}-${i}`, kind, target, progress: 0, reward: 30, xp: 20, text: `Earn ${target} coins today` });
    } else if (kind === 'plantBeds') {
      const target = 4 + Math.floor(rng() * 5);
      quests.push({ id: `q${day}-${i}`, kind, target, progress: 0, reward: 20, xp: 15, text: `Plant ${target} seeds` });
    } else {
      const target = 5 + Math.floor(rng() * 5);
      quests.push({ id: `q${day}-${i}`, kind, target, progress: 0, reward: 20, xp: 15, text: `Water ${target} beds` });
    }
  }
  return quests;
}

// Call after an action; returns the quests that just completed.
export function noteAction(state, kind, detail) {
  const done = [];
  for (const quest of state.quests) {
    if (quest.done) continue;
    if (kind === 'harvest' && quest.kind === 'harvestCrop' && detail.cropId === quest.cropId) {
      quest.progress += detail.amount;
    } else if (kind === 'earn' && quest.kind === 'earnCoins') {
      quest.progress += detail.amount;
    } else if (kind === 'plant' && quest.kind === 'plantBeds') {
      quest.progress += 1;
    } else if (kind === 'water' && quest.kind === 'waterBeds') {
      quest.progress += 1;
    } else continue;
    if (quest.progress >= quest.target) {
      quest.done = true;
      addCoins(state, quest.reward);
      addXp(state, quest.xp);
      state.questsDone += 1;
      done.push(quest);
    }
  }
  return done;
}

export function questsAllDone(state) {
  return state.quests.length > 0 && state.quests.every((q) => q.done);
}
