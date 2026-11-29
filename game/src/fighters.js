// Ember Clash — the fighters. A Fighter is pure state plus the rules that move
// it: walking, jumping, blocking, striking, flinching, falling. Nothing here
// touches the canvas or the keyboard; the arena feeds it input and reads back
// hitboxes and events, which keeps this file unit-testable from Node.

import {
  ARENA,
  FIGHTER,
  FLOOR_Y,
  GRAVITY,
  JUMP_SPEED,
  METER_MAX,
  METER_PROJECTILE_COST,
  MOVES,
  WALK_SPEED,
  AIR_CONTROL,
} from './settings.js';

// States a fighter can be in. 'down' is the lying-on-the-floor end of a KO;
// 'win' is the raised-arm victory pose.
export const STATES = [
  'idle', 'walk', 'jump', 'block', 'jab', 'kick',
  'hurt', 'ko', 'down', 'win', 'intro',
];

export class Fighter {
  constructor(slot, def) {
    this.slot = slot; // 0 = left (Ember), 1 = right (Frost)
    this.name = def.name;
    this.title = def.title;
    this.palette = def.palette;
    this.element = def.element; // 'ember' | 'frost'
    this.x = slot === 0 ? 380 : 900;
    this.y = FLOOR_Y; // feet position
    this.vx = 0;
    this.vy = 0;
    this.facing = slot === 0 ? 1 : -1;
    this.health = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'intro';
    this.stateT = 0; // seconds spent in this state
    this.attack = null; // active move record while jabbing / kicking
    this.attackHit = false; // this swing already connected once
    this.onGround = true;
    this.walkPhase = 0; // leg-cycle clock for the walk animation
    this.flashT = 0; // white hit-flash timer for the renderer
    this.lastHitstun = 0.26; // how long the current flinch lasts
    this.koT = 0; // time spent lying down
    this.tauntT = 0;
  }

  get w() { return FIGHTER.w; }
  get h() { return FIGHTER.h; }
  get alive() { return this.health > 0 && this.state !== 'ko' && this.state !== 'down'; }
  get busy() { return ['jab', 'kick', 'hurt', 'ko', 'down', 'win', 'intro'].includes(this.state); }
  get blocking() { return this.state === 'block'; }
  get airborne() { return !this.onGround; }

  // Hurtbox: the body rectangle the opponent's strikes test against.
  hurtbox() {
    return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h };
  }

  // The strike's hitbox while a jab / kick is in its active window, else null.
  attackBox() {
    if (!this.attack) return null;
    const move = MOVES[this.attack.kind];
    const t = this.stateT - move.startup;
    if (t < 0 || t > move.active) return null;
    const reach = move.range;
    const front = this.x + (this.facing * this.w) / 2;
    return {
      x: this.facing > 0 ? front : front - reach,
      y: this.y - (this.attack.kind === 'kick' ? 96 : 128),
      w: reach,
      h: this.attack.kind === 'kick' ? 46 : 40,
    };
  }

  setState(state) {
    this.state = state;
    this.stateT = 0;
    if (state !== 'jab' && state !== 'kick') this.attack = null;
  }

  resetForRound(x) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.slot === 0 ? 1 : -1;
    this.health = 100;
    this.meter = 0;
    this.attack = null;
    this.attackHit = false;
    this.flashT = 0;
    this.koT = 0;
    this.setState('intro');
  }

  startAttack(kind) {
    const move = MOVES[kind];
    if (!move || this.busy || !this.onGround) return false;
    this.attack = { kind, t: 0 };
    this.attackHit = false;
    this.vx = 0;
    this.setState(kind);
    return true;
  }

  // Spend a full meter to throw the elemental bolt. Returns the bolt spec or null.
  fireBolt() {
    if (this.busy || !this.onGround) return null;
    if (this.meter < METER_PROJECTILE_COST) return null;
    this.meter = 0;
    this.setState('jab'); // short casting flick, reuses the jab pose
    this.attack = { kind: 'jab', t: 0 };
    this.attackHit = true; // the cast itself never hits
    return {
      owner: this.slot,
      element: this.element,
      x: this.x + this.facing * (this.w / 2 + 26),
      y: this.y - 118,
      vx: this.facing * MOVES.bolt.speed,
    };
  }

  // A hit lands. Blocked hits only leak chip damage and push the defender back.
  // A block only counts when the defender is facing the attacker.
  takeHit(move, fromX, events) {
    const blocked = this.blocking && this.facing === Math.sign(fromX - this.x);
    if (blocked) {
      this.health = Math.max(0, this.health - move.chip);
      this.vx = Math.sign(this.x - fromX) * move.knockback * 0.35;
      this.lastHitstun = move.blockstun;
      events.push({ type: 'block', x: this.x - this.facing * 30, y: this.y - 110 });
      if (this.health <= 0) this.fall(events);
      return 'blocked';
    }
    this.health = Math.max(0, this.health - move.damage);
    this.flashT = 0.14;
    this.vx = Math.sign(this.x - fromX) * move.knockback;
    this.lastHitstun = move.hitstun;
    if (this.health <= 0) {
      this.fall(events);
      return 'ko';
    }
    this.setState('hurt');
    this.stateT = 0;
    events.push({ type: 'hit', x: this.x - this.facing * 26, y: this.y - 118, hard: move.damage >= 10 });
    return 'hit';
  }

  fall(events) {
    this.setState('ko');
    this.koT = 0;
    this.vx = Math.sign(this.x - 640) * 160;
    events.push({ type: 'ko', x: this.x, y: this.y - 90 });
  }

  win() {
    this.vx = 0;
    this.setState('win');
  }

  // One fixed step. `input` is {left,right,jump,block,jab,kick,bolt} with
  // edge-triggered attack keys; `foe` is the other fighter, for facing.
  update(dt, input, foe, events) {
    this.stateT += dt;
    if (this.flashT > 0) this.flashT -= dt;

    // Face the opponent whenever free to turn.
    if (!this.busy && this.alive) {
      this.facing = foe.x >= this.x ? 1 : -1;
    }

    switch (this.state) {
      case 'intro':
      case 'win':
        this.vx = 0;
        break;
      case 'ko': {
        this.koT += dt;
        this.vx *= Math.pow(0.02, dt);
        this.x += this.vx * dt;
        if (this.koT > 0.55) this.setState('down');
        break;
      }
      case 'down':
        this.vx = 0;
        break;
      case 'hurt': {
        const stun = this.lastHitstun ?? 0.26;
        this.x += this.vx * dt;
        this.vx *= Math.pow(0.001, dt);
        if (this.stateT >= stun) {
          this.setState('idle');
          this.vx = 0;
        }
        break;
      }
      case 'jab':
      case 'kick': {
        const move = MOVES[this.attack.kind];
        this.x += this.vx * dt;
        this.vx *= Math.pow(0.001, dt);
        if (this.stateT >= move.startup + move.active + move.recover) {
          this.setState('idle');
        }
        break;
      }
      default: {
        // idle / walk / jump / block — the controllable states.
        if (!this.alive) break;
        if (input.block && this.onGround) {
          if (this.state !== 'block') this.setState('block');
          this.vx = 0;
        } else {
          const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
          if (this.onGround) {
            if (dir !== 0) {
              this.setState('walk');
              this.vx = dir * WALK_SPEED;
              this.walkPhase += dt * 11;
            } else {
              this.setState('idle');
              this.vx = 0;
            }
          } else {
            this.vx += dir * WALK_SPEED * AIR_CONTROL * dt * 4;
            this.vx = Math.max(-WALK_SPEED, Math.min(WALK_SPEED, this.vx));
          }
          if (input.jump && this.onGround) {
            this.vy = -JUMP_SPEED;
            this.onGround = false;
            this.setState('jump');
            events.push({ type: 'dust', x: this.x, y: this.y, n: 6 });
          }
          if (input.jab) this.startAttack('jab');
          else if (input.kick) this.startAttack('kick');
          else if (input.bolt) {
            const bolt = this.fireBolt();
            if (bolt) events.push({ type: 'bolt', ...bolt });
          }
        }
        break;
      }
    }

    // Gravity and floor.
    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= FLOOR_Y) {
        this.y = FLOOR_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') this.setState('idle');
        events.push({ type: 'dust', x: this.x, y: this.y, n: 5 });
      }
    } else if (this.state === 'walk' || this.state === 'idle' || this.state === 'block') {
      this.x += this.vx * dt;
    }

    // Stay inside the arena.
    this.x = Math.max(ARENA.left, Math.min(ARENA.right, this.x));
    // Never let the two bodies overlap: push apart.
    const gap = (this.w / 2 + foe.w / 2) * 0.9;
    const dx = foe.x - this.x;
    if (Math.abs(dx) < gap && Math.abs(this.y - foe.y) < 120) {
      const push = (gap - Math.abs(dx)) / 2;
      const s = dx >= 0 ? 1 : -1;
      this.x -= s * push;
      foe.x += s * push;
      this.x = Math.max(ARENA.left, Math.min(ARENA.right, this.x));
      foe.x = Math.max(ARENA.left, Math.min(ARENA.right, foe.x));
    }
  }
}

export function makeFighters() {
  return [
    new Fighter(0, {
      name: 'EMBER', title: 'the Flame Duelist', element: 'ember',
      palette: null, // palette resolved from settings by element in render
    }),
    new Fighter(1, {
      name: 'FROST', title: 'the Glacial Blade', element: 'frost',
      palette: null,
    }),
  ];
}
