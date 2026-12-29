import { CONFIG } from './config.js';

const LEVELS = {
  1: {
    name: 'Forest Training',
    entryStyle: 'trailhead',
    exitStyle: 'oak',
    spawn: { x: 85, y: 520 },
    objective: { x: 845, y: 125 },
    extraction: { x: 785, y: 495 },
    rivers: [{ x: 440, y: 0, w: 65, h: 600 }],
    bridges: [{ x: 430, y: 270, w: 85, h: 60 }],
    walls: [
      { x: 200, y: 120, w: 45, h: 220, type: 'ruin' },
      { x: 680, y: 140, w: 45, h: 220, type: 'ruin' },
    ],
    rocks: [
      { x: 300, y: 420, r: 24 },
      { x: 600, y: 460, r: 28 },
    ],
    pathways: [
      { x: 60, y: 495, w: 260, h: 50 },
      { x: 270, y: 275, w: 590, h: 50 },
      { x: 820, y: 100, w: 50, h: 225 },
    ],
    trees: [
      { x: 90, y: 90, r: 34 },
      { x: 140, y: 260, r: 28 },
      { x: 580, y: 90, r: 32 },
      { x: 880, y: 520, r: 38 },
    ],
    bushes: [
      { x: 150, y: 420, r: 24 },
      { x: 360, y: 220, r: 24 },
      { x: 610, y: 220, r: 24 },
      { x: 780, y: 220, r: 22 },
    ],
    guards: [
      [{ x: 580, y: 160 }, { x: 580, y: 420 }],
    ],
  },
  2: {
    name: 'River Crossing',
    entryStyle: 'dock',
    exitStyle: 'iron',
    spawn: { x: 415, y: 515 },
    objective: { x: 860, y: 100 },
    extraction: { x: 890, y: 520 },
    rivers: [{ x: 0, y: 280, w: 960, h: 60 }],
    bridges: [
      { x: 220, y: 270, w: 65, h: 80 },
      { x: 720, y: 270, w: 65, h: 80 },
    ],
    gates: [{ x: 720, y: 200, w: 65, h: 18, open: false }],
    switches: [{ x: 120, y: 150, radius: 14, activated: false }],
    walls: [
      { x: 140, y: 100, w: 45, h: 140, type: 'ruin' },
      { x: 420, y: 120, w: 180, h: 40, type: 'log' },
      { x: 520, y: 400, w: 45, h: 150, type: 'ruin' },
    ],
    rocks: [
      { x: 340, y: 440, r: 26 },
      { x: 650, y: 140, r: 24 },
      { x: 820, y: 450, r: 30 },
    ],
    pathways: [
      { x: 60, y: 495, w: 200, h: 50 },
      { x: 228, y: 140, w: 50, h: 405 },
      { x: 228, y: 140, w: 550, h: 50 },
      { x: 728, y: 80, w: 50, h: 400 },
    ],
    trees: [
      { x: 80, y: 90, r: 32 },
      { x: 340, y: 70, r: 28 },
      { x: 890, y: 220, r: 30 },
      { x: 140, y: 410, r: 28 },
    ],
    bushes: [
      { x: 180, y: 390, r: 22 },
      { x: 380, y: 210, r: 22 },
      { x: 660, y: 420, r: 24 },
    ],
    guards: [
      [{ x: 250, y: 420 }, { x: 460, y: 420 }],
      [{ x: 320, y: 180 }, { x: 640, y: 180 }],
      [{ x: 750, y: 120 }, { x: 750, y: 240 }],
    ],
  },
  3: {
    name: 'Lost Treasure',
    entryStyle: 'tunnel',
    exitStyle: 'vault',
    spawn: { x: 95, y: 195 },
    objective: { x: 880, y: 300 },
    extraction: { x: 865, y: 435 },
    rivers: [
      { x: 280, y: 0, w: 55, h: 600 },
      { x: 620, y: 0, w: 55, h: 600 },
    ],
    bridges: [
      { x: 270, y: 120, w: 75, h: 55 },
      { x: 270, y: 440, w: 75, h: 55 },
      { x: 610, y: 270, w: 75, h: 60 },
    ],
    gates: [{ x: 760, y: 260, w: 20, h: 80, open: false }],
    switches: [
      { x: 470, y: 110, radius: 14, activated: false },
      { x: 470, y: 490, radius: 14, activated: false },
    ],
    collectibles: [
      { x: 180, y: 90, radius: 11, collected: false },
      { x: 535, y: 300, radius: 11, collected: false },
      { x: 840, y: 120, radius: 11, collected: false },
    ],
    walls: [
      { x: 450, y: 180, w: 45, h: 240, type: 'ruin' },
      { x: 760, y: 120, w: 40, h: 140, type: 'log' },
      { x: 760, y: 340, w: 40, h: 140, type: 'log' },
    ],
    rocks: [
      { x: 180, y: 160, r: 24 },
      { x: 180, y: 440, r: 24 },
      { x: 540, y: 110, r: 26 },
      { x: 540, y: 490, r: 26 },
    ],
    pathways: [
      { x: 60, y: 275, w: 140, h: 50 },
      { x: 160, y: 125, w: 50, h: 370 },
      { x: 160, y: 125, w: 260, h: 45 },
      { x: 370, y: 125, w: 50, h: 360 },
      { x: 520, y: 275, w: 370, h: 50 },
    ],
    trees: [
      { x: 90, y: 80, r: 32 },
      { x: 90, y: 520, r: 32 },
      { x: 890, y: 90, r: 34 },
      { x: 890, y: 510, r: 34 },
    ],
    bushes: [
      { x: 220, y: 280, r: 22 },
      { x: 400, y: 300, r: 22 },
      { x: 540, y: 230, r: 22 },
      { x: 720, y: 220, r: 22 },
    ],
    guards: [
      [{ x: 230, y: 140 }, { x: 230, y: 460 }],
      [{ x: 380, y: 120 }, { x: 380, y: 480 }],
      [{ x: 550, y: 150 }, { x: 550, y: 450 }],
      [{ x: 740, y: 200 }, { x: 740, y: 400 }],
    ],
  },
  4: {
    name: 'Locked Outpost',
    entryStyle: 'breach',
    exitStyle: 'bunker',
    spawn: { x: 530, y: 520 },
    objective: { x: 860, y: 90 },
    extraction: { x: 880, y: 295 },
    rivers: [{ x: 0, y: 360, w: 960, h: 55 }],
    bridges: [
      { x: 160, y: 350, w: 65, h: 75 },
      { x: 500, y: 350, w: 65, h: 75 },
      { x: 800, y: 350, w: 65, h: 75 },
    ],
    keys: [{ x: 460, y: 490, radius: 11, collected: false }],
    doors: [{ x: 640, y: 280, w: 45, h: 18, open: false }],
    gates: [{ x: 780, y: 150, w: 18, h: 70, open: false }],
    switches: [{ x: 260, y: 100, radius: 14, activated: false }],
    walls: [
      { x: 300, y: 120, w: 45, h: 180, type: 'ruin' },
      { x: 640, y: 80, w: 45, h: 200, type: 'ruin' },
    ],
    rocks: [
      { x: 240, y: 480, r: 28 },
      { x: 420, y: 220, r: 30 },
      { x: 540, y: 140, r: 28 },
      { x: 740, y: 220, r: 26 },
      { x: 400, y: 490, r: 26 },
    ],
    pathways: [
      { x: 60, y: 495, w: 790, h: 45 },
      { x: 168, y: 120, w: 45, h: 380 },
      { x: 168, y: 120, w: 700, h: 45 },
    ],
    trees: [
      { x: 80, y: 90, r: 34 },
      { x: 890, y: 520, r: 34 },
      { x: 600, y: 520, r: 30 },
    ],
    bushes: [
      { x: 120, y: 260, r: 22 },
      { x: 380, y: 120, r: 22 },
      { x: 580, y: 280, r: 22 },
      { x: 780, y: 140, r: 22 },
    ],
    guards: [
      [{ x: 290, y: 450 }, { x: 720, y: 450 }],
      [{ x: 220, y: 180 }, { x: 220, y: 310 }],
      [{ x: 460, y: 100 }, { x: 460, y: 300 }],
      [{ x: 720, y: 100 }, { x: 860, y: 280 }],
    ],
  },
  5: {
    name: 'Final Stealth Mission',
    entryStyle: 'rift',
    exitStyle: 'portal',
    spawn: { x: 85, y: 420 },
    objective: { x: 870, y: 300 },
    extraction: { x: 840, y: 445 },
    rivers: [
      { x: 240, y: 0, w: 50, h: 600 },
      { x: 480, y: 0, w: 50, h: 600 },
      { x: 720, y: 0, w: 50, h: 600 },
    ],
    bridges: [
      { x: 230, y: 140, w: 70, h: 55 },
      { x: 470, y: 420, w: 70, h: 55 },
      { x: 710, y: 160, w: 70, h: 55 },
    ],
    keys: [{ x: 160, y: 490, radius: 11, collected: false }],
    doors: [{ x: 360, y: 145, w: 20, h: 45, open: false }],
    switches: [
      { x: 410, y: 490, radius: 14, activated: false },
      { x: 640, y: 110, radius: 14, activated: false },
    ],
    gates: [{ x: 845, y: 240, w: 45, h: 18, open: false }],
    collectibles: [
      { x: 330, y: 90, radius: 11, collected: false },
      { x: 640, y: 520, radius: 11, collected: false },
    ],
    walls: [
      { x: 360, y: 200, w: 40, h: 200, type: 'ruin' },
      { x: 600, y: 160, w: 40, h: 220, type: 'ruin' },
    ],
    rocks: [
      { x: 160, y: 180, r: 24 },
      { x: 160, y: 420, r: 24 },
      { x: 400, y: 100, r: 24 },
      { x: 640, y: 480, r: 26 },
      { x: 840, y: 160, r: 26 },
    ],
    pathways: [
      { x: 60, y: 275, w: 120, h: 50 },
      { x: 140, y: 145, w: 45, h: 180 },
      { x: 140, y: 145, w: 200, h: 45 },
      { x: 310, y: 145, w: 45, h: 320 },
      { x: 310, y: 425, w: 280, h: 45 },
      { x: 550, y: 165, w: 45, h: 305 },
      { x: 550, y: 165, w: 330, h: 45 },
      { x: 845, y: 165, w: 45, h: 160 },
    ],
    trees: [
      { x: 80, y: 80, r: 32 },
      { x: 80, y: 520, r: 32 },
      { x: 880, y: 80, r: 32 },
      { x: 880, y: 520, r: 32 },
    ],
    bushes: [
      { x: 190, y: 260, r: 20 },
      { x: 330, y: 310, r: 20 },
      { x: 570, y: 300, r: 20 },
      { x: 800, y: 240, r: 20 },
    ],
    guards: [
      [{ x: 180, y: 120 }, { x: 180, y: 480 }],
      [{ x: 330, y: 100 }, { x: 330, y: 480 }],
      [{ x: 430, y: 120 }, { x: 430, y: 480 }],
      [{ x: 570, y: 120 }, { x: 570, y: 480 }],
      [{ x: 820, y: 120 }, { x: 820, y: 480 }],
    ],
  },
};

export class GameMap {
  constructor(levelId = 1) {
    const data = LEVELS[levelId] || LEVELS[1];
    this.levelId = Number(levelId) || 1;
    this.levelName = data.name;
    this.entryStyle = data.entryStyle || 'trailhead';
    this.exitStyle = data.exitStyle || 'oak';
    this.timeLimit = { 1: 90, 2: 120, 3: 150, 4: 160, 5: 180 }[levelId] || 120;
    this.spawn = { ...data.spawn };
    this.rivers = data.rivers;
    this.bridges = data.bridges;
    this.gates = (data.gates || []).map((g) => ({ ...g }));
    this.switches = (data.switches || []).map((s) => ({ ...s }));
    this.collectibles = (data.collectibles || []).map((c) => ({ ...c }));
    this.keys = (data.keys || []).map((k) => ({ ...k }));
    this.doors = (data.doors || []).map((d) => ({ ...d }));
    this.walls = data.walls;
    this.rocks = data.rocks;
    this.pathways = data.pathways;
    this.trees = data.trees;
    this.bushes = data.bushes;
    this.guardWaypoints = data.guards;

    this.coins = (data.coins || []).map((coin) => ({ ...coin }));
    // Generate default coin trail if a level doesn't specify custom coins
    if (this.coins.length === 0) {
      this.coins = this.pathways
        .slice(0, 4)
        .map((p, idx) => ({
          id: `L${levelId}-coin-${idx}`,
          x: Math.round(p.x + p.w / 2),
          y: Math.round(p.y + p.h / 2),
          radius: 8,
          value: 10,
          collected: false,
        }))
        .filter((coin) => !this.collidesWithWall(coin.x, coin.y, coin.radius));
    }

    this.grassPatches = [
      { x: 120, y: 180, r: 45 },
      { x: 380, y: 460, r: 55 },
      { x: 620, y: 80, r: 40 },
      { x: 790, y: 490, r: 50 },
    ];

    this.objective = { x: data.objective.x, y: data.objective.y, radius: 15, collected: false };
    this.extraction = { x: data.extraction.x, y: data.extraction.y, radius: 24 };
  }

  collidesWithWall(cx, cy, r) {
    if (cx - r < 0 || cx + r > CONFIG.CANVAS_WIDTH || cy - r < 0 || cy + r > CONFIG.CANVAS_HEIGHT) {
      return true;
    }

    // Walls / Ruins / Logs
    const hitWall = this.walls.some((w) => {
      const closestX = Math.max(w.x, Math.min(cx, w.x + w.w));
      const closestY = Math.max(w.y, Math.min(cy, w.y + w.h));
      return Math.hypot(cx - closestX, cy - closestY) < r;
    });
    if (hitWall) return true;

    // Closed Gates & Locked Doors
    const hitGate = this.gates.some((g) => {
      if (g.open) return false;
      const closestX = Math.max(g.x, Math.min(cx, g.x + g.w));
      const closestY = Math.max(g.y, Math.min(cy, g.y + g.h));
      return Math.hypot(cx - closestX, cy - closestY) < r;
    });
    if (hitGate) return true;

    const hitDoor = this.doors.some((d) => {
      if (d.open) return false;
      const closestX = Math.max(d.x, Math.min(cx, d.x + d.w));
      const closestY = Math.max(d.y, Math.min(cy, d.y + d.h));
      return Math.hypot(cx - closestX, cy - closestY) < r;
    });
    if (hitDoor) return true;

    // Rocks
    const hitRock = this.rocks.some((rock) => Math.hypot(cx - rock.x, cy - rock.y) < r + rock.r - 2);
    if (hitRock) return true;

    // Rivers (passable if on a bridge)
    const onBridge = this.bridges.some(
      (b) => cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h
    );
    if (!onBridge) {
      const inRiver = this.rivers.some(
        (rv) => cx + r * 0.5 > rv.x && cx - r * 0.5 < rv.x + rv.w && cy + r * 0.5 > rv.y && cy - r * 0.5 < rv.y + rv.h
      );
      if (inRiver) return true;
    }

    return false;
  }
}
