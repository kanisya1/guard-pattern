import { CONFIG } from './config.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = CONFIG.PLAYER_RADIUS;
    this.decoys = 3;
    this.hasObjective = false;
  }

  update(dt, keys, map) {
    let dx = 0;
    let dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    const isSprinting = keys['ShiftLeft'] || keys['ShiftRight'];
    const speed = isSprinting ? CONFIG.PLAYER_SPRINT_SPEED : CONFIG.PLAYER_SPEED;

    const nextX = this.x + dx * speed * dt;
    const nextY = this.y + dy * speed * dt;

    if (!map.collidesWithWall(nextX, this.y, this.radius)) {
      this.x = nextX;
    }
    if (!map.collidesWithWall(this.x, nextY, this.radius)) {
      this.y = nextY;
    }
  }
}
