// Every sound is synthesised with the Web Audio API, so there are no audio files.
(() => {
  let ctx, master, motor, motorGain, filter, volume = 0.6, muted = false, lastBeep = 0;
  const level = () => muted ? 0 : volume;

  // Browsers only allow sound after a key press or click
  function start() {
    if (ctx) return ctx.state === "suspended" && ctx.resume();
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = level(); master.connect(ctx.destination);
    motor = ctx.createOscillator(); motor.type = "sawtooth"; motor.frequency.value = 45;
    filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 300;
    motorGain = ctx.createGain(); motorGain.gain.value = 0;
    motor.connect(filter).connect(motorGain).connect(master); motor.start();
  }
  function tone(freq, length, { type = "sine", gain = 0.2, delay = 0, slide = freq } = {}) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(slide, t + length);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(g).connect(master); o.start(t); o.stop(t + length);
  }
  globalThis.Sound = {
    start,
    // Called every frame: motor pitch follows speed, and reversing beeps
    drive(speed) {
      if (!ctx) return;
      const s = Math.abs(speed), t = ctx.currentTime;
      motor.frequency.setTargetAtTime(45 + s * 38, t, 0.08);
      filter.frequency.setTargetAtTime(250 + s * 250, t, 0.08);
      motorGain.gain.setTargetAtTime(s > 0.05 ? 0.07 + s * 0.02 : 0.015, t, 0.1);
      if (speed < -0.1 && t - lastBeep > 0.7) { lastBeep = t; tone(1000, 0.25, { type: "square", gain: 0.08 }); }
    },
    horn() { tone(392, 0.45, { type: "square", gain: 0.12 }); tone(494, 0.45, { type: "square", gain: 0.12 }); },
    bump() { tone(130, 0.3, { type: "triangle", gain: 0.6, slide: 35 }); },
    crate() { tone(220, 0.18, { type: "square", gain: 0.15, slide: 70 }); tone(160, 0.2, { type: "triangle", gain: 0.3, delay: 0.12, slide: 50 }); },
    click() { tone(1800, 0.05, { type: "square", gain: 0.08 }); },
    goal() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, { delay: i * 0.12 })); },
    error() { tone(220, 0.2, { type: "sawtooth", gain: 0.1, slide: 150 }); },
    setVolume(v) { volume = v; if (ctx) master.gain.value = level(); },
    toggleMute() { muted = !muted; if (ctx) master.gain.value = level(); return muted; },
    get state() { return ctx ? ctx.state : "not started"; }
  };
})();
