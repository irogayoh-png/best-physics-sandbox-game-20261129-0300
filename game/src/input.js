// Input: mouse placement and dragging, keyboard tools and shortcuts.
// The mouse is the builder's hand: drag to draw a beam, click to drop a
// ball, grab any joint and pull it. The keyboard picks tools and drives.
import { CONFIG, TOOLS } from './config.js';

export function createInput(canvas, game) {
  const input = {
    mouse: { x: 0, y: 0, down: false },
    dragStart: null,
    grabbed: null,
    keys: new Set(),
  };

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * CONFIG.width,
      y: ((e.clientY - r.top) / r.height) * CONFIG.height,
    };
  }

  canvas.addEventListener('mousedown', (e) => {
    const p = pos(e);
    input.mouse = { ...p, down: true };
    // Toolbar clicks live in screen space; the game handles them first.
    if (game.toolbarClick(p.x, p.y)) return;
    if (game.state.tool === 'erase') { game.eraseAt(p.x, p.y); return; }
    if (game.state.tool === 'anchor') { game.anchorAt(p.x, p.y); return; }
    if (game.state.tool === 'bomb') { game.bombAt(p.x, p.y); return; }
    const near = game.nearestPoint(p.x, p.y, 26);
    if (near && game.state.tool === 'grab') { input.grabbed = near; return; }
    if (['beam', 'plank', 'spring', 'rope'].includes(game.state.tool)) {
      input.dragStart = p;
      return;
    }
    // Click tools place immediately.
    game.placeAt(game.state.tool, p.x, p.y);
  });

  canvas.addEventListener('mousemove', (e) => {
    const p = pos(e);
    input.mouse = { ...p, down: input.mouse.down };
    if (input.grabbed) {
      input.grabbed.x = p.x; input.grabbed.y = p.y;
      input.grabbed.px = p.x; input.grabbed.py = p.y;
    }
  });

  window.addEventListener('mouseup', (e) => {
    const p = pos(e);
    if (input.dragStart) {
      const s = input.dragStart;
      if (Math.hypot(p.x - s.x, p.y - s.y) > 18) {
        game.placeDrag(game.state.tool, s.x, s.y, p.x, p.y);
      }
      input.dragStart = null;
    }
    input.grabbed = null;
    input.mouse.down = false;
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    input.keys.add(k);
    const tool = TOOLS.find((t) => t.key === k);
    if (tool) game.state.tool = tool.id;
    if (k === ' ') { e.preventDefault(); game.togglePause(); }
    if (k === 'g') game.state.tool = 'grab';
    if (k === 'r') game.resetScene();
    if (k === 'c') game.clearBuilt();
    if (k === 'b') game.bombAt(640, 520);
    if (k === 'w') game.toggleWind();
    if (k === 'v') game.spawnPreset('rover');
    if (k === 't') game.spawnPreset('tower');
    if (k === 'p') game.togglePause();
    if (k === 'm') game.cycleMission();
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  return input;
}
