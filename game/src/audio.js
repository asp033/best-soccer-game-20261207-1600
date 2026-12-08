// Juniper Cup — tiny synthesised sounds, WebAudio only, no audio files.
// One clear job: a kick thud, a goal cheer arpeggio and a whistle.
// Silent until the player first interacts, as browsers require.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, when = 0) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  return {
    unlock() { ensure(); },
    kick() { tone(150, 0.09, 'square', 0.10); tone(90, 0.12, 'sine', 0.12); },
    goal() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.09));
    },
    whistle(long = false) {
      tone(2100, long ? 0.5 : 0.16, 'sine', 0.08);
      if (long) tone(2100, 0.4, 'sine', 0.08, 0.55);
    },
  };
}
