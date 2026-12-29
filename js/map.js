import { CONFIG } from './config.js';

export class GameMap {
  constructor() {
    this.walls = [
      { x: 200, y: 120, w: 40, h: 240 },
      { x: 420, y: 200, w: 200, h: 40 },
      { x: 700, y: 100, w: 40, h: 280 },
    ];
    this.objective = { x: 840, y: 120, radius: 14, collected: false };
    this.extraction = { x: 80, y: 520, radius: 22 };
  }

  collidesWithWall(cx, cy, r) {
    if (cx - r < 0 || cx + r > CONFIG.CANVAS_WIDTH || cy - r < 0 || cy + r > CONFIG.CANVAS_HEIGHT) {
      return true;
    }
    return this.walls.some((w) => {
      const closestX = Math.max(w.x, Math.min(cx, w.x + w.w));
      const closestY = Math.max(w.y, Math.min(cy, w.y + w.h));
      return Math.hypot(cx - closestX, cy - closestY) < r;
    });
  }
}
