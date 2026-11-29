// Ember Clash — entry point. Boots the canvas, runs the fixed-step loop at
// 120 Hz, wires input and sound into the arena, and exposes two hooks the
// maker (and the test script) use:
//
//   window.__game  — the live Game: {arena, input, paused, step(dt)}
//   window.__shot  — pose a dossier screenshot: __shot('start'|'play'|'end')
//
// Sound is synthesized with Web Audio (no files): a thump for hits, a clink
// for blocks, a whoosh for bolts, a low boom for a K.O.

import { Arena } from './arena.js';
import { Input } from './input.js';
import { Painter } from './render.js';
import { applyShot } from './shots.js';
import { VIEW } from './settings.js';

const STEP = 1 / 120; // fixed simulation step

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    canvas.width = VIEW.w;
    canvas.height = VIEW.h;
    this.arena = new Arena();
    this.input = new Input();
    this.painter = new Painter();
    this.time = 0;
    this.acc = 0;
    this.last = 0;
    this.running = false;
    this.audio = null;
    this.frozen = false; // a posed shot stops the clock
  }

  attach() {
    this.input.attach(window);
    this.canvas.addEventListener('pointerdown', () => this.unlockAudio());
    window.addEventListener('keydown', () => this.unlockAudio(), { once: true });
  }

  unlockAudio() {
    if (this.audio) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.audio = new AC();
    } catch {
      this.audio = null;
    }
  }

  // Short synthesized blip: frequency slide + noise, no audio files.
  blip(freqA, freqB, dur, type, gain) {
    if (!this.audio || this.audio.state !== 'running') return;
    try {
      const t0 = this.audio.currentTime;
      const osc = this.audio.createOscillator();
      const g = this.audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqA, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t0 + dur);
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g).connect(this.audio.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Headless or muted: silence is fine.
    }
  }

  playEvent(ev) {
    switch (ev.type) {
      case 'hit': this.blip(ev.hard ? 220 : 300, 70, 0.14, 'triangle', 0.5); break;
      case 'block': this.blip(900, 500, 0.07, 'square', 0.18); break;
      case 'bolt': this.blip(500, 900, 0.18, 'sawtooth', 0.12); break;
      case 'ko': this.blip(160, 38, 0.6, 'sine', 0.7); break;
      case 'fight': this.blip(440, 660, 0.12, 'square', 0.2); break;
      case 'round': this.blip(330, 330, 0.1, 'square', 0.15); break;
      default: break;
    }
  }

  // Advance the simulation by exactly dt seconds (used by the loop and tests).
  step(dt) {
    const frame = this.input.frame();
    this.arena.update(dt, frame);
    for (const ev of this.arena.events) this.playEvent(ev);
    this.arena.events.length = 0;
    this.time += dt;
  }

  // Pose one of the dossier screenshots and freeze the frame.
  poseShot(name) {
    const ok = applyShot(this.arena, name);
    if (ok) {
      this.frozen = true;
      this.arena.events.length = 0;
      // One render pass so the canvas holds the posed frame.
      this.painter.draw(this.ctx, this.arena.snapshot(), this.time);
    }
    return ok;
  }

  frame(now) {
    if (!this.running) return;
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0);
    this.last = now;
    if (!this.frozen) {
      this.acc += dt;
      let n = 0;
      while (this.acc >= STEP && n < 10) {
        this.step(STEP);
        this.acc -= STEP;
        n += 1;
      }
      if (n === 10) this.acc = 0;
    }
    this.painter.draw(this.ctx, this.arena.snapshot(), this.time);
    requestAnimationFrame((t) => this.frame(t));
  }

  start() {
    this.attach();
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }
}

export function boot() {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);
  window.__game = game;
  window.__shot = (name) => game.poseShot(name);
  game.start();

  // ?shot=start|play|end poses a dossier screenshot right after boot.
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    // Let one frame paint first, then freeze on the pose.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { game.poseShot(shot); });
    });
  }
  return game;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
}
