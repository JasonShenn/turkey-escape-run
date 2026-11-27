// Gobble Dash — Gobble the turkey: run, jump, slide, sprint and hide.
// The turkey always runs forward; the player steers speed, jumps, slides and hides.

import {
  GROUND_Y,
  GRAVITY,
  JUMP_VELOCITY,
  JUMP_CUT,
  CRUISE_SPEED,
  WALK_SPEED,
  RUN_BOOST,
  SPRINT_BOOST,
  SLIDE_TIME,
  SLIDE_BOOST,
  STAMINA_MAX,
  STAMINA_SPRINT_DRAIN,
  STAMINA_REGEN,
  STAMINA_JUMP_COST,
  STAMINA_CORN,
  BREATH_MAX,
  BREATH_DRAIN,
  HIDE_RANGE,
  HEARTS_MAX,
  INVULN_TIME,
  KNOCKBACK,
  PX_PER_METRE,
} from './config.js';

export class Turkey {
  constructor() {
    this.reset(200);
  }

  reset(x) {
    this.x = x;
    this.y = GROUND_Y; // feet
    this.vy = 0;
    this.onGround = true;
    this.sliding = 0;
    this.hidden = false;
    this.hideSpot = null;
    this.breath = BREATH_MAX;
    this.stamina = STAMINA_MAX;
    this.hearts = HEARTS_MAX;
    this.invuln = 0;
    this.runCycle = 0;
    this.facing = 1;
    this.sprinting = false;
    this.dead = false;
  }

  get metres() {
    return Math.max(0, Math.floor((this.x - 200) / PX_PER_METRE));
  }

  get width() {
    return 52;
  }

  get height() {
    return this.sliding > 0 ? 30 : 58;
  }

  /** Axis-aligned box used for obstacle hits (feet at this.y). */
  get box() {
    return {
      left: this.x - this.width / 2 + 4,
      right: this.x + this.width / 2 - 4,
      top: this.y - this.height,
      bottom: this.y,
    };
  }

  /** A hide spot is near when its centre is within HIDE_RANGE of the turkey. */
  nearHideSpot(world) {
    return world.hideSpots.find((s) => Math.abs(this.x - (s.x + s.w / 2)) < HIDE_RANGE) ?? null;
  }

  update(dt, input, world, events) {
    if (this.dead) return;
    this.invuln = Math.max(0, this.invuln - dt);

    // --- hiding: press Down beside a haystack or barrel -------------------
    const spot = this.onGround ? this.nearHideSpot(world) : null;
    if (input.down && spot && !this.hidden) {
      this.hidden = true;
      this.hideSpot = spot;
      this.breath = BREATH_MAX;
      events.push('hide');
    }
    if (this.hidden) {
      this.breath -= BREATH_DRAIN * dt;
      this.x = this.hideSpot.x + this.hideSpot.w / 2;
      this.y = GROUND_Y;
      this.vy = 0;
      if (!input.down || this.breath <= 0) {
        const gasped = this.breath <= 0;
        this.hidden = false;
        this.hideSpot = null;
        this.breath = BREATH_MAX;
        if (gasped) events.push('gasp');
      }
      return;
    }

    // --- horizontal speed --------------------------------------------------
    let speed = CRUISE_SPEED;
    if (input.right) speed += RUN_BOOST;
    if (input.left) speed = Math.max(WALK_SPEED, speed - (CRUISE_SPEED + RUN_BOOST - WALK_SPEED));
    this.sprinting = input.sprint && this.stamina > 1 && (input.right || !input.left);
    if (this.sprinting) {
      speed += SPRINT_BOOST;
      this.stamina = Math.max(0, this.stamina - STAMINA_SPRINT_DRAIN * dt);
    } else {
      this.stamina = Math.min(STAMINA_MAX, this.stamina + STAMINA_REGEN * dt);
    }
    if (this.sliding > 0) {
      speed += SLIDE_BOOST;
      this.sliding -= dt;
    }
    this.x += speed * dt;
    this.runCycle += dt * (speed / 40);

    // --- jump / slide ------------------------------------------------------
    if (input.jump && this.onGround) {
      this.vy = -JUMP_VELOCITY;
      this.onGround = false;
      this.stamina = Math.max(0, this.stamina - STAMINA_JUMP_COST);
      events.push('jump');
    }
    if (!input.jumpHeld && this.vy < -JUMP_VELOCITY * JUMP_CUT && !this.onGround) {
      this.vy = -JUMP_VELOCITY * JUMP_CUT; // short hop on early release
    }
    if (input.down && this.onGround && this.sliding <= 0 && !spot) {
      this.sliding = SLIDE_TIME;
      events.push('slide');
    }

    // --- gravity -----------------------------------------------------------
    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y) {
      if (!this.onGround && this.vy > 300) events.push('land');
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
    }
  }

  /** Eat corn: stamina and a little score. */
  eatCorn() {
    this.stamina = Math.min(STAMINA_MAX, this.stamina + STAMINA_CORN);
  }

  /** Take a hit: lose a heart, get knocked back, flash invulnerable. */
  hurt(events) {
    if (this.invuln > 0 || this.dead) return false;
    this.hearts -= 1;
    this.invuln = INVULN_TIME;
    this.x = Math.max(200, this.x - KNOCKBACK);
    if (this.onGround) {
      this.vy = -320;
      this.onGround = false;
    }
    events.push('hurt');
    if (this.hearts <= 0) {
      this.dead = true;
      events.push('caught');
    }
    return true;
  }
}
