import { CONFIG } from './config.js';
import { GUARD_STATE } from './guard.js';
import { PLAYER_STATE } from './player.js';

const BIOMES = {
  1: {
    name: 'Sunlit Meadow',
    bg: '#1b3520',
    glow: 'rgba(134, 239, 172, 0.10)',
    grass: '#264a2c',
    path: '#755c3d',
    pathBorder: '#524029',
    river: '#1d4ed8',
    shore: '#1e3a5f',
    canopyDark: '#1b4d32',
    canopyLight: '#388e5c',
    bush: '#25603c',
    bushLight: '#49a078',
    firefly: '#fef08a',
  },
  2: {
    name: 'Misty Riverbank',
    bg: '#152c2b',
    glow: 'rgba(94, 234, 212, 0.09)',
    grass: '#1e3d3a',
    path: '#6b5b47',
    pathBorder: '#473c2f',
    river: '#0369a1',
    shore: '#164e63',
    canopyDark: '#134e4a',
    canopyLight: '#2d8a7e',
    bush: '#1f5e58',
    bushLight: '#3fa396',
    firefly: '#99f6e4',
  },
  3: {
    name: 'Golden Autumn',
    bg: '#2b2416',
    glow: 'rgba(251, 191, 36, 0.10)',
    grass: '#3b301c',
    path: '#7a5938',
    pathBorder: '#523b24',
    river: '#1e40af',
    shore: '#1e3a5f',
    canopyDark: '#7c2d12',
    canopyLight: '#d97706',
    bush: '#92400e',
    bushLight: '#f59e0b',
    firefly: '#fde68a',
  },
  4: {
    name: 'Twilight Outpost',
    bg: '#171f2e',
    glow: 'rgba(96, 165, 250, 0.08)',
    grass: '#202b3f',
    path: '#574e46',
    pathBorder: '#3b3530',
    river: '#1e3a8a',
    shore: '#172554',
    canopyDark: '#1e293b',
    canopyLight: '#334155',
    bush: '#263849',
    bushLight: '#47657d',
    firefly: '#fed7aa',
  },
  5: {
    name: 'Moonlit Sanctum',
    bg: '#131d20',
    glow: 'rgba(192, 132, 252, 0.09)',
    grass: '#1c2b2f',
    path: '#4b4554',
    pathBorder: '#322d38',
    river: '#0f4c5c',
    shore: '#0a303a',
    canopyDark: '#13313b',
    canopyLight: '#285e6b',
    bush: '#1f444d',
    bushLight: '#387d8a',
    firefly: '#e9d5ff',
  },
};

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.time = 0;
    this.fireflies = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 137) % CONFIG.CANVAS_WIDTH),
      y: ((i * 89) % CONFIG.CANVAS_HEIGHT),
      speed: 8 + (i % 5) * 3,
      phase: i * 1.1,
    }));
  }

  render(map, player, guards, decoys = [], customization = {}, particles = [], showCones = true) {
    this.time += 0.016;
    this.customization = customization;
    const ctx = this.ctx;
    const biome = BIOMES[map.levelId] || BIOMES[1];

    // 1. Distinct Biome Forest Floor Background
    ctx.fillStyle = biome.bg;
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

    // Soft atmospheric radial glow
    const bgGrad = ctx.createRadialGradient(
      CONFIG.CANVAS_WIDTH * 0.5,
      CONFIG.CANVAS_HEIGHT * 0.45,
      60,
      CONFIG.CANVAS_WIDTH * 0.5,
      CONFIG.CANVAS_HEIGHT * 0.45,
      560
    );
    bgGrad.addColorStop(0, biome.glow);
    bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

    // Layered grass patches & subtle wildflowers
    ctx.fillStyle = biome.grass;
    for (const patch of map.grassPatches) {
      ctx.beginPath();
      ctx.arc(patch.x, patch.y, patch.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(patch.x + patch.r * 0.55, patch.y - patch.r * 0.2, patch.r * 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Tiny scenic wildflowers
      ctx.fillStyle = biome.firefly;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(patch.x - 10, patch.y + 8, 2, 0, Math.PI * 2);
      ctx.arc(patch.x + 16, patch.y - 6, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = biome.grass;
    }

    // 2. Dirt Pathways with stone border & pebbles
    for (const p of map.pathways) {
      ctx.fillStyle = biome.pathBorder;
      ctx.fillRect(p.x - 4, p.y - 4, p.w + 8, p.h + 8);
      ctx.fillStyle = biome.path;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Subtle stepping-stone dots
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      for (let sx = p.x + 16; sx < p.x + p.w - 10; sx += 36) {
        for (let sy = p.y + 14; sy < p.y + p.h - 10; sy += 26) {
          ctx.beginPath();
          ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 2b. Rivers with shoreline foam & animated ripples
    for (const rv of map.rivers) {
      ctx.fillStyle = biome.shore;
      ctx.fillRect(rv.x - 5, rv.y - 5, rv.w + 10, rv.h + 10);
      ctx.fillStyle = biome.river;
      ctx.fillRect(rv.x, rv.y, rv.w, rv.h);

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.32)';
      ctx.lineWidth = 2;
      const offset = (this.time * 28) % 44;
      for (let i = -44; i < Math.max(rv.w, rv.h) + 44; i += 44) {
        ctx.beginPath();
        if (rv.w > rv.h) {
          ctx.moveTo(rv.x + i + offset, rv.y + rv.h * 0.32);
          ctx.lineTo(rv.x + i + offset + 18, rv.y + rv.h * 0.32);
          ctx.moveTo(rv.x + i + offset + 12, rv.y + rv.h * 0.68);
          ctx.lineTo(rv.x + i + offset + 28, rv.y + rv.h * 0.68);
        } else {
          ctx.moveTo(rv.x + rv.w * 0.32, rv.y + i + offset);
          ctx.lineTo(rv.x + rv.w * 0.32, rv.y + i + offset + 18);
          ctx.moveTo(rv.x + rv.w * 0.68, rv.y + i + offset + 14);
          ctx.lineTo(rv.x + rv.w * 0.68, rv.y + i + offset + 30);
        }
        ctx.stroke();
      }
    }

    // Wooden Bridges with planks & side railings
    for (const b of map.bridges) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fillRect(b.x + 4, b.y + 5, b.w, b.h);
      ctx.fillStyle = CONFIG.COLORS.BRIDGE;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = CONFIG.COLORS.BRIDGE_PLANK;
      for (let px = b.x + 6; px < b.x + b.w - 4; px += 12) {
        ctx.fillRect(px, b.y + 3, 3, b.h - 6);
      }
      ctx.fillStyle = '#92623a';
      ctx.fillRect(b.x, b.y, b.w, 4);
      ctx.fillRect(b.x, b.y + b.h - 4, b.w, 4);
    }

    // 2c. Gates & Switches
    for (const g of map.gates) {
      if (!g.open) {
        ctx.fillStyle = '#450a0a';
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 2;
        ctx.strokeRect(g.x, g.y, g.w, g.h);
        // Iron bars
        ctx.fillStyle = '#fca5a5';
        if (g.w > g.h) {
          for (let bx = g.x + 8; bx < g.x + g.w - 4; bx += 12) ctx.fillRect(bx, g.y + 2, 3, g.h - 4);
        } else {
          for (let by = g.y + 8; by < g.y + g.h - 4; by += 12) ctx.fillRect(g.x + 2, by, g.w - 4, 3);
        }
      }
    }

    for (const s of map.switches) {
      ctx.fillStyle = s.activated ? 'rgba(34, 197, 94, 0.25)' : 'rgba(245, 158, 11, 0.25)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius + 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = s.activated ? '#22c55e' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 9px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.activated ? 'ON' : 'SW', s.x, s.y + 3);
    }

    // 2d. Locked Doors & Keys
    for (const d of map.doors) {
      if (!d.open) {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.strokeRect(d.x, d.y, d.w, d.h);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(d.x + d.w / 2, d.y + d.h / 2, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const k of map.keys) {
      if (!k.collected) {
        const bob = Math.sin(this.time * 4) * 2;
        ctx.save();
        ctx.translate(k.x, k.y + bob);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, k.radius + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(-4, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(0, -2, 10, 4);
        ctx.fillRect(6, 2, 2.5, 4);
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(-4, 0, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 2e. Unique Entry Point Design per level
    this.drawEntryPoint(ctx, map);

    // 3. Unique Visible & Functional Exit Door per level
    const allTreasuresDone = map.collectibles.every((c) => c.collected);
    const exitUnlocked = player.hasObjective && allTreasuresDone;
    this.drawExitDoor(ctx, map, exitUnlocked);

    // 4. Objective (Glowing Forest Relic Diamond)
    if (!map.objective.collected) {
      const glow = 1 + Math.sin(this.time * 4) * 0.16;
      ctx.fillStyle = 'rgba(192, 132, 252, 0.26)';
      ctx.beginPath();
      ctx.arc(map.objective.x, map.objective.y, map.objective.radius * 1.7 * glow, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(map.objective.x, map.objective.y + Math.sin(this.time * 3) * 2.5);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = CONFIG.COLORS.OBJECTIVE;
      ctx.fillRect(-9, -9, 18, 18);
      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.restore();
    }

    // 4b. Treasure Collectibles
    for (const c of map.collectibles) {
      if (!c.collected) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radius + 5, 0, Math.PI * 2);
        ctx.fill();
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

    // 5. Obstacles (Textured Mossy Ruins & Fallen Logs)
    for (const w of map.walls) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.fillRect(w.x + 5, w.y + 6, w.w, w.h);

      if (w.type === 'log') {
        ctx.fillStyle = CONFIG.COLORS.TREE_TRUNK;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.fillStyle = '#6b4724';
        ctx.fillRect(w.x + 4, w.y + 8, w.w - 8, 5);
        ctx.fillStyle = biome.bush;
        ctx.fillRect(w.x + 16, w.y, w.w * 0.32, 11);
      } else {
        ctx.fillStyle = '#475569';
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.5;
        for (let my = w.y + 24; my < w.y + w.h; my += 24) {
          ctx.beginPath();
          ctx.moveTo(w.x, my);
          ctx.lineTo(w.x + w.w, my);
          ctx.stroke();
        }
        ctx.fillStyle = biome.bush;
        ctx.fillRect(w.x, w.y, w.w, 12);
        ctx.fillRect(w.x, w.y + w.h - 14, w.w * 0.65, 14);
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

    // 6. Bushes (Hiding cover)
    for (const b of map.bushes) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.arc(b.x + 3, b.y + 4, b.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = biome.bush;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = biome.bushLight;
      ctx.beginPath();
      ctx.arc(b.x - 4, b.y - 4, b.r * 0.56, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Guards & Lantern Vision Cones
    if (player.radarTimer > 0) {
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      for (const g of guards) {
        if (g.waypoints.length > 1) {
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)';
          ctx.beginPath();
          ctx.moveTo(g.waypoints[0].x, g.waypoints[0].y);
          for (let i = 1; i < g.waypoints.length; i++) {
            ctx.lineTo(g.waypoints[i].x, g.waypoints[i].y);
          }
          ctx.closePath();
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.beginPath();
        ctx.moveTo(player.x, player.y);
        ctx.lineTo(g.x, g.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const g of guards) {
      if (showCones) {
        const coneGrad = ctx.createRadialGradient(g.x, g.y, 8, g.x, g.y, CONFIG.GUARD_VISION_RANGE);
        if (g.state === GUARD_STATE.ALERT) {
          coneGrad.addColorStop(0, 'rgba(239, 68, 68, 0.38)');
          coneGrad.addColorStop(1, 'rgba(239, 68, 68, 0.05)');
        } else if (g.state === GUARD_STATE.SUSPICIOUS || g.state === GUARD_STATE.SEARCH) {
          coneGrad.addColorStop(0, 'rgba(234, 179, 8, 0.35)');
          coneGrad.addColorStop(1, 'rgba(234, 179, 8, 0.05)');
        } else {
          coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
          coneGrad.addColorStop(1, 'rgba(254, 240, 138, 0.03)');
        }
        ctx.fillStyle = coneGrad;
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

      // Realistic Human Guard with distinct uniform per level/type
      this.drawHumanGuard(ctx, g, map.levelId, guards.indexOf(g));

      // Mini suspicion bar when > 0
      if (g.suspicion > 0) {
        const bw = 28;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(g.x - bw / 2, g.y - 26, bw, 4);
        ctx.fillStyle = g.state === GUARD_STATE.ALERT ? '#ef4444' : '#facc15';
        ctx.fillRect(g.x - bw / 2, g.y - 26, bw * Math.min(1, g.suspicion / 100), 4);
      }

      if (g.state === GUARD_STATE.ALERT || g.state === GUARD_STATE.SUSPICIOUS || g.state === GUARD_STATE.SEARCH) {
        ctx.fillStyle = g.state === GUARD_STATE.ALERT ? '#ef4444' : '#facc15';
        ctx.font = 'bold 15px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(g.state === GUARD_STATE.ALERT ? '!' : '?', g.x, g.y - 30);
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

    // 9. Overhead Trees (rendered above ground/characters for canopy depth with gentle wind sway)
    for (let i = 0; i < map.trees.length; i++) {
      const t = map.trees[i];
      const swayX = Math.sin(this.time * 1.1 + i * 1.7) * 1.8;
      const swayY = Math.cos(this.time * 0.9 + i * 1.3) * 1.1;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.arc(t.x + 7, t.y + 9, t.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = biome.canopyDark;
      ctx.beginPath();
      ctx.arc(t.x + swayX, t.y + swayY, t.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = biome.canopyLight;
      ctx.beginPath();
      ctx.arc(t.x - 5 + swayX * 1.2, t.y - 5 + swayY * 1.2, t.r * 0.64, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(t.x - 10 + swayX * 1.4, t.y - 10 + swayY * 1.4, t.r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 10. Ambient Fireflies / Leaves
    for (const f of this.fireflies) {
      const fx = (f.x + this.time * f.speed) % CONFIG.CANVAS_WIDTH;
      const fy = f.y + Math.sin(this.time * 1.5 + f.phase) * 10;
      const alpha = 0.25 + 0.35 * Math.sin(this.time * 3 + f.phase);
      ctx.fillStyle = biome.firefly;
      ctx.globalAlpha = Math.max(0.05, alpha);
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 11. Subtle Atmospheric Vignette
    const vig = ctx.createRadialGradient(
      CONFIG.CANVAS_WIDTH * 0.5,
      CONFIG.CANVAS_HEIGHT * 0.5,
      260,
      CONFIG.CANVAS_WIDTH * 0.5,
      CONFIG.CANVAS_HEIGHT * 0.5,
      620
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(3, 8, 5, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
  }

  drawEntryPoint(ctx, map) {
    const styles = {
      trailhead: { fill: 'rgba(134, 239, 172, 0.16)', stroke: '#4ade80', label: 'TRAILHEAD', post: '#784c27' },
      dock: { fill: 'rgba(56, 189, 248, 0.16)', stroke: '#38bdf8', label: 'RIVER DOCK', post: '#92623a' },
      tunnel: { fill: 'rgba(251, 191, 36, 0.16)', stroke: '#fbbf24', label: 'TUNNEL ENTRY', post: '#57534e' },
      breach: { fill: 'rgba(96, 165, 250, 0.16)', stroke: '#60a5fa', label: 'BREACH POINT', post: '#475569' },
      rift: { fill: 'rgba(192, 132, 252, 0.18)', stroke: '#c084fc', label: 'SANCTUM RIFT', post: '#581c87' },
    };
    const st = styles[map.entryStyle] || styles.trailhead;

    ctx.save();
    ctx.translate(map.spawn.x, map.spawn.y);

    // Base pad glow
    ctx.fillStyle = st.fill;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    // Unique structural silhouette
    if (map.entryStyle === 'dock') {
      ctx.fillStyle = st.post;
      ctx.fillRect(-18, -12, 36, 24);
      ctx.strokeStyle = '#3f2814';
      ctx.lineWidth = 1.5;
      for (let x = -12; x <= 12; x += 8) ctx.strokeRect(x - 3, -12, 6, 24);
    } else if (map.entryStyle === 'tunnel') {
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.arc(0, 0, 18, Math.PI, 0);
      ctx.lineTo(18, 12);
      ctx.lineTo(-18, 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = st.stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (map.entryStyle === 'breach') {
      ctx.strokeStyle = st.stroke;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-18, -18, 36, 36);
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(-13, -13, 26, 26);
      ctx.setLineDash([]);
    } else if (map.entryStyle === 'rift') {
      ctx.strokeStyle = st.stroke;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 20 + Math.sin(this.time * 3) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Trailhead wooden posts
      ctx.fillStyle = st.post;
      ctx.fillRect(-18, -16, 6, 32);
      ctx.fillRect(12, -16, 6, 32);
      ctx.fillRect(-18, -16, 36, 5);
    }

    ctx.fillStyle = st.stroke;
    ctx.font = 'bold 9px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(st.label, 0, 34);
    ctx.restore();
  }

  drawExitDoor(ctx, map, exitUnlocked) {
    const styles = {
      oak: { frame: '#4a3219', door: '#78350f', accent: '#4ade80', label: 'OAK EXIT' },
      iron: { frame: '#1e293b', door: '#334155', accent: '#38bdf8', label: 'IRON GATE' },
      vault: { frame: '#78350f', door: '#b45309', accent: '#facc15', label: 'VAULT EXIT' },
      bunker: { frame: '#0f172a', door: '#475569', accent: '#60a5fa', label: 'BUNKER EXIT' },
      portal: { frame: '#3b0764', door: '#581c87', accent: '#c084fc', label: 'FINAL PORTAL' },
    };
    const st = styles[map.exitStyle] || styles.oak;
    const pulse = 1 + Math.sin(this.time * 3.5) * 0.08;
    const activeCol = exitUnlocked ? '#34d399' : st.accent;

    ctx.save();
    ctx.translate(map.extraction.x, map.extraction.y);

    // Glow halo
    ctx.fillStyle = exitUnlocked ? 'rgba(52, 211, 153, 0.34)' : 'rgba(245, 158, 11, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, map.extraction.radius * 1.18 * pulse, 0, Math.PI * 2);
    ctx.fill();

    if (map.exitStyle === 'portal') {
      // Ornate circular ancient portal
      ctx.fillStyle = st.frame;
      ctx.beginPath();
      ctx.arc(0, -2, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = activeCol;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = exitUnlocked ? '#10b981' : '#2e1065';
      ctx.beginPath();
      ctx.arc(0, -2, 15 * (exitUnlocked ? pulse : 1), 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Frame
      ctx.fillStyle = st.frame;
      ctx.fillRect(-20, -24, 40, 42);
      ctx.strokeStyle = activeCol;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-20, -24, 40, 42);

      if (exitUnlocked) {
        ctx.fillStyle = '#065f46';
        ctx.fillRect(-15, -19, 30, 34);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(-8, -14, 16, 26);
      } else {
        ctx.fillStyle = st.door;
        ctx.fillRect(-15, -19, 30, 34);
        ctx.strokeStyle = 'rgba(0,0,0,0.4)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-14, -18, 13, 32);
        ctx.strokeRect(1, -18, 13, 32);
        // Lock emblem
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, -1, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Side torch sconces
    const flicker = 0.8 + Math.sin(this.time * 12) * 0.2;
    for (const tx of [-25, 25]) {
      ctx.fillStyle = exitUnlocked
        ? `rgba(52, 211, 153, ${0.38 * flicker})`
        : `rgba(251, 191, 36, ${0.32 * flicker})`;
      ctx.beginPath();
      ctx.arc(tx, -10, 7.5 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = exitUnlocked ? '#6ee7b7' : '#fde047';
      ctx.beginPath();
      ctx.arc(tx, -10, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = exitUnlocked ? '#a7f3d0' : '#fde68a';
    ctx.font = 'bold 9.5px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(exitUnlocked ? `${st.label} OPEN` : st.label, 0, 31);
    ctx.restore();
  }

  drawHumanGuard(ctx, g, levelId, idx) {
    const uniforms = [
      { jacket: '#4d6b3c', sleeve: '#3c542e', trim: '#d9f99d', hair: '#3b2416', hat: '#5c4033', skin: '#f0c49a', pants: '#27272a', boots: '#18181b' }, // Forest Ranger
      { jacket: '#23426e', sleeve: '#1b3356', trim: '#93c5fd', hair: '#1c1917', hat: '#0f172a', skin: '#dda978', pants: '#1e293b', boots: '#0f172a' }, // River Watchman
      { jacket: '#7f2424', sleeve: '#611919', trim: '#fca5a5', hair: '#2c1810', hat: '#450a0a', skin: '#c68642', pants: '#27272a', boots: '#141414' }, // Mercenary
      { jacket: '#3d4a5a', sleeve: '#2c3643', trim: '#cbd5e1', hair: '#4a3520', hat: '#1e293b', skin: '#f1c69c', pants: '#1f2937', boots: '#09090b' }, // Outpost Trooper
      { jacket: '#472a73', sleeve: '#351f57', trim: '#fde047', hair: '#111827', hat: '#1e1b4b', skin: '#e0ad7a', pants: '#18181b', boots: '#09090b' }, // Sanctum Elite
    ];
    const u = uniforms[(levelId - 1 + idx) % uniforms.length];
    const isAlert = g.state === GUARD_STATE.ALERT;
    const isWarn = g.state === GUARD_STATE.SUSPICIOUS || g.state === GUARD_STATE.SEARCH;
    const swing = g.isMoving ? Math.sin(g.animTime || 0) * (isAlert ? 6.5 : 4.2) : 0;

    ctx.save();
    ctx.translate(g.x, g.y);

    // Soft elliptical ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(2, 4, g.radius * 0.95, g.radius * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(g.angle);

    // Legs & Boots (natural stride)
    ctx.fillStyle = u.pants;
    ctx.beginPath();
    ctx.ellipse(swing * 0.85, -6, 4.5, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(-swing * 0.85, 6, 4.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = u.boots;
    ctx.beginPath();
    ctx.arc(swing + 1.5, -6, 2.7, 0, Math.PI * 2);
    ctx.arc(-swing + 1.5, 6, 2.7, 0, Math.PI * 2);
    ctx.fill();

    // Left arm & sleeve + hand
    ctx.fillStyle = u.sleeve;
    ctx.beginPath();
    ctx.ellipse(-swing * 0.55 + 1.5, -11.5, 5.2, 3.1, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = u.skin;
    ctx.beginPath();
    ctx.arc(-swing * 0.75 + 5, -11.5, 2.9, 0, Math.PI * 2);
    ctx.fill();

    // Right arm & sleeve holding flashlight/lantern forward
    ctx.fillStyle = u.sleeve;
    ctx.beginPath();
    ctx.ellipse(swing * 0.3 + 2.5, 11.2, 5.5, 3.1, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = u.skin;
    ctx.beginPath();
    ctx.arc(swing * 0.35 + 6.5, 10.8, 2.9, 0, Math.PI * 2);
    ctx.fill();

    // Flashlight body & glowing lens
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(swing * 0.35 + 6.5, 9.2, 6, 3.2);
    ctx.fillStyle = isAlert ? '#ef4444' : isWarn ? '#facc15' : '#fef08a';
    ctx.beginPath();
    ctx.arc(swing * 0.35 + 13, 10.8, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Human Torso & Shoulders (tailored uniform jacket with collar & belt)
    ctx.fillStyle = isAlert ? '#b91c1c' : u.jacket;
    ctx.beginPath();
    ctx.ellipse(-0.5, 0, 8.2, 12.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isWarn ? '#facc15' : u.trim;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Shoulder epaulettes
    ctx.fillStyle = u.trim;
    ctx.fillRect(-2.5, -10.5, 3.2, 3.6);
    ctx.fillRect(-2.5, 6.9, 3.2, 3.6);

    // Belt detail on back
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(-6.8, -6.5, 2.2, 13);

    // Ears
    ctx.fillStyle = u.skin;
    ctx.beginPath();
    ctx.arc(1.2, -6.6, 1.8, 0, Math.PI * 2);
    ctx.arc(1.2, 6.6, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Natural Human Head
    ctx.fillStyle = u.skin;
    ctx.beginPath();
    ctx.arc(2.5, 0, 6.4, 0, Math.PI * 2);
    ctx.fill();

    // Nose & Subtle Eyes
    ctx.fillStyle = u.skin;
    ctx.beginPath();
    ctx.arc(8.6, 0, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(6.5, -2.2, 1, 0, Math.PI * 2);
    ctx.arc(6.5, 2.2, 1, 0, Math.PI * 2);
    ctx.fill();

    // Hair around back & sides
    ctx.fillStyle = u.hair;
    ctx.beginPath();
    ctx.arc(0.8, 0, 6.5, Math.PI * 0.45, Math.PI * 1.55);
    ctx.fill();

    // Guard Cap / Peaked Brim
    ctx.fillStyle = u.hat;
    ctx.beginPath();
    ctx.arc(1.6, 0, 6.1, Math.PI * 0.52, Math.PI * 1.48);
    ctx.fill();
    ctx.fillRect(0.6, -5.8, 4.4, 11.6);
    ctx.fillStyle = u.trim;
    ctx.fillRect(4.5, -4.6, 2.4, 9.2);

    ctx.restore();
  }

  drawPlayer(ctx, player) {
    const isCrouch = player.state === PLAYER_STATE.CROUCH || player.state === PLAYER_STATE.HIDE;
    const isHide = player.state === PLAYER_STATE.HIDE;
    const swing =
      player.state === PLAYER_STATE.RUN
        ? Math.sin(player.animTime) * 6.5
        : player.state === PLAYER_STATE.WALK
        ? Math.sin(player.animTime) * 4.2
        : player.state === PLAYER_STATE.CROUCH
        ? Math.sin(player.animTime) * 2
        : 0;
    const breathe = player.state === PLAYER_STATE.IDLE ? Math.sin(player.animTime) * 0.7 : 0;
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

    // Soft shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(2, 3, player.radius * scale, player.radius * 1.1 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(player.angle);
    ctx.scale(scale, scale);

    // Legs & Boots
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(swing * 0.85, -5.8, 4.2, 2.9, 0, 0, Math.PI * 2);
    ctx.ellipse(-swing * 0.85, 5.8, 4.2, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(swing + 1.4, -5.8, 2.4, 0, Math.PI * 2);
    ctx.arc(-swing + 1.4, 5.8, 2.4, 0, Math.PI * 2);
    ctx.fill();

    const outfitColors = {
      default: ['#1e6091', '#38bdf8', '#2c1e14'],
      crimson: ['#991b1b', '#ef4444', '#1c1917'],
      emerald: ['#065f46', '#10b981', '#271a12'],
      royal: ['#581c87', '#facc15', '#111827'],
    };
    const [cloakCol, hoodCol, hairCol] = outfitColors[this.customization?.outfit] || outfitColors.default;

    // Sleeves & Natural Human Hands
    ctx.fillStyle = cloakCol;
    ctx.beginPath();
    ctx.ellipse(-swing * 0.5 + 1.5, -10.8, 4.8, 2.8, -0.15, 0, Math.PI * 2);
    ctx.ellipse(swing * 0.5 + 1.5, 10.8, 4.8, 2.8, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(-swing * 0.75 + 4.8, -10.8, 2.8, 0, Math.PI * 2);
    ctx.arc(swing * 0.75 + 4.8, 10.8, 2.8, 0, Math.PI * 2);
    ctx.fill();

    if (this.customization?.accessory === 'scarf') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-14, -3, 12, 6);
    }

    // Small ranger backpack on back
    ctx.fillStyle = '#4a3219';
    ctx.fillRect(-10.5, -5.5, 4.5, 11);

    // Human Shoulders / Torso Jacket
    ctx.fillStyle = cloakCol;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.8 + breathe * 0.3, 11.2 + breathe * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hoodCol;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Ears
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(1.2, -6.4, 1.7, 0, Math.PI * 2);
    ctx.arc(1.2, 6.4, 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Natural Human Head
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(2.4, 0, 6.2, 0, Math.PI * 2);
    ctx.fill();

    // Nose & Eyes
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(8.2, 0, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(6.2, -2.1, 1, 0, Math.PI * 2);
    ctx.arc(6.2, 2.1, 1, 0, Math.PI * 2);
    ctx.fill();

    // Default hair / hood or equipped shop hairstyle
    if (this.customization?.hairstyle === 'spiky') {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, -4, 3, 0, Math.PI * 2);
      ctx.arc(-2.2, 0, 3.3, 0, Math.PI * 2);
      ctx.arc(0, 4, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.customization?.hairstyle === 'ponytail') {
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(0.5, 0, 6.2, Math.PI * 0.45, Math.PI * 1.55);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-7, 0, 5.2, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.customization?.hairstyle === 'crown') {
      ctx.fillStyle = hairCol;
      ctx.beginPath();
      ctx.arc(0.5, 0, 6.2, Math.PI * 0.45, Math.PI * 1.55);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0.2, -5.2, 3.8, 10.4);
    } else {
      ctx.fillStyle = hairCol;
      ctx.beginPath();
      ctx.arc(0.4, 0, 6.3, Math.PI * 0.42, Math.PI * 1.58);
      ctx.fill();
    }

    if (this.customization?.accessory === 'mask') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(5.2, -2.8, 2.8, 5.6);
    } else if (this.customization?.accessory === 'goggles') {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(6.4, -2.1, 1.6, 0, Math.PI * 2);
      ctx.arc(6.4, 2.1, 1.6, 0, Math.PI * 2);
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
