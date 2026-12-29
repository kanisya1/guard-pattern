import { Player } from './player.js';
import { Guard } from './guard.js';
import { GameMap } from './map.js';
import { Renderer } from './renderer.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const menuOverlay = document.getElementById('menu-overlay');
const gameContainer = document.getElementById('game-container');
const panels = document.querySelectorAll('.menu-panel');

let isRunning = false;
let currentLevel = 1;
let map = new GameMap();
let player = new Player(80, 520);
let guards = [];
const renderer = new Renderer(ctx);

function showPanel(panelId) {
  panels.forEach((p) => p.classList.add('hidden'));
  document.getElementById(panelId).classList.remove('hidden');
}

function startGame(level = 1) {
  currentLevel = level;
  map = new GameMap(level);
  player = new Player(map.spawn.x, map.spawn.y);
  guards = map.guardWaypoints.map((wp) => new Guard(wp));

  menuOverlay.classList.add('hidden');
  gameContainer.classList.remove('hidden');
  isRunning = true;
}

function returnToMenu() {
  isRunning = false;
  gameContainer.classList.add('hidden');
  menuOverlay.classList.remove('hidden');
  showPanel('main-menu');
}

// Menu button bindings
document.getElementById('btn-play').addEventListener('click', () => startGame(currentLevel));
document.getElementById('btn-levels').addEventListener('click', () => showPanel('levels-screen'));
document.getElementById('btn-instructions').addEventListener('click', () => showPanel('instructions-screen'));
document.getElementById('btn-settings').addEventListener('click', () => showPanel('settings-screen'));
document.getElementById('btn-credits').addEventListener('click', () => showPanel('credits-screen'));
document.getElementById('btn-menu-ingame').addEventListener('click', returnToMenu);

document.querySelectorAll('.back-btn').forEach((btn) => {
  btn.addEventListener('click', () => showPanel(btn.dataset.target));
});

document.querySelectorAll('.level-btn').forEach((btn) => {
  btn.addEventListener('click', () => startGame(Number(btn.dataset.level)));
});

const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Escape' && isRunning) {
    returnToMenu();
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

let lastTime = performance.now();
function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  if (isRunning) {
    player.update(dt, keys, map);
    for (const guard of guards) {
      guard.update(dt);
    }
    renderer.render(map, player, guards);
  }

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
