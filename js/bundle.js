(() => {
"use strict";

// --- js/config.js ---
const CONFIG = {
  CANVAS_WIDTH: 960,
  CANVAS_HEIGHT: 600,
  PLAYER_SPEED: 150,
  PLAYER_SPRINT_SPEED: 240,
  PLAYER_CROUCH_SPEED: 85,
  PLAYER_ACCEL: 14,
  PLAYER_RADIUS: 12,
  GUARD_SPEED: 100,
  GUARD_CHASE_SPEED: 175,
  GUARD_RADIUS: 14,
  GUARD_VISION_RANGE: 180,
  GUARD_VISION_ANGLE: Math.PI / 3, // 60 degrees
  COLORS: {
    BACKGROUND: '#162619',
    GRASS_PATCH: '#1e3522',
    RIVER: '#1d4ed8',
    RIVER_SHORE: '#1e3a5f',
    BRIDGE: '#784c27',
    BRIDGE_PLANK: '#5c381b',
    ROCK: '#4b5563',
    ROCK_HIGHLIGHT: '#6b7280',
    PATHWAY: '#5c4b37',
    PATHWAY_BORDER: '#463828',
    WALL: '#3b4248',
    WALL_MOSS: '#2d5a27',
    TREE_TRUNK: '#4a3219',
    TREE_CANOPY_DARK: '#1b4332',
    TREE_CANOPY_LIGHT: '#2d6a4f',
    BUSH: '#245536',
    BUSH_HIGHLIGHT: '#40916c',
    PLAYER: '#38bdf8',
    PLAYER_CLOAK: '#0284c7',
    GUARD_PATROL: '#22c55e',
    GUARD_SUSPICIOUS: '#eab308',
    GUARD_ALERT: '#ef4444',
    OBJECTIVE: '#c084fc',
    EXTRACTION: '#34d399',
  },
};

// --- js/storage.js ---
const SAVE_KEY = 'shadowProtocolSave_v1';

const DEFAULT_SAVE = {
  coins: 0,
  completedLevels: [],
  unlockedLevel: 1,
  claimedRewards: [],
  daily: { claimed: 0, lastDate: '' },
  shop: {
    owned: ['outfit:default', 'hairstyle:none', 'accessory:none'],
    equipped: { outfit: 'default', hairstyle: 'none', accessory: 'none' },
  },
  settings: {
    showCones: true,
    sfx: true,
    difficulty: '1',
  },
};

function safeParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SAVE,
        ...parsed,
        daily: { ...DEFAULT_SAVE.daily, ...(parsed.daily || {}) },
        shop: {
          owned: Array.isArray(parsed.shop?.owned) ? parsed.shop.owned : [...DEFAULT_SAVE.shop.owned],
          equipped: { ...DEFAULT_SAVE.shop.equipped, ...(parsed.shop?.equipped || {}) },
        },
        settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings || {}) },
      };
    }

    // Migrate legacy keys from earlier phases if present
    const migrated = {
      coins: Number(localStorage.getItem('shadowProtocolCoins') || 0),
      completedLevels: safeParse(localStorage.getItem('shadowProtocolCompleted'), []),
      unlockedLevel: Math.max(1, Number(localStorage.getItem('shadowProtocolUnlockedLevel') || 1)),
      claimedRewards: safeParse(localStorage.getItem('shadowProtocolClaimedRewards'), []),
      daily: safeParse(localStorage.getItem('shadowProtocolDaily'), { ...DEFAULT_SAVE.daily }),
      shop: safeParse(localStorage.getItem('shadowProtocolShop'), {
        owned: [...DEFAULT_SAVE.shop.owned],
        equipped: { ...DEFAULT_SAVE.shop.equipped },
      }),
      settings: { ...DEFAULT_SAVE.settings },
    };
    saveGame(migrated);
    return migrated;
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

function saveGame(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function resetSave() {
  const fresh = structuredClone(DEFAULT_SAVE);
  saveGame(fresh);
  return fresh;
}

// --- js/audio.js ---
class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq, duration, type = 'sine', volume = 0.08, endFreq = null) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playStep(isSprinting = false) {
    this.tone(isSprinting ? 130 : 95, 0.06, 'triangle', isSprinting ? 0.05 : 0.025, 45);
  }

  playCoin() {
    this.tone(880, 0.08, 'sine', 0.08);
    setTimeout(() => this.tone(1320, 0.12, 'sine', 0.07), 55);
  }

  playPickup() {
    this.tone(523, 0.09, 'triangle', 0.08);
    setTimeout(() => this.tone(659, 0.09, 'triangle', 0.08), 70);
    setTimeout(() => this.tone(784, 0.14, 'triangle', 0.08), 140);
  }

  playDecoy() {
    this.tone(620, 0.12, 'sine', 0.07, 260);
  }

  playAlert() {
    this.tone(440, 0.14, 'sawtooth', 0.07, 660);
  }

  playHit() {
    this.tone(180, 0.2, 'sawtooth', 0.09, 55);
  }

  playVictory() {
    this.tone(523, 0.12, 'triangle', 0.09);
    setTimeout(() => this.tone(659, 0.12, 'triangle', 0.09), 110);
    setTimeout(() => this.tone(1046, 0.28, 'triangle', 0.1), 220);
  }

  playGameOver() {
    this.tone(330, 0.2, 'sawtooth', 0.07, 220);
    setTimeout(() => this.tone(196, 0.35, 'sawtooth', 0.07, 130), 180);
  }
}

const sound = new SoundManager();

// --- js/player.js ---
const PLAYER_STATE = {
  IDLE: 'IDLE',
  WALK: 'WALK',
  RUN: 'RUN',
  CROUCH: 'CROUCH',
  HIDE: 'HIDE',
};

class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.radius = CONFIG.PLAYER_RADIUS;
    this.decoys = 3;
    this.lives = 3;
    this.maxLives = 3;
    this.invulnerableTimer = 0;
    this.gadgets = { invis: 2, boost: 2, radar: 2 };
    this.invisTimer = 0;
    this.speedBoostTimer = 0;
    this.radarTimer = 0;
    this.hasObjective = false;
    this.state = PLAYER_STATE.IDLE;
    this.animTime = 0;
    this.isHiding = false;
  }

  respawn(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.isHiding = false;
    this.state = PLAYER_STATE.IDLE;
    this.invulnerableTimer = 2.0;
  }

  update(dt, keys, map) {
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
    }
    if (this.invisTimer > 0) this.invisTimer = Math.max(0, this.invisTimer - dt);
    if (this.speedBoostTimer > 0) this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
    if (this.radarTimer > 0) this.radarTimer = Math.max(0, this.radarTimer - dt);
    let dx = 0;
    let dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;

    const isMovingInput = dx !== 0 || dy !== 0;
    if (isMovingInput) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    const isCrouching = keys['KeyC'] || keys['ControlLeft'] || keys['ControlRight'];
    const isSprinting = !isCrouching && (keys['ShiftLeft'] || keys['ShiftRight']);

    const baseSpeed = isCrouching
      ? CONFIG.PLAYER_CROUCH_SPEED
      : isSprinting
      ? CONFIG.PLAYER_SPRINT_SPEED
      : CONFIG.PLAYER_SPEED;
    const targetSpeed = this.speedBoostTimer > 0 ? baseSpeed * 1.45 : baseSpeed;

    // Smooth acceleration / deceleration
    const targetVx = dx * targetSpeed;
    const targetVy = dy * targetSpeed;
    const blend = Math.min(1, CONFIG.PLAYER_ACCEL * dt);
    this.vx += (targetVx - this.vx) * blend;
    this.vy += (targetVy - this.vy) * blend;

    const nextX = this.x + this.vx * dt;
    const nextY = this.y + this.vy * dt;

    if (!map.collidesWithWall(nextX, this.y, this.radius)) {
      this.x = nextX;
    } else {
      this.vx = 0;
    }
    if (!map.collidesWithWall(this.x, nextY, this.radius)) {
      this.y = nextY;
    } else {
      this.vy = 0;
    }

    const currentSpeed = Math.hypot(this.vx, this.vy);

    // Smooth rotation toward movement direction
    if (currentSpeed > 10) {
      const targetAngle = Math.atan2(this.vy, this.vx);
      let diff = targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * Math.min(1, 12 * dt);
    }

    // Check if inside a bush or under a tree canopy for hiding
    const inBush = map.bushes.some((b) => Math.hypot(this.x - b.x, this.y - b.y) < b.r + 4);
    const inTree = map.trees.some((t) => Math.hypot(this.x - t.x, this.y - t.y) < t.r);
    this.isHiding = (inBush || inTree) && (isCrouching || currentSpeed < 15);

    // Determine animation state
    if (this.isHiding) {
      this.state = PLAYER_STATE.HIDE;
    } else if (isCrouching) {
      this.state = PLAYER_STATE.CROUCH;
    } else if (currentSpeed > CONFIG.PLAYER_SPEED + 25) {
      this.state = PLAYER_STATE.RUN;
    } else if (currentSpeed > 15) {
      this.state = PLAYER_STATE.WALK;
    } else {
      this.state = PLAYER_STATE.IDLE;
    }

    // Advance animation timer
    const animRate =
      this.state === PLAYER_STATE.RUN
        ? 14
        : this.state === PLAYER_STATE.WALK
        ? 9
        : this.state === PLAYER_STATE.CROUCH && currentSpeed > 10
        ? 6
        : 2.5;
    this.animTime += dt * animRate;
  }
}

// --- js/guard.js ---
const GUARD_STATE = {
  PATROL: 'PATROL',
  SUSPICIOUS: 'SUSPICIOUS',
  ALERT: 'ALERT',
  SEARCH: 'SEARCH',
};

class Guard {
  constructor(waypoints) {
    this.waypoints = waypoints;
    this.currentWaypoint = 0;
    this.x = waypoints[0].x;
    this.y = waypoints[0].y;
    this.radius = CONFIG.GUARD_RADIUS;
    this.angle = 0;
    this.state = GUARD_STATE.PATROL;
    this.suspicion = 0;
    this.targetX = this.x;
    this.targetY = this.y;
    this.searchTimer = 0;
    this.animTime = 0;
    this.isMoving = false;
  }

  canSeePlayer(player, map) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);

    // Invisible players (gadget) or hidden players in bushes/trees cannot be spotted
    if (player.invisTimer > 0) return false;
    if (player.isHiding) {
      if (this.state === GUARD_STATE.ALERT && dist < 24) return true;
      return false;
    }

    if (dist > CONFIG.GUARD_VISION_RANGE) return false;

    const angleToPlayer = Math.atan2(dy, dx);
    let diff = angleToPlayer - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > CONFIG.GUARD_VISION_ANGLE / 2) return false;

    // Raycast against walls for Line of Sight
    const steps = Math.ceil(dist / 12);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const rx = this.x + dx * t;
      const ry = this.y + dy * t;
      if (map.collidesWithWall(rx, ry, 2)) return false;
    }
    return true;
  }

  hearStimulus(x, y, radius) {
    if (this.state === GUARD_STATE.ALERT) return;
    if (Math.hypot(x - this.x, y - this.y) <= radius) {
      this.targetX = x;
      this.targetY = y;
      this.state = GUARD_STATE.SUSPICIOUS;
      this.searchTimer = 3.5;
    }
  }

  moveToward(tx, ty, speed, dt, map) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return true;

    this.angle = Math.atan2(dy, dx);
    const nx = this.x + (dx / dist) * speed * dt;
    const ny = this.y + (dy / dist) * speed * dt;

    if (!map.collidesWithWall(nx, this.y, this.radius)) this.x = nx;
    if (!map.collidesWithWall(this.x, ny, this.radius)) this.y = ny;
    return false;
  }

  update(dt, player, map, speedMult = 1) {
    const seesPlayer = this.canSeePlayer(player, map);

    if (seesPlayer) {
      this.targetX = player.x;
      this.targetY = player.y;
      this.suspicion = Math.min(100, this.suspicion + 140 * dt);
      if (this.suspicion >= 100) {
        this.state = GUARD_STATE.ALERT;
        this.searchTimer = 4.0;
      } else if (this.state === GUARD_STATE.PATROL) {
        this.state = GUARD_STATE.SUSPICIOUS;
      }
    } else {
      this.suspicion = Math.max(0, this.suspicion - 35 * dt);
    }

    this.isMoving = false;
    if (this.state === GUARD_STATE.ALERT) {
      const arrived = this.moveToward(this.targetX, this.targetY, CONFIG.GUARD_CHASE_SPEED * speedMult, dt, map);
      this.isMoving = !arrived;
      this.animTime += dt * (this.isMoving ? 13 : 2);
      if (!seesPlayer) {
        this.searchTimer -= dt;
        if (this.searchTimer <= 0) {
          this.state = GUARD_STATE.SEARCH;
          this.searchTimer = 3.0;
        }
      }
    } else if (this.state === GUARD_STATE.SUSPICIOUS || this.state === GUARD_STATE.SEARCH) {
      const arrived = this.moveToward(this.targetX, this.targetY, CONFIG.GUARD_SPEED * speedMult, dt, map);
      this.isMoving = !arrived;
      this.animTime += dt * (this.isMoving ? 8 : 2.5);
      if (arrived) {
        this.angle += Math.sin(this.searchTimer * 4) * 2.5 * dt;
      }
      this.searchTimer -= dt;
      if (this.searchTimer <= 0) {
        this.state = GUARD_STATE.PATROL;
      }
    } else if (this.state === GUARD_STATE.PATROL && this.waypoints.length > 1) {
      const wp = this.waypoints[this.currentWaypoint];
      const arrived = this.moveToward(wp.x, wp.y, CONFIG.GUARD_SPEED * speedMult, dt, map);
      this.isMoving = !arrived;
      this.animTime += dt * 7;
      if (arrived) {
        this.currentWaypoint = (this.currentWaypoint + 1) % this.waypoints.length;
      }
    }
  }
}

// --- js/map.js ---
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

class GameMap {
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

// --- js/renderer.js ---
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

class Renderer {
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

// --- js/main.js ---
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const menuOverlay = document.getElementById('menu-overlay');
const gameContainer = document.getElementById('game-container');
const panels = document.querySelectorAll('.menu-panel');

const objectiveStatusEl = document.getElementById('objective-status');
const alertStatusEl = document.getElementById('alert-status');
const alertMeterFillEl = document.getElementById('alert-meter-fill');
const decoyCountEl = document.getElementById('decoy-count');
const livesDisplayEl = document.getElementById('lives-display');
const coinCountEl = document.getElementById('coin-count');
const timerDisplayEl = document.getElementById('timer-display');

// Unified persistent save state (survives browser refresh)
let saveData = loadSave();
let totalCoins = saveData.coins;
const claimedRewards = new Set(saveData.claimedRewards);

function persistAll() {
  saveData.coins = totalCoins;
  saveData.claimedRewards = [...claimedRewards];
  saveData.completedLevels = [...completedLevels];
  saveData.unlockedLevel = unlockedLevel;
  saveData.daily = dailyState;
  saveData.shop = shopState;
  saveGame(saveData);
}

function awardCoinsOnce(rewardId, amount) {
  if (claimedRewards.has(rewardId)) return false;
  claimedRewards.add(rewardId);
  totalCoins += amount;
  persistAll();
  coinCountEl.textContent = totalCoins;
  return true;
}

coinCountEl.textContent = totalCoins;

// --- Daily Rewards & Character Shop ---
const DAILY_REWARDS = [
  { day: 1, coins: 50, label: '50 Coins' },
  { day: 2, coins: 75, label: '75 Coins' },
  { day: 3, coins: 100, label: '100 Coins' },
  { day: 4, coins: 125, label: '125 Coins' },
  { day: 5, coins: 150, label: '150 Coins' },
  { day: 6, coins: 200, label: '200 Coins' },
  { day: 7, coins: 500, bonusOutfit: 'royal', label: 'SPECIAL: 500 Coins + Royal Outfit!' },
];

const SHOP_ITEMS = [
  { id: 'default', type: 'outfit', name: 'Ranger Cloak', price: 0, color: '#0284c7' },
  { id: 'crimson', type: 'outfit', name: 'Crimson Cloak', price: 100, color: '#991b1b' },
  { id: 'emerald', type: 'outfit', name: 'Emerald Cloak', price: 150, color: '#065f46' },
  { id: 'royal', type: 'outfit', name: 'Royal Shadow', price: 300, color: '#581c87' },
  { id: 'none', type: 'hairstyle', name: 'Default Hood', price: 0, color: '#38bdf8' },
  { id: 'spiky', type: 'hairstyle', name: 'Spiky Hair', price: 80, color: '#0f172a' },
  { id: 'ponytail', type: 'hairstyle', name: 'Ponytail', price: 90, color: '#78350f' },
  { id: 'crown', type: 'hairstyle', name: 'Gold Crown', price: 220, color: '#facc15' },
  { id: 'none', type: 'accessory', name: 'No Accessory', price: 0, color: '#475569' },
  { id: 'mask', type: 'accessory', name: 'Stealth Mask', price: 70, color: '#0f172a' },
  { id: 'goggles', type: 'accessory', name: 'Night Goggles', price: 120, color: '#38bdf8' },
  { id: 'scarf', type: 'accessory', name: 'Golden Scarf', price: 140, color: '#facc15' },
];

const dailyState = saveData.daily;
const shopState = saveData.shop;
let unlockedLevel = saveData.unlockedLevel;
const completedLevels = new Set(saveData.completedLevels);

// Restore saved settings
const settingConesEl = document.getElementById('setting-cones');
const settingSfxEl = document.getElementById('setting-sfx');
const settingDifficultyEl = document.getElementById('setting-difficulty');
settingConesEl.checked = saveData.settings.showCones;
settingSfxEl.checked = saveData.settings.sfx;
settingDifficultyEl.value = saveData.settings.difficulty;
sound.enabled = saveData.settings.sfx;

[settingConesEl, settingSfxEl, settingDifficultyEl].forEach((el) => {
  el.addEventListener('change', () => {
    saveData.settings.showCones = settingConesEl.checked;
    saveData.settings.sfx = settingSfxEl.checked;
    saveData.settings.difficulty = settingDifficultyEl.value;
    sound.enabled = settingSfxEl.checked;
    persistAll();
  });
});

document.getElementById('btn-reset-save').addEventListener('click', () => {
  if (!confirm('Reset all saved coins, unlocked levels, rewards, and purchases?')) return;
  saveData = resetSave();
  totalCoins = 0;
  claimedRewards.clear();
  completedLevels.clear();
  unlockedLevel = 1;
  dailyState.claimed = 0;
  dailyState.lastDate = '';
  shopState.owned = [...saveData.shop.owned];
  shopState.equipped = { ...saveData.shop.equipped };
  coinCountEl.textContent = 0;
  updateLevelButtons();
});

function updateLevelButtons() {
  document.querySelectorAll('.level-btn').forEach((btn) => {
    const lvl = Number(btn.dataset.level);
    const baseText = btn.textContent.replace(/^🔒\s*/, '').replace(/\s*✓$/, '');
    const unlocked = lvl <= unlockedLevel;
    const done = completedLevels.has(lvl);
    btn.disabled = !unlocked;
    btn.textContent = `${unlocked ? '' : '🔒 '}${baseText}${done ? ' ✓' : ''}`;
  });
}

function renderDashboard() {
  const doneCount = completedLevels.size;
  document.getElementById('dash-progress').textContent = `${doneCount} / 5 Levels`;
  document.getElementById('dash-progress-bar').style.width = `${(doneCount / 5) * 100}%`;
  document.getElementById('dash-coins').textContent = totalCoins;
  document.getElementById('dash-unlocked').textContent = `${Math.min(5, unlockedLevel)} / 5`;
  document.getElementById('dash-daily').textContent = `${dailyState.claimed} / 7 Claimed`;

  const findName = (type, id) => (SHOP_ITEMS.find((i) => i.type === type && i.id === id) || { name: id }).name;
  document.getElementById('dash-gear').textContent = [
    findName('outfit', shopState.equipped.outfit),
    findName('hairstyle', shopState.equipped.hairstyle),
    findName('accessory', shopState.equipped.accessory),
  ].join(' · ');

  document.getElementById('dash-levels-list').textContent = [1, 2, 3, 4, 5]
    .map((l) => `L${l}: ${completedLevels.has(l) ? 'Completed' : l <= unlockedLevel ? 'Unlocked' : 'Locked'}`)
    .join(' | ');
}

updateLevelButtons();

function saveDaily() {
  persistAll();
}

function saveShop() {
  persistAll();
}

function renderDailyRewards() {
  const grid = document.getElementById('daily-grid');
  const status = document.getElementById('daily-status');
  const today = new Date().toISOString().slice(0, 10);
  const canClaimToday = dailyState.claimed < 7 && dailyState.lastDate !== today;

  status.textContent =
    dailyState.claimed >= 7
      ? 'All 7 daily rewards claimed!'
      : canClaimToday
      ? `Day ${dailyState.claimed + 1} reward ready to claim!`
      : 'Come back tomorrow for your next reward!';

  grid.innerHTML = '';
  DAILY_REWARDS.forEach((r) => {
    const isClaimed = r.day <= dailyState.claimed;
    const isNext = r.day === dailyState.claimed + 1 && canClaimToday;
    const card = document.createElement('div');
    card.className = `daily-card${r.day === 7 ? ' special' : ''}${isClaimed ? ' claimed' : ''}`;
    card.innerHTML = `<strong>Day ${r.day}</strong><span>${r.label}</span>`;
    const btn = document.createElement('button');
    btn.className = `hud-btn${isNext ? ' primary' : ''}`;
    btn.textContent = isClaimed ? 'Claimed' : isNext ? 'Claim' : 'Locked';
    btn.disabled = !isNext;
    if (isNext) {
      btn.addEventListener('click', () => {
        dailyState.claimed = r.day;
        dailyState.lastDate = today;
        awardCoinsOnce(`daily-day-${r.day}`, r.coins);
        if (r.bonusOutfit && !shopState.owned.includes(`outfit:${r.bonusOutfit}`)) {
          shopState.owned.push(`outfit:${r.bonusOutfit}`);
          saveShop();
        }
        saveDaily();
        renderDailyRewards();
      });
    }
    card.appendChild(btn);
    grid.appendChild(card);
  });
}

function renderShop() {
  document.getElementById('shop-coins').textContent = totalCoins;
  const grid = document.getElementById('shop-grid');
  grid.innerHTML = '';

  SHOP_ITEMS.forEach((item) => {
    const key = `${item.type}:${item.id}`;
    const owned = shopState.owned.includes(key);
    const equipped = shopState.equipped[item.type] === item.id;

    const card = document.createElement('div');
    card.className = 'shop-item';
    card.innerHTML = `<div class="shop-swatch" style="background:${item.color}"></div>
      <strong>${item.name}</strong>
      <span style="color:#94a3b8;text-transform:capitalize">${item.type}</span>`;

    const btn = document.createElement('button');
    btn.className = 'hud-btn';
    if (equipped) {
      btn.textContent = 'Equipped';
      btn.disabled = true;
    } else if (owned) {
      btn.textContent = 'Equip';
      btn.addEventListener('click', () => {
        shopState.equipped[item.type] = item.id;
        saveShop();
        renderShop();
      });
    } else {
      btn.textContent = `Buy (${item.price})`;
      btn.disabled = totalCoins < item.price;
      btn.addEventListener('click', () => {
        if (totalCoins < item.price) return;
        totalCoins -= item.price;
        coinCountEl.textContent = totalCoins;
        shopState.owned.push(key);
        shopState.equipped[item.type] = item.id;
        persistAll();
        renderShop();
      });
    }
    card.appendChild(btn);
    grid.appendChild(card);
  });
}
const statusOverlay = document.getElementById('status-overlay');
const statusTitleEl = document.getElementById('status-title');
const statusMessageEl = document.getElementById('status-message');
const btnStatusResume = document.getElementById('btn-status-resume');
const btnStatusNext = document.getElementById('btn-status-next');

function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const rem = String(s % 60).padStart(2, '0');
  return `${mins}:${rem}`;
}

function updateTimerHUD() {
  timerDisplayEl.textContent = formatTime(timeRemaining);
  timerDisplayEl.classList.toggle('warning', timeRemaining <= 30 && timeRemaining > 15);
  timerDisplayEl.classList.toggle('danger', timeRemaining <= 15);
}

function showStatusOverlay(mode, message = '') {
  isPaused = mode === 'paused';
  isRunning = false;
  isEnded = mode === 'gameover' || mode === 'victory';

  statusTitleEl.textContent =
    mode === 'paused' ? 'PAUSED' : mode === 'victory' ? 'MISSION COMPLETE!' : 'GAME OVER';
  statusTitleEl.style.color =
    mode === 'victory' ? '#34d399' : mode === 'gameover' ? '#ef4444' : '#facc15';
  statusMessageEl.textContent = message;

  btnStatusResume.classList.toggle('hidden', mode !== 'paused');
  btnStatusNext.classList.toggle('hidden', mode !== 'victory' || currentLevel >= 5);
  statusOverlay.classList.remove('hidden');
}

function togglePause() {
  if (isEnded || !gameContainer || gameContainer.classList.contains('hidden')) return;
  if (isPaused) {
    isPaused = false;
    isRunning = true;
    statusOverlay.classList.add('hidden');
    lastTime = performance.now();
  } else if (isRunning) {
    showStatusOverlay('paused', `Level ${currentLevel}: ${map.levelName}`);
  }
}

function updateLivesHUD() {
  const full = '❤️'.repeat(Math.max(0, player.lives));
  const empty = '🖤'.repeat(Math.max(0, player.maxLives - player.lives));
  livesDisplayEl.textContent = full + empty;
}

let isRunning = false;
let isPaused = false;
let isEnded = false;
let timeRemaining = 90;
let currentLevel = 1;
let map = new GameMap();
let player = new Player(80, 520);
let guards = [];
let decoys = [];
let particles = [];
let stepTimer = 0;
let wasInAlert = false;
const renderer = new Renderer(ctx);

function spawnBurst(x, y, color, count = 8) {
  if (particles.length > 60) return;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 35 + Math.random() * 65;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2.5 + Math.random() * 2,
      alpha: 0.9,
      color,
    });
  }
}

function showPanel(panelId) {
  panels.forEach((p) => p.classList.add('hidden'));
  document.getElementById(panelId).classList.remove('hidden');
}

function startGame(level = 1) {
  currentLevel = level;
  map = new GameMap(level);
  player = new Player(map.spawn.x, map.spawn.y);
  guards = map.guardWaypoints.map((wp) => new Guard(wp));
  decoys = [];
  particles = [];
  wasInAlert = false;
  timeRemaining = map.timeLimit;
  isPaused = false;
  isEnded = false;
  statusOverlay.classList.add('hidden');

  objectiveStatusEl.textContent =
    level === 1
      ? 'Training: Move (WASD), Hide in Bush (C), Collect Relic!'
      : `${map.levelName}: Collect Forest Relic`;
  alertStatusEl.textContent = 'UNDETECTED';
  alertMeterFillEl.style.width = '0%';
  decoyCountEl.textContent = player.decoys;
  updateGadgetHUD();
  updateLivesHUD();
  updateTimerHUD();

  menuOverlay.classList.add('hidden');
  gameContainer.classList.remove('hidden');
  isRunning = true;
  lastTime = performance.now();
}

function updateGadgetHUD() {
  document.getElementById('count-invis').textContent = player.gadgets.invis;
  document.getElementById('count-boost').textContent = player.gadgets.boost;
  document.getElementById('count-radar').textContent = player.gadgets.radar;
}

function useGadget(type) {
  if (!isRunning || player.gadgets[type] <= 0) return;
  player.gadgets[type] -= 1;
  if (type === 'invis') {
    player.invisTimer = 5.0;
    objectiveStatusEl.textContent = 'Invisibility Cloak active (5s)!';
  } else if (type === 'boost') {
    player.speedBoostTimer = 5.0;
    objectiveStatusEl.textContent = 'Speed Boost active (5s, silent sprint)!';
  } else if (type === 'radar') {
    player.radarTimer = 8.0;
    objectiveStatusEl.textContent = 'Guard Radar active (8s)!';
  }
  updateGadgetHUD();
}

function throwDecoy() {
  if (!isRunning || player.decoys <= 0) return;
  player.decoys -= 1;
  decoyCountEl.textContent = player.decoys;
  const dist = 60;
  const dx = player.x + Math.cos(player.angle) * dist;
  const dy = player.y + Math.sin(player.angle) * dist;
  decoys.push({ x: dx, y: dy, radius: 10, maxRadius: 120, alpha: 0.9 });
  sound.playDecoy();
  for (const guard of guards) {
    guard.hearStimulus(dx, dy, 170);
  }
}

function returnToMenu() {
  isRunning = false;
  isPaused = false;
  isEnded = false;
  statusOverlay.classList.add('hidden');
  gameContainer.classList.add('hidden');
  menuOverlay.classList.remove('hidden');
  showPanel('main-menu');
}

// Menu button bindings
document.getElementById('btn-play').addEventListener('click', () => startGame(currentLevel));
document.getElementById('btn-dashboard').addEventListener('click', () => {
  renderDashboard();
  showPanel('dashboard-screen');
});
document.getElementById('btn-levels').addEventListener('click', () => {
  updateLevelButtons();
  showPanel('levels-screen');
});
document.getElementById('dash-btn-daily').addEventListener('click', () => {
  renderDailyRewards();
  showPanel('daily-screen');
});
document.getElementById('dash-btn-shop').addEventListener('click', () => {
  renderShop();
  showPanel('shop-screen');
});
document.getElementById('dash-btn-levels').addEventListener('click', () => {
  updateLevelButtons();
  showPanel('levels-screen');
});
document.getElementById('btn-daily').addEventListener('click', () => {
  renderDailyRewards();
  showPanel('daily-screen');
});
document.getElementById('btn-shop').addEventListener('click', () => {
  renderShop();
  showPanel('shop-screen');
});
document.getElementById('btn-instructions').addEventListener('click', () => showPanel('instructions-screen'));
document.getElementById('btn-settings').addEventListener('click', () => showPanel('settings-screen'));
document.getElementById('btn-credits').addEventListener('click', () => showPanel('credits-screen'));
document.getElementById('btn-menu-ingame').addEventListener('click', returnToMenu);
document.getElementById('btn-pause-ingame').addEventListener('click', togglePause);
document.getElementById('btn-restart-ingame').addEventListener('click', () => startGame(currentLevel));
document.getElementById('btn-status-resume').addEventListener('click', togglePause);
document.getElementById('btn-status-next').addEventListener('click', () => startGame(Math.min(5, currentLevel + 1)));
document.getElementById('btn-status-restart').addEventListener('click', () => startGame(currentLevel));
document.getElementById('btn-status-menu').addEventListener('click', returnToMenu);

document.querySelectorAll('.back-btn').forEach((btn) => {
  btn.addEventListener('click', () => showPanel(btn.dataset.target));
});

document.querySelectorAll('.level-btn').forEach((btn) => {
  btn.addEventListener('click', () => startGame(Number(btn.dataset.level)));
});

const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if ((e.code === 'Escape' || e.code === 'KeyP') && !gameContainer.classList.contains('hidden') && !isEnded) {
    togglePause();
  } else if (e.code === 'KeyE' && isRunning) {
    throwDecoy();
  } else if (e.code === 'Digit1' && isRunning) {
    useGadget('invis');
  } else if (e.code === 'Digit2' && isRunning) {
    useGadget('boost');
  } else if (e.code === 'Digit3' && isRunning) {
    useGadget('radar');
  } else if (e.code === 'KeyR' && !gameContainer.classList.contains('hidden')) {
    startGame(currentLevel);
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Mobile Touch & Pointer Controls
document.querySelectorAll('.touch-btn[data-key]').forEach((btn) => {
  const key = btn.dataset.key;
  const press = (e) => {
    e.preventDefault();
    keys[key] = true;
    btn.classList.add('active');
  };
  const release = (e) => {
    e.preventDefault();
    keys[key] = false;
    btn.classList.remove('active');
  };
  btn.addEventListener('touchstart', press, { passive: false });
  btn.addEventListener('touchend', release, { passive: false });
  btn.addEventListener('touchcancel', release, { passive: false });
  btn.addEventListener('mousedown', press);
  btn.addEventListener('mouseup', release);
  btn.addEventListener('mouseleave', release);
});

document.getElementById('touch-decoy').addEventListener('click', throwDecoy);
document.getElementById('btn-gadget-invis').addEventListener('click', () => useGadget('invis'));
document.getElementById('btn-gadget-boost').addEventListener('click', () => useGadget('boost'));
document.getElementById('btn-gadget-radar').addEventListener('click', () => useGadget('radar'));

let lastTime = performance.now();
// Render an initial frame immediately so canvas is never blank
renderer.render(map, player, map.guardWaypoints.map((wp) => new Guard(wp)), [], shopState.equipped, [], settingConesEl.checked);

function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  if (isRunning) {
    // Countdown timer
    timeRemaining -= dt;
    updateTimerHUD();
    if (timeRemaining <= 0) {
      timeRemaining = 0;
      updateTimerHUD();
      showStatusOverlay('gameover', "Time's up! You ran out of time.");
      requestAnimationFrame(gameLoop);
      return;
    }

    player.update(dt, keys, map);

    // Footstep sound & sprint dust particles
    if (player.state === PLAYER_STATE.WALK || player.state === PLAYER_STATE.RUN) {
      stepTimer -= dt;
      if (stepTimer <= 0) {
        const sprinting = player.state === PLAYER_STATE.RUN;
        sound.playStep(sprinting);
        stepTimer = sprinting ? 0.22 : 0.36;
        if (sprinting) spawnBurst(player.x, player.y, 'rgba(214, 198, 173, 0.7)', 3);
      }
    }

    const speedMult = Number(document.getElementById('setting-difficulty').value) || 1;
    let highestState = GUARD_STATE.PATROL;

    for (const guard of guards) {
      if (player.state === PLAYER_STATE.RUN && player.speedBoostTimer <= 0) {
        guard.hearStimulus(player.x, player.y, 120);
      }
      guard.update(dt, player, map, speedMult);

      if (guard.state === GUARD_STATE.ALERT) {
        highestState = GUARD_STATE.ALERT;
        if (
          player.invulnerableTimer <= 0 &&
          Math.hypot(guard.x - player.x, guard.y - player.y) < guard.radius + player.radius
        ) {
          player.lives -= 1;
          sound.playHit();
          spawnBurst(player.x, player.y, '#ef4444', 12);
          updateLivesHUD();

          if (player.lives <= 0) {
            sound.playGameOver();
            alertStatusEl.textContent = 'GAME OVER!';
            alertMeterFillEl.style.width = '100%';
            alertMeterFillEl.style.backgroundColor = '#ef4444';
            showStatusOverlay('gameover', 'You were caught by the forest guards.');
          } else {
            // Respawn player and reset guards to patrol
            player.respawn(map.spawn.x, map.spawn.y);
            guards = map.guardWaypoints.map((wp) => new Guard(wp));
            decoys = [];
            alertStatusEl.textContent = `HIT! ${player.lives} ${player.lives === 1 ? 'life' : 'lives'} left`;
            break;
          }
        }
      } else if (guard.state !== GUARD_STATE.PATROL && highestState !== GUARD_STATE.ALERT) {
        highestState = GUARD_STATE.SUSPICIOUS;
      }
    }

    if (highestState === GUARD_STATE.ALERT && !wasInAlert) {
      sound.playAlert();
    }
    wasInAlert = highestState === GUARD_STATE.ALERT;

    if (isRunning) {
      const maxSuspicion = guards.reduce((max, g) => Math.max(max, g.suspicion), 0);
      alertMeterFillEl.style.width = `${Math.round(maxSuspicion)}%`;
      alertMeterFillEl.style.backgroundColor =
        highestState === GUARD_STATE.ALERT
          ? '#ef4444'
          : maxSuspicion > 25
          ? '#eab308'
          : '#22c55e';

      alertStatusEl.textContent =
        player.invulnerableTimer > 0
          ? `RESPAWNED (${player.lives} left)`
          : highestState === GUARD_STATE.ALERT
          ? 'ALERT!'
          : highestState === GUARD_STATE.SUSPICIOUS
          ? 'WARNING!'
          : player.isHiding
          ? 'HIDDEN'
          : 'UNDETECTED';
    }

    // Update decoy sound rings
    for (let i = decoys.length - 1; i >= 0; i--) {
      const d = decoys[i];
      d.radius += 140 * dt;
      d.alpha -= 0.9 * dt;
      if (d.alpha <= 0) decoys.splice(i, 1);
    }

    // Coin collection (awarded once per coin ID)
    for (const coin of map.coins) {
      if (!coin.collected && Math.hypot(player.x - coin.x, player.y - coin.y) < player.radius + coin.radius) {
        coin.collected = true;
        sound.playCoin();
        spawnBurst(coin.x, coin.y, '#facc15', 8);
        awardCoinsOnce(coin.id, coin.value);
      }
    }

    // Key & Locked Door interaction
    for (let i = 0; i < map.keys.length; i++) {
      const k = map.keys[i];
      if (!k.collected && Math.hypot(player.x - k.x, player.y - k.y) < player.radius + k.radius) {
        k.collected = true;
        sound.playPickup();
        spawnBurst(k.x, k.y, '#facc15', 10);
        map.doors.forEach((d) => (d.open = true));
        const earned = awardCoinsOnce(`L${currentLevel}-key-${i}`, 25);
        objectiveStatusEl.textContent = earned
          ? 'Outpost Key Found (+25 coins)! Doors Unlocked'
          : 'Outpost Key Found! Doors Unlocked';
      }
    }

    // Switch & Gate interaction (all switches must be activated)
    for (let i = 0; i < map.switches.length; i++) {
      const sw = map.switches[i];
      if (!sw.activated && Math.hypot(player.x - sw.x, player.y - sw.y) < player.radius + sw.radius) {
        sw.activated = true;
        awardCoinsOnce(`L${currentLevel}-switch-${i}`, 20);
        const allActivated = map.switches.every((s) => s.activated);
        if (allActivated) {
          map.gates.forEach((g) => (g.open = true));
          objectiveStatusEl.textContent = 'Vault Gate Opened! Collect Relic & Treasures';
        } else {
          const remaining = map.switches.filter((s) => !s.activated).length;
          objectiveStatusEl.textContent = `Switch Activated! (${remaining} more to open gate)`;
        }
      }
    }

    // Treasure Collectibles
    for (let i = 0; i < map.collectibles.length; i++) {
      const c = map.collectibles[i];
      if (!c.collected && Math.hypot(player.x - c.x, player.y - c.y) < player.radius + c.radius) {
        c.collected = true;
        const earned = awardCoinsOnce(`L${currentLevel}-treasure-${i}`, 40);
        const collectedCount = map.collectibles.filter((item) => item.collected).length;
        objectiveStatusEl.textContent = `Treasure Found (${collectedCount}/${map.collectibles.length})${earned ? ' +40 coins' : ''}`;
      }
    }

    // Objective collection
    if (
      !map.objective.collected &&
      Math.hypot(player.x - map.objective.x, player.y - map.objective.y) < player.radius + map.objective.radius
    ) {
      map.objective.collected = true;
      player.hasObjective = true;
      const earned = awardCoinsOnce(`L${currentLevel}-relic`, 50);
      const allTreasures = map.collectibles.every((c) => c.collected);
      objectiveStatusEl.textContent = allTreasures
        ? `Relic Collected${earned ? ' (+50 coins)' : ''}! Reach Extraction Portal`
        : 'Relic Collected! Find remaining Treasures';
    }

    // Extraction check (requires Relic + all Treasures)
    const allTreasures = map.collectibles.every((c) => c.collected);
    if (
      player.hasObjective &&
      allTreasures &&
      Math.hypot(player.x - map.extraction.x, player.y - map.extraction.y) < player.radius + map.extraction.radius
    ) {
      const earned = awardCoinsOnce(`L${currentLevel}-complete`, 100);
      sound.playVictory();
      spawnBurst(player.x, player.y, '#34d399', 16);
      completedLevels.add(currentLevel);
      if (currentLevel >= unlockedLevel && currentLevel < 5) {
        unlockedLevel = currentLevel + 1;
      }
      persistAll();
      updateLevelButtons();
      objectiveStatusEl.textContent = 'MISSION COMPLETE!';
      showStatusOverlay(
        'victory',
        `Cleared ${map.levelName} (${formatTime(timeRemaining)} left). ${earned ? '+100 bonus coins!' : 'Level bonus already claimed.'}`
      );
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= 1.8 * dt;
      if (p.alpha <= 0) particles.splice(i, 1);
    }

    renderer.render(map, player, guards, decoys, shopState.equipped, particles, settingConesEl.checked);
  }

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
})();
