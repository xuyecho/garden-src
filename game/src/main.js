// GARDENBLOOM — main.js
// Bootstrap and game loop: canvas scaling, the day cycle, weather rolls,
// quest rolls, autosave and the screenshot staging hook (?shot=...).
// All rules live in the other modules; this file wires them together.

import { CANVAS_W, CANVAS_H, seasonOfDay, levelForXp, WEATHERS } from './config.js';
import { freshState, loadGame, saveGame, addCoins, addXp } from './state.js';
import { advanceDay, ripeCount } from './plants.js';
import { weatherForDay, calendarText } from './weather.js';
import { rollQuests, noteAction, questsAllDone } from './quests.js';
import { Particles } from './particles.js';
import { SoundBank } from './audio.js';
import { drawGame } from './render.js';
import { createUi, handleCanvasClick, handleKey, showToast } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let state = loadGame() || freshState();
let weather = weatherForDay(state.day);
const particles = new Particles();
const sounds = new SoundBank();
sounds.muted = state.muted;
const ui = createUi();

// A fresh morning gets fresh tasks and fresh weather.
if (!state.quests || state.quests.length === 0) {
  state.quests = rollQuests(state.day);
  saveGame(state);
}
if (weather.id === 'rain' || weather.id === 'storm') particles.startRain();
else particles.stopRain();

let lastTime = performance.now();
let elapsed = 0;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / CANVAS_W, window.innerHeight / CANVAS_H);
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  canvas.style.width = `${Math.floor(CANVAS_W * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_H * scale)}px`;
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

canvas.addEventListener('click', (event) => {
  const p = canvasPoint(event);
  handleCanvasClick(state, ui, weather, particles, sounds, p.x, p.y);
});

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(event);
  ui.mouse = p;
});

window.addEventListener('keydown', (event) => {
  if (event.key === ' ' ) event.preventDefault();
  handleKey(state, ui, event.key);
});

// End the day: crops grow, weather rolls, quests refresh, seasons turn.
function endDay() {
  if (ui.screen !== 'game') return;
  const events = advanceDay(
    state.plots,
    weather,
    Math.random,
    state.decorations.includes('scarecrow'),
    state.hasSprinkler,
  );
  state.day += 1;
  weather = weatherForDay(state.day);
  if (weather.id === 'rain' || weather.id === 'storm') particles.startRain();
  else particles.stopRain();
  const allDone = questsAllDone(state);
  state.quests = rollQuests(state.day);
  if (allDone) {
    addCoins(state, 50);
    showToast(ui, 'All tasks done yesterday! Bonus +50c. New day, new tasks.');
  }
  if (events.includes('pest')) showToast(ui, 'Pests visited overnight! Clear them with the shovel.');
  else if (events.includes('weed')) showToast(ui, 'Weeds sprouted overnight — clear them with the shovel.');
  else if (events.includes('storm')) showToast(ui, 'The storm spoiled a crop. Compost it if you own a bin.');
  else if (weather.id === 'rain') showToast(ui, `Day ${state.day}: rain waters every bed for free!`);
  else showToast(ui, `${calendarText(state.day)} — ${weather.name} today.`);
  const level = levelForXp(state.xp);
  sounds.day();
  saveGame(state);
  updateStatus();
}

// Buying extra beds appends one new row of 6 plots.
function growGarden() {
  if (state.extraRows >= 1) return;
  state.extraRows = 1;
  for (let i = 0; i < 6; i++) {
    state.plots.push({ crop: null, growth: 0, water: 0, fertilized: false, weed: false, pest: false, dead: false });
  }
  saveGame(state);
}

window.__gardenbloomEndDay = endDay;
window.__gardenbloomGrow = growGarden;

function updateStatus() {
  const season = seasonOfDay(state.day);
  statusEl.textContent =
    `Day ${state.day}, ${season.name}, ${weather.name}. ${state.coins} coins. ` +
    `${ripeCount(state.plots)} crops ripe. Level ${levelForXp(state.xp)}.`;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;
  ui.toastAge += dt;
  particles.update(dt);
  drawGame(ctx, state, ui, weather, particles, elapsed);
  requestAnimationFrame(frame);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);
updateStatus();

// Screenshot staging: ?shot=cover|water|shop|harvest&seed=N renders a fixed
// rich garden state so the maker can capture real renders of the game.
const params = new URLSearchParams(window.location.search);
if (params.has('shot')) {
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '7');
  stageShot(shot, seed, state, ui, particles);
  weather = weatherForDay(state.day);
  // A staged shot may pin its weather (a sunny cover, a rainy morning).
  if (window.__shotWeather) {
    const pinned = WEATHERS.find((w) => w.id === window.__shotWeather);
    if (pinned) weather = pinned;
  }
  if (weather.id === 'rain' || weather.id === 'storm') particles.startRain();
  ui.screen = 'game';
  ui.toast = '';
  ui.toastAge = 99;
  updateStatus();
  window.__shotReady = true;
}

requestAnimationFrame(frame);
