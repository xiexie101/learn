(function (global) {
  'use strict';

  const BF = (global.BeatFreeze = global.BeatFreeze || {});

  const prefersReducedMotion = () =>
    typeof global.matchMedia === 'function' && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function seededNoise(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return (x - Math.floor(x)) * 2 - 1;
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function getCanvasDpr(ctx) {
    const cssW = ctx.canvas.clientWidth || ctx.canvas.width;
    return Math.max(1, ctx.canvas.width / Math.max(1, cssW));
  }

  function drawInkLine(ctx, x1, y1, x2, y2, jitterPx = 1.6, seed = 1) {
    const mx = (x1 + x2) * 0.5 + seededNoise(seed) * jitterPx * 1.3;
    const my = (y1 + y2) * 0.5 + seededNoise(seed + 13) * jitterPx * 1.3;
    const sx1 = x1 + seededNoise(seed + 29) * jitterPx * 0.4;
    const sy1 = y1 + seededNoise(seed + 41) * jitterPx * 0.4;
    const sx2 = x2 + seededNoise(seed + 53) * jitterPx * 0.4;
    const sy2 = y2 + seededNoise(seed + 67) * jitterPx * 0.4;
    ctx.beginPath();
    ctx.moveTo(sx1, sy1);
    ctx.quadraticCurveTo(mx, my, sx2, sy2);
    ctx.stroke();
  }

  function drawInkCircle(ctx, cx, cy, r, jitterPx = 1.5, seed = 1, fillColor = BF.COLORS.paper) {
    const steps = 20;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const ang = (i / steps) * Math.PI * 2;
      const j = seededNoise(seed + i * 7.3) * jitterPx;
      const x = cx + Math.cos(ang) * (r + j);
      const y = cy + Math.sin(ang) * (r + j);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
    ctx.stroke();
  }

  function drawComicBurst(ctx, cx, cy, outerR, innerR, spikes, fillColor, strokeColor, rot = 0, strokeW = 4) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const ang = (i / (spikes * 2)) * Math.PI * 2;
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r * 0.68;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();
    ctx.restore();
  }

  function drawStreetAccessory(ctx, accessory, hx, hy, headR, tiltRad, lineW, seed) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(tiltRad);
    ctx.lineWidth = Math.max(2, lineW * 0.72);
    ctx.strokeStyle = BF.COLORS.ink;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (accessory === 'BucketHat') {
      ctx.fillStyle = BF.COLORS.ink;
      ctx.beginPath();
      ctx.moveTo(-headR * 0.90, -headR * 0.52);
      ctx.lineTo(-headR * 0.65, -headR * 1.30);
      ctx.quadraticCurveTo(0, -headR * 1.48, headR * 0.65, -headR * 1.30);
      ctx.lineTo(headR * 0.90, -headR * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = BF.COLORS.paper;
      ctx.beginPath();
      ctx.moveTo(-headR * 1.36, -headR * 0.34);
      ctx.quadraticCurveTo(0, -headR * 0.72, headR * 1.36, -headR * 0.34);
      ctx.quadraticCurveTo(0, -headR * 0.18, -headR * 1.36, -headR * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = BF.COLORS.red;
      ctx.lineWidth = Math.max(2, lineW * 0.55);
      drawInkLine(ctx, -headR * 0.76, -headR * 0.64, headR * 0.76, -headR * 0.64, lineW * 0.14, seed + 5);
    } else if (accessory === 'Sunglasses') {
      ctx.strokeStyle = BF.COLORS.blue;
      ctx.lineWidth = Math.max(3, lineW * 0.78);
      ctx.beginPath();
      ctx.arc(0, -headR * 0.08, headR * 1.13, Math.PI * 1.07, Math.PI * 1.93);
      ctx.stroke();

      ctx.fillStyle = BF.COLORS.blue;
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.lineWidth = Math.max(2, lineW * 0.5);
      drawRoundedRectPath(ctx, -headR * 1.24, -headR * 0.24, headR * 0.34, headR * 0.60, headR * 0.12);
      ctx.fill(); ctx.stroke();
      drawRoundedRectPath(ctx, headR * 0.90, -headR * 0.24, headR * 0.34, headR * 0.60, headR * 0.12);
      ctx.fill(); ctx.stroke();

      const gw = headR * 0.70;
      const gh = headR * 0.42;
      const gy = -headR * 0.24;
      ctx.fillStyle = BF.COLORS.ink;
      ctx.beginPath();
      ctx.moveTo(-gw - headR * 0.10, gy);
      ctx.lineTo(-headR * 0.06, gy + gh * 0.08);
      ctx.lineTo(-headR * 0.10, gy + gh);
      ctx.lineTo(-gw * 0.96, gy + gh * 0.88);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(headR * 0.06, gy + gh * 0.08);
      ctx.lineTo(gw + headR * 0.10, gy);
      ctx.lineTo(gw * 0.96, gy + gh * 0.88);
      ctx.lineTo(headR * 0.10, gy + gh);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = BF.COLORS.white;
      ctx.lineWidth = Math.max(1.5, lineW * 0.32);
      ctx.beginPath();
      ctx.moveTo(-gw + headR * 0.06, gy + gh * 0.78);
      ctx.lineTo(-gw * 0.40, gy + gh * 0.14);
      ctx.moveTo(headR * 0.22, gy + gh * 0.78);
      ctx.lineTo(headR * 0.56, gy + gh * 0.14);
      ctx.stroke();
    } else if (accessory === 'Afro') {
      // 蓬松爆炸头（后方卷毛云朵）+ 复古圆框墨镜
      ctx.fillStyle = BF.COLORS.ink;
      const puffs = [
        [-0.95, -0.35, 0.52],
        [-0.78, -0.92, 0.56],
        [-0.28, -1.25, 0.62],
        [0.32, -1.24, 0.60],
        [0.80, -0.90, 0.55],
        [0.95, -0.34, 0.50],
      ];
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(px * headR, py * headR, pr * headR, 0, Math.PI * 2);
        ctx.fill();
      }
      // 红梳子插在爆炸头上增添街头复古魂
      ctx.fillStyle = BF.COLORS.red;
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.lineWidth = Math.max(1.5, lineW * 0.4);
      ctx.save();
      ctx.translate(headR * 0.88, -headR * 1.15);
      ctx.rotate(0.55);
      drawRoundedRectPath(ctx, -headR * 0.16, -headR * 0.42, headR * 0.32, headR * 0.42, headR * 0.08);
      ctx.fill(); ctx.stroke();
      ctx.restore();

      // 复古圆墨镜
      ctx.fillStyle = BF.COLORS.ink;
      ctx.strokeStyle = BF.COLORS.yellow;
      ctx.lineWidth = Math.max(1.8, lineW * 0.36);
      ctx.beginPath();
      ctx.arc(-headR * 0.33, -headR * 0.08, headR * 0.25, 0, Math.PI * 2);
      ctx.arc(headR * 0.33, -headR * 0.08, headR * 0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-headR * 0.08, -headR * 0.08);
      ctx.lineTo(headR * 0.08, -headR * 0.08);
      ctx.stroke();
    } else if (accessory === 'Crown') {
      // 涂鸦歪戴荧光黄皇冠
      ctx.save();
      ctx.translate(headR * 0.14, -headR * 0.92);
      ctx.rotate(0.22);
      ctx.fillStyle = BF.COLORS.yellow;
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.lineWidth = Math.max(2, lineW * 0.65);
      ctx.beginPath();
      ctx.moveTo(-headR * 0.72, headR * 0.18);
      ctx.lineTo(-headR * 0.85, -headR * 0.48);
      ctx.lineTo(-headR * 0.35, -headR * 0.14);
      ctx.lineTo(0, -headR * 0.64);
      ctx.lineTo(headR * 0.35, -headR * 0.14);
      ctx.lineTo(headR * 0.85, -headR * 0.48);
      ctx.lineTo(headR * 0.72, headR * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = BF.COLORS.red;
      ctx.beginPath();
      ctx.arc(0, -headR * 0.08, headR * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function computeNormalizedMetrics(w, shoulderPx, calibration) {
    const calSpan = calibration?.shoulderSpan || 0.18;
    const normFactor = Math.sqrt(Math.max(0.55, Math.min(1.65, 0.18 / Math.max(0.08, calSpan))));
    const rawRef = shoulderPx || w * 0.19;
    const baseRef = Math.max(w * 0.135, Math.min(w * 0.32, rawRef * (0.65 + 0.35 * normFactor)));
    const headR = Math.max(w * 0.032, Math.min(w * 0.095, baseRef * (calibration?.headRadiusRatio ?? 0.35)));
    const lineW = Math.max(w * 0.0085, Math.min(w * 0.022, baseRef * (calibration?.strokeWidthRatio ?? 0.088)));
    return { baseRef, headR, lineW };
  }

  function drawRisoStreetCharacter(ctx, player, containerBounds, calibration, options = {}) {
    const sk = player.skeleton2D;
    if (!sk || !sk.shoulderL || !sk.shoulderR) return;

    const bounds = BF.computeAspectLockedRect(containerBounds, sk.videoAspect || 4 / 3);
    const { x: bx, y: by, w, h } = bounds;
    const dprScale = Math.max(1, Math.min(w, h) / 420);
    const jitter = (options.jitter ?? 1.6) * dprScale;
    const seed = options.seed ?? 1;
    const expression = options.expression ?? 'normal';
    const showAccessory = options.showAccessory ?? true;
    const alpha = options.alpha ?? 1;
    const isGhostTrail = options.isGhostTrail ?? false;
    const combo = options.combo ?? 0;
    const strokeOverride = options.strokeColor || null;
    const accent = options.accentOverride || player.identity?.accentColor || (player.identity?.slot === 'P2' ? BF.COLORS.blue : BF.COLORS.red);

    const toPx = (pt) => (pt ? { x: bx + pt.x * w, y: by + pt.y * h, visibility: pt.visibility ?? 1 } : null);
    const head = toPx(sk.headCenter);
    const sL = toPx(sk.shoulderL), sR = toPx(sk.shoulderR);
    const eL = toPx(sk.elbowL), eR = toPx(sk.elbowR);
    const wL = toPx(sk.wristL), wR = toPx(sk.wristR);
    const hL = toPx(sk.hipL), hR = toPx(sk.hipR);
    const kL = toPx(sk.kneeL), kR = toPx(sk.kneeR);
    const aL = toPx(sk.ankleL), aR = toPx(sk.ankleR);

    const shoulderPx = Math.hypot(sR.x - sL.x, sR.y - sL.y);
    const { baseRef, headR, lineW } = computeNormalizedMetrics(w, shoulderPx, calibration);

    const neck = { x: (sL.x + sR.x) * 0.5, y: (sL.y + sR.y) * 0.5 };
    const hipValid = hL && hR && hL.visibility > 0.25 && hR.visibility > 0.25;
    const hipMid = hipValid
      ? { x: (hL.x + hR.x) * 0.5, y: (hL.y + hR.y) * 0.5 }
      : { x: neck.x, y: neck.y + baseRef * 1.45 };
    const hasLegs = hipValid && kL && kR && kL.visibility > 0.35 && kR.visibility > 0.35 && kL.y < by + h * 1.12 && kR.y < by + h * 1.12;

    const torsoHL = hipValid ? hL : { x: hipMid.x - baseRef * 0.38, y: hipMid.y };
    const torsoHR = hipValid ? hR : { x: hipMid.x + baseRef * 0.38, y: hipMid.y };
    const widen = baseRef * 0.16;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 0. 脚下 Cypher 聚光灯 / Combo 能量环
    if (!isGhostTrail) {
      const footY = hasLegs && aL && aR ? Math.max(aL.y, aR.y) + lineW * 0.9 : hipMid.y + lineW * 1.2;
      const footCx = hasLegs && aL && aR ? (aL.x + aR.x) * 0.5 : hipMid.x;
      if (combo >= 2) {
        ctx.save();
        ctx.strokeStyle = combo >= 3 ? BF.COLORS.red : BF.COLORS.mint;
        ctx.lineWidth = Math.max(2, lineW * 0.42);
        ctx.setLineDash([lineW * 1.4, lineW * 0.8]);
        ctx.beginPath();
        ctx.ellipse(footCx, footY, baseRef * 1.15, lineW * 1.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (hasLegs && aL && aR && aL.visibility > 0.3 && aR.visibility > 0.3) {
        ctx.save();
        ctx.fillStyle = player.identity?.slot === 'P2' ? 'rgba(29, 78, 216, 0.14)' : 'rgba(255, 59, 48, 0.14)';
        ctx.beginPath();
        ctx.ellipse(footCx, footY, baseRef * 0.95, lineW * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 1. 孔版错位套印底影
    if (!isGhostTrail) {
      ctx.save();
      ctx.translate(lineW * 0.62, lineW * 0.50);
      ctx.strokeStyle = accent;
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.28 * alpha;
      ctx.lineWidth = lineW * 1.05;

      ctx.beginPath();
      ctx.moveTo(sL.x - widen * 0.5, sL.y);
      ctx.lineTo(sR.x + widen * 0.5, sR.y);
      ctx.lineTo(torsoHR.x + widen, torsoHR.y);
      ctx.quadraticCurveTo(hipMid.x, hipMid.y + baseRef * 0.12, torsoHL.x - widen, torsoHL.y);
      ctx.closePath();
      ctx.fill();

      if (eL) drawInkLine(ctx, sL.x, sL.y, eL.x, eL.y, jitter * 0.55, seed + 1);
      if (eL && wL) drawInkLine(ctx, eL.x, eL.y, wL.x, wL.y, jitter * 0.55, seed + 2);
      if (eR) drawInkLine(ctx, sR.x, sR.y, eR.x, eR.y, jitter * 0.55, seed + 3);
      if (eR && wR) drawInkLine(ctx, eR.x, eR.y, wR.x, wR.y, jitter * 0.55, seed + 4);
      if (hasLegs) {
        const drawPantShadow = (hipPt, kneePt, anklePt) => {
          const cuffPt = anklePt && anklePt.visibility > 0.3 ? anklePt : kneePt;
          const thighW = lineW * 1.15;
          const cuffW = lineW * 0.85;
          ctx.beginPath();
          ctx.moveTo(hipPt.x - thighW, hipPt.y);
          ctx.lineTo(kneePt.x - thighW * 1.05, kneePt.y);
          ctx.lineTo(cuffPt.x - cuffW, cuffPt.y);
          ctx.lineTo(cuffPt.x + cuffW, cuffPt.y);
          ctx.lineTo(kneePt.x + thighW * 1.05, kneePt.y);
          ctx.lineTo(hipPt.x + thighW, hipPt.y);
          ctx.closePath();
          ctx.fill();
        };
        drawPantShadow(torsoHL, kL, aL);
        drawPantShadow(torsoHR, kR, aR);
      }
      ctx.restore();
    }

    const inkStroke = isGhostTrail ? accent : (strokeOverride || BF.COLORS.ink);
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = lineW;

    // 2. Oversize 街头卫衣躯干 + 兜帽 + 抽绳
    ctx.beginPath();
    ctx.moveTo(sL.x - widen * 0.55, sL.y);
    ctx.lineTo(sR.x + widen * 0.55, sR.y);
    ctx.lineTo(torsoHR.x + widen, torsoHR.y);
    ctx.quadraticCurveTo(hipMid.x, hipMid.y + baseRef * 0.14, torsoHL.x - widen, torsoHL.y);
    ctx.closePath();
    if (!isGhostTrail) {
      ctx.fillStyle = options.hoodieFill || (player.identity?.slot === 'P2' ? '#E4ECFF' : '#FFFFFF');
      ctx.fill();
    }
    ctx.stroke();

    if (!isGhostTrail) {
      ctx.save();
      ctx.strokeStyle = inkStroke;
      ctx.lineWidth = Math.max(1.8, lineW * 0.5);
      ctx.fillStyle = player.identity?.slot === 'P2' ? '#CBD5F5' : '#EFECE4';
      ctx.beginPath();
      ctx.moveTo(neck.x - baseRef * 0.28, sL.y);
      ctx.quadraticCurveTo(neck.x, neck.y + baseRef * 0.20, neck.x + baseRef * 0.28, sR.y);
      ctx.fill();
      ctx.stroke();

      ctx.lineWidth = Math.max(1.5, lineW * 0.45);
      ctx.beginPath();
      ctx.moveTo(torsoHL.x - widen * 0.72, torsoHL.y - lineW * 0.9);
      ctx.quadraticCurveTo(hipMid.x, hipMid.y + baseRef * 0.05, torsoHR.x + widen * 0.72, torsoHR.y - lineW * 0.9);
      ctx.stroke();

      const chestX = (neck.x + hipMid.x) * 0.5;
      const chestY = neck.y + (hipMid.y - neck.y) * 0.34;
      const swayOffset = Math.sin(seed * 0.55) * lineW * 0.65;

      ctx.strokeStyle = BF.COLORS.ink;
      ctx.lineWidth = Math.max(1.4, lineW * 0.34);
      drawInkLine(ctx, neck.x - baseRef * 0.11, neck.y + baseRef * 0.09, neck.x - baseRef * 0.13 + swayOffset * 0.8, neck.y + baseRef * 0.42, jitter * 0.22, seed + 88);
      drawInkLine(ctx, neck.x + baseRef * 0.11, neck.y + baseRef * 0.09, neck.x + baseRef * 0.13 + swayOffset * 0.8, neck.y + baseRef * 0.40, jitter * 0.22, seed + 89);

      if (player.identity?.slot === 'P1') {
        ctx.strokeStyle = '#EAB308';
        ctx.lineWidth = Math.max(2, lineW * 0.52);
        ctx.beginPath();
        ctx.moveTo(neck.x - baseRef * 0.25, neck.y + lineW * 0.2);
        ctx.quadraticCurveTo(chestX + swayOffset, chestY + baseRef * 0.15, neck.x + baseRef * 0.25, neck.y + lineW * 0.2);
        ctx.stroke();
        ctx.fillStyle = BF.COLORS.red;
        ctx.strokeStyle = BF.COLORS.ink;
        ctx.lineWidth = Math.max(1.4, lineW * 0.35);
        ctx.beginPath();
        ctx.arc(chestX + swayOffset * 0.6, chestY + baseRef * 0.08, Math.max(3, headR * 0.18), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = BF.COLORS.blue;
        ctx.lineWidth = Math.max(2, lineW * 0.5);
        drawInkLine(ctx, chestX - headR * 0.48, chestY + baseRef * 0.08, chestX + headR * 0.48, chestY + baseRef * 0.08, jitter * 0.35, seed + 91);
        drawInkLine(ctx, chestX - headR * 0.34, chestY + baseRef * 0.08 + lineW * 1.15, chestX + headR * 0.34, chestY + baseRef * 0.08 + lineW * 1.15, jitter * 0.35, seed + 92);
      }
      ctx.restore();
    }

    // 3. 四肢与球鞋
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = lineW;
    if (eL) drawInkLine(ctx, sL.x, sL.y, eL.x, eL.y, jitter, seed + 1);
    if (eL && wL) drawInkLine(ctx, eL.x, eL.y, wL.x, wL.y, jitter, seed + 2);
    if (eR) drawInkLine(ctx, sR.x, sR.y, eR.x, eR.y, jitter, seed + 3);
    if (eR && wR) drawInkLine(ctx, eR.x, eR.y, wR.x, wR.y, jitter, seed + 4);

    if (hasLegs) {
      const drawBaggyPantLeg = (hipPt, kneePt, anklePt, sideSign, legSeed) => {
        const hasAnkle = anklePt && anklePt.visibility > 0.3;
        const cuffPt = hasAnkle ? anklePt : { x: kneePt.x, y: kneePt.y + baseRef * 0.65 };
        const thighW = lineW * 1.12;
        const kneeW = lineW * 1.24;
        const cuffW = lineW * 0.84;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(hipPt.x - thighW * 0.95, hipPt.y - lineW * 0.15);
        ctx.quadraticCurveTo((hipPt.x + kneePt.x) * 0.5 - kneeW * 1.06, (hipPt.y + kneePt.y) * 0.5, kneePt.x - kneeW, kneePt.y);
        ctx.quadraticCurveTo((kneePt.x + cuffPt.x) * 0.5 - cuffW * 1.15, (kneePt.y + cuffPt.y) * 0.5, cuffPt.x - cuffW, cuffPt.y - lineW * 0.25);
        ctx.lineTo(cuffPt.x + cuffW, cuffPt.y - lineW * 0.25);
        ctx.quadraticCurveTo((kneePt.x + cuffPt.x) * 0.5 + cuffW * 1.15, (kneePt.y + cuffPt.y) * 0.5, kneePt.x + kneeW, kneePt.y);
        ctx.quadraticCurveTo((hipPt.x + kneePt.x) * 0.5 + kneeW * 1.06, (hipPt.y + kneePt.y) * 0.5, hipPt.x + thighW * 0.95, hipPt.y - lineW * 0.15);
        ctx.closePath();

        if (!isGhostTrail) {
          ctx.fillStyle = player.identity?.slot === 'P2' ? '#1E293B' : '#262626';
          ctx.fill();
        }
        ctx.strokeStyle = inkStroke;
        ctx.lineWidth = Math.max(2, lineW * 0.78);
        ctx.stroke();

        if (!isGhostTrail) {
          const stripeOffset = sideSign * 0.62;
          ctx.strokeStyle = accent;
          ctx.lineWidth = Math.max(1.5, lineW * 0.26);
          drawInkLine(ctx, hipPt.x + thighW * stripeOffset, hipPt.y + lineW * 0.3, kneePt.x + kneeW * stripeOffset, kneePt.y, jitter * 0.25, legSeed);
          drawInkLine(ctx, kneePt.x + kneeW * stripeOffset, kneePt.y, cuffPt.x + cuffW * stripeOffset, cuffPt.y - lineW * 0.45, jitter * 0.25, legSeed + 1);
          ctx.strokeStyle = BF.COLORS.paper;
          ctx.lineWidth = Math.max(1.2, lineW * 0.2);
          drawInkLine(ctx, kneePt.x - kneeW * 0.48, kneePt.y - lineW * 0.12, kneePt.x + kneeW * 0.48, kneePt.y + lineW * 0.12, jitter * 0.18, legSeed + 2);
          ctx.strokeStyle = BF.COLORS.ink;
          ctx.lineWidth = Math.max(1.5, lineW * 0.42);
          drawInkLine(ctx, cuffPt.x - cuffW * 0.9, cuffPt.y - lineW * 0.42, cuffPt.x + cuffW * 0.9, cuffPt.y - lineW * 0.42, jitter * 0.15, legSeed + 3);
        }
        ctx.restore();
      };

      drawBaggyPantLeg(torsoHL, kL, aL, -1, seed + 50);
      drawBaggyPantLeg(torsoHR, kR, aR, 1, seed + 60);

      if (!isGhostTrail) {
        const drawSneaker = (pt, dir) => {
          if (!pt || pt.visibility <= 0.3) return;
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(dir * -0.06);
          const sw = lineW * 2.85;
          const sh = lineW * 1.32;
          const sx = dir < 0 ? -sw * 0.72 : -sw * 0.28;
          ctx.fillStyle = BF.COLORS.ink;
          drawRoundedRectPath(ctx, sx, -sh * 0.30, sw, sh, lineW * 0.45);
          ctx.fill();
          ctx.fillStyle = BF.COLORS.white;
          ctx.fillRect(sx + lineW * 0.15, sh * 0.42, sw - lineW * 0.3, Math.max(2, lineW * 0.26));
          ctx.fillStyle = accent;
          ctx.fillRect(sx + sw * 0.35, -sh * 0.06, sw * 0.28, lineW * 0.24);
          ctx.restore();
        };
        drawSneaker(aL, -1);
        drawSneaker(aR, 1);
      }
    }

    // 速度线
    if (!isGhostTrail && options.speedLines !== false && (player.limbVelocity || 0) > 0.42) {
      const intensity = Math.min(1, ((player.limbVelocity || 0) - 0.42) / 0.85);
      const drawLimbSpeedLines = (elbow, wrist, lSeed) => {
        if (!elbow || !wrist) return;
        const ang = Math.atan2(wrist.y - elbow.y, wrist.x - elbow.x);
        const perp = ang + Math.PI * 0.5;
        ctx.save();
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.52 * intensity * alpha;
        ctx.lineWidth = Math.max(1.4, lineW * 0.28);
        for (let k = -1; k <= 1; k++) {
          const len = baseRef * (0.28 + Math.abs(seededNoise(lSeed + k * 7)) * 0.24) * (0.6 + 0.4 * intensity);
          const lat = k * lineW * 0.75;
          const sx = wrist.x - Math.cos(ang) * lineW * 0.6 + Math.cos(perp) * lat;
          const sy = wrist.y - Math.sin(ang) * lineW * 0.6 + Math.sin(perp) * lat;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - Math.cos(ang) * len, sy - Math.sin(ang) * len);
          ctx.stroke();
        }
        ctx.restore();
      };
      drawLimbSpeedLines(eL, wL, seed + 121);
      drawLimbSpeedLines(eR, wR, seed + 137);
    }

    // 护腕与连指手套
    if (!isGhostTrail) {
      const drawHand = (elbow, wrist, sideSign) => {
        if (!wrist) return;
        const ang = elbow ? Math.atan2(wrist.y - elbow.y, wrist.x - elbow.x) : -Math.PI / 2;
        ctx.save();
        ctx.translate(wrist.x, wrist.y);
        ctx.rotate(ang);
        ctx.fillStyle = accent;
        ctx.strokeStyle = BF.COLORS.ink;
        ctx.lineWidth = Math.max(1.5, lineW * 0.34);
        drawRoundedRectPath(ctx, -lineW * 0.5, -lineW * 0.55, lineW * 0.65, lineW * 1.1, lineW * 0.2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = BF.COLORS.paper;
        drawRoundedRectPath(ctx, lineW * 0.1, -lineW * 0.68, lineW * 1.35, lineW * 1.36, lineW * 0.58);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.arc(lineW * 0.55, sideSign * lineW * 0.66, lineW * 0.35, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      drawHand(eL, wL, -1);
      drawHand(eR, wR, 1);
    }

    // 4. 头部与表情 + 配饰
    const hx = head ? head.x : neck.x;
    const hy = head ? Math.min(head.y, neck.y - headR * 1.08) : neck.y - headR * 1.25;
    const tiltRad = Math.max(-0.55, Math.min(0.55, Math.atan2(hx - neck.x, Math.max(10, neck.y - hy)) * 0.72));
    const acc = player.identity?.accessory;
    const hasEyewear = showAccessory && (acc === 'Sunglasses' || acc === 'Afro');

    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = lineW * 0.85;
    drawInkLine(ctx, neck.x, neck.y, hx, hy + headR * 0.82, jitter * 0.45, seed + 9);
    drawInkCircle(ctx, hx, hy, headR, jitter * 0.7, seed + 10, isGhostTrail ? null : BF.COLORS.paper);

    if (!isGhostTrail) {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(tiltRad);
      ctx.fillStyle = BF.COLORS.ink;
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.lineWidth = Math.max(1.8, lineW * 0.42);
      const eyeY = -headR * 0.08;
      const eyeX = headR * 0.32;

      if (!hasEyewear) {
        if (expression === 'freestyle') {
          ctx.font = `900 ${Math.round(headR * 0.58)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('★', -eyeX, eyeY);
          ctx.fillText('★', eyeX, eyeY);
        } else if (expression === 'low') {
          const es = headR * 0.16;
          ctx.beginPath();
          ctx.moveTo(-eyeX - es, eyeY - es); ctx.lineTo(-eyeX + es, eyeY); ctx.lineTo(-eyeX - es, eyeY + es);
          ctx.moveTo(eyeX + es, eyeY - es); ctx.lineTo(eyeX - es, eyeY); ctx.lineTo(eyeX + es, eyeY + es);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(-eyeX, eyeY, headR * 0.12, 0, Math.PI * 2);
          ctx.arc(eyeX, eyeY, headR * 0.12, 0, Math.PI * 2);
          ctx.fill();
          if (expression === 'high') {
            ctx.beginPath();
            ctx.moveTo(-eyeX - headR * 0.16, eyeY - headR * 0.24);
            ctx.lineTo(-eyeX + headR * 0.16, eyeY - headR * 0.30);
            ctx.moveTo(eyeX - headR * 0.16, eyeY - headR * 0.28);
            ctx.lineTo(eyeX + headR * 0.16, eyeY - headR * 0.20);
            ctx.stroke();
          }
        }
      }

      ctx.beginPath();
      if (expression === 'freestyle') {
        const my = headR * 0.24;
        const mw = headR * 0.30;
        const mh = headR * 0.30;
        ctx.moveTo(-mw, my);
        ctx.lineTo(mw, my);
        ctx.quadraticCurveTo(mw * 0.9, my + mh, 0, my + mh);
        ctx.quadraticCurveTo(-mw * 0.9, my + mh, -mw, my);
        ctx.closePath();
        ctx.fillStyle = BF.COLORS.ink;
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, my + mh * 0.72, mw * 0.48, Math.PI, 0);
        ctx.fillStyle = BF.COLORS.red;
        ctx.fill();
      } else if (expression === 'high') {
        ctx.arc(0, headR * 0.15, headR * 0.29, 0.12 * Math.PI, 0.88 * Math.PI);
        ctx.stroke();
      } else if (expression === 'low') {
        ctx.moveTo(-headR * 0.26, headR * 0.34);
        ctx.quadraticCurveTo(-headR * 0.08, headR * 0.20, 0, headR * 0.34);
        ctx.quadraticCurveTo(headR * 0.08, headR * 0.48, headR * 0.26, headR * 0.34);
        ctx.stroke();
      } else {
        ctx.moveTo(-headR * 0.22, headR * 0.30);
        ctx.quadraticCurveTo(0, headR * 0.43, headR * 0.24, headR * 0.26);
        ctx.stroke();
      }

      if (expression === 'low') {
        ctx.fillStyle = BF.COLORS.blue;
        ctx.beginPath();
        ctx.moveTo(headR * 0.78, -headR * 0.35);
        ctx.quadraticCurveTo(headR * 0.96, -headR * 0.05, headR * 0.78, headR * 0.05);
        ctx.quadraticCurveTo(headR * 0.62, -headR * 0.05, headR * 0.78, -headR * 0.35);
        ctx.fill();
      }
      ctx.restore();

      if (showAccessory && acc) {
        drawStreetAccessory(ctx, acc, hx, hy, headR, tiltRad, lineW, seed);
      }
    }
    ctx.restore();
  }

  function drawSingleSilhouette(ctx, s, containerBounds, options = {}) {
    const bounds = BF.computeAspectLockedRect(containerBounds, 4 / 3);
    const { x: bx, y: by, w, h } = bounds;
    const color = options.color ?? BF.COLORS.ink;
    const accent = options.accentColor ?? BF.COLORS.red;
    const lineW = options.lineWidth ?? Math.max(2.2, w * 0.045);
    const dashed = options.dashed ?? false;
    const bounceY = options.bounceY ?? 0;

    const p = (arr) => (arr ? { x: bx + arr[0] * w, y: by + arr[1] * h + bounceY } : null);
    const head = p(s.head);
    const sL = p(s.shoulderL), sR = p(s.shoulderR);
    const eL = p(s.elbowL), eR = p(s.elbowR);
    const wL = p(s.wristL), wR = p(s.wristR);
    const hL = p(s.hipL), hR = p(s.hipR);
    const kL = p(s.kneeL), kR = p(s.kneeR);
    const aL = p(s.ankleL), aR = p(s.ankleR);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const seg = (a, b) => {
      if (!a || !b) return;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    };

    const headR = Math.max(4, w * 0.078);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    if (dashed) ctx.setLineDash([lineW * 1.4, lineW * 0.95]);

    ctx.fillStyle = options.fillHead ?? 'rgba(246, 241, 231, 0.95)';
    ctx.beginPath();
    ctx.arc(head.x, head.y, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    seg(sL, sR); seg(sL, hL); seg(sR, hR); seg(hL, hR);
    seg(sL, eL); seg(eL, wL);
    seg(sR, eR); seg(eR, wR);
    if (kL && kR) {
      seg(hL, kL); seg(kL, aL);
      seg(hR, kR); seg(kR, aR);
    }

    ctx.setLineDash([]);
    ctx.fillStyle = accent;
    [wL, wR].forEach((pt) => {
      if (!pt) return;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(2.5, lineW * 0.72), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawReferenceSilhouette(ctx, template, containerBounds, options = {}) {
    if (!template) return;
    if (template.isDuo && template.p1 && template.p2 && !options.forceSoloP1) {
      const halfW = containerBounds.w * 0.5;
      drawSingleSilhouette(ctx, template.p1.silhouette, {
        x: containerBounds.x,
        y: containerBounds.y,
        w: halfW,
        h: containerBounds.h,
      }, { ...options, accentColor: BF.COLORS.red });
      drawSingleSilhouette(ctx, template.p2.silhouette, {
        x: containerBounds.x + halfW,
        y: containerBounds.y,
        w: halfW,
        h: containerBounds.h,
      }, { ...options, accentColor: BF.COLORS.blue });
      return;
    }
    const sil = template.isDuo ? template.p1.silhouette : template.silhouette;
    drawSingleSilhouette(ctx, sil, containerBounds, options);
  }

  /**
   * 独立「领舞教练卡（Lead Caller Card）」—— 桌面置左上，手机端紧凑置顶，不与主舞台玩家打架
   */
  function drawLeadCallerCard(ctx, w, h, round, beatNum, beatProgress, armLocks, lockedIn, unit, nowMs, dpr) {
    const cssW = w / dpr;
    const isNarrow = cssW < 560;
    const reduced = prefersReducedMotion();
    const cuePop = !reduced && (beatNum <= 1 && beatProgress < 0.28) ? Math.sin((beatProgress / 0.28) * Math.PI) * 0.05 : 0;
    const bounceY = !reduced ? Math.abs(Math.sin(beatProgress * Math.PI * 2)) * -2.5 * dpr : 0;

    let cardX, cardY, cardW, cardH;
    if (isNarrow) {
      cardW = Math.min(w - 18 * dpr, 336 * dpr);
      cardH = Math.round(58 * dpr);
      cardX = (w - cardW) * 0.5;
      cardY = 6 * dpr;
    } else {
      cardW = Math.round(Math.max(168 * dpr, Math.min(w * 0.245, 240 * dpr)));
      cardH = Math.round(cardW * 0.86);
      cardX = 14 * dpr;
      cardY = 14 * dpr;
    }

    ctx.save();
    ctx.translate(cardX + cardW * 0.5, cardY + cardH * 0.5);
    ctx.scale(1 + cuePop, 1 + cuePop);
    ctx.translate(-(cardX + cardW * 0.5), -(cardY + cardH * 0.5));

    // 硬阴影
    ctx.fillStyle = lockedIn ? BF.COLORS.mint : (round.kind === 'Freestyle' ? BF.COLORS.red : BF.COLORS.ink);
    drawRoundedRectPath(ctx, cardX + 4 * dpr, cardY + 4 * dpr, cardW, cardH, 10 * dpr);
    ctx.fill();

    // 卡片底
    ctx.fillStyle = round.kind === 'Freestyle' ? '#FFF5F5' : 'rgba(250, 247, 240, 0.96)';
    ctx.strokeStyle = lockedIn ? BF.COLORS.mint : BF.COLORS.ink;
    ctx.lineWidth = (lockedIn ? 3.5 : 2.5) * dpr;
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 10 * dpr);
    ctx.fill();
    ctx.stroke();

    if (round.kind === 'Standard') {
      const tpl = BF.POSE_LIBRARY[round.targetPoseId];
      const headerH = isNarrow ? 20 * dpr : 24 * dpr;
      ctx.fillStyle = lockedIn ? BF.COLORS.mint : BF.COLORS.ink;
      drawRoundedRectPath(ctx, cardX, cardY, cardW, headerH, 9 * dpr);
      ctx.fill();
      ctx.fillRect(cardX, cardY + headerH * 0.5, cardW, headerH * 0.5);

      ctx.fillStyle = lockedIn ? BF.COLORS.ink : BF.COLORS.yellow;
      ctx.font = `900 ${Math.round((isNarrow ? 10 : 11) * dpr)}px "Space Mono", "Noto Sans SC", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const titleTag = round.soloFallbackForDuo ? `独狼代打 · ${tpl.name}` : `LEAD · ${tpl.name}`;
      ctx.fillText(titleTag, cardX + 8 * dpr, cardY + headerH * 0.52, cardW - 52 * dpr);

      // L / R 腕部锁定灯
      const drawLed = (lx, label, on) => {
        ctx.fillStyle = on ? BF.COLORS.mint : 'rgba(255,255,255,0.22)';
        ctx.strokeStyle = BF.COLORS.ink;
        ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath();
        ctx.arc(lx, cardY + headerH * 0.5, 6.5 * dpr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = on ? BF.COLORS.ink : '#FFFFFF';
        ctx.font = `900 ${Math.round(7.5 * dpr)}px "Space Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(label, lx, cardY + headerH * 0.53);
      };
      drawLed(cardX + cardW - 28 * dpr, 'L', !!armLocks?.leftLocked);
      drawLed(cardX + cardW - 12 * dpr, 'R', !!armLocks?.rightLocked);

      if (isNarrow) {
        drawReferenceSilhouette(ctx, tpl, {
          x: cardX + 6 * dpr,
          y: cardY + headerH + 2 * dpr,
          w: 68 * dpr,
          h: cardH - headerH - 4 * dpr,
        }, {
          color: BF.COLORS.ink,
          lineWidth: 2.2 * dpr,
          bounceY: bounceY * 0.6,
          forceSoloP1: round.soloFallbackForDuo,
        });
        ctx.fillStyle = BF.COLORS.ink;
        ctx.textAlign = 'left';
        ctx.font = `800 ${Math.round(10.5 * dpr)}px "Noto Sans SC", sans-serif`;
        ctx.fillText(tpl.hint, cardX + 80 * dpr, cardY + headerH + (cardH - headerH) * 0.48, cardW - 88 * dpr);
      } else {
        drawReferenceSilhouette(ctx, tpl, {
          x: cardX + 8 * dpr,
          y: cardY + headerH + 4 * dpr,
          w: cardW - 16 * dpr,
          h: cardH - headerH - 28 * dpr,
        }, {
          color: BF.COLORS.ink,
          lineWidth: Math.max(2.2 * dpr, cardW * 0.018),
          bounceY,
          forceSoloP1: round.soloFallbackForDuo,
        });
        ctx.fillStyle = lockedIn ? BF.COLORS.mint : BF.COLORS.ink;
        ctx.textAlign = 'center';
        ctx.font = `800 ${Math.round(10.5 * dpr)}px "Noto Sans SC", sans-serif`;
        ctx.fillText(lockedIn ? '⚡ LOCKED ON! 稳住到 DROP!' : tpl.hint, cardX + cardW * 0.5, cardY + cardH - 12 * dpr, cardW - 14 * dpr);
      }
    } else {
      const box = BF.FREESTYLE_BOXES[round.freestyleBoxId || 'FB1'];
      const fHeadH = isNarrow ? 19 * dpr : 24 * dpr;
      ctx.fillStyle = BF.COLORS.red;
      drawRoundedRectPath(ctx, cardX, cardY, cardW, fHeadH, 9 * dpr);
      ctx.fill();
      ctx.fillRect(cardX, cardY + fHeadH * 0.5, cardW, fHeadH * 0.5);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${Math.round((isNarrow ? 10 : 11) * dpr)}px "Space Mono", "Noto Sans SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`🔥 第 4 拍盲盒 · ${box.shortName}`, cardX + cardW * 0.5, cardY + fHeadH * 0.52, cardW - 12 * dpr);

      ctx.fillStyle = BF.COLORS.ink;
      ctx.font = `900 ${Math.round((isNarrow ? 12.5 : 16) * dpr)}px "Noto Sans SC", sans-serif`;
      ctx.fillText(`🎁 ${box.name}`, cardX + cardW * 0.5, cardY + (isNarrow ? 31 * dpr : cardH * 0.52), cardW - 16 * dpr);

      ctx.fillStyle = BF.COLORS.red;
      ctx.font = `800 ${Math.round((isNarrow ? 9.5 : 11) * dpr)}px "Noto Sans SC", sans-serif`;
      ctx.fillText(box.hint, cardX + cardW * 0.5, cardY + cardH - (isNarrow ? 10 * dpr : 20 * dpr), cardW - 14 * dpr);
    }

    ctx.restore();
  }

  /**
   * 主舞台可选极简腕部靶心提示点（仅当用户开启时显示极淡导引光点，不绘制躯干）
   */
  function drawWristGuideOverlay(ctx, w, h, round, armLocks, unit, nowMs) {
    if (!round || round.kind !== 'Standard') return;
    const tpl = BF.POSE_LIBRARY[round.targetPoseId];
    const sil = tpl.isDuo ? tpl.p1.silhouette : tpl.silhouette;
    const bounds = BF.computeAspectLockedRect({ x: 0, y: 0, w, h }, 4 / 3);
    const pulse = prefersReducedMotion() ? 0.5 : (Math.sin(nowMs * 0.008) * 0.5 + 0.5);

    const drawDot = (arr, locked) => {
      if (!arr) return;
      const px = bounds.x + arr[0] * bounds.w;
      const py = bounds.y + arr[1] * bounds.h;
      const r = Math.max(10, bounds.w * 0.036);
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(px, py, r * (1.1 + pulse * 0.25), 0, Math.PI * 2);
      ctx.strokeStyle = locked ? BF.COLORS.mint : BF.COLORS.red;
      ctx.lineWidth = 2.5 * unit;
      ctx.setLineDash(locked ? [] : [5 * unit, 4 * unit]);
      ctx.stroke();
      ctx.fillStyle = locked ? 'rgba(0,200,150,0.22)' : 'rgba(255,59,48,0.12)';
      ctx.fill();
      ctx.restore();
    };
    drawDot(sil.wristL, !!armLocks?.leftLocked);
    drawDot(sil.wristR, !!armLocks?.rightLocked);
  }

  /**
   * 三曲风动态舞台背景（BoomBap / Trap808 / FunkOld）
   */
  function drawStageBackdrop(ctx, w, h, groove, pulse, combo, nowMs, unit, isActivePhase) {
    if (groove === 'Trap808') {
      ctx.fillStyle = '#181622';
      ctx.fillRect(0, 0, w, h);

      // 808 霓虹紫红激光射束
      const glowR = Math.min(w, h) * (0.45 + pulse * 0.14);
      const g1 = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, glowR);
      g1.addColorStop(0, `rgba(255, 42, 133, ${0.18 + pulse * 0.15})`);
      g1.addColorStop(0.55, 'rgba(0, 245, 212, 0.09)');
      g1.addColorStop(1, 'rgba(24, 22, 34, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.strokeStyle = `rgba(0, 245, 212, ${0.09 + pulse * 0.14})`;
      ctx.lineWidth = 1.6 * unit;
      const step = Math.round(w / 12);
      for (let gx = step; gx < w; gx += step) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = step; gy < h; gy += step) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }
      // 808 底鼓声波圆环
      if (isActivePhase && pulse > 0.08) {
        ctx.strokeStyle = `rgba(255, 42, 133, ${pulse * 0.4})`;
        ctx.lineWidth = 3 * unit;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.55, Math.min(w, h) * (0.2 + (1 - pulse) * 0.35), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (groove === 'FunkOld') {
      ctx.fillStyle = '#FAF3DE';
      ctx.fillRect(0, 0, w, h);

      // 70s 迪斯科斜光束
      ctx.save();
      const beamAlpha = 0.08 + pulse * 0.08;
      ctx.fillStyle = `rgba(255, 230, 0, ${beamAlpha * 1.4})`;
      ctx.beginPath();
      ctx.moveTo(w * 0.2, 0); ctx.lineTo(w * 0.36, 0); ctx.lineTo(w * 0.72, h); ctx.lineTo(w * 0.48, h);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = `rgba(255, 107, 0, ${beamAlpha})`;
      ctx.beginPath();
      ctx.moveTo(w * 0.68, 0); ctx.lineTo(w * 0.82, 0); ctx.lineTo(w * 0.42, h); ctx.lineTo(w * 0.22, h);
      ctx.closePath(); ctx.fill();

      // 底部迪斯科棋盘格脉冲地砖
      const floorY = h * 0.84;
      const cols = 10;
      const cw = w / cols;
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (c + Math.floor(nowMs / 400)) % 2 === 0 ? 'rgba(255, 59, 48, 0.14)' : 'rgba(29, 78, 216, 0.12)';
        ctx.fillRect(c * cw, floorY, cw, h - floorY);
      }
      ctx.restore();
    } else {
      // BoomBap 经典暖米白孔版纸 + 砖墙线 + 四角红蓝晕染
      ctx.fillStyle = BF.COLORS.paper;
      ctx.fillRect(0, 0, w, h);

      const glowR = Math.min(w, h) * (0.36 + pulse * 0.08);
      const g1 = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
      g1.addColorStop(0, 'rgba(255, 59, 48, 0.11)');
      g1.addColorStop(1, 'rgba(255, 59, 48, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(w, h, 0, w, h, glowR);
      g2.addColorStop(0, 'rgba(29, 78, 216, 0.11)');
      g2.addColorStop(1, 'rgba(29, 78, 216, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.strokeStyle = `rgba(18, 18, 18, ${0.055 + pulse * 0.08})`;
      ctx.lineWidth = (1.2 + pulse * 1.1) * unit;
      const step = Math.round(w / 14);
      for (let gx = step; gx < w; gx += step) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = step; gy < h; gy += step) {
        ctx.beginPath(); ctx.moveTo(0, gy + pulse * 3 * unit); ctx.lineTo(w, gy + pulse * 3 * unit); ctx.stroke();
      }
      ctx.restore();
    }

    // 底部节拍音柱
    if (isActivePhase) {
      ctx.save();
      const bars = 18;
      const barW = w / (bars * 1.8);
      for (let i = 0; i < bars; i++) {
        const wave = Math.abs(Math.sin(nowMs * 0.008 + i * 0.7)) * 0.4 + pulse * 0.6;
        const bh = Math.max(4 * unit, h * 0.08 * wave);
        ctx.fillStyle = groove === 'Trap808'
          ? (i % 2 === 0 ? 'rgba(0,245,212,0.22)' : 'rgba(255,42,133,0.20)')
          : (i % 2 === 0 ? 'rgba(255,59,48,0.16)' : 'rgba(29,78,216,0.14)');
        ctx.fillRect(w * 0.08 + i * barW * 1.55, h - bh, barW, bh);
      }
      ctx.restore();
    }

    // Combo >= 3 舞台能量燃烧边框
    if (combo >= 3 && isActivePhase) {
      ctx.save();
      ctx.strokeStyle = BF.COLORS.yellow;
      ctx.lineWidth = (5 + pulse * 3) * unit;
      ctx.strokeRect(4 * unit, 4 * unit, w - 8 * unit, h - 8 * unit);
      ctx.restore();
    }
  }

  function drawComboAndJudgeOverlay(ctx, w, h, combo, judgeBurst, ghostTarget, nowMs, unit, dpr) {
    // 1. 右上角 Combo 与幽灵擂主分数线
    let topY = 14 * dpr;
    if (ghostTarget !== null && ghostTarget !== undefined) {
      ctx.save();
      const gText = `👑 擂主幽灵线 ${ghostTarget}%`;
      ctx.font = `900 ${Math.round(11 * dpr)}px "Space Mono", "Noto Sans SC", sans-serif`;
      const gw = ctx.measureText(gText).width + 18 * dpr;
      const gh = 24 * dpr;
      const gx = w - gw - 14 * dpr;
      ctx.fillStyle = BF.COLORS.yellow;
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.lineWidth = 2 * dpr;
      drawRoundedRectPath(ctx, gx, topY, gw, gh, 7 * dpr);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = BF.COLORS.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(gText, gx + gw * 0.5, topY + gh * 0.52);
      ctx.restore();
      topY += 30 * dpr;
    }

    if (combo >= 2) {
      ctx.save();
      const cText = combo >= 3 ? `🔥 FULL COMBO ×${combo}` : `⚡ COMBO ×${combo}`;
      ctx.font = `900 ${Math.round(12 * dpr)}px "Space Mono", "Noto Sans SC", sans-serif`;
      const cw = ctx.measureText(cText).width + 18 * dpr;
      const ch = 26 * dpr;
      const cx = w - cw - 14 * dpr;
      ctx.fillStyle = combo >= 3 ? BF.COLORS.red : BF.COLORS.mint;
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.lineWidth = 2.2 * dpr;
      drawRoundedRectPath(ctx, cx, topY, cw, ch, 8 * dpr);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = combo >= 3 ? '#FFFFFF' : BF.COLORS.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cText, cx + cw * 0.5, topY + ch * 0.52);
      ctx.restore();
    }

    // 2. 判定弹字（PERFECT!! / GREAT! / CLOSE / OFFBEAT）
    if (judgeBurst && nowMs < judgeBurst.until) {
      const remain = (judgeBurst.until - nowMs) / 760;
      const pop = prefersReducedMotion() ? 1 : 1 + Math.sin((1 - remain) * Math.PI) * 0.16;
      const judgeY = (w / dpr) < 560 ? h * 0.34 : h * 0.24;
      ctx.save();
      ctx.translate(w * 0.5, judgeY);
      ctx.scale(pop, pop);
      ctx.rotate(-0.04);
      ctx.font = `900 ${Math.round(Math.min(h * 0.095, 34 * dpr))}px "Anton", Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5 * unit;
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.strokeText(judgeBurst.text, 0, 0);
      ctx.fillStyle = judgeBurst.color;
      ctx.fillText(judgeBurst.text, 0, 0);
      ctx.restore();
    }
  }

  function drawStageBeatRail(ctx, w, h, beatNum, beatProgress, isPrepare, unit = 1) {
    const dpr = getCanvasDpr(ctx);
    const railW = Math.min(w * 0.54, 300 * dpr);
    const railH = Math.max(13 * dpr, 15 * unit);
    const rx = (w - railW) * 0.5;
    const ry = h - railH - 6 * dpr;
    const gap = 5 * dpr;
    const segW = (railW - gap * 3) / 4;

    ctx.save();
    ctx.fillStyle = 'rgba(246, 241, 231, 0.90)';
    ctx.strokeStyle = BF.COLORS.ink;
    ctx.lineWidth = Math.max(1.5 * dpr, 1.8 * unit);
    drawRoundedRectPath(ctx, rx - 5 * dpr, ry - 3 * dpr, railW + 10 * dpr, railH + 6 * dpr, 7 * dpr);
    ctx.fill();
    ctx.stroke();

    const labels = isPrepare ? ['3', '2', '1', 'GO!'] : ['1', '2', '3', 'DROP!'];
    for (let i = 0; i < 4; i++) {
      const sx = rx + i * (segW + gap);
      const idxBeat = i + 1;
      const active = beatNum === idxBeat;
      const passed = beatNum > idxBeat || (beatNum > 0 && beatProgress >= idxBeat / 3.4);
      ctx.fillStyle = active
        ? (idxBeat === 4 ? BF.COLORS.red : BF.COLORS.ink)
        : passed
          ? (isPrepare ? BF.COLORS.yellow : BF.COLORS.mint)
          : '#E2DACB';
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.lineWidth = Math.max(1.2 * dpr, 1.4 * unit);
      drawRoundedRectPath(ctx, sx, ry, segW, railH, 4 * dpr);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = active ? (idxBeat === 4 ? '#FFFFFF' : BF.COLORS.yellow) : BF.COLORS.ink;
      ctx.font = `900 ${Math.round(8.5 * dpr)}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labels[i], sx + segW * 0.5, ry + railH * 0.52);
    }
    ctx.restore();
  }

  function drawStageBanner(ctx, cx, cy, text, bg, fg, unit = 1) {
    ctx.save();
    const dpr = getCanvasDpr(ctx);
    const cssW = ctx.canvas.width / dpr;
    const cssFont = cssW < 520 ? 11.5 : Math.min(18, Math.max(13, cssW * 0.019));
    const fontSize = Math.round(cssFont * dpr);
    ctx.font = `900 ${fontSize}px "Noto Sans SC", sans-serif`;

    const maxBoxW = ctx.canvas.width - 24 * dpr;
    const padX = 16 * dpr;
    let lines = [text];
    if (ctx.measureText(text).width + padX * 2 > maxBoxW) {
      const chars = Array.from(text);
      let split = Math.ceil(chars.length / 2);
      let foundPunct = false;
      for (let i = Math.floor(chars.length * 0.35); i <= Math.ceil(chars.length * 0.68); i++) {
        if ('·，。！？：；'.includes(chars[i - 1])) {
          split = i;
          foundPunct = true;
          break;
        }
      }
      if (!foundPunct) {
        for (let i = Math.floor(chars.length * 0.38); i <= Math.ceil(chars.length * 0.65); i++) {
          if (chars[i - 1] === ' ') {
            split = i;
            break;
          }
        }
      }
      lines = [chars.slice(0, split).join('').trim(), chars.slice(split).join('').trim()];
    }

    const lineW = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const tw = Math.min(maxBoxW, lineW + padX * 2);
    const lineH = fontSize * 1.32;
    const th = lines.length * lineH + 12 * dpr;
    const drawCy = Math.max(th * 0.5 + 8 * dpr, Math.min(ctx.canvas.height - th * 0.5 - 8 * dpr, cy));
    ctx.fillStyle = bg;
    ctx.strokeStyle = BF.COLORS.ink;
    ctx.lineWidth = Math.max(2 * dpr, 2.4 * unit);
    drawRoundedRectPath(ctx, cx - tw / 2, drawCy - th / 2, tw, th, 9 * dpr);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (lines.length === 1) {
      ctx.fillText(lines[0], cx, drawCy + dpr, tw - padX);
    } else {
      ctx.fillText(lines[0], cx, drawCy - lineH * 0.48 + dpr, tw - padX);
      ctx.fillText(lines[1], cx, drawCy + lineH * 0.48 + dpr, tw - padX);
    }
    ctx.restore();
  }

  function drawLiveMatchMeter(ctx, x, y, w, h, score, unit = 1) {
    const pct = Math.max(0, Math.min(1, score / 100));
    const dpr = getCanvasDpr(ctx);
    ctx.save();
    ctx.fillStyle = 'rgba(246, 241, 231, 0.92)';
    ctx.strokeStyle = BF.COLORS.ink;
    ctx.lineWidth = 2.2 * unit;
    drawRoundedRectPath(ctx, x, y, w, h, 8 * unit);
    ctx.fill();
    ctx.stroke();

    const pad = 3 * unit;
    const fillH = Math.max(4 * unit, (h - pad * 2) * pct);
    ctx.fillStyle = score >= 76 ? BF.COLORS.mint : score >= 55 ? BF.COLORS.yellow : BF.COLORS.red;
    drawRoundedRectPath(ctx, x + pad, y + h - pad - fillH, w - pad * 2, fillH, 5 * unit);
    ctx.fill();

    const labelPx = Math.max(11 * dpr, Math.round(11 * unit));
    ctx.fillStyle = BF.COLORS.ink;
    ctx.font = `900 ${labelPx}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(score)}`, x + w * 0.5, y - 9 * unit);
    ctx.restore();
  }

  function drawIdleSensorIndicator(ctx, w, h, nowMs, unit, state, smoothedPlayers) {
    const dpr = getCanvasDpr(ctx);
    const camStatus = state.camera.status;
    const detectedCount = smoothedPlayers.length;
    let dotColor = '#9CA3AF';
    let label = 'LOCAL ENGINE · STANDBY';

    if (camStatus === 'Ready') {
      if (detectedCount > 0) {
        dotColor = state.startHoldProgress > 0.05 ? BF.COLORS.red : BF.COLORS.mint;
        label = `SENSOR READY (${detectedCount}P) · 双手 Y 字 0.8s 开跳`;
      } else {
        dotColor = BF.COLORS.yellow;
        label = 'CAM READY · 等待人物入画';
      }
    } else if (camStatus === 'Demo') {
      dotColor = BF.COLORS.blue;
      label = `DEMO ENGINE (${detectedCount === 2 ? '2P' : '1P'}) · 按空格开跳`;
    } else if (camStatus === 'Requesting') {
      dotColor = BF.COLORS.yellow;
      label = 'INITIALIZING POSE ENGINE...';
    }

    ctx.save();
    const fontPx = Math.round((w / dpr < 520 ? 10 : 11) * dpr);
    ctx.font = `700 ${fontPx}px "Space Mono", "Noto Sans SC", monospace`;
    const padX = 10 * dpr;
    const dotR = 4.2 * dpr;
    const textW = ctx.measureText(label).width;
    const boxW = textW + padX * 2 + dotR * 2 + 8 * dpr;
    const boxH = Math.round(24 * dpr);
    const bx = 12 * dpr;
    const by = 12 * dpr;

    ctx.fillStyle = 'rgba(250, 247, 240, 0.92)';
    ctx.strokeStyle = BF.COLORS.ink;
    ctx.lineWidth = Math.max(1.5 * dpr, 1.8 * unit);
    drawRoundedRectPath(ctx, bx, by, boxW, boxH, 7 * dpr);
    ctx.fill();
    ctx.stroke();

    const blink = !prefersReducedMotion() && camStatus === 'Ready' && detectedCount > 0
      ? 0.6 + 0.4 * Math.sin(nowMs * 0.008)
      : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.fillStyle = dotColor;
    ctx.strokeStyle = BF.COLORS.ink;
    ctx.lineWidth = 1.2 * dpr;
    ctx.beginPath();
    ctx.arc(bx + padX + dotR, by + boxH * 0.5, dotR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = BF.COLORS.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + padX + dotR * 2 + 7 * dpr, by + boxH * 0.52);
    ctx.restore();
  }

  function drawIdleShowcase(ctx, w, h, seed, nowMs, unit, state) {
    const bounce = prefersReducedMotion() ? 0 : Math.abs(Math.sin(nowMs * 0.005)) * 0.02;
    const p1 = {
      identity: { slot: 'P1', accessory: state.headwear || 'BucketHat', accentColor: BF.COLORS.red },
      skeleton2D: {
        videoAspect: 4 / 3,
        headCenter: { x: 0.30, y: 0.27 + bounce },
        shoulderL: { x: 0.23, y: 0.43 + bounce }, shoulderR: { x: 0.37, y: 0.45 + bounce },
        elbowL: { x: 0.14, y: 0.29 + bounce }, wristL: { x: 0.09, y: 0.15 + bounce },
        elbowR: { x: 0.45, y: 0.56 + bounce }, wristR: { x: 0.39, y: 0.63 + bounce },
        hipL: { x: 0.25, y: 0.70 }, hipR: { x: 0.35, y: 0.70 },
      },
    };
    const p2 = {
      identity: { slot: 'P2', accessory: 'Sunglasses', accentColor: BF.COLORS.blue },
      skeleton2D: {
        videoAspect: 4 / 3,
        headCenter: { x: 0.70, y: 0.29 + bounce },
        shoulderL: { x: 0.63, y: 0.45 + bounce }, shoulderR: { x: 0.77, y: 0.43 + bounce },
        elbowL: { x: 0.55, y: 0.56 + bounce }, wristL: { x: 0.61, y: 0.62 + bounce },
        elbowR: { x: 0.86, y: 0.30 + bounce }, wristR: { x: 0.91, y: 0.16 + bounce },
        hipL: { x: 0.65, y: 0.70 }, hipR: { x: 0.75, y: 0.70 },
      },
    };
    const cal = { shoulderSpan: 0.18, headRadiusRatio: 0.35, strokeWidthRatio: 0.085 };
    drawRisoStreetCharacter(ctx, p1, { x: w * 0.04, y: h * 0.08, w: w * 0.92, h: h * 0.78 }, cal, { jitter: 1.5, seed, expression: 'high' });
    drawRisoStreetCharacter(ctx, p2, { x: w * 0.04, y: h * 0.08, w: w * 0.92, h: h * 0.78 }, cal, { jitter: 1.5, seed: seed + 55, expression: 'normal' });

    const msg =
      state.camera.status === 'Ready'
        ? '站到镜头前，双手举过头顶呈 Y 字 0.8 秒或按空格立即开跳！'
        : '点击下方「开启摄像头体感」或「无摄像头试玩」立刻开跳！';
    drawStageBanner(ctx, w * 0.5, h * 0.87, msg, BF.COLORS.yellow, BF.COLORS.ink, unit);
  }

  function drawResultPipRadar(canvas, smoothedPlayers, calibration, gestureInfo, boilingSeed) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = BF.COLORS.paper;
    ctx.fillRect(0, 0, w, h);

    // 顶栏状态标
    ctx.fillStyle = BF.COLORS.ink;
    ctx.fillRect(0, 0, w, 20);
    ctx.fillStyle = gestureInfo.gateReason === 'holdingRetry' ? BF.COLORS.mint : BF.COLORS.yellow;
    ctx.font = '900 10px "Space Mono", "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Y-GESTURE RADAR', w * 0.5, 10.5);

    if (smoothedPlayers.length > 0) {
      drawRisoStreetCharacter(ctx, smoothedPlayers[0], { x: 6, y: 20, w: w - 12, h: h - 46 }, calibration, {
        jitter: 0.7,
        seed: boilingSeed,
        showAccessory: false,
      });
    }

    // 底部进度条与状态提示
    ctx.fillStyle = BF.COLORS.ink;
    ctx.fillRect(0, h - 26, w, 26);
    if (gestureInfo.retryHoldProgress > 0.01) {
      ctx.fillStyle = BF.COLORS.mint;
      ctx.fillRect(0, h - 26, w * gestureInfo.retryHoldProgress, 26);
    }

    let txt = '🙌 双手比 Y 重玩';
    let txtColor = BF.COLORS.yellow;
    if (gestureInfo.gateReason === 'cooldown') {
      txt = '⏳ 结算冷却保护中…';
      txtColor = '#D1D5DB';
    } else if (gestureInfo.gateReason === 'needDrop') {
      txt = '👇 先把手放下再比 Y';
      txtColor = BF.COLORS.red;
    } else if (gestureInfo.retryHoldProgress > 0.04) {
      txt = `🔥 保持 Y 字 ${Math.round(gestureInfo.retryHoldProgress * 100)}%`;
      txtColor = BF.COLORS.ink;
    }
    ctx.fillStyle = txtColor;
    ctx.font = '900 11px "Noto Sans SC", sans-serif';
    ctx.fillText(txt, w * 0.5, h - 12.5);
  }

  Object.assign(BF, {
    prefersReducedMotion,
    seededNoise,
    drawRoundedRectPath,
    getCanvasDpr,
    drawInkLine,
    drawInkCircle,
    drawComicBurst,
    drawRisoStreetCharacter,
    drawReferenceSilhouette,
    drawLeadCallerCard,
    drawWristGuideOverlay,
    drawStageBackdrop,
    drawComboAndJudgeOverlay,
    drawStageBeatRail,
    drawStageBanner,
    drawLiveMatchMeter,
    drawIdleSensorIndicator,
    drawIdleShowcase,
    drawResultPipRadar,
  });
})(window);
