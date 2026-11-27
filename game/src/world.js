// Gobble Dash — the world: a seeded 1200-metre run through farmyard, garden, kitchen.
// Obstacles, corn, hiding places and decorations are laid out once from the seed;
// cleavers and trap snaps run live while the turkey runs.

import { GROUND_Y, PX_PER_METRE, ESCAPE_METRES, zoneAt } from './config.js';
import { makeRng } from './rng.js';

const WORLD_END_X = ESCAPE_METRES * PX_PER_METRE + 200;

export class World {
  constructor(seed) {
    this.seed = seed;
    this.time = 0;
    this.cleaverTimer = 1.2;
    this.telegraphs = []; // { x, t } warnings before a cleaver falls
    this.cleavers = []; // { x, y, vy, state, t }
    this.build();
  }

  build() {
    const rng = makeRng(this.seed);
    this.obstacles = [];
    this.corn = [];
    this.hideSpots = [];
    this.decor = [];
    let x = 900;
    while (x < WORLD_END_X - 900) {
      const metres = Math.max(0, (x - 200) / PX_PER_METRE);
      const zone = zoneAt(metres);
      const zoneIndex = ['Farmyard', 'Garden', 'Kitchen'].indexOf(zone.name);
      // The run gets denser as it goes on.
      const gap = rng.range(330, 470) - Math.min(130, metres * 0.09);
      const roll = rng.next();
      if (zoneIndex === 0) {
        if (roll < 0.3) this.addFence(x);
        else if (roll < 0.5) this.addHayBale(x, rng);
        else if (roll < 0.65) this.addHaystack(x);
        else if (roll < 0.85) this.addCornRow(x, rng);
        else this.addScarecrow(x, rng);
      } else if (zoneIndex === 1) {
        if (roll < 0.26) this.addFence(x);
        else if (roll < 0.44) this.addSprinkler(x, rng);
        else if (roll < 0.6) this.addTrap(x);
        else if (roll < 0.72) this.addBarrel(x);
        else if (roll < 0.86) this.addCornRow(x, rng);
        else this.addHedge(x, rng);
      } else {
        if (roll < 0.26) this.addVent(x, rng);
        else if (roll < 0.44) this.addPot(x);
        else if (roll < 0.58) this.addBarrel(x);
        else if (roll < 0.74) this.addCornRow(x, rng);
        else if (roll < 0.88) this.addFence(x);
        else this.addTrap(x);
      }
      // A pumpkin or bush for the eye, wherever there is room.
      if (rng.chance(0.4)) {
        this.decor.push({ kind: rng.pick(['pumpkin', 'bush', 'mushroom']), x: x + rng.range(-140, 140), s: rng.range(0.8, 1.3) });
      }
      x += Math.max(240, gap);
    }
    // The woods at the end: a line of trees the turkey runs into to escape.
    for (let i = 0; i < 9; i++) {
      this.decor.push({ kind: 'tree', x: WORLD_END_X - 260 + i * 70, s: 1.1 + (i % 3) * 0.25 });
    }
  }

  addFence(x) {
    this.obstacles.push({ kind: 'fence', x, w: 26, h: 84 });
  }

  addHayBale(x, rng) {
    this.obstacles.push({ kind: 'haybale', x, w: 92, h: 68 });
    if (rng.chance(0.5)) this.addCornRow(x + 170, rng);
  }

  addHaystack(x) {
    const ob = { kind: 'haystack', x, w: 132, h: 108, hide: true };
    this.obstacles.push(ob);
    this.hideSpots.push(ob);
  }

  addBarrel(x) {
    const ob = { kind: 'barrel', x, w: 82, h: 92, hide: true };
    this.obstacles.push(ob);
    this.hideSpots.push(ob);
  }

  addHedge(x, rng) {
    this.obstacles.push({ kind: 'hedge', x, w: 64, h: 72 });
    if (rng.chance(0.4)) this.addCornRow(x + 150, rng);
  }

  addPot(x) {
    this.obstacles.push({ kind: 'pot', x, w: 74, h: 62 });
  }

  addSprinkler(x, rng) {
    this.obstacles.push({ kind: 'sprinkler', x, w: 30, h: 60, phase: rng.range(0, 2.4) });
  }

  addVent(x, rng) {
    this.obstacles.push({ kind: 'vent', x, w: 64, h: 26, phase: rng.range(0, 3) });
  }

  addTrap(x) {
    this.obstacles.push({ kind: 'trap', x, w: 64, h: 26, state: 'armed', snapT: 0 });
  }

  addScarecrow(x, rng) {
    this.decor.push({ kind: 'scarecrow', x, s: rng.range(0.9, 1.1) });
  }

  addCornRow(x, rng) {
    const n = rng.int(2, 3);
    for (let i = 0; i < n; i++) {
      this.corn.push({
        x: x + i * 64,
        y: GROUND_Y - rng.pick([70, 110, 140]),
        taken: false,
        bob: rng.range(0, Math.PI * 2),
      });
    }
  }

  /** Sprinkler jets run 1.2 s on, 1.2 s off. */
  sprinklerOn(ob) {
    return ((this.time + ob.phase) % 2.4) < 1.2;
  }

  /** Oven vents breathe heat 1.5 s on, 1.5 s off. */
  ventOn(ob) {
    return ((this.time + ob.phase) % 3) < 1.5;
  }

  /** All obstacles (and live cleavers) whose boxes overlap the turkey's. */
  hitObstacle(box) {
    for (const ob of this.obstacles) {
      if (this.obstacleHits(ob, box)) return ob;
    }
    for (const c of this.cleavers) {
      if (c.state !== 'gone' && this.cleaverHits(c, box)) return { kind: 'cleaver', x: c.x, w: 26, h: 70 };
    }
    return null;
  }

  obstacleHits(ob, box) {
    // Haybales are round: the hitbox is narrower than the drawing.
    const inset = ob.kind === 'haybale' ? 14 : 0;
    const left = ob.x + inset;
    const right = ob.x + ob.w - inset;
    if (box.right < left + 4 || box.left > right - 4) return false;
    switch (ob.kind) {
      case 'fence':
      case 'haybale':
      case 'hedge':
      case 'pot':
        // A solid block: the turkey must be above its top to clear it.
        return box.bottom > GROUND_Y - ob.h + 10 && box.top < GROUND_Y;
      case 'haystack':
      case 'barrel':
        // Hiding places are soft: running into one just stops the run, no hurt.
        return false;
      case 'sprinkler': {
        if (!this.sprinklerOn(ob)) return false;
        // The jet reaches 110 px up: a jump started 100 px out clears it.
        return box.bottom > GROUND_Y - 110 && box.top < GROUND_Y;
      }
      case 'vent': {
        if (!this.ventOn(ob)) return false;
        return box.bottom > GROUND_Y - 120 && box.top < GROUND_Y;
      }
      case 'trap': {
        if (ob.state !== 'snapped') return false;
        return box.bottom > GROUND_Y - 26 && box.top < GROUND_Y;
      }
      default:
        return false;
    }
  }

  cleaverHits(c, box) {
    if (c.state === 'telegraph') return false;
    const left = c.x - 13;
    const right = c.x + 13;
    if (box.right < left || box.left > right) return false;
    return box.top < c.y + 35 && box.bottom > c.y - 35;
  }

  /** Live systems: traps snap, cleavers telegraph and fall, corn is collected. */
  update(dt, turkey, events) {
    this.time += dt;
    const metres = turkey.metres;

    // Traps snap shut when the turkey steps close.
    for (const ob of this.obstacles) {
      if (ob.kind !== 'trap') continue;
      if (ob.state === 'armed' && Math.abs(turkey.x - (ob.x + ob.w / 2)) < 130 && turkey.onGround) {
        ob.state = 'snapping';
        ob.snapT = 0.22;
      } else if (ob.state === 'snapping') {
        ob.snapT -= dt;
        if (ob.snapT <= 0) {
          ob.state = 'snapped';
          ob.snapT = 0.8;
          events.push('trap');
        }
      } else if (ob.state === 'snapped') {
        ob.snapT -= dt;
        if (ob.snapT <= 0) ob.state = 'armed';
      }
    }

    // Kitchen cleavers: a warning shadow, then the blade drops.
    if (metres >= 780 && metres < ESCAPE_METRES) {
      this.cleaverTimer -= dt;
      if (this.cleaverTimer <= 0) {
        const ahead = turkey.x + 180 + Math.random() * 260;
        this.telegraphs.push({ x: ahead, t: 0.7 });
        this.cleaverTimer = Math.max(1.05, 1.8 - (metres - 800) * 0.0009);
      }
    }
    for (const tg of this.telegraphs) tg.t -= dt;
    while (this.telegraphs.length && this.telegraphs[0].t <= 0) {
      const tg = this.telegraphs.shift();
      this.cleavers.push({ x: tg.x, y: -70, vy: 1500, state: 'falling', t: 0 });
    }
    for (const c of this.cleavers) {
      if (c.state === 'falling') {
        c.y += c.vy * dt;
        if (c.y >= GROUND_Y - 10) {
          c.y = GROUND_Y - 10;
          c.state = 'stuck';
          c.t = 1.1;
          events.push('thud');
        }
      } else if (c.state === 'stuck') {
        c.t -= dt;
        if (c.t <= 0) c.state = 'gone';
      }
    }
    this.cleavers = this.cleavers.filter((c) => c.state !== 'gone');

    // Corn: bob, and collect on touch.
    for (const cob of this.corn) {
      if (cob.taken) continue;
      const dx = turkey.x - cob.x;
      const dy = turkey.y - 30 - cob.y;
      if (dx * dx + dy * dy < 52 * 52) {
        cob.taken = true;
        turkey.eatCorn();
        events.push('pickup');
      }
    }
  }

  /** Obstacles in a window (for the renderer, so it draws only what is on screen). */
  inWindow(x0, x1) {
    return {
      obstacles: this.obstacles.filter((o) => o.x + o.w >= x0 && o.x <= x1),
      corn: this.corn.filter((c) => !c.taken && c.x >= x0 && c.x <= x1),
      decor: this.decor.filter((d) => d.x >= x0 - 100 && d.x <= x1 + 100),
    };
  }
}
