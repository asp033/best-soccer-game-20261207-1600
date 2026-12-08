// Juniper Cup — the match itself: players, ball, score, clock, phases.
// One clear job: step the simulation one fixed frame at a time. No drawing
// and no input handling here, only the rules of the game.
import {
  PITCH, GOAL, MATCH_SECONDS, PLAYER_R, BALL_R,
  HUMAN_SPEED, SPRINT_SPEED, AI_SPEED, KEEPER_SPEED, KEEPER_DIVE_SPEED,
  SHOOT_SPEED, PASS_SPEED, BALL_FRICTION, FORMATION, TEAMS,
} from './config.js';
import { makeRng, range } from './random.js';

export const PHASES = ['title', 'play', 'goal', 'fulltime'];

function formationSpot(team, role, index) {
  const f = FORMATION[index];
  const dir = TEAMS[team].attacks; // +1 attacks right, -1 attacks left
  const fx = dir === 1 ? f.x : 1 - f.x;
  return {
    x: PITCH.x + fx * PITCH.w,
    y: PITCH.y + f.y * PITCH.h,
    role: f.role,
  };
}

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const players = [];
  for (const team of ['blue', 'red']) {
    for (let i = 0; i < 5; i++) {
      const spot = formationSpot(team, FORMATION[i].role, i);
      players.push({
        id: `${team}-${i}`, team, role: spot.role, num: i + 1,
        x: spot.x, y: spot.y, vx: 0, vy: 0,
        home: { x: spot.x, y: spot.y },
        controlled: false, hasBall: false, cooldown: 0,
      });
    }
  }
  return {
    rng, seed,
    players,
    ball: { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, vx: 0, vy: 0 },
    score: { blue: 0, red: 0 },
    clock: MATCH_SECONDS,
    phase: 'title',
    phaseT: 0,
    lastGoal: null,
    lastTouch: null,
    message: '',
    messageT: 0,
    kicks: 0,
    shots: 0,
    tick: 0,
  };
}

export function resetKickoff(world, concedeTeam) {
  for (const p of world.players) {
    p.x = p.home.x; p.y = p.home.y; p.vx = 0; p.vy = 0; p.cooldown = 0;
  }
  world.ball.x = PITCH.x + PITCH.w / 2;
  world.ball.y = PITCH.y + PITCH.h / 2;
  world.ball.vx = 0; world.ball.vy = 0;
  // The team that conceded kicks off: nudge the ball their way.
  const dir = concedeTeam ? TEAMS[concedeTeam].attacks : 1;
  world.ball.vx = 1.2 * dir;
  world.lastTouch = concedeTeam || 'blue';
}

function clampToPitch(p, r) {
  p.x = Math.max(PITCH.x + r, Math.min(PITCH.x + PITCH.w - r, p.x));
  p.y = Math.max(PITCH.y + r, Math.min(PITCH.y + PITCH.h - r, p.y));
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function goalMouth() {
  const cy = PITCH.y + PITCH.h / 2;
  return { top: cy - GOAL.mouth / 2, bottom: cy + GOAL.mouth / 2, cy };
}

function nearestPlayer(world, team, x, y) {
  let best = null; let bd = Infinity;
  for (const p of world.players) {
    if (team && p.team !== team) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function teamHasBall(world) {
  // The team whose player is closest to the ball owns it, loosely.
  const near = nearestPlayer(world, null, world.ball.x, world.ball.y);
  if (!near) return null;
  if (dist(near.x, near.y, world.ball.x, world.ball.y) > 90) return null;
  return near.team;
}

function kickBall(world, from, tx, ty, speed) {
  const dx = tx - from.x; const dy = ty - from.y;
  const d = Math.hypot(dx, dy) || 1;
  world.ball.vx = (dx / d) * speed;
  world.ball.vy = (dy / d) * speed;
  world.lastTouch = from.team;
  world.kicks++;
}

function shootAtGoal(world, p) {
  const mouth = goalMouth();
  const gx = TEAMS[p.team].attacks === 1
    ? PITCH.x + PITCH.w : PITCH.x;
  // Aim at the far corner from where the keeper stands: a placed shot,
  // not a hopeful one down the middle.
  const keeper = world.players.find((q) => q.team !== p.team && q.role === 'GK');
  let gy;
  if (keeper) {
    gy = keeper.y > mouth.cy ? mouth.top + 22 : mouth.bottom - 22;
    gy += range(world.rng, -12, 12);
  } else {
    gy = mouth.cy + range(world.rng, -GOAL.mouth / 3, GOAL.mouth / 3);
  }
  kickBall(world, p, gx, gy, SHOOT_SPEED);
  world.shots++;
  p.cooldown = 25;
}

function passToMate(world, p) {
  let best = null; let bs = -Infinity;
  for (const m of world.players) {
    if (m.team !== p.team || m === p) continue;
    // Prefer a mate further up the pitch, not too close.
    const progress = (m.x - p.x) * TEAMS[p.team].attacks;
    const d = dist(m.x, m.y, p.x, p.y);
    const score = progress * 1.4 - Math.abs(d - 260) * 0.25;
    if (score > bs) { bs = score; best = m; }
  }
  if (best) {
    kickBall(world, p, best.x, best.y, PASS_SPEED);
    p.cooldown = 20;
    return true;
  }
  return false;
}

function aiTarget(world, p) {
  const ball = world.ball;
  const ownGoalX = TEAMS[p.team].defends === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const oppGoalX = TEAMS[p.team].attacks === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const mouth = goalMouth();
  const owner = teamHasBall(world);
  const ballDist = dist(p.x, p.y, ball.x, ball.y);

  if (p.role === 'GK') {
    // Dive: if the ball is flying at our goal, go where it will cross
    // the line instead of where it is now. The read is late (only once
    // the ball is close) and imperfect, so a well-placed shot still
    // beats it — a perfect keeper would never concede.
    const flyingAtUs = TEAMS[p.team].defends === 1 ? ball.vx > 6 : ball.vx < -6;
    if (flyingAtUs && ball.vx !== 0) {
      const lineX = ownGoalX;
      const t = (lineX - ball.x) / ball.vx;
      if (t > 0 && t < 22) {
        const projY = ball.y + ball.vy * t + range(world.rng, -28, 28);
        return {
          x: ownGoalX + (TEAMS[p.team].defends === 1 ? -26 : 26),
          y: Math.max(mouth.top + 8, Math.min(mouth.bottom - 8, projY)),
          speed: KEEPER_DIVE_SPEED,
        };
      }
    }
    // Hold the line, track the ball; rush out only for a loose ball nearby.
    if (ballDist < 110 && Math.abs(ball.vx) < 4 && owner !== p.team) {
      return { x: ball.x, y: ball.y, speed: KEEPER_SPEED + 0.4 };
    }
    return {
      x: ownGoalX + (TEAMS[p.team].defends === 1 ? -30 : 30),
      y: Math.max(mouth.top + 10, Math.min(mouth.bottom - 10, ball.y)),
      speed: KEEPER_SPEED,
    };
  }

  const nearestMate = nearestPlayer(world, p.team, ball.x, ball.y);
  const chasing = nearestMate === p;

  if (owner === p.team) {
    // Attack: spread out, push up; the ball carrier dribbles at goal.
    if (chasing) {
      return { x: oppGoalX, y: mouth.cy, speed: AI_SPEED };
    }
    const push = 0.12 * PITCH.w;
    return {
      x: Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.w - 40, p.home.x + push * TEAMS[p.team].attacks)),
      y: p.home.y,
      speed: AI_SPEED * 0.85,
    };
  }
  // Defend: nearest presses the ball, the rest drop goal-side.
  if (chasing) {
    return { x: ball.x, y: ball.y, speed: AI_SPEED + 0.15 };
  }
  const midX = (p.home.x + ball.x) / 2;
  return {
    x: Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.w - 40, midX)),
    y: p.home.y * 0.6 + ball.y * 0.4,
    speed: AI_SPEED * 0.8,
  };
}

function stepPlayer(world, p, input) {
  let tx = p.x; let ty = p.y; let speed = AI_SPEED;
  if (p.controlled && world.phase === 'play') {
    // Human: arrows/WASD steer, Shift sprints.
    let dx = 0; let dy = 0;
    if (input.left) dx -= 1;
    if (input.right) dx += 1;
    if (input.up) dy -= 1;
    if (input.down) dy += 1;
    if (dx || dy) {
      const d = Math.hypot(dx, dy);
      speed = input.sprint ? SPRINT_SPEED : HUMAN_SPEED;
      tx = p.x + (dx / d) * 60;
      ty = p.y + (dy / d) * 60;
    } else {
      tx = p.x; ty = p.y; speed = 0;
    }
  } else if (world.phase === 'play') {
    const t = aiTarget(world, p);
    tx = t.x; ty = t.y; speed = t.speed;
  } else {
    tx = p.home.x; ty = p.home.y; speed = AI_SPEED * 0.7;
  }
  const dx = tx - p.x; const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d > 0.5 && speed > 0) {
    const s = Math.min(speed, d);
    p.vx = (dx / d) * s;
    p.vy = (dy / d) * s;
  } else {
    p.vx = 0; p.vy = 0;
  }
  p.x += p.vx;
  p.y += p.vy;
  clampToPitch(p, PLAYER_R);
  if (p.cooldown > 0) p.cooldown--;
}

function stepBall(world) {
  const b = world.ball;
  b.x += b.vx;
  b.y += b.vy;
  b.vx *= BALL_FRICTION;
  b.vy *= BALL_FRICTION;
  if (Math.abs(b.vx) < 0.05) b.vx = 0;
  if (Math.abs(b.vy) < 0.05) b.vy = 0;

  const mouth = goalMouth();
  const inMouth = b.y > mouth.top && b.y < mouth.bottom;

  // Goal detection first: the ball's centre crosses a goal line inside
  // the mouth. The net only stops it afterwards, so the line is the goal.
  if (b.x < PITCH.x - 2 && inMouth) return 'red';
  if (b.x > PITCH.x + PITCH.w + 2 && inMouth) return 'blue';

  // Walls: bounce everywhere except the goal mouths, where the ball
  // travels into the net and stops against the back of the goal.
  if (b.x - BALL_R < PITCH.x) {
    if (inMouth) {
      if (b.x - BALL_R < PITCH.x - GOAL.depth + 4) { b.x = PITCH.x - GOAL.depth + 4 + BALL_R; b.vx = Math.abs(b.vx) * 0.25; }
    } else {
      b.x = PITCH.x + BALL_R; b.vx = Math.abs(b.vx) * 0.6;
    }
  }
  if (b.x + BALL_R > PITCH.x + PITCH.w) {
    if (inMouth) {
      if (b.x + BALL_R > PITCH.x + PITCH.w + GOAL.depth - 4) { b.x = PITCH.x + PITCH.w + GOAL.depth - 4 - BALL_R; b.vx = -Math.abs(b.vx) * 0.25; }
    } else {
      b.x = PITCH.x + PITCH.w - BALL_R; b.vx = -Math.abs(b.vx) * 0.6;
    }
  }
  if (b.y - BALL_R < PITCH.y) { b.y = PITCH.y + BALL_R; b.vy = Math.abs(b.vy) * 0.6; }
  if (b.y + BALL_R > PITCH.y + PITCH.h) { b.y = PITCH.y + PITCH.h - BALL_R; b.vy = -Math.abs(b.vy) * 0.6; }
  return null;
}

function collidePlayersBall(world) {
  const b = world.ball;
  for (const p of world.players) {
    const dx = b.x - p.x; const dy = b.y - p.y;
    const d = Math.hypot(dx, dy);
    const min = PLAYER_R + BALL_R;
    if (d > 0.001 && d < min) {
      const nx = dx / d; const ny = dy / d;
      b.x = p.x + nx * min;
      b.y = p.y + ny * min;
      const ballSpeed = Math.hypot(b.vx, b.vy);
      if (ballSpeed > 6) {
        // A struck ball hitting a body bounces off it: the keeper's save,
        // a defender's block. Reflect the closing velocity, keep 60%.
        const rvx = b.vx - p.vx; const rvy = b.vy - p.vy;
        const vn = rvx * nx + rvy * ny;
        if (vn < 0) {
          b.vx -= 1.6 * vn * nx;
          b.vy -= 1.6 * vn * ny;
        }
      } else {
        // A slow ball at a player's feet is under close control: it rides
        // just ahead of the carrier instead of rocketing away.
        b.vx = p.vx * 1.15;
        b.vy = p.vy * 1.15;
      }
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 14) { b.vx = (b.vx / sp) * 14; b.vy = (b.vy / sp) * 14; }
      world.lastTouch = p.team;
    }
  }
  // Players gently separate from each other.
  for (let i = 0; i < world.players.length; i++) {
    for (let j = i + 1; j < world.players.length; j++) {
      const a = world.players[i]; const c = world.players[j];
      const dx = c.x - a.x; const dy = c.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0.001 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d; const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        c.x += nx * push; c.y += ny * push;
      }
    }
  }
}

function aiDecide(world, p) {
  if (p.controlled || p.cooldown > 0) return;
  const ball = world.ball;
  const d = dist(p.x, p.y, ball.x, ball.y);
  if (d > 30) return;
  const mouth = goalMouth();
  const oppGoalX = TEAMS[p.team].attacks === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const goalDist = Math.abs(oppGoalX - ball.x);
  if (p.role === 'GK') {
    // Keeper clears upfield, never shoots.
    kickBall(world, p, PITCH.x + PITCH.w / 2 + TEAMS[p.team].attacks * 260, mouth.cy + range(world.rng, -120, 120), PASS_SPEED + 1);
    p.cooldown = 30;
    return;
  }
  if (goalDist < 300 && Math.abs(ball.y - mouth.cy) < 190) {
    shootAtGoal(world, p);
  } else if (world.rng() < 0.5) {
    if (!passToMate(world, p)) shootAtGoal(world, p);
  } else {
    // Dribble on: keep running at the goal, the contact dribble does it.
  }
}

export function humanAction(world, action) {
  if (world.phase !== 'play') return false;
  const p = world.players.find((q) => q.controlled);
  if (!p || p.cooldown > 0) return false;
  const ball = world.ball;
  if (dist(p.x, p.y, ball.x, ball.y) > 34) return false;
  if (action === 'shoot') {
    shootAtGoal(world, p);
    return true;
  }
  if (action === 'pass') {
    return passToMate(world, p);
  }
  if (action === 'shootAt') {
    const gx = world._shootX ?? (TEAMS[p.team].attacks === 1 ? PITCH.x + PITCH.w : PITCH.x);
    const gy = world._shootY ?? goalMouth().cy;
    kickBall(world, p, gx, gy, SHOOT_SPEED);
    world.shots++;
    p.cooldown = 25;
    return true;
  }
  return false;
}

export function pickControlled(world) {
  // The human plays the blue player nearest the ball; switch only when
  // another blue player is clearly nearer, so control never flickers.
  const ball = world.ball;
  let best = null; let bd = Infinity;
  for (const p of world.players) {
    if (p.team !== 'blue') continue;
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  const current = world.players.find((p) => p.controlled);
  if (!current) {
    if (best) best.controlled = true;
    return;
  }
  const cd = dist(current.x, current.y, ball.x, ball.y);
  if (best && best !== current && bd < cd - 30) {
    current.controlled = false;
    best.controlled = true;
  }
}

export function startMatch(world) {
  resetKickoff(world, null);
  world.score = { blue: 0, red: 0 };
  world.clock = MATCH_SECONDS;
  world.phase = 'play';
  world.phaseT = 0;
  world.lastGoal = null;
  world.message = '';
  pickControlled(world);
}

export function step(world, input) {
  world.tick++;
  if (world.messageT > 0) world.messageT--;
  if (world.phase === 'title') {
    for (const p of world.players) stepPlayer(world, p, input);
    return;
  }
  if (world.phase === 'goal') {
    world.phaseT++;
    for (const p of world.players) stepPlayer(world, p, input);
    if (world.phaseT > 95) {
      resetKickoff(world, world.lastGoal === 'blue' ? 'red' : 'blue');
      world.phase = 'play';
      world.phaseT = 0;
    }
    return;
  }
  if (world.phase === 'fulltime') {
    for (const p of world.players) stepPlayer(world, p, input);
    return;
  }

  // play
  world.phaseT++;
  world.clock -= 1 / 60;
  if (world.clock <= 0) {
    world.clock = 0;
    world.phase = 'fulltime';
    world.phaseT = 0;
    world.message = world.score.blue === world.score.red
      ? 'DRAW'
      : (world.score.blue > world.score.red ? 'JUNIPER FC WIN' : 'ROWAN ROVERS WIN');
    world.messageT = 99999;
    return;
  }
  pickControlled(world);
  for (const p of world.players) stepPlayer(world, p, input);
  for (const p of world.players) if (!p.controlled) aiDecide(world, p);
  collidePlayersBall(world);
  const goal = stepBall(world);
  if (goal) {
    world.score[goal]++;
    world.lastGoal = goal;
    world.phase = 'goal';
    world.phaseT = 0;
    world.message = 'GOAL!';
    world.messageT = 95;
  }
}
