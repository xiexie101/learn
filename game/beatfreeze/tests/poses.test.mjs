import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadPosesModule() {
  const code = fs.readFileSync(new URL('../js/poses.js', import.meta.url), 'utf8');
  const context = { window: {} };
  context.window.window = context.window;
  vm.createContext(context);
  vm.runInContext(code, context);
  return context.window.BeatFreeze;
}

test('POSE_LIBRARY exposes 14 HalfBody, 10 FullBody, and 6 DuoExclusive poses with legacy IDs intact', () => {
  const BF = loadPosesModule();
  assert.equal(BF.HALF_BODY_IDS.length, 14);
  assert.equal(BF.FULL_BODY_IDS.length, 10);
  assert.equal(BF.DUO_POSE_IDS.length, 6);

  for (const id of ['H1', 'H2', 'H3', 'H4', 'H5', 'F1', 'F2', 'F3', 'F4']) {
    assert.ok(BF.POSE_LIBRARY[id], `missing legacy pose ${id}`);
  }
  for (const id of BF.DUO_POSE_IDS) {
    const p = BF.POSE_LIBRARY[id];
    assert.equal(p.isDuo, true);
    assert.ok(p.p1?.targetAngles && p.p1?.silhouette, `${id} missing p1`);
    assert.ok(p.p2?.targetAngles && p.p2?.silhouette, `${id} missing p2`);
    assert.ok(p.spatialRule?.kind, `${id} missing spatialRule`);
  }
  assert.deepEqual(Object.keys(BF.FREESTYLE_BOXES), ['FB1', 'FB2', 'FB3', 'FB4']);
});

test('parseChallengeHash handles legacy and v4 formats, rejects invalid inputs', () => {
  const BF = loadPosesModule();

  const legacy = BF.parseChallengeHash('#b96-H1-H2-H4-F');
  assert.equal(legacy.ok, true);
  assert.equal(legacy.value.bpm, 96);
  assert.deepEqual(Array.from(legacy.value.standardPoses), ['H1', 'H2', 'H4']);
  assert.equal(legacy.value.freestyleBoxId, null);
  assert.equal(legacy.value.ghostScore, null);

  const v4 = BF.parseChallengeHash('#b104-H10-F6-D2-FB4-g88');
  assert.equal(v4.ok, true);
  assert.equal(v4.value.bpm, 104);
  assert.deepEqual(Array.from(v4.value.standardPoses), ['H10', 'F6', 'D2']);
  assert.equal(v4.value.freestyleBoxId, 'FB4');
  assert.equal(v4.value.ghostScore, 88);
  assert.equal(v4.value.rawHash, '#b104-H10-F6-D2-FB4-g88');

  assert.equal(BF.parseChallengeHash('').empty, true);
  assert.equal(BF.parseChallengeHash('#b96-H99-H1-H2-F').ok, false);
  assert.equal(BF.parseChallengeHash('#b96-H1-H2-H3-FB1-g120').ok, false);
  assert.equal(BF.parseChallengeHash('#b70-H1-H2-H3-F').ok, false);
});

test('buildBeatPlan follows tier progression, includes Duo pose when duo active, and supports mixed challenge round framing', () => {
  const BF = loadPosesModule();

  const soloPlan = BF.buildBeatPlan('HalfBody', null, false);
  assert.equal(soloPlan.length, 4);
  assert.equal(soloPlan[3].kind, 'Freestyle');
  assert.ok(BF.FREESTYLE_BOXES[soloPlan[3].freestyleBoxId]);
  const t1 = BF.POSE_LIBRARY[soloPlan[0].targetPoseId].tier;
  const t3 = BF.POSE_LIBRARY[soloPlan[2].targetPoseId].tier;
  assert.ok(t1 <= t3, `expected tier progression ${t1} <= ${t3}`);

  const duoPlan = BF.buildBeatPlan('HalfBody', null, true);
  const hasDuo = duoPlan.slice(0, 3).some((r) => BF.POSE_LIBRARY[r.targetPoseId].isDuo);
  assert.equal(hasDuo, true, 'expected at least one DuoExclusive pose in duo plan');

  const mixedChallenge = BF.parseChallengeHash('#b96-H10-F6-D2-FB4-g88').value;
  const chPlan = BF.buildBeatPlan('HalfBody', mixedChallenge, false);
  assert.equal(chPlan[0].framing, 'HalfBody');
  assert.equal(chPlan[1].framing, 'FullBody');
  assert.equal(chPlan[2].soloFallbackForDuo, true);
  assert.equal(chPlan[3].freestyleBoxId, 'FB4');
});

test('buildDynamicZineStory creates trait-aware titles, badgeTitle, and 4 captions', () => {
  const BF = loadPosesModule();
  const panels = [
    { status: 'Captured', round: { kind: 'Standard', targetPoseId: 'H1' }, score: { kind: 'SoloStandard', finalScore: 91, leftErr: 6, rightErr: 42 } },
    { status: 'OutOfFrameGag', round: { kind: 'Standard', targetPoseId: 'H2' } },
    { status: 'Captured', round: { kind: 'Standard', targetPoseId: 'H4' }, score: { kind: 'SoloStandard', finalScore: 52, headTiltDiff: 22 } },
    { status: 'Captured', round: { kind: 'Freestyle', freestyleBoxId: 'FB4' }, score: { kind: 'FreestyleTension', finalScore: 94 } },
  ];
  const story0 = BF.buildDynamicZineStory(panels, { kind: 'Solo' }, { targetScore: 80, beatKing: false }, 0);
  const story1 = BF.buildDynamicZineStory(panels, { kind: 'Solo' }, { targetScore: 80, beatKing: false }, 1);
  assert.ok(story0.coverTitle.length > 2);
  assert.ok(story0.badgeTitle.length > 2);
  assert.equal(story0.panelCaptions.length, 4);
  assert.match(story0.panelCaptions[1], /出画|瞬移|闪现|404/);
  assert.notEqual(JSON.stringify(story0), JSON.stringify(story1));
});
