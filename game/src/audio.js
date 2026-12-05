// Astral Drift — audio: WebAudio synth only, no sound files.
// Created lazily on the first gesture so browsers allow it; all silent until then.
export function createAudio() {
  let ctx = null;
  let master = null;
  let thrustGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      // Thrust: a low sawtooth whose gain follows the throttle.
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 55;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 320;
      thrustGain = ctx.createGain();
      thrustGain.gain.value = 0;
      osc.connect(lp).connect(thrustGain).connect(master);
      osc.start();
      return true;
    } catch {
      return false;
    }
  }

  function blip(freq, dur = 0.12, type = 'sine', vol = 0.25) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    setThrust(on) {
      if (!ensure() || muted) return;
      thrustGain.gain.setTargetAtTime(on ? 0.14 : 0, ctx.currentTime, 0.08);
    },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    pickup() { blip(880, 0.1); setTimeout(() => blip(1320, 0.14), 70); },
    scanTick() { blip(1200, 0.05, 'square', 0.08); },
    scanned() { [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.18), i * 90)); },
    thud() { blip(90, 0.25, 'triangle', 0.4); },
    alarm() { blip(220, 0.2, 'square', 0.15); setTimeout(() => blip(180, 0.2, 'square', 0.15), 180); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.3), i * 130)); },
    lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => blip(f, 0.35, 'triangle', 0.2), i * 160)); },
  };
}
