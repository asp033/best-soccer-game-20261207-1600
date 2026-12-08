// Juniper Cup — fixed screenshot scenes for ?shot=<name>&seed=<n>.
// One clear job: put the match in a readable state for the camera, using
// only the game's own state, so every screenshot is a real render of the
// game. The match itself stays untouched.
import { PITCH, GOAL } from './config.js';
import { resetKickoff } from './world.js';

function place(world, team, idx, fx, fy) {
  const p = world.players.find((q) => q.team === team && q.num === idx + 1);
  if (!p) return;
  p.x = PITCH.x + fx * PITCH.w;
  p.y = PITCH.y + fy * PITCH.h;
  p.vx = 0; p.vy = 0;
}

export function applyShot(world, name) {
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  if (name === 'start') {
    world.phase = 'title';
    resetKickoff(world, null);
    world.score = { blue: 0, red: 0 };
    world.clock = 120;
    return;
  }
  if (name === 'play') {
    world.phase = 'play';
    world.score = { blue: 1, red: 1 };
    world.clock = 74;
    resetKickoff(world, null);
    // A live attack: blue forward driving at the red box, ball at his feet.
    place(world, 'blue', 3, 0.66, 0.44);
    place(world, 'blue', 4, 0.60, 0.66);
    place(world, 'blue', 1, 0.30, 0.24);
    place(world, 'blue', 2, 0.30, 0.76);
    place(world, 'blue', 0, 0.06, 0.50);
    place(world, 'red', 3, 0.74, 0.40);
    place(world, 'red', 4, 0.72, 0.62);
    place(world, 'red', 1, 0.82, 0.26);
    place(world, 'red', 2, 0.82, 0.74);
    place(world, 'red', 0, 0.94, 0.50);
    world.ball.x = PITCH.x + 0.66 * PITCH.w + 16;
    world.ball.y = PITCH.y + 0.44 * PITCH.h + 10;
    world.ball.vx = 2.2; world.ball.vy = 0.6;
    return;
  }
  if (name === 'goal') {
    world.phase = 'goal';
    world.phaseT = 20;
    world.score = { blue: 2, red: 1 };
    world.lastGoal = 'blue';
    world.clock = 43;
    world.message = 'GOAL!';
    world.messageT = 90;
    resetKickoff(world, 'red');
    world.ball.x = PITCH.x + PITCH.w + 8;
    world.ball.y = cy - 10;
    world.ball.vx = 0; world.ball.vy = 0;
    place(world, 'blue', 3, 0.88, 0.44);
    place(world, 'blue', 4, 0.82, 0.60);
    place(world, 'red', 0, 0.94, 0.50);
    return;
  }
  if (name === 'end') {
    world.phase = 'fulltime';
    world.score = { blue: 3, red: 2 };
    world.clock = 0;
    world.message = 'JUNIPER FC WIN';
    world.messageT = 99999;
    resetKickoff(world, null);
    world.ball.x = cx; world.ball.y = cy;
    return;
  }
}

export const SHOT_NAMES = ['start', 'play', 'goal', 'end'];
