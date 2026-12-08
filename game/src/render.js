// Juniper Cup — everything the eye sees, drawn on one canvas.
// One clear job: turn the world state into a picture. It never changes
// the state, so the same state always paints the same frame.
import {
  VIEW, PITCH, GOAL, PLAYER_R, BALL_R,
  GRASS_A, GRASS_B, LINE, NET, TEAMS,
} from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  ctx.fillStyle = GRASS_A;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Mowing stripes.
  for (let i = 0; i < 10; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = GRASS_B;
    ctx.fillRect(x + (i * w) / 10, y, w / 10, h);
  }
  // Surround: darker green apron with a faint stand silhouette.
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and arcs.
  for (const side of [-1, 1]) {
    const bx = side === -1 ? x : x + w - 150;
    ctx.strokeRect(bx, y + h / 2 - 130, 150, 260);
    const sx = side === -1 ? x + 66 : x + w - 66;
    ctx.strokeRect(side === -1 ? x : x + w - 66, y + h / 2 - 74, 66, 148);
    ctx.beginPath();
    ctx.arc(sx, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const cx of [x, x + w]) {
    for (const cy of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.h / 2;
  const top = cy - GOAL.mouth / 2;
  for (const side of [-1, 1]) {
    const gx = side === -1 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
    // Net box.
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(gx, top, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = NET;
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (i * GOAL.depth) / 4, top);
      ctx.lineTo(gx + (i * GOAL.depth) / 4, top + GOAL.mouth);
      ctx.stroke();
    }
    for (let j = 1; j < 6; j++) {
      ctx.beginPath();
      ctx.moveTo(gx, top + (j * GOAL.mouth) / 6);
      ctx.lineTo(gx + GOAL.depth, top + (j * GOAL.mouth) / 6);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx - 3, top - 4, 6, 8);
    ctx.fillRect(gx - 3, top + GOAL.mouth - 4, 6, 8);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gx, top);
    ctx.lineTo(gx, top + GOAL.mouth);
    ctx.stroke();
  }
}

function drawPlayer(ctx, p, world) {
  const t = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 4, PLAYER_R, PLAYER_R * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (p.controlled && world.phase === 'play') {
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shirt.
  ctx.fillStyle = t.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = t.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Facing tick toward the ball.
  const dx = world.ball.x - p.x; const dy = world.ball.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + (dx / d) * (PLAYER_R - 2), p.y + (dy / d) * (PLAYER_R - 2));
  ctx.lineTo(p.x + (dx / d) * (PLAYER_R + 4), p.y + (dy / d) * (PLAYER_R + 4));
  ctx.stroke();
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 4, BALL_R + 1, (BALL_R + 1) * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x - 2, ball.y - 1, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 3, ball.y + 2, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function clockText(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function drawHud(ctx, world) {
  // Scoreboard bar.
  ctx.fillStyle = 'rgba(8,24,14,0.88)';
  roundRect(ctx, 400, 12, 480, 56, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = TEAMS.blue.light;
  ctx.fillText('JUN', 470, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${world.score.blue}  –  ${world.score.red}`, 640, 32);
  ctx.fillStyle = TEAMS.red.light;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('ROW', 810, 32);
  ctx.fillStyle = '#cfe8d4';
  ctx.font = '16px sans-serif';
  ctx.fillText(`JUNIPER FC  vs  ROWAN ROVERS      ${clockText(world.clock)}`, 640, 56);
  // Match label, top-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('★ JUNIPER CUP', 24, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '14px sans-serif';
  ctx.fillText('5-a-side · floodlit · 2:00', 24, 56);
  // Controls hint, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '14px sans-serif';
  ctx.fillText('Move WASD / Arrows · Space shoot · X pass', 1256, 32);
  ctx.fillText('Shift sprint · Click shoot at cursor · R restart', 1256, 54);
}

function drawBanner(ctx, text, sub) {
  ctx.fillStyle = 'rgba(8,24,14,0.72)';
  ctx.fillRect(0, 300, VIEW.w, 120);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(text, VIEW.w / 2, 352);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px sans-serif';
    ctx.fillText(sub, VIEW.w / 2, 392);
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(6,18,10,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('JUNIPER CUP', VIEW.w / 2, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = '28px sans-serif';
  ctx.fillText('JUNIPER FC  vs  ROWAN ROVERS', VIEW.w / 2, 292);
  ctx.fillStyle = '#cfe8d4';
  ctx.font = '20px sans-serif';
  ctx.fillText('5-a-side floodlit soccer · two minutes, winner takes the cup', VIEW.w / 2, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Press ENTER or click to kick off', VIEW.w / 2, 420);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '17px sans-serif';
  ctx.fillText('You play the ringed blue player · WASD / Arrows move · Space shoot · X pass · Shift sprint', VIEW.w / 2, 470);
}

function drawFulltime(ctx, world) {
  ctx.fillStyle = 'rgba(6,18,10,0.66)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('FULL TIME', VIEW.w / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(`JUNIPER FC  ${world.score.blue} – ${world.score.red}  ROWAN ROVERS`, VIEW.w / 2, 330);
  ctx.fillStyle = world.score.blue === world.score.red
    ? '#ffffff'
    : (world.score.blue > world.score.red ? TEAMS.blue.light : TEAMS.red.light);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(world.message, VIEW.w / 2, 392);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  ctx.fillText('Press R to play again', VIEW.w / 2, 452);
}

export function draw(ctx, world) {
  drawPitch(ctx);
  drawGoals(ctx);
  // Players behind the ball read better: draw reds, blues, then the ball.
  for (const p of world.players) if (p.team === 'red') drawPlayer(ctx, p, world);
  for (const p of world.players) if (p.team === 'blue') drawPlayer(ctx, p, world);
  drawBall(ctx, world.ball);
  drawHud(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'goal' && world.messageT > 0) {
    drawBanner(ctx, 'GOAL!', `${world.lastGoal === 'blue' ? 'JUNIPER FC' : 'ROWAN ROVERS'}  ${world.score.blue} – ${world.score.red}`);
  }
  if (world.phase === 'fulltime') drawFulltime(ctx, world);
}
