import { CONFIG } from './config.js';
import { GUARD_STATE } from './guard.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.time = 0;
  }

  render(map, player, guards) {
    this.time += 0.016;
    const ctx = this.ctx;

    // 1. Forest Floor Background
    ctx.fillStyle = CONFIG.COLORS.BACKGROUND;
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

    // Subtle grass patches
    ctx.fillStyle = CONFIG.COLORS.GRASS_PATCH;
    for (const patch of map.grassPatches) {
      ctx.beginPath();
      ctx.arc(patch.x, patch.y, patch.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Dirt Pathways
    for (const p of map.pathways) {
      ctx.fillStyle = CONFIG.COLORS.PATHWAY_BORDER;
      ctx.fillRect(p.x - 3, p.y - 3, p.w + 6, p.h + 6);
      ctx.fillStyle = CONFIG.COLORS.PATHWAY;
      ctx.fillRect(p.x, p.y, p.w, p.h);
    }

    // 3. Extraction Zone (Moonlit Portal)
    const pulse = 1 + Math.sin(this.time * 3) * 0.08;
    ctx.strokeStyle = CONFIG.COLORS.EXTRACTION;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(map.extraction.x, map.extraction.y, map.extraction.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(52, 211, 153, 0.15)';
    ctx.fill();

    // 4. Objective (Glowing Forest Relic)
    if (!map.objective.collected) {
      const glow = 1 + Math.sin(this.time * 4) * 0.15;
      ctx.fillStyle = 'rgba(192, 132, 252, 0.25)';
      ctx.beginPath();
      ctx.arc(map.objective.x, map.objective.y, map.objective.radius * 1.6 * glow, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = CONFIG.COLORS.OBJECTIVE;
      ctx.beginPath();
      ctx.arc(map.objective.x, map.objective.y, map.objective.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Obstacles (Mossy Ruins & Fallen Logs)
    for (const w of map.walls) {
      // Drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(w.x + 5, w.y + 6, w.w, w.h);

      if (w.type === 'log') {
        ctx.fillStyle = CONFIG.COLORS.TREE_TRUNK;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.fillStyle = CONFIG.COLORS.WALL_MOSS;
        ctx.fillRect(w.x + 12, w.y, w.w * 0.35, 10);
      } else {
        ctx.fillStyle = CONFIG.COLORS.WALL;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.fillStyle = CONFIG.COLORS.WALL_MOSS;
        ctx.fillRect(w.x, w.y, w.w, 12);
        ctx.fillRect(w.x, w.y + w.h - 14, w.w * 0.6, 14);
      }
    }

    // 6. Bushes
    for (const b of map.bushes) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.arc(b.x + 3, b.y + 4, b.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = CONFIG.COLORS.BUSH;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = CONFIG.COLORS.BUSH_HIGHLIGHT;
      ctx.beginPath();
      ctx.arc(b.x - 4, b.y - 4, b.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Guards & Lantern Vision Cones
    for (const g of guards) {
      const coneColor =
        g.state === GUARD_STATE.ALERT
          ? 'rgba(239, 68, 68, 0.22)'
          : g.state === GUARD_STATE.SUSPICIOUS
          ? 'rgba(234, 179, 8, 0.22)'
          : 'rgba(250, 204, 21, 0.14)';

      ctx.fillStyle = coneColor;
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

      // Guard shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.arc(g.x + 3, g.y + 4, g.radius, 0, Math.PI * 2);
      ctx.fill();

      // Guard body
      ctx.fillStyle =
        g.state === GUARD_STATE.ALERT
          ? CONFIG.COLORS.GUARD_ALERT
          : g.state === GUARD_STATE.SUSPICIOUS
          ? CONFIG.COLORS.GUARD_SUSPICIOUS
          : CONFIG.COLORS.GUARD_PATROL;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.radius, 0, Math.PI * 2);
      ctx.fill();

      // Guard visor/direction indicator
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(
        g.x + Math.cos(g.angle) * (g.radius * 0.45),
        g.y + Math.sin(g.angle) * (g.radius * 0.45),
        4,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // 8. Player (Hooded Forest Ranger)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.arc(player.x + 2, player.y + 3, player.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = CONFIG.COLORS.PLAYER_CLOAK;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = CONFIG.COLORS.PLAYER;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius * 0.6, 0, Math.PI * 2);
    ctx.fill();

    // 9. Trees (Rendered above ground/characters for canopy depth)
    for (const t of map.trees) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.beginPath();
      ctx.arc(t.x + 6, t.y + 8, t.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = CONFIG.COLORS.TREE_CANOPY_DARK;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = CONFIG.COLORS.TREE_CANOPY_LIGHT;
      ctx.beginPath();
      ctx.arc(t.x - 5, t.y - 5, t.r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
