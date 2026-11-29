// Ember Clash — screenshot staging. The three dossier shots are posed by
// setting the arena to a fixed, deterministic state: no randomness at capture
// time, so the same URL always renders the same picture.
//
//   ?shot=start  — the versus face-off under the title
//   ?shot=play   — mid-fight: a fireball in the air, a spark on Frost, bars worn
//   ?shot=end    — K.O. banner, Ember standing, Frost down

import { FLOOR_Y, MOVES } from './settings.js';

function setFighter(f, x, state, opts = {}) {
  f.x = x;
  f.y = FLOOR_Y;
  f.vx = 0;
  f.vy = 0;
  f.onGround = true;
  f.setState(state);
  if (opts.health !== undefined) f.health = opts.health;
  if (opts.meter !== undefined) f.meter = opts.meter;
  if (opts.facing !== undefined) f.facing = opts.facing;
  f.stateT = opts.stateT ?? 0;
  f.walkPhase = opts.walkPhase ?? 0;
  if (opts.attack) {
    f.attack = { kind: opts.attack, t: 0 };
    f.attackHit = true; // posed swing, never resolves a hit
  }
}

export function applyShot(arena, name) {
  const [p1, p2] = arena.fighters;
  arena.bolts = [];
  arena.particles = [];
  arena.shake = 0;
  arena.timeScale = 1;
  arena.slowmoT = 0;

  if (name === 'start') {
    arena.phase = 'title';
    arena.phaseT = 0;
    arena.round = 1;
    arena.timer = 60;
    arena.banner = null;
    p1.roundsWon = 0;
    p2.roundsWon = 0;
    setFighter(p1, 470, 'idle', { facing: 1 });
    setFighter(p2, 810, 'idle', { facing: -1 });
    return true;
  }

  if (name === 'play') {
    arena.phase = 'fight';
    arena.phaseT = 12.4;
    arena.round = 1;
    arena.timer = 41;
    arena.banner = null;
    p1.roundsWon = 0;
    p2.roundsWon = 0;
    setFighter(p1, 560, 'jab', { health: 78, meter: 46, facing: 1, stateT: 0.09, attack: 'jab' });
    setFighter(p2, 700, 'hurt', { health: 64, meter: 72, facing: -1, stateT: 0.08 });
    p2.lastHitstun = 0.26;
    p2.flashT = 0.1;
    arena.bolts = [{
      x: 760, y: FLOOR_Y - 118, vx: MOVES.bolt.speed, owner: 0, element: 'ember',
    }];
    arena.burst(676, FLOOR_Y - 118, 12, ['#ffd166', '#ff7a1a', '#fff3c4'], 300);
    arena.dust(560, FLOOR_Y, 5);
    arena.shake = 0.35;
    return true;
  }

  if (name === 'end') {
    arena.phase = 'roundEnd';
    arena.phaseT = 0.4;
    arena.round = 1;
    arena.timer = 23;
    arena.banner = { text: 'K.O.', sub: 'EMBER TAKES ROUND 1', t: 0.35, dur: 3.5 };
    p1.roundsWon = 1;
    p2.roundsWon = 0;
    setFighter(p1, 590, 'win', { health: 71, meter: 30, facing: -1 });
    setFighter(p2, 760, 'down', { health: 0, meter: 12, facing: 1 });
    p2.koT = 1;
    arena.burst(760, FLOOR_Y - 60, 10, ['#bfe9ff', '#5ec8f2', '#ffffff'], 200);
    arena.shake = 0.5;
    return true;
  }

  return false;
}

// Names the dossier screenshots, in cover order.
export const SHOT_NAMES = ['1-start.jpg', '2-play.jpg', '3-end.jpg'];
export const SHOT_QUERIES = ['start', 'play', 'end'];
