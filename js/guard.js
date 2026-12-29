import { CONFIG } from './config.js';

export const GUARD_STATE = {
  PATROL: 'PATROL',
  SUSPICIOUS: 'SUSPICIOUS',
  ALERT: 'ALERT',
  SEARCH: 'SEARCH',
};

export class Guard {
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
