import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadModules() {
  const posesCode = fs.readFileSync(new URL('../js/poses.js', import.meta.url), 'utf8');
  const visionCode = fs.readFileSync(new URL('../js/vision.js', import.meta.url), 'utf8');
  const context = { window: {}, navigator: {}, performance: { now: () => 0 } };
  context.window.window = context.window;
  vm.createContext(context);
  vm.runInContext(posesCode, context);
  vm.runInContext(visionCode, context);
  return context.window.BeatFreeze;
}

function makeSkeletonFromTemplate(tplSil, offsetX = 0) {
  const mk = (arr) => (arr ? { x: arr[0] + offsetX, y: arr[1], visibility: 0.98 } : null);
  return {
    videoAspect: 4 / 3,
    headCenter: mk(tplSil.head),
    shoulderL: mk(tplSil.shoulderL),
    shoulderR: mk(tplSil.shoulderR),
    elbowL: mk(tplSil.elbowL),
    elbowR: mk(tplSil.elbowR),
    wristL: mk(tplSil.wristL),
    wristR: mk(tplSil.wristR),
    hipL: mk(tplSil.hipL),
    hipR: mk(tplSil.hipR),
    kneeL: mk(tplSil.kneeL),
    kneeR: mk(tplSil.kneeR),
    ankleL: mk(tplSil.ankleL),
    ankleR: mk(tplSil.ankleR),
  };
}

test('DuoExclusive D4 scores >= 82 when paired correctly and caps <= 55 if teammate drops out', () => {
  const BF = loadModules();
  const sim = new BF.DemoPoseSimulator();
  const d4 = BF.POSE_LIBRARY.D4;
  const sk1 = makeSkeletonFromTemplate(d4.p1.silhouette, -0.2);
  const sk2 = makeSkeletonFromTemplate(d4.p2.silhouette, 0.2);

  const p1 = {
    identity: { slot: 'P1', accessory: 'BucketHat', accentColor: BF.COLORS.red },
    hipCenterX: 0.3,
    skeleton2D: sk1,
    angles3D: BF.extractAngles3DFromLandmarks(sim.skeletonToFakeWorld(sk1)),
    limbVelocity: 0.04,
  };
  const p2 = {
    identity: { slot: 'P2', accessory: 'Sunglasses', accentColor: BF.COLORS.blue },
    hipCenterX: 0.7,
    skeleton2D: sk2,
    angles3D: BF.extractAngles3DFromLandmarks(sim.skeletonToFakeWorld(sk2)),
    limbVelocity: 0.04,
  };

  const round = { kind: 'Standard', index: 2, targetPoseId: 'D4', framing: 'HalfBody', isDuoPose: true };
  const duoRes = BF.evaluateCurrentPose([p1, p2], round);
  assert.ok(duoRes.poseScore >= 82, `expected D4 duo score >= 82, got ${duoRes.poseScore}`);
  assert.equal(duoRes.duoDropped, false);

  const droppedRes = BF.evaluateCurrentPose([p1], round);
  assert.ok(droppedRes.poseScore <= 55, `expected dropped score <= 55, got ${droppedRes.poseScore}`);
  assert.equal(droppedRes.duoDropped, true);
});

test('Freestyle blind box FB4 (TINY_SHRINK) rewards shrinking and penalizes wide spread', () => {
  const BF = loadModules();
  const sim = new BF.DemoPoseSimulator();
  const tinySk = makeSkeletonFromTemplate({
    head: [0.50, 0.36],
    shoulderL: [0.41, 0.44], shoulderR: [0.59, 0.44],
    elbowL: [0.39, 0.57], elbowR: [0.61, 0.57],
    wristL: [0.47, 0.51], wristR: [0.53, 0.51],
    hipL: [0.43, 0.74], hipR: [0.57, 0.74],
  });
  const wideSk = makeSkeletonFromTemplate(BF.POSE_LIBRARY.F10.silhouette);

  const tinyPlayer = {
    identity: { slot: 'P1' },
    skeleton2D: tinySk,
    angles3D: BF.extractAngles3DFromLandmarks(sim.skeletonToFakeWorld(tinySk)),
  };
  const widePlayer = {
    identity: { slot: 'P1' },
    skeleton2D: wideSk,
    angles3D: BF.extractAngles3DFromLandmarks(sim.skeletonToFakeWorld(wideSk)),
  };

  const fb4Round = { kind: 'Freestyle', index: 3, freestyleBoxId: 'FB4' };
  const tinyScore = BF.evaluateCurrentPose([tinyPlayer], fb4Round).poseScore;
  const wideScore = BF.evaluateCurrentPose([widePlayer], fb4Round).poseScore;
  assert.ok(tinyScore >= 80, `expected tiny shrink >= 80, got ${tinyScore}`);
  assert.ok(wideScore <= 45, `expected wide spread on FB4 <= 45, got ${wideScore}`);

  const fb1Round = { kind: 'Freestyle', index: 3, freestyleBoxId: 'FB1' };
  assert.ok(BF.evaluateCurrentPose([widePlayer], fb1Round).poseScore >= 80);
});

test('evaluateMacroGestures enforces Y-spread, 1500ms Result cooldown, and drop-below-shoulder gate', () => {
  const BF = loadModules();
  const yPosePlayer = {
    skeleton2D: {
      headCenter: { x: 0.5, y: 0.25, visibility: 0.95 },
      shoulderL: { x: 0.40, y: 0.42, visibility: 0.95 },
      shoulderR: { x: 0.60, y: 0.42, visibility: 0.95 },
      wristL: { x: 0.28, y: 0.12, visibility: 0.95 },
      wristR: { x: 0.72, y: 0.12, visibility: 0.95 },
    },
  };
  const narrowHandsUpPlayer = {
    skeleton2D: {
      headCenter: { x: 0.5, y: 0.25, visibility: 0.95 },
      shoulderL: { x: 0.40, y: 0.42, visibility: 0.95 },
      shoulderR: { x: 0.60, y: 0.42, visibility: 0.95 },
      wristL: { x: 0.48, y: 0.12, visibility: 0.95 },
      wristR: { x: 0.52, y: 0.12, visibility: 0.95 },
    },
  };
  const droppedPlayer = {
    skeleton2D: {
      headCenter: { x: 0.5, y: 0.25, visibility: 0.95 },
      shoulderL: { x: 0.40, y: 0.42, visibility: 0.95 },
      shoulderR: { x: 0.60, y: 0.42, visibility: 0.95 },
      wristL: { x: 0.35, y: 0.58, visibility: 0.95 },
      wristR: { x: 0.65, y: 0.58, visibility: 0.95 },
    },
  };

  // Narrow prayer hands should NOT trigger Y-pose
  const narrowRes = BF.evaluateMacroGestures({
    phase: 'Idle',
    players: [narrowHandsUpPlayer],
    dt: 0.5,
    startHoldProgress: 0,
    retryHoldProgress: 0,
    readyForRetryGate: false,
    nonRaisedFrames: 0,
    resultEnteredPerfMs: 0,
    nowMs: 2000,
  });
  assert.equal(narrowRes.nextStartProgress, 0);

  // Result cooldown (< 1500ms) blocks progress
  const cooldownRes = BF.evaluateMacroGestures({
    phase: 'Result',
    players: [yPosePlayer],
    dt: 0.5,
    startHoldProgress: 0,
    retryHoldProgress: 0,
    readyForRetryGate: false,
    nonRaisedFrames: 0,
    resultEnteredPerfMs: 1000,
    nowMs: 1800,
  });
  assert.equal(cooldownRes.nextRetryProgress, 0);
  assert.equal(cooldownRes.gateReason, 'cooldown');

  // After cooldown, still locked until wrists drop once
  const needDropRes = BF.evaluateMacroGestures({
    phase: 'Result',
    players: [yPosePlayer],
    dt: 0.5,
    startHoldProgress: 0,
    retryHoldProgress: 0,
    readyForRetryGate: false,
    nonRaisedFrames: 0,
    resultEnteredPerfMs: 1000,
    nowMs: 3000,
  });
  assert.equal(needDropRes.nextRetryProgress, 0);
  assert.equal(needDropRes.nextReadyForRetryGate, false);
  assert.equal(needDropRes.gateReason, 'needDrop');

  // Drop below shoulder unlocks gate
  const unlockedRes = BF.evaluateMacroGestures({
    phase: 'Result',
    players: [droppedPlayer],
    dt: 0.1,
    startHoldProgress: 0,
    retryHoldProgress: 0,
    readyForRetryGate: false,
    nonRaisedFrames: 0,
    resultEnteredPerfMs: 1000,
    nowMs: 3100,
  });
  assert.equal(unlockedRes.nextReadyForRetryGate, true);

  // Now holding Y-pose for 0.85s triggers retry
  const triggerRes = BF.evaluateMacroGestures({
    phase: 'Result',
    players: [yPosePlayer],
    dt: 0.85,
    startHoldProgress: 0,
    retryHoldProgress: 0,
    readyForRetryGate: true,
    nonRaisedFrames: 0,
    resultEnteredPerfMs: 1000,
    nowMs: 4000,
  });
  assert.equal(triggerRes.triggerRetry, true);
});
