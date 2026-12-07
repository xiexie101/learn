// Entry point for Impermanence homepage & game lifecycle.

import { startGame } from './engine.js';

const root = document.querySelector('main.container');
const controlsEl = document.querySelector('.game-controls');
const startBtn = document.getElementById('game-start-btn');
const stopBtn = document.getElementById('game-stop-btn');
const toggleBtn = document.getElementById('game-toggle-btn');

let activeGame = null;
let launching = false;
let cancelled = false;
let isPaused = false;

function setPlayingUi(playing) {
  controlsEl.dataset.mode = playing ? 'bricks' : 'idle';
  startBtn.tabIndex = playing ? -1 : 0;
  stopBtn.tabIndex = playing ? 0 : -1;
  toggleBtn.tabIndex = playing ? 0 : -1;
}

function setPausedUi(paused) {
  isPaused = paused;
  toggleBtn.dataset.state = paused ? 'paused' : 'playing';
  toggleBtn.setAttribute('aria-label', paused ? 'Resume the game' : 'Pause the game');
}

function canStartNow() {
  if (!root) return false;
  for (const phrase of root.querySelectorAll('.home-phrase')) {
    if (phrase.getAnimations().some((anim) => anim.playState !== 'finished')) return false;
  }
  return true;
}

async function launchGame() {
  if (launching || !canStartNow()) return;
  launching = true;
  cancelled = false;
  setPlayingUi(true);
  setPausedUi(false);

  let audioCtx;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    audioCtx = new AudioContext();
    void audioCtx.resume().catch(() => {});
    const silent = audioCtx.createBufferSource();
    silent.buffer = audioCtx.createBuffer(1, 1, audioCtx.sampleRate);
    silent.connect(audioCtx.destination);
    silent.start();
  } catch {
    audioCtx = undefined;
  }

  try {
    await document.fonts.ready;
    if (cancelled) throw new Error('cancelled');
    activeGame = startGame({
      root,
      audioCtx,
      onPaused: setPausedUi,
      onStopping: () => {
        setPlayingUi(false);
        setPausedUi(false);
      },
      onExit: () => {
        activeGame = null;
        launching = false;
        if (navigator.audioSession) navigator.audioSession.type = 'auto';
      },
    });
  } catch {
    audioCtx?.close();
    if (navigator.audioSession) navigator.audioSession.type = 'auto';
    launching = false;
    setPlayingUi(false);
  }
}

function togglePause() {
  activeGame?.pause(!isPaused);
}

function quitGame() {
  if (activeGame) activeGame.stop();
  else cancelled = true;
}

startBtn.addEventListener('click', () => { void launchGame(); });
stopBtn.addEventListener('click', quitGame);
toggleBtn.addEventListener('click', togglePause);

window.addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  if (e.key.toLowerCase() === 'p' && activeGame) {
    togglePause();
  } else if (e.key === 'ArrowDown' && !launching) {
    e.preventDefault();
    void launchGame();
  }
});

window.addEventListener('pointerdown', (e) => {
  if (!isPaused || e.button !== 0) return;
  if (e.target instanceof Element && e.target.closest('.game-controls, .game-track')) return;
  togglePause();
});
