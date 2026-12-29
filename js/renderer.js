import { CONFIG } from './config.js';
import { GUARD_STATE } from './guard.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  render(map, player, guards) {
    const ctx = this.ctx;
    ctx.fillStyle = CONFIG.COLORS.BACKGROUND;
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

    // Draw Extraction Zone
    ctx.strokeStyle = CONFIG.COLORS.EXTRACTION;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(map.extraction.x, map.extraction.y, map.extraction.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Draw Objective
    if (!map.objective.collected) {
      ctx.fillStyle = CONFIG.COLORS.OBJECTIVE;
      ctx.beginPath();
      ctx.arc(map.objective.x, map.objective.y, map.objective.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Walls
    ctx.fillStyle = CONFIG.COLORS.WALL;
    for (const w of map.walls) {
      ctx.fillRect(w.x, w.y, w.w, w.h);
    }

    // Draw Guards & Vision Cones
    for (const g of guards) {
      ctx.fillStyle = 'rgba(234, 179, 8, 0.15)';
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.arc(
        g.x,
        g.y,
        CONFIG.GUARD_VISION_RANGE,
        g.angle - CONFIG.GUARD_VISION_ANGLE / 2,
        g.angle + CONFIG.GUARD_VISION_ANGLE / 2
      );
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle =
        g.state === GUARD_STATE.ALERT
          ? CONFIG.COLORS.GUARD_ALERT
          : g.state === GUARD_STATE.SUSPICIOUS
          ? CONFIG.COLORS.GUARD_SUSPICIOUS
          : CONFIG.COLORS.GUARD_PATROL;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Player
    ctx.fillStyle = CONFIG.COLORS.PLAYER;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
