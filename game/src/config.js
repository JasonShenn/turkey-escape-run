// Gobble Dash — tuning constants and the three zones of the escape.
// Every number the game balances on lives here so the feel can be tuned in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 620;

// Physics (pixels, seconds).
export const GRAVITY = 2200;
export const JUMP_VELOCITY = 880; // a held jump now carries ~330 px — enough to clear a haybale from 240 px out
export const JUMP_CUT = 0.45; // releasing jump early keeps this share of upward speed
export const CRUISE_SPEED = 280; // the turkey always runs at least this fast
export const WALK_SPEED = 130; // holding Left slows the run toward this
export const RUN_BOOST = 130; // holding Right adds this
export const SPRINT_BOOST = 150; // holding Shift adds this (drains stamina)
export const SLIDE_TIME = 0.5;
export const SLIDE_BOOST = 90;

// Stamina (0-100). Sprint drains, corn restores, resting refills slowly.
export const STAMINA_MAX = 100;
export const STAMINA_SPRINT_DRAIN = 26;
export const STAMINA_REGEN = 9;
export const STAMINA_JUMP_COST = 4;
export const STAMINA_CORN = 22;

// Hiding. Breath (0-100) drains while hidden; empty breath makes Gobble gasp.
export const BREATH_MAX = 100;
export const BREATH_DRAIN = 17;
export const HIDE_RANGE = 95;

// Hearts, damage and mercy.
export const HEARTS_MAX = 3;
export const INVULN_TIME = 1.6; // seconds of flashing safety after a hit
export const KNOCKBACK = 70;

// The run: 1 metre = 50 px. Escape at 1200 m, through three zones.
export const PX_PER_METRE = 50;
export const ESCAPE_METRES = 1200;
export const ZONES = [
  {
    name: 'Farmyard',
    startMetres: 0,
    endMetres: 400,
    skyTop: '#2e4a7a',
    skyBottom: '#f2a35e',
    sun: '#ffd98a',
    far: '#7a5a3a',
    ground: '#a4713e',
    groundDark: '#7d5430',
    grass: '#c98f2e',
    accent: '#e8b64c',
    toast: 'THE FARMYARD — the farmer is on patrol. Haystacks hide you!',
  },
  {
    name: 'Garden',
    startMetres: 400,
    endMetres: 800,
    skyTop: '#3a6b8a',
    skyBottom: '#f7c46a',
    sun: '#ffe9a8',
    far: '#4d7a44',
    ground: '#6d8a4a',
    groundDark: '#4f6a35',
    grass: '#8fae5a',
    accent: '#7fc46a',
    toast: 'THE GARDEN — mind the sprinklers and the traps!',
  },
  {
    name: 'Kitchen',
    startMetres: 800,
    endMetres: 1200,
    skyTop: '#5a2e22',
    skyBottom: '#c96a2e',
    sun: '#ffb36a',
    far: '#6b3a28',
    ground: '#8a5a3c',
    groundDark: '#5f3d28',
    grass: '#b98a5a',
    accent: '#ff8a3c',
    toast: 'THE KITCHEN — the oven breathes fire and cleavers fall!',
  },
];

export function zoneAt(metres) {
  for (const z of ZONES) if (metres < z.endMetres) return z;
  return ZONES[ZONES.length - 1];
}

// Scoring.
export const SCORE_PER_METRE = 10;
export const SCORE_CORN = 50;
export const SCORE_HIDE_ESCAPE = 100;
export const SCORE_ZONE_CLEAR = 250;
export const SCORE_ESCAPE_BONUS = 1000;

// The farmer. Chase speed is the turkey's cruise plus a bonus that grows per zone.
export const FARMER_PATROL_SPEED = 150;
export const FARMER_CHASE_BONUS = [95, 135, 175];
export const FARMER_VISION_RANGE = 560;
export const FARMER_SPOT_TIME = 0.45;
export const FARMER_SEARCH_TIME = 2.6;
export const FARMER_CATCH_RANGE = 42;
export const FARMER_LOSE_RANGE = 760;
