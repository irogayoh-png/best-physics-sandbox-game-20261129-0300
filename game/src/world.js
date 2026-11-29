// World building: every preset the player can spawn, and the opening
// scene. A preset is just points + sticks with a job: a tower that can
// stand, a bridge that can sag, a rover that can drive.
import { CONFIG, PALETTE } from './config.js';
import { makePoint, makeStick } from './physics.js';

export function boxAt(phys, cx, cy, w, h, opts = {}) {
  const hw = w / 2;
  const hh = h / 2;
  const color = opts.color ?? PALETTE.wood;
  const tl = phys.addPoint(makePoint(cx - hw, cy - hh, { color }));
  const tr = phys.addPoint(makePoint(cx + hw, cy - hh, { color }));
  const br = phys.addPoint(makePoint(cx + hw, cy + hh, { color }));
  const bl = phys.addPoint(makePoint(cx - hw, cy + hh, { color }));
  const brk = opts.breakAt ?? CONFIG.breakWood;
  for (const [a, b] of [[tl, tr], [tr, br], [br, bl], [bl, tl], [tl, br], [tr, bl]]) {
    phys.addStick(makeStick(a, b, { type: opts.type ?? 'wood', width: opts.width ?? 7, color, breakAt: brk }));
  }
  return { tl, tr, br, bl, kind: 'box' };
}

export function plankAt(phys, x1, y1, x2, y2, opts = {}) {
  const a = phys.addPoint(makePoint(x1, y1, { color: PALETTE.wood }));
  const b = phys.addPoint(makePoint(x2, y2, { color: PALETTE.wood }));
  phys.addStick(makeStick(a, b, {
    type: opts.type ?? 'wood', width: opts.width ?? 10,
    color: opts.color ?? PALETTE.wood, breakAt: opts.breakAt ?? CONFIG.breakWood,
  }));
  return { a, b, kind: 'plank' };
}

export function ballAt(phys, x, y, r = 18, opts = {}) {
  const ball = { x, y, px: x, py: y, r, angle: 0, spin: 0, color: opts.color ?? PALETTE.ball, kind: opts.kind ?? 'ball' };
  phys.balls.push(ball);
  return ball;
}

export function wheelAt(phys, x, y, r = 22) {
  const axle = phys.addPoint(makePoint(x, y, { color: PALETTE.wheel, r: 6 }));
  const ball = { x, y, px: x, py: y, r, angle: 0, spin: 0, color: PALETTE.wheel, kind: 'wheel', axle };
  phys.balls.push(ball);
  return { axle, ball };
}

export function springBetween(phys, a, b) {
  return phys.addStick(makeStick(a, b, { type: 'spring', width: 5, color: PALETTE.spring, breakAt: CONFIG.breakMetal }));
}

export function ropeBetween(phys, a, b) {
  return phys.addStick(makeStick(a, b, { type: 'rope', width: 3, color: PALETTE.rope, breakAt: CONFIG.breakRope }));
}

// A starter tower on the left meadow: three crates stacked edge to edge
// (no overlap, so they rest instead of falling through each other).
export function buildStarterTower(phys) {
  boxAt(phys, 210, 640, 90, 60);
  boxAt(phys, 210, 582, 80, 55);
  boxAt(phys, 210, 530, 70, 50);
  plankAt(phys, 150, 498, 270, 498, { width: 9 });
  ballAt(phys, 210, 458, 16, { color: PALETTE.gold });
}

// Red blocks on the high shelf: the Topple It target.
export function buildTargetShelf(phys) {
  const p = CONFIG.targetPlatform;
  for (let i = 0; i < 4; i++) {
    const b = boxAt(phys, p.x + 18 + i * 38, p.y - 30, 34, 34, { color: PALETTE.red, breakAt: CONFIG.breakWood });
    b.tl.kind = 'target'; b.tr.kind = 'target'; b.br.kind = 'target'; b.bl.kind = 'target';
  }
}

// A rover: chassis box plus two driven wheels. Drive it with A/D or arrows.
export function buildRover(phys, x = 120, y = 640) {
  const chassis = boxAt(phys, x, y - 28, 110, 34, { color: PALETTE.metal, type: 'metal', breakAt: CONFIG.breakMetal });
  const w1 = wheelAt(phys, x - 38, y);
  const w2 = wheelAt(phys, x + 38, y);
  phys.addStick(makeStick(chassis.bl, w1.axle, { type: 'metal', width: 5, color: PALETTE.metal, breakAt: CONFIG.breakMetal }));
  phys.addStick(makeStick(chassis.br, w2.axle, { type: 'metal', width: 5, color: PALETTE.metal, breakAt: CONFIG.breakMetal }));
  phys.addStick(makeStick(chassis.tl, w1.axle, { type: 'metal', width: 4, color: PALETTE.metal, breakAt: CONFIG.breakMetal }));
  phys.addStick(makeStick(chassis.tr, w2.axle, { type: 'metal', width: 4, color: PALETTE.metal, breakAt: CONFIG.breakMetal }));
  return { chassis, wheels: [w1, w2], kind: 'rover' };
}

// A ready-made bridge across the gap, sagging slightly under its own weight.
export function buildBridge(phys) {
  const gap = CONFIG.bridgeGap;
  const a = phys.addPoint(makePoint(gap.x0 - 10, gap.y, { pinned: true, color: PALETTE.woodDark }));
  const b = phys.addPoint(makePoint(gap.x1 + 10, gap.y, { pinned: true, color: PALETTE.woodDark }));
  let prev = a;
  const n = 7;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const p = phys.addPoint(makePoint(gap.x0 + (gap.x1 - gap.x0) * t, gap.y + 6, { color: PALETTE.wood }));
    phys.addStick(makeStick(prev, p, { type: 'wood', width: 8, color: PALETTE.wood }));
    prev = p;
  }
  phys.addStick(makeStick(prev, b, { type: 'wood', width: 8, color: PALETTE.wood }));
  return { a, b };
}

export function buildOpeningScene(phys) {
  buildStarterTower(phys);
  buildTargetShelf(phys);
  buildRover(phys, 70, 640);
  buildBridge(phys);
  ballAt(phys, 620, 620, 20, { color: PALETTE.ball });
}
