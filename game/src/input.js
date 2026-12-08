// Juniper Cup — keyboard and mouse state.
// One clear job: remember what the player is holding down right now.
// The world reads it; nothing here moves anything.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    left: false, right: false, up: false, down: false,
    sprint: false, shootQueued: false, passQueued: false,
    shootAt: null, startQueued: false, restartQueued: false,
  };
  const code = (e) => e.code;

  function refresh() {
    input.left = keys.has('ArrowLeft') || keys.has('KeyA');
    input.right = keys.has('ArrowRight') || keys.has('KeyD');
    input.up = keys.has('ArrowUp') || keys.has('KeyW');
    input.down = keys.has('ArrowDown') || keys.has('KeyS');
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    keys.add(code(e));
    if (code(e) === 'Space') input.shootQueued = true;
    if (code(e) === 'KeyX') input.passQueued = true;
    if (code(e) === 'Enter') input.startQueued = true;
    if (code(e) === 'KeyR') input.restartQueued = true;
    refresh();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(code(e));
    refresh();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    refresh();
  });

  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    input.shootAt = { x, y };
    input.startQueued = true;
  });

  input.consume = () => {
    const out = {
      shootQueued: input.shootQueued,
      passQueued: input.passQueued,
      shootAt: input.shootAt,
      startQueued: input.startQueued,
      restartQueued: input.restartQueued,
    };
    input.shootQueued = false;
    input.passQueued = false;
    input.shootAt = null;
    input.startQueued = false;
    input.restartQueued = false;
    return out;
  };
  return input;
}
