// Verlet point-and-stick physics. No library: points carry their own
// previous position, sticks pull them back to rest length, and a few
// relaxation passes per substep keep structures stiff without exploding.
// This is what makes a tower stand, sag, then snap joint by joint.
import { CONFIG } from './config.js';

export function makePoint(x, y, opts = {}) {
  return {
    x, y, px: x, py: y,
    pinned: !!opts.pinned,
    r: opts.r ?? 5,
    mass: opts.mass ?? 1,
    kind: opts.kind ?? 'joint',
    color: opts.color ?? '#333',
    id: opts.id ?? 0,
  };
}

export function makeStick(a, b, opts = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    a, b,
    rest: Math.hypot(dx, dy) || 1,
    type: opts.type ?? 'wood',
    width: opts.width ?? 6,
    color: opts.color ?? '#b07a3f',
    breakAt: opts.breakAt ?? CONFIG.breakWood,
    strain: 0,
    broken: false,
  };
}

export class Physics {
  constructor() {
    this.points = [];
    this.sticks = [];
    this.balls = [];
    this.wind = 0;
    this.gravityScale = 1;
    this.nextId = 1;
    this.events = [];
  }

  addPoint(p) { p.id = this.nextId++; this.points.push(p); return p; }
  addStick(s) { this.sticks.push(s); return s; }
  clear() { this.points = []; this.sticks = []; this.balls = []; this.events = []; }

  // One fixed step, split into substeps for stability when things go wild.
  step(dt) {
    const sub = CONFIG.substeps;
    const h = dt / sub;
    for (let i = 0; i < sub; i++) {
      this.integrate(h);
      for (let j = 0; j < CONFIG.iterations; j++) this.relax();
      this.collide();
    }
    this.breakOverstressed();
  }

  integrate(h) {
    const g = CONFIG.gravity * this.gravityScale;
    for (const p of this.points) {
      if (p.pinned) { p.px = p.x; p.py = p.y; continue; }
      const vx = (p.x - p.px) * CONFIG.airDrag;
      const vy = (p.y - p.py) * CONFIG.airDrag;
      p.px = p.x; p.py = p.y;
      p.x += vx + this.wind * h * h * 40;
      p.y += vy + g * h * h;
    }
    for (const b of this.balls) {
      if (b.pinned) continue;
      const vx = (b.x - b.px) * CONFIG.airDrag;
      const vy = (b.y - b.py) * CONFIG.airDrag;
      b.px = b.x; b.py = b.y;
      b.x += vx + this.wind * h * h * 30;
      b.y += vy + g * h * h;
      b.angle = (b.angle ?? 0) + (b.spin ?? 0) * h;
    }
  }

  relax() {
    for (const s of this.sticks) {
      if (s.broken) continue;
      const dx = s.b.x - s.a.x;
      const dy = s.b.y - s.a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const diff = (dist - s.rest) / dist;
      s.strain = Math.abs(dist - s.rest) / s.rest;
      const wa = s.a.pinned ? 0 : 1 / s.a.mass;
      const wb = s.b.pinned ? 0 : 1 / s.b.mass;
      const sum = wa + wb;
      if (!sum) continue;
      const k = s.type === 'rope' ? (dist > s.rest ? 0.5 : 0) : 0.5;
      const ox = dx * diff * k;
      const oy = dy * diff * k;
      if (!s.a.pinned) { s.a.x += ox * (wa / sum); s.a.y += oy * (wa / sum); }
      if (!s.b.pinned) { s.b.x -= ox * (wb / sum); s.b.y -= oy * (wb / sum); }
    }
    // Keep ball centres glued to their axle point, if they have one.
    for (const b of this.balls) {
      if (b.axle) { b.x = b.axle.x; b.y = b.axle.y; }
    }
  }

  collide() {
    const groundY = CONFIG.groundY;
    const gap = CONFIG.bridgeGap;
    const shelf = CONFIG.targetPlatform;
    for (const p of this.points) {
      if (p.pinned) continue;
      const overGap = p.x > gap.x0 && p.x < gap.x1;
      let floor = overGap ? groundY + 220 : groundY;
      // The high shelf is a real platform: blocks rest on it, not through it.
      if (p.x > shelf.x && p.x < shelf.x + shelf.w && p.y < shelf.y + 30 && p.y + p.r > shelf.y) floor = shelf.y;
      if (p.y + p.r > floor) {
        p.y = floor - p.r;
        // Friction: kill some sideways drift on landing.
        const vx = p.x - p.px;
        p.px = p.x - vx * 0.55;
        p.py = p.y;
      }
      if (p.x < p.r) { p.x = p.r; }
      if (p.x > CONFIG.width - p.r) { p.x = CONFIG.width - p.r; }
      if (p.y < p.r) { p.y = p.r; }
    }
    for (const b of this.balls) {
      const overGap = b.x > gap.x0 && b.x < gap.x1;
      let floor = overGap ? groundY + 220 : groundY;
      if (b.x > shelf.x && b.x < shelf.x + shelf.w && b.y < shelf.y + 30 && b.y + b.r > shelf.y) floor = shelf.y;
      if (b.y + b.r > floor) {
        const impact = Math.abs(b.y - b.py);
        b.y = floor - b.r;
        b.py = b.y + (b.y - b.py) * -0.42;
        b.spin = (b.x - b.px) * 0.02;
        if (impact > 7) this.events.push({ type: 'thud', x: b.x, y: floor, power: impact });
      }
      if (b.x < b.r) { b.x = b.r; b.px = b.x; }
      if (b.x > CONFIG.width - b.r) { b.x = CONFIG.width - b.r; b.px = b.x; }
    }
    // Point-vs-point separation, so stacked crates rest on each other
    // instead of passing through and tipping the tower over.
    for (let i = 0; i < this.points.length; i++) {
      for (let j = i + 1; j < this.points.length; j++) {
        const a = this.points[i];
        const b = this.points[j];
        if (a.pinned && b.pinned) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = 4;
        if (d > 0.01 && d < min) {
          const push = (min - d) / 2;
          const nx = dx / d;
          const ny = dy / d;
          if (!a.pinned) { a.x -= nx * push; a.y -= ny * push; }
          if (!b.pinned) { b.x += nx * push; b.y += ny * push; }
        }
      }
    }
    // Point-vs-ball separation, so balls push structures instead of passing through.
    // A wheel's own axle is exempt: it sits at the ball's centre by design.
    for (const b of this.balls) {
      if (b.kind === 'wheel') continue;
      for (const p of this.points) {
        if (p.pinned || p === b.axle) continue;
        const dx = p.x - b.x;
        const dy = p.y - b.y;
        const d = Math.hypot(dx, dy);
        const min = b.r + p.r;
        if (d > 0.01 && d < min) {
          const push = (min - d) / 2;
          const nx = dx / d;
          const ny = dy / d;
          p.x += nx * push; p.y += ny * push;
          b.x -= nx * push * 0.4; b.y -= ny * push * 0.4;
        }
      }
    }
  }

  breakOverstressed() {
    for (const s of this.sticks) {
      if (s.broken) continue;
      if (s.strain > s.breakAt) {
        s.broken = true;
        this.events.push({ type: 'snap', x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2, power: s.strain });
      }
    }
    this.sticks = this.sticks.filter((s) => !s.broken);
  }

  blast(x, y, radius, power) {
    for (const p of this.points) {
      if (p.pinned) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < radius) {
        const f = (1 - d / radius) * power;
        p.px -= (dx / d) * f;
        p.py -= (dy / d) * f - f * 0.4;
      }
    }
    for (const b of this.balls) {
      const dx = b.x - x;
      const dy = b.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < radius) {
        const f = (1 - d / radius) * power;
        b.px -= (dx / d) * f;
        b.py -= (dy / d) * f - f * 0.4;
      }
    }
    this.events.push({ type: 'blast', x, y, power });
  }
}
