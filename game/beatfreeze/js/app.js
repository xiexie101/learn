(function (global) {
  'use strict';

  const BF = (global.BeatFreeze = global.BeatFreeze || {});
  const audioEngine = new BF.HipHopGrooveEngine();
  const demoSim = new BF.DemoPoseSimulator();

  const els = {
    video: document.getElementById('webcamVideo'),
    stageCanvas: document.getElementById('stageCanvas'),
    loadingOverlay: document.getElementById('loadingOverlay'),
    loadingText: document.getElementById('loadingText'),
    toastContainer: document.getElementById('toastContainer'),
    vinylBadge: document.getElementById('vinylBadge'),
    muteToggleBtn: document.getElementById('muteToggleBtn'),
    muteIcon: document.getElementById('muteIcon'),
    muteLabel: document.getElementById('muteLabel'),
    challengeBanner: document.getElementById('challengeBanner'),
    challengeBannerText: document.getElementById('challengeBannerText'),
    clearChallengeBtn: document.getElementById('clearChallengeBtn'),
    hudModePill: document.getElementById('hudModePill'),
    hudFramingPill: document.getElementById('hudFramingPill'),
    hudRoundPill: document.getElementById('hudRoundPill'),
    hudBpmPill: document.getElementById('hudBpmPill'),
    lamps: [1, 2, 3, 4].map((i) => document.getElementById(`lamp${i}`)),
    idleControls: document.getElementById('idleControls'),
    playingBar: document.getElementById('playingBar'),
    playingStatusText: document.getElementById('playingStatusText'),
    abortPlayBtn: document.getElementById('abortPlayBtn'),
    enableCamBtn: document.getElementById('enableCamBtn'),
    enableCamBtnText: document.getElementById('enableCamBtnText'),
    startGameBtn: document.getElementById('startGameBtn'),
    demoSoloBtn: document.getElementById('demoSoloBtn'),
    demoDuoBtn: document.getElementById('demoDuoBtn'),
    ghostCamBtn: document.getElementById('ghostCamBtn'),
    wristHintToggleBtn: document.getElementById('wristHintToggleBtn'),
    playingWristHintBtn: document.getElementById('playingWristHintBtn'),
    previewGrooveBtn: document.getElementById('previewGrooveBtn'),
    grooveBtns: Array.from(document.querySelectorAll('#grooveDeck .seg-btn')),
    framingBtns: Array.from(document.querySelectorAll('#framingDeck .seg-btn')),
    bpmBtns: Array.from(document.querySelectorAll('#bpmDeck .seg-btn')),
    headwearBtns: Array.from(document.querySelectorAll('#headwearDeck .seg-btn')),
    liveStageSection: document.getElementById('liveStageSection'),
    resultSection: document.getElementById('resultSection'),
    resultGradeBadge: document.getElementById('resultGradeBadge'),
    resultModeTag: document.getElementById('resultModeTag'),
    resultGrooveTag: document.getElementById('resultGrooveTag'),
    resultTitleBadge: document.getElementById('resultTitleBadge'),
    resultSeedTag: document.getElementById('resultSeedTag'),
    resultCoverTitle: document.getElementById('resultCoverTitle'),
    resultSummaryLine: document.getElementById('resultSummaryLine'),
    resultScoreStrip: document.getElementById('resultScoreStrip'),
    retryGameBtn: document.getElementById('retryGameBtn'),
    backIdleBtn: document.getElementById('backIdleBtn'),
    styleStickBtn: document.getElementById('styleStickBtn'),
    styleAcidBtn: document.getElementById('styleAcidBtn'),
    styleCyberBtn: document.getElementById('styleCyberBtn'),
    stylePixelBtn: document.getElementById('stylePixelBtn'),
    styleGraffitiBtn: document.getElementById('styleGraffitiBtn'),
    styleHalftoneBtn: document.getElementById('styleHalftoneBtn'),
    styleDuotoneBtn: document.getElementById('styleDuotoneBtn'),
    styleVhsBtn: document.getElementById('styleVhsBtn'),
    rerollCaptionBtn: document.getElementById('rerollCaptionBtn'),
    openFlipbookBtn: document.getElementById('openFlipbookBtn'),
    preview2x2Btn: document.getElementById('preview2x2Btn'),
    preview1x4Btn: document.getElementById('preview1x4Btn'),
    previewReceiptBtn: document.getElementById('previewReceiptBtn'),
    previewMixtapeBtn: document.getElementById('previewMixtapeBtn'),
    previewFilmBtn: document.getElementById('previewFilmBtn'),
    gifModeFlipBtn: document.getElementById('gifModeFlipBtn'),
    gifModeGridBtn: document.getElementById('gifModeGridBtn'),
    exportCurrentBtn: document.getElementById('exportCurrentBtn'),
    exportCurrentLabel: document.getElementById('exportCurrentLabel'),
    exportSecondaryBtn: document.getElementById('exportSecondaryBtn'),
    exportSecondaryLabel: document.getElementById('exportSecondaryLabel'),
    exportGifBtn: document.getElementById('exportGifBtn'),
    exportGifLabel: document.getElementById('exportGifLabel'),
    copyChallengeBtn: document.getElementById('copyChallengeBtn'),
    copyChallengeLabel: document.getElementById('copyChallengeLabel'),
    comicPreviewCanvas: document.getElementById('comicPreviewCanvas'),
    resultPipRadar: document.getElementById('resultPipRadar'),
    pipRadarCanvas: document.getElementById('pipRadarCanvas'),
    flipbookModal: document.getElementById('flipbookModal'),
    flipbookCanvas: document.getElementById('flipbookCanvas'),
    flipbookDots: Array.from(document.querySelectorAll('#flipbookDots .flipbook-dot')),
    closeFlipbookBtn: document.getElementById('closeFlipbookBtn'),
    flipTogglePlayBtn: document.getElementById('flipTogglePlayBtn'),
    flipSpeedSlow: document.getElementById('flipSpeedSlow'),
    flipSpeedNormal: document.getElementById('flipSpeedNormal'),
    flipSpeedFast: document.getElementById('flipSpeedFast'),
    modalExportGifBtn: document.getElementById('modalExportGifBtn'),
    modalExportGifLabel: document.getElementById('modalExportGifLabel'),
  };

  let lastToastText = '';
  function showToast(msg, duration = 2600) {
    const text = msg === lastToastText ? `${msg}\u00A0` : msg;
    lastToastText = msg;
    const div = document.createElement('div');
    div.className = 'zine-toast';
    div.textContent = text;
    els.toastContainer.appendChild(div);
    setTimeout(() => {
      div.style.transition = 'opacity 0.22s ease, transform 0.22s ease';
      div.style.opacity = '0';
      div.style.transform = 'translateY(-6px)';
      setTimeout(() => div.remove(), 240);
    }, duration);
  }

  let state = {
    phase: 'Idle',
    camera: { status: 'Uninitialized' },
    pendingChallenge: null,
    bpm: 96,
    preferredBpm: 96,
    groove: 'BoomBap',
    preferredFraming: 'Auto',
    headwear: 'BucketHat',
    soundMuted: false,
    ghostCamAssist: false,
    showWristHint: false,
    startHoldProgress: 0,
    retryHoldProgress: 0,
    readyForRetryGate: false,
    nonRaisedFrames: 0,
    resultEnteredPerfMs: 0,
    lastGateReason: 'idle',
    comboCount: 0,
    previewLayout: 'Grid2x2',
    gifExportMode: 'Flipbook',
  };

  const runtime = {
    sessionToken: 0,
    cameraRequestToken: 0,
    poseLandmarker: null,
    mediaStream: null,
    ghostCanvas: null,
    lastInferenceMs: 0,
    lastVideoTime: -1,
    lastVideoAdvMs: 0,
    lastMpTimestamp: 0,
    latestPlayers: [],
    smoothedPlayers: [],
    trails: [],
    particles: [],
    liveMatchScore: 0,
    liveArmLocks: { leftLocked: false, rightLocked: false },
    wasLockedThisRound: false,
    lastLockParticleMs: 0,
    lastBeatPerfMs: 0,
    roundStartPerfMs: 0,
    beatIntervalMs: (60 / 96) * 1000,
    schedulerTimer: null,
    scheduledTimers: new Set(),
    nextBeatPerfMs: 0,
    scheduledBeatCounter: 0,
    activeBeat4PerfMs: null,
    flashAlpha: 0,
    shakeIntensity: 0,
    shutterCloseAnim: 0,
    sfxBurst: null,
    judgeBurst: null,
    boilingSeed: 1,
    lastBoilTick: 0,
    flipbookTimer: null,
    flipbookPaused: false,
    flipbookStep: 0,
    flipbookDelayMs: 165,
    isExportingGif: false,
    lastAudioScheduledTime: null,
    audioLookaheadCount: 0,
  };

  function clearAllScheduledTimers() {
    if (runtime.schedulerTimer) {
      clearInterval(runtime.schedulerTimer);
      runtime.schedulerTimer = null;
    }
    runtime.scheduledTimers.forEach((id) => clearTimeout(id));
    runtime.scheduledTimers.clear();
    runtime.activeBeat4PerfMs = null;
    audioEngine.resetSessionBus();
  }

  function scheduleGuardedTimeout(fn, delayMs, token) {
    const id = setTimeout(() => {
      runtime.scheduledTimers.delete(id);
      if (token !== runtime.sessionToken) return;
      fn();
    }, delayMs);
    runtime.scheduledTimers.add(id);
    return id;
  }

  function releaseRingBuffer(buf) {
    if (!buf) return;
    for (const c of buf) {
      if (c && c.rawFrameImage) BF.releaseCanvas(c.rawFrameImage);
    }
  }

  function spawnBurstParticles(count, palette = [BF.COLORS.red, BF.COLORS.blue, BF.COLORS.yellow, BF.COLORS.mint]) {
    if (BF.prefersReducedMotion()) return;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 0.25 + Math.random() * 0.55;
      runtime.particles.push({
        nx: 0.5 + (Math.random() - 0.5) * 0.18,
        ny: 0.48 + (Math.random() - 0.5) * 0.18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.1,
        size: 0.012 + Math.random() * 0.014,
        color: palette[i % palette.length],
        life: 1.0,
        shape: i % 3,
      });
    }
    if (runtime.particles.length > 48) {
      runtime.particles.splice(0, runtime.particles.length - 48);
    }
  }

  function resolveFraming(players) {
    if (state.pendingChallenge) return state.pendingChallenge.framing;
    if (state.preferredFraming === 'HalfBody' || state.preferredFraming === 'FullBody') {
      return state.preferredFraming;
    }
    if (players.length > 0) {
      const sk = players[0].skeleton2D;
      if (sk.kneeL && sk.kneeR && (sk.kneeL.visibility ?? 0) > 0.55 && (sk.kneeR.visibility ?? 0) > 0.55 && sk.kneeL.y < 0.92) {
        return 'FullBody';
      }
    }
    return 'HalfBody';
  }

  function highlightBeatLamp(beatInBar) {
    els.lamps.forEach((lamp, i) => {
      lamp.classList.toggle('active', i + 1 === beatInBar);
    });
  }

  function captureLocalSnapshotCanvas(players, round) {
    if (state.camera.status === 'Demo') {
      return BF.createDemoMockCameraFrame(players, state.calibration, round);
    }
    const v = els.video;
    if (!v || v.readyState < 2 || !v.videoWidth) return null;
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = Math.round((480 * v.videoHeight) / v.videoWidth) || 360;
    const ctx = c.getContext('2d');
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(v, 0, 0, c.width, c.height);
    return c;
  }

  function sampleIntoBestFrameBuffer() {
    if (state.phase !== 'Playing') return;
    const players = runtime.latestPlayers;
    if (!players.length) return;

    const round = state.beatPlan[state.activeRoundIndex];
    const { poseScore, scoreDetail } = BF.evaluateCurrentPose(players, round);
    const avgVel = players.reduce((s, p) => s + (p.limbVelocity || 0), 0) / players.length;
    const stabilityScore = Math.round(Math.max(20, Math.min(100, 100 - avgVel * 45)));
    const timeDistMs = runtime.activeBeat4PerfMs ? Math.abs(performance.now() - runtime.activeBeat4PerfMs) : 0;
    const timingCloseness = Math.round(Math.max(0, 100 - (timeDistMs / 200) * 100));
    const newVal = poseScore * 0.70 + stabilityScore * 0.22 + timingCloseness * 0.08;

    let evictIdx = -1;
    if (state.ringBuffer.length >= 6) {
      let worstVal = Infinity;
      state.ringBuffer.forEach((c, idx) => {
        const val = c.poseScore * 0.70 + c.stabilityScore * 0.22 + c.timingCloseness * 0.08;
        if (val < worstVal) {
          worstVal = val;
          evictIdx = idx;
        }
      });
      if (newVal <= worstVal) return;
    }

    const rawFrameImage = captureLocalSnapshotCanvas(players, round);
    const candidate = {
      timestamp: performance.now(),
      players: BF.clonePlayersSnapshot(players),
      poseScore,
      stabilityScore,
      timingCloseness,
      scoreDetail,
      rawFrameImage,
    };

    if (evictIdx !== -1) {
      const evicted = state.ringBuffer.splice(evictIdx, 1)[0];
      if (evicted?.rawFrameImage) BF.releaseCanvas(evicted.rawFrameImage);
    }
    state.ringBuffer.push(candidate);
  }

  function transitionToIdle() {
    runtime.sessionToken++;
    clearAllScheduledTimers();
    if (state.phase === 'Playing') releaseRingBuffer(state.ringBuffer);
    if (state.phase === 'Result') BF.releasePanelResources(state.panels);
    if (els.flipbookModal.open) els.flipbookModal.close();
    closeFlipbookPlaybackOnly();
    demoSim.simulateYGesture = false;

    state = {
      phase: 'Idle',
      camera: state.camera,
      pendingChallenge: state.pendingChallenge,
      bpm: state.pendingChallenge ? state.pendingChallenge.bpm : (state.preferredBpm || 96),
      preferredBpm: state.preferredBpm || 96,
      groove: state.groove,
      preferredFraming: state.preferredFraming,
      headwear: state.headwear,
      soundMuted: state.soundMuted,
      ghostCamAssist: state.ghostCamAssist,
      showWristHint: state.showWristHint,
      startHoldProgress: 0,
      retryHoldProgress: 0,
      readyForRetryGate: false,
      nonRaisedFrames: 0,
      resultEnteredPerfMs: 0,
      lastGateReason: 'idle',
      comboCount: 0,
      previewLayout: state.previewLayout || 'Grid2x2',
      gifExportMode: state.gifExportMode || 'Flipbook',
    };
    runtime.liveMatchScore = 0;
    runtime.liveArmLocks = { leftLocked: false, rightLocked: false };
    runtime.wasLockedThisRound = false;
    runtime.judgeBurst = null;
    runtime.trails = [];
    runtime.particles = [];
    syncUIWithState();
  }

  function transitionToPrepare() {
    if (state.phase !== 'Idle' && state.phase !== 'Result') return;
    if (state.camera.status !== 'Ready' && state.camera.status !== 'Demo') {
      showToast('请先开启摄像头，或点击「无摄像头试玩」立刻体验！');
      return;
    }
    runtime.sessionToken++;
    clearAllScheduledTimers();
    if (state.phase === 'Result') BF.releasePanelResources(state.panels);
    if (els.flipbookModal.open) els.flipbookModal.close();
    closeFlipbookPlaybackOnly();
    demoSim.simulateYGesture = false;

    audioEngine.ensureContext();
    audioEngine.setGroove(state.groove);
    demoSim.randomizeImperfections();

    const bpm = state.pendingChallenge ? state.pendingChallenge.bpm : state.bpm;
    state = {
      phase: 'Prepare',
      camera: state.camera,
      pendingChallenge: state.pendingChallenge,
      bpm,
      preferredBpm: state.preferredBpm || 96,
      groove: state.groove,
      preferredFraming: state.preferredFraming,
      headwear: state.headwear,
      soundMuted: state.soundMuted,
      ghostCamAssist: state.ghostCamAssist,
      showWristHint: state.showWristHint,
      beatCountDown: 1,
      sampledShoulderSpans: [],
      comboCount: 0,
      readyForRetryGate: false,
      nonRaisedFrames: 0,
      resultEnteredPerfMs: 0,
      lastGateReason: 'inactive',
      previewLayout: state.previewLayout || 'Grid2x2',
      gifExportMode: state.gifExportMode || 'Flipbook',
    };
    runtime.sfxBurst = { text: 'READY?', color: BF.COLORS.yellow, until: performance.now() + 620 };
    runtime.judgeBurst = null;
    runtime.trails = [];
    runtime.particles = [];
    syncUIWithState();
    startUnifiedBeatScheduler(runtime.sessionToken);
  }

  function transitionPrepareToPlaying() {
    if (state.phase !== 'Prepare') return;
    const players = runtime.latestPlayers;
    const spans = state.sampledShoulderSpans;
    const avgSpan = spans.length ? spans.reduce((a, b) => a + b, 0) / spans.length : 0.18;
    const calibration = {
      shoulderSpan: avgSpan,
      headRadiusRatio: 0.35,
      strokeWidthRatio: 0.088,
    };

    const isDuo = players.length >= 2 || (state.camera.status === 'Demo' && demoSim.duoMode);
    const mode = isDuo
      ? {
          kind: 'Duo',
          p1: { slot: 'P1', accessory: state.headwear || 'BucketHat', accentColor: BF.COLORS.red },
          p2: { slot: 'P2', accessory: 'Sunglasses', accentColor: BF.COLORS.blue },
        }
      : { kind: 'Solo', p1: { slot: 'P1', accessory: state.headwear || 'BucketHat', accentColor: BF.COLORS.red } };

    const framing = resolveFraming(players);
    const beatPlan = BF.buildBeatPlan(framing, state.pendingChallenge, isDuo);
    if (!isDuo && beatPlan.some((r) => r.soloFallbackForDuo)) {
      showToast('检测到单人游玩双人挑战码：双人招式自动由你独狼演绎 P1 位！', 3400);
    } else if (state.camera.status === 'Ready' && framing === 'FullBody' && players.length > 0 && !(players[0].skeleton2D.kneeL?.visibility > 0.5)) {
      showToast('提示：含站立全身动作，后退两步露出双腿得分更高！', 3400);
    }

    runtime.roundStartPerfMs = performance.now();
    runtime.wasLockedThisRound = false;
    state = {
      phase: 'Playing',
      camera: state.camera,
      pendingChallenge: state.pendingChallenge,
      mode,
      framing,
      bpm: state.bpm,
      preferredBpm: state.preferredBpm || 96,
      groove: state.groove,
      preferredFraming: state.preferredFraming,
      headwear: state.headwear,
      soundMuted: state.soundMuted,
      ghostCamAssist: state.ghostCamAssist,
      showWristHint: state.showWristHint,
      calibration,
      beatPlan,
      activeRoundIndex: 0,
      currentBeatInBar: 1,
      ringBuffer: [],
      completedPanels: [],
      comboCount: 0,
      previewLayout: state.previewLayout || 'Grid2x2',
      gifExportMode: state.gifExportMode || 'Flipbook',
    };
    runtime.sfxBurst = { text: 'GO!', color: BF.COLORS.red, until: performance.now() + 500 };
    audioEngine.playVinylScratch(0.01);
    syncUIWithState();
  }

  function closeFreezeWindowAndAdvance(expectedRoundIndex = null) {
    if (state.phase !== 'Playing') return;
    if (expectedRoundIndex !== null && state.activeRoundIndex !== expectedRoundIndex) return;
    runtime.activeBeat4PerfMs = null;
    const round = state.beatPlan[state.activeRoundIndex];
    const buffer = state.ringBuffer;

    let panel;
    if (!buffer.length) {
      panel = { status: 'OutOfFrameGag', round, lastKnownPlayers: BF.clonePlayersSnapshot(runtime.latestPlayers) };
    } else {
      let best = buffer[0];
      let bestScore = -1;
      for (const c of buffer) {
        const comp = c.poseScore * 0.70 + c.stabilityScore * 0.22 + c.timingCloseness * 0.08;
        if (comp > bestScore) {
          bestScore = comp;
          best = c;
        }
      }
      for (const c of buffer) {
        if (c !== best && c.rawFrameImage) BF.releaseCanvas(c.rawFrameImage);
      }
      panel = {
        status: 'Captured',
        round,
        players: best.players,
        score: best.scoreDetail,
        rawFrameImage: best.rawFrameImage,
      };
    }

    const panelScore = BF.getPanelScore(panel);
    let nextCombo = state.comboCount || 0;
    let judgeText = 'OFFBEAT!';
    let judgeColor = BF.COLORS.red;

    if (panel.status === 'Captured' && panelScore >= 88) {
      nextCombo += 1;
      judgeText = nextCombo >= 2 ? `PERFECT!! ×${nextCombo}` : 'PERFECT!!';
      judgeColor = BF.COLORS.mint;
      audioEngine.playCrowdHype(nextCombo >= 3 ? 2 : 1);
      spawnBurstParticles(20, [BF.COLORS.mint, BF.COLORS.yellow]);
    } else if (panel.status === 'Captured' && panelScore >= 70) {
      nextCombo += 1;
      judgeText = nextCombo >= 2 ? `GREAT! ×${nextCombo}` : 'GREAT!';
      judgeColor = BF.COLORS.yellow;
      spawnBurstParticles(14);
    } else if (panel.status === 'Captured' && panelScore >= 55) {
      nextCombo = 0;
      judgeText = 'CLOSE...';
      judgeColor = BF.COLORS.blue;
      spawnBurstParticles(8);
    } else {
      nextCombo = 0;
      judgeText = panel.status === 'OutOfFrameGag' ? 'WHERE?!' : 'OFFBEAT!';
      judgeColor = BF.COLORS.red;
    }

    const completed = [...state.completedPanels, panel];
    const burstText =
      panel.status === 'OutOfFrameGag'
        ? '404?!'
        : round.kind === 'Freestyle'
          ? (BF.FREESTYLE_BOXES[round.freestyleBoxId]?.sfx || 'FRESH!')
          : panelScore >= 82
            ? BF.POSE_LIBRARY[round.targetPoseId].sfx
            : 'SNAP!';

    runtime.sfxBurst = {
      text: burstText,
      color: panel.round.kind === 'Freestyle' ? BF.COLORS.yellow : BF.COLORS.red,
      until: performance.now() + 620,
    };
    runtime.judgeBurst = {
      text: judgeText,
      color: judgeColor,
      until: performance.now() + 760,
    };

    if (state.activeRoundIndex < 3) {
      runtime.liveMatchScore = 0;
      runtime.liveArmLocks = { leftLocked: false, rightLocked: false };
      runtime.wasLockedThisRound = false;
      state = {
        ...state,
        activeRoundIndex: state.activeRoundIndex + 1,
        currentBeatInBar: 0,
        ringBuffer: [],
        completedPanels: completed,
        comboCount: nextCombo,
      };
      audioEngine.playVinylScratch(0.05);
      syncUIWithState();
    } else {
      clearAllScheduledTimers();
      const scores = completed.map((p) => BF.getPanelScore(p));
      const avg = Math.round(scores.reduce((a, b) => a + b, 0) / 4);
      const ghostTarget = state.pendingChallenge?.ghostScore ?? null;
      const ghostInfo = ghostTarget !== null
        ? { targetScore: ghostTarget, playerAvg: avg, beatKing: avg > ghostTarget }
        : null;

      const rawHash = BF.encodeChallengeHash(state.bpm, state.beatPlan, avg);
      const shareSeed = {
        bpm: state.bpm,
        framing: state.framing,
        standardPoses: [state.beatPlan[0].targetPoseId, state.beatPlan[1].targetPoseId, state.beatPlan[2].targetPoseId],
        freestyleBoxId: state.beatPlan[3].freestyleBoxId,
        ghostScore: avg,
        rawHash,
      };
      const captionSet = BF.buildDynamicZineStory(completed, state.mode, ghostInfo, 0);
      const canRevealRealHalftone = completed.some((p) => p.status === 'Captured' && !!p.rawFrameImage);

      state = {
        phase: 'Result',
        camera: state.camera,
        pendingChallenge: state.pendingChallenge,
        mode: state.mode,
        framing: state.framing,
        bpm: state.bpm,
        preferredBpm: state.preferredBpm || 96,
        groove: state.groove,
        preferredFraming: state.preferredFraming,
        headwear: state.headwear,
        soundMuted: state.soundMuted,
        ghostCamAssist: state.ghostCamAssist,
        showWristHint: state.showWristHint,
        calibration: state.calibration,
        panels: completed,
        renderStyle: { kind: 'StickFigure' },
        canRevealRealHalftone,
        captionSet,
        ghostInfo,
        shareSeed,
        comboCount: nextCombo,
        retryHoldProgress: 0,
        readyForRetryGate: false,
        nonRaisedFrames: 0,
        resultEnteredPerfMs: performance.now(),
        lastGateReason: 'cooldown',
        previewLayout: state.previewLayout || 'Grid2x2',
        gifExportMode: state.gifExportMode || 'Flipbook',
      };
      audioEngine.triggerFinishFanfare(avg >= 82 || ghostInfo?.beatKing);
      syncUIWithState();
      renderResultScreen();
    }
  }

  function startUnifiedBeatScheduler(token) {
    clearAllScheduledTimers();
    const beatDurSec = 60 / state.bpm;
    const beatDurMs = beatDurSec * 1000;
    runtime.beatIntervalMs = beatDurMs;
    runtime.nextBeatPerfMs = performance.now() + 140;
    runtime.scheduledBeatCounter = 0;
    runtime.audioLookaheadCount = 0;
    runtime.lastAudioScheduledTime = null;

    const TOTAL_BEATS = 20;
    runtime.schedulerTimer = setInterval(() => {
      if (token !== runtime.sessionToken) {
        clearAllScheduledTimers();
        return;
      }
      const nowMs = performance.now();
      while (runtime.scheduledBeatCounter < TOTAL_BEATS && runtime.nextBeatPerfMs < nowMs + 110) {
        const beatPerfMs = runtime.nextBeatPerfMs;
        const counter = runtime.scheduledBeatCounter;
        const beatInBar = (counter % 4) + 1;
        const isPrepare = counter < 4;
        const roundIndex = isPrepare ? 0 : Math.floor((counter - 4) / 4);

        let audioScheduled = false;
        if (audioEngine.ctx && audioEngine.ctx.state === 'running') {
          const offsetSec = Math.max(0.005, (beatPerfMs - performance.now()) / 1000);
          const targetAudioTime = audioEngine.ctx.currentTime + offsetSec;
          if (audioEngine.playBeatAt(targetAudioTime, beatInBar, beatDurSec, isPrepare, roundIndex)) {
            runtime.lastAudioScheduledTime = targetAudioTime;
            runtime.audioLookaheadCount++;
          }
          audioScheduled = true;
        }

        const delayMs = Math.max(0, beatPerfMs - nowMs);
        scheduleGuardedTimeout(() => {
          if (!audioScheduled && audioEngine.ctx && audioEngine.ctx.state === 'running') {
            audioEngine.playBeatNow(beatInBar, beatDurSec, isPrepare, roundIndex);
          }
          onBeatHit(counter, beatInBar, beatPerfMs, token);
        }, delayMs, token);

        runtime.nextBeatPerfMs += beatDurMs;
        runtime.scheduledBeatCounter++;
      }
    }, 20);
  }

  function onBeatHit(counter, beatInBar, beatPerfMs, token) {
    if (token !== runtime.sessionToken) return;
    if (state.phase !== 'Prepare' && state.phase !== 'Playing') return;

    runtime.lastBeatPerfMs = performance.now();
    highlightBeatLamp(beatInBar);

    if (counter < 4) {
      state.beatCountDown = beatInBar;
      syncUIWithState();
      return;
    }

    if (counter === 4 && state.phase === 'Prepare') {
      transitionPrepareToPlaying();
    }
    if (state.phase !== 'Playing') return;

    const expectedRound = Math.floor((counter - 4) / 4);
    while (state.phase === 'Playing' && state.activeRoundIndex < expectedRound) {
      closeFreezeWindowAndAdvance(state.activeRoundIndex);
    }
    if (state.phase !== 'Playing') return;

    if (beatInBar === 1) {
      runtime.roundStartPerfMs = performance.now();
    }
    state.currentBeatInBar = beatInBar;
    syncUIWithState();

    if (beatInBar === 3) {
      runtime.activeBeat4PerfMs = beatPerfMs + runtime.beatIntervalMs;
    } else if (beatInBar === 4) {
      const capturedRound = state.activeRoundIndex;
      runtime.flashAlpha = BF.prefersReducedMotion() ? 0.35 : 0.88;
      runtime.shakeIntensity = BF.prefersReducedMotion() ? 0 : 12;
      runtime.shutterCloseAnim = 1.0;
      runtime.activeBeat4PerfMs = beatPerfMs;
      sampleIntoBestFrameBuffer();

      const closeDelay = Math.max(20, (beatPerfMs + 205) - performance.now());
      scheduleGuardedTimeout(() => {
        closeFreezeWindowAndAdvance(capturedRound);
      }, closeDelay, token);
    }
  }

  // ---------------------------------------------------------------------------
  // MediaPipe 本地初始化与推理循环
  // ---------------------------------------------------------------------------
  function withTimeout(promise, ms, msg) {
    let timer;
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(msg)), ms);
      }),
    ]).finally(() => clearTimeout(timer));
  }

  async function initWebcamAndMediaPipe() {
    if (state.camera.status === 'Requesting') return;
    const reqToken = ++runtime.cameraRequestToken;
    state.camera = { status: 'Requesting' };
    els.loadingOverlay.classList.remove('hidden');
    els.loadingText.textContent = '正在请求本地摄像头权限…';
    syncUIWithState();

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('当前环境不支持摄像头（请使用 HTTPS 或 localhost）');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      if (reqToken !== runtime.cameraRequestToken) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      runtime.mediaStream = stream;
      els.video.srcObject = stream;
      await els.video.play();

      if (!runtime.poseLandmarker) {
        els.loadingText.textContent = '正在本地加载 MediaPipe 3D 双人骨骼模型…';
        const vision = await withTimeout(
          import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'),
          15000,
          '模型库加载超时，请切换无摄像头试玩模式'
        );
        if (reqToken !== runtime.cameraRequestToken) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const filesetResolver = await withTimeout(
          vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'),
          15000,
          'WASM 引擎加载超时'
        );
        runtime.poseLandmarker = await withTimeout(
          vision.PoseLandmarker.createFromOptions(filesetResolver, {
            baseOptions: {
              modelAssetPath:
                'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numPoses: 2,
            minPoseDetectionConfidence: 0.5,
            minPosePresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          }),
          15000,
          'Pose 模型下载超时'
        );
      }

      if (reqToken !== runtime.cameraRequestToken) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      state.camera = { status: 'Ready', streamId: stream.id };
      els.loadingOverlay.classList.add('hidden');
      showToast('🎉 摄像头就绪！双手举过头顶呈 Y 字 0.8 秒或按空格开始！');
      syncUIWithState();
    } catch (err) {
      if (reqToken !== runtime.cameraRequestToken) return;
      console.warn('Camera / MediaPipe init failed:', err);
      if (runtime.mediaStream) {
        runtime.mediaStream.getTracks().forEach((t) => t.stop());
        runtime.mediaStream = null;
      }
      els.loadingOverlay.classList.add('hidden');
      state.camera = { status: 'Denied', reason: err?.message || 'PermissionDenied' };
      showToast('摄像头或模型未就绪，已为你保留「无摄像头试玩」模式！', 3400);
      syncUIWithState();
    }
  }

  function activateDemoMode(duoMode) {
    runtime.cameraRequestToken++;
    els.loadingOverlay.classList.add('hidden');
    if (runtime.mediaStream) {
      runtime.mediaStream.getTracks().forEach((t) => t.stop());
      runtime.mediaStream = null;
    }
    demoSim.configure(duoMode);
    state.camera = { status: 'Demo', duoMode };
    showToast(`🕹️ 已切换到${duoMode ? '双人合拍' : '单人闯关'}模拟模式，按空格或点击开始！`);
    if (state.phase === 'Result') transitionToIdle();
    else syncUIWithState();
  }

  function runInferenceStep(nowMs) {
    const targetInterval = state.phase === 'Playing' ? 48 : 66;
    if (nowMs - runtime.lastInferenceMs < targetInterval) return;
    const dt = Math.max(0.016, (nowMs - runtime.lastInferenceMs) / 1000);
    runtime.lastInferenceMs = nowMs;

    if (state.camera.status === 'Demo') {
      runtime.latestPlayers = demoSim.generatePlayers(nowMs / 1000, state);
    } else if (state.camera.status === 'Ready' && runtime.poseLandmarker && els.video.readyState >= 2) {
      if (els.video.currentTime !== runtime.lastVideoTime) {
        runtime.lastVideoTime = els.video.currentTime;
        runtime.lastVideoAdvMs = nowMs;
        const mpTs = Math.max(Math.floor(nowMs), runtime.lastMpTimestamp + 1);
        runtime.lastMpTimestamp = mpTs;
        try {
          const res = runtime.poseLandmarker.detectForVideo(els.video, mpTs);
          const videoAspect = els.video.videoWidth && els.video.videoHeight ? els.video.videoWidth / els.video.videoHeight : 4 / 3;
          const rawDetected = [];
          const count = res?.landmarks?.length || 0;
          for (let i = 0; i < count; i++) {
            const lm2d = res.landmarks[i];
            const worldLm = res.worldLandmarks?.[i] || lm2d;
            const sk2d = BF.extractMirroredSkeleton2D(lm2d, videoAspect);
            if (!sk2d.shoulderL || !sk2d.shoulderR) continue;
            const hipCenterX = sk2d.hipL && sk2d.hipR ? (sk2d.hipL.x + sk2d.hipR.x) * 0.5 : (sk2d.shoulderL.x + sk2d.shoulderR.x) * 0.5;
            rawDetected.push({ hipCenterX, skeleton2D: sk2d, angles3D: BF.extractAngles3DFromLandmarks(worldLm, lm2d) });
          }
          runtime.latestPlayers = BF.matchAndLockIdentities(rawDetected, runtime.latestPlayers, dt, state.headwear);
        } catch (_) {}
      } else if (runtime.lastVideoAdvMs > 0 && nowMs - runtime.lastVideoAdvMs > 1200) {
        runtime.latestPlayers = [];
      }
    } else if (state.camera.status === 'Ready' && els.video.readyState < 2) {
      runtime.latestPlayers = [];
    }

    if (state.phase === 'Prepare' && runtime.latestPlayers.length > 0) {
      const sk = runtime.latestPlayers[0].skeleton2D;
      if (sk.shoulderL && sk.shoulderR) {
        const span = Math.hypot(sk.shoulderR.x - sk.shoulderL.x, sk.shoulderR.y - sk.shoulderL.y);
        if (span > 0.04 && span < 0.65) state.sampledShoulderSpans.push(span);
      }
    }

    if (state.phase === 'Playing') {
      const round = state.beatPlan[state.activeRoundIndex];
      const { poseScore, armLocks } = BF.evaluateCurrentPose(runtime.latestPlayers, round);
      runtime.liveMatchScore = runtime.liveMatchScore * 0.55 + poseScore * 0.45;
      runtime.liveArmLocks = armLocks;

      if (armLocks.leftLocked && armLocks.rightLocked && !runtime.wasLockedThisRound && state.currentBeatInBar >= 2) {
        runtime.wasLockedThisRound = true;
        audioEngine.playLockSnap();
      }

      if (runtime.liveMatchScore >= 82 && nowMs - runtime.lastLockParticleMs > 420) {
        runtime.lastLockParticleMs = nowMs;
        spawnBurstParticles(6, [BF.COLORS.mint, BF.COLORS.yellow]);
      }

      if (runtime.activeBeat4PerfMs !== null) {
        const diffMs = performance.now() - runtime.activeBeat4PerfMs;
        if (diffMs >= -100 && diffMs <= 200) {
          sampleIntoBestFrameBuffer();
        }
      }
    }

    // 真实摄像头下持续运行 Y 字手势检测；Demo 模式下在 Result 阶段保持归位门控追踪，显式开启 simulateYGesture 时测试高举
    const allowMacro =
      state.camera.status === 'Ready' ||
      (state.camera.status === 'Demo' && (state.phase === 'Result' || demoSim.simulateYGesture));
    if (allowMacro && (state.phase === 'Idle' || state.phase === 'Result')) {
      const res = BF.evaluateMacroGestures({
        phase: state.phase,
        players: runtime.latestPlayers,
        dt,
        startHoldProgress: state.startHoldProgress,
        retryHoldProgress: state.retryHoldProgress,
        readyForRetryGate: state.readyForRetryGate,
        nonRaisedFrames: state.nonRaisedFrames,
        resultEnteredPerfMs: state.resultEnteredPerfMs,
        nowMs,
      });
      state.startHoldProgress = res.nextStartProgress;
      state.retryHoldProgress = res.nextRetryProgress;
      state.readyForRetryGate = res.nextReadyForRetryGate;
      state.nonRaisedFrames = res.nextNonRaisedFrames;
      state.lastGateReason = res.gateReason;

      if (res.triggerStart || res.triggerRetry) {
        transitionToPrepare();
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 60 FPS 主舞台渲染循环
  // ---------------------------------------------------------------------------
  function resizeStageCanvas() {
    const rect = els.stageCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.round(rect.width * dpr));
    const h = Math.max(200, Math.round(rect.height * dpr));
    if (els.stageCanvas.width !== w || els.stageCanvas.height !== h) {
      els.stageCanvas.width = w;
      els.stageCanvas.height = h;
    }
  }

  function drawGhostCamUnderlay(ctx, w, h) {
    if (!state.ghostCamAssist || state.camera.status !== 'Ready' || els.video.readyState < 2) return;
    if (!runtime.ghostCanvas) {
      runtime.ghostCanvas = document.createElement('canvas');
      runtime.ghostCanvas.width = 240;
      runtime.ghostCanvas.height = 180;
    }
    const gctx = runtime.ghostCanvas.getContext('2d');
    gctx.save();
    gctx.translate(240, 0);
    gctx.scale(-1, 1);
    gctx.drawImage(els.video, 0, 0, 240, 180);
    gctx.restore();

    const box = BF.computeAspectLockedRect({ x: 0, y: 0, w, h }, els.video.videoWidth / Math.max(1, els.video.videoHeight));
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.filter = 'grayscale(100%) contrast(220%)';
    ctx.drawImage(runtime.ghostCanvas, box.x, box.y, box.w, box.h);
    ctx.restore();
  }

  function renderStageFrame(nowMs) {
    runInferenceStep(nowMs);

    runtime.smoothedPlayers = runtime.latestPlayers.map((curr, idx) => {
      const prev = runtime.smoothedPlayers.find((p) => p.identity.slot === curr.identity.slot) || runtime.smoothedPlayers[idx];
      return { ...curr, skeleton2D: BF.lerpSkeleton(prev?.skeleton2D, curr.skeleton2D, 0.38) };
    });

    if (state.phase === 'Playing' && runtime.smoothedPlayers.length > 0 && Math.floor(nowMs / 48) !== Math.floor((nowMs - 16) / 48)) {
      const maxVel = Math.max(...runtime.smoothedPlayers.map((p) => p.limbVelocity || 0));
      if (maxVel > 0.28) {
        runtime.trails.push({
          players: BF.clonePlayersSnapshot(runtime.smoothedPlayers),
          alpha: 0.26,
        });
        if (runtime.trails.length > 3) runtime.trails.shift();
      }
    }
    runtime.trails.forEach((t) => (t.alpha *= 0.86));
    runtime.trails = runtime.trails.filter((t) => t.alpha > 0.03);

    for (const p of runtime.particles) {
      p.nx += p.vx * 0.016;
      p.ny += p.vy * 0.016;
      p.vy += 0.25 * 0.016;
      p.life -= 0.028;
    }
    runtime.particles = runtime.particles.filter((p) => p.life > 0);

    if (!BF.prefersReducedMotion() && nowMs - runtime.lastBoilTick > 105) {
      runtime.lastBoilTick = nowMs;
      runtime.boilingSeed = (runtime.boilingSeed + 1) % 9999;
    }

    if (state.phase === 'Result') {
      const showPip = state.camera.status === 'Ready' || (state.camera.status === 'Demo' && demoSim.simulateYGesture);
      els.resultPipRadar.classList.toggle('hidden', !showPip);
      if (showPip) {
        BF.drawResultPipRadar(
          els.pipRadarCanvas,
          runtime.smoothedPlayers,
          state.calibration,
          {
            retryHoldProgress: state.retryHoldProgress || 0,
            gateReason: state.lastGateReason || 'idle',
          },
          runtime.boilingSeed
        );
      }
      requestAnimationFrame(renderStageFrame);
      return;
    }

    resizeStageCanvas();
    const canvas = els.stageCanvas;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const dpr = BF.getCanvasDpr(ctx);
    const unit = Math.min(w, h) / 420;

    ctx.save();
    if (runtime.shakeIntensity > 0.3 && !BF.prefersReducedMotion()) {
      const sx = (Math.random() - 0.5) * runtime.shakeIntensity * unit;
      const sy = (Math.random() - 0.5) * runtime.shakeIntensity * unit;
      ctx.translate(sx, sy);
      runtime.shakeIntensity *= 0.82;
    }

    const elapsedMs = Math.max(0, nowMs - runtime.lastBeatPerfMs);
    const pulse =
      (state.phase === 'Playing' || state.phase === 'Prepare') && !BF.prefersReducedMotion()
        ? Math.max(0, 1 - elapsedMs / Math.max(220, runtime.beatIntervalMs * 0.65))
        : 0;
    const isActivePhase = state.phase === 'Playing' || state.phase === 'Prepare';

    // 1. 三曲风动态背景
    BF.drawStageBackdrop(ctx, w, h, state.groove, pulse, state.comboCount || 0, nowMs, unit, isActivePhase);

    if (state.phase === 'Idle' || state.phase === 'Prepare') {
      drawGhostCamUnderlay(ctx, w, h);
    }

    // 2. Playing 阶段：外框 + 收缩提示 + 可选极简腕部光点 + 匹配度条
    let playingRound = null;
    let playingBeatNum = 0;
    let playingBeatProgress = 0;
    if (state.phase === 'Playing') {
      playingRound = state.beatPlan[state.activeRoundIndex];
      playingBeatNum = state.currentBeatInBar;
      playingBeatProgress = playingBeatNum === 0
        ? 0
        : Math.min(1, ((playingBeatNum - 1) + Math.min(1, elapsedMs / runtime.beatIntervalMs)) / 3);

      const inset = (14 + playingBeatProgress * 32) * unit;
      const cornerLen = Math.min(w, h) * 0.08;
      ctx.save();
      ctx.strokeStyle = playingBeatNum === 4 ? BF.COLORS.red : (state.groove === 'Trap808' ? BF.COLORS.cyberCyan : BF.COLORS.ink);
      ctx.lineWidth = (playingBeatNum === 4 ? 6.5 : 3.5) * unit;
      const drawCorner = (cx, cy, dx, dy) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * cornerLen);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * cornerLen, cy);
        ctx.stroke();
      };
      drawCorner(inset, inset, 1, 1);
      drawCorner(w - inset, inset, -1, 1);
      drawCorner(inset, h - inset, 1, -1);
      drawCorner(w - inset, h - inset, -1, -1);
      ctx.restore();

      if (state.showWristHint && playingRound.kind === 'Standard') {
        BF.drawWristGuideOverlay(ctx, w, h, playingRound, runtime.liveArmLocks, unit, nowMs);
      }

      if (playingRound.kind === 'Standard') {
        BF.drawLiveMatchMeter(ctx, w - 34 * unit, h * 0.24, 16 * unit, h * 0.52, runtime.liveMatchScore, unit);
      }
    }

    // 3. 残影 + 主角小人（窄屏 Playing 时为顶部领舞框让出安全区，避免压头）
    const isNarrowPlaying = state.phase === 'Playing' && (w / dpr) < 560;
    const charBounds = isNarrowPlaying
      ? { x: 0, y: Math.round(58 * dpr), w, h: Math.max(120, h - Math.round(74 * dpr)) }
      : { x: 0, y: 0, w, h };
    const cal = state.calibration || { shoulderSpan: 0.18, headRadiusRatio: 0.35, strokeWidthRatio: 0.088 };
    for (const tr of runtime.trails) {
      for (const p of tr.players) {
        BF.drawRisoStreetCharacter(ctx, p, charBounds, cal, {
          jitter: 0.5,
          seed: 1,
          alpha: tr.alpha,
          isGhostTrail: true,
          showAccessory: false,
        });
      }
    }

    if (runtime.smoothedPlayers.length > 0) {
      const darkStage = state.groove === 'Trap808';
      for (const p of runtime.smoothedPlayers) {
        BF.drawRisoStreetCharacter(ctx, p, charBounds, cal, {
          jitter: 1.65,
          seed: runtime.boilingSeed + (p.identity.slot === 'P2' ? 77 : 0),
          expression: state.phase === 'Playing' && state.activeRoundIndex === 3
            ? 'freestyle'
            : runtime.liveMatchScore >= 80
              ? 'high'
              : (state.phase === 'Playing' && playingBeatNum >= 3 && runtime.liveMatchScore < 48 ? 'low' : 'normal'),
          showAccessory: true,
          combo: state.comboCount || 0,
          strokeColor: darkStage ? BF.COLORS.cyberCyan : null,
          accentOverride: darkStage ? BF.COLORS.cyberPink : null,
        });
      }
    } else if (state.phase === 'Idle') {
      BF.drawIdleShowcase(ctx, w, h, runtime.boilingSeed, nowMs, unit, state);
    }

    // 4. Playing 顶层 HUD：独立领舞教练卡 + Combo/判定弹字 + 底部进度轨
    if (state.phase === 'Playing' && playingRound) {
      const lockedIn = playingRound.kind === 'Standard' && runtime.liveMatchScore >= 76;
      BF.drawLeadCallerCard(ctx, w, h, playingRound, playingBeatNum, playingBeatProgress, runtime.liveArmLocks, lockedIn, unit, nowMs, dpr);
      BF.drawComboAndJudgeOverlay(ctx, w, h, state.comboCount || 0, runtime.judgeBurst, state.pendingChallenge?.ghostScore ?? null, nowMs, unit, dpr);
      BF.drawStageBeatRail(ctx, w, h, playingBeatNum, playingBeatProgress, false, unit);
    }

    // 5. 飞溅粒子
    for (const pt of runtime.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.lineWidth = 1.5 * unit;
      const px = pt.nx * w;
      const py = pt.ny * h;
      const sz = pt.size * Math.min(w, h);
      if (pt.shape === 0) {
        ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
        ctx.strokeRect(px - sz / 2, py - sz / 2, sz, sz);
      } else if (pt.shape === 1) {
        ctx.beginPath();
        ctx.arc(px, py, sz * 0.55, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      } else {
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
        ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
      }
      ctx.restore();
    }

    // 6. Prepare 阶段倒计时
    if (state.phase === 'Prepare') {
      const cdText = state.beatCountDown === 4 ? 'DROP!' : `${4 - state.beatCountDown}`;
      BF.drawComicBurst(ctx, w * 0.5, h * 0.5, Math.min(w, h) * (0.28 + pulse * 0.05), Math.min(w, h) * 0.19, 14, state.beatCountDown === 4 ? BF.COLORS.red : BF.COLORS.yellow, BF.COLORS.ink, (state.beatCountDown - 2) * 0.08, 4 * unit);
      ctx.save();
      ctx.font = `900 ${Math.round(h * 0.21)}px "Anton", Impact, "Noto Sans SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 8 * unit;
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.strokeText(cdText, w * 0.5, h * 0.51);
      ctx.fillStyle = BF.COLORS.white;
      ctx.fillText(cdText, w * 0.5, h * 0.51);
      ctx.restore();
      BF.drawStageBanner(ctx, w * 0.5, h * 0.11, '正在校准肩宽比例与识别人数，准备盯住领舞教练框！', BF.COLORS.ink, BF.COLORS.yellow, unit);
      const prepProgress = Math.min(1, ((state.beatCountDown - 1) + Math.min(1, elapsedMs / runtime.beatIntervalMs)) / 3);
      BF.drawStageBeatRail(ctx, w, h, state.beatCountDown, prepProgress, true, unit);
    }

    if (state.phase === 'Idle') {
      BF.drawIdleSensorIndicator(ctx, w, h, nowMs, unit, state, runtime.smoothedPlayers);
      if (state.startHoldProgress > 0.02) {
        const r = Math.min(w, h) * 0.125;
        ctx.save();
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.22, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(246, 241, 231, 0.95)';
        ctx.fill();
        ctx.lineWidth = 5 * unit;
        ctx.strokeStyle = '#DDD5C5';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.22, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.startHoldProgress);
        ctx.strokeStyle = BF.COLORS.red;
        ctx.lineWidth = 7 * unit;
        ctx.stroke();

        ctx.fillStyle = BF.COLORS.ink;
        ctx.font = `900 ${Math.round(r * 0.36)}px "Noto Sans SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('保持 Y 字!', w * 0.5, h * 0.22);
        ctx.restore();
      }
    }

    if (runtime.sfxBurst && nowMs < runtime.sfxBurst.until) {
      const remain = (runtime.sfxBurst.until - nowMs) / 650;
      const scale = BF.prefersReducedMotion() ? 1 : 1 + Math.sin((1 - remain) * Math.PI) * 0.18;
      ctx.save();
      ctx.translate(w * 0.5, h * 0.52);
      ctx.scale(scale, scale);
      ctx.rotate(-0.07);
      BF.drawComicBurst(ctx, 0, 0, h * 0.24, h * 0.15, 12, runtime.sfxBurst.color, BF.COLORS.ink, 0, 4 * unit);
      ctx.font = `900 ${Math.round(h * 0.13)}px "Anton", Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 7 * unit;
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.strokeText(runtime.sfxBurst.text, 0, 3 * unit);
      ctx.fillStyle = BF.COLORS.white;
      ctx.fillText(runtime.sfxBurst.text, 0, 3 * unit);
      ctx.restore();
    }

    if (runtime.shutterCloseAnim > 0.02) {
      const barH = h * 0.16 * runtime.shutterCloseAnim;
      ctx.fillStyle = BF.COLORS.ink;
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);
      runtime.shutterCloseAnim *= 0.76;
    }
    if (runtime.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255, 255, 255, ${runtime.flashAlpha})`;
      ctx.fillRect(0, 0, w, h);
      runtime.flashAlpha *= 0.80;
    }

    ctx.restore();
    requestAnimationFrame(renderStageFrame);
  }

  // ---------------------------------------------------------------------------
  // UI 同步、结算台与导出调度
  // ---------------------------------------------------------------------------
  function syncDeckButtons() {
    els.grooveBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.groove === state.groove));
    });
    const lockChallenge = !!state.pendingChallenge;
    els.framingBtns.forEach((btn) => {
      btn.disabled = lockChallenge;
      btn.setAttribute('aria-pressed', String(btn.dataset.framing === (lockChallenge ? state.pendingChallenge.framing : state.preferredFraming)));
    });
    els.bpmBtns.forEach((btn) => {
      btn.disabled = lockChallenge;
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.bpm) === state.bpm));
    });
    els.headwearBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.headwear === state.headwear));
    });
  }

  function syncUIWithState() {
    const isResult = state.phase === 'Result';
    const isActiveBeat = state.phase === 'Prepare' || state.phase === 'Playing';

    els.vinylBadge.classList.toggle('vinyl-spinning', isActiveBeat);
    els.liveStageSection.classList.toggle('hidden', isResult);
    els.resultSection.classList.toggle('hidden', !isResult);
    els.idleControls.classList.toggle('hidden', state.phase !== 'Idle');
    els.playingBar.classList.toggle('hidden', !isActiveBeat);

    if (!isResult) els.resultPipRadar.classList.add('hidden');

    const camReady = state.camera.status === 'Ready' || state.camera.status === 'Demo';
    els.startGameBtn.classList.toggle('hidden', !camReady);
    els.ghostCamBtn.classList.toggle('hidden', state.camera.status !== 'Ready');
    els.ghostCamBtn.setAttribute('aria-pressed', String(state.ghostCamAssist));
    els.ghostCamBtn.classList.toggle('zine-btn-mint', state.ghostCamAssist);

    [els.wristHintToggleBtn, els.playingWristHintBtn].forEach((b) => {
      if (!b) return;
      b.setAttribute('aria-pressed', String(state.showWristHint));
      b.classList.toggle('zine-btn-mint', state.showWristHint);
    });

    els.enableCamBtnText.textContent = state.camera.status === 'Ready' ? '摄像头已就绪 ✓' : '开启摄像头体感';
    els.enableCamBtn.disabled = state.camera.status === 'Requesting';

    els.hudBpmPill.textContent = `${state.bpm} BPM`;
    if (state.phase === 'Idle') {
      els.hudRoundPill.textContent = 'IDLE';
      els.hudModePill.textContent =
        state.camera.status === 'Demo'
          ? `Demo 试玩 · ${demoSim.duoMode ? '双人合拍' : '单人闯关'}`
          : state.camera.status === 'Ready'
            ? '摄像头就绪 · 双手比 Y 开跳'
            : '待机 · 零上传本地引擎';
      const fr = state.pendingChallenge ? state.pendingChallenge.framing : state.preferredFraming;
      els.hudFramingPill.textContent = fr === 'FullBody' ? '站立全身库' : fr === 'HalfBody' ? '桌面半身库' : '智能自适应库';
      highlightBeatLamp(0);
    } else if (state.phase === 'Prepare') {
      els.hudRoundPill.textContent = `PREP ${state.beatCountDown}/4`;
      els.hudModePill.textContent = '采样校准肩宽比例…';
    } else if (state.phase === 'Playing') {
      const round = state.beatPlan[state.activeRoundIndex];
      els.hudRoundPill.textContent = state.activeRoundIndex === 3 ? '4/4 盲盒加戏!' : `ROUND ${state.activeRoundIndex + 1}/4`;
      els.hudModePill.textContent = state.mode.kind === 'Duo' ? '👯 双人合拍 Cypher' : '🕺 单人街舞闯关';
      const rf = round?.framing || state.framing;
      els.hudFramingPill.textContent = round?.isDuoPose ? '双人专属合拍技' : (rf === 'FullBody' ? '站立全身招' : '桌面半身招');
    }

    if (state.pendingChallenge) {
      els.challengeBanner.classList.remove('hidden');
      const gTxt = state.pendingChallenge.ghostScore !== null ? ` · 擂主均分 ${state.pendingChallenge.ghostScore}%` : '';
      els.challengeBannerText.textContent = `挑战码 ${state.pendingChallenge.rawHash} (${state.pendingChallenge.bpm} BPM${gTxt}) 已装载！`;
    } else {
      els.challengeBanner.classList.add('hidden');
    }

    els.muteIcon.textContent = state.soundMuted ? '🔇' : '🔊';
    els.muteLabel.textContent = state.soundMuted ? '静音视觉卡点' : '鼓点开';
    syncDeckButtons();
  }

  function renderResultScreen() {
    if (state.phase !== 'Result') return;
    const scores = state.panels.map((p) => BF.getPanelScore(p));
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / 4);
    const grade = avg >= 92 ? 'S+' : avg >= 82 ? 'S' : avg >= 70 ? 'A' : avg >= 54 ? 'B' : 'C';

    els.resultGradeBadge.textContent = grade;
    els.resultModeTag.textContent = state.mode.kind === 'Duo' ? '👯 双人合拍版' : '🕺 单人闯关版';
    els.resultGrooveTag.textContent = state.groove.toUpperCase();
    els.resultSeedTag.textContent = state.shareSeed.rawHash;
    els.resultCoverTitle.textContent = state.captionSet.coverTitle;

    if (state.captionSet.badgeTitle) {
      els.resultTitleBadge.textContent = `🏷️ ${state.captionSet.badgeTitle}`;
      els.resultTitleBadge.classList.remove('hidden');
    } else {
      els.resultTitleBadge.classList.add('hidden');
    }

    const fsScore = BF.getPanelScore(state.panels[3]);
    const ghostSuffix = state.ghostInfo
      ? (state.ghostInfo.beatKing ? ' · 👑 踢馆成功！' : ` · 距擂主差 ${Math.max(1, state.ghostInfo.targetScore - avg)}%`)
      : '';
    els.resultSummaryLine.textContent =
      (state.mode.kind === 'Duo'
        ? `双人平均战力 ${avg}% · 盲盒加戏 ${fsScore} 分`
        : `四拍综合还原度 ${avg}% · 盲盒加戏 ${fsScore} 分`) + ghostSuffix;

    els.resultScoreStrip.innerHTML = '';
    state.panels.forEach((p, idx) => {
      const span = document.createElement('span');
      span.className = 'score-mini-chip';
      const name = p.round.kind === 'Freestyle'
        ? (BF.FREESTYLE_BOXES[p.round.freestyleBoxId]?.name || 'FREESTYLE')
        : BF.POSE_LIBRARY[p.round.targetPoseId].name;
      span.textContent = p.status === 'OutOfFrameGag'
        ? `#0${idx + 1} ${name} · 出画`
        : `#0${idx + 1} ${name} · ${scores[idx]}`;
      els.resultScoreStrip.appendChild(span);
    });

    const sk = state.renderStyle.kind;
    const setStyleBtn = (btn, active, disabled = false) => {
      btn.disabled = disabled;
      btn.classList.toggle('zine-btn-ink', active);
    };
    setStyleBtn(els.styleStickBtn, sk === 'StickFigure', false);
    setStyleBtn(els.styleAcidBtn, sk === 'AcidZine', false);
    setStyleBtn(els.styleCyberBtn, sk === 'CyberNeon', false);
    setStyleBtn(els.stylePixelBtn, sk === 'PixelArcade', false);
    setStyleBtn(els.styleGraffitiBtn, sk === 'GraffitiWall', false);
    setStyleBtn(els.styleHalftoneBtn, sk === 'RealHalftone', !state.canRevealRealHalftone);
    setStyleBtn(els.styleDuotoneBtn, sk === 'RisoDuotone', !state.canRevealRealHalftone);
    setStyleBtn(els.styleVhsBtn, sk === 'RealVHS', !state.canRevealRealHalftone);

    const lay = state.previewLayout;
    els.preview2x2Btn.setAttribute('aria-pressed', String(lay === 'Grid2x2'));
    els.preview1x4Btn.setAttribute('aria-pressed', String(lay === 'Strip1x4'));
    els.previewReceiptBtn.setAttribute('aria-pressed', String(lay === 'Receipt80mm'));
    els.previewMixtapeBtn.setAttribute('aria-pressed', String(lay === 'MixtapeCover'));
    els.previewFilmBtn.setAttribute('aria-pressed', String(lay === 'FilmContact'));

    els.gifModeFlipBtn.setAttribute('aria-pressed', String(state.gifExportMode === 'Flipbook'));
    els.gifModeGridBtn.setAttribute('aria-pressed', String(state.gifExportMode === 'GridAlive'));

    const labelMap = {
      Grid2x2: '保存 2×2 报纸方图',
      Strip1x4: '保存 1×4 竖版长图',
      Receipt80mm: '保存 80mm 热敏小票',
      MixtapeCover: '保存 1:1 专辑封套',
      FilmContact: '保存 35mm 胶片印样',
    };
    els.exportCurrentLabel.textContent = labelMap[lay] || '保存当前排版';
    els.exportSecondaryLabel.textContent = lay === 'Receipt80mm' ? '保存 2×2 报纸方图' : '保存街头热敏小票';
    els.exportGifLabel.textContent = state.gifExportMode === 'GridAlive' ? '导出全格沸腾 GIF' : '导出沸腾线条 GIF';

    els.comicPreviewCanvas.classList.toggle('is-receipt', lay === 'Receipt80mm');
    els.comicPreviewCanvas.classList.toggle('is-mixtape', lay === 'MixtapeCover' || lay === 'FilmContact');
    BF.renderFullComicSheet(els.comicPreviewCanvas, state, lay, 3);
  }

  function downloadComicPNG(layout) {
    if (state.phase !== 'Result') return;
    const off = document.createElement('canvas');
    BF.renderFullComicSheet(off, state, layout, 3);
    const nameMap = {
      Grid2x2: '2x2报纸方图',
      Strip1x4: '1x4竖版长图',
      Receipt80mm: '80mm热敏小票',
      MixtapeCover: '1x1专辑封套',
      FilmContact: '35mm胶片印样',
    };
    const link = document.createElement('a');
    link.download = `BeatFreeze_${nameMap[layout] || layout}_${Date.now().toString().slice(-5)}.png`;
    link.href = off.toDataURL('image/png');
    link.click();
    BF.releaseCanvas(off);
    showToast(`✅ 已导出高清「${nameMap[layout] || layout}」PNG！`);
  }

  function closeFlipbookPlaybackOnly() {
    if (runtime.flipbookTimer) {
      clearInterval(runtime.flipbookTimer);
      runtime.flipbookTimer = null;
    }
  }

  function syncFlipbookDots(activePanelIdx) {
    els.flipbookDots.forEach((dot, idx) => {
      dot.setAttribute('aria-current', idx === activePanelIdx ? 'true' : 'false');
    });
  }

  function startFlipbookPlayback() {
    closeFlipbookPlaybackOnly();
    const drawStep = () => {
      if (state.phase !== 'Result') return;
      const panelIdx = Math.floor(runtime.flipbookStep / 3) % 4;
      const subFrame = runtime.flipbookStep % 3;
      BF.renderFlipbookFrame(els.flipbookCanvas, state, panelIdx, subFrame);
      syncFlipbookDots(panelIdx);
      runtime.flipbookStep = (runtime.flipbookStep + 1) % 12;
    };
    drawStep();
    if (!runtime.flipbookPaused) {
      runtime.flipbookTimer = setInterval(drawStep, runtime.flipbookDelayMs);
    }
  }

  function openFlipbookModal() {
    if (state.phase !== 'Result') return;
    runtime.flipbookStep = 0;
    runtime.flipbookPaused = BF.prefersReducedMotion();
    els.flipTogglePlayBtn.textContent = runtime.flipbookPaused ? '播放' : '暂停';
    if (!els.flipbookModal.open) {
      els.flipbookModal.showModal();
    }
    startFlipbookPlayback();
  }

  function closeFlipbookModal() {
    closeFlipbookPlaybackOnly();
    if (els.flipbookModal.open) els.flipbookModal.close();
  }

  async function exportBoilingLineGif(forceMode = null) {
    if (state.phase !== 'Result' || runtime.isExportingGif) return;
    runtime.isExportingGif = true;
    els.exportGifBtn.disabled = true;
    els.modalExportGifBtn.disabled = true;

    const mode = forceMode || state.gifExportMode || 'Flipbook';
    const isGridMode = mode === 'GridAlive';
    const gifW = isGridMode ? 540 : 380;
    const gifH = isGridMode ? 574 : 380;
    const off = document.createElement('canvas');
    off.width = gifW;
    off.height = gifH;

    try {
      const delayCs = Math.max(8, Math.round(runtime.flipbookDelayMs / 10));
      const encoder = new BF.ComicGifEncoder(gifW, gifH, delayCs);

      if (isGridMode) {
        const total = 4;
        for (let sub = 0; sub < total; sub++) {
          if (state.phase !== 'Result') throw new Error('Cancelled');
          BF.renderAliveGridGifFrame(off, state, sub);
          encoder.addCanvasFrame(off, delayCs + 4);
          const pct = Math.round(((sub + 1) / total) * 100);
          els.exportGifLabel.textContent = `编码中 ${pct}%`;
          els.modalExportGifLabel.textContent = `编码 ${pct}%`;
          await new Promise((r) => setTimeout(r, 0));
        }
      } else {
        let done = 0;
        const total = 12;
        for (let p = 0; p < 4; p++) {
          for (let sub = 0; sub < 3; sub++) {
            if (state.phase !== 'Result') throw new Error('Cancelled');
            BF.renderFlipbookFrame(off, state, p, sub);
            encoder.addCanvasFrame(off, sub === 2 ? delayCs + 8 : delayCs);
            done++;
            const pct = Math.round((done / total) * 100);
            els.exportGifLabel.textContent = `编码中 ${pct}%`;
            els.modalExportGifLabel.textContent = `编码 ${pct}%`;
            await new Promise((r) => setTimeout(r, 0));
          }
        }
      }

      const blob = encoder.finishBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = isGridMode
        ? `BeatFreeze_全格沸腾海报_${Date.now().toString().slice(-5)}.gif`
        : `BeatFreeze_沸腾线条手翻书_${Date.now().toString().slice(-5)}.gif`;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast(isGridMode ? '🎞️ 2×2 全格同步沸腾海报 GIF 导出成功！' : '🎞️ 沸腾线条手翻书 GIF 导出成功！');
    } catch (err) {
      if (err?.message !== 'Cancelled') {
        console.error('GIF export failed:', err);
        showToast('GIF 编码异常，请先保存高清 PNG 分享。');
      }
    } finally {
      BF.releaseCanvas(off);
      runtime.isExportingGif = false;
      els.exportGifBtn.disabled = false;
      els.modalExportGifBtn.disabled = false;
      els.exportGifLabel.textContent = state.gifExportMode === 'GridAlive' ? '导出全格沸腾 GIF' : '导出沸腾线条 GIF';
      els.modalExportGifLabel.textContent = '下载循环 GIF';
    }
  }

  function legacyCopyText(text) {
    const previousFocus = document.activeElement;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(ta);
    ta.select();
    try {
      return document.execCommand('copy');
    } catch (_) {
      return false;
    } finally {
      ta.remove();
      previousFocus?.focus?.({ preventScroll: true });
    }
  }

  let copyFeedbackTimer = null;
  async function copyChallengeLink() {
    if (state.phase !== 'Result') return;
    const hash = state.shareSeed.rawHash;
    const fullUrl = `${window.location.href.split('#')[0]}${hash}`;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
        copied = true;
      } else {
        copied = legacyCopyText(fullUrl);
      }
    } catch (_) {
      copied = legacyCopyText(fullUrl);
    }

    clearTimeout(copyFeedbackTimer);
    els.copyChallengeLabel.textContent = copied ? `已复制 ${hash}` : `暗号 ${hash}`;
    copyFeedbackTimer = setTimeout(() => {
      els.copyChallengeLabel.textContent = '复制擂主挑战链接';
    }, 2200);

    showToast(copied
      ? `🔗 已复制擂主挑战链接 (${hash})，等好友来踢馆！`
      : `复制受限，挑战暗号为 ${hash}`);
  }

  function applyHashChallengeIfPresent() {
    const parsed = BF.parseChallengeHash(window.location.hash);
    if (parsed.ok) {
      if (state.phase !== 'Idle') transitionToIdle();
      state.pendingChallenge = parsed.value;
      state.bpm = parsed.value.bpm;
      showToast(`🔥 已装载同款动作挑战 ${parsed.value.rawHash}！`, 3000);
      syncUIWithState();
    } else if (parsed.empty) {
      if (state.pendingChallenge) {
        state.pendingChallenge = null;
        state.bpm = state.preferredBpm || 96;
        if (state.phase !== 'Idle') transitionToIdle();
        else syncUIWithState();
      }
    } else {
      if (state.pendingChallenge) {
        state.pendingChallenge = null;
        state.bpm = state.preferredBpm || 96;
        if (state.phase !== 'Idle') transitionToIdle();
        else syncUIWithState();
      }
      showToast('地址栏挑战码格式无效，已自动切换为随机动作库。', 2800);
    }
  }

  // ---------------------------------------------------------------------------
  // 事件绑定与启动入口
  // ---------------------------------------------------------------------------
  els.muteToggleBtn.addEventListener('click', () => {
    state.soundMuted = !state.soundMuted;
    audioEngine.setMuted(state.soundMuted);
    if (!state.soundMuted) audioEngine.ensureContext();
    syncUIWithState();
  });

  els.enableCamBtn.addEventListener('click', () => {
    audioEngine.ensureContext();
    initWebcamAndMediaPipe();
  });

  els.startGameBtn.addEventListener('click', () => transitionToPrepare());
  els.demoSoloBtn.addEventListener('click', () => { audioEngine.ensureContext(); activateDemoMode(false); });
  els.demoDuoBtn.addEventListener('click', () => { audioEngine.ensureContext(); activateDemoMode(true); });
  els.ghostCamBtn.addEventListener('click', () => {
    state.ghostCamAssist = !state.ghostCamAssist;
    syncUIWithState();
  });

  const toggleWristHint = () => {
    state.showWristHint = !state.showWristHint;
    syncUIWithState();
  };
  els.wristHintToggleBtn.addEventListener('click', toggleWristHint);
  els.playingWristHintBtn.addEventListener('click', toggleWristHint);

  els.previewGrooveBtn.addEventListener('click', () => {
    if (state.soundMuted) {
      state.soundMuted = false;
      audioEngine.setMuted(false);
      syncUIWithState();
    }
    audioEngine.setGroove(state.groove);
    audioEngine.previewOneBar(state.bpm);
  });

  els.grooveBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.groove = btn.dataset.groove;
      audioEngine.setGroove(state.groove);
      syncDeckButtons();
    });
  });

  els.framingBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.pendingChallenge) return;
      state.preferredFraming = btn.dataset.framing;
      syncUIWithState();
    });
  });

  els.bpmBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.pendingChallenge) return;
      const val = Number(btn.dataset.bpm) || 96;
      state.bpm = val;
      state.preferredBpm = val;
      syncUIWithState();
    });
  });

  els.headwearBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.headwear = btn.dataset.headwear || 'BucketHat';
      syncDeckButtons();
    });
  });

  els.clearChallengeBtn.addEventListener('click', () => {
    state.pendingChallenge = null;
    state.bpm = state.preferredBpm || 96;
    try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (_) {}
    syncUIWithState();
    showToast('已清除挑战码，恢复随机动作池。');
  });

  els.abortPlayBtn.addEventListener('click', () => transitionToIdle());
  els.retryGameBtn.addEventListener('click', () => transitionToPrepare());
  els.backIdleBtn.addEventListener('click', () => transitionToIdle());

  els.rerollCaptionBtn.addEventListener('click', () => {
    if (state.phase !== 'Result') return;
    state.captionSet = BF.buildDynamicZineStory(state.panels, state.mode, state.ghostInfo, state.captionSet.presetIndex + 1);
    renderResultScreen();
    showToast(`🎲 已换吐槽：${state.captionSet.coverTitle}`);
  });

  const switchRenderStyle = (kind) => {
    if (state.phase !== 'Result') return;
    if ((kind === 'RealHalftone' || kind === 'RisoDuotone' || kind === 'RealVHS') && !state.canRevealRealHalftone) return;
    state.renderStyle = { kind };
    renderResultScreen();
  };
  els.styleStickBtn.addEventListener('click', () => switchRenderStyle('StickFigure'));
  els.styleAcidBtn.addEventListener('click', () => switchRenderStyle('AcidZine'));
  els.styleCyberBtn.addEventListener('click', () => switchRenderStyle('CyberNeon'));
  els.stylePixelBtn.addEventListener('click', () => switchRenderStyle('PixelArcade'));
  els.styleGraffitiBtn.addEventListener('click', () => switchRenderStyle('GraffitiWall'));
  els.styleHalftoneBtn.addEventListener('click', () => switchRenderStyle('RealHalftone'));
  els.styleDuotoneBtn.addEventListener('click', () => switchRenderStyle('RisoDuotone'));
  els.styleVhsBtn.addEventListener('click', () => switchRenderStyle('RealVHS'));

  const switchLayout = (layout) => {
    if (state.phase !== 'Result') return;
    state.previewLayout = layout;
    renderResultScreen();
  };
  els.preview2x2Btn.addEventListener('click', () => switchLayout('Grid2x2'));
  els.preview1x4Btn.addEventListener('click', () => switchLayout('Strip1x4'));
  els.previewReceiptBtn.addEventListener('click', () => switchLayout('Receipt80mm'));
  els.previewMixtapeBtn.addEventListener('click', () => switchLayout('MixtapeCover'));
  els.previewFilmBtn.addEventListener('click', () => switchLayout('FilmContact'));

  els.gifModeFlipBtn.addEventListener('click', () => {
    state.gifExportMode = 'Flipbook';
    if (state.phase === 'Result') renderResultScreen();
  });
  els.gifModeGridBtn.addEventListener('click', () => {
    state.gifExportMode = 'GridAlive';
    if (state.phase === 'Result') renderResultScreen();
  });

  els.exportCurrentBtn.addEventListener('click', () => downloadComicPNG(state.previewLayout));
  els.exportSecondaryBtn.addEventListener('click', () => {
    downloadComicPNG(state.previewLayout === 'Receipt80mm' ? 'Grid2x2' : 'Receipt80mm');
  });
  els.exportGifBtn.addEventListener('click', () => exportBoilingLineGif());
  els.modalExportGifBtn.addEventListener('click', () => exportBoilingLineGif('Flipbook'));
  els.copyChallengeBtn.addEventListener('click', copyChallengeLink);
  els.resultSeedTag.addEventListener('click', copyChallengeLink);

  els.openFlipbookBtn.addEventListener('click', openFlipbookModal);
  els.closeFlipbookBtn.addEventListener('click', closeFlipbookModal);
  els.flipbookModal.addEventListener('close', closeFlipbookPlaybackOnly);

  const toggleFlipbookPlayPause = () => {
    runtime.flipbookPaused = !runtime.flipbookPaused;
    els.flipTogglePlayBtn.textContent = runtime.flipbookPaused ? '播放' : '暂停';
    startFlipbookPlayback();
  };
  els.flipbookCanvas.addEventListener('click', toggleFlipbookPlayPause);
  els.flipbookDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const idx = Number(dot.dataset.panelIdx) || 0;
      runtime.flipbookStep = idx * 3;
      startFlipbookPlayback();
    });
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dlg) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    els.flipbookModal.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, els.flipbookModal);
    });
    els.flipbookModal.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, els.flipbookModal)) closeFlipbookModal();
      pressedOutside = false;
    });
  }

  els.flipTogglePlayBtn.addEventListener('click', toggleFlipbookPlayPause);

  const setFlipSpeed = (ms, activeBtn) => {
    runtime.flipbookDelayMs = ms;
    [els.flipSpeedSlow, els.flipSpeedNormal, els.flipSpeedFast].forEach((b) =>
      b.classList.toggle('zine-btn-ink', b === activeBtn)
    );
    if (els.flipbookModal.open) startFlipbookPlayback();
  };
  els.flipSpeedSlow.addEventListener('click', () => setFlipSpeed(250, els.flipSpeedSlow));
  els.flipSpeedNormal.addEventListener('click', () => setFlipSpeed(165, els.flipSpeedNormal));
  els.flipSpeedFast.addEventListener('click', () => setFlipSpeed(105, els.flipSpeedFast));

  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (els.flipbookModal.open) return;

    const el = document.activeElement;
    const tag = el?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return;

    const isInteractiveControl = Boolean(
      el?.closest?.('button, a, summary, [role="button"], [role="tab"], [role="switch"], [role="menuitem"], [role="link"]')
    );

    if (e.code === 'Space' && state.phase === 'Idle' && !isInteractiveControl) {
      e.preventDefault();
      transitionToPrepare();
    } else if ((e.key === 'r' || e.key === 'R') && state.phase === 'Result') {
      e.preventDefault();
      transitionToPrepare();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (state.phase === 'Prepare' || state.phase === 'Playing')) {
      transitionToIdle();
      showToast('检测到切出标签页，已自动回到待机防止节拍错位。', 3000);
    }
  });

  window.addEventListener('hashchange', applyHashChallengeIfPresent);
  window.addEventListener('resize', resizeStageCanvas);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (state.phase === 'Result') {
        renderResultScreen();
        if (els.flipbookModal.open) {
          const curPanel = Math.floor(Math.max(0, runtime.flipbookStep - 1) / 3) % 4;
          BF.renderFlipbookFrame(els.flipbookCanvas, state, curPanel, 0);
        }
      }
    }).catch(() => {});
  }

  window.__BEATFREEZE_DIAG__ = Object.freeze({
    getState: () => ({
      phase: state.phase,
      cameraStatus: state.camera.status,
      bpm: state.bpm,
      preferredBpm: state.preferredBpm || 96,
      groove: state.groove,
      preferredFraming: state.preferredFraming,
      headwear: state.headwear,
      showWristHint: state.showWristHint,
      comboCount: state.comboCount,
      activeRoundIndex: state.activeRoundIndex,
      currentBeatInBar: state.currentBeatInBar,
      pendingChallenge: state.pendingChallenge,
      shareSeed: state.shareSeed,
      ghostInfo: state.ghostInfo,
      previewLayout: state.previewLayout,
      gifExportMode: state.gifExportMode,
      renderStyle: state.renderStyle,
      readyForRetryGate: state.readyForRetryGate,
      retryHoldProgress: state.retryHoldProgress,
      lastGateReason: state.lastGateReason,
      panels: state.panels?.map((p) => ({
        status: p.status,
        round: p.round,
        score: p.score,
        filterCacheSize: p._filterCache ? p._filterCache.size : 0,
      })),
    }),
    getAudioSchedulerStats: () => ({
      audioLookaheadCount: runtime.audioLookaheadCount,
      lastAudioScheduledTime: runtime.lastAudioScheduledTime,
      scheduledAudioEvents: audioEngine.scheduledAudioEvents,
      ctxState: audioEngine.ctx?.state || null,
      ctxCurrentTime: audioEngine.ctx?.currentTime ?? null,
    }),
    setDemoYGesture: (active) => {
      demoSim.simulateYGesture = !!active;
    },
    POSE_LIBRARY: BF.POSE_LIBRARY,
    ART_STYLES: BF.ART_STYLES,
    EXPORT_LAYOUTS: BF.EXPORT_LAYOUTS,
    parseChallengeHash: BF.parseChallengeHash,
    encodeChallengeHash: BF.encodeChallengeHash,
    evaluateMacroGestures: BF.evaluateMacroGestures,
    evaluateCurrentPose: BF.evaluateCurrentPose,
    ComicGifEncoder: BF.ComicGifEncoder,
    DemoPoseSimulator: BF.DemoPoseSimulator,
  });

  function bootstrap() {
    try {
      applyHashChallengeIfPresent();
      syncUIWithState();
      resizeStageCanvas();
      requestAnimationFrame(renderStageFrame);
    } catch (err) {
      console.error('BeatFreeze bootstrap error:', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
