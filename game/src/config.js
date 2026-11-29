// ToppleWorks — tunables in one place. Every number the physics, the
// missions and the renderer share lives here, so tuning never means
// hunting through three files for the same constant.
export const CONFIG = {
  width: 1280,
  height: 800,
  groundY: 700,
  gravity: 980,
  airDrag: 0.998,
  substeps: 3,
  iterations: 9,
  maxParts: 220,
  maxPoints: 600,
  // A stick snaps when its stretch passes this ratio of its rest length.
  breakWood: 0.22,
  breakMetal: 0.34,
  breakRope: 0.45,
  // Strain above this ratio paints the stick amber, then red.
  warnStrain: 0.07,
  // Mission targets.
  towerLineY: 300,
  bridgeGap: { x0: 760, x1: 1000, y: 700 },
  flagX: 1180,
  targetPlatform: { x: 980, y: 560, w: 160, h: 18 },
  // Costs keep the sandbox honest: nothing is free to spam forever.
  cost: { beam: 1, plank: 1, ball: 2, box: 2, wheel: 3, spring: 2, rope: 1, anchor: 0, bomb: 4 },
  budget: 60,
};

export const TOOLS = [
  { key: '1', id: 'beam', name: 'Beam', hint: 'Drag: two ends' },
  { key: '2', id: 'plank', name: 'Plank', hint: 'Drag: thick' },
  { key: '3', id: 'ball', name: 'Ball', hint: 'Click: drop' },
  { key: '4', id: 'box', name: 'Box', hint: 'Click: crate' },
  { key: '5', id: 'wheel', name: 'Wheel', hint: 'Click: roll' },
  { key: '6', id: 'spring', name: 'Spring', hint: 'Drag: bouncy' },
  { key: '7', id: 'rope', name: 'Rope', hint: 'Drag: sags' },
  { key: '8', id: 'anchor', name: 'Anchor', hint: 'Click: pin' },
  { key: '9', id: 'bomb', name: 'Boom', hint: 'Click: blast' },
  { key: '0', id: 'erase', name: 'Erase', hint: 'Click: remove' },
];

export const MISSIONS = [
  { id: 'tower', name: 'Sky Tower', goal: 'Build above the gold line', done: false },
  { id: 'bridge', name: 'Gap Bridge', goal: 'Span the gap, roll a ball across', done: false },
  { id: 'launch', name: 'Launch Run', goal: 'Drive the rover past the flag', done: false },
  { id: 'topple', name: 'Topple It', goal: 'Knock every red block off the shelf', done: false },
];

export const PALETTE = {
  skyTop: '#7ec8f7',
  skyMid: '#bfe6fb',
  skyBot: '#ffe9b8',
  ground: '#8a6b46',
  grass: '#5da24a',
  wood: '#b07a3f',
  woodDark: '#7d5527',
  metal: '#7f8ea3',
  rope: '#d9c27a',
  spring: '#e25f7a',
  ball: '#3f6fb0',
  wheel: '#2e2a26',
  red: '#d64545',
  gold: '#f2b705',
};
