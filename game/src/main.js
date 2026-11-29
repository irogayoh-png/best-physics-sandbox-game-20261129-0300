// ToppleWorks — game loop and rules. Builds on physics.js and world.js:
// placing parts, driving the rover, scoring the four missions, and
// keeping the simulation fair when the scene gets chaotic.
import { CONFIG, MISSIONS, PALETTE } from './config.js';
import { Physics, makePoint, makeStick } from './physics.js';
import { buildOpeningScene, buildRover, buildStarterTower, ballAt, boxAt, plankAt, wheelAt, springBetween, ropeBetween } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1');

export const game = {
  phys: new Physics(),
  state: { tool: 'beam', budget: CONFIG.budget, score: 0, paused: false, message: '', parts: 0, windOn: false },
  missions: MISSIONS.map((m) => ({ ...m })),
  rover: null,
  input: null,
  renderer: null,
  audio: createAudio(),
  time: 0,
  last: 0,

  nearestPoint(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const p of this.phys.points) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  },

  spend(cost) {
    if (this.state.budget < cost) { this.say('Out of budget — erase something (0) or reset (R)'); return false; }
    this.state.budget -= cost;
    return true;
  },

  say(msg) {
    this.state.message = msg;
    if (statusEl) statusEl.textContent = msg;
    clearTimeout(this._msgTimer);
    this._msgTimer = setTimeout(() => { this.state.message = ''; }, 4000);
  },

  placeAt(tool, x, y) {
    if (tool === 'ball') {
      if (!this.spend(CONFIG.cost.ball)) return;
      ballAt(this.phys, x, y, 18);
    } else if (tool === 'box') {
      if (!this.spend(CONFIG.cost.box)) return;
      boxAt(this.phys, x, y, 64, 48);
    } else if (tool === 'wheel') {
      if (!this.spend(CONFIG.cost.wheel)) return;
      wheelAt(this.phys, x, y, 22);
    } else if (tool === 'grab') {
      return;
    }
    this.state.parts++;
    this.audio.place();
  },

  placeDrag(tool, x1, y1, x2, y2) {
    if (tool === 'beam' || tool === 'plank') {
      if (!this.spend(CONFIG.cost.beam)) return;
      plankAt(this.phys, x1, y1, x2, y2, { width: tool === 'plank' ? 12 : 7 });
    } else if (tool === 'spring') {
      if (!this.spend(CONFIG.cost.spring)) return;
      const a = this.nearestPoint(x1, y1, 40) || this.phys.addPoint(makePoint(x1, y1, {}));
      const b = this.nearestPoint(x2, y2, 40) || this.phys.addPoint(makePoint(x2, y2, {}));
      springBetween(this.phys, a, b);
    } else if (tool === 'rope') {
      if (!this.spend(CONFIG.cost.rope)) return;
      const a = this.nearestPoint(x1, y1, 40) || this.phys.addPoint(makePoint(x1, y1, {}));
      const b = this.nearestPoint(x2, y2, 40) || this.phys.addPoint(makePoint(x2, y2, {}));
      ropeBetween(this.phys, a, b);
      // A rope sags: add a middle joint so it hangs instead of staying straight.
      const mid = this.phys.addPoint(makePoint((x1 + x2) / 2, (y1 + y2) / 2 + 26, {}));
      ropeBetween(this.phys, a, mid);
      ropeBetween(this.phys, mid, b);
    }
    this.state.parts++;
    this.audio.place();
  },

  eraseAt(x, y) {
    const p = this.nearestPoint(x, y, 30);
    if (p) {
      this.phys.points = this.phys.points.filter((q) => q !== p);
      this.phys.sticks = this.phys.sticks.filter((s) => s.a !== p && s.b !== p);
      this.state.budget = Math.min(CONFIG.budget, this.state.budget + 1);
      this.say('Part removed — budget refunded');
      return;
    }
    let best = null;
    let bestD = 40;
    for (const b of this.phys.balls) {
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < bestD) { bestD = d; best = b; }
    }
    if (best) {
      this.phys.balls = this.phys.balls.filter((b) => b !== best);
      this.state.budget = Math.min(CONFIG.budget, this.state.budget + 1);
    }
  },

  anchorAt(x, y) {
    const p = this.nearestPoint(x, y, 30);
    if (p) { p.pinned = !p.pinned; this.say(p.pinned ? 'Joint pinned to the sky' : 'Joint freed'); }
  },

  bombAt(x, y) {
    if (!this.spend(CONFIG.cost.bomb)) return;
    this.phys.blast(x, y, 240, 16);
    this.renderer.shakeIt(14);
    this.renderer.addParticles(x, y, 26, '#ff9a3c');
    this.audio.boom();
    this.say('BOOM — did anything survive?');
  },

  toolbarClick(x, y) {
    if (y < CONFIG.height - 64) return false;
    const idx = Math.floor((x - 12) / 122);
    const tools = ['beam', 'plank', 'ball', 'box', 'wheel', 'spring', 'rope', 'anchor', 'bomb', 'erase'];
    if (idx >= 0 && idx < tools.length) {
      this.state.tool = tools[idx];
      this.audio.unlock();
      return true;
    }
    return false;
  },

  spawnPreset(kind) {
    if (kind === 'rover') {
      this.rover = buildRover(this.phys, 120, 640);
      this.say('Rover ready — drive with A / D or arrow keys');
    } else if (kind === 'tower') {
      buildStarterTower(this.phys);
      this.say('Starter tower built — now make it taller');
    }
  },

  resetScene() {
    this.phys.clear();
    this.missions = MISSIONS.map((m) => ({ ...m }));
    this.state.budget = CONFIG.budget;
    this.state.score = 0;
    this.state.parts = 0;
    buildOpeningScene(this.phys);
    this.rover = this.findRover();
    this.say('Fresh yard — tower, rover, bridge and shelf rebuilt');
  },

  clearBuilt() {
    this.phys.clear();
    this.state.budget = CONFIG.budget;
    this.state.parts = 0;
    this.say('Yard cleared — build from nothing');
  },

  findRover() {
    // The rover is the pair of wheels whose axles are linked to a chassis.
    return this.phys.balls.some((b) => b.kind === 'wheel') ? { wheels: this.phys.balls.filter((b) => b.kind === 'wheel') } : null;
  },

  togglePause() { this.state.paused = !this.state.paused; },
  toggleWind() {
    this.state.windOn = !this.state.windOn;
    this.phys.wind = this.state.windOn ? 60 : 0;
    this.say(this.state.windOn ? 'Wind on — watch the tall stuff' : 'Wind off');
  },
  cycleMission() {
    const i = this.missions.findIndex((m) => !m.done);
    this.say(i === -1 ? 'All missions done!' : `Next mission: ${this.missions[i].name} — ${this.missions[i].goal}`);
  },

  stepFixed(n) {
    for (let i = 0; i < n; i++) this.phys.step(1 / 60);
  },

  checkMissions() {
    const [tower, bridge, launch, topple] = this.missions;
    if (!tower.done) {
      const high = this.phys.points.some((p) => p.y < CONFIG.towerLineY && p.x > 60 && p.x < 560);
      if (high) { tower.done = true; this.state.score += 120; this.audio.chime(); this.say('★ SKY TOWER clear! +120'); }
    }
    if (!bridge.done) {
      const crossed = this.phys.balls.some((b) => b.x > CONFIG.bridgeGap.x1 + 20 && b.y > CONFIG.groundY - 80);
      if (crossed) { bridge.done = true; this.state.score += 120; this.audio.chime(); this.say('★ GAP BRIDGE clear! +120'); }
    }
    if (!launch.done) {
      const past = this.phys.balls.some((b) => b.kind === 'wheel' && b.x > CONFIG.flagX - 20);
      if (past) { launch.done = true; this.state.score += 120; this.audio.chime(); this.say('★ LAUNCH RUN clear! +120'); }
    }
    if (!topple.done) {
      const shelf = this.phys.points.filter((p) => p.kind === 'target');
      const still = shelf.filter((p) => Math.abs(p.y - (CONFIG.targetPlatform.y - 30)) < 60 && p.x > CONFIG.targetPlatform.x - 80 && p.x < CONFIG.targetPlatform.x + 240).length;
      if (shelf.length > 0 && still === 0) { topple.done = true; this.state.score += 120; this.audio.chime(); this.say('★ TOPPLE IT clear! +120'); }
    }
  },

  drive(dt) {
    const keys = this.input.keys;
    const left = keys.has('a') || keys.has('arrowleft');
    const right = keys.has('d') || keys.has('arrowright');
    if (!left && !right) return;
    const dir = right ? 1 : -1;
    for (const b of this.phys.balls) {
      if (b.kind !== 'wheel') continue;
      b.spin = dir * 7;
      b.px -= dir * 2.2;
    }
  },

  drainEvents() {
    for (const e of this.phys.events) {
      if (e.type === 'thud') { this.audio.thud(e.power); this.renderer.addParticles(e.x, e.y, 4, '#c9b18a'); }
      if (e.type === 'snap') { this.audio.snap(); this.renderer.addParticles(e.x, e.y, 10, '#b07a3f'); this.state.score = Math.max(0, this.state.score - 2); }
      if (e.type === 'blast') { this.renderer.shakeIt(10); }
    }
    this.phys.events = [];
  },

  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
    this.last = now;
    if (!this.state.paused) {
      this.time += dt;
      this.drive(dt);
      this.phys.step(dt);
      this.drainEvents();
      this.checkMissions();
    }
    const drag = this.input.dragStart
      ? { x: this.input.dragStart.x, y: this.input.dragStart.y, x2: this.input.mouse.x, y2: this.input.mouse.y }
      : null;
    this.renderer.draw(this.state, this.phys, this.missions, this.time, dt, drag);
  },

  start() {
    this.renderer = createRenderer(canvas);
    buildOpeningScene(this.phys);
    this.rover = this.findRover();
    this.input = createInput(canvas, this);
    if (shotName && ['start', 'collapse', 'flight', 'complete'].includes(shotName)) {
      stageShot(this, shotName);
      this.renderer.draw(this.state, this.phys, this.missions, 1, 0.016, null);
      return;
    }
    this.say('Welcome to ToppleWorks — drag a beam, build a tower, break it, rebuild it');
    requestAnimationFrame((t) => this.frame(t));
  },
};

game.start();
