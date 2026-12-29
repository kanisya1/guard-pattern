import { CONFIG } from './config.js';

export const PLAYER_STATE = {
  IDLE: 'IDLE',
  WALK: 'WALK',
  RUN: 'RUN',
  CROUCH: 'CROUCH',
  HIDE: 'HIDE',
};

export class Player {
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
