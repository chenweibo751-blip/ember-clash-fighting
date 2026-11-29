// Ember Clash — input. Two keyboards on one screen: WASD + F/G/H for Ember,
// arrows + , . / for Frost, plus mouse click / Enter to start. The game loop
// reads `held` for movement and `pressed` (edge-triggered, consumed once per
// tick) for strikes and jumps, so a held key never auto-fires a punch.

const P1_KEYS = {
  KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'block',
  KeyF: 'jab', KeyG: 'kick', KeyH: 'bolt',
};
const P2_KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'block',
  Comma: 'jab', Period: 'kick', Slash: 'bolt',
};

const EMPTY = () => ({
  left: false, right: false, jump: false, block: false,
  jab: false, kick: false, bolt: false,
});

export class Input {
  constructor() {
    this.p1held = EMPTY();
    this.p2held = EMPTY();
    this.p1pressed = EMPTY();
    this.p2pressed = EMPTY();
    this.startPressed = false;
    this.onKeyDown = (ev) => {
      const p1 = P1_KEYS[ev.code];
      const p2 = P2_KEYS[ev.code];
      if (p1 || p2 || ev.code === 'Enter' || ev.code === 'Space') ev.preventDefault();
      if (p1 && !ev.repeat) {
        this.p1held[p1] = true;
        this.p1pressed[p1] = true;
      } else if (p1) {
        this.p1held[p1] = true;
      }
      if (p2 && !ev.repeat) {
        this.p2held[p2] = true;
        this.p2pressed[p2] = true;
      } else if (p2) {
        this.p2held[p2] = true;
      }
      if ((ev.code === 'Enter' || ev.code === 'Space') && !ev.repeat) this.startPressed = true;
    };
    this.onKeyUp = (ev) => {
      const p1 = P1_KEYS[ev.code];
      const p2 = P2_KEYS[ev.code];
      if (p1) this.p1held[p1] = false;
      if (p2) this.p2held[p2] = false;
    };
    this.onMouse = () => { this.startPressed = true; };
  }

  attach(target) {
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('mousedown', this.onMouse);
  }

  detach(target) {
    target.removeEventListener('keydown', this.onKeyDown);
    target.removeEventListener('keyup', this.onKeyUp);
    target.removeEventListener('mousedown', this.onMouse);
  }

  // Snapshot for one fixed tick: held keys plus this tick's fresh presses.
  // `start` is the click / Enter edge that begins a match.
  frame() {
    const snap = [
      {
        left: this.p1held.left, right: this.p1held.right,
        jump: this.p1pressed.jump, block: this.p1held.block,
        jab: this.p1pressed.jab, kick: this.p1pressed.kick, bolt: this.p1pressed.bolt,
      },
      {
        left: this.p2held.left, right: this.p2held.right,
        jump: this.p2pressed.jump, block: this.p2held.block,
        jab: this.p2pressed.jab, kick: this.p2pressed.kick, bolt: this.p2pressed.bolt,
      },
    ];
    snap.start = this.startPressed;
    this.p1pressed = EMPTY();
    this.p2pressed = EMPTY();
    this.startPressed = false;
    return snap;
  }
}

// A no-op input for tests and screenshots: every key released, never starts.
export function emptyInputs() {
  const snap = [EMPTY(), EMPTY()];
  snap.start = false;
  return snap;
}
