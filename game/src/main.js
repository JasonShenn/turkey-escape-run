// Gobble Dash — the game itself: state machine, loop, scoring and wiring.
// States: title → playing ⇄ paused → caught | escaped. A staged screenshot
// (?shot=...) renders one deterministic frame instead of running the loop.

import { VIEW_W, GROUND_Y, ESCAPE_METRES, SCORE_PER_METRE, SCORE_CORN, SCORE_HIDE_ESCAPE, SCORE_ZONE_CLEAR, SCORE_ESCAPE_BONUS, zoneAt } from './config.js';
import { Input } from './input.js';
import { SoundEngine } from './audio.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import { Renderer, Particles } from './render.js';
import { drawTitle, drawCaught, drawEscaped, drawPaused } from './screens.js';
import { stageShot } from './shots.js';
import { seedFromString } from './rng.js';

export class Game {
  constructor(seed, opts = {}) {
    this.canvas = document.getElementById('game');
    this.renderer = new Renderer(this.canvas);
    this.sound = new SoundEngine();
    this.input = new Input(this.canvas);
    this.particles = new Particles();
    this.seed = seed;
    this.quiet = !!opts.quiet;
    this.best = 0;
    try {
      this.best = Number(localStorage.getItem('gobble-dash-best') ?? 0) || 0;
    } catch {
      this.best = 0;
    }
    this.muted = false;
    this.state = 'title';
    this.time = 0;
    this.score = 0;
    this.corn = 0;
    this.bonus = 0;
    this.banner = null;
    this.bannerTime = 0;
    this.zoneToast = null;
    this.zoneToastTime = 0;
    this.chased = false;
    this.cameraX = 0;
    this.lastZone = 'Farmyard';
    this.dustTimer = 0;
    this._lastTs = 0;
    this.reset();
  }

  reset() {
    this.world = new World(this.seed);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.farmer.reset(this.turkey.x, 0);
    this.score = 0;
    this.corn = 0;
    this.bonus = 0;
    this.banner = null;
    this.bannerTime = 0;
    this.zoneToast = null;
    this.zoneToastTime = 0;
    this.chased = false;
    this.cameraX = 0;
    this.lastZone = 'Farmyard';
    this.particles = new Particles();
  }

  startRun() {
    this.reset();
    this.state = 'playing';
    this.time = 0;
    if (!this.quiet) {
      this.sound.ensure();
      this.sound.startMusic();
      this.sound.gobble();
    }
  }

  saveBest() {
    const m = this.turkey.metres;
    if (m > this.best) {
      this.best = m;
      try {
        localStorage.setItem('gobble-dash-best', String(m));
      } catch {
        /* best score is a nicety, not a requirement */
      }
    }
  }

  /** One frame of play. `input` defaults to the live keyboard/mouse input. */
  update(dt, input = this.input) {
    if (this.state !== 'playing') return;
    this.time += dt;
    const events = [];

    this.turkey.update(dt, input, this.world, events);
    const gap = this.farmer.update(dt, this.turkey, events);
    this.world.update(dt, this.turkey, events);
    this.chased = this.farmer.state === 'chase' || this.farmer.state === 'spot';

    // Obstacle hits.
    const hit = this.world.hitObstacle(this.turkey.box);
    if (hit) {
      const wasAlive = !this.turkey.dead;
      if (this.turkey.hurt(events) && wasAlive) {
        this.particles.spawn('feather', this.turkey.x, this.turkey.y - 30, 10);
        this.farmer.dropBack(this.turkey.x);
      }
    }
    // Corn is collected inside world.update (via events).
    for (const e of events) {
      if (e === 'pickup') {
        this.corn += 1;
        this.particles.spawn('sparkle', this.turkey.x, this.turkey.y - 40, 6);
      }
    }
    // The farmer runs the turkey down.
    if (this.farmer.catches(this.turkey)) {
      const wasAlive = !this.turkey.dead;
      if (this.turkey.hurt(events) && wasAlive) {
        this.particles.spawn('feather', this.turkey.x, this.turkey.y - 30, 12);
        this.farmer.dropBack(this.turkey.x);
      }
    }

    // Score: distance + corn + bonuses.
    this.score = this.turkey.metres * SCORE_PER_METRE + this.corn * SCORE_CORN + this.bonus;

    // Zone toasts and clear bonuses.
    const zone = zoneAt(this.turkey.metres);
    if (zone.name !== this.lastZone) {
      this.bonus += SCORE_ZONE_CLEAR;
      this.zoneToast = `${zone.toast}  (+${SCORE_ZONE_CLEAR})`;
      this.zoneToastTime = 3;
      this.lastZone = zone.name;
    }

    // Running dust.
    this.dustTimer -= dt;
    if (this.turkey.onGround && !this.turkey.hidden && this.dustTimer <= 0) {
      this.particles.dust(this.turkey.x - 24, GROUND_Y);
      this.dustTimer = 0.14;
    }
    // Vent steam and sprinkler spray, near the camera.
    for (const ob of this.world.obstacles) {
      if (Math.abs(ob.x - this.turkey.x) > 700) continue;
      if (ob.kind === 'vent' && this.world.ventOn(ob) && Math.random() < dt * 14) {
        this.particles.spawn('steam', ob.x + 32, GROUND_Y - 110, 1);
      }
      if (ob.kind === 'sprinkler' && this.world.sprinklerOn(ob) && Math.random() < dt * 20) {
        this.particles.spawn('water', ob.x + 15 + Math.random() * 120, GROUND_Y - 60, 1);
      }
    }
    this.particles.update(dt);

    // Banner and toast timers.
    if (this.bannerTime > 0) {
      this.bannerTime -= dt;
      if (this.bannerTime <= 0) this.banner = null;
    }
    if (this.zoneToastTime > 0) {
      this.zoneToastTime -= dt;
      if (this.zoneToastTime <= 0) this.zoneToast = null;
    }

    // Camera follows the turkey.
    const target = Math.max(0, this.turkey.x - 320);
    this.cameraX += (target - this.cameraX) * Math.min(1, dt * 10);

    // Sound and event side-effects.
    if (!this.quiet) {
      for (const e of events) this.playEvent(e);
      this.sound.updateChase(dt, this.chased);
    }

    // Endings.
    if (this.turkey.dead && this.state === 'playing') {
      this.state = 'caught';
      this.saveBest();
      // A jump press held through the catch must not instantly restart: the
      // player should see their score and choose to retry.
      this.input.pressed.clear();
      if (!this.quiet) this.sound.lose();
    } else if (this.turkey.metres >= ESCAPE_METRES && this.state === 'playing') {
      this.bonus += SCORE_ESCAPE_BONUS;
      this.score = this.turkey.metres * SCORE_PER_METRE + this.corn * SCORE_CORN + this.bonus;
      this.state = 'escaped';
      this.saveBest();
      this.input.pressed.clear();
      if (!this.quiet) {
        this.sound.win();
        this.sound.gobble();
      }
    }
  }

  playEvent(e) {
    switch (e) {
      case 'jump':
        this.sound.jump();
        break;
      case 'land':
        this.sound.land();
        break;
      case 'slide':
        this.sound.slide();
        break;
      case 'pickup':
        this.sound.pickup();
        break;
      case 'hurt':
        this.sound.hurt();
        break;
      case 'spotted':
        this.sound.spotted();
        this.banner = 'SPOTTED!';
        this.bannerTime = 1.2;
        break;
      case 'lost':
        this.bonus += SCORE_HIDE_ESCAPE;
        this.zoneToast = `Shook the farmer!  (+${SCORE_HIDE_ESCAPE})`;
        this.zoneToastTime = 2;
        break;
      case 'gasp':
        this.sound.gasp();
        this.farmer.state = 'spot';
        this.farmer.stateTime = 0;
        this.farmer.lastSeenX = this.turkey.x;
        break;
      case 'trap':
      case 'thud':
        this.sound.thud();
        break;
      case 'hide':
        this.sound.blip({ from: 200, to: 140, dur: 0.12, type: 'sine', vol: 0.12 });
        break;
      default:
        break;
    }
  }

  render() {
    this.renderer.draw(this);
    const mouse = this.input.mouse;
    if (this.state === 'title') {
      this.screenButtons = drawTitle(this.renderer.ctx, this, mouse);
    } else if (this.state === 'caught') {
      this.screenButtons = drawCaught(this.renderer.ctx, this, mouse);
    } else if (this.state === 'escaped') {
      this.screenButtons = drawEscaped(this.renderer.ctx, this, mouse);
    } else if (this.state === 'paused') {
      this.screenButtons = drawPaused(this.renderer.ctx, this, mouse);
    } else {
      this.screenButtons = null;
    }
  }

  /** Click handling for the screen buttons. */
  handleClick() {
    const click = this.input.takeClick();
    if (!click || !this.screenButtons) return;
    const inside = (b) => b && click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h;
    if (this.state === 'title' && inside(this.screenButtons.start)) {
      this.startRun();
    } else if ((this.state === 'caught' || this.state === 'escaped') && inside(this.screenButtons.retry)) {
      this.startRun();
    } else if (this.state === 'paused' && inside(this.screenButtons.resume)) {
      this.state = 'playing';
    }
  }

  frame = (ts) => {
    const dt = Math.min(0.05, (ts - this._lastTs) / 1000 || 0.016);
    this._lastTs = ts;
    if (this.state === 'title') {
      // A living backdrop behind the title: clouds drift, Gobble paces.
      this.time += dt;
      this.turkey.runCycle += dt * 3;
      this.particles.update(dt);
    } else if (this.state === 'playing') {
      if (this.input.pause) {
        this.state = 'paused';
      } else {
        this.update(dt);
      }
    } else if (this.state === 'paused') {
      if (this.input.pause) this.state = 'playing';
    }
    if (this.input.mute) {
      this.muted = !this.muted;
      this.sound.setMuted(this.muted);
    }
    if (this.input.start && (this.state === 'title' || this.state === 'caught' || this.state === 'escaped')) {
      this.startRun();
    }
    this.handleClick();
    this.render();
    this.input.endFrame();
    requestAnimationFrame(this.frame);
  };

  run() {
    requestAnimationFrame(this.frame);
  }
}

// ---------------------------------------------------------------- boot

const params = new URLSearchParams(location.search);
const seedText = params.get('seed');
const seed = seedText
  ? /^\d+$/.test(seedText)
    ? parseInt(seedText, 10)
    : seedFromString(seedText)
  : (Date.now() % 2147483647);
const game = new Game(seed);
window.__game = game;

if (params.has('shot')) {
  // A staged screenshot: render one deterministic frame, then stop.
  stageShot(game, params);
} else {
  game.run();
}
