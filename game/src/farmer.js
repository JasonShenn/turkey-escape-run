// Gobble Dash — the farmer: patrol, spot, chase and search.
// He walks behind the turkey with a vision cone. Seen in the open, he gives chase;
// break his line of sight and he searches the last place he saw you, then patrols on.

import {
  GROUND_Y,
  FARMER_PATROL_SPEED,
  FARMER_CHASE_BONUS,
  FARMER_VISION_RANGE,
  FARMER_SPOT_TIME,
  FARMER_SEARCH_TIME,
  FARMER_CATCH_RANGE,
  FARMER_LOSE_RANGE,
  zoneAt,
} from './config.js';

export class Farmer {
  constructor() {
    this.reset(0, 0);
  }

  reset(turkeyX, metres) {
    this.x = turkeyX - 380;
    this.y = GROUND_Y;
    this.state = 'patrol'; // patrol | spot | chase | search
    this.stateTime = 0;
    this.lastSeenX = turkeyX;
    this.runCycle = 0;
    this.spotFlash = 0;
    this.zoneIndex = Math.min(2, Math.floor(metres / 400));
  }

  get metres() {
    return Math.max(0, Math.floor((this.x - 200) / 50));
  }

  /** Can the farmer see the turkey right now? Hidden turkeys are invisible. */
  canSee(turkey) {
    if (turkey.hidden || turkey.dead) return false;
    const dx = turkey.x - this.x;
    if (dx < -40 || dx > FARMER_VISION_RANGE) return false;
    return true; // flat ground: nothing blocks the view but a hiding place
  }

  chaseSpeed(metres) {
    const zone = Math.min(2, Math.floor(metres / 400));
    return 265 + FARMER_CHASE_BONUS[zone];
  }

  update(dt, turkey, events) {
    this.stateTime += dt;
    this.spotFlash = Math.max(0, this.spotFlash - dt);
    const gap = turkey.x - this.x;
    const zone = zoneAt(turkey.metres);
    this.zoneIndex = Math.min(2, Math.floor(turkey.metres / 400));

    switch (this.state) {
      case 'patrol': {
        this.x += FARMER_PATROL_SPEED * dt;
        this.runCycle += dt * 4;
        if (this.canSee(turkey)) {
          this.state = 'spot';
          this.stateTime = 0;
          this.spotFlash = 0.6;
          events.push('spotted');
        }
        break;
      }
      case 'spot': {
        // Frozen half-second of "!" before the chase begins.
        if (this.stateTime >= FARMER_SPOT_TIME) {
          this.state = 'chase';
          this.stateTime = 0;
        }
        break;
      }
      case 'chase': {
        const speed = this.chaseSpeed(turkey.metres);
        this.x += speed * dt;
        this.runCycle += dt * 9;
        if (!turkey.hidden) this.lastSeenX = turkey.x;
        if (turkey.hidden && gap > 120) {
          // Lost him behind a haystack: go search where he vanished.
          this.state = 'search';
          this.stateTime = 0;
        } else if (gap > FARMER_LOSE_RANGE) {
          this.state = 'search';
          this.stateTime = 0;
        } else if (this.canSee(turkey)) {
          this.lastSeenX = turkey.x;
        }
        break;
      }
      case 'search': {
        // Walk to the last-seen spot, look around, then give up and patrol.
        const target = this.lastSeenX - 60;
        const dx = target - this.x;
        if (Math.abs(dx) > 12) {
          this.x += Math.sign(dx) * FARMER_PATROL_SPEED * 1.2 * dt;
          this.runCycle += dt * 5;
        } else if (this.stateTime >= FARMER_SEARCH_TIME) {
          this.state = 'patrol';
          this.stateTime = 0;
          events.push('lost');
        }
        if (this.canSee(turkey)) {
          this.state = 'spot';
          this.stateTime = 0;
          this.spotFlash = 0.6;
          events.push('spotted');
        }
        break;
      }
      default:
        break;
    }

    // Never let him fall absurdly far behind the run (he is relentless).
    if (turkey.x - this.x > 900) this.x = turkey.x - 900;
    // He never overtakes the turkey from the front: the catch happens on contact.
    if (this.x > turkey.x - 10 && !turkey.dead) this.x = turkey.x - 10;
    return gap;
  }

  /** True when the farmer has run the turkey down. */
  catches(turkey) {
    return !turkey.dead && !turkey.hidden && turkey.x - this.x <= FARMER_CATCH_RANGE;
  }

  /** After a catch, the farmer drops back and resumes the patrol. */
  dropBack(turkeyX) {
    this.x = turkeyX - 520;
    this.state = 'patrol';
    this.stateTime = 0;
  }
}
