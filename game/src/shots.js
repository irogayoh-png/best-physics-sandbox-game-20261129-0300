// Screenshot staging: ?shot=<name>&seed=<n> builds one fixed scene,
// steps the physics a fixed number of frames, and freezes it — so every
// screenshot is a real render of this game's own code, never a mockup.
import { CONFIG } from './config.js';
import { buildBridge, buildRover, buildStarterTower, buildTargetShelf, ballAt, plankAt, boxAt } from './world.js';

export const SHOTS = {
  start: 'Opening yard: tower, rover, bridge and toolbar',
  collapse: 'Tower mid-collapse, beams snapping, dust in the air',
  flight: 'Rover mid-flight off the ramp, wheels spinning',
  complete: 'Mission complete: flag reached, bridge crossed, score up',
};

export function stageShot(game, name) {
  const phys = game.phys;
  phys.clear();
  game.state.score = 0;
  game.state.budget = CONFIG.budget;
  game.state.message = '';
  game.state.shot = true;
  if (name === 'start') {
    buildStarterTower(phys);
    buildTargetShelf(phys);
    buildRover(phys, 120, 640);
    buildBridge(phys);
    ballAt(phys, 620, 620, 20);
    game.state.tool = 'beam';
    game.state.message = 'Build anything — then break it and rebuild it';
    game.stepFixed(12);
  } else if (name === 'collapse') {
    buildStarterTower(phys);
    buildTargetShelf(phys);
    // A tall, visibly stressed tower plus a wrecking ball already swinging in.
    boxAt(phys, 210, 460, 66, 46);
    plankAt(phys, 140, 430, 290, 420, { width: 9 });
    ballAt(phys, 520, 380, 26);
    phys.blast(520, 420, 260, 14);
    game.stepFixed(55);
    game.state.tool = 'bomb';
    game.state.message = 'It stood for three seconds. Then physics happened.';
  } else if (name === 'flight') {
    const rover = buildRover(phys, 90, 640);
    // A ramp pinned at its high end, with a crate under it for support.
    const ramp = plankAt(phys, 420, 690, 620, 560, { width: 12 });
    ramp.b.pinned = true;
    boxAt(phys, 560, 640, 60, 60);
    buildTargetShelf(phys);
    buildBridge(phys);
    // Shove only the rover, axle and chassis alike, toward the ramp.
    for (const pt of [rover.chassis.tl, rover.chassis.tr, rover.chassis.br, rover.chassis.bl, rover.wheels[0].axle, rover.wheels[1].axle]) { pt.px -= 6; }
    for (const w of rover.wheels) { w.ball.spin = 6; w.ball.px -= 6; }
    game.stepFixed(36);
    game.state.tool = 'wheel';
    game.state.message = 'Wheels up — the rover flies';
  } else {
    // complete
    buildStarterTower(phys);
    buildBridge(phys);
    buildTargetShelf(phys);
    const rover = buildRover(phys, 1150, 640);
    game.state.score = 480;
    game.missions.forEach((m) => { m.done = true; });
    game.state.tool = 'beam';
    game.state.message = '★ ALL MISSIONS CLEAR — 480 points ★';
    game.stepFixed(30);
  }
  game.state.paused = true;
}
