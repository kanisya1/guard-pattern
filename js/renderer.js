import { CONFIG } from './config.js';
import { GUARD_STATE } from './guard.js';
import { PLAYER_STATE } from './player.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.time = 0;
  }

  render(map, player, guards, decoys = [], customization = {}, particles = [], showCones = true) {
    this.time += 0.016;
    this.customization = customization;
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

    // 2b. Rivers & Bridges
    for (const rv of map.rivers) {
      ctx.fillStyle = CONFIG.COLORS.RIVER_SHORE;
      ctx.fillRect(rv.x - 4, rv.y - 4, rv.w + 8, rv.h + 8);
      ctx.fillStyle = CONFIG.COLORS.RIVER;
      ctx.fillRect(rv.x, rv.y, rv.w, rv.h);

      // Subtle animated water ripples
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.25)';
      ctx.lineWidth = 2;
      const offset = (this.time * 25) % 40;
      for (let i = 0; i < Math.max(rv.w, rv.h); i += 40) {
        ctx.beginPath();
        if (rv.w > rv.h) {
          ctx.moveTo(rv.x + i + offset, rv.y + rv.h * 0.35);
          ctx.lineTo(rv.x + i + offset + 16, rv.y + rv.h * 0.35);
        } else {
          ctx.moveTo(rv.x + rv.w * 0.35, rv.y + i + offset);
          ctx.lineTo(rv.x + rv.w * 0.35, rv.y + i + offset + 16);
        }
        ctx.stroke();
      }
    }

    for (const b of map.bridges) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(b.x + 3, b.y + 4, b.w, b.h);
      ctx.fillStyle = CONFIG.COLORS.BRIDGE;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = CONFIG.COLORS.BRIDGE_PLANK;
      for (let px = b.x + 6; px < b.x + b.w - 4; px += 12) {
        ctx.fillRect(px, b.y + 2, 3, b.h - 4);
      }
    }

    // 2c. Gates & Switches
    for (const g of map.gates) {
      if (!g.open) {
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 2;
        ctx.strokeRect(g.x, g.y, g.w, g.h);
      }
    }

    for (const s of map.switches) {
      ctx.fillStyle = s.activated ? '#22c55e' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 2d. Locked Doors & Keys
    for (const d of map.doors) {
      if (!d.open) {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.strokeRect(d.x, d.y, d.w, d.h);
      }
    }

    for (const k of map.keys) {
      if (!k.collected) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(k.x, k.y, k.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78350f';
        ctx.fillRect(k.x - 2, k.y - 2, 4, 4);
      }
    }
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

    // 4b. Treasure Collectibles
    for (const c of map.collectibles) {
      if (!c.collected) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // 4c. Coins
    const coinScaleX = Math.max(0.35, Math.abs(Math.cos(this.time * 4)));
    for (const coin of map.coins) {
      if (!coin.collected) {
        ctx.save();
        ctx.translate(coin.x, coin.y);
        ctx.scale(coinScaleX, 1);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, 0, coin.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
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

    // 5b. Rocks
    for (const rock of map.rocks) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.arc(rock.x + 4, rock.y + 5, rock.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = CONFIG.COLORS.ROCK;
      ctx.beginPath();
      ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = CONFIG.COLORS.ROCK_HIGHLIGHT;
      ctx.beginPath();
      ctx.arc(rock.x - rock.r * 0.25, rock.y - rock.r * 0.25, rock.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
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
    // Radar Gadget: show guard patrol paths and warning indicators
    if (player.radarTimer > 0) {
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 2;
      for (const g of guards) {
        if (g.waypoints.length > 1) {
          ctx.beginPath();
          ctx.moveTo(g.waypoints[0].x, g.waypoints[0].y);
          for (let i = 1; i < g.waypoints.length; i++) {
            ctx.lineTo(g.waypoints[i].x, g.waypoints[i].y);
          }
          ctx.closePath();
          ctx.stroke();
        }
        // Directional warning line from player to guard
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.beginPath();
        ctx.moveTo(player.x, player.y);
        ctx.lineTo(g.x, g.y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      }
      ctx.restore();
    }

    for (const g of guards) {
      if (showCones) {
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
      }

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

      // State indicator (? or !)
      if (g.state === GUARD_STATE.ALERT || g.state === GUARD_STATE.SUSPICIOUS || g.state === GUARD_STATE.SEARCH) {
        ctx.fillStyle = g.state === GUARD_STATE.ALERT ? '#ef4444' : '#facc15';
        ctx.font = 'bold 15px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(g.state === GUARD_STATE.ALERT ? '!' : '?', g.x, g.y - 20);
      }
    }

    // 8. Player (Animated Human Forest Ranger)
    this.drawPlayer(ctx, player);

    // 8b. Active Decoy Sound Rings
    for (const d of decoys) {
      ctx.strokeStyle = `rgba(56, 189, 248, ${d.alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 8c. Lightweight Particles (dust & sparkles)
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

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

  drawPlayer(ctx, player) {
    const isCrouch = player.state === PLAYER_STATE.CROUCH || player.state === PLAYER_STATE.HIDE;
    const isHide = player.state === PLAYER_STATE.HIDE;
    const swing =
      player.state === PLAYER_STATE.RUN
        ? Math.sin(player.animTime) * 6
        : player.state === PLAYER_STATE.WALK
        ? Math.sin(player.animTime) * 4
        : player.state === PLAYER_STATE.CROUCH
        ? Math.sin(player.animTime) * 2
        : 0;
    const breathe = player.state === PLAYER_STATE.IDLE ? Math.sin(player.animTime) * 0.8 : 0;
    const scale = isCrouch ? 0.82 : 1;

    ctx.save();
    ctx.translate(player.x, player.y);
    if (player.invulnerableTimer > 0 && Math.floor(player.invulnerableTimer * 10) % 2 === 0) {
      ctx.globalAlpha = 0.35;
    } else if (player.invisTimer > 0) {
      ctx.globalAlpha = 0.25;
    } else if (isHide) {
      ctx.globalAlpha = 0.45;
    }

    // Active gadget auras
    if (player.speedBoostTimer > 0) {
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (player.invisTimer > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.arc(2, 3, player.radius * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(player.angle);
    ctx.scale(scale, scale);

    // Feet / Legs
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(swing, -6, 3.5, 0, Math.PI * 2);
    ctx.arc(-swing, 6, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Arms / Hands
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(-swing * 0.8 + 2, -10, 3.2, 0, Math.PI * 2);
    ctx.arc(swing * 0.8 + 2, 10, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Shoulders / Cloak (Outfit color)
    const outfitColors = {
      default: [CONFIG.COLORS.PLAYER_CLOAK, CONFIG.COLORS.PLAYER],
      crimson: ['#991b1b', '#ef4444'],
      emerald: ['#065f46', '#10b981'],
      royal: ['#581c87', '#facc15'],
    };
    const [cloakCol, hoodCol] = outfitColors[this.customization?.outfit] || outfitColors.default;

    // Accessory: Scarf
    if (this.customization?.accessory === 'scarf') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-14, -3, 12, 6);
    }

    ctx.fillStyle = cloakCol;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8 + breathe * 0.3, 11 + breathe * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Human Head / Hood
    ctx.fillStyle = hoodCol;
    ctx.beginPath();
    ctx.arc(2, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Hairstyles
    if (this.customization?.hairstyle === 'spiky') {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, -4, 3, 0, Math.PI * 2);
      ctx.arc(-2, 0, 3.2, 0, Math.PI * 2);
      ctx.arc(0, 4, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.customization?.hairstyle === 'ponytail') {
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(-7, 0, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.customization?.hairstyle === 'crown') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, -5, 4, 10);
    }

    // Face / Visor direction
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(6, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Accessories: Mask / Goggles
    if (this.customization?.accessory === 'mask') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(5.5, -2.5, 2.5, 5);
    } else if (this.customization?.accessory === 'goggles') {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(6.5, -2, 1.5, 0, Math.PI * 2);
      ctx.arc(6.5, 2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    if (isHide) {
      ctx.fillStyle = '#a7f3d0';
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIDDEN', player.x, player.y - 18);
    }
  }
}
