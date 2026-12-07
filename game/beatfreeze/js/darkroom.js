(function (global) {
  'use strict';

  const BF = (global.BeatFreeze = global.BeatFreeze || {});

  const ART_STYLES = [
    'StickFigure',
    'AcidZine',
    'CyberNeon',
    'PixelArcade',
    'GraffitiWall',
    'RealHalftone',
    'RisoDuotone',
    'RealVHS',
  ];

  const EXPORT_LAYOUTS = [
    'Grid2x2',
    'Strip1x4',
    'Receipt80mm',
    'MixtapeCover',
    'FilmContact',
  ];

  function releaseCanvas(c) {
    if (!c) return;
    if (typeof c.close === 'function') {
      try { c.close(); } catch (_) {}
    } else if ('width' in c) {
      c.width = 0;
      c.height = 0;
    }
  }

  function releasePanelResources(panels) {
    if (!panels) return;
    for (const p of panels) {
      if (p && p._filterCache) {
        for (const cached of p._filterCache.values()) releaseCanvas(cached);
        p._filterCache.clear();
      }
      if (p && p.rawFrameImage) releaseCanvas(p.rawFrameImage);
    }
  }

  function halftoneCoverage(x, y, cosA, sinA, invCell, amt, edge = 0.10) {
    if (amt <= 0.015) return 0;
    if (amt >= 0.985) return 1;
    const u = (x * cosA + y * sinA) * invCell;
    const v = (-x * sinA + y * cosA) * invCell;
    const fx = u - Math.floor(u) - 0.5;
    const fy = v - Math.floor(v) - 0.5;
    const dist = Math.hypot(fx, fy);
    const rDot = Math.sqrt(amt) * 0.68;
    const diff = rDot - dist;
    if (diff >= edge) return 1;
    if (diff <= -edge) return 0;
    const t = (diff + edge) / (2 * edge);
    return t * t * (3 - 2 * t);
  }

  /**
   * 仅处理 RealHalftone / RisoDuotone / RealVHS，严格保留最多 2 个画风缓存 (LRU)
   */
  function getProcessedPhotoCanvas(panel, styleKind, targetW, targetH) {
    if (!panel.rawFrameImage) return null;
    if (!panel._filterCache) panel._filterCache = new Map();
    const w = Math.max(32, Math.round(targetW));
    const h = Math.max(32, Math.round(targetH));
    const key = `${styleKind}_${w}x${h}`;

    if (panel._filterCache.has(key)) {
      const hit = panel._filterCache.get(key);
      panel._filterCache.delete(key);
      panel._filterCache.set(key, hit);
      return hit;
    }

    // LRU 淘汰：每个 panel 最多保留 2 张离屏滤镜画布
    while (panel._filterCache.size >= 2) {
      const oldestKey = panel._filterCache.keys().next().value;
      const oldCanvas = panel._filterCache.get(oldestKey);
      panel._filterCache.delete(oldestKey);
      releaseCanvas(oldCanvas);
    }

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d', { willReadFrequently: true });

    const sw = panel.rawFrameImage.width;
    const sh = panel.rawFrameImage.height;
    const scale = Math.max(w / sw, h / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    octx.drawImage(panel.rawFrameImage, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);

    const imgData = octx.getImageData(0, 0, w, h);
    const src = new Uint8ClampedArray(imgData.data);
    const out = imgData.data;

    const cell = Math.max(4.6, Math.min(7.8, w / 76));
    const invCellK = 1 / cell;
    const cos45 = Math.SQRT1_2;
    const sin45 = Math.SQRT1_2;

    if (styleKind === 'RealVHS') {
      const shift = Math.max(3, Math.round(w / 90));
      for (let y = 0; y < h; y++) {
        const jitterX = (y % 19 === 0) ? Math.round(BF.seededNoise(y * 1.7) * shift) : 0;
        const scanDark = y % 3 === 0 ? 0.78 : 1.0;
        const snowBand = (y % 47 === 11 || y % 73 === 3) ? 0.16 : 0;
        for (let x = 0; x < w; x++) {
          const idx = (y * w + x) * 4;
          const xR = Math.max(0, Math.min(w - 1, x - shift + jitterX));
          const xG = Math.max(0, Math.min(w - 1, x + jitterX));
          const xB = Math.max(0, Math.min(w - 1, x + shift + jitterX));
          const rIdx = (y * w + xR) * 4;
          const gIdx = (y * w + xG) * 4;
          const bIdx = (y * w + xB) * 4;
          const grain = (((x * 73856093) ^ (y * 19349663)) & 255) / 255;
          const snow = snowBand > 0 && grain > 0.65 ? 95 : (grain - 0.5) * 20;

          out[idx] = Math.max(8, Math.min(255, src[rIdx] * scanDark * 1.08 + snow));
          out[idx + 1] = Math.max(8, Math.min(255, src[gIdx + 1] * scanDark * 0.96 + snow));
          out[idx + 2] = Math.max(8, Math.min(255, src[bIdx + 2] * scanDark * 1.12 + snow));
          out[idx + 3] = 255;
        }
      }
      octx.putImageData(imgData, 0, 0);
      // VHS REC 时间戳叠印
      octx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      octx.fillRect(w - Math.round(w * 0.42), h - Math.round(h * 0.10), Math.round(w * 0.39), Math.round(h * 0.07));
      octx.fillStyle = '#FF3B30';
      octx.beginPath();
      octx.arc(w - Math.round(w * 0.38), h - Math.round(h * 0.065), Math.max(3, w * 0.012), 0, Math.PI * 2);
      octx.fill();
      octx.fillStyle = '#FFFFFF';
      octx.font = `700 ${Math.max(10, Math.round(w * 0.032))}px "Space Mono", monospace`;
      octx.textAlign = 'left';
      octx.textBaseline = 'middle';
      octx.fillText('VHS SP · 1998', w - Math.round(w * 0.35), h - Math.round(h * 0.063));
      panel._filterCache.set(key, off);
      return off;
    }

    if (styleKind === 'RisoDuotone') {
      const invCellB = 1 / (cell * 1.04);
      const invCellR = 1 / (cell * 1.02);
      const cos15 = Math.cos((15 * Math.PI) / 180);
      const sin15 = Math.sin((15 * Math.PI) / 180);
      const cos75 = Math.cos((75 * Math.PI) / 180);
      const sin75 = Math.sin((75 * Math.PI) / 180);
      const shift = Math.max(2, Math.round(w / 220));

      for (let y = 0; y < h; y++) {
        const yR = Math.max(0, y - shift);
        const yB = Math.min(h - 1, y + shift);
        const rowOff = y * w;
        const rowOffR = yR * w;
        const rowOffB = yB * w;

        for (let x = 0; x < w; x++) {
          const idx = (rowOff + x) * 4;
          const xR = Math.min(w - 1, x + shift);
          const xB = Math.max(0, x - shift);
          const idxR = (rowOffR + xR) * 4;
          const idxB = (rowOffB + xB) * 4;

          let lumK = (0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2]) / 255;
          let lumB = (0.299 * src[idxB] + 0.587 * src[idxB + 1] + 0.114 * src[idxB + 2]) / 255;
          let lumR = (0.299 * src[idxR] + 0.587 * src[idxR + 1] + 0.114 * src[idxR + 2]) / 255;

          lumK = Math.max(0, Math.min(1, (lumK - 0.5) * 1.45 + 0.52));
          lumB = Math.max(0, Math.min(1, (lumB - 0.5) * 1.38 + 0.54));
          lumR = Math.max(0, Math.min(1, (lumR - 0.5) * 1.35 + 0.56));

          const inkAmt = lumK < 0.12 ? 1 : Math.max(0, Math.min(1, (0.44 - lumK) / 0.34));
          const blueAmt = Math.max(0, Math.min(1, (0.72 - lumB) / 0.45));
          const redAmt = Math.max(0, Math.min(1, (0.93 - lumR) / 0.46));

          const covK = halftoneCoverage(x, y, cos45, sin45, invCellK, inkAmt, 0.10);
          const covB = halftoneCoverage(x - shift, y + shift, cos15, sin15, invCellB, blueAmt, 0.11);
          const covR = halftoneCoverage(x + shift, y - shift, cos75, sin75, invCellR, redAmt, 0.11);

          const hVal = ((x * 73856093) ^ (y * 19349663)) & 255;
          const tooth = (hVal / 255 - 0.5) * 9;

          let pr = 246 + tooth;
          let pg = 241 + tooth;
          let pb = 231 + tooth;

          pr *= 1 - covB * 0.84;
          pg *= 1 - covB * 0.65;
          pb *= 1 - covB * 0.14;

          pr *= 1 - covR * 0.01;
          pg *= 1 - covR * 0.72;
          pb *= 1 - covR * 0.76;

          const kFade = 1 - covK * 0.92;
          out[idx] = Math.max(12, Math.min(255, pr * kFade));
          out[idx + 1] = Math.max(12, Math.min(255, pg * kFade));
          out[idx + 2] = Math.max(12, Math.min(255, pb * kFade));
          out[idx + 3] = 255;
        }
      }
    } else {
      // RealHalftone
      for (let y = 0; y < h; y++) {
        const rowOff = y * w;
        for (let x = 0; x < w; x++) {
          const idx = (rowOff + x) * 4;
          let lum = (0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2]) / 255;
          lum = Math.max(0, Math.min(1, (lum - 0.5) * 1.48 + 0.52));

          const hVal = ((x * 73856093) ^ (y * 19349663)) & 255;
          const tooth = (hVal / 255 - 0.5) * 6;

          let cov;
          if (lum < 0.13) cov = 1;
          else if (lum > 0.92) cov = 0;
          else cov = halftoneCoverage(x, y, cos45, sin45, invCellK, 1 - lum, 0.095);

          const paperR = 246 + tooth;
          const paperG = 241 + tooth;
          const paperB = 231 + tooth;
          out[idx] = Math.max(14, Math.min(255, paperR + (18 - paperR) * cov));
          out[idx + 1] = Math.max(14, Math.min(255, paperG + (18 - paperG) * cov));
          out[idx + 2] = Math.max(14, Math.min(255, paperB + (18 - paperB) * cov));
          out[idx + 3] = 255;
        }
      }
    }

    octx.putImageData(imgData, 0, 0);
    panel._filterCache.set(key, off);
    return off;
  }

  function createDemoMockCameraFrame(players, calibration, round) {
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 360;
    const ctx = c.getContext('2d');

    const bgGrad = ctx.createLinearGradient(0, 0, 0, 360);
    bgGrad.addColorStop(0, '#1D1B18');
    bgGrad.addColorStop(0.72, '#34302A');
    bgGrad.addColorStop(1, '#1A1815');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 480, 360);

    const horizonY = 296;
    const brickH = 22;
    const brickW = 54;
    ctx.save();
    for (let row = 0; row * brickH < horizonY; row++) {
      const y0 = row * brickH;
      const xOffset = (row % 2) * (brickW * 0.5);
      for (let col = -1; col * brickW < 480 + brickW; col++) {
        const x0 = col * brickW + xOffset;
        const tone = BF.seededNoise(row * 31 + col * 17);
        ctx.fillStyle = tone > 0.2 ? 'rgba(255,255,255,0.06)' : tone < -0.25 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.02)';
        ctx.fillRect(x0 + 2, y0 + 2, brickW - 4, brickH - 4);
      }
    }
    ctx.restore();

    ctx.fillStyle = '#2B2823';
    ctx.fillRect(0, horizonY, 480, 360 - horizonY);
    const spotCone = ctx.createRadialGradient(240, 145, 18, 240, 175, 235);
    spotCone.addColorStop(0, 'rgba(255, 252, 242, 0.94)');
    spotCone.addColorStop(0.45, 'rgba(232, 224, 210, 0.64)');
    spotCone.addColorStop(1, 'rgba(18, 18, 18, 0)');
    ctx.fillStyle = spotCone;
    ctx.fillRect(0, 0, 480, 360);

    for (const p of players) {
      BF.drawRisoStreetCharacter(ctx, p, { x: 12, y: 8, w: 456, h: 344 }, calibration, {
        jitter: 0.7,
        seed: 7,
        expression: round.kind === 'Freestyle' ? 'freestyle' : 'high',
        showAccessory: true,
      });
    }

    ctx.fillStyle = 'rgba(18, 18, 18, 0.85)';
    ctx.fillRect(156, 330, 168, 22);
    ctx.fillStyle = '#FFE600';
    ctx.font = 'bold 11px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('REC ● DEMO DARKROOM', 240, 341);
    return c;
  }

  function pickPanelSfx(panel) {
    if (panel.status === 'OutOfFrameGag') return '404?!';
    const score = BF.getPanelScore(panel);
    if (panel.round.kind === 'Freestyle') {
      return BF.FREESTYLE_BOXES[panel.round.freestyleBoxId]?.sfx || (score >= 75 ? 'BOOM!!' : 'WILD!');
    }
    if (score >= 86) return BF.POSE_LIBRARY[panel.round.targetPoseId].sfx;
    if (score < 55) return 'WHOOPS!';
    return 'NICE!';
  }

  function drawWrappedCaption(ctx, text, cx, cy, maxW, maxH, baseFontPx) {
    ctx.font = `800 ${baseFontPx}px "Noto Sans SC", sans-serif`;
    if (ctx.measureText(text).width <= maxW) {
      ctx.fillText(text, cx, cy);
      return;
    }
    const chars = Array.from(text);
    let bestSplit = Math.ceil(chars.length / 2);
    for (let i = Math.floor(chars.length * 0.4); i <= Math.ceil(chars.length * 0.65); i++) {
      if ('，。！？：；、 '.includes(chars[i - 1])) {
        bestSplit = i;
        break;
      }
    }
    const line1 = chars.slice(0, bestSplit).join('');
    const line2 = chars.slice(bestSplit).join('');
    const smaller = Math.max(10, Math.round(baseFontPx * 0.85));
    ctx.font = `800 ${smaller}px "Noto Sans SC", sans-serif`;
    const lineGap = Math.min(maxH * 0.34, smaller * 1.18);
    ctx.fillText(line1, cx, cy - lineGap * 0.5, maxW);
    ctx.fillText(line2, cx, cy + lineGap * 0.5, maxW);
  }

  function drawPanelCharacterByStyle(ctx, panel, drawRect, calibration, expr, renderStyle, jitterSeed, panelIdx) {
    if (renderStyle === 'CyberNeon') {
      // 赛博霓虹：双色 RGB 故障描边 + 亮白主体
      for (const p of panel.players) {
        BF.drawRisoStreetCharacter(ctx, p, { ...drawRect, x: drawRect.x - 4, y: drawRect.y }, calibration, {
          jitter: 1.5, seed: jitterSeed + panelIdx, alpha: 0.55, isGhostTrail: true, accentOverride: BF.COLORS.cyberCyan, showAccessory: false,
        });
        BF.drawRisoStreetCharacter(ctx, p, { ...drawRect, x: drawRect.x + 4, y: drawRect.y }, calibration, {
          jitter: 1.5, seed: jitterSeed + panelIdx + 9, alpha: 0.55, isGhostTrail: true, accentOverride: BF.COLORS.cyberPink, showAccessory: false,
        });
        BF.drawRisoStreetCharacter(ctx, p, drawRect, calibration, {
          jitter: 1.7,
          seed: jitterSeed * 31 + panelIdx * 17 + (p.identity.slot === 'P2' ? 99 : 0),
          expression: expr,
          showAccessory: true,
          strokeColor: BF.COLORS.cyberCyan,
          accentOverride: BF.COLORS.cyberPink,
        });
      }
      return;
    }

    if (renderStyle === 'PixelArcade') {
      // 8-Bit 像素街机：低分辨率绘制 + 锐利像素放大
      const pxW = Math.max(72, Math.round(drawRect.w / 4));
      const pxH = Math.max(60, Math.round(drawRect.h / 4));
      const low = document.createElement('canvas');
      low.width = pxW;
      low.height = pxH;
      const lctx = low.getContext('2d');
      for (const p of panel.players) {
        BF.drawRisoStreetCharacter(lctx, p, { x: 0, y: 0, w: pxW, h: pxH }, calibration, {
          jitter: 0.4,
          seed: jitterSeed * 31 + panelIdx * 17,
          expression: expr,
          showAccessory: true,
        });
      }
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(low, drawRect.x, drawRect.y, drawRect.w, drawRect.h);
      ctx.restore();
      releaseCanvas(low);
      return;
    }

    if (renderStyle === 'GraffitiWall') {
      for (const p of panel.players) {
        BF.drawRisoStreetCharacter(ctx, p, drawRect, calibration, {
          jitter: 2.3,
          seed: jitterSeed * 31 + panelIdx * 17 + (p.identity.slot === 'P2' ? 99 : 0),
          expression: expr,
          showAccessory: true,
          accentOverride: p.identity.slot === 'P2' ? BF.COLORS.sprayOrange : BF.COLORS.sprayGreen,
          hoodieFill: p.identity.slot === 'P2' ? '#FFE8CC' : '#E8FFE8',
        });
      }
      return;
    }

    for (const p of panel.players) {
      BF.drawRisoStreetCharacter(ctx, p, drawRect, calibration, {
        jitter: 1.85,
        seed: jitterSeed * 31 + panelIdx * 17 + (p.identity.slot === 'P2' ? 99 : 0),
        expression: expr,
        showAccessory: true,
      });
    }
  }

  function drawComicPanel(ctx, panel, panelIdx, rect, options) {
    const { x, y, w, h } = rect;
    const {
      renderStyle,
      calibration,
      caption,
      jitterSeed = 1,
      compact = false,
      photoScale = 1,
      isFlipbook = false,
      boilSubFrame = 0,
      hideOverlayChrome = false,
    } = options;
    const scoreVal = BF.getPanelScore(panel);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const isPhotoStyle = renderStyle === 'RealHalftone' || renderStyle === 'RisoDuotone' || renderStyle === 'RealVHS';
    const usePhoto = isPhotoStyle && panel.status === 'Captured' && panel.rawFrameImage;

    // 1. 背景层
    if (usePhoto) {
      const processed = getProcessedPhotoCanvas(
        panel,
        renderStyle,
        Math.round(w * photoScale),
        Math.round(h * photoScale)
      );
      if (processed) {
        if (isFlipbook) {
          const shiftX = BF.seededNoise(jitterSeed * 7 + boilSubFrame * 19 + 1) * 2.2;
          const shiftY = BF.seededNoise(jitterSeed * 11 + boilSubFrame * 23 + 2) * 1.8;
          ctx.fillStyle = BF.COLORS.paper;
          ctx.fillRect(x, y, w, h);
          ctx.drawImage(processed, x + shiftX, y + shiftY, w, h);
          if (renderStyle === 'RisoDuotone') {
            ctx.save();
            ctx.globalAlpha = 0.14;
            ctx.drawImage(processed, x - shiftX * 1.5, y - shiftY * 1.5, w, h);
            ctx.restore();
          }
        } else {
          ctx.drawImage(processed, x, y, w, h);
        }
      }
    } else if (renderStyle === 'CyberNeon') {
      ctx.fillStyle = BF.COLORS.cyberBg;
      ctx.fillRect(x, y, w, h);
      // 霓虹扫描线与中心放射光
      const g = ctx.createRadialGradient(x + w * 0.5, y + h * 0.45, 10, x + w * 0.5, y + h * 0.45, w * 0.6);
      g.addColorStop(0, 'rgba(255, 42, 133, 0.28)');
      g.addColorStop(1, 'rgba(0, 245, 212, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(0, 245, 212, 0.10)';
      for (let sy = y; sy < y + h; sy += 6) ctx.fillRect(x, sy, w, 2);
    } else if (renderStyle === 'PixelArcade') {
      ctx.fillStyle = '#1C2541';
      ctx.fillRect(x, y, w, h);
      const sq = Math.max(18, Math.round(w / 14));
      for (let py = y; py < y + h; py += sq) {
        for (let px = x; px < x + w; px += sq) {
          if (((Math.floor(px / sq) + Math.floor(py / sq)) % 2) === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.04)';
            ctx.fillRect(px, py, sq, sq);
          }
        }
      }
      // 像素街机顶部 KO 血条槽
      ctx.fillStyle = BF.COLORS.yellow;
      ctx.fillRect(x + w * 0.08, y + h * 0.16, w * 0.36, Math.max(8, h * 0.025));
      ctx.fillStyle = BF.COLORS.red;
      ctx.fillRect(x + w * 0.56, y + h * 0.16, w * 0.36 * (scoreVal / 100), Math.max(8, h * 0.025));
    } else if (renderStyle === 'GraffitiWall') {
      ctx.fillStyle = '#D5D2CA';
      ctx.fillRect(x, y, w, h);
      // 水泥颗粒与涂鸦飞溅点
      for (let i = 0; i < 42; i++) {
        const sx = x + ((BF.seededNoise(i * 19 + panelIdx) + 1) * 0.5) * w;
        const sy = y + ((BF.seededNoise(i * 37 + jitterSeed) + 1) * 0.5) * h;
        const sr = 2 + Math.abs(BF.seededNoise(i * 53)) * 10;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(57, 255, 20, 0.25)' : i % 3 === 1 ? 'rgba(255, 107, 0, 0.24)' : 'rgba(18, 18, 18, 0.08)';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const isAcid = renderStyle === 'AcidZine';
      ctx.fillStyle = isAcid ? BF.COLORS.yellow : BF.COLORS.paper;
      ctx.fillRect(x, y, w, h);

      ctx.fillStyle = isAcid ? 'rgba(255, 59, 48, 0.22)' : 'rgba(18, 18, 18, 0.055)';
      const dotStep = compact ? 12 : 16;
      const dotR = isAcid ? 2.1 : 1.3;
      for (let py = y + 8; py < y + h; py += dotStep) {
        const rowShift = isAcid && ((Math.floor(py / dotStep)) % 2 === 1) ? dotStep * 0.5 : 0;
        for (let px = x + 8 + rowShift; px < x + w; px += dotStep) {
          ctx.beginPath();
          ctx.arc(px, py, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (isAcid || scoreVal >= 74 || panel.round.kind === 'Freestyle') {
        ctx.strokeStyle = isAcid
          ? 'rgba(29, 78, 216, 0.22)'
          : panel.round.kind === 'Freestyle'
            ? 'rgba(255, 59, 48, 0.22)'
            : 'rgba(29, 78, 216, 0.14)';
        ctx.lineWidth = isAcid ? 2.2 : 1.8;
        const cx = x + w * 0.5;
        const cy = y + h * 0.44;
        for (let a = 0; a < 30; a++) {
          const ang = (a / 30) * Math.PI * 2 + jitterSeed * 0.025;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * w * 0.33, cy + Math.sin(ang) * h * 0.33);
          ctx.lineTo(cx + Math.cos(ang) * w * 0.78, cy + Math.sin(ang) * h * 0.78);
          ctx.stroke();
        }
      }
    }

    // 2. 主体小人（或 OutOfFrameGag）
    const capH = caption ? Math.round(h * 0.165) : 0;
    if (panel.status === 'OutOfFrameGag') {
      ctx.strokeStyle = renderStyle === 'CyberNeon' ? BF.COLORS.cyberCyan : BF.COLORS.ink;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.43, w * 0.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = BF.COLORS.red;
      ctx.font = `900 ${Math.round(w * 0.12)}px "Anton", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?!', x + w * 0.5, y + h * 0.42);
      ctx.fillStyle = renderStyle === 'CyberNeon' || renderStyle === 'PixelArcade' ? '#FFFFFF' : BF.COLORS.ink;
      ctx.font = `900 ${Math.round(w * 0.058)}px "Noto Sans SC", sans-serif`;
      ctx.fillText('瞬移出画了！', x + w * 0.5, y + h * 0.62);
    } else if (!usePhoto) {
      const expr =
        panel.round.kind === 'Freestyle'
          ? 'freestyle'
          : scoreVal >= 76
            ? 'high'
            : scoreVal < 55
              ? 'low'
              : 'normal';
      const drawRect = { x: x + w * 0.03, y: y + h * 0.07, w: w * 0.94, h: h * 0.74 };
      drawPanelCharacterByStyle(ctx, panel, drawRect, calibration, expr, renderStyle, jitterSeed, panelIdx);
    }

    if (!hideOverlayChrome) {
      // 2.5 漫画拟声词贴纸
      const sfxText = pickPanelSfx(panel);
      ctx.save();
      ctx.translate(x + w * 0.16, y + h - capH - h * 0.09);
      ctx.rotate(-0.11);
      const sfxSize = Math.max(12, Math.round(w * 0.048));
      ctx.font = `900 ${sfxSize}px "Anton", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(3, sfxSize * 0.22);
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.strokeText(sfxText, 0, 0);
      ctx.fillStyle = panel.round.kind === 'Freestyle' ? BF.COLORS.yellow : (scoreVal >= 80 ? BF.COLORS.mint : '#FFFFFF');
      ctx.fillText(sfxText, 0, 0);
      ctx.restore();

      // 3. 左上角分镜编号 + 得分标签
      const badgeText =
        panel.status === 'OutOfFrameGag'
          ? `#0${panelIdx + 1} 瞬移`
          : panel.score?.duoDropped
            ? `#0${panelIdx + 1} 掉线 ${scoreVal}%`
            : panel.round.kind === 'Freestyle'
              ? `#04 盲盒 ${scoreVal}`
              : panel.score?.kind === 'DuoExclusive'
                ? `#0${panelIdx + 1} 合拍技 ${scoreVal}%`
                : panel.score?.kind === 'DuoStandard'
                  ? `#0${panelIdx + 1} 合拍 ${scoreVal}%`
                  : `#0${panelIdx + 1} 还原 ${scoreVal}%`;

      ctx.font = `900 ${Math.max(10.5, Math.round(w * 0.036))}px "Space Mono", "Noto Sans SC", sans-serif`;
      const tw = ctx.measureText(badgeText).width + 16;
      const th = Math.max(22, Math.round(w * 0.068));
      ctx.fillStyle = BF.COLORS.ink;
      ctx.fillRect(x + 10, y + 10, tw, th);
      ctx.fillStyle = panel.score?.duoDropped ? BF.COLORS.red : BF.COLORS.yellow;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, x + 18, y + 10 + th * 0.52);

      // 4. 右上角「领舞示范」迷你贴纸框或盲盒红印章
      if (panel.round.kind === 'Standard') {
        const tpl = BF.POSE_LIBRARY[panel.round.targetPoseId];
        const boxSize = Math.round(w * 0.22);
        const rx = x + w - boxSize - 10;
        const ry = y + 10;
        ctx.fillStyle = 'rgba(246, 241, 231, 0.96)';
        ctx.fillRect(rx, ry, boxSize, boxSize);
        ctx.strokeStyle = BF.COLORS.ink;
        ctx.lineWidth = 2;
        ctx.strokeRect(rx, ry, boxSize, boxSize);

        BF.drawReferenceSilhouette(ctx, tpl, { x: rx + 6, y: ry + 4, w: boxSize - 12, h: boxSize - 18 }, {
          color: BF.COLORS.ink,
          lineWidth: Math.max(1.8, boxSize * 0.045),
        });
        ctx.fillStyle = BF.COLORS.ink;
        ctx.font = `800 ${Math.max(9, Math.round(boxSize * 0.145))}px "Noto Sans SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('示范', rx + boxSize * 0.5, ry + boxSize - 2);
      } else {
        const box = BF.FREESTYLE_BOXES[panel.round.freestyleBoxId || 'FB1'];
        ctx.save();
        ctx.translate(x + w - w * 0.21, y + h * 0.12);
        ctx.rotate(0.13);
        const sw = w * 0.36;
        const sh = w * 0.095;
        ctx.fillStyle = 'rgba(246, 241, 231, 0.95)';
        ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
        ctx.strokeStyle = BF.COLORS.red;
        ctx.lineWidth = 3;
        ctx.strokeRect(-sw / 2, -sh / 2, sw, sh);
        ctx.fillStyle = BF.COLORS.red;
        ctx.font = `900 ${Math.round(w * 0.036)}px "Space Mono", "Noto Sans SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(box?.shortName || 'FREESTYLE!', 0, 1, sw - 8);
        ctx.restore();
      }
    }

    // 5. 底部吐槽旁白栏
    if (caption) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y + h - capH, w, capH);
      ctx.fillStyle = 'rgba(234, 226, 211, 0.5)';
      ctx.fillRect(x, y + h - capH, w, 4);
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x, y + h - capH);
      ctx.lineTo(x + w, y + h - capH);
      ctx.stroke();

      ctx.fillStyle = BF.COLORS.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawWrappedCaption(ctx, caption, x + w * 0.5, y + h - capH * 0.5, w - 20, capH, Math.max(11, Math.round(w * 0.038)));
    }

    ctx.restore();
    ctx.strokeStyle = BF.COLORS.ink;
    ctx.lineWidth = compact ? 3 : 4;
    ctx.strokeRect(x, y, w, h);
  }

  function drawRegistrationBullseye(ctx, cx, cy, r = 7) {
    ctx.save();
    ctx.strokeStyle = BF.COLORS.ink;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
    ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
    ctx.stroke();
    ctx.restore();
  }

  function drawGhostStamp(ctx, cx, cy, ghostInfo) {
    if (!ghostInfo || !Number.isFinite(ghostInfo.targetScore)) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.08);
    const label = ghostInfo.beatKing
      ? 'BEAT THE KING! 👑'
      : `差 ${Math.max(1, ghostInfo.targetScore - ghostInfo.playerAvg)}% 踢馆失败`;
    ctx.font = '900 14px "Space Mono", "Noto Sans SC", sans-serif';
    const tw = ctx.measureText(label).width + 20;
    const th = 28;
    ctx.fillStyle = ghostInfo.beatKing ? BF.COLORS.red : BF.COLORS.ink;
    ctx.fillRect(-tw / 2, -th / 2, tw, th);
    ctx.strokeStyle = BF.COLORS.ink;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-tw / 2, -th / 2, tw, th);
    ctx.fillStyle = ghostInfo.beatKing ? '#FFFFFF' : BF.COLORS.yellow;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);
    ctx.restore();
  }

  function renderThermalReceipt(canvas, resultState, jitterSeed = 3) {
    const ctx = canvas.getContext('2d');
    const dpr = 2;
    const width = 440;
    const pad = 22;
    const gap = 14;
    const panelW = width - pad * 2;
    const panelH = 304;
    const zigH = 14;
    const headerH = 128;
    const footerH = 216;
    const height = zigH * 2 + headerH + panelH * 4 + gap * 3 + footerH;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#FBF9F4';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(18, 18, 18, 0.025)';
    for (let y = 0; y < height; y += 6) ctx.fillRect(0, y, width, 1);

    ctx.fillStyle = '#181818';
    const toothW = 14;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= width; x += toothW) ctx.lineTo(x + toothW * 0.5, zigH);
    ctx.lineTo(width, 0);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += toothW) ctx.lineTo(x + toothW * 0.5, height - zigH);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = BF.COLORS.ink;
    let curY = zigH + 28;
    ctx.font = '900 22px "Anton", Impact, sans-serif';
    ctx.fillText('BEATFREEZE GROOVE RECEIPT', width * 0.5, curY);

    curY += 22;
    ctx.font = '800 13px "Noto Sans SC", sans-serif';
    const modeLabel = resultState.mode.kind === 'Duo' ? '双人合拍' : '单人闯关';
    const titleLabel = `${resultState.captionSet.coverTitle} · ${resultState.captionSet.badgeTitle || ''}`;
    ctx.fillText(titleLabel, width * 0.5, curY, width - pad * 2);

    curY += 22;
    const stampText = `${modeLabel} · ${resultState.groove.toUpperCase()} · ${resultState.bpm} BPM`;
    ctx.font = '700 11.5px "Space Mono", "Noto Sans SC", sans-serif';
    const stampW = ctx.measureText(stampText).width + 20;
    ctx.fillStyle = BF.COLORS.yellow;
    ctx.fillRect(width * 0.5 - stampW * 0.5, curY - 11, stampW, 22);
    ctx.strokeStyle = BF.COLORS.ink;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(width * 0.5 - stampW * 0.5, curY - 11, stampW, 22);
    ctx.fillStyle = BF.COLORS.ink;
    ctx.fillText(stampText, width * 0.5, curY + 0.5);

    curY += 22;
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    ctx.font = '700 10.5px "Space Mono", monospace';
    ctx.fillStyle = '#524E46';
    ctx.fillText(`LOCAL ENGINE · TIME ${nowStr} · NO CLOUD UPLOAD`, width * 0.5, curY);

    curY += 16;
    ctx.strokeStyle = BF.COLORS.ink;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(pad, curY); ctx.lineTo(width - pad, curY); ctx.stroke();
    ctx.setLineDash([]);

    let py = zigH + headerH;
    resultState.panels.forEach((panel, idx) => {
      drawComicPanel(ctx, panel, idx, { x: pad, y: py, w: panelW, h: panelH }, {
        renderStyle: resultState.renderStyle.kind,
        calibration: resultState.calibration,
        caption: resultState.captionSet.panelCaptions[idx],
        jitterSeed,
        compact: true,
        photoScale: dpr,
      });
      py += panelH + gap;
    });

    let fy = py + 10;
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = BF.COLORS.ink;
    ctx.beginPath(); ctx.moveTo(pad + 18, fy); ctx.lineTo(width - pad, fy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = BF.COLORS.ink;
    ctx.font = '700 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('✂', pad, fy + 1);

    fy += 24;
    ctx.font = '700 13px "Space Mono", "Noto Sans SC", monospace';
    const scores = resultState.panels.map((p) => BF.getPanelScore(p));
    resultState.panels.forEach((p, i) => {
      const label = p.round.kind === 'Freestyle'
        ? `04. ${BF.FREESTYLE_BOXES[p.round.freestyleBoxId]?.name || 'FREESTYLE!'}`
        : `0${i + 1}. ${BF.POSE_LIBRARY[p.round.targetPoseId].name}`;
      ctx.textAlign = 'left';
      ctx.fillText(label, pad, fy);
      ctx.textAlign = 'right';
      ctx.fillText(p.status === 'OutOfFrameGag' ? 'MISS (0 PTS)' : `${scores[i]} PTS`, width - pad, fy);
      fy += 21;
    });

    fy += 8;
    ctx.fillStyle = BF.COLORS.ink;
    ctx.fillRect(pad, fy - 11, width - pad * 2, 2);
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / 4);
    ctx.font = '900 16px "Space Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TOTAL GROOVE AVG', pad, fy + 10);
    ctx.textAlign = 'right';
    ctx.fillText(`${avg}%`, width - pad, fy + 10);

    if (resultState.ghostInfo) {
      drawGhostStamp(ctx, width * 0.5, fy + 34, resultState.ghostInfo);
      fy += 24;
    }

    fy += 34;
    let bx = pad + 18;
    const barW = width - (pad + 18) * 2;
    const hashStr = resultState.shareSeed.rawHash;
    for (let i = 0; i < 48; i++) {
      const ch = hashStr.charCodeAt(i % hashStr.length) + i * 17;
      const thick = (ch % 3) + 1.5;
      if (i % 2 === 0 && bx + thick < pad + 18 + barW) ctx.fillRect(bx, fy, thick, 32);
      bx += thick + 2.5;
    }
    ctx.textAlign = 'center';
    ctx.font = '700 12.5px "Space Mono", monospace';
    ctx.fillText(`CHALLENGE SEED: ${hashStr}`, width * 0.5, fy + 46);
    ctx.font = '700 10.5px "Space Mono", monospace';
    ctx.fillStyle = '#555555';
    ctx.fillText('PAID IN GROOVE · ZERO UPLOAD · NO REFUNDS', width * 0.5, fy + 64);

    ctx.restore();
  }

  /**
   * 1:1 复古说唱专辑封套 (MixtapeCover, 1080×1080)
   */
  function renderMixtapeCover(canvas, resultState, jitterSeed = 3) {
    const size = 1080;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#181818';
    ctx.fillRect(0, 0, size, size);

    // 胶套边缘高光做旧框
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, size - 36, size - 36);

    // 找出本局最高分拍作为封面主 C 位（优先非 OutOfFrameGag）
    let bestIdx = 3;
    let bestScore = -1;
    resultState.panels.forEach((p, idx) => {
      const sc = BF.getPanelScore(p);
      if (p.status === 'Captured' && sc >= bestScore) {
        bestScore = sc;
        bestIdx = idx;
      }
    });

    // 顶部专辑报头
    ctx.fillStyle = BF.COLORS.yellow;
    ctx.font = '900 44px "Anton", "Noto Sans SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(resultState.captionSet.coverTitle, 44, 36, size - 280);

    ctx.fillStyle = BF.COLORS.red;
    ctx.font = '900 20px "Space Mono", "Noto Sans SC", sans-serif';
    ctx.fillText(`VOL.04 // ${resultState.captionSet.badgeTitle || 'CYPHER MIXTAPE'}`, 46, 94);

    // 右上角 BPM 圆标
    ctx.save();
    ctx.fillStyle = BF.COLORS.mint;
    ctx.beginPath();
    ctx.arc(size - 96, 86, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = BF.COLORS.ink;
    ctx.font = '900 20px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${resultState.bpm}`, size - 96, 78);
    ctx.font = '700 12px "Space Mono", monospace';
    ctx.fillText('BPM', size - 96, 98);
    ctx.restore();

    // 中央大 C 位封面画框
    const heroRect = { x: 44, y: 142, w: size - 88, h: 630 };
    drawComicPanel(ctx, resultState.panels[bestIdx], bestIdx, heroRect, {
      renderStyle: resultState.renderStyle.kind,
      calibration: resultState.calibration,
      caption: resultState.captionSet.panelCaptions[bestIdx],
      jitterSeed,
      photoScale: 1.5,
    });

    // 底部 4 格胶片缩略预览条
    const thumbGap = 16;
    const thumbW = (size - 88 - thumbGap * 3) / 4;
    const thumbY = 794;
    const thumbH = 188;
    resultState.panels.forEach((p, i) => {
      drawComicPanel(ctx, p, i, { x: 44 + i * (thumbW + thumbGap), y: thumbY, w: thumbW, h: thumbH }, {
        renderStyle: resultState.renderStyle.kind,
        calibration: resultState.calibration,
        caption: null,
        jitterSeed: jitterSeed + i * 5,
        compact: true,
        hideOverlayChrome: i !== bestIdx,
      });
    });

    // 右下角经典 Parental Advisory 黑白警示贴纸（置于旁白栏上方，绝不遮挡字幕）
    const advW = 200;
    const advH = 74;
    const advX = size - advW - 58;
    const advY = heroRect.y + heroRect.h - Math.round(heroRect.h * 0.165) - advH - 14;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(advX, advY, advW, advH);
    ctx.strokeStyle = BF.COLORS.ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(advX, advY, advW, advH);
    ctx.fillStyle = BF.COLORS.ink;
    ctx.fillRect(advX + 8, advY + 8, advW - 16, 26);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 14px "Anton", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PARENTAL ADVISORY', advX + advW * 0.5, advY + 21);
    ctx.fillStyle = BF.COLORS.ink;
    ctx.font = '900 16px "Space Mono", sans-serif';
    ctx.fillText('GROOVE EXPLICIT', advX + advW * 0.5, advY + 53);

    // 左下角种子 & 踢馆印章
    ctx.textAlign = 'left';
    ctx.fillStyle = '#D1D5DB';
    ctx.font = '700 15px "Space Mono", monospace';
    ctx.fillText(`SEED ${resultState.shareSeed.rawHash} · ${resultState.groove.toUpperCase()}`, 44, size - 44);
    if (resultState.ghostInfo) {
      drawGhostStamp(ctx, size - 210, size - 44, resultState.ghostInfo);
    }
  }

  /**
   * 35mm 胶片印样底片 (FilmContact, 960×1280)
   */
  function renderFilmContactSheet(canvas, resultState, jitterSeed = 3) {
    const w = 960;
    const h = 1280;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#141414';
    ctx.fillRect(0, 0, w, h);

    // 胶片齿孔（左右两侧与每行之间）
    const drawSprockets = (sy, rowH) => {
      ctx.fillStyle = '#EAE2D3';
      for (let y = sy + 14; y < sy + rowH - 14; y += 34) {
        BF.drawRoundedRectPath(ctx, 14, y, 16, 22, 3);
        ctx.fill();
        BF.drawRoundedRectPath(ctx, w - 30, y, 16, 22, 3);
        ctx.fill();
      }
    };
    drawSprockets(90, h - 180);

    // 胶片橙色边码文字
    ctx.fillStyle = '#FF7B00';
    ctx.font = '700 15px "Space Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`KODAK GROOVE 400 // BEATFREEZE // ${resultState.bpm} BPM`, 52, 46);
    ctx.textAlign = 'right';
    ctx.fillText(`FRAME 01-04 · ${resultState.shareSeed.rawHash}`, w - 52, 46);

    const padX = 54;
    const gap = 22;
    const cellW = (w - padX * 2 - gap) / 2;
    const cellH = 446;
    const startY = 88;

    resultState.panels.forEach((panel, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const px = padX + col * (cellW + gap);
      const py = startY + row * (cellH + 46);

      // 底片帧号边码
      ctx.fillStyle = '#FF7B00';
      ctx.font = '700 13px "Space Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`► ${idx + 1}A`, px, py - 14);

      drawComicPanel(ctx, panel, idx, { x: px, y: py, w: cellW, h: cellH }, {
        renderStyle: resultState.renderStyle.kind,
        calibration: resultState.calibration,
        caption: resultState.captionSet.panelCaptions[idx],
        jitterSeed,
      });

      // 高分暗房红油笔圈画标记
      const sc = BF.getPanelScore(panel);
      if (sc >= 82) {
        ctx.save();
        ctx.strokeStyle = BF.COLORS.red;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.ellipse(px + cellW * 0.5, py + cellH * 0.45, cellW * 0.44, cellH * 0.36, -0.06, 0, Math.PI * 1.92);
        ctx.stroke();
        ctx.restore();
      }
    });

    // 底部手写马克笔批注区
    const footY = h - 134;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 28px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${resultState.captionSet.coverTitle} · [${resultState.captionSet.badgeTitle || '街头认证'}]`, padX, footY);

    ctx.fillStyle = BF.COLORS.yellow;
    ctx.font = '700 15px "Space Mono", "Noto Sans SC", sans-serif';
    const avg = Math.round(resultState.panels.reduce((a, p) => a + BF.getPanelScore(p), 0) / 4);
    ctx.fillText(`AVG SCORE: ${avg}% // GROOVE: ${resultState.groove.toUpperCase()} // ZERO UPLOAD`, padX, footY + 42);

    if (resultState.ghostInfo) {
      drawGhostStamp(ctx, w - 180, footY + 26, resultState.ghostInfo);
    }
  }

  function renderFullComicSheet(canvas, resultState, layout = 'Grid2x2', jitterSeed = 3) {
    if (layout === 'Receipt80mm') {
      renderThermalReceipt(canvas, resultState, jitterSeed);
      return;
    }
    if (layout === 'MixtapeCover') {
      renderMixtapeCover(canvas, resultState, jitterSeed);
      return;
    }
    if (layout === 'FilmContact') {
      renderFilmContactSheet(canvas, resultState, jitterSeed);
      return;
    }

    const ctx = canvas.getContext('2d');
    const isGrid = layout === 'Grid2x2';
    const pad = 32;
    const gap = 18;
    const headerH = 122;
    const footerH = 70;

    let width, height, panelW, panelH;
    if (isGrid) {
      panelW = 460;
      panelH = 440;
      width = pad * 2 + panelW * 2 + gap;
      height = headerH + panelH * 2 + gap + footerH + pad;
    } else {
      panelW = 620;
      panelH = 510;
      width = pad * 2 + panelW;
      height = headerH + panelH * 4 + gap * 3 + footerH + pad;
    }

    canvas.width = width;
    canvas.height = height;

    ctx.fillStyle = BF.COLORS.paper;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = BF.COLORS.ink;
    ctx.lineWidth = 1.6;
    const cm = 14;
    [
      [cm, cm, 1, 1], [width - cm, cm, -1, 1], [cm, height - cm, 1, -1], [width - cm, height - cm, -1, -1],
    ].forEach(([cx, cy, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * 10);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * 10, cy);
      ctx.stroke();
    });
    drawRegistrationBullseye(ctx, width * 0.5, 13, 5.5);
    drawRegistrationBullseye(ctx, width * 0.5, height - 13, 5.5);

    ctx.fillStyle = BF.COLORS.ink;
    ctx.fillRect(pad, 24, width - pad * 2, 4);
    ctx.fillRect(pad, 31, width - pad * 2, 1.5);

    const swatches = [BF.COLORS.ink, BF.COLORS.red, BF.COLORS.blue, BF.COLORS.yellow];
    swatches.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(width - pad - (4 - i) * 14, 15, 11, 7);
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.lineWidth = 1;
      ctx.strokeRect(width - pad - (4 - i) * 14, 15, 11, 7);
    });

    const modeDesc = resultState.mode.kind === 'Duo' ? '双人合拍版' : '单人闯关版';
    const metaText = `BEATFREEZE ZINE · ${modeDesc} · ${resultState.groove.toUpperCase()} · ${resultState.bpm} BPM`;
    const metaFontPx = isGrid ? 14 : 12;
    ctx.font = `800 ${metaFontPx}px "Space Mono", "Noto Sans SC", sans-serif`;
    const metaW = ctx.measureText(metaText).width;

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = BF.COLORS.red;
    ctx.fillText(metaText, width - pad, 65);

    ctx.textAlign = 'left';
    ctx.font = `900 ${isGrid ? 32 : 27}px "Noto Sans SC", sans-serif`;
    ctx.fillStyle = BF.COLORS.ink;
    const maxTitleW = Math.max(120, width - pad * 2 - metaW - 20);
    ctx.fillText(resultState.captionSet.coverTitle, pad, 65, maxTitleW);

    ctx.fillStyle = BF.COLORS.ink;
    ctx.fillRect(pad, 96, width - pad * 2, 3);

    resultState.panels.forEach((panel, idx) => {
      const px = isGrid ? pad + (idx % 2) * (panelW + gap) : pad;
      const py = isGrid ? headerH + Math.floor(idx / 2) * (panelH + gap) : headerH + idx * (panelH + gap);
      drawComicPanel(ctx, panel, idx, { x: px, y: py, w: panelW, h: panelH }, {
        renderStyle: resultState.renderStyle.kind,
        calibration: resultState.calibration,
        caption: resultState.captionSet.panelCaptions[idx],
        jitterSeed,
      });
    });

    const ruleY = height - footerH + 4;
    ctx.save();
    ctx.strokeStyle = 'rgba(18, 18, 18, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(pad, ruleY);
    ctx.lineTo(width - pad, ruleY);
    ctx.stroke();
    ctx.restore();

    const footY = height - footerH + 34;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '800 15px "Space Mono", "Noto Sans SC", sans-serif';
    ctx.fillStyle = BF.COLORS.ink;
    ctx.fillText(`不服来跳同款 ▶ ${resultState.shareSeed.rawHash}`, pad, footY);

    if (resultState.ghostInfo) {
      drawGhostStamp(ctx, width - pad - 110, footY - 4, resultState.ghostInfo);
    } else {
      ctx.textAlign = 'right';
      ctx.font = '700 13px "Space Mono", "Noto Sans SC", sans-serif';
      ctx.fillStyle = '#555555';
      const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      ctx.fillText(`ISSUE #04 · ${nowStr} · 100% 本地生成`, width - pad, footY);
    }
  }

  function renderFlipbookFrame(canvas, resultState, panelIdx, boilSubFrame) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = BF.COLORS.paper;
    ctx.fillRect(0, 0, w, h);

    const spineGrad = ctx.createLinearGradient(0, 0, 28, 0);
    spineGrad.addColorStop(0, 'rgba(18,18,18,0.18)');
    spineGrad.addColorStop(1, 'rgba(18,18,18,0)');
    ctx.fillStyle = spineGrad;
    ctx.fillRect(0, 0, 28, h);

    drawComicPanel(ctx, resultState.panels[panelIdx], panelIdx, { x: 18, y: 14, w: w - 30, h: h - 30 }, {
      renderStyle: resultState.renderStyle.kind,
      calibration: resultState.calibration,
      caption: resultState.captionSet.panelCaptions[panelIdx],
      jitterSeed: panelIdx * 10 + boilSubFrame * 3 + 1,
      compact: true,
      isFlipbook: true,
      boilSubFrame,
    });

    [h * 0.28, h * 0.72].forEach((cy) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = BF.COLORS.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(9, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = BF.COLORS.ink;
    ctx.font = '900 11px "Space Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`FLIPBOOK PAGE 0${panelIdx + 1}/04`, w - 16, h - 4);
  }

  /**
   * 2×2 全格同步沸腾海报 GIF 渲染帧（540×574）
   */
  function renderAliveGridGifFrame(canvas, resultState, boilSubFrame) {
    const full = document.createElement('canvas');
    renderFullComicSheet(full, resultState, 'Grid2x2', 1 + boilSubFrame * 13);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(full, 0, 0, canvas.width, canvas.height);
    releaseCanvas(full);
  }

  class ComicGifEncoder {
    constructor(width, height, delayCs = 16) {
      this.width = width;
      this.height = height;
      this.delayCs = delayCs;
      // 32 色扩展调色板（兼顾孔版印刷 + 赛博霓虹 + 涂鸦喷漆）
      this.palette = [
        [246, 241, 231], // 0: 纸张米白
        [18, 18, 18],    // 1: 墨黑
        [255, 59, 48],   // 2: 荧光红
        [29, 78, 216],   // 3: 钴蓝
        [255, 230, 0],   // 4: 荧光黄
        [0, 200, 150],   // 5: 薄荷绿
        [255, 255, 255], // 6: 纯白
        [234, 226, 211], // 7: 暖灰纸
        [212, 204, 190], // 8: 浅暖灰
        [175, 168, 156], // 9: 灰
        [135, 130, 122], // 10: 中灰
        [86, 82, 78],    // 11: 深灰
        [45, 43, 40],    // 12: 炭黑
        [255, 155, 148], // 13: 浅粉红
        [205, 35, 30],   // 14: 深红
        [135, 22, 18],   // 15: 暗红
        [135, 168, 244], // 16: 浅钴蓝
        [228, 236, 255], // 17: 极浅蓝
        [18, 50, 148],   // 18: 深钴蓝
        [234, 179, 8],   // 19: 金链黄
        [255, 243, 128], // 20: 浅黄
        [140, 235, 208], // 21: 浅薄荷
        [0, 140, 105],   // 22: 深薄荷
        [255, 140, 60],  // 23: 橙
        [0, 0, 0],       // 24: 纯黑
        [13, 11, 20],    // 25: 赛博夜黑
        [0, 245, 212],   // 26: 赛博青
        [255, 42, 133],  // 27: 赛博洋红
        [57, 255, 20],   // 28: 涂鸦荧光绿
        [190, 130, 95],  // 29
        [225, 185, 150], // 30
        [95, 70, 55],    // 31
      ];
      this.chunks = [];
      this.writeHeader();
    }

    writeHeader() {
      const head = [
        0x47, 0x49, 0x46, 0x38, 0x39, 0x61,
        this.width & 0xff, (this.width >> 8) & 0xff,
        this.height & 0xff, (this.height >> 8) & 0xff,
        0b10110100,
        0, 0,
      ];
      for (const [r, g, b] of this.palette) head.push(r, g, b);
      head.push(
        0x21, 0xff, 11,
        0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
        3, 1, 0, 0, 0
      );
      this.chunks.push(new Uint8Array(head));
    }

    quantizeRGBA(rgba) {
      const len = this.width * this.height;
      const indexed = new Uint8Array(len);
      const pal = this.palette;
      const palLen = pal.length;
      const cache = new Int16Array(32768).fill(-1);

      for (let i = 0; i < len; i++) {
        const o = i * 4;
        const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
        const ck = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
        let bestIdx = cache[ck];
        if (bestIdx === -1) {
          let bestDist = Infinity;
          bestIdx = 0;
          for (let c = 0; c < palLen; c++) {
            const dr = r - pal[c][0], dg = g - pal[c][1], db = b - pal[c][2];
            const d = dr * dr + dg * dg + db * db;
            if (d < bestDist) {
              bestDist = d;
              bestIdx = c;
              if (d === 0) break;
            }
          }
          cache[ck] = bestIdx;
        }
        indexed[i] = bestIdx;
      }
      return indexed;
    }

    addCanvasFrame(canvas, delayCs = this.delayCs) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const rgba = ctx.getImageData(0, 0, this.width, this.height).data;
      const pixels = this.quantizeRGBA(rgba);
      if (!pixels.length) return;

      const minCodeSize = 5;
      const lzwBytes = this.encodeLZW(pixels, minCodeSize);
      const frameHead = [
        0x21, 0xf9, 4, 0x04,
        delayCs & 0xff, (delayCs >> 8) & 0xff, 0, 0,
        0x2c, 0, 0, 0, 0,
        this.width & 0xff, (this.width >> 8) & 0xff,
        this.height & 0xff, (this.height >> 8) & 0xff,
        0, minCodeSize,
      ];
      this.chunks.push(new Uint8Array(frameHead));

      let offset = 0;
      while (offset < lzwBytes.length) {
        const chunkLen = Math.min(255, lzwBytes.length - offset);
        const block = new Uint8Array(chunkLen + 1);
        block[0] = chunkLen;
        block.set(lzwBytes.subarray(offset, offset + chunkLen), 1);
        this.chunks.push(block);
        offset += chunkLen;
      }
      this.chunks.push(new Uint8Array([0]));
    }

    encodeLZW(pixels, minCodeSize) {
      const clearCode = 1 << minCodeSize;
      const eoiCode = clearCode + 1;
      let codeSize = minCodeSize + 1;
      let nextCode = eoiCode + 1;
      let dict = new Map();
      const out = [];
      let bitBuf = 0;
      let bitCount = 0;

      const emit = (code) => {
        bitBuf |= code << bitCount;
        bitCount += codeSize;
        while (bitCount >= 8) {
          out.push(bitBuf & 0xff);
          bitBuf >>= 8;
          bitCount -= 8;
        }
      };

      emit(clearCode);
      let prefix = pixels[0];
      for (let i = 1; i < pixels.length; i++) {
        const k = pixels[i];
        const key = (prefix << 8) | k;
        const hit = dict.get(key);
        if (hit !== undefined) {
          prefix = hit;
        } else {
          emit(prefix);
          if (nextCode < 4096) {
            dict.set(key, nextCode++);
            if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
          } else {
            emit(clearCode);
            dict = new Map();
            codeSize = minCodeSize + 1;
            nextCode = eoiCode + 1;
          }
          prefix = k;
        }
      }
      emit(prefix);
      emit(eoiCode);
      if (bitCount > 0) out.push(bitBuf & 0xff);
      return new Uint8Array(out);
    }

    finishBlob() {
      this.chunks.push(new Uint8Array([0x3b]));
      return new Blob(this.chunks, { type: 'image/gif' });
    }
  }

  Object.assign(BF, {
    ART_STYLES,
    EXPORT_LAYOUTS,
    releaseCanvas,
    releasePanelResources,
    getProcessedPhotoCanvas,
    createDemoMockCameraFrame,
    drawComicPanel,
    renderThermalReceipt,
    renderMixtapeCover,
    renderFilmContactSheet,
    renderFullComicSheet,
    renderFlipbookFrame,
    renderAliveGridGifFrame,
    ComicGifEncoder,
  });
})(window);
