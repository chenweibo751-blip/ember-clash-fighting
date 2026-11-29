// Ember Clash — the arena. Owns everything that is not one fighter: the bolts
// flying across the screen, the sparks and dust, the screen shake, the clock,
// and the round / match flow (intro → fight → K.O. → winner). The fighters
// live in fighters.js; this file makes them fight.

import {
  ARENA,
  FLOOR_Y,
  MAX_HEALTH,
  METER_MAX,
  METER_ON_DEAL,
  METER_ON_TAKE,
  MOVES,
  PHASE,
  ROUND_TIME,
  ROUNDS_TO_WIN,
  VIEW,
} from './settings.js';
import { makeFighters } from './fighters.js';

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Arena {
  constructor() {
    this.fighters = makeFighters();
    this.phase = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.phaseT = 0;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.timeScale = 1;
    this.slowmoT = 0;
    this.bolts = []; // {x, y, vx, owner, element}
    this.particles = []; // {x, y, vx, vy, life, maxLife, size, color, kind, grav}
    this.shake = 0; // trauma 0..1, decays
    this.banner = null; // {text, sub, t, dur}
    this.winner = null; // fighter who took the match
    this.roundWinner = null;
    this.events = []; // drained by main.js each frame for sound
    this.embers = []; // ambient floating embers, always drifting
    this.emberClock = 0;
    for (let i = 0; i < 26; i++) this.spawnEmber(true);
  }

  get p1() { return this.fighters[0]; }
  get p2() { return this.fighters[1]; }

  spawnEmber(anywhere) {
    this.embers.push({
      x: Math.random() * VIEW.w,
      y: anywhere ? Math.random() * VIEW.h : VIEW.h + 10,
      vy: -(12 + Math.random() * 26),
      vx: (Math.random() - 0.5) * 14,
      size: 1 + Math.random() * 2.4,
      warm: Math.random() < 0.6,
      tw: Math.random() * Math.PI * 2,
    });
  }

  burst(x, y, n, colors, speed, kind = 'spark', grav = 500) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.65);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - speed * 0.25,
        life: 0.25 + Math.random() * 0.35,
        maxLife: 0.6,
        size: 2 + Math.random() * 3.5,
        color: colors[(Math.random() * colors.length) | 0],
        kind,
        grav,
      });
    }
  }

  dust(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 44,
        y: y - Math.random() * 6,
        vx: (Math.random() - 0.5) * 120,
        vy: -(20 + Math.random() * 60),
        life: 0.3 + Math.random() * 0.3,
        maxLife: 0.6,
        size: 3 + Math.random() * 5,
        color: '#8a7a68',
        kind: 'dust',
        grav: -40,
      });
    }
  }

  addShake(amount) {
    this.shake = Math.min(1, this.shake + amount);
  }

  showBanner(text, sub, dur) {
    this.banner = { text, sub: sub || '', t: 0, dur };
  }

  startMatch() {
    this.round = 1;
    this.fighters.forEach((f) => { f.roundsWon = 0; });
    this.winner = null;
    this.startRound();
  }

  startRound() {
    this.bolts = [];
    this.particles = [];
    this.timer = ROUND_TIME;
    this.timeScale = 1;
    this.slowmoT = 0;
    this.roundWinner = null;
    this.p1.resetForRound(380);
    this.p2.resetForRound(900);
    this.phase = 'intro';
    this.phaseT = 0;
    this.showBanner(`ROUND ${this.round}`, '', PHASE.intro);
    this.events.push({ type: 'round', n: this.round });
  }

  backToTitle() {
    this.phase = 'title';
    this.phaseT = 0;
    this.winner = null;
    this.round = 1;
    this.fighters.forEach((f) => { f.roundsWon = 0; });
    this.p1.resetForRound(380);
    this.p2.resetForRound(900);
    this.p1.setState('idle');
    this.p2.setState('idle');
  }

  // Resolve one melee swing against the opponent.
  resolveMelee(attacker, defender) {
    const box = attacker.attackBox();
    if (!box || attacker.attackHit) return;
    if (!rectsOverlap(box, defender.hurtbox())) return;
    attacker.attackHit = true;
    const move = MOVES[attacker.attack.kind];
    const before = defender.health;
    const result = defender.takeHit(move, attacker.x, this.events);
    attacker.meter = Math.min(METER_MAX, attacker.meter + move.meter);
    defender.meter = Math.min(METER_MAX, defender.meter + METER_ON_TAKE);
    if (result === 'hit') {
      this.addShake(move.damage >= 10 ? 0.55 : 0.3);
      this.burst(box.x + (attacker.facing > 0 ? box.w : 0), box.y + box.h / 2, move.damage >= 10 ? 16 : 10,
        attacker.element === 'ember'
          ? ['#ffd166', '#ff7a1a', '#fff3c4']
          : ['#bfe9ff', '#5ec8f2', '#ffffff'], 320);
    } else if (result === 'blocked') {
      this.addShake(0.12);
      this.burst(box.x + (attacker.facing > 0 ? box.w : 0), box.y + box.h / 2, 6,
        ['#cfe8ff', '#ffffff', '#8fb8d8'], 180);
    } else if (result === 'ko') {
      this.endRound(attacker, defender);
    }
    if (before > 0 && defender.health <= 0 && result !== 'ko') this.endRound(attacker, defender);
  }

  resolveBoltHit(bolt, defender) {
    const r = MOVES.bolt.radius;
    const box = { x: bolt.x - r, y: bolt.y - r, w: r * 2, h: r * 2 };
    if (!rectsOverlap(box, defender.hurtbox())) return false;
    const move = MOVES.bolt;
    const result = defender.takeHit(move, bolt.x - bolt.vx, this.events);
    defender.meter = Math.min(METER_MAX, defender.meter + METER_ON_TAKE);
    if (result === 'hit') {
      this.addShake(0.4);
      this.burst(bolt.x, bolt.y, 14,
        bolt.element === 'ember' ? ['#ffd166', '#ff7a1a', '#fff3c4'] : ['#bfe9ff', '#5ec8f2', '#ffffff'], 300);
    } else if (result === 'blocked') {
      this.burst(bolt.x, bolt.y, 6, ['#cfe8ff', '#ffffff', '#8fb8d8'], 170);
    } else if (result === 'ko') {
      this.endRound(this.fighters[bolt.owner], defender);
    }
    return true;
  }

  endRound(winner, loser) {
    if (this.phase !== 'fight') return;
    this.roundWinner = winner;
    winner.roundsWon += 1;
    winner.win();
    this.phase = 'roundEnd';
    this.phaseT = 0;
    this.slowmoT = PHASE.koSlowmo;
    this.timeScale = 0.25;
    this.addShake(1);
    this.showBanner('K.O.', `${winner.name} TAKES ROUND ${this.round}`, PHASE.koSlowmo + PHASE.roundEnd);
    this.events.push({ type: 'ko', x: loser.x, y: loser.y - 90 });
  }

  endRoundOnTime() {
    if (this.phase !== 'fight') return;
    const [a, b] = this.fighters;
    if (a.health === b.health) {
      // A drawn round is replayed: nobody scores, clock resets.
      this.showBanner('DRAW', 'ROUND REPLAYED', 1.6);
      this.phase = 'roundEnd';
      this.phaseT = 0;
      this.roundWinner = null;
      this.events.push({ type: 'draw' });
      return;
    }
    const winner = a.health > b.health ? a : b;
    const loser = winner === a ? b : a;
    loser.fall(this.events);
    this.roundWinner = winner;
    winner.roundsWon += 1;
    winner.win();
    this.phase = 'roundEnd';
    this.phaseT = 0;
    this.slowmoT = PHASE.koSlowmo;
    this.timeScale = 0.25;
    this.addShake(0.8);
    this.showBanner('TIME UP', `${winner.name} TAKES ROUND ${this.round}`, PHASE.koSlowmo + PHASE.roundEnd);
    this.events.push({ type: 'timeup' });
  }

  // One fixed step of the whole arena. `inputs` is [p1input, p2input].
  update(rawDt, inputs) {
    // Slow motion eases back to full speed.
    if (this.slowmoT > 0) {
      this.slowmoT -= rawDt;
      if (this.slowmoT <= 0) this.timeScale = 1;
    }
    const dt = rawDt * this.timeScale;
    this.phaseT += dt;

    // Ambient embers drift forever, in every phase.
    this.emberClock += dt;
    if (this.emberClock > 0.25) {
      this.emberClock = 0;
      this.spawnEmber(false);
    }
    for (const e of this.embers) {
      e.y += e.vy * dt;
      e.x += e.vx * dt + Math.sin(this.phaseT * 2 + e.tw) * 8 * dt;
      e.tw += dt;
    }
    this.embers = this.embers.filter((e) => e.y > -12);

    // Particles age out.
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.grav * dt;
      if (p.y > FLOOR_Y - 2 && p.kind === 'spark') { p.y = FLOOR_Y - 2; p.vy *= -0.4; }
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    if (this.banner) {
      this.banner.t += rawDt;
      if (this.banner.t > this.banner.dur) this.banner = null;
    }
    this.shake = Math.max(0, this.shake - rawDt * 1.6);

    switch (this.phase) {
      case 'title': {
        // Idle sway on the title screen; a click or Enter starts the match.
        this.p1.update(dt, { left: false, right: false, jump: false, block: false, jab: false, kick: false, bolt: false }, this.p2, this.events);
        this.p2.update(dt, { left: false, right: false, jump: false, block: false, jab: false, kick: false, bolt: false }, this.p1, this.events);
        if (inputs.start) this.startMatch();
        break;
      }
      case 'intro': {
        if (this.phaseT >= PHASE.intro) {
          this.phase = 'fight';
          this.phaseT = 0;
          this.showBanner('FIGHT!', '', PHASE.fightCall);
          this.p1.setState('idle');
          this.p2.setState('idle');
          this.events.push({ type: 'fight' });
        }
        break;
      }
      case 'fight': {
        this.timer -= dt;
        if (this.timer <= 0) {
          this.timer = 0;
          this.endRoundOnTime();
          break;
        }
        this.p1.update(dt, inputs[0], this.p2, this.events);
        this.p2.update(dt, inputs[1], this.p1, this.events);
        this.resolveMelee(this.p1, this.p2);
        this.resolveMelee(this.p2, this.p1);
        this.updateBolts(dt);
        break;
      }
      case 'roundEnd': {
        this.p1.update(dt, { left: false, right: false, jump: false, block: false, jab: false, kick: false, bolt: false }, this.p2, this.events);
        this.p2.update(dt, { left: false, right: false, jump: false, block: false, jab: false, kick: false, bolt: false }, this.p1, this.events);
        this.updateBolts(dt);
        if (this.phaseT >= PHASE.koSlowmo + PHASE.roundEnd) {
          if (this.roundWinner && this.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
            this.winner = this.roundWinner;
            this.phase = 'matchEnd';
            this.phaseT = 0;
            this.showBanner(`${this.winner.name} WINS`, 'CHAMPION OF THE EMBER ARENA', PHASE.matchEnd);
            this.events.push({ type: 'matchend', winner: this.winner.slot });
          } else {
            this.round += 1;
            this.startRound();
          }
        }
        break;
      }
      case 'matchEnd': {
        if (this.phaseT >= PHASE.matchEnd || inputs.start) this.backToTitle();
        break;
      }
      default:
        break;
    }

    // Drain fighter-local events (dust, bolts) into the arena list.
    // (Fighter.update pushes straight into this.events already.)
  }

  updateBolts(dt) {
    for (const bolt of this.bolts) {
      bolt.x += bolt.vx * dt;
      // A bolt dies sparkling when it meets the enemy bolt.
      for (const other of this.bolts) {
        if (other !== bolt && other.owner !== bolt.owner && Math.abs(other.x - bolt.x) < 36 && Math.abs(other.y - bolt.y) < 36) {
          bolt.dead = true;
          other.dead = true;
          this.burst(bolt.x, bolt.y, 12, ['#ffd166', '#bfe9ff', '#ffffff'], 260);
        }
      }
      if (bolt.dead) continue;
      const foe = this.fighters[bolt.owner === 0 ? 1 : 0];
      if (foe.alive && this.resolveBoltHit(bolt, foe)) bolt.dead = true;
      if (bolt.x < -40 || bolt.x > VIEW.w + 40) bolt.dead = true;
    }
    this.bolts = this.bolts.filter((b) => !b.dead);
    // Collect bolts the fighters just cast.
    for (const ev of this.events) {
      if (ev.type === 'bolt') {
        this.bolts.push({ x: ev.x, y: ev.y, vx: ev.vx, owner: ev.owner, element: ev.element });
        this.burst(ev.x, ev.y, 8, ev.element === 'ember' ? ['#ff7a1a', '#ffd166'] : ['#5ec8f2', '#bfe9ff'], 140, 'spark', 0);
      }
    }
  }

  // Snapshot the arena for the renderer / tests.
  snapshot() {
    return {
      phase: this.phase,
      phaseT: this.phaseT,
      round: this.round,
      timer: Math.max(0, Math.ceil(this.timer)),
      fighters: this.fighters,
      bolts: this.bolts,
      particles: this.particles,
      embers: this.embers,
      shake: this.shake,
      banner: this.banner,
      winner: this.winner,
      roundWinner: this.roundWinner,
    };
  }
}
