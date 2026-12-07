// Web Audio procedural music & SFX synthesizer for Impermanence.
// Harmonies evolve from B-flat major/9th chords in Level 1 toward F minor tension in Levels 2-4,
// and open into a pulsing 4-bar loop with melody voices in Level 5.

const PENTATONIC_BB = [10, 0, 2, 5, 7];

const LEVEL1_CHORDS = [
  { name: 'B♭5', hum: [46, 53, 58, 65, 70], scale: [10, 0, 2, 5, 7], home: 58, edges: [46, 50, 53] },
  { name: 'B♭add9', hum: [46, 53, 60, 62, 70], scale: [10, 0, 2, 5, 7], home: 58, edges: [46, 50, 53] },
  { name: 'F/A', hum: [45, 53, 60, 65, 69], scale: [5, 7, 9, 0, 2], home: 53, edges: [45, 48, 53] },
  { name: 'Gm11', hum: [43, 53, 58, 62, 72], scale: [7, 10, 0, 2, 5], home: 55, edges: [43, 46, 50] },
  { name: 'E♭maj9', hum: [51, 58, 62, 65, 67], scale: [3, 5, 7, 10, 0], home: 51, edges: [51, 55, 58] },
  { name: 'B♭/D', hum: [50, 58, 65, 70, 72], scale: [10, 0, 2, 5, 7], home: 58, edges: [50, 53, 58] },
  { name: 'E♭maj7♯11', hum: [51, 58, 62, 67, 69], scale: [3, 7, 9, 10, 2], home: 51, edges: [51, 55, 58] },
  { name: 'E♭m6', hum: [51, 58, 60, 66, 70], scale: [3, 6, 10, 0, 5], home: 51, edges: [51, 54, 58] },
  { name: 'B♭/F', hum: [41, 53, 58, 62, 65, 70], scale: [10, 0, 2, 5, 7], home: 53, edges: [41, 46, 50] },
  { name: 'B♭add9, home', hum: [46, 53, 58, 62, 65, 72], scale: [10, 0, 2, 5, 7], home: 58, edges: [46, 50, 53] },
];

const LEVEL1_ARC = { round: LEVEL1_CHORDS.slice(0, 9), end: LEVEL1_CHORDS[9], spread: true };

const CHORD_AB = { name: 'A♭add9', hum: [44, 51, 58, 63, 68, 72], scale: [8, 10, 0, 3, 5], home: 56, edges: [44, 48, 51] };
const CHORD_FM = { name: 'Fm', hum: [53, 60, 65, 68, 72], scale: [5, 8, 10, 0, 3], home: 53, edges: [41, 44, 48] };
const CHORD_CM_EB = { name: 'Cm/E♭', hum: [51, 60, 63, 67, 72], scale: [0, 3, 5, 7, 10], home: 60, edges: [48, 51, 55] };
const CHORD_EB = { name: 'E♭', hum: [51, 58, 63, 67, 70], scale: [3, 5, 7, 10, 0], home: 51, edges: [51, 55, 58] };
const CHORD_BB = { name: 'B♭', hum: [46, 53, 58, 62, 65, 70], scale: [10, 0, 2, 5, 7], home: 58, edges: [46, 50, 53] };

const CHORD_AB_HIGH = { ...CHORD_AB, name: 'A♭6/9, high', hum: [44, 51, 58, 60, 65, 75] };
const CHORD_EB_HIGH = { ...CHORD_EB, name: 'E♭, high', hum: [51, 58, 63, 67, 70, 75] };
const CHORD_BB_HIGH = { ...CHORD_BB, name: 'B♭, high', hum: [46, 53, 58, 65, 70, 74] };
const CHORD_FM_AB = { ...CHORD_FM, name: 'Fm/A♭', hum: [44, 53, 60, 65, 68, 72], home: 56, edges: [44, 48, 53] };
const CHORD_FM_DEEP = { ...CHORD_FM, hum: [41, 53, 60, 65, 68, 72] };

const LEVEL2_ROUND = [
  CHORD_BB, CHORD_AB, CHORD_EB, CHORD_BB, CHORD_AB_HIGH, CHORD_EB_HIGH,
  CHORD_BB_HIGH, CHORD_FM_AB, CHORD_EB, CHORD_BB, CHORD_FM, CHORD_CM_EB, CHORD_EB, CHORD_BB,
];
const CORE_LOOP = [CHORD_FM, CHORD_CM_EB, CHORD_EB, CHORD_BB];
const LEVEL5_LOOP = [
  { ...CHORD_FM, sing: [72, 75, 77, 75, 72, 70, 72, 68] },
  { ...CHORD_CM_EB, sing: [79, 77, 75, 72, 75, 77, 79, 82] },
  { ...CHORD_EB, sing: [82, 79, 77, 75, 79, 82, 84, 82] },
  { ...CHORD_BB, sing: [86, 84, 82, 77, 79, 82, 84, 86] },
];

function getLevelHarmony(levelIndex) {
  if (levelIndex === 0) return LEVEL1_ARC;
  if (levelIndex === 1) {
    return { round: LEVEL2_ROUND, end: CHORD_FM_DEEP, spread: true, least: 3, lead: [CHORD_AB, CHORD_EB], joins: true };
  }
  if (levelIndex === 2) {
    return {
      round: [CHORD_FM_DEEP, ...Array.from({ length: 2 }, () => CORE_LOOP).flat().slice(1)],
      end: CHORD_FM,
      spread: true,
      least: 3,
      joins: true,
      bells: true,
    };
  }
  const round = levelIndex === 4 ? LEVEL5_LOOP : CORE_LOOP;
  const last = round[round.length - 1];
  return {
    round,
    end: { ...last, hum: [...last.hum.slice(0, -1), last.hum[last.hum.length - 1] + 2] },
    drum: levelIndex === 4,
    strict: levelIndex === 3,
    runsOn: levelIndex === 3,
  };
}

const HARMONICS_SOFT = [[1, 1, 1], [2, 0.3, 0.5], [3, 0.1, 0.3], [4, 0.08, 0.2]];
const HARMONICS_BELL = [[1, 1, 1], [2.76, 0.55, 0.5], [5.4, 0.3, 0.28], [8.93, 0.14, 0.14]];
const BOOM_RATIOS = [1.35, 1.59, 2.14, 2.3, 2.65, 2.92, 3.16, 3.5, 3.6, 4.06];

const MIX = {
  master: 0.5,
  under: 0.36,
  hum: 0.018,
  early: 0.7,
  drum: 0.18,
  voice: [0.62, 0.4],
  boom: 0.78,
  knock: 0.18,
  edge: 0.2,
  cavern: 0.13,
  room: 0.6,
  echo: [0.34, 0.15],
};

const TEMPO_BPM = 120;
const BEATS_PER_BAR = 8;
const ECHO_BPM = [84, 146];

const midiToHz = (m) => 440 * 2 ** ((m - 69) / 12);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const minGain = (v) => Math.max(v, 1e-4);

function buildScaleNotes(lo, hi) {
  const out = [];
  for (let n = lo; n <= hi; n++) {
    if (PENTATONIC_BB.includes(n % 12)) out.push(n);
  }
  return out;
}

const LETTER_NOTES = buildScaleNotes(74, 91);
const CRUMBLE_NOTES = buildScaleNotes(82, 96);
const SUB_BASS_HZ = midiToHz(29);

function seededRng(seed) {
  return () => {
    seed = (seed + 1831565813) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function synthesizeBoomBuffers(sampleRate, seed) {
  const twoPi = 2 * Math.PI;
  const baseHz = midiToHz(34);
  const dryLen = Math.floor(sampleRate * 2.4);
  const wetLen = Math.floor(sampleRate * 1);
  const decay = (sec) => Math.exp(-1 / (sampleRate * sec));
  const lpCoeff = (hz) => 1 - Math.exp((-twoPi * hz) / sampleRate);
  const rand = seededRng(seed);

  const dry = [new Float32Array(dryLen), new Float32Array(dryLen)];
  const wet = [new Float32Array(wetLen), new Float32Array(wetLen)];

  // Sub body
  {
    let phase = 0;
    let f1 = 12;
    let f2 = 14;
    let atk = 1;
    let g1 = 0.7;
    let g2 = 0.3;
    let gHarm = 0.12;
    const [d1, d2, dAtk, dG1, dG2, dHarm] = [
      decay(0.03), decay(0.12), decay(0.06), decay(0.16), decay(0.5), decay(0.2),
    ];
    for (let i = 0; i < dryLen; i++) {
      phase += (twoPi * (SUB_BASS_HZ + f1 + f2)) / sampleRate;
      const env = (1 - atk) ** 2;
      const sample = Math.tanh(0.8 * env * (g1 + g2) * Math.sin(phase)) + env * gHarm * Math.sin(2 * phase);
      dry[0][i] = dry[1][i] = sample;
      f1 *= d1; f2 *= d2; atk *= dAtk; g1 *= dG1; g2 *= dG2; gHarm *= dHarm;
    }
  }

  // Modal membrane partials
  BOOM_RATIOS.forEach((ratio, idx) => {
    const dur = 0.3 / (1 + idx * 0.3);
    const amp = 0.25 / (1 + idx * 0.3);
    const len = Math.min(dryLen, Math.floor(sampleRate * dur * 7));
    const basePhase = rand() * twoPi;
    for (let ch = 0; ch < 2; ch++) {
      const chAmp = amp * (0.95 + rand() * 0.1);
      let phase = basePhase + (rand() - 0.5) * 0.15;
      let bend = 0.08;
      let atk = 1;
      let env = 1;
      const [dBend, dAtk, dEnv] = [decay(0.03), decay(0.05), decay(dur)];
      for (let i = 0; i < len; i++) {
        phase += (twoPi * baseHz * ratio * (1 + bend)) / sampleRate;
        const val = chAmp * (1 - atk) ** 2 * env * Math.sin(phase);
        dry[ch][i] += val;
        if (i < wetLen) wet[ch][i] += val;
        bend *= dBend; atk *= dAtk; env *= dEnv;
      }
    }
  });

  // Band-passed rumble noise
  const [cHi, cLo] = [lpCoeff(120), lpCoeff(32)];
  const sharedNoise = new Float32Array(dryLen);
  {
    let n1 = 0, n2 = 0, n3 = 0;
    for (let i = 0; i < dryLen; i++) {
      n1 += cHi * (rand() * 2 - 1 - n1);
      n2 += cHi * (n1 - n2);
      n3 += cLo * (n2 - n3);
      sharedNoise[i] = n2 - n3;
    }
  }
  for (let ch = 0; ch < 2; ch++) {
    let n1 = 0, n2 = 0, n3 = 0;
    let atk = 1, g1 = 0.7, g2 = 0.3;
    const [dAtk, dG1, dG2] = [decay(0.08), decay(0.18), decay(0.55)];
    for (let i = 0; i < dryLen; i++) {
      n1 += cHi * (rand() * 2 - 1 - n1);
      n2 += cHi * (n1 - n2);
      n3 += cLo * (n2 - n3);
      const val = (sharedNoise[i] + (n2 - n3) * 0.2) * 19 * (1 - atk) ** 2 * (g1 + g2);
      dry[ch][i] += val;
      if (i < wetLen) wet[ch][i] += val * 0.6;
      atk *= dAtk; g1 *= dG1; g2 *= dG2;
    }
  }

  // Smooth lowpass & normalize
  const smooth = lpCoeff(150);
  for (const buf of [...dry, ...wet]) {
    let s1 = 0, s2 = 0, s3 = 0;
    for (let i = 0; i < buf.length; i++) {
      s1 += smooth * (buf[i] - s1);
      s2 += smooth * (s1 - s2);
      s3 += smooth * (s2 - s3);
      buf[i] = s3;
    }
  }

  let peak = 0;
  for (const ch of dry) {
    for (let i = 0; i < dryLen; i++) peak = Math.max(peak, Math.abs(ch[i]));
  }
  const norm = 0.9 / (peak || 1);
  const tanhNorm = Math.tanh(0.9);
  const fadeLen = sampleRate * 0.4;
  for (const ch of dry) {
    for (let i = 0; i < dryLen; i++) {
      ch[i] = (Math.tanh(ch[i] * norm) / tanhNorm) * Math.min(1, (dryLen - i) / fadeLen);
    }
  }
  for (const ch of wet) {
    for (let i = 0; i < wetLen; i++) {
      ch[i] = (ch[i] / (peak || 1)) * Math.min(1, (wetLen - i) / (sampleRate * 0.2));
    }
  }
  return { dry, wet };
}

export function createGameAudio(ctx) {
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0;

  // Soft-knee saturator before destination
  const shaper = ctx.createWaveShaper();
  {
    const curve = new Float32Array(4097);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      const over = Math.abs(x) - 0.8;
      curve[i] = over <= 0 ? x : Math.sign(x) * (0.8 + 0.2 * Math.tanh(over / 0.2));
    }
    shaper.curve = curve;
  }
  masterGain.connect(shaper);
  shaper.connect(ctx.destination);

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 12;
  comp.ratio.value = 6;
  comp.attack.value = 0.004;
  comp.release.value = 0.2;

  const dryBus = ctx.createGain();
  dryBus.connect(comp);
  comp.connect(masterGain);

  const drumGain = ctx.createGain();
  drumGain.gain.value = 0;
  drumGain.connect(masterGain);

  let stopped = false;
  let trackActive = false;
  let trackLevel = 0;
  let humEnabled = true;

  // Room reverb impulse response
  const roomConvolver = ctx.createConvolver();
  {
    const buf = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 2.4), ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < data.length; i++) {
        const p = i / data.length;
        lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.4 * p);
        data[i] = lp * (1 - p) ** 2.4 * (i < 400 ? i / 400 : 1);
      }
    }
    roomConvolver.buffer = buf;
  }
  const roomSend = ctx.createGain();
  roomSend.gain.value = MIX.room;
  roomSend.connect(roomConvolver);
  roomConvolver.connect(comp);

  // White noise buffer
  const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  {
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function createVoiceBus(pan, wetAmount) {
    const gain = ctx.createGain();
    const panner = ctx.createStereoPanner();
    panner.pan.value = clamp(pan, -1, 1);
    gain.connect(panner);
    panner.connect(dryBus);
    if (wetAmount > 0) {
      const send = ctx.createGain();
      send.gain.value = wetAmount;
      panner.connect(send);
      send.connect(roomSend);
    }
    return gain;
  }

  const humGain = ctx.createGain();
  humGain.gain.value = 0;
  humGain.connect(masterGain);

  const humVoices = new Map();
  let harmony = LEVEL1_ARC;
  let roundIdx = 0;
  let lastStepAt = ctx.currentTime;
  let leadUntil = 0;
  let lockedOut = false;
  let leading = false;
  let currentChord = harmony.round[0];
  let singStep = 0;
  let scheduled = [];

  function syncHumVoices(spec) {
    const chords = [...spec.round, ...(spec.lead ?? []), spec.end, currentChord];
    const notes = [...new Set(chords.flatMap((c) => c.hum))].sort((a, b) => a - b);
    for (const [note, entry] of humVoices) {
      if (!notes.includes(note)) {
        entry.amount.gain.setTargetAtTime(0, ctx.currentTime, 1.1);
        entry.osc.stop(ctx.currentTime + 8);
        humVoices.delete(note);
      }
    }
    for (const note of notes) {
      if (humVoices.has(note)) continue;
      const osc = ctx.createOscillator();
      osc.frequency.value = midiToHz(note);
      const amount = ctx.createGain();
      amount.gain.value = 0;
      const pan = ctx.createStereoPanner();
      pan.pan.value = note < 54 ? 0 : (humVoices.size % 2 ? 1 : -1) * 0.3;
      osc.connect(amount);
      amount.connect(pan);
      pan.connect(humGain);
      osc.start();
      humVoices.set(note, { osc, amount });
    }
  }

  function setChord(chord, attackTc, releaseTc = attackTc) {
    if (chord !== currentChord) singStep = 0;
    currentChord = chord;
    for (const [note, { amount }] of humVoices) {
      const target = MIX.voice[0] + ((MIX.voice[1] - MIX.voice[0]) * clamp(note - 46, 0, 26)) / 26;
      const active = chord.hum.includes(note);
      amount.gain.setTargetAtTime(active ? target : 0, ctx.currentTime, active ? attackTc : releaseTc);
    }
  }

  let halfBeat = 60 / ECHO_BPM[0] / 2;
  let echoAnchor = ctx.currentTime;
  let barAnchor = 0;
  let nextBarAt = -1;
  let barOriginIdx = 0;
  const beatDur = 60 / TEMPO_BPM;
  const nextBeatOnGrid = (t) => barAnchor + Math.ceil((t - barAnchor) / beatDur - 1e-6) * beatDur;

  function triggerKick(at) {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(150, at);
    osc.frequency.exponentialRampToValueAtTime(58.3, at + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(1e-4, at);
    g.gain.exponentialRampToValueAtTime(1, at + 0.004);
    g.gain.setTargetAtTime(1e-4, at + 0.03, 0.075);
    osc.connect(g);
    g.connect(drumGain);
    osc.start(at);
    osc.stop(at + 0.6);
  }

  function startMetronome() {
    setChord(harmony.round[roundIdx], 0.3, 1.1);
    barAnchor = ctx.currentTime + 0.02;
    barOriginIdx = roundIdx;
    if (harmony.drum) triggerKick(barAnchor);
    nextBarAt = barAnchor + beatDur;
    echoAnchor = barAnchor;
    halfBeat = beatDur / 2;
  }

  syncHumVoices(harmony);
  setChord(currentChord, 0.01);

  function updateMasterLevels() {
    if (stopped) return;
    const now = ctx.currentTime;
    masterGain.gain.setTargetAtTime(MIX.master * (trackActive && harmony.drum ? MIX.under : 1), now, 0.12);
    const duck = trackActive ? Math.cos((trackLevel * Math.PI) / 2) : 1;
    const humBase = humEnabled ? MIX.hum * (harmony.spread ? MIX.early : 1) : 0;
    humGain.gain.setTargetAtTime(humBase * duck, now, trackActive ? 0.08 : 1.2);
    drumGain.gain.setTargetAtTime(humEnabled && !trackActive ? MIX.drum : 0, now, 0.3);
  }
  updateMasterLevels();

  function lockToEnd() {
    if (lockedOut) return;
    lockedOut = true;
    leading = false;
    scheduled = [];
    nextBarAt = -1;
    if (trackActive) {
      trackActive = false;
      updateMasterLevels();
    }
    if (harmony.runsOn) {
      if (!trackActive) setChord(harmony.round[harmony.round.length - 1], 0.4, 0.9);
    } else {
      setChord(harmony.end, 0.9);
    }
  }

  function beginBeatEngine() {
    if (!harmony.strict || nextBarAt >= 0 || trackActive || lockedOut || stopped) return;
    roundIdx = 0;
    startMetronome();
  }

  const snapToScale = (note, scale) => {
    for (const off of [0, -1, 1, -2, 2, -3, 3]) {
      if (scale.includes((((note + off) % 12) + 12) % 12)) return note + off;
    }
    return note;
  };
  const quantize = (note) => snapToScale(note, currentChord.scale);

  function sharedEndScale() {
    const last = harmony.round.length - 1;
    if (lockedOut || !harmony.spread || (harmony.least ? roundIdx !== last : currentChord !== harmony.round[last])) {
      return null;
    }
    const overlap = currentChord.scale.filter((pc) => harmony.end.scale.includes(pc));
    return overlap.length >= 3 && overlap.length < currentChord.scale.length ? overlap : null;
  }

  const echoTimes = (t) => {
    const e1 = echoAnchor + Math.ceil((t + halfBeat * 0.45 - echoAnchor) / halfBeat) * halfBeat;
    return [e1, e1 + halfBeat];
  };

  let activeVoices = 0;

  function playEchoVoice(note, at, gainVal, pan, length) {
    if (stopped || activeVoices >= 30) return;
    const qNote = quantize(note);
    const t = Math.max(at, ctx.currentTime);
    const bus = createVoiceBus(pan, 0.5);
    const env = ctx.createGain();
    env.gain.setValueAtTime(1e-4, t);
    env.gain.exponentialRampToValueAtTime(minGain(gainVal), t + 0.02);
    env.gain.setTargetAtTime(1e-4, t + 0.02, length / 3.2);
    env.connect(bus);
    const osc = ctx.createOscillator();
    osc.frequency.value = midiToHz(qNote);
    osc.connect(env);
    activeVoices++;
    osc.start(t);
    osc.stop(t + 0.02 + length * 2.2);
    osc.onended = () => {
      activeVoices--;
      bus.disconnect();
    };
  }

  function playPluck(note, at, opts = {}) {
    if (stopped || activeVoices >= 30) return;
    const qNote = quantize(note);
    const {
      gain = 0.2,
      pan = 0,
      length = 0.6,
      attack = 0.01,
      open = 0.3,
      wet = 0.4,
      slide = 0,
      echo = false,
    } = opts;

    const t = Math.max(at, ctx.currentTime);
    const stopAt = t + attack + length * 2.2;
    const hz = midiToHz(qNote);
    const bus = createVoiceBus(pan, wet);

    const env = ctx.createGain();
    env.gain.setValueAtTime(1e-4, t);
    env.gain.exponentialRampToValueAtTime(minGain(gain), t + attack);
    env.gain.setTargetAtTime(1e-4, t + attack, length / 3.2);
    env.connect(bus);

    const nodes = [];
    const addOsc = (type, mult, amp, target) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(hz * mult, t);
      if (slide) osc.frequency.exponentialRampToValueAtTime(hz * mult * 2 ** (slide / 12), t + attack + length);
      const g = ctx.createGain();
      g.gain.value = amp;
      osc.connect(g);
      g.connect(target);
      nodes.push(osc);
    };

    addOsc('sine', 1, 1.1, env);
    addOsc('sine', 2, 0.11 + open * 0.08, env);

    const bodyBus = ctx.createGain();
    bodyBus.gain.value = 0.32;
    for (const [freq, q, amp] of [
      [320 + open * 420, 5, 1],
      [870 + open * 330, 7, 0.55],
      [2500, 8, 0.12 + open * 0.1],
    ]) {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = amp;
      bodyBus.connect(bp);
      bp.connect(g);
      g.connect(env);
    }
    addOsc('triangle', 1, 0.5, bodyBus);
    addOsc('sawtooth', 1, 0.09, bodyBus);

    // Pick transient burst
    const pick = ctx.createBufferSource();
    pick.buffer = noiseBuffer;
    pick.loop = true;
    const pickBp = ctx.createBiquadFilter();
    pickBp.type = 'bandpass';
    pickBp.frequency.value = clamp(hz * 3, 1200, 5200);
    pickBp.Q.value = 0.9;
    const pickGain = ctx.createGain();
    pickGain.gain.setValueAtTime(1e-4, t);
    pickGain.gain.exponentialRampToValueAtTime(minGain(gain * 0.2), t + 0.008);
    pickGain.gain.setTargetAtTime(1e-4, t + 0.012, 0.03);
    pick.connect(pickBp);
    pickBp.connect(pickGain);
    pickGain.connect(bus);
    nodes.push(pick);

    activeVoices++;
    for (const n of nodes) {
      n.start(t);
      n.stop(stopAt);
    }
    nodes[0].onended = () => {
      activeVoices--;
      bus.disconnect();
    };

    if (echo && activeVoices < 14) {
      const [e1, e2] = echoTimes(t);
      playEchoVoice(qNote, e1, gain * MIX.echo[0], -pan, length);
      playEchoVoice(qNote, e2, gain * MIX.echo[1], pan * 0.5, length);
    }
  }

  function playBell(note, at, gainVal, pan, length = 0.5, harmonics = HARMONICS_SOFT, raw = false) {
    if (stopped) return;
    const qNote = raw ? note : quantize(note);
    const t = Math.max(at, ctx.currentTime);
    const bus = createVoiceBus(pan, 0.45);
    for (const [ratio, amp, decayScale] of harmonics) {
      const osc = ctx.createOscillator();
      osc.frequency.value = midiToHz(qNote) * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(1e-4, t);
      g.gain.exponentialRampToValueAtTime(minGain(gainVal * amp), t + 0.004);
      g.gain.setTargetAtTime(1e-4, t + 0.004, (length * decayScale) / 3.5);
      osc.connect(g);
      g.connect(bus);
      osc.start(t);
      osc.stop(t + length * decayScale * 2.2 + 0.05);
      if (ratio === 1) osc.onended = () => bus.disconnect();
    }
  }

  function playNoiseSweep(at, opts) {
    if (stopped) return;
    const { gain, pan = 0, from, to = from, q = 1.2, attack = 0.004, length, wet = 0.2 } = opts;
    const t = Math.max(at, ctx.currentTime);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = q;
    bp.frequency.setValueAtTime(from, t);
    bp.frequency.exponentialRampToValueAtTime(to, t + attack + length);
    const g = ctx.createGain();
    g.gain.setValueAtTime(1e-4, t);
    g.gain.exponentialRampToValueAtTime(minGain(gain), t + attack);
    g.gain.setTargetAtTime(1e-4, t + attack, length / 3.5);
    const bus = createVoiceBus(pan, wet);
    src.connect(bp);
    bp.connect(g);
    g.connect(bus);
    src.start(t);
    src.stop(t + attack + length * 2.2);
    src.onended = () => bus.disconnect();
  }

  // Deep cavern reverb for boom impact
  const boomDryBus = ctx.createGain();
  boomDryBus.connect(masterGain);
  const cavernConvolver = ctx.createConvolver();
  {
    const rand = seededRng(7);
    const buf = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.6), ctx.sampleRate);
    const lp = (hz) => 1 - Math.exp((-2 * Math.PI * hz) / ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let s1 = 0, s2 = 0;
      for (let i = 0; i < d.length; i++) {
        const p = i / d.length;
        const c = lp(600 - 420 * p);
        s1 += c * (rand() * 2 - 1 - s1);
        s2 += c * (s1 - s2);
        d[i] = s2 * (1 - p) ** 2 * Math.exp(-p * 2.2) * Math.min(1, i / 600);
      }
    }
    cavernConvolver.buffer = buf;
  }
  cavernConvolver.connect(boomDryBus);

  const boomPool = [];
  const prepareBoom = () => {
    if (boomPool.length >= 2 || stopped) return;
    const { dry, wet } = synthesizeBoomBuffers(ctx.sampleRate, boomPool.length + 1);
    const toBuf = (arr) => {
      const b = ctx.createBuffer(2, arr[0].length, ctx.sampleRate);
      arr.forEach((ch, idx) => b.getChannelData(idx).set(ch));
      return b;
    };
    boomPool.push({ dry: toBuf(dry), wet: toBuf(wet) });
  };
  const boomTimers = [
    window.setTimeout(prepareBoom, 300),
    window.setTimeout(prepareBoom, 700),
  ];
  let lastBoomGain = null;
  let boomIdx = 0;

  function playBoom(at, scale = 1) {
    if (stopped) return;
    const t = Math.max(at, ctx.currentTime);
    if (!boomPool.length) prepareBoom();
    const bufs = boomPool[boomIdx++ % boomPool.length];
    lastBoomGain?.gain.setTargetAtTime(0, t, 0.06);

    const gDry = ctx.createGain();
    gDry.gain.value = MIX.boom * scale;
    gDry.connect(boomDryBus);
    lastBoomGain = gDry;

    const gWet = ctx.createGain();
    gWet.gain.value = MIX.cavern * scale;
    gWet.connect(cavernConvolver);

    for (const [b, dest] of [[bufs.dry, gDry], [bufs.wet, gWet]]) {
      const src = ctx.createBufferSource();
      src.buffer = b;
      src.connect(dest);
      src.start(t);
      src.onended = () => dest.disconnect();
    }
  }

  function playEdgeTone(note, at, pan) {
    if (stopped) return;
    const t = Math.max(at, ctx.currentTime);
    const panner = ctx.createStereoPanner();
    panner.pan.value = clamp(pan, -1, 1);
    panner.connect(boomDryBus);
    for (const [mult, amp, decay] of [[1, 1, 0.16], [2, 0.14, 0.07]]) {
      const osc = ctx.createOscillator();
      osc.frequency.value = midiToHz(note) * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(MIX.edge * amp, t + 0.03);
      g.gain.setTargetAtTime(0, t + 0.04, decay);
      osc.connect(g);
      g.connect(panner);
      osc.start(t);
      osc.stop(t + 0.04 + decay * 8);
      if (mult === 1) osc.onended = () => panner.disconnect();
    }
  }

  function playPaddleKnock(note, at, pan) {
    if (stopped) return;
    const t = Math.max(at, ctx.currentTime);
    const bus = createVoiceBus(pan, 0.08);
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(midiToHz(note) * 2.4, t);
    osc.frequency.exponentialRampToValueAtTime(midiToHz(note), t + 0.045);
    const g = ctx.createGain();
    g.gain.setValueAtTime(1e-4, t);
    g.gain.exponentialRampToValueAtTime(MIX.knock, t + 0.003);
    g.gain.setTargetAtTime(1e-4, t + 0.02, 0.045);
    osc.connect(g);
    g.connect(bus);
    osc.start(t);
    osc.stop(t + 0.4);
    osc.onended = () => bus.disconnect();
  }

  let lastLetterAt = -1;
  let lastCrumbleAt = -1;
  let lastShotAt = -1;
  let lastWallAt = -1;
  let lastCeilingAt = -1;
  const now = () => ctx.currentTime;

  const playArpeggio = (notes, stepOrDelays, opts) => {
    notes.forEach((note, idx) => {
      const isLast = idx === notes.length - 1;
      const pan = ((idx / Math.max(1, notes.length - 1)) * 2 - 1) * 0.6;
      const t = now() + (typeof stepOrDelays === 'number' ? idx * stepOrDelays : stepOrDelays[idx]);
      playPluck(note, t, {
        ...opts,
        pan,
        length: isLast ? (opts.length ?? 0.3) * 3 : opts.length,
      });
      if (opts.ring) {
        playBell(note > 86 ? note : note + 12, t, (opts.gain ?? 0.2) * 0.35, -pan, isLast ? 0.9 : 0.3);
      }
    });
  };

  return {
    pace(t) {
      if (nextBarAt >= 0 || trackActive) return;
      const nextHalf = 60 / (ECHO_BPM[0] + (ECHO_BPM[1] - ECHO_BPM[0]) * clamp(t, 0, 1)) / 2;
      if (Math.abs(nextHalf - halfBeat) >= 5e-4) {
        echoAnchor += Math.floor((now() - echoAnchor) / halfBeat) * halfBeat;
        halfBeat = nextHalf;
      }
    },
    progress(ratio) {
      if (stopped) return;
      while (scheduled.length && now() >= scheduled[0].at) scheduled.shift().step();
      if (lockedOut) return;
      if (ratio >= 1) {
        if (!harmony.drum) lockToEnd();
        return;
      }
      if (nextBarAt >= 0) {
        if (nextBarAt < now()) nextBarAt = nextBeatOnGrid(now());
        for (; nextBarAt < now() + 0.2; nextBarAt += beatDur) {
          if (harmony.drum) triggerKick(nextBarAt);
          const idx = (barOriginIdx + Math.floor(Math.round((nextBarAt - barAnchor) / beatDur) / BEATS_PER_BAR)) % harmony.round.length;
          if (idx === roundIdx) continue;
          roundIdx = idx;
          const nextChord = harmony.round[idx];
          scheduled.push({ at: nextBarAt, step: () => setChord(nextChord, 0.3, 1.1) });
        }
      }
      if (!harmony.spread || leading) return;
      const targetIdx = Math.min(harmony.round.length - 1, Math.floor(clamp(ratio, 0, 1) * harmony.round.length));
      if (harmony.least) {
        const fastPath = now() < leadUntil;
        if (targetIdx > roundIdx && (fastPath || now() - lastStepAt >= harmony.least)) {
          roundIdx = fastPath ? targetIdx : roundIdx + 1;
          leadUntil = 0;
          lastStepAt = now();
          setChord(harmony.round[roundIdx], 0.9);
        }
        return;
      }
      const nextChord = harmony.round[targetIdx];
      if (nextChord !== currentChord) setChord(nextChord, 0.9);
    },
    level(levelIndex, keepTrack = false) {
      harmony = getLevelHarmony(levelIndex);
      syncHumVoices(harmony);
      scheduled = [];
      nextBarAt = -1;
      if (trackActive && !keepTrack) trackActive = false;
      updateMasterLevels();
      lastStepAt = now();
      leadUntil = now() + (harmony.least ?? 0);
      lockedOut = false;
      leading = false;
      if (stopped) return;
      if (harmony.spread) {
        roundIdx = 0;
        const first = harmony.round[0];
        if (harmony.lead) {
          const base = now() + 0.6;
          leading = true;
          scheduled = harmony.lead.map((c, idx) => ({
            at: base + idx * 2,
            step: () => setChord(c, 0.7, 1.6),
          }));
          scheduled.push({
            at: base + harmony.lead.length * 2,
            step: () => {
              leading = false;
              lastStepAt = now();
              leadUntil = now() + (harmony.least ?? 0);
              setChord(first, 0.7, 1.8);
            },
          });
        } else {
          setChord(first, 0.9);
        }
        return;
      }
      if (harmony.drum) {
        roundIdx = 0;
        currentChord = harmony.round[0];
        singStep = 0;
        if (keepTrack) {
          scheduled = [{ at: now() + 1, step: () => !trackActive && startMetronome() }];
        } else {
          startMetronome();
        }
        return;
      }
      roundIdx = harmony.round.length - 1;
    },
    chord: () => currentChord.name,
    letter(pan, runCount) {
      if (now() - lastLetterAt < 0.035) return;
      lastLetterAt = now();
      if (currentChord.sing) {
        const idx = singStep++ % currentChord.sing.length;
        playPluck(currentChord.sing[idx], now(), {
          gain: 0.2,
          pan,
          length: 0.42,
          open: 0.25 + (idx / currentChord.sing.length) * 0.4,
          wet: 0.4,
          echo: true,
        });
        return;
      }
      const span = LETTER_NOTES.length - 1;
      const step = runCount % (span * 2);
      const note = LETTER_NOTES[step <= span ? step : span * 2 - step];
      playPluck(note, now(), {
        gain: 0.2,
        pan,
        length: 0.42,
        open: 0.25 + (step / (span * 2)) * 0.4,
        wet: 0.4,
        echo: true,
      });
    },
    crumble(pan) {
      if (now() - lastCrumbleAt < 0.05) return;
      lastCrumbleAt = now();
      const note = CRUMBLE_NOTES[Math.floor(Math.random() * CRUMBLE_NOTES.length)];
      const shared = sharedEndScale();
      playBell(shared ? snapToScale(note, shared) : note, now(), 0.035, pan, 0.22, HARMONICS_SOFT, shared !== null);
    },
    solid(pan) {
      playBell(Math.random() < 0.5 ? 74 : 79, now(), 0.11, pan, 0.7);
      playNoiseSweep(now(), { gain: 0.03, pan, from: 3200, q: 3, length: 0.04 });
    },
    paddle(pan) {
      if (nextBarAt < 0 && !trackActive) echoAnchor = now();
      playPluck(currentChord.home, now(), {
        gain: 0.24, pan: pan * 0.6, length: 0.36, open: 0, wet: 0.3, attack: 0.006, echo: true,
      });
      playBell(currentChord.home + 12, now(), 0.07, pan * 0.6, 0.5);
      playPaddleKnock(currentChord.home - 12, now(), pan * 0.6);
    },
    wall(pan) {
      if (now() - lastWallAt < 0.09) return;
      lastWallAt = now();
      playEdgeTone(currentChord.edges[pan < 0 ? 0 : 1], now(), pan * 0.5);
    },
    ceiling(pan) {
      if (now() - lastCeilingAt < 0.09) return;
      lastCeilingAt = now();
      playEdgeTone(currentChord.edges[2], now(), pan * 0.5);
    },
    begin: beginBeatEngine,
    launch() {
      beginBeatEngine();
      playPluck(70, now(), { gain: 0.16, length: 0.3, slide: 7, open: 0.2 });
    },
    grow() {
      playArpeggio([58, 62, 65, 70, 74, 77, 82], beatDur / 4, { gain: 0.14, length: 0.24, open: 0.5, wet: 0.5, ring: true });
    },
    powerUp(tier = 0) {
      const idx = clamp(Math.round(tier), 0, 2);
      playArpeggio([70, 74, 77, 82, 86, 89, 94].slice(idx, idx + 5), 0.062, {
        gain: 0.19, length: 0.26, open: 0.55, wet: 0.5, ring: true,
      });
      playNoiseSweep(now(), { gain: 0.035, from: 900, to: 5200, q: 1.4, attack: 0.12, length: 0.3, wet: 0.4 });
    },
    powerDown() {
      playPluck(67, now(), { gain: 0.2, length: 0.34, slide: -2, open: 0.8, wet: 0.35, pan: -0.3 });
      playPluck(62, now() + 0.13, { gain: 0.2, length: 0.5, slide: -4, open: 0.9, wet: 0.4, pan: 0.3 });
    },
    oneUp() {
      playArpeggio([77, 82, 86, 84, 89, 94], 0.075, { gain: 0.21, length: 0.24, open: 0.6, wet: 0.55, ring: true });
      playNoiseSweep(now() + 0.3, { gain: 0.03, from: 3000, to: 9000, q: 2, attack: 0.2, length: 0.5, wet: 0.6 });
    },
    reveal(pan) {
      playBell(82, now(), 0.12, pan, 0.8);
      playBell(89, now() + 0.07, 0.1, -pan, 0.9);
    },
    picture(pan) {
      playNoiseSweep(now(), { gain: 0.05, pan, from: 2600, to: 600, q: 0.8, attack: 0.02, length: 0.55, wet: 0.5 });
      for (let i = 0; i < 4; i++) {
        playBell(CRUMBLE_NOTES[Math.floor(Math.random() * CRUMBLE_NOTES.length)], now() + 0.05 + i * 0.06, 0.04, clamp(pan + (Math.random() - 0.5) * 0.8, -1, 1), 0.3);
      }
    },
    bomb(pan) {
      playBoom(now(), 0.96);
      playNoiseSweep(now(), { gain: 0.24, pan: pan * 0.5, from: 1800, to: 180, q: 0.7, length: 0.5, wet: 0.4 });
      for (let i = 0; i < 7; i++) {
        playBell(CRUMBLE_NOTES[Math.floor(Math.random() * CRUMBLE_NOTES.length)], now() + 0.04 + i * 0.045, 0.06, Math.random() * 1.6 - 0.8, 0.4);
      }
      playPluck(58, now(), { gain: 0.16, length: 0.9, open: 1, wet: 0.6 });
    },
    zap(pan) {
      playNoiseSweep(now(), { gain: 0.2, pan, from: 6200, to: 1100, q: 1.1, length: 0.18, wet: 0.3 });
      playNoiseSweep(now() + 0.035, { gain: 0.12, pan: -pan, from: 7400, q: 3.5, length: 0.04, wet: 0.2 });
      playNoiseSweep(now() + 0.085, { gain: 0.09, pan, from: 5200, q: 3.5, length: 0.04, wet: 0.2 });
      playPluck(89, now(), { gain: 0.13, pan, length: 0.16, slide: -12, open: 0.9, wet: 0.35, attack: 0.004 });
      playBell(94, now(), 0.07, -pan, 0.35);
    },
    shot(pan) {
      if (now() - lastShotAt < 0.09) return;
      lastShotAt = now();
      playPluck(84, now(), { gain: 0.05, pan, length: 0.07, slide: -12, open: 0.7, wet: 0.2, attack: 0.004 });
    },
    save(pan) {
      playBell(82, now(), 0.17, pan, 1, HARMONICS_BELL);
      playNoiseSweep(now(), { gain: 0.035, pan, from: 6500, q: 2.5, length: 0.03, wet: 0.3 });
    },
    lifeLost() {
      playPluck(62, now(), { gain: 0.2, length: 0.3, open: 0.6, pan: -0.25 });
      playPluck(58, now() + 0.16, { gain: 0.2, length: 0.3, open: 0.5, pan: 0.25 });
      playPluck(53, now() + 0.32, { gain: 0.2, length: 0.9, open: 0.4 });
      playBoom(now());
    },
    gameOver() {
      nextBarAt = -1;
      humEnabled = false;
      updateMasterLevels();
      playBoom(now());
      [67, 65, 62, 58].forEach((note, idx) => {
        playPluck(note, now() + idx * 0.32, {
          gain: 0.22,
          length: idx === 3 ? 1.6 : 0.5,
          open: 0.4,
          wet: 0.7,
          pan: idx % 2 ? 0.3 : -0.3,
        });
      });
    },
    farewell(hasExternalTrack, fadeSeconds) {
      lockedOut = true;
      leading = false;
      scheduled = [];
      nextBarAt = -1;
      const mult = trackActive ? 1.6 : 1;
      playPluck(currentChord.home, now(), { gain: 0.1 * mult, length: 1.8, open: 0.8, wet: 0.7, attack: 0.05, pan: -0.2 });
      playPluck(currentChord.home + 7, now() + 0.02, { gain: 0.08 * mult, length: 1.8, open: 0.8, wet: 0.7, attack: 0.05, pan: 0.2 });
      [77, 82, 86].forEach((note, idx) => playBell(note, now() + idx * 0.13, (0.06 + idx * 0.01) * mult, (idx - 1) * 0.35, 1.2));
      playBell(89, now() + 0.5, 0.09 * mult, 0, 3);
      if (hasExternalTrack) return;
      const t = ctx.currentTime;
      drumGain.gain.setTargetAtTime(0, t, 1.2);
      humEnabled = false;
      scheduled = [{ at: t + fadeSeconds * 0.15, step: () => humGain.gain.setTargetAtTime(0, ctx.currentTime, fadeSeconds / 3.5) }];
    },
    levelUp() {
      if (harmony.runsOn) return;
      lockToEnd();
      currentChord = harmony.end;
      if (harmony.joins) {
        if (!harmony.bells) return;
        const base = harmony.end.home + 24;
        playBell(base - 5, now(), 0.05, -0.35, 1.3, HARMONICS_SOFT, true);
        playBell(base, now() + 0.18, 0.05, 0.35, 1.4, HARMONICS_SOFT, true);
        playBell(base + 5, now() + 0.36, 0.048, -0.2, 1.1, HARMONICS_SOFT, true);
        playBell(base + 3, now() + 1, 0.045, 0.2, 2.2, HARMONICS_SOFT, true);
        return;
      }
      [58, 65, 70, 74].forEach((n, idx) => {
        playPluck(n, now() + idx * 0.03, { gain: 0.15, length: 1.5, open: 0.9, wet: 0.7, pan: (idx - 1.5) * 0.4, attack: 0.08 });
      });
      playArpeggio([70, 72, 74, 77, 79, 82, 84, 86], 0.07, { gain: 0.18, length: 0.3, open: 0.6, wet: 0.6, ring: true });
      playNoiseSweep(now(), { gain: 0.05, from: 500, to: 8000, q: 1.1, attack: 0.5, length: 0.7, wet: 0.6 });
    },
    restart() {
      humEnabled = true;
      updateMasterLevels();
    },
    stop() {
      if (stopped) return;
      stopped = true;
      for (const id of boomTimers) window.clearTimeout(id);
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      for (const { osc } of humVoices.values()) osc.stop(ctx.currentTime + 0.9);
      if ('close' in ctx) window.setTimeout(() => void ctx.close().catch(() => {}), 1000);
    },
  };
}
