import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadAudioModule() {
  const code = fs.readFileSync(new URL('../js/audio.js', import.meta.url), 'utf8');
  const mockParam = () => ({
    setValueAtTime() {},
    exponentialRampToValueAtTime() {},
    linearRampToValueAtTime() {},
  });
  const mockNode = () => ({
    type: 'sine',
    frequency: mockParam(),
    Q: mockParam(),
    gain: mockParam(),
    threshold: mockParam(),
    ratio: mockParam(),
    buffer: null,
    connect() {},
    disconnect() {},
    start() {},
    stop() {},
  });

  class MockAudioContext {
    constructor() {
      this.state = 'running';
      this.currentTime = 1.0;
      this.sampleRate = 44100;
      this.destination = {};
    }
    resume() { return Promise.resolve(); }
    createDynamicsCompressor() { return mockNode(); }
    createGain() { return mockNode(); }
    createOscillator() { return mockNode(); }
    createBiquadFilter() { return mockNode(); }
    createBufferSource() { return mockNode(); }
    createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
  }

  const context = { window: { AudioContext: MockAudioContext }, performance: { now: () => 1000 } };
  context.window.window = context.window;
  vm.createContext(context);
  vm.runInContext(code, context);
  return context.window.BeatFreeze;
}

test('HipHopGrooveEngine schedules beats and triggers MC vinyl scratch, lock snap, and crowd hype', () => {
  const BF = loadAudioModule();
  const engine = new BF.HipHopGrooveEngine();
  engine.ensureContext();

  assert.equal(engine.playBeatAt(1.1, 1, 0.625, false, 0), true);
  assert.doesNotThrow(() => engine.playVinylScratch(0.02));
  assert.doesNotThrow(() => engine.playLockSnap());
  assert.doesNotThrow(() => engine.playCrowdHype(2));
  assert.doesNotThrow(() => engine.previewOneBar(96));

  engine.setMuted(true);
  assert.equal(engine.playBeatAt(1.5, 2, 0.625, false, 0), false);
});
