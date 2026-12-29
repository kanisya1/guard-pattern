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
  }

  update(dt) {
    if (this.state === GUARD_STATE.PATROL && this.waypoints.length > 1) {
      const target = this.waypoints[this.currentWaypoint];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 4) {
        this.currentWaypoint = (this.currentWaypoint + 1) % this.waypoints.length;
      } else {
        this.angle = Math.atan2(dy, dx);
        this.x += (dx / dist) * CONFIG.GUARD_SPEED * dt;
        this.y += (dy / dist) * CONFIG.GUARD_SPEED * dt;
      }
    }
  }
}
