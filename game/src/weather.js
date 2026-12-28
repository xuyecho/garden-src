// GARDENBLOOM — weather.js
// The daily weather roll and the season calendar. Rain waters the beds
// for free; a storm can spoil a crop. Deterministic when given a seed.

import { WEATHERS, seasonOfDay } from './config.js';

// Tiny seeded RNG (mulberry32) so screenshot presets are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rollWeather(rng) {
  const total = WEATHERS.reduce((s, w) => s + w.weight, 0);
  let roll = rng() * total;
  for (const w of WEATHERS) {
    roll -= w.weight;
    if (roll <= 0) return w;
  }
  return WEATHERS[0];
}

export function weatherForDay(day, seedBase = 20261201) {
  return rollWeather(mulberry32(seedBase + day * 7919));
}

export function calendarText(day) {
  const season = seasonOfDay(day);
  return `Day ${day} · ${season.name} ${season.dayInSeason}/7`;
}

export function seasonProgress(day) {
  const season = seasonOfDay(day);
  return season.dayInSeason / season.days;
}
