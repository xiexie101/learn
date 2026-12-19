/* Web Audio API Procedural Synthesizer (Blood-Rain + Pentatonic Guqin) */
/* ---------- Web Audio Procedural Synthesizer ---------- */
const SoundEngine = (() => {
  let ctx = null;
  let masterGain = null;
  let rainNode = null;
  let enabled = false;
  let volume = 0.45;
  const scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25]; // D major pentatonic

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume();
    }
    return true;
  }

  function startRain() {
    if (!ctx || rainNode) return;
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.032;
      b6 = white * 0.115926;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 950;
    filter.Q.value = 0.7;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.42;

    src.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(masterGain);
    src.start();
    rainNode = src;
  }

  function toggle() {
    if (!ensureContext()) {
      showToast("当前浏览器不支持 Web Audio 合成音频");
      return false;
    }
    enabled = !enabled;
    const now = ctx.currentTime;
    if (enabled) {
      startRain();
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.linearRampToValueAtTime(volume * 0.45, now + 0.5);
      playChime(2);
      showToast("已开启血雨与古琴氛围音");
    } else {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      showToast("氛围音已静音");
    }
    return enabled;
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, v));
    if (ctx && masterGain && enabled) {
      masterGain.gain.setTargetAtTime(volume * 0.45, ctx.currentTime, 0.08);
    }
  }

  function playChime(idx) {
    if (!enabled || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    const freq = scale[(idx !== undefined ? idx : Math.floor(Math.random() * scale.length)) % scale.length];
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, now);

    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(0.22, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 1.4);

    osc.connect(env);
    osc2.connect(env);
    env.connect(masterGain);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 1.45);
    osc2.stop(now + 1.45);
  }

  return { toggle, setVolume, playChime, isEnabled: () => enabled };
})();
window.SoundEngine = SoundEngine;
