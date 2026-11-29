// Ember Clash — tuning numbers. Every value the fight runs on lives here so
// the rest of the game reads like rules, not magic numbers.

export const VIEW = { w: 1280, h: 720 };
export const FLOOR_Y = 612; // y of the arena floor line (fighters stand on it)
export const ARENA = { left: 96, right: 1184 }; // how far a fighter may walk

export const GRAVITY = 2600; // px per second squared
export const WALK_SPEED = 345; // px per second
export const JUMP_SPEED = 1020; // px per second upward
export const AIR_CONTROL = 0.55; // steering kept while airborne

export const MAX_HEALTH = 100;
export const ROUND_TIME = 60; // seconds on the clock
export const ROUNDS_TO_WIN = 2; // best of three

export const METER_MAX = 100;
export const METER_PROJECTILE_COST = 100; // fireball / ice shard needs a full meter
export const METER_ON_DEAL = 10; // meter gained when your hit lands
export const METER_ON_TAKE = 5; // meter gained when you get hit

export const FIGHTER = {
  w: 66, // body width (hurtbox)
  h: 172, // body height (hurtbox)
  push: 34, // half-width used when two bodies press together
};

// One move table, shared by both fighters. Range is the reach of the strike
// measured from the attacker's chest to the tip of the hitbox; the two melee
// moves deliberately reach different distances so spacing matters.
export const MOVES = {
  jab: {
    kind: 'jab',
    range: 102,
    damage: 6,
    chip: 1, // damage that still leaks through a block
    startup: 0.07, // seconds before the hitbox turns on
    active: 0.07, // seconds the hitbox stays live
    recover: 0.13, // seconds before the fighter can act again
    knockback: 130,
    hitstun: 0.26,
    blockstun: 0.14,
    meter: 8,
  },
  kick: {
    kind: 'kick',
    range: 142,
    damage: 11,
    chip: 2,
    startup: 0.16,
    active: 0.09,
    recover: 0.24,
    knockback: 330,
    hitstun: 0.46,
    blockstun: 0.22,
    meter: 14,
  },
  bolt: {
    kind: 'bolt',
    damage: 9,
    chip: 2,
    speed: 640, // px per second across the screen
    radius: 20,
    knockback: 190,
    hitstun: 0.34,
    blockstun: 0.18,
  },
};

// How long each phase of a round lasts, in seconds.
export const PHASE = {
  intro: 1.9, // "ROUND 1" card, fighters walk in
  fightCall: 0.7, // "FIGHT!" flash
  koSlowmo: 1.15, // slow motion after the final blow
  roundEnd: 2.4, // winner pose before the next round / match end
  matchEnd: 5.0, // winner screen hold before looping back to title
};

// Colours. Ember burns warm, Frost stays cold; the arena sits between them.
export const PALETTE = {
  ember: {
    skin: '#f2b28c',
    cloth: '#c22e1f',
    clothDark: '#7e1a10',
    glow: '#ff7a1a',
    flame: '#ffb347',
    flameHot: '#ffe08a',
    hair: '#ff5a1f',
    trim: '#ffd166',
  },
  frost: {
    skin: '#dfe9f5',
    cloth: '#2e6fb0',
    clothDark: '#173f6e',
    glow: '#5ec8f2',
    flame: '#9fe8ff',
    flameHot: '#e8fbff',
    hair: '#bfe9ff',
    trim: '#cfe8ff',
  },
};
