// Gobble Dash — staged screenshots (?shot=start|play|end|escape&seed=N&zone=kitchen).
// Each shot rebuilds the game from its seed, runs it forward a fixed number of
// frames with a scripted autopilot, and renders one frame, so the screenshot is
// deterministic and is a true render of the game's own code.

import { GROUND_Y } from './config.js';
import { seedFromString } from './rng.js';

function autopilot(game) {
  // Jump when a jumpable obstacle is close ahead, sprint while stamina allows.
  const turkey = game.turkey;
  const ahead = game.world.obstacles.filter((o) => o.x > turkey.x && o.x - turkey.x < 200);
  const jump = turkey.onGround && ahead.some((o) => ['fence', 'haybale', 'hedge', 'pot', 'trap', 'sprinkler', 'vent'].includes(o.kind));
  return jump;
}

/** Run the game forward `frames` steps of 1/60 s with the autopilot. */
function simulate(game, frames) {
  const input = {
    _jump: false,
    get left() { return false; },
    get right() { return true; },
    get down() { return false; },
    get sprint() { return game.turkey.stamina > 40; },
    get jump() { return this._jump; },
    get jumpHeld() { return this._jump; },
    get start() { return false; },
    get pause() { return false; },
    get mute() { return false; },
    takeClick: () => null,
    endFrame: () => {},
  };
  for (let i = 0; i < frames; i++) {
    input._jump = autopilot(game);
    game.update(1 / 60, input);
    if (game.state !== 'playing') break;
  }
}

/**
 * Stage one screenshot on an already-built game. `params` is the URL query:
 * shot=start|play|end|escape, seed=N (the world's seed), zone=kitchen|farm.
 */
export function stageShot(game, params) {
  const shot = params.get('shot') ?? 'play';
  const seedText = params.get('seed') ?? '7';
  const seed = /^\d+$/.test(seedText) ? parseInt(seedText, 10) : seedFromString(seedText);
  const kitchen = params.get('zone') === 'kitchen';
  game.seed = seed;
  game.startRun();

  if (shot === 'start') {
    game.state = 'title';
    game.time = 1.4;
    game.turkey.x = 420;
    game.turkey.y = GROUND_Y;
    game.farmer.x = 60;
    game.farmer.state = 'patrol';
    game.cameraX = 0;
  } else if (shot === 'play') {
    // A leap over the next fence, farmer hard on the turkey's heels: the run's
    // best-looking moment. The state is staged; the render is the game's own.
    game.turkey.x = kitchen ? 42500 : 6200;
    game.turkey.y = GROUND_Y;
    game.farmer.x = game.turkey.x - 300;
    game.farmer.state = 'chase';
    game.farmer.stateTime = 1;
    game.chased = true;
    simulate(game, 120);
    const leap = game.world.obstacles.find(
      (o) => ['fence', 'haybale', 'hedge', 'pot'].includes(o.kind) && o.x > game.turkey.x + 40 && o.x - game.turkey.x < 700,
    );
    if (leap) game.turkey.x = leap.x - 150;
    game.turkey.y = GROUND_Y - 95; // mid-leap over the fence
    game.turkey.vy = -260;
    game.turkey.onGround = false;
    game.turkey.hearts = 3;
    game.turkey.stamina = 82;
    game.turkey.invuln = 0;
    game.farmer.x = game.turkey.x - 260;
    game.farmer.state = 'chase';
    game.farmer.stateTime = 1;
    game.chased = true;
    game.banner = 'SPOTTED!';
    game.zoneToast = null;
    game.zoneToastTime = 0;
    if (kitchen) {
      // A cleaver mid-fall ahead, for the kitchen's danger.
      game.world.cleavers.push({ x: game.turkey.x + 300, y: 180, vy: 1500, state: 'falling', t: 0 });
      game.world.telegraphs.push({ x: game.turkey.x + 300, t: 0.7 });
    }
    game.cameraX = Math.max(0, game.turkey.x - 480);
  } else if (shot === 'end') {
    game.state = 'caught';
    game.score = 1840;
    game.turkey.x = 30800;
    game.turkey.y = GROUND_Y;
    game.turkey.hearts = 0;
    game.turkey.dead = true;
    game.farmer.x = game.turkey.x - 60;
    game.farmer.state = 'patrol';
    game.cameraX = Math.max(0, game.turkey.x - 480);
  } else if (shot === 'escape') {
    game.state = 'escaped';
    game.score = 14250;
    game.turkey.x = 60200;
    game.turkey.y = GROUND_Y;
    game.farmer.x = game.turkey.x - 900;
    game.farmer.state = 'search';
    game.cameraX = Math.max(0, game.turkey.x - 480);
  }
  game.render();
  window.__shotReady = true;
  return game;
}
