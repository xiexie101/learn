(() => {
  'use strict';

  // =========================================================================
  // CONSTANTS & LAYOUT (Responsive 600x190 desktop / 420x190 mobile canvas)
  // =========================================================================
  function getLogicalWidth() {
    return window.innerWidth <= 540 ? 420 : 600;
  }

  let W = getLogicalWidth();
  const H = 190;
  const PX = 2; // 1 pixel-art cell = 2x2 logical pixels

  const CEIL_Y = 30;      // Ceiling horizon baseline (dino feet hug y = CEIL_Y)
  const FLOOR_Y = 176;    // Bottom floor baseline once revealed
  const FLOOR_OFF_Y = H + 26;

  function getDinoIdleX() {
    return W < 500 ? 2 : 4;
  }

  function getDinoRunX() {
    return W < 500 ? 30 : 44;
  }

  function getSpeedScale() {
    return W < 500 ? 0.84 : 1.0;
  }

  function getReplayBtn() {
    return { x: Math.round(W / 2 - 18), y: Math.round(H / 2 + 6), w: 36, h: 32 };
  }

  // Physics calibrated for 60 FPS (dt normalized in frames: dtFrames = dtSec * 60)
  const BASE_SPEED = 5.6;
  const MAX_SPEED = 11.8;
  const SPEED_ACCEL = 0.00085; // per frame

  const GRAVITY_NORMAL = 0.65;
  const JUMP_VEL_NORMAL = 9.7;
  const LUNAR_GRAVITY_MULT = 0.25; // Playable floaty 0.16g moon feel
  const LUNAR_JUMP_MULT = 0.72;    // High graceful moon arcs without sticking forever

  const ZEROG_DRIFT_GRAV = 0.17;
  const ZEROG_TAP_IMPULSE = -3.9;
  const ZEROG_HOLD_THRUST = -0.34;
  const ZEROG_MAX_VY = 4.1;

  // Progressive surprise score thresholds
  const FLOOR_GLIDE_SCORE = 104;
  const SPIRE_INTRO_SCORE = 120;
  const PTERO_START_SCORE = 185;
  const ZEROG_FIRST_SCORE = 280;
  const ZEROG_INTERVAL = 380;
  const ZEROG_DURATION_MS = 5000;
  const DRIFT_CACTUS_SCORE = 400;
  const NIGHT_INTERVAL = 700;
  const NIGHT_DURATION_PTS = 240;

  // Storage keys
  const KEY_HIGH_SCORE = 'ag_dino_high_score_v1';
  const KEY_DISCOVERED = 'ag_dino_discovered_ag_v1';
  const KEY_MUTED = 'ag_dino_muted_v1';

  // =========================================================================
  // HAND-CRAFTED PIXEL-ART BITMAPS (Authentic Chrome Dino monochrome style)
  // =========================================================================
  const DINO_IDLE = [
    '............########..',
    '...........##########.',
    '...........##.#######.',
    '...........##########.',
    '...........##########.',
    '...........##########.',
    '...........#####......',
    '...........########...',
    '..........######......',
    '#........########.....',
    '#.......############..',
    '##.....##########..#..',
    '###...###########.....',
    '####.############.....',
    '#################.....',
    '.################.....',
    '..##############......',
    '...############.......',
    '....####...###........',
    '....###.....##........',
    '....##......##........',
    '....##......##........',
    '....###.....###.......',
  ];

  const DINO_BLINK = DINO_IDLE.map((row, idx) =>
    idx === 2 ? '...........##########.' : row
  );

  const DINO_RUN1 = [
    ...DINO_IDLE.slice(0, 18),
    '....####...###........',
    '....###.....##........',
    '............##........',
    '............##........',
    '............###.......',
  ];

  const DINO_RUN2 = [
    ...DINO_IDLE.slice(0, 18),
    '....###....###........',
    '....##.....###........',
    '....##................',
    '....##................',
    '....###...............',
  ];

  const DINO_CRASH = [
    '............########..',
    '...........#...######.',
    '...........#.#.######.',
    '...........#...######.',
    '...........##########.',
    '...........##########.',
    '...........####.......',
    '...........########...',
    ...DINO_IDLE.slice(8),
  ];

  const DINO_DUCK1 = [
    '.................########..',
    '#...............##########.',
    '#..............###.#######.',
    '##............############.',
    '###...####################.',
    '####################.......',
    '.######################....',
    '..################.........',
    '...#############..##.......',
    '....###########....#.......',
    '.....####..###.............',
    '.....###....###............',
    '.............##............',
    '.............###...........',
  ];

  const DINO_DUCK2 = [
    ...DINO_DUCK1.slice(0, 11),
    '.....##.....###............',
    '.....##....................',
    '.....###...................',
  ];

  // Cacti (upright orientation; flipped vertically when hanging from ceiling)
  const CACTUS_SMALL_1 = [
    '....#....',
    '...###...',
    '...###...',
    '...###.#.',
    '.#.#####.',
    '####.###.',
    '####.###.',
    '####.###.',
    '####.###.',
    '.#######.',
    '..######.',
    '...###...',
    '...###...',
    '...###...',
    '...###...',
    '...###...',
    '...###...',
  ];

  const CACTUS_SMALL_2 = [
    '....#.......#....',
    '...###.....###...',
    '...###.....###.#.',
    '.#.###.#...#####.',
    '####.####..#.###.',
    '####.####.######.',
    '####.####.######.',
    '.#######..######.',
    '..#####....#####.',
    '...###.....###...',
    '...###.....###...',
    '...###.....###...',
    '...###.....###...',
    '...###.....###...',
    '...###.....###...',
    '...###.....###...',
  ];

  const CACTUS_SMALL_3 = [
    '....#.......#........#...',
    '...###.....###......###..',
    '.#.###.#...###.#....###..',
    '####.####..#####..#.###.#',
    '####.####.#.####.########',
    '####.####.######.########',
    '.#######..######..######.',
    '..#####....#####...####..',
    '...###.....###.....###...',
    '...###.....###.....###...',
    '...###.....###.....###...',
    '...###.....###.....###...',
    '...###.....###.....###...',
    '...###.....###.....###...',
    '...###.....###.....###...',
  ];

  const CACTUS_LARGE_1 = [
    '.....###.....',
    '....#####....',
    '....#####....',
    '....#####..#.',
    '....#####.###',
    '.#..#####.###',
    '###.#####.###',
    '###.#####.###',
    '###.#####.###',
    '###.#####.###',
    '###.#####.###',
    '###.#########',
    '###.########.',
    '########.###.',
    '.#######.###.',
    '....#####....',
    '....#####....',
    '....#####....',
    '....#####....',
    '....#####....',
    '....#####....',
    '....#####....',
    '....#####....',
    '....#####....',
  ];

  const CACTUS_LARGE_2 = [
    '.....###..........###....',
    '....#####........#####...',
    '....#####..#.....#####...',
    '....#####.###.#..#####.#.',
    '.#..#####.###.###.#######',
    '###.#####.###.###.#######',
    '###.#####.###.###.#######',
    '###.#########.###.#######',
    '###.########..##########.',
    '########.###...#########.',
    '.#######.###.....#####...',
    '....#####........#####...',
    '....#####........#####...',
    '....#####........#####...',
    '....#####........#####...',
    '....#####........#####...',
    '....#####........#####...',
    '....#####........#####...',
    '....#####........#####...',
    '....#####........#####...',
    '....#####........#####...',
    '....#####........#####...',
    '....#####........#####...',
  ];

  // Towering unjumpable cactus spire (17 x 40 cells -> 34 x 80 logical px)
  const CACTUS_SPIRE = [
    '.......###.......',
    '......#####......',
    '......#####......',
    '......#####...#..',
    '..#...#####..###.',
    '.###..#####..###.',
    '.###..#####..###.',
    '.###..#####..###.',
    '.###..#####..###.',
    '.###..#####..###.',
    '.###..##########.',
    '.###..#########..',
    '.##########.###..',
    '..#########......',
    '......#####......',
    '......#####......',
    '......#####..##..',
    '......#####.####.',
    '......#####.####.',
    '.##...#####.####.',
    '####..#####.####.',
    '####..#####.####.',
    '####..##########.',
    '####..#########..',
    '###########......',
    '.##########......',
    '......#####......',
    '......#####......',
    '......#####......',
    '......#####..##..',
    '..#...#####.####.',
    '.###..#####.####.',
    '.###..#####.####.',
    '.###..#####.####.',
    '.###..##########.',
    '.##########.###..',
    '..#########......',
    '......#####......',
    '......#####......',
    '......#####......',
  ];

  // Detached tumbling cactus (13 x 14 cells -> 26 x 28 logical px)
  const CACTUS_DRIFT = [
    '.....###.....',
    '....#####....',
    '....#####..#.',
    '.#..#####.###',
    '###.#####.###',
    '###.#####.###',
    '###.#########',
    '########.###.',
    '.#######.....',
    '....#####....',
    '....#####....',
    '....#####....',
    '....#####....',
    '.....###.....',
  ];

  // Pterodactyl (23 x 17 cells -> 46 x 34 logical px)
  const PTERO_DOWN = [
    '.......................',
    '.......................',
    '.......................',
    '.....##................',
    '....####...............',
    '..#######..............',
    '#########..............',
    '.....###########.......',
    '.......#############...',
    '........###############',
    '........#########......',
    '.........######........',
    '.........#####.........',
    '.........####..........',
    '..........###..........',
    '..........##...........',
    '..........#............',
  ];

  const PTERO_UP = [
    '.........#.............',
    '.........##............',
    '.........###...........',
    '.....##..####..........',
    '....####.#####.........',
    '..#############........',
    '################.......',
    '.....###########.......',
    '.......#############...',
    '........###############',
    '........#########......',
    '.......................',
    '.......................',
    '.......................',
    '.......................',
    '.......................',
    '.......................',
  ];

  // Classic Chrome Dino 1px-outline flat-bottom pixel cloud (46 x 14 logical px at scale 1)
  const CLOUD_SPRITE = [
    '...................######.....................',
    '.................##......##...................',
    '................#..........#..................',
    '...............#............###...............',
    '............###................##.............',
    '...........#.....................#............',
    '........###.......................####........',
    '......##..............................##......',
    '.....#..................................##....',
    '...##.....................................#...',
    '..#........................................#..',
    '.#..........................................#.',
    '#............................................#',
    '##############################################',
  ];

  // Crescent Moon phases (9 x 12 -> 18 x 24 logical px)
  const MOON_PHASES = [
    [
      '....####.',
      '..###....',
      '.###.....',
      '###......',
      '###......',
      '###......',
      '###......',
      '###......',
      '###......',
      '.###.....',
      '..###....',
      '....####.',
    ],
    [
      '...#####.',
      '.#####...',
      '#####....',
      '####.....',
      '####.....',
      '####.....',
      '####.....',
      '####.....',
      '####.....',
      '#####....',
      '.#####...',
      '...#####.',
    ],
    [
      '..#####..',
      '.#######.',
      '#########',
      '#########',
      '#########',
      '#########',
      '#########',
      '#########',
      '#########',
      '#########',
      '.#######.',
      '..#####..',
    ],
    [
      '.####....',
      '....###..',
      '.....###.',
      '......###',
      '......###',
      '......###',
      '......###',
      '......###',
      '......###',
      '.....###.',
      '....###..',
      '.####....',
    ],
  ];

  const STAR_FRAMES = [
    ['...', '.#.', '...'],
    ['.#.', '###', '.#.'],
    ['..#..', '..#..', '##.##', '..#..', '..#..'],
  ];

  // Classic circular-arrow replay glyph inside the 36x32 replay button (11 x 11)
  const REPLAY_ARROW = [
    '...#####...',
    '.###...###.',
    '##.....####',
    '##......###',
    '##....#####',
    '##.........',
    '##.........',
    '##.......##',
    '###.....##.',
    '.########..',
    '...####....',
  ];

  // Crisp 5x7 Pixel Bitmap Font (0-9, A-Z, punctuation, arrows, symbols)
  const FONT_5X7 = {
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
    'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
    'D': ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
    'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    'G': ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
    'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    'I': ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
    'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
    'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
    'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
    'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    'g': ['00000', '00000', '01111', '10001', '01111', '00001', '01110'],
    'x': ['00000', '00000', '10001', '01010', '00100', '01010', '10001'],
    '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
    '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
    '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
    ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
    '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
    '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
    '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
    '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
    ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
    '×': ['00000', '10001', '01010', '00100', '01010', '10001', '00000'],
    '↓': ['00100', '00100', '00100', '00100', '10101', '01110', '00100'],
    '↑': ['00100', '01110', '10101', '00100', '00100', '00100', '00100'],
    '◇': ['00100', '01010', '10001', '01010', '00100', '00000', '00000'],
    '·': ['00000', '00000', '00000', '00100', '00000', '00000', '00000'],
    ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  };

  // =========================================================================
  // PROCEDURAL 8-BIT WEB AUDIO SYNTHESIZER (Zero external audio files)
  // =========================================================================
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
      try {
        this.muted = localStorage.getItem(KEY_MUTED) === '1';
      } catch {
        this.muted = false;
      }
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setMuted(muted) {
      this.muted = muted;
      try {
        localStorage.setItem(KEY_MUTED, muted ? '1' : '0');
      } catch {}
    }

    tone(freqStart, freqEnd, duration, type = 'square', gainPeak = 0.08, delay = 0) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;

      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, t0);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
      }

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    }

    noise(duration, gainPeak = 0.06, delay = 0) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;

      const sampleCount = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;

      const gain = this.ctx.createGain();
      const t0 = this.ctx.currentTime + delay;
      gain.gain.setValueAtTime(gainPeak, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t0);
    }

    jump(isLunar) {
      if (isLunar) {
        this.tone(240, 440, 0.13, 'triangle', 0.11);
      } else {
        this.tone(260, 560, 0.075, 'square', 0.065);
      }
    }

    floatPuff() {
      this.tone(360, 540, 0.055, 'triangle', 0.06);
    }

    flip(toFloor) {
      if (toFloor) {
        this.tone(580, 290, 0.06, 'square', 0.065, 0);
        this.tone(290, 460, 0.07, 'square', 0.06, 0.055);
      } else {
        this.tone(290, 580, 0.06, 'square', 0.065, 0);
        this.tone(580, 740, 0.07, 'square', 0.06, 0.055);
      }
    }

    milestone() {
      this.tone(587.33, 587.33, 0.08, 'square', 0.07, 0);
      this.tone(880.0, 880.0, 0.18, 'square', 0.075, 0.085);
    }

    zeroGEnter() {
      this.tone(440, 660, 0.09, 'triangle', 0.09, 0);
      this.tone(660, 880, 0.14, 'triangle', 0.085, 0.09);
      this.tone(880, 520, 0.16, 'sine', 0.07, 0.21);
    }

    zeroGExit() {
      this.tone(620, 320, 0.12, 'square', 0.06, 0);
      this.tone(320, 440, 0.09, 'square', 0.055, 0.11);
    }

    lunarEnter() {
      this.tone(330, 330, 0.09, 'triangle', 0.08, 0);
      this.tone(440, 440, 0.09, 'triangle', 0.08, 0.09);
      this.tone(659.25, 659.25, 0.2, 'triangle', 0.08, 0.18);
    }

    slowMoCue() {
      this.tone(340, 150, 0.22, 'sawtooth', 0.045, 0);
    }

    crash() {
      this.tone(175, 72, 0.17, 'square', 0.09, 0);
      this.noise(0.14, 0.08, 0);
    }
  }

  // =========================================================================
  // ANOMALY PROGRESSION TRACKER (for Share Score Card & discovery banners)
  // =========================================================================
  const ANOMALIES = [
    { id: 0, label: 'CEILING HORIZON (-1.0g)' },
    { id: 1, label: 'ANTIGRAVITY FLIP (+1.0g)' },
    { id: 2, label: 'ZERO-G POCKET (0.0g)' },
    { id: 3, label: 'DRIFTING CACTI' },
    { id: 4, label: 'LUNAR NIGHT (0.16g)' },
  ];

  // =========================================================================
  // SPRITE & TEXT RENDERING HELPERS
  // =========================================================================
  function drawBitmap(ctx, bitmap, x, y, scale, color, flipY = false) {
    ctx.fillStyle = color;
    const rows = bitmap.length;
    for (let r = 0; r < rows; r++) {
      const row = bitmap[r];
      const drawR = flipY ? rows - 1 - r : r;
      let runStart = -1;
      for (let c = 0; c <= row.length; c++) {
        const solid = c < row.length && row[c] === '#';
        if (solid && runStart === -1) {
          runStart = c;
        } else if (!solid && runStart !== -1) {
          ctx.fillRect(
            Math.round(x + runStart * scale),
            Math.round(y + drawR * scale),
            (c - runStart) * scale,
            scale
          );
          runStart = -1;
        }
      }
    }
  }

  function measurePixelText(text, scale = 1, letterGap = 1) {
    if (!text) return 0;
    return text.length * (5 + letterGap) * scale - letterGap * scale;
  }

  function drawPixelText(ctx, text, x, y, scale, color, align = 'left', letterGap = 1) {
    const totalW = measurePixelText(text, scale, letterGap);
    let cursorX = x;
    if (align === 'center') cursorX = x - totalW / 2;
    else if (align === 'right') cursorX = x - totalW;

    ctx.fillStyle = color;
    const step = (5 + letterGap) * scale;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const glyph = FONT_5X7[ch] || FONT_5X7[ch.toUpperCase()] || FONT_5X7[' '];
      const gx = Math.round(cursorX + i * step);
      for (let r = 0; r < 7; r++) {
        const row = glyph[r];
        for (let c = 0; c < 5; c++) {
          if (row[c] === '1') {
            ctx.fillRect(gx + c * scale, Math.round(y + r * scale), scale, scale);
          }
        }
      }
    }
  }

  function formatScore(num) {
    return String(Math.min(99999, Math.max(0, Math.floor(num)))).padStart(5, '0');
  }

  // =========================================================================
  // HORIZON TERRAIN GENERATOR (Bumpy pixel line with pebbles & dips)
  // =========================================================================
  function buildHorizonProfile(length) {
    const segs = new Array(length);
    for (let i = 0; i < length; i++) {
      const bump =
        i % 37 === 0 || i % 37 === 1
          ? -2
          : i % 37 === 2 || i % 37 === 36
          ? -1
          : i % 53 === 11 || i % 53 === 12
          ? 1
          : 0;
      const speckA = (i * 19 + 7) % 29 === 0 ? ((i * 7) % 5) + 3 : 0;
      const speckB = (i * 31 + 3) % 41 === 0 ? ((i * 11) % 6) + 4 : 0;
      segs[i] = { bump, speckA, speckB };
    }
    return segs;
  }

  const HORIZON_SEG_W = 4;
  const HORIZON_LEN = 220;
  const CEIL_PROFILE = buildHorizonProfile(HORIZON_LEN);
  const FLOOR_PROFILE = buildHorizonProfile(HORIZON_LEN);

  // =========================================================================
  // MAIN GAME ENGINE
  // =========================================================================
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const gameoverActions = document.getElementById('gameover-actions');
  const shareCardBtn = document.getElementById('share-card-btn');
  const shareStatus = document.getElementById('share-status');
  const muteBtn = document.getElementById('mute-btn');
  const speakerOnIcon = muteBtn.querySelector('.speaker-on');
  const speakerOffIcon = muteBtn.querySelector('.speaker-off');
  const hintGravityEl = document.getElementById('hint-gravity');

  // Score Card preview modal elements
  const scorecardModal = document.getElementById('scorecard-modal');
  const scorecardPreviewImg = document.getElementById('scorecard-preview-img');
  const scorecardDownloadBtn = document.getElementById('scorecard-download-btn');
  const scorecardShareBtn = document.getElementById('scorecard-share-btn');
  const scorecardCloseBtn = document.getElementById('scorecard-close-btn');
  const scorecardCloseX = document.getElementById('scorecard-close-x');

  // Mobile touch controls
  const touchDuckBtn = document.getElementById('touch-duck-btn');
  const touchFlipBtn = document.getElementById('touch-flip-btn');

  let previewOpen = false;
  let previewBlob = null;
  let previewFilename = 'antigravity-dino.png';
  let previewShareText = '';
  let previewObjectUrl = null;

  const sfx = new SoundFX();

  const darkMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function syncMuteUI() {
    muteBtn.setAttribute('aria-pressed', sfx.muted ? 'true' : 'false');
    speakerOnIcon.toggleAttribute('hidden', sfx.muted);
    speakerOffIcon.toggleAttribute('hidden', !sfx.muted);
  }
  syncMuteUI();

  function setupCanvasDPR() {
    W = getLogicalWidth();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.aspectRatio = `${W} / ${H}`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (state === 'idle') {
      dino.x = getDinoIdleX();
      horizonRevealWidth = 56;
    } else if (state === 'playing') {
      horizonRevealWidth = Math.min(horizonRevealWidth, W);
      if (dino.x > getDinoRunX()) dino.x = getDinoRunX();
    } else if (state === 'gameover') {
      horizonRevealWidth = W;
      dino.x = Math.min(dino.x, Math.max(12, W - 56));
    }
  }

  // Persistent state
  let highScore = 0;
  let discoveredAntigravity = false;
  try {
    highScore = parseInt(localStorage.getItem(KEY_HIGH_SCORE) || '0', 10) || 0;
    discoveredAntigravity = localStorage.getItem(KEY_DISCOVERED) === '1';
  } catch {}

  if (discoveredAntigravity && hintGravityEl) {
    hintGravityEl.textContent = 'double-tapping (or space ×2) to invert gravity';
  }

  // Runtime game state
  let state = 'idle'; // 'idle' | 'playing' | 'gameover'
  let score = 0;
  let distance = 0;
  let speed = BASE_SPEED;
  let horizonRevealWidth = 56; // Classic Chrome Dino intro unroll
  let groundScroll = 0;
  let elapsedFrames = 0;
  let gameOverRealTime = 0;

  // Gravity & modes
  let gravityDir = -1; // -1 = ceiling, +1 = floor
  let floorVisible = false;
  let floorY = FLOOR_OFF_Y;
  let floorTargetY = FLOOR_OFF_Y;
  let flipCount = 0;
  let furthestAnomaly = 0;

  // Progressive feature flags per run
  let spireSpawned = false;
  let slowMoActive = false;
  let slowMoDismissed = false;
  let timeScale = 1.0;

  // Zero-G Pocket
  let zeroGActive = false;
  let zeroGRemainingMs = 0;
  let nextZeroGScore = ZEROG_FIRST_SCORE;
  let zeroGCoolingFrames = 0;
  let dustMotes = [];

  // Detached Drifting Cacti
  let driftNotified = false;

  // Lunar Night Mode (every 700 pts)
  let isNight = false;
  let nextNightScore = NIGHT_INTERVAL;
  let nightEndScore = 0;
  let moonPhase = 0;
  let moonX = W - 120;
  let nightFade = 0;
  let stars = [];

  // Score 100-pt blink
  let lastMilestone = 0;
  let blinkTimerMs = 0;
  let blinkScoreValue = 0;

  // On-canvas toast banner
  let bannerText = '';
  let bannerSub = '';
  let bannerTimerMs = 0;

  // Dino entity
  const dino = {
    x: getDinoIdleX(),
    y: CEIL_Y - 1,
    vy: 0,
    grounded: true,
    ducking: false,
    runFrame: 0,
    runTimer: 0,
    blinkTimer: 160,
    blinking: false,
    flipFlashFrames: 0,
    tumbling: false,
    tumbleVx: 0,
    tumbleVy: 0,
    tumbleAngle: 0,
    tumbleSpin: 0,
    crashOrientation: -1,
    crashInZeroG: false,
  };

  // Input tracking
  let jumpHeld = false;
  let duckHeld = false;
  let duckPointerId = null;
  let swipePointerId = null;
  let lastJumpPressRealTime = -9999;
  let lastFlipRealTime = -9999;
  let bufferedJumpUntil = 0;
  let touchStartY = null;
  let touchStartX = null;
  let touchSwiped = false;

  // World entities
  let obstacles = [];
  let clouds = [];
  let particles = [];
  let nextObstacleGap = 240;

  function initAmbientWorld() {
    clouds = [
      { x: Math.round(W * 0.28), y: 146, speed: 0.45 },
      { x: Math.round(W * 0.62), y: 156, speed: 0.35 },
      { x: Math.round(W * 0.90), y: 138, speed: 0.52 },
    ];
    stars = [
      { x: Math.round(W * 0.16), y: 60, frame: 0, speed: 0.18 },
      { x: Math.round(W * 0.36), y: 84, frame: 1, speed: 0.14 },
      { x: Math.round(W * 0.57), y: 56, frame: 2, speed: 0.16 },
      { x: Math.round(W * 0.78), y: 78, frame: 0, speed: 0.15 },
      { x: Math.round(W * 0.92), y: 64, frame: 1, speed: 0.19 },
    ];
    dustMotes = [];
  }

  function dinoDims() {
    if (dino.ducking && dino.grounded && !zeroGActive) {
      return { w: DINO_DUCK1[0].length * PX, h: DINO_DUCK1.length * PX };
    }
    return { w: DINO_IDLE[0].length * PX, h: DINO_IDLE.length * PX };
  }

  function dinoRestY(dir = gravityDir, ducking = dino.ducking) {
    const h = ducking ? DINO_DUCK1.length * PX : DINO_IDLE.length * PX;
    return dir === -1 ? CEIL_Y - 2 : FLOOR_Y - h + 2;
  }

  function markAnomaly(id) {
    if (id > furthestAnomaly) {
      furthestAnomaly = id;
    }
  }

  function showBanner(text, sub = '', durationMs = 2100) {
    bannerText = text;
    bannerSub = sub;
    bannerTimerMs = durationMs;
  }

  function spawnFlipParticles(cx, cy, dir) {
    for (let i = 0; i < 8; i++) {
      particles.push({
        x: cx + (Math.random() - 0.5) * 24,
        y: cy + (Math.random() - 0.5) * 14,
        vx: -1.5 - Math.random() * 2.2,
        vy: -dir * (0.4 + Math.random() * 1.4),
        life: 16 + Math.random() * 12,
        size: Math.random() < 0.5 ? 2 : 4,
      });
    }
  }

  function spawnZeroGMotes() {
    dustMotes = [];
    for (let i = 0; i < 16; i++) {
      dustMotes.push({
        x: Math.random() * W,
        y: CEIL_Y + 12 + Math.random() * (FLOOR_Y - CEIL_Y - 24),
        vx: -1.2 - Math.random() * 1.8,
        vy: (Math.random() - 0.5) * 0.35,
        size: Math.random() < 0.65 ? 2 : 3,
      });
    }
  }

  function updateNightClass() {
    document.documentElement.classList.toggle('night-inverted', isNight);
  }

  function syncPlayingClass() {
    const isPlaying = state === 'playing';
    document.documentElement.classList.toggle('is-playing', isPlaying);
    if (!isPlaying) {
      duckHeld = false;
      duckPointerId = null;
      swipePointerId = null;
      if (touchDuckBtn) touchDuckBtn.classList.remove('is-pressed');
      if (touchFlipBtn) touchFlipBtn.classList.remove('is-pressed');
    }
    syncTouchControls();
  }

  function syncTouchControls() {
    if (touchFlipBtn) {
      touchFlipBtn.disabled = zeroGActive;
    }
  }

  function getPalette() {
    const systemDark = darkMediaQuery.matches;
    const darkPalette = isNight ? !systemDark : systemDark;
    if (darkPalette) {
      return {
        bg: '#202124',
        ink: '#acacac',
        muted: '#7d8187',
        cloud: '#46494f',
        skyAccent: '#8e9299',
      };
    }
    return {
      bg: '#f7f7f7',
      ink: '#535353',
      muted: '#757575',
      cloud: '#dadada',
      skyAccent: '#6b6b6b',
    };
  }

  function revealFloor() {
    if (!floorVisible) {
      floorVisible = true;
      floorTargetY = FLOOR_Y;
    }
  }

  function persistAntigravityDiscovery() {
    if (!discoveredAntigravity) {
      discoveredAntigravity = true;
      try {
        localStorage.setItem(KEY_DISCOVERED, '1');
      } catch {}
      if (hintGravityEl) {
        hintGravityEl.textContent = 'double-tapping (or space ×2) to invert gravity';
      }
    }
  }

  function resetRun(autoStart = false) {
    closeScoreCardPreview();
    state = autoStart ? 'playing' : 'idle';
    syncPlayingClass();
    score = 0;
    distance = 0;
    speed = BASE_SPEED;
    horizonRevealWidth = autoStart ? W : 56;
    groundScroll = 0;
    elapsedFrames = 0;

    gravityDir = -1;
    floorVisible = false;
    floorY = FLOOR_OFF_Y;
    floorTargetY = FLOOR_OFF_Y;
    flipCount = 0;
    furthestAnomaly = 0;

    spireSpawned = false;
    slowMoActive = false;
    slowMoDismissed = false;
    timeScale = 1.0;

    zeroGActive = false;
    zeroGRemainingMs = 0;
    nextZeroGScore = ZEROG_FIRST_SCORE;
    zeroGCoolingFrames = 0;
    dustMotes = [];
    duckHeld = false;
    duckPointerId = null;
    swipePointerId = null;
    if (touchDuckBtn) touchDuckBtn.classList.remove('is-pressed');
    if (touchFlipBtn) touchFlipBtn.classList.remove('is-pressed');

    driftNotified = false;

    isNight = false;
    nextNightScore = NIGHT_INTERVAL;
    nightEndScore = 0;
    nightFade = 0;
    updateNightClass();

    lastMilestone = 0;
    blinkTimerMs = 0;
    blinkScoreValue = 0;
    bannerText = '';
    bannerSub = '';
    bannerTimerMs = 0;

    dino.x = autoStart ? getDinoRunX() : getDinoIdleX();
    dino.ducking = false;
    dino.grounded = true;
    dino.y = dinoRestY(-1, false);
    dino.vy = 0;
    dino.runFrame = 0;
    dino.runTimer = 0;
    dino.flipFlashFrames = 0;
    dino.tumbling = false;
    dino.tumbleVx = 0;
    dino.tumbleVy = 0;
    dino.tumbleAngle = 0;
    dino.tumbleSpin = 0;
    dino.crashOrientation = -1;
    dino.crashInZeroG = false;

    obstacles = [];
    particles = [];
    nextObstacleGap = W < 500 ? 180 : 220;
    initAmbientWorld();

    gameoverActions.hidden = true;
    shareStatus.textContent = '';
  }

  // =========================================================================
  // ACTIONS: JUMP, ANTIGRAVITY FLIP, ZERO-G THRUST
  // =========================================================================
  function startFromIdle() {
    state = 'playing';
    syncPlayingClass();
    gameoverActions.hidden = true;
    shareStatus.textContent = '';
    performJump();
  }

  function performJump() {
    if (!dino.grounded) return;
    const jumpMult = isNight ? LUNAR_JUMP_MULT : 1.0;
    const impulse = JUMP_VEL_NORMAL * jumpMult;
    dino.grounded = false;
    dino.ducking = false;
    // On ceiling (-1), jumping drops downward (+vy); on floor (+1), jumps upward (-vy)
    dino.vy = -gravityDir * impulse;
    sfx.jump(isNight);
  }

  function triggerAntigravity(targetDir = null) {
    if (state !== 'playing' || zeroGActive) return false;
    const now = performance.now();
    if (now - lastFlipRealTime < 220) return false;

    const newDir = targetDir !== null ? targetDir : -gravityDir;
    if (newDir === gravityDir) return false;

    lastFlipRealTime = now;
    gravityDir = newDir;
    dino.grounded = false;
    dino.ducking = false;
    dino.flipFlashFrames = 10;
    flipCount += 1;
    markAnomaly(1);

    const carryMin = isNight ? 3.2 : 5.4;
    if (newDir === 1) {
      dino.vy = Math.max(dino.vy, carryMin);
    } else {
      dino.vy = Math.min(dino.vy, -carryMin);
    }

    const isEarlyEasterEgg = !floorVisible && score < FLOOR_GLIDE_SCORE;
    revealFloor();
    persistAntigravityDiscovery();

    if (slowMoActive) {
      slowMoActive = false;
      slowMoDismissed = true;
      timeScale = 1.0;
      showBanner('ANTIGRAVITY ENGAGED!', '', 1500);
    } else if (isEarlyEasterEgg) {
      slowMoDismissed = true;
      showBanner('EASTER EGG: ANTIGRAVITY UNLOCKED!', '', 2000);
    }

    const dims = dinoDims();
    spawnFlipParticles(dino.x + dims.w / 2, dino.y + dims.h / 2, newDir);
    sfx.flip(newDir === 1);
    return true;
  }

  function handlePrimaryPress(now = performance.now()) {
    sfx.unlock();

    if (state === 'idle') {
      lastJumpPressRealTime = now;
      jumpHeld = true;
      startFromIdle();
      return;
    }

    if (state === 'gameover') {
      if (now - gameOverRealTime >= 320) {
        resetRun(true);
        lastJumpPressRealTime = now;
        jumpHeld = true;
        performJump();
      }
      return;
    }

    jumpHeld = true;

    if (zeroGActive) {
      dino.vy = Math.max(dino.vy - 3.6, ZEROG_TAP_IMPULSE);
      sfx.floatPuff();
      return;
    }

    if (dino.grounded) {
      lastJumpPressRealTime = now;
      performJump();
      return;
    }

    const doubleTapWindow = slowMoActive ? 750 : 390;
    if (now - lastJumpPressRealTime <= doubleTapWindow) {
      lastJumpPressRealTime = -9999;
      triggerAntigravity();
      return;
    }

    lastJumpPressRealTime = now;
    bufferedJumpUntil = now + 125;
  }

  function handlePrimaryRelease() {
    jumpHeld = false;
    if (state !== 'playing' || zeroGActive || dino.grounded) return;
    const movingAway = (gravityDir === -1 && dino.vy > 2.2) || (gravityDir === 1 && dino.vy < -2.2);
    if (movingAway) {
      dino.vy *= 0.52;
    }
  }

  // =========================================================================
  // OBSTACLE SPAWNING (Fair, progressive, classic monochrome patterns)
  // =========================================================================
  function spawnObstacle() {
    if (!spireSpawned && score >= SPIRE_INTRO_SCORE) {
      spireSpawned = true;
      revealFloor();
      const sprite = CACTUS_SPIRE;
      obstacles.push({
        kind: 'spire',
        surface: -1,
        sprite,
        x: W + 24,
        y: CEIL_Y - 2,
        w: sprite[0].length * PX,
        h: sprite.length * PX,
        isIntroSpire: true,
        passed: false,
      });
      nextObstacleGap = 285;
      return;
    }

    if (zeroGActive) {
      const usePtero = Math.random() < 0.42;
      if (usePtero) {
        const laneY = CEIL_Y + 18 + Math.random() * (FLOOR_Y - CEIL_Y - 64);
        obstacles.push({
          kind: 'ptero',
          surface: 0,
          x: W + 20,
          y: laneY,
          w: PTERO_DOWN[0].length * PX,
          h: PTERO_DOWN.length * PX,
          wingFrame: 0,
          wingTimer: 0,
          speedOffset: 0.4 + Math.random() * 0.5,
        });
      } else {
        const sprite = CACTUS_DRIFT;
        const laneY = CEIL_Y + 14 + Math.random() * (FLOOR_Y - CEIL_Y - 56);
        obstacles.push({
          kind: 'drift',
          surface: 0,
          sprite,
          x: W + 20,
          y: laneY,
          baseY: laneY,
          w: sprite[0].length * PX,
          h: sprite.length * PX,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() < 0.5 ? -1 : 1) * (0.018 + Math.random() * 0.018),
          bobPhase: Math.random() * Math.PI * 2,
          bobAmp: 8 + Math.random() * 10,
          speedOffset: -0.6,
        });
      }
      nextObstacleGap = 195 + Math.random() * 80;
      return;
    }

    if (score >= DRIFT_CACTUS_SCORE && floorVisible && Math.random() < 0.19) {
      if (!driftNotified) {
        driftNotified = true;
        markAnomaly(3);
        showBanner('ANOMALY: DRIFTING CACTI', '', 1900);
      }
      const sprite = CACTUS_DRIFT;
      const midY = CEIL_Y + 46 + Math.random() * (FLOOR_Y - CEIL_Y - 122);
      obstacles.push({
        kind: 'drift',
        surface: 0,
        sprite,
        x: W + 24,
        y: midY,
        baseY: midY,
        w: sprite[0].length * PX,
        h: sprite.length * PX,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() < 0.5 ? -1 : 1) * (0.016 + Math.random() * 0.02),
        bobPhase: Math.random() * Math.PI * 2,
        bobAmp: 14 + Math.random() * 12,
        speedOffset: -0.75,
      });
      nextObstacleGap = 210 + Math.random() * 90 + (isNight ? 55 : 0);
      return;
    }

    const surface = !floorVisible
      ? -1
      : Math.random() < 0.68
      ? gravityDir
      : -gravityDir;

    if (floorVisible && score >= 165 && surface === gravityDir && Math.random() < 0.16) {
      const sprite = CACTUS_SPIRE;
      const h = sprite.length * PX;
      const y = surface === -1 ? CEIL_Y - 2 : FLOOR_Y - h + 2;
      obstacles.push({
        kind: 'spire',
        surface,
        sprite,
        x: W + 28,
        y,
        w: sprite[0].length * PX,
        h,
        isIntroSpire: false,
      });
      nextObstacleGap = 265 + Math.random() * 95 + (isNight ? 65 : 0);
      return;
    }

    if (score >= PTERO_START_SCORE && Math.random() < 0.24) {
      const pteroH = PTERO_DOWN.length * PX;
      const duckHeight = Math.random() < 0.55;
      let y;
      if (surface === -1) {
        y = duckHeight ? CEIL_Y + 19 : CEIL_Y + 5;
      } else {
        y = duckHeight ? FLOOR_Y - pteroH - 19 : FLOOR_Y - pteroH - 5;
      }
      obstacles.push({
        kind: 'ptero',
        surface,
        x: W + 24,
        y,
        w: PTERO_DOWN[0].length * PX,
        h: pteroH,
        wingFrame: 0,
        wingTimer: 0,
        speedOffset: 0.45 + Math.random() * 0.5,
      });
      nextObstacleGap = 230 + Math.random() * 110 + (isNight ? 55 : 0);
      return;
    }

    const pool =
      score < 60
        ? [CACTUS_SMALL_1, CACTUS_SMALL_2, CACTUS_LARGE_1]
        : [CACTUS_SMALL_1, CACTUS_SMALL_2, CACTUS_SMALL_3, CACTUS_LARGE_1, CACTUS_LARGE_2];
    const sprite = pool[Math.floor(Math.random() * pool.length)];
    const w = sprite[0].length * PX;
    const h = sprite.length * PX;
    const y = surface === -1 ? CEIL_Y - 2 : FLOOR_Y - h + 2;

    obstacles.push({
      kind: 'cactus',
      surface,
      sprite,
      x: W + 24,
      y,
      w,
      h,
    });

    const minGap = Math.max(175, 225 - (speed - BASE_SPEED) * 8) + (isNight ? 55 : 0);
    nextObstacleGap = minGap + Math.random() * 145;
  }

  // =========================================================================
  // COLLISION DETECTION (Forgiving classic Chrome Dino inner hitboxes)
  // =========================================================================
  function getDinoHitbox() {
    const dims = dinoDims();
    if (dino.ducking && dino.grounded && !zeroGActive) {
      return {
        x: dino.x + 8,
        y: dino.y + 4,
        w: dims.w - 14,
        h: dims.h - 8,
      };
    }
    return {
      x: dino.x + 10,
      y: dino.y + 6,
      w: dims.w - 20,
      h: dims.h - 12,
    };
  }

  function getObstacleHitbox(ob) {
    if (ob.kind === 'ptero') {
      return { x: ob.x + 8, y: ob.y + 9, w: ob.w - 16, h: ob.h - 18 };
    }
    if (ob.kind === 'drift') {
      return { x: ob.x + 5, y: ob.y + 5, w: ob.w - 10, h: ob.h - 10 };
    }
    if (ob.kind === 'spire') {
      return { x: ob.x + 6, y: ob.y + 4, w: ob.w - 12, h: ob.h - 8 };
    }
    return { x: ob.x + 5, y: ob.y + 5, w: ob.w - 10, h: ob.h - 8 };
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function triggerGameOver() {
    state = 'gameover';
    syncPlayingClass();
    slowMoActive = false;
    timeScale = 1.0;
    gameOverRealTime = performance.now();
    sfx.crash();

    const finalScore = Math.floor(score);
    if (finalScore > highScore) {
      highScore = finalScore;
      try {
        localStorage.setItem(KEY_HIGH_SCORE, String(highScore));
      } catch {}
    }

    dino.crashOrientation = gravityDir;
    dino.crashInZeroG = zeroGActive;

    if (gravityDir === -1 || zeroGActive || !dino.grounded) {
      dino.tumbling = true;
      dino.tumbleVx = -0.65;
      dino.tumbleVy = gravityDir === -1 ? 0.55 : -0.35;
      dino.tumbleAngle = 0;
      dino.tumbleSpin = (gravityDir === -1 ? 1 : -1) * 0.026;
    }

    gameoverActions.hidden = false;
    shareStatus.textContent = '';
  }

  // =========================================================================
  // GAME UPDATE LOOP (dt-normalized 60fps frames)
  // =========================================================================
  function update(dtMs) {
    const dtSec = Math.min(dtMs, 50) / 1000;
    const rawFrames = dtSec * 60;

    if (state === 'idle') {
      dino.blinkTimer -= rawFrames;
      if (dino.blinkTimer <= 0) {
        dino.blinking = !dino.blinking;
        dino.blinkTimer = dino.blinking ? 8 : 130 + Math.random() * 140;
      }
      for (const c of clouds) {
        c.x -= c.speed * 0.45 * rawFrames;
        if (c.x < -60) c.x = W + 40;
      }
      return;
    }

    if (state === 'gameover') {
      if (dino.tumbling) {
        dino.x += dino.tumbleVx * rawFrames;
        dino.y += dino.tumbleVy * rawFrames;
        dino.tumbleAngle += dino.tumbleSpin * rawFrames;
        dino.tumbleVx *= Math.pow(0.992, rawFrames);
        dino.tumbleVy *= Math.pow(0.992, rawFrames);
        const maxY = (floorVisible ? FLOOR_Y : H - 14) - 46;
        if (dino.y > maxY) {
          dino.y = maxY;
          dino.tumbleVy = -Math.abs(dino.tumbleVy) * 0.45;
        }
        if (dino.y < CEIL_Y + 2) {
          dino.y = CEIL_Y + 2;
          dino.tumbleVy = Math.abs(dino.tumbleVy) * 0.45;
        }
        if (dino.x < 12) {
          dino.x = 12;
          dino.tumbleVx = Math.abs(dino.tumbleVx) * 0.5;
        }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * rawFrames;
        p.y += p.vy * rawFrames;
        p.life -= rawFrames;
        if (p.life <= 0) particles.splice(i, 1);
      }
      return;
    }

    const frames = rawFrames * timeScale;
    elapsedFrames += frames;

    if (horizonRevealWidth < W) {
      horizonRevealWidth = Math.min(W, horizonRevealWidth + 24 * rawFrames);
    }
    const targetRunX = getDinoRunX();
    if (dino.x < targetRunX) {
      dino.x = Math.min(targetRunX, dino.x + 2.8 * rawFrames);
    }

    if (floorVisible && floorY > floorTargetY) {
      floorY = Math.max(floorTargetY, floorY - 1.35 * rawFrames);
    }

    speed = Math.min(MAX_SPEED, speed + SPEED_ACCEL * frames);
    const speedMult = getSpeedScale();
    const dx = speed * speedMult * frames;
    distance += speed * frames;
    groundScroll = (groundScroll + dx) % (HORIZON_LEN * HORIZON_SEG_W);
    score = distance * 0.024;

    const currentMilestone = Math.floor(score / 100) * 100;
    if (currentMilestone >= 100 && currentMilestone > lastMilestone) {
      lastMilestone = currentMilestone;
      blinkScoreValue = currentMilestone;
      blinkTimerMs = 1500;
      sfx.milestone();
    }
    if (blinkTimerMs > 0) {
      blinkTimerMs = Math.max(0, blinkTimerMs - dtMs);
    }
    if (bannerTimerMs > 0) {
      bannerTimerMs = Math.max(0, bannerTimerMs - dtMs);
    }

    if (!floorVisible && score >= FLOOR_GLIDE_SCORE) {
      revealFloor();
    }

    if (!zeroGActive && score >= nextZeroGScore && !slowMoActive) {
      zeroGActive = true;
      zeroGRemainingMs = ZEROG_DURATION_MS;
      nextZeroGScore += ZEROG_INTERVAL;
      dino.grounded = false;
      dino.ducking = false;
      dino.vy = dino.y < (CEIL_Y + FLOOR_Y) / 2 ? 1.6 : -1.6;
      markAnomaly(2);
      revealFloor();
      spawnZeroGMotes();
      showBanner('0.0g ZERO-G POCKET', 'TAP OR HOLD TO FLOAT', 2000);
      sfx.zeroGEnter();
      syncTouchControls();
      nextObstacleGap = Math.max(nextObstacleGap, 170);
    }

    if (zeroGActive) {
      zeroGRemainingMs -= dtMs;
      if (zeroGRemainingMs <= 0) {
        zeroGActive = false;
        zeroGCoolingFrames = 45;
        const midY = (CEIL_Y + FLOOR_Y) / 2;
        gravityDir = dino.y + 22 < midY ? -1 : 1;
        showBanner('GRAVITY RESTORED', gravityDir === -1 ? '-1.0g CEILING' : '+1.0g FLOOR', 1400);
        sfx.zeroGExit();
        syncTouchControls();
        obstacles = obstacles.filter((ob) => ob.x > dino.x + 170 || ob.x + ob.w < dino.x - 10);
        nextObstacleGap = Math.max(nextObstacleGap, 210);
      }
    }
    if (zeroGCoolingFrames > 0) {
      zeroGCoolingFrames = Math.max(0, zeroGCoolingFrames - frames);
    }

    if (!isNight && score >= nextNightScore) {
      isNight = true;
      nightEndScore = nextNightScore + NIGHT_DURATION_PTS;
      nextNightScore += NIGHT_INTERVAL;
      moonPhase = (moonPhase + 1) % MOON_PHASES.length;
      moonX = W - 90;
      markAnomaly(4);
      updateNightClass();
      showBanner('LUNAR NIGHT · 0.16g', 'LOW-GRAVITY MOON JUMPS', 2200);
      sfx.lunarEnter();
    } else if (isNight && score >= nightEndScore) {
      isNight = false;
      updateNightClass();
      showBanner('SUNRISE · 1.0g', '', 1400);
    }

    const targetNightFade = isNight ? 1 : 0;
    nightFade += (targetNightFade - nightFade) * Math.min(1, rawFrames * 0.045);

    if (!discoveredAntigravity && !slowMoDismissed && !zeroGActive) {
      const introSpire = obstacles.find((o) => o.isIntroSpire);
      if (introSpire && gravityDir === -1) {
        const distToSpire = introSpire.x - (dino.x + 40);
        if (distToSpire < 195 && distToSpire > -15) {
          if (!slowMoActive) {
            slowMoActive = true;
            timeScale = 0.22;
            sfx.slowMoCue();
          }
        } else if (distToSpire <= -15 && slowMoActive) {
          slowMoActive = false;
          timeScale = 1.0;
        }
      }
    }

    if (zeroGActive) {
      if (jumpHeld) {
        dino.vy += ZEROG_HOLD_THRUST * frames;
      } else {
        dino.vy += ZEROG_DRIFT_GRAV * frames;
      }
      dino.vy *= Math.pow(0.975, frames);
      dino.vy = Math.max(-ZEROG_MAX_VY, Math.min(ZEROG_MAX_VY, dino.vy));
      dino.y += dino.vy * frames;

      const dinoH = DINO_IDLE.length * PX;
      const minY = CEIL_Y + 2;
      const maxY = FLOOR_Y - dinoH - 2;
      if (dino.y < minY) {
        dino.y = minY;
        dino.vy = Math.max(0, dino.vy * -0.25);
      } else if (dino.y > maxY) {
        dino.y = maxY;
        dino.vy = Math.min(0, dino.vy * -0.25);
      }
    } else if (dino.grounded) {
      dino.ducking = duckHeld;
      dino.y = dinoRestY(gravityDir, dino.ducking);
      dino.vy = 0;

      if (performance.now() <= bufferedJumpUntil) {
        bufferedJumpUntil = 0;
        lastJumpPressRealTime = performance.now();
        performJump();
      }
    } else {
      const gBase = GRAVITY_NORMAL * (isNight ? LUNAR_GRAVITY_MULT : 1.0);
      const fastFallMult = duckHeld ? 2.5 : 1.0;
      dino.vy += gravityDir * gBase * fastFallMult * frames;
      dino.y += dino.vy * frames;

      const restY = dinoRestY(gravityDir, false);
      if (gravityDir === -1 && dino.y <= restY) {
        dino.y = restY;
        dino.vy = 0;
        dino.grounded = true;
        dino.ducking = duckHeld;
        dino.y = dinoRestY(-1, dino.ducking);
      } else if (gravityDir === 1 && dino.y >= restY) {
        dino.y = restY;
        dino.vy = 0;
        dino.grounded = true;
        dino.ducking = duckHeld;
        dino.y = dinoRestY(1, dino.ducking);
      }
    }

    dino.runTimer += frames * (speed / BASE_SPEED);
    if (dino.runTimer >= 5.5) {
      dino.runTimer = 0;
      dino.runFrame = 1 - dino.runFrame;
    }
    if (dino.flipFlashFrames > 0) {
      dino.flipFlashFrames = Math.max(0, dino.flipFlashFrames - rawFrames);
    }

    for (const c of clouds) {
      c.x -= (c.speed + speed * 0.08) * frames;
      const targetBandY = floorVisible ? 92 : 146;
      if (floorVisible && c.y > 124) {
        c.y -= 0.4 * rawFrames;
      }
      if (c.x < -64) {
        c.x = W + 24 + Math.random() * 90;
        c.y = targetBandY + (Math.random() - 0.5) * 28;
      }
    }

    if (nightFade > 0.01) {
      moonX -= 0.14 * frames;
      if (moonX < -30) moonX = W + 24;
      for (const s of stars) {
        s.x -= s.speed * frames;
        if (s.x < -12) {
          s.x = W + 12 + Math.random() * 40;
          s.y = CEIL_Y + 18 + Math.random() * 72;
        }
      }
    }

    if (zeroGActive) {
      for (const m of dustMotes) {
        m.x += m.vx * frames;
        m.y += m.vy * frames;
        if (m.x < -4) {
          m.x = W + 4;
          m.y = CEIL_Y + 10 + Math.random() * (FLOOR_Y - CEIL_Y - 20);
        }
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * rawFrames;
      p.y += p.vy * rawFrames;
      p.life -= rawFrames;
      if (p.life <= 0) particles.splice(i, 1);
    }

    nextObstacleGap -= dx;
    if (nextObstacleGap <= 0 && zeroGCoolingFrames <= 0) {
      spawnObstacle();
    }

    const dinoBox = getDinoHitbox();

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const ob = obstacles[i];
      const obSpeed = (speed + (ob.speedOffset || 0)) * speedMult;
      ob.x -= obSpeed * frames;

      if (ob.kind === 'ptero') {
        ob.wingTimer += frames;
        if (ob.wingTimer >= 10) {
          ob.wingTimer = 0;
          ob.wingFrame = 1 - ob.wingFrame;
        }
      } else if (ob.kind === 'drift') {
        ob.angle += ob.spin * frames;
        ob.bobPhase += 0.035 * frames;
        ob.y = ob.baseY + Math.sin(ob.bobPhase) * ob.bobAmp;
      }

      if (ob.x + ob.w < -40) {
        obstacles.splice(i, 1);
        continue;
      }

      if (rectsOverlap(dinoBox, getObstacleHitbox(ob))) {
        triggerGameOver();
        return;
      }
    }
  }

  // =========================================================================
  // CANVAS RENDERER (Strict monochrome pixel-art precision)
  // =========================================================================
  function drawHorizon(yPos, profile, isCeiling, pal) {
    const endX = isCeiling ? Math.min(W, horizonRevealWidth) : W;
    const dir = isCeiling ? -1 : 1;

    ctx.fillStyle = pal.ink;
    const scrollCells = Math.floor(groundScroll / HORIZON_SEG_W);
    const subOffset = groundScroll % HORIZON_SEG_W;

    for (let sx = -HORIZON_SEG_W; sx < endX + HORIZON_SEG_W; sx += HORIZON_SEG_W) {
      const drawX = Math.round(sx - subOffset);
      if (drawX + HORIZON_SEG_W < 0 || drawX > endX) continue;
      const idx = ((Math.floor(sx / HORIZON_SEG_W) + scrollCells) % HORIZON_LEN + HORIZON_LEN) % HORIZON_LEN;
      const seg = profile[idx];

      const lineY = Math.round(yPos + seg.bump * dir);
      ctx.fillRect(drawX, lineY, HORIZON_SEG_W, 2);

      if (seg.speckA > 0) {
        const py = Math.round(yPos + seg.speckA * dir);
        if (py > 22 && py < H - 1) {
          ctx.fillRect(drawX, py, 2, 1);
        }
      }
      if (seg.speckB > 0) {
        const py = Math.round(yPos + seg.speckB * dir);
        if (py > 22 && py < H - 1) {
          ctx.fillRect(drawX + 2, py, 3, 1);
        }
      }
    }
  }

  function drawDino(pal) {
    let sprite;
    if (state === 'gameover') {
      sprite = DINO_CRASH;
    } else if (state === 'idle') {
      sprite = dino.blinking ? DINO_BLINK : DINO_IDLE;
    } else if (zeroGActive) {
      sprite = dino.runFrame === 0 ? DINO_RUN1 : DINO_RUN2;
    } else if (!dino.grounded) {
      sprite = DINO_IDLE;
    } else if (dino.ducking) {
      sprite = dino.runFrame === 0 ? DINO_DUCK1 : DINO_DUCK2;
    } else {
      sprite = dino.runFrame === 0 ? DINO_RUN1 : DINO_RUN2;
    }

    const flipY =
      state === 'gameover'
        ? dino.crashOrientation === -1
        : gravityDir === -1;

    const w = sprite[0].length * PX;
    const h = sprite.length * PX;

    if (dino.tumbling) {
      ctx.save();
      ctx.translate(Math.round(dino.x + w / 2), Math.round(dino.y + h / 2));
      ctx.rotate(dino.tumbleAngle);
      drawBitmap(ctx, sprite, -w / 2, -h / 2, PX, pal.ink, flipY);
      ctx.restore();
      return;
    }

    if (dino.flipFlashFrames > 0) {
      ctx.save();
      ctx.globalAlpha = 0.25 * (dino.flipFlashFrames / 10);
      drawBitmap(ctx, sprite, dino.x - 4, dino.y - gravityDir * 10, PX, pal.ink, flipY);
      ctx.restore();
    }

    drawBitmap(ctx, sprite, dino.x, dino.y, PX, pal.ink, flipY);
  }

  function drawHUD(pal) {
    const hudY = 6;
    const s = 2;
    const compact = W < 500;
    const padX = compact ? 2 : 4;
    const leftGap = compact ? 8 : 12;
    const scoreGap = compact ? 10 : 16;

    let gText;
    let arrowChar;
    if (zeroGActive) {
      gText = '0.0g';
      arrowChar = '◇';
    } else if (isNight) {
      gText = gravityDir === -1 ? '-0.16g' : '+0.16g';
      arrowChar = gravityDir === -1 ? '↑' : '↓';
    } else {
      gText = gravityDir === -1 ? '-1.0g' : '+1.0g';
      arrowChar = gravityDir === -1 ? '↑' : '↓';
    }

    drawPixelText(ctx, 'ANTIGRAVITY', padX, hudY, s, pal.ink, 'left', 1);
    const labelW = measurePixelText('ANTIGRAVITY', s, 1);

    drawPixelText(ctx, `${arrowChar}${gText}`, padX + labelW + leftGap, hudY, s, pal.muted, 'left', 1);

    if (zeroGActive) {
      const ratio = Math.max(0, zeroGRemainingMs / ZEROG_DURATION_MS);
      const barX = padX + labelW + leftGap;
      const barY = hudY + 16;
      const barW = 60;
      ctx.fillStyle = pal.cloud;
      ctx.fillRect(barX, barY, barW, 3);
      ctx.fillStyle = pal.ink;
      ctx.fillRect(barX, barY, Math.round(barW * ratio), 3);
    }

    const scoreStr = formatScore(blinkTimerMs > 0 ? blinkScoreValue : score);
    const showCurrentScore =
      blinkTimerMs <= 0 || Math.floor(blinkTimerMs / 180) % 2 === 0;

    if (showCurrentScore) {
      drawPixelText(ctx, scoreStr, W - padX, hudY, s, pal.ink, 'right', 1);
    }

    const currW = measurePixelText('00000', s, 1);
    const hiStr = `HI ${formatScore(highScore)}`;
    drawPixelText(ctx, hiStr, W - padX - currW - scoreGap, hudY, s, pal.muted, 'right', 1);
  }

  function drawCallouts(pal) {
    if (slowMoActive && state === 'playing') {
      const blinkOn = Math.floor(performance.now() / 240) % 2 === 0;
      const boxW = 304;
      const boxH = 54;
      const bx = Math.round((W - boxW) / 2);
      const by = Math.round(H / 2 - 14);

      ctx.fillStyle = pal.bg;
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 1, by + 1, boxW - 2, boxH - 2);

      const arrow = blinkOn ? ' ↓' : '  ';
      drawPixelText(ctx, 'DOUBLE-TAP / SPACE ×2', W / 2, by + 9, 2, pal.ink, 'center', 1);
      drawPixelText(ctx, `FOR ANTIGRAVITY!${arrow}`, W / 2, by + 31, 2, pal.ink, 'center', 1);
      return;
    }

    if (bannerTimerMs > 0 && state === 'playing') {
      const alpha = bannerTimerMs < 350 ? bannerTimerMs / 350 : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      drawPixelText(ctx, bannerText, W / 2, 86, 2, pal.ink, 'center', 1);
      if (bannerSub) {
        drawPixelText(ctx, bannerSub, W / 2, 106, 1, pal.muted, 'center', 1);
      }
      ctx.restore();
    }
  }

  function drawGameOverOverlay(pal) {
    const textW = measurePixelText('G A M E   O V E R', 2, 1);
    const padX = 16;
    ctx.fillStyle = pal.bg;
    ctx.globalAlpha = 0.88;
    ctx.fillRect(Math.round(W / 2 - textW / 2 - padX), Math.round(H / 2 - 28), Math.round(textW + padX * 2), 26);
    ctx.globalAlpha = 1;

    drawPixelText(ctx, 'G A M E   O V E R', W / 2, H / 2 - 22, 2, pal.ink, 'center', 1);

    const { x, y, w, h } = getReplayBtn();
    ctx.fillStyle = pal.ink;
    ctx.fillRect(x + 2, y, w - 4, h);
    ctx.fillRect(x, y + 2, w, h - 4);

    drawBitmap(ctx, REPLAY_ARROW, x + 7, y + 5, 2, pal.bg, false);
  }

  function render() {
    const pal = getPalette();

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);

    if (nightFade > 0.02) {
      ctx.save();
      ctx.globalAlpha = nightFade * 0.85;
      const moonSprite = MOON_PHASES[moonPhase];
      drawBitmap(ctx, moonSprite, moonX, CEIL_Y + 20, PX, pal.skyAccent, false);

      const starTick = Math.floor(elapsedFrames / 22);
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const frame = STAR_FRAMES[(st.frame + starTick) % STAR_FRAMES.length];
        drawBitmap(ctx, frame, st.x, st.y, PX, pal.skyAccent, false);
      }
      ctx.restore();
    }

    if (state !== 'idle') {
      for (const c of clouds) {
        drawBitmap(ctx, CLOUD_SPRITE, c.x, c.y, 1, pal.cloud, false);
      }
    }

    if (zeroGActive) {
      ctx.fillStyle = pal.muted;
      for (const m of dustMotes) {
        ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
      }
    }

    drawHorizon(CEIL_Y, CEIL_PROFILE, true, pal);

    if (floorVisible && floorY < H + 8) {
      drawHorizon(floorY, FLOOR_PROFILE, false, pal);
    }

    for (const ob of obstacles) {
      if (ob.kind === 'ptero') {
        const sprite = ob.wingFrame === 0 ? PTERO_DOWN : PTERO_UP;
        drawBitmap(ctx, sprite, ob.x, ob.y, PX, pal.ink, ob.surface === -1);
      } else if (ob.kind === 'drift') {
        ctx.save();
        const cx = Math.round(ob.x + ob.w / 2);
        const cy = Math.round(ob.y + ob.h / 2);
        ctx.translate(cx, cy);
        const snappedAngle = Math.round(ob.angle / (Math.PI / 12)) * (Math.PI / 12);
        ctx.rotate(snappedAngle);
        drawBitmap(ctx, ob.sprite, -ob.w / 2, -ob.h / 2, PX, pal.ink, false);
        ctx.restore();
      } else {
        drawBitmap(ctx, ob.sprite, ob.x, ob.y, PX, pal.ink, ob.surface === -1);
      }
    }

    ctx.fillStyle = pal.muted;
    for (const p of particles) {
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }

    drawDino(pal);
    drawHUD(pal);
    drawCallouts(pal);

    if (state === 'gameover') {
      drawGameOverOverlay(pal);
    }
  }

  // =========================================================================
  // CLIENT-SIDE MONOCHROME PNG SCORE CARD GENERATOR (1-click share / download)
  // =========================================================================
  function generateScoreCardCanvas() {
    const cw = 960;
    const ch = 504;
    const card = document.createElement('canvas');
    card.width = cw;
    card.height = ch;
    const c = card.getContext('2d');
    c.imageSmoothingEnabled = false;

    const pal = getPalette();

    c.fillStyle = pal.bg;
    c.fillRect(0, 0, cw, ch);

    c.strokeStyle = pal.ink;
    c.lineWidth = 4;
    c.strokeRect(18, 18, cw - 36, ch - 36);
    c.lineWidth = 2;
    c.strokeRect(26, 26, cw - 52, ch - 52);

    drawPixelText(c, 'ANTIGRAVITY DINO', 48, 48, 3, pal.ink, 'left', 1);
    drawPixelText(c, 'ERR_GRAVITY_REVERSED', cw - 48, 54, 2, pal.muted, 'right', 1);

    c.fillStyle = pal.cloud;
    c.fillRect(48, 84, cw - 96, 2);

    const sceneTop = 104;
    const sceneBot = 296;
    c.fillStyle = pal.ink;
    c.fillRect(48, sceneTop, cw - 96, 3);
    if (floorVisible) {
      c.fillRect(48, sceneBot, cw - 96, 3);
    }

    drawBitmap(c, CLOUD_SPRITE, 160, floorVisible ? 186 : 254, 2, pal.cloud, false);
    drawBitmap(c, CLOUD_SPRITE, 640, floorVisible ? 168 : 242, 2, pal.cloud, false);

    if (furthestAnomaly >= 4) {
      drawBitmap(c, MOON_PHASES[0], 790, 124, 3, pal.skyAccent, false);
      drawBitmap(c, STAR_FRAMES[2], 730, 146, 2, pal.skyAccent, false);
      drawBitmap(c, STAR_FRAMES[1], 864, 154, 2, pal.skyAccent, false);
    }

    drawBitmap(c, CACTUS_SMALL_2, 460, sceneTop, 2, pal.ink, true);
    if (floorVisible) {
      drawBitmap(c, CACTUS_SPIRE, 608, sceneTop, 2, pal.ink, true);
      drawBitmap(c, CACTUS_LARGE_1, 316, sceneBot - CACTUS_LARGE_1.length * 2, 2, pal.ink, false);
    }
    if (furthestAnomaly >= 3) {
      c.save();
      c.translate(768, 214);
      c.rotate(0.45);
      drawBitmap(c, CACTUS_DRIFT, -13, -14, 2, pal.ink, false);
      c.restore();
    }

    c.save();
    const dx = 148;
    const dy = dino.crashOrientation === -1 ? sceneTop + 42 : sceneBot - 44;
    c.translate(dx, dy);
    if (dino.crashOrientation === -1 || dino.crashInZeroG) {
      c.rotate(0.32);
    }
    drawBitmap(
      c,
      DINO_CRASH,
      -(DINO_CRASH[0].length * 3) / 2,
      -(DINO_CRASH.length * 3) / 2,
      3,
      pal.ink,
      dino.crashOrientation === -1
    );
    c.restore();

    const scoreText = formatScore(score);
    const hiText = formatScore(highScore);
    const anomalyLabel = ANOMALIES[furthestAnomaly].label;

    drawPixelText(c, 'SCORE', 48, 324, 2, pal.muted, 'left', 1);
    drawPixelText(c, scoreText, 48, 348, 5, pal.ink, 'left', 1);

    drawPixelText(c, `HI ${hiText}`, 310, 324, 2, pal.muted, 'left', 1);
    drawPixelText(c, `FLIPS ${String(flipCount).padStart(2, '0')}`, 310, 356, 2, pal.ink, 'left', 1);

    drawPixelText(c, 'FURTHEST ANOMALY REACHED', 48, 408, 2, pal.muted, 'left', 1);
    drawPixelText(c, anomalyLabel, 48, 434, 3, pal.ink, 'left', 1);

    const hostLabel = (window.location.host || 'ANTIGRAVITY DINO').toUpperCase();
    drawPixelText(c, hostLabel, cw - 48, 442, 2, pal.muted, 'right', 1);

    return card;
  }

  function closeScoreCardPreview() {
    if (!previewOpen) return;
    previewOpen = false;
    scorecardModal.hidden = true;
    shareStatus.textContent = '';
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
    scorecardPreviewImg.removeAttribute('src');
    previewBlob = null;
  }

  async function openScoreCardPreview() {
    shareCardBtn.disabled = true;
    shareStatus.textContent = '';
    try {
      const cardCanvas = generateScoreCardCanvas();
      const blob = await new Promise((resolve) => cardCanvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('PNG export unavailable');

      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }

      const scoreStr = formatScore(score);
      previewBlob = blob;
      previewFilename = `antigravity-dino-${scoreStr}.png`;
      const anomalyLabel = ANOMALIES[furthestAnomaly].label;
      previewShareText = `Antigravity Dino — Score ${scoreStr} | ${anomalyLabel}`;
      previewObjectUrl = URL.createObjectURL(blob);

      scorecardPreviewImg.src = previewObjectUrl;

      let canNativeShare = false;
      try {
        const testFile = new File([blob], previewFilename, { type: 'image/png' });
        canNativeShare = Boolean(
          navigator.canShare && navigator.canShare({ files: [testFile] }) && navigator.share
        );
      } catch {
        canNativeShare = false;
      }
      scorecardShareBtn.hidden = !canNativeShare;

      previewOpen = true;
      scorecardModal.hidden = false;
      scorecardDownloadBtn.focus();
    } catch {
      shareStatus.textContent = 'Preview failed';
    } finally {
      shareCardBtn.disabled = false;
    }
  }

  function saveScoreCardPNG() {
    if (!previewBlob || !previewObjectUrl) return;
    const link = document.createElement('a');
    link.href = previewObjectUrl;
    link.download = previewFilename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    shareStatus.textContent = 'PNG saved!';
  }

  async function shareScoreCardNative() {
    if (!previewBlob) return;
    try {
      const file = new File([previewBlob], previewFilename, { type: 'image/png' });
      await navigator.share({
        title: 'Antigravity Dino',
        text: previewShareText,
        files: [file],
      });
      shareStatus.textContent = 'Shared!';
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      saveScoreCardPNG();
    }
  }

  // =========================================================================
  // INPUT LISTENERS (1-button desktop + mobile, silent G/Shift/Swipe & Duck)
  // =========================================================================
  window.addEventListener('keydown', (e) => {
    const code = e.code;

    if (previewOpen) {
      if (code === 'Escape') {
        e.preventDefault();
        closeScoreCardPreview();
      }
      return;
    }

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      e.preventDefault();
      if (!e.repeat) {
        handlePrimaryPress();
      }
      return;
    }

    if (code === 'ArrowDown' || code === 'KeyS') {
      e.preventDefault();
      duckHeld = true;
      return;
    }

    if (code === 'KeyG' || code === 'ShiftLeft' || code === 'ShiftRight') {
      if (!e.repeat) {
        if (state === 'idle') {
          startFromIdle();
        } else {
          triggerAntigravity();
        }
      }
      return;
    }

    if (code === 'Enter' && state === 'gameover') {
      e.preventDefault();
      handlePrimaryPress();
      return;
    }

    if (code === 'KeyM' && !e.repeat) {
      sfx.setMuted(!sfx.muted);
      syncMuteUI();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (previewOpen) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      handlePrimaryRelease();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      duckHeld = false;
    }
  });

  window.addEventListener('blur', () => {
    jumpHeld = false;
    duckHeld = false;
    duckPointerId = null;
    swipePointerId = null;
    if (touchDuckBtn) touchDuckBtn.classList.remove('is-pressed');
    if (touchFlipBtn) touchFlipBtn.classList.remove('is-pressed');
  });

  if (touchDuckBtn) {
    const releaseDuck = (e) => {
      if (e && duckPointerId !== null && e.pointerId !== undefined && e.pointerId !== duckPointerId) return;
      duckHeld = false;
      duckPointerId = null;
      touchDuckBtn.classList.remove('is-pressed');
    };
    touchDuckBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      sfx.unlock();
      if (state !== 'playing') return;
      duckPointerId = e.pointerId;
      duckHeld = true;
      touchDuckBtn.classList.add('is-pressed');
      try { touchDuckBtn.setPointerCapture(e.pointerId); } catch {}
    });
    touchDuckBtn.addEventListener('pointerup', releaseDuck);
    touchDuckBtn.addEventListener('pointercancel', releaseDuck);
    touchDuckBtn.addEventListener('lostpointercapture', releaseDuck);
  }

  if (touchFlipBtn) {
    const releaseFlip = () => touchFlipBtn.classList.remove('is-pressed');
    touchFlipBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      sfx.unlock();
      if (state !== 'playing' || zeroGActive) return;
      touchFlipBtn.classList.add('is-pressed');
      triggerAntigravity();
    });
    touchFlipBtn.addEventListener('pointerup', releaseFlip);
    touchFlipBtn.addEventListener('pointercancel', releaseFlip);
    touchFlipBtn.addEventListener('lostpointercapture', releaseFlip);
  }

  function isPointInReplayButton(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const btn = getReplayBtn();
    const lx = ((clientX - rect.left) / rect.width) * W;
    const ly = ((clientY - rect.top) / rect.height) * H;
    return (
      lx >= btn.x - 12 &&
      lx <= btn.x + btn.w + 12 &&
      ly >= btn.y - 12 &&
      ly <= btn.y + btn.h + 12
    );
  }

  window.addEventListener(
    'pointerdown',
    (e) => {
      if (previewOpen) return;
      if (e.target && e.target.closest('button, a')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const inDinoArea = Boolean(e.target && e.target.closest('#canvas-stage'));

      if (state === 'idle') {
        if (!inDinoArea) return;
        e.preventDefault();
        touchStartY = e.clientY;
        touchStartX = e.clientX;
        touchSwiped = false;
        handlePrimaryPress();
        return;
      }

      if (state === 'gameover') {
        if (!inDinoArea) return;
        e.preventDefault();
        if (e.target === canvas && isPointInReplayButton(e.clientX, e.clientY)) {
          resetRun(true);
          lastJumpPressRealTime = performance.now();
          jumpHeld = true;
          performJump();
          return;
        }
        touchStartY = e.clientY;
        touchStartX = e.clientX;
        touchSwiped = false;
        handlePrimaryPress();
        return;
      }

      e.preventDefault();
      swipePointerId = e.pointerId;
      touchStartY = e.clientY;
      touchStartX = e.clientX;
      touchSwiped = false;
      handlePrimaryPress();
    },
    { passive: false }
  );

  window.addEventListener(
    'pointermove',
    (e) => {
      if (previewOpen || touchStartY === null || touchSwiped || state !== 'playing') return;
      if (swipePointerId !== null && e.pointerId !== swipePointerId) return;
      const dy = e.clientY - touchStartY;
      const dx = e.clientX - touchStartX;
      if (Math.abs(dy) > 34 && Math.abs(dy) > Math.abs(dx) * 1.2) {
        touchSwiped = true;
        triggerAntigravity(dy > 0 ? 1 : -1);
      }
    },
    { passive: true }
  );

  const clearPointer = (e) => {
    if (e && duckPointerId !== null && e.pointerId === duckPointerId) {
      duckHeld = false;
      duckPointerId = null;
      if (touchDuckBtn) touchDuckBtn.classList.remove('is-pressed');
      return;
    }
    if (e && swipePointerId !== null && e.pointerId !== swipePointerId) return;
    swipePointerId = null;
    touchStartY = null;
    touchStartX = null;
    touchSwiped = false;
    handlePrimaryRelease();
  };

  window.addEventListener('pointerup', clearPointer);
  window.addEventListener('pointercancel', clearPointer);

  shareCardBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openScoreCardPreview();
  });

  scorecardDownloadBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    saveScoreCardPNG();
  });

  scorecardShareBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    shareScoreCardNative();
  });

  scorecardCloseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeScoreCardPreview();
  });

  scorecardCloseX.addEventListener('click', (e) => {
    e.stopPropagation();
    closeScoreCardPreview();
  });

  scorecardModal.addEventListener('click', (e) => {
    if (e.target === scorecardModal) {
      closeScoreCardPreview();
    }
  });

  muteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.setMuted(!sfx.muted);
    syncMuteUI();
    muteBtn.blur();
  });

  // =========================================================================
  // ANIMATION LOOP
  // =========================================================================
  let lastTimestamp = performance.now();
  function frameLoop(now) {
    const dtMs = now - lastTimestamp;
    lastTimestamp = now;
    update(dtMs);
    render();
    requestAnimationFrame(frameLoop);
  }

  // Boot cleanly on upside-down ceiling horizon (-1.0g)
  setupCanvasDPR();
  window.addEventListener('resize', setupCanvasDPR);
  resetRun(false);
  render();
  requestAnimationFrame(frameLoop);
})();
