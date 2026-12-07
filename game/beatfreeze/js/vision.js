(function (global) {
  'use strict';

  const BF = (global.BeatFreeze = global.BeatFreeze || {});

  function vecSub(a, b) {
    return { x: a.x - b.x, y: a.y - b.y, z: (a.z || 0) - (b.z || 0) };
  }

  function angleBetween3D(v1, v2) {
    const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
    const m1 = Math.hypot(v1.x, v1.y, v1.z);
    const m2 = Math.hypot(v2.x, v2.y, v2.z);
    if (m1 < 1e-5 || m2 < 1e-5) return 90;
    const cos = Math.max(-1, Math.min(1, dot / (m1 * m2)));
    return (Math.acos(cos) * 180) / Math.PI;
  }

  function isVisible(pt, minVis = 0.28) {
    return !!pt && (pt.visibility === undefined || pt.visibility >= minVis);
  }

  function extractAngles3DFromLandmarks(worldLm, lm2d = null) {
    const fallback = { x: 0, y: 0, z: 0, visibility: 0 };
    const g = (idx) => worldLm?.[idx] || fallback;
    const inFrame2D = (p) =>
      !!p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
      p.x >= 0.02 && p.x <= 0.98 && p.y >= 0.02 && p.y <= 0.96;
    const usableLower = (idx, minVis = 0.3) => {
      const wPt = worldLm?.[idx];
      if (!isVisible(wPt, minVis)) return false;
      if (lm2d) {
        const p2 = lm2d[idx];
        if (!isVisible(p2, minVis) || !inFrame2D(p2)) return false;
      }
      return true;
    };

    const nose = g(0);
    const shL = g(11), elL = g(13), wrL = g(15), hipL = g(23), knL = g(25), anL = g(27);
    const shR = g(12), elR = g(14), wrR = g(16), hipR = g(24), knR = g(26), anR = g(28);

    const hipLValid = usableLower(23, 0.3);
    const hipRValid = usableLower(24, 0.3);

    const torsoVecL = hipLValid ? vecSub(hipL, shL) : { x: 0, y: 1, z: 0 };
    const torsoVecR = hipRValid ? vecSub(hipR, shR) : { x: 0, y: 1, z: 0 };

    const leftUpperArmToTorso = angleBetween3D(torsoVecL, vecSub(elL, shL));
    const rightUpperArmToTorso = angleBetween3D(torsoVecR, vecSub(elR, shR));
    const leftElbowBend = angleBetween3D(vecSub(shL, elL), vecSub(wrL, elL));
    const rightElbowBend = angleBetween3D(vecSub(shR, elR), vecSub(wrR, elR));

    const shDx = -(shR.x - shL.x);
    const shDy = shR.y - shL.y;
    const shoulderTilt = Math.max(-45, Math.min(45, (Math.atan2(shDy, Math.abs(shDx) + 1e-4) * 180) / Math.PI));

    const shMidX = (shL.x + shR.x) * 0.5;
    const shMidY = (shL.y + shR.y) * 0.5;
    const headDx = -(nose.x - shMidX);
    const headDy = Math.max(0.05, shMidY - nose.y);
    const headTilt = Math.max(-40, Math.min(40, (Math.atan2(headDx, headDy) * 180) / Math.PI));

    const leftKneeBend = hipLValid && usableLower(25, 0.3) && usableLower(27, 0.3)
      ? angleBetween3D(vecSub(hipL, knL), vecSub(anL, knL))
      : 165;
    const rightKneeBend = hipRValid && usableLower(26, 0.3) && usableLower(28, 0.3)
      ? angleBetween3D(vecSub(hipR, knR), vecSub(anR, knR))
      : 165;

    const hipMid = hipLValid && hipRValid
      ? { x: (hipL.x + hipR.x) * 0.5, y: (hipL.y + hipR.y) * 0.5, z: ((hipL.z || 0) + (hipR.z || 0)) * 0.5 }
      : { x: shMidX, y: shMidY + 0.5, z: ((shL.z || 0) + (shR.z || 0)) * 0.5 };
    const shMid = { x: shMidX, y: shMidY, z: ((shL.z || 0) + (shR.z || 0)) * 0.5 };
    const torsoLean = angleBetween3D(vecSub(shMid, hipMid), { x: 0, y: -1, z: 0 });

    const shoulderSpan3D = Math.max(0.05, Math.hypot(shR.x - shL.x, shR.y - shL.y, (shR.z || 0) - (shL.z || 0)));
    const wristSpanRatio = Math.hypot(wrR.x - wrL.x, wrR.y - wrL.y, (wrR.z || 0) - (wrL.z || 0)) / shoulderSpan3D;
    const elbowSpanRatio = Math.hypot(elR.x - elL.x, elR.y - elL.y, (elR.z || 0) - (elL.z || 0)) / shoulderSpan3D;
    const wristAvgHeight = ((shMidY - wrL.y) + (shMidY - wrR.y)) * 0.5 / shoulderSpan3D;
    const headDropRatio = (shMidY - nose.y) / shoulderSpan3D;

    return {
      leftUpperArmToTorso,
      rightUpperArmToTorso,
      leftElbowBend,
      rightElbowBend,
      shoulderTilt,
      headTilt,
      leftKneeBend,
      rightKneeBend,
      torsoLean,
      wristSpanRatio,
      elbowSpanRatio,
      wristAvgHeight,
      headDropRatio,
    };
  }

  function extractMirroredSkeleton2D(lm2d, videoAspect = 4 / 3) {
    const m = (idx) => {
      const p = lm2d?.[idx];
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
      return { x: 1 - p.x, y: p.y, visibility: p.visibility ?? 0.9 };
    };
    return {
      videoAspect,
      headCenter: m(0),
      shoulderL: m(11),
      shoulderR: m(12),
      elbowL: m(13),
      elbowR: m(14),
      wristL: m(15),
      wristR: m(16),
      hipL: m(23),
      hipR: m(24),
      kneeL: m(25),
      kneeR: m(26),
      ankleL: m(27),
      ankleR: m(28),
    };
  }

  function computeAspectLockedRect(container, srcAspect = 4 / 3) {
    const dstAspect = container.w / Math.max(1, container.h);
    let drawW = container.w;
    let drawH = container.h;
    if (dstAspect > srcAspect) {
      drawW = container.h * srcAspect;
    } else {
      drawH = container.w / srcAspect;
    }
    return {
      x: container.x + (container.w - drawW) * 0.5,
      y: container.y + (container.h - drawH) * 0.5,
      w: drawW,
      h: drawH,
    };
  }

  function evaluateArmLocks(angles3D, targetAngles) {
    if (!angles3D || !targetAngles) return { leftLocked: false, rightLocked: false };
    const leftErr =
      Math.abs(angles3D.leftUpperArmToTorso - targetAngles.leftUpperArmToTorso) * 0.65 +
      Math.abs(angles3D.leftElbowBend - targetAngles.leftElbowBend) * 0.35;
    const rightErr =
      Math.abs(angles3D.rightUpperArmToTorso - targetAngles.rightUpperArmToTorso) * 0.65 +
      Math.abs(angles3D.rightElbowBend - targetAngles.rightElbowBend) * 0.35;
    return {
      leftLocked: leftErr < 22,
      rightLocked: rightErr < 22,
      leftErr: Math.round(leftErr),
      rightErr: Math.round(rightErr),
    };
  }

  function scoreSoloAgainstTarget(angles3D, targetAngles, framing) {
    const t = targetAngles;
    const isFull = framing === 'FullBody';
    const diffs = [
      { d: Math.abs(angles3D.leftUpperArmToTorso - t.leftUpperArmToTorso), max: 110, w: 0.28 },
      { d: Math.abs(angles3D.rightUpperArmToTorso - t.rightUpperArmToTorso), max: 110, w: 0.28 },
      { d: Math.abs(angles3D.leftElbowBend - t.leftElbowBend), max: 110, w: 0.17 },
      { d: Math.abs(angles3D.rightElbowBend - t.rightElbowBend), max: 110, w: 0.17 },
      { d: Math.abs(angles3D.headTilt - (t.headTilt || 0)), max: 45, w: 0.10 },
    ];
    if (isFull && t.leftKneeBend !== undefined) {
      diffs.push(
        { d: Math.abs(angles3D.leftKneeBend - t.leftKneeBend), max: 90, w: 0.18 },
        { d: Math.abs(angles3D.rightKneeBend - t.rightKneeBend), max: 90, w: 0.18 },
        { d: Math.abs(angles3D.torsoLean - (t.torsoLean || 0)), max: 45, w: 0.12 }
      );
    }
    let wSum = 0;
    let wTotal = 0;
    for (const item of diffs) {
      wSum += Math.max(0, 1 - item.d / item.max) * item.w;
      wTotal += item.w;
    }
    return Math.round(Math.max(15, Math.min(100, (wSum / wTotal) * 105)));
  }

  function scoreSoloStandard(angles3D, template) {
    const target = template.isDuo ? template.p1.targetAngles : template.targetAngles;
    return scoreSoloAgainstTarget(angles3D, target, template.framing);
  }

  function scoreDuoSync(p1Angles, p2Angles, framing) {
    const calcPair = (aL, aR, bL, bR, maxDiff) =>
      (Math.max(0, 1 - Math.abs(aL - bL) / maxDiff) + Math.max(0, 1 - Math.abs(aR - bR) / maxDiff)) * 0.5;

    let unison =
      calcPair(p1Angles.leftUpperArmToTorso, p1Angles.rightUpperArmToTorso, p2Angles.leftUpperArmToTorso, p2Angles.rightUpperArmToTorso, 115) * 0.6 +
      calcPair(p1Angles.leftElbowBend, p1Angles.rightElbowBend, p2Angles.leftElbowBend, p2Angles.rightElbowBend, 115) * 0.4;

    let mirrored =
      calcPair(p1Angles.leftUpperArmToTorso, p1Angles.rightUpperArmToTorso, p2Angles.rightUpperArmToTorso, p2Angles.leftUpperArmToTorso, 115) * 0.6 +
      calcPair(p1Angles.leftElbowBend, p1Angles.rightElbowBend, p2Angles.rightElbowBend, p2Angles.leftElbowBend, 115) * 0.4;

    if (framing === 'FullBody') {
      const uKnee = calcPair(p1Angles.leftKneeBend, p1Angles.rightKneeBend, p2Angles.leftKneeBend, p2Angles.rightKneeBend, 95);
      const mKnee = calcPair(p1Angles.leftKneeBend, p1Angles.rightKneeBend, p2Angles.rightKneeBend, p2Angles.leftKneeBend, 95);
      unison = unison * 0.72 + uKnee * 0.28;
      mirrored = mirrored * 0.72 + mKnee * 0.28;
    }
    const syncMode = mirrored > unison + 0.02 ? 'Mirrored' : 'Unison';
    const syncRate = Math.round(Math.max(20, Math.min(100, Math.max(unison, mirrored) * 105)));
    return { syncMode, syncRate };
  }

  function scoreDuoSpatial(p1, p2, spatialRule) {
    const sk1 = p1.skeleton2D;
    const sk2 = p2.skeleton2D;
    if (!sk1 || !sk2 || !spatialRule) return 82;

    if (spatialRule.kind === 'heightDiff') {
      const h1 = sk1.headCenter?.y ?? sk1.shoulderL?.y ?? 0.3;
      const h2 = sk2.headCenter?.y ?? sk2.shoulderL?.y ?? 0.3;
      const diff = Math.abs(h1 - h2);
      const req = spatialRule.minHeadDiff || 0.08;
      return Math.round(Math.max(30, Math.min(100, 45 + (diff / req) * 52)));
    }
    if (spatialRule.kind === 'centerClose') {
      if (sk1.wristR && sk2.wristL) {
        const dist = Math.hypot(sk2.wristL.x - sk1.wristR.x, sk2.wristL.y - sk1.wristR.y);
        const maxD = spatialRule.maxInnerWristDist || 0.28;
        return Math.round(Math.max(35, Math.min(100, 100 - Math.max(0, dist - maxD * 0.4) * 180)));
      }
      return 78;
    }
    if (spatialRule.kind === 'mirrorSpread') {
      if (sk1.wristL && sk2.wristR) {
        const dist = Math.abs(sk2.wristR.x - sk1.wristL.x);
        const req = spatialRule.minWristDist || 0.45;
        return Math.round(Math.max(35, Math.min(100, 42 + (dist / req) * 56)));
      }
      return 80;
    }
    return 86;
  }

  function scoreFreestyle(players, freestyleBoxId = 'FB1') {
    if (!players.length) return { spanScore: 25, asymmetryScore: 25, finalScore: 25, freestyleBoxId };
    let totalMain = 0;
    let totalSpan = 0;
    let totalAsym = 0;

    for (const p of players) {
      const a = p.angles3D;
      const armRaise = ((a.leftUpperArmToTorso + a.rightUpperArmToTorso) / 260) * 55;
      const wristSpread = Math.min(45, Math.max(0, ((a.wristSpanRatio ?? 1.4) - 0.9) * 20));
      const span = Math.min(100, armRaise + wristSpread + Math.abs(a.headTilt) * 0.6 + Math.min(15, a.torsoLean * 0.6));

      const asym = Math.min(
        100,
        Math.abs(a.leftUpperArmToTorso - a.rightUpperArmToTorso) * 0.85 +
        Math.abs(a.leftElbowBend - a.rightElbowBend) * 0.55 +
        Math.abs(a.shoulderTilt) * 1.4 +
        Math.abs(a.headTilt) * 0.8 +
        14
      );

      let boxScore;
      if (freestyleBoxId === 'FB4') {
        // TINY_SHRINK：手腕靠拢 + 手肘内收 + 手臂贴近躯干 + 低头缩肩拿高分，张开双臂扣分
        const wTight = Math.max(0, 1 - Math.max(0, (a.wristSpanRatio ?? 1.4) - 0.35) / 1.4);
        const eTight = Math.max(0, 1 - Math.max(0, (a.elbowSpanRatio ?? 1.6) - 0.9) / 1.1);
        const armLow = Math.max(0, 1 - Math.max(0, ((a.leftUpperArmToTorso + a.rightUpperArmToTorso) * 0.5 - 38)) / 85);
        const duckBonus = a.headDropRatio !== undefined ? Math.max(0, 1 - Math.max(0, a.headDropRatio - 0.45) / 0.8) : 0.6;
        boxScore = Math.round(Math.max(18, Math.min(100, (wTight * 0.36 + eTight * 0.24 + armLow * 0.25 + duckBonus * 0.15) * 104)));
      } else if (freestyleBoxId === 'FB3') {
        // HIGH_SKY：双臂高举过头伸直
        const armHigh = Math.min(1, ((a.leftUpperArmToTorso + a.rightUpperArmToTorso) * 0.5) / 150);
        const straight = Math.min(1, ((a.leftElbowBend + a.rightElbowBend) * 0.5) / 165);
        const wristSky = a.wristAvgHeight !== undefined ? Math.max(0, Math.min(1, a.wristAvgHeight / 1.25)) : armHigh;
        boxScore = Math.round(Math.max(20, Math.min(100, (armHigh * 0.42 + straight * 0.25 + wristSky * 0.33) * 102)));
      } else if (freestyleBoxId === 'FB2') {
        // SUPER_ASYM：不对称与大幅歪头
        boxScore = Math.round(Math.max(22, Math.min(100, asym * 0.78 + span * 0.22)));
      } else {
        // FB1 MAX_SPAN：占地面积越大越高
        boxScore = Math.round(Math.max(22, Math.min(100, span * 0.82 + asym * 0.18)));
      }

      totalMain += boxScore;
      totalSpan += span;
      totalAsym += asym;
    }

    return {
      freestyleBoxId,
      spanScore: Math.round(totalSpan / players.length),
      asymmetryScore: Math.round(totalAsym / players.length),
      finalScore: Math.round(totalMain / players.length),
    };
  }

  function evaluateCurrentPose(players, round) {
    if (!players.length) {
      return { poseScore: 0, scoreDetail: null, armLocks: { leftLocked: false, rightLocked: false }, duoDropped: false };
    }
    if (round.kind === 'Freestyle') {
      const fs = scoreFreestyle(players, round.freestyleBoxId || 'FB1');
      return {
        poseScore: fs.finalScore,
        scoreDetail: { kind: 'FreestyleTension', ...fs },
        armLocks: { leftLocked: false, rightLocked: false },
        duoDropped: false,
      };
    }

    const tpl = BF.POSE_LIBRARY[round.targetPoseId];
    const effectiveFraming = round.framing || tpl.framing || 'HalfBody';

    // 双人专属合拍技 D1-D6
    if (tpl.isDuo) {
      if (players.length >= 2 && !round.soloFallbackForDuo) {
        const p1Acc = scoreSoloAgainstTarget(players[0].angles3D, tpl.p1.targetAngles, effectiveFraming);
        const p2Acc = scoreSoloAgainstTarget(players[1].angles3D, tpl.p2.targetAngles, effectiveFraming);
        const spatial = scoreDuoSpatial(players[0], players[1], tpl.spatialRule);
        const finalScore = Math.round(p1Acc * 0.38 + p2Acc * 0.38 + spatial * 0.24);
        const locks = evaluateArmLocks(players[0].angles3D, tpl.p1.targetAngles);
        return {
          poseScore: finalScore,
          scoreDetail: {
            kind: 'DuoExclusive',
            p1Acc,
            p2Acc,
            spatial,
            syncRate: spatial,
            leftErr: locks.leftErr,
            rightErr: locks.rightErr,
            finalScore,
          },
          armLocks: locks,
          duoDropped: false,
        };
      }

      // 仅剩 1 人
      const soloRaw = scoreSoloAgainstTarget(players[0].angles3D, tpl.p1.targetAngles, effectiveFraming);
      const locks = evaluateArmLocks(players[0].angles3D, tpl.p1.targetAngles);
      if (round.soloFallbackForDuo) {
        return {
          poseScore: soloRaw,
          scoreDetail: {
            kind: 'SoloStandard',
            accuracy: soloRaw,
            stability: 90,
            leftErr: locks.leftErr,
            rightErr: locks.rightErr,
            headTiltDiff: Math.round(Math.abs(players[0].angles3D.headTilt - (tpl.p1.targetAngles.headTilt || 0))),
            finalScore: soloRaw,
          },
          armLocks: locks,
          duoDropped: false,
        };
      }
      const capped = Math.min(55, Math.round(soloRaw * 0.55));
      return {
        poseScore: capped,
        scoreDetail: {
          kind: 'DuoExclusive',
          p1Acc: soloRaw,
          p2Acc: 0,
          spatial: 0,
          syncRate: 0,
          duoDropped: true,
          finalScore: capped,
        },
        armLocks: locks,
        duoDropped: true,
      };
    }

    // 标准动作（单人或双人同跳）
    const locks = evaluateArmLocks(players[0].angles3D, tpl.targetAngles);
    const headTiltDiff = Math.round(Math.abs(players[0].angles3D.headTilt - (tpl.targetAngles.headTilt || 0)));

    if (players.length >= 2) {
      const duo = scoreDuoSync(players[0].angles3D, players[1].angles3D, effectiveFraming);
      const p1Score = scoreSoloAgainstTarget(players[0].angles3D, tpl.targetAngles, effectiveFraming);
      const p2Score = scoreSoloAgainstTarget(players[1].angles3D, tpl.targetAngles, effectiveFraming);
      const avgSolo = (p1Score + p2Score) * 0.5;
      const finalScore = Math.round(duo.syncRate * 0.65 + avgSolo * 0.35);
      return {
        poseScore: finalScore,
        scoreDetail: {
          kind: 'DuoStandard',
          syncMode: duo.syncMode,
          syncRate: duo.syncRate,
          leftErr: locks.leftErr,
          rightErr: locks.rightErr,
          headTiltDiff,
          finalScore,
        },
        armLocks: locks,
        duoDropped: false,
      };
    }

    const accuracy = scoreSoloAgainstTarget(players[0].angles3D, tpl.targetAngles, effectiveFraming);
    const stability = Math.round(Math.max(20, Math.min(100, 100 - (players[0].limbVelocity || 0) * 45)));
    const finalScore = Math.round(accuracy * 0.8 + stability * 0.2);
    return {
      poseScore: finalScore,
      scoreDetail: {
        kind: 'SoloStandard',
        accuracy,
        stability,
        leftErr: locks.leftErr,
        rightErr: locks.rightErr,
        headTiltDiff,
        finalScore,
      },
      armLocks: locks,
      duoDropped: false,
    };
  }

  /**
   * 统一双手 Y 字高举判定 + 结算页 1.5s 冷却 + 手腕归位门控（pure state step）
   */
  function evaluateMacroGestures(input) {
    const {
      phase,
      players,
      dt,
      startHoldProgress = 0,
      retryHoldProgress = 0,
      readyForRetryGate = false,
      nonRaisedFrames = 0,
      resultEnteredPerfMs = 0,
      nowMs = 0,
    } = input;

    if (!players || !players.length) {
      return {
        nextStartProgress: phase === 'Idle' ? Math.max(0, startHoldProgress - dt * 2.2) : 0,
        nextRetryProgress: phase === 'Result' ? Math.max(0, retryHoldProgress - dt * 2.2) : 0,
        nextReadyForRetryGate: readyForRetryGate,
        nextNonRaisedFrames: nonRaisedFrames,
        triggerStart: false,
        triggerRetry: false,
        gateReason: 'noPlayer',
        isYRaised: false,
      };
    }

    const sk = players[0].skeleton2D;
    const wristsOk = isVisible(sk.wristL, 0.35) && isVisible(sk.wristR, 0.35);
    const shouldersOk = isVisible(sk.shoulderL, 0.3) && isVisible(sk.shoulderR, 0.3);
    const shoulderSpan = shouldersOk ? Math.max(0.06, Math.hypot(sk.shoulderR.x - sk.shoulderL.x, sk.shoulderR.y - sk.shoulderL.y)) : 0.18;
    const shoulderY = shouldersOk ? (sk.shoulderL.y + sk.shoulderR.y) * 0.5 : 0.44;
    const wristSpread = wristsOk ? Math.abs(sk.wristR.x - sk.wristL.x) : 0;

    const isYRaised =
      wristsOk &&
      !!sk.headCenter &&
      sk.wristL.y < sk.headCenter.y - 0.02 &&
      sk.wristR.y < sk.headCenter.y - 0.02 &&
      wristSpread > shoulderSpan * 0.65;

    if (phase === 'Idle') {
      if (isYRaised) {
        const nextP = Math.min(1, startHoldProgress + dt / 0.8);
        return {
          nextStartProgress: nextP >= 1 ? 0 : nextP,
          nextRetryProgress: 0,
          nextReadyForRetryGate: false,
          nextNonRaisedFrames: 0,
          triggerStart: nextP >= 1,
          triggerRetry: false,
          gateReason: 'holdingStart',
          isYRaised,
        };
      }
      return {
        nextStartProgress: Math.max(0, startHoldProgress - dt * 2.4),
        nextRetryProgress: 0,
        nextReadyForRetryGate: false,
        nextNonRaisedFrames: 0,
        triggerStart: false,
        triggerRetry: false,
        gateReason: 'idle',
        isYRaised,
      };
    }

    if (phase === 'Result') {
      const elapsedResultMs = nowMs - resultEnteredPerfMs;
      if (elapsedResultMs < 1500) {
        return {
          nextStartProgress: 0,
          nextRetryProgress: 0,
          nextReadyForRetryGate: false,
          nextNonRaisedFrames: 0,
          triggerStart: false,
          triggerRetry: false,
          gateReason: 'cooldown',
          isYRaised,
        };
      }

      let nextGate = readyForRetryGate;
      let nextFrames = nonRaisedFrames;
      if (!nextGate) {
        const droppedBelowShoulder = wristsOk && sk.wristL.y >= shoulderY - 0.01 && sk.wristR.y >= shoulderY - 0.01;
        if (droppedBelowShoulder) {
          nextGate = true;
          nextFrames = 0;
        } else if (!isYRaised) {
          nextFrames = nonRaisedFrames + 1;
          if (nextFrames >= 4) nextGate = true;
        } else {
          nextFrames = 0;
        }
        return {
          nextStartProgress: 0,
          nextRetryProgress: 0,
          nextReadyForRetryGate: nextGate,
          nextNonRaisedFrames: nextFrames,
          triggerStart: false,
          triggerRetry: false,
          gateReason: nextGate ? 'ready' : 'needDrop',
          isYRaised,
        };
      }

      if (isYRaised) {
        const nextRetry = Math.min(1, retryHoldProgress + dt / 0.8);
        return {
          nextStartProgress: 0,
          nextRetryProgress: nextRetry >= 1 ? 0 : nextRetry,
          nextReadyForRetryGate: true,
          nextNonRaisedFrames: 0,
          triggerStart: false,
          triggerRetry: nextRetry >= 1,
          gateReason: 'holdingRetry',
          isYRaised,
        };
      }

      return {
        nextStartProgress: 0,
        nextRetryProgress: Math.max(0, retryHoldProgress - dt * 2.4),
        nextReadyForRetryGate: true,
        nextNonRaisedFrames: 0,
        triggerStart: false,
        triggerRetry: false,
        gateReason: 'ready',
        isYRaised,
      };
    }

    return {
      nextStartProgress: 0,
      nextRetryProgress: 0,
      nextReadyForRetryGate: false,
      nextNonRaisedFrames: 0,
      triggerStart: false,
      triggerRetry: false,
      gateReason: 'inactive',
      isYRaised: false,
    };
  }

  function computeLimbVelocity(prevSkel, currSkel, dt) {
    const safeDt = Math.max(0.016, dt);
    const keys = ['wristL', 'wristR', 'elbowL', 'elbowR'];
    let dist = 0;
    let count = 0;
    for (const k of keys) {
      if (prevSkel[k] && currSkel[k]) {
        dist += Math.hypot(currSkel[k].x - prevSkel[k].x, currSkel[k].y - prevSkel[k].y);
        count++;
      }
    }
    return count ? dist / count / safeDt : 0;
  }

  function matchAndLockIdentities(rawDetected, prevPlayers, dt, p1Headwear = 'BucketHat') {
    if (!rawDetected.length) return [];
    const slots = [
      { slot: 'P1', accessory: p1Headwear || 'BucketHat', accentColor: BF.COLORS.red },
      { slot: 'P2', accessory: 'Sunglasses', accentColor: BF.COLORS.blue },
    ];
    if (!prevPlayers.length) {
      const sorted = [...rawDetected].sort((a, b) => a.hipCenterX - b.hipCenterX);
      return sorted.slice(0, 2).map((d, i) => ({
        identity: slots[i],
        hipCenterX: d.hipCenterX,
        skeleton2D: d.skeleton2D,
        angles3D: d.angles3D,
        limbVelocity: 0,
      }));
    }

    const usedPrev = new Set();
    const result = [];
    const unassigned = [];

    for (const d of rawDetected.slice(0, 2)) {
      let bestIdx = -1;
      let bestDist = Infinity;
      prevPlayers.forEach((prev, idx) => {
        if (usedPrev.has(idx)) return;
        const dist = Math.abs(d.hipCenterX - prev.hipCenterX);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });
      if (bestIdx !== -1 && bestDist < 0.36) {
        usedPrev.add(bestIdx);
        const prev = prevPlayers[bestIdx];
        const updatedIdentity = prev.identity.slot === 'P1' ? { ...prev.identity, accessory: p1Headwear || prev.identity.accessory } : prev.identity;
        result.push({
          identity: updatedIdentity,
          hipCenterX: d.hipCenterX,
          skeleton2D: d.skeleton2D,
          angles3D: d.angles3D,
          limbVelocity: computeLimbVelocity(prev.skeleton2D, d.skeleton2D, dt),
        });
      } else {
        unassigned.push(d);
      }
    }

    for (const d of unassigned) {
      const usedSlots = new Set(result.map((r) => r.identity.slot));
      const freeId = slots.find((s) => !usedSlots.has(s.slot)) || slots[0];
      result.push({
        identity: freeId,
        hipCenterX: d.hipCenterX,
        skeleton2D: d.skeleton2D,
        angles3D: d.angles3D,
        limbVelocity: 0,
      });
    }
    result.sort((a, b) => (a.identity.slot === 'P1' ? -1 : 1));
    return result;
  }

  function lerpSkeleton(fromSkel, toSkel, alpha) {
    if (!fromSkel) return toSkel;
    const out = { videoAspect: toSkel.videoAspect || 4 / 3 };
    for (const k of Object.keys(toSkel)) {
      if (k === 'videoAspect') continue;
      const a = fromSkel[k];
      const b = toSkel[k];
      if (!b) continue;
      out[k] = a
        ? { x: a.x + (b.x - a.x) * alpha, y: a.y + (b.y - a.y) * alpha, visibility: b.visibility }
        : { ...b };
    }
    return out;
  }

  function clonePlayersSnapshot(players) {
    return players.map((p) => ({
      identity: { ...p.identity },
      hipCenterX: p.hipCenterX,
      skeleton2D: structuredClone(p.skeleton2D),
      angles3D: { ...p.angles3D },
      limbVelocity: p.limbVelocity,
    }));
  }

  class DemoPoseSimulator {
    constructor() {
      this.duoMode = false;
      this.roundOffsets = [0, 0, 0, 0];
      this.simulateYGesture = false;
    }

    configure(duoMode) {
      this.duoMode = duoMode;
      this.simulateYGesture = false;
      this.randomizeImperfections();
    }

    randomizeImperfections() {
      this.roundOffsets = [
        (Math.random() - 0.5) * 0.04,
        (Math.random() - 0.5) * 0.075,
        (Math.random() - 0.5) * 0.10,
        Math.random() * Math.PI * 2,
      ];
    }

    generatePlayers(timeSec, currentState) {
      const bpm = currentState.bpm || 96;
      const beatPhase = (timeSec * bpm) / 60;
      const bounce = Math.abs(Math.sin(beatPhase * Math.PI)) * 0.028;
      const count = this.duoMode ? 2 : 1;
      const activeRound = currentState.phase === 'Playing' ? currentState.beatPlan?.[currentState.activeRoundIndex] : null;
      const framing =
        activeRound?.framing ||
        (currentState.phase === 'Playing' ? currentState.framing : currentState.preferredFraming === 'FullBody' ? 'FullBody' : 'HalfBody');

      const players = [];
      for (let i = 0; i < count; i++) {
        const offsetX = count === 2 ? (i === 0 ? -0.20 : 0.20) : 0;
        const scale = count === 2 ? 0.80 : 1.0;
        const baseSkel = this.buildAnimatedSkeleton(beatPhase, bounce, currentState, i, framing);
        const transformed = { videoAspect: 4 / 3 };
        for (const [k, pt] of Object.entries(baseSkel)) {
          if (!pt || k === 'videoAspect') continue;
          transformed[k] = {
            x: 0.5 + (pt.x - 0.5) * scale + offsetX,
            y: 0.52 + (pt.y - 0.52) * scale,
            visibility: pt.visibility ?? 0.96,
          };
        }
        const angles3D = extractAngles3DFromLandmarks(this.skeletonToFakeWorld(transformed));
        players.push({
          identity:
            i === 0
              ? { slot: 'P1', accessory: currentState.headwear || 'BucketHat', accentColor: BF.COLORS.red }
              : { slot: 'P2', accessory: 'Sunglasses', accentColor: BF.COLORS.blue },
          hipCenterX: (transformed.hipL.x + transformed.hipR.x) * 0.5,
          skeleton2D: transformed,
          angles3D,
          limbVelocity: currentState.phase === 'Playing' && currentState.currentBeatInBar === 4 ? 0.04 : 0.42,
        });
      }
      return players;
    }

    buildAnimatedSkeleton(beatPhase, bounce, currentState, playerIdx, framing) {
      if (this.simulateYGesture && (currentState.phase === 'Result' || currentState.phase === 'Idle')) {
        return {
          headCenter: { x: 0.5, y: 0.26 },
          shoulderL: { x: 0.40, y: 0.43 }, shoulderR: { x: 0.60, y: 0.43 },
          elbowL: { x: 0.28, y: 0.26 }, elbowR: { x: 0.72, y: 0.26 },
          wristL: { x: 0.21, y: 0.10 }, wristR: { x: 0.79, y: 0.10 },
          hipL: { x: 0.43, y: 0.74 }, hipR: { x: 0.57, y: 0.74 },
          kneeL: framing === 'FullBody' ? { x: 0.40, y: 0.85 } : null,
          kneeR: framing === 'FullBody' ? { x: 0.60, y: 0.85 } : null,
          ankleL: framing === 'FullBody' ? { x: 0.38, y: 0.94 } : null,
          ankleR: framing === 'FullBody' ? { x: 0.62, y: 0.94 } : null,
        };
      }

      const idleGroove = () => {
        const sway = Math.sin(beatPhase * Math.PI) * 0.036 * (playerIdx === 1 ? -1 : 1);
        const armSwing = Math.sin(beatPhase * Math.PI + playerIdx * 1.4) * 0.065;
        return {
          headCenter: { x: 0.5 + sway * 0.75, y: 0.24 + bounce },
          shoulderL: { x: 0.41 + sway, y: 0.41 + bounce },
          shoulderR: { x: 0.59 + sway, y: 0.41 + bounce },
          elbowL: { x: 0.30 + sway, y: 0.54 + armSwing },
          elbowR: { x: 0.70 + sway, y: 0.54 - armSwing },
          wristL: { x: 0.27 + sway, y: 0.43 + armSwing * 1.45 },
          wristR: { x: 0.73 + sway, y: 0.43 - armSwing * 1.45 },
          hipL: { x: 0.44, y: 0.70 + bounce * 0.45 },
          hipR: { x: 0.56, y: 0.70 + bounce * 0.45 },
          kneeL: framing === 'FullBody' ? { x: 0.40, y: 0.82 } : null,
          kneeR: framing === 'FullBody' ? { x: 0.60, y: 0.82 } : null,
          ankleL: framing === 'FullBody' ? { x: 0.38, y: 0.93 } : null,
          ankleR: framing === 'FullBody' ? { x: 0.62, y: 0.93 } : null,
        };
      };

      if (currentState.phase !== 'Playing') return idleGroove();

      const round = currentState.beatPlan[currentState.activeRoundIndex];
      const beat = currentState.currentBeatInBar;
      const progress = beat === 4 ? 1 : beat === 3 ? 0.78 : beat === 2 ? 0.44 : 0.16;
      const base = idleGroove();

      if (round.kind === 'Standard') {
        const tpl = BF.POSE_LIBRARY[round.targetPoseId];
        const s = tpl.isDuo ? (playerIdx === 1 ? tpl.p2.silhouette : tpl.p1.silhouette) : tpl.silhouette;
        const err = this.roundOffsets[currentState.activeRoundIndex] * (playerIdx === 1 ? -1.1 : 1);
        const mirrorP2 = !tpl.isDuo && this.duoMode && playerIdx === 1 && currentState.activeRoundIndex % 2 === 1;
        const pt = (arr, mx = false) => {
          if (!arr) return null;
          const x = mx ? 1 - arr[0] : arr[0];
          return { x: x + err * 0.45, y: arr[1] + Math.abs(err) * 0.3 };
        };
        const target = {
          headCenter: pt(s.head, mirrorP2),
          shoulderL: pt(mirrorP2 ? s.shoulderR : s.shoulderL, mirrorP2),
          shoulderR: pt(mirrorP2 ? s.shoulderL : s.shoulderR, mirrorP2),
          elbowL: pt(mirrorP2 ? s.elbowR : s.elbowL, mirrorP2),
          elbowR: pt(mirrorP2 ? s.elbowL : s.elbowR, mirrorP2),
          wristL: pt(mirrorP2 ? s.wristR : s.wristL, mirrorP2),
          wristR: pt(mirrorP2 ? s.wristL : s.wristR, mirrorP2),
          hipL: pt(mirrorP2 ? s.hipR : s.hipL, mirrorP2),
          hipR: pt(mirrorP2 ? s.hipL : s.hipR, mirrorP2),
          kneeL: s.kneeL ? pt(mirrorP2 ? s.kneeR : s.kneeL, mirrorP2) : null,
          kneeR: s.kneeR ? pt(mirrorP2 ? s.kneeL : s.kneeR, mirrorP2) : null,
          ankleL: s.ankleL ? pt(mirrorP2 ? s.ankleR : s.ankleL, mirrorP2) : null,
          ankleR: s.ankleR ? pt(mirrorP2 ? s.ankleL : s.ankleR, mirrorP2) : null,
        };
        return lerpSkeleton(base, target, progress);
      }

      const boxId = round.freestyleBoxId || 'FB1';
      let wild;
      if (boxId === 'FB4') {
        // 社恐缩成一团
        wild = {
          headCenter: { x: 0.50, y: 0.35 },
          shoulderL: { x: 0.42, y: 0.44 }, shoulderR: { x: 0.58, y: 0.44 },
          elbowL: { x: 0.39, y: 0.57 }, elbowR: { x: 0.61, y: 0.57 },
          wristL: { x: 0.47, y: 0.51 }, wristR: { x: 0.53, y: 0.51 },
          hipL: { x: 0.43, y: 0.72 }, hipR: { x: 0.57, y: 0.72 },
          kneeL: framing === 'FullBody' ? { x: 0.42, y: 0.80 } : null,
          kneeR: framing === 'FullBody' ? { x: 0.58, y: 0.80 } : null,
          ankleL: framing === 'FullBody' ? { x: 0.42, y: 0.91 } : null,
          ankleR: framing === 'FullBody' ? { x: 0.58, y: 0.91 } : null,
        };
      } else if (boxId === 'FB3') {
        // 触碰天花板
        wild = {
          headCenter: { x: 0.50, y: 0.22 },
          shoulderL: { x: 0.40, y: 0.38 }, shoulderR: { x: 0.60, y: 0.38 },
          elbowL: { x: 0.36, y: 0.21 }, elbowR: { x: 0.64, y: 0.21 },
          wristL: { x: 0.35, y: 0.06 }, wristR: { x: 0.65, y: 0.06 },
          hipL: { x: 0.43, y: 0.68 }, hipR: { x: 0.57, y: 0.68 },
          kneeL: framing === 'FullBody' ? { x: 0.41, y: 0.80 } : null,
          kneeR: framing === 'FullBody' ? { x: 0.59, y: 0.80 } : null,
          ankleL: framing === 'FullBody' ? { x: 0.40, y: 0.92 } : null,
          ankleR: framing === 'FullBody' ? { x: 0.60, y: 0.92 } : null,
        };
      } else {
        const seed = this.roundOffsets[3] + playerIdx * 2.2;
        const outward = playerIdx === 0 ? -1 : 1;
        wild = {
          headCenter: { x: 0.5 + (boxId === 'FB2' ? -0.09 : Math.sin(seed) * 0.04), y: 0.21 },
          shoulderL: { x: 0.39, y: boxId === 'FB2' ? 0.36 : 0.40 },
          shoulderR: { x: 0.61, y: boxId === 'FB2' ? 0.46 : 0.41 },
          elbowL: { x: 0.21, y: 0.25 },
          elbowR: { x: 0.78, y: boxId === 'FB2' ? 0.54 : 0.26 },
          wristL: { x: 0.10, y: 0.12 },
          wristR: { x: 0.89, y: boxId === 'FB2' ? 0.65 : 0.12 },
          hipL: { x: 0.43 + outward * 0.01, y: 0.66 },
          hipR: { x: 0.57 + outward * 0.01, y: 0.66 },
          kneeL: framing === 'FullBody' ? { x: 0.29, y: 0.76 } : null,
          kneeR: framing === 'FullBody' ? { x: 0.71, y: 0.79 } : null,
          ankleL: framing === 'FullBody' ? { x: 0.21, y: 0.90 } : null,
          ankleR: framing === 'FullBody' ? { x: 0.77, y: 0.90 } : null,
        };
      }
      return lerpSkeleton(base, wild, progress);
    }

    skeletonToFakeWorld(skel) {
      const arr = new Array(33).fill(null).map(() => ({ x: 0, y: 0, z: 0, visibility: 0.96 }));
      const set = (idx, pt) => {
        if (!pt) return;
        arr[idx] = { x: (0.5 - pt.x) * 1.4, y: (pt.y - 0.5) * 1.4, z: 0, visibility: pt.visibility ?? 0.96 };
      };
      set(0, skel.headCenter);
      set(11, skel.shoulderL); set(12, skel.shoulderR);
      set(13, skel.elbowL);    set(14, skel.elbowR);
      set(15, skel.wristL);    set(16, skel.wristR);
      set(23, skel.hipL);      set(24, skel.hipR);
      set(25, skel.kneeL || { x: skel.hipL.x, y: skel.hipL.y + 0.15 });
      set(26, skel.kneeR || { x: skel.hipR.x, y: skel.hipR.y + 0.15 });
      set(27, skel.ankleL || { x: skel.hipL.x, y: skel.hipL.y + 0.30 });
      set(28, skel.ankleR || { x: skel.hipR.x, y: skel.hipR.y + 0.30 });
      return arr;
    }
  }

  Object.assign(BF, {
    vecSub,
    angleBetween3D,
    isVisible,
    extractAngles3DFromLandmarks,
    extractMirroredSkeleton2D,
    computeAspectLockedRect,
    evaluateArmLocks,
    scoreSoloStandard,
    scoreDuoSync,
    scoreFreestyle,
    evaluateCurrentPose,
    evaluateMacroGestures,
    computeLimbVelocity,
    matchAndLockIdentities,
    lerpSkeleton,
    clonePlayersSnapshot,
    DemoPoseSimulator,
  });
})(window);
