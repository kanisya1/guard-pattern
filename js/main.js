import { Player } from './player.js';
import { Guard } from './guard.js';
import { GameMap } from './map.js';
import { Renderer } from './renderer.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const map = new GameMap();
const player = new Player(80, 520);
const guards = [
  new Guard([
    { x: 320, y: 120 },
    { x: 320, y: 460 },
  ]),
  new Guard([
    { x: 560, y: 420 },
    { x: 820, y: 420 },
  ]),
];
const renderer = new Renderer(ctx);

const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

let lastTime = performance.now();
function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  player.update(dt, keys, map);
  for (const guard of guards) {
    guard.update(dt);
  }
  renderer.render(map, player, guards);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
