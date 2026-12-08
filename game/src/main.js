// Juniper Cup — boot and the game loop.
// One clear job: own the frame, feed input into the world, paint it, and
// tell the screenshot driver when a scene is ready. The rules live in
// world.js, the picture in render.js; this file only connects them.
import { createWorld, step, startMatch, humanAction, pickControlled } from './world.js';
import { draw } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot') || '';

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
let lastKicks = 0;
let lastPhase = world.phase;
let lastScore = { ...world.score };

if (shot) applyShot(world, shot);
if (world.phase === 'play') pickControlled(world);

window.__game = {
  world,
  state: () => world.phase,
  score: () => ({ ...world.score }),
  clock: () => world.clock,
  ball: () => ({ x: Math.round(world.ball.x), y: Math.round(world.ball.y) }),
  controlled: () => {
    const p = world.players.find((q) => q.controlled);
    return p ? { id: p.id, x: Math.round(p.x), y: Math.round(p.y) } : null;
  },
};
window.__shotReady = false;

function handleQueued(q) {
  if (world.phase === 'title' && q.startQueued) {
    audio.unlock();
    startMatch(world);
    audio.whistle(true);
    return;
  }
  if (world.phase === 'fulltime' && q.restartQueued) {
    startMatch(world);
    audio.whistle(true);
    return;
  }
  if (world.phase !== 'play') return;
  if (q.shootAt) {
    world._shootX = q.shootAt.x;
    world._shootY = q.shootAt.y;
    if (humanAction(world, 'shootAt')) audio.kick();
  } else if (q.shootQueued) {
    if (humanAction(world, 'shoot')) audio.kick();
  } else if (q.passQueued) {
    if (humanAction(world, 'pass')) audio.kick();
  }
}

function frame() {
  const q = input.consume();
  handleQueued(q);
  step(world, input);
  if (world.kicks > lastKicks) { audio.kick(); lastKicks = world.kicks; }
  if (world.phase === 'goal' && lastPhase !== 'goal') audio.goal();
  if (world.phase === 'fulltime' && lastPhase !== 'fulltime') audio.whistle(true);
  if (world.phase === 'play' && lastPhase === 'title') audio.whistle(false);
  lastPhase = world.phase;
  lastScore = { ...world.score };
  draw(ctx, world);
  if (!window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
