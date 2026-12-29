import { CONFIG } from './config.js';

export class GameMap {
  constructor() {
    // Mossy stone ruins & fallen logs (solid obstacles)
    this.walls = [
      { x: 200, y: 120, w: 45, h: 220, type: 'ruin' },
      { x: 420, y: 200, w: 200, h: 40, type: 'log' },
      { x: 700, y: 100, w: 45, h: 260, type: 'ruin' },
    ];

    // Dirt pathways connecting spawn, ruins, and objective
    this.pathways = [
      { x: 60, y: 495, w: 300, h: 50 },
      { x: 310, y: 140, w: 50, h: 405 },
      { x: 310, y: 140, w: 350, h: 50 },
      { x: 610, y: 140, w: 50, h: 300 },
      { x: 610, y: 390, w: 260, h: 50 },
      { x: 820, y: 100, w: 50, h: 340 },
    ];

    // Decorative & cover trees
    this.trees = [
      { x: 90, y: 90, r: 34 },
      { x: 140, y: 260, r: 28 },
      { x: 280, y: 530, r: 32 },
      { x: 480, y: 80, r: 36 },
      { x: 540, y: 520, r: 30 },
      { x: 880, y: 520, r: 38 },
      { x: 900, y: 240, r: 28 },
    ];

    // Lush bushes (visual cover)
    this.bushes = [
      { x: 150, y: 420, r: 22 },
      { x: 270, y: 300, r: 20 },
      { x: 460, y: 320, r: 24 },
      { x: 650, y: 260, r: 22 },
      { x: 780, y: 220, r: 20 },
    ];

    // Ambient grass patches
    this.grassPatches = [
      { x: 120, y: 180, r: 45 },
      { x: 380, y: 460, r: 55 },
      { x: 620, y: 80, r: 40 },
      { x: 790, y: 490, r: 50 },
    ];

    this.objective = { x: 845, y: 125, radius: 15, collected: false };
    this.extraction = { x: 80, y: 520, radius: 24 };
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
