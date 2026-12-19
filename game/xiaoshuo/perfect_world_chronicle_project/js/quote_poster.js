/* === MODULE: VERTICAL INK-GOLD QUOTE POSTER PNG EXPORTER === */
const QuotePoster = (() => {
  function wrapLines(ctx, text, maxWidth) {
    const lines = [];
    let current = '';
    for (const ch of text) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = ch;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function generateDataURL(quote, era) {
    const W = 720, H = 1120;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const accent = (era && era.accent) || '#d4af37';
    const secondary = (era && era.accentSecondary) || '#f5d77f';

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#07080d');
    bg.addColorStop(0.55, '#111523');
    bg.addColorStop(1, '#08090f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Era aura orbs
    const orb1 = ctx.createRadialGradient(140, 180, 10, 140, 180, 380);
    orb1.addColorStop(0, accent + '36');
    orb1.addColorStop(1, 'rgba(7,8,13,0)');
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, W, H);

    const orb2 = ctx.createRadialGradient(600, 920, 10, 600, 920, 340);
    orb2.addColorStop(0, secondary + '28');
    orb2.addColorStop(1, 'rgba(7,8,13,0)');
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, W, H);

    // Double oriental hairline frame
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, W - 68, H - 68);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(46, 46, W - 92, H - 92);

    // Header tag
    ctx.fillStyle = '#d4af37';
    ctx.font = '600 20px "Songti SC", "Noto Serif SC", Georgia, serif';
    ctx.fillText('完 美 世 界 · 荒 天 帝 典 藏 签', 82, 118);

    ctx.fillStyle = accent;
    ctx.font = '400 18px "PingFang SC", system-ui, sans-serif';
    ctx.fillText(era ? `${era.name} · ${era.subtitle}` : '乱古纪元 · 原著金句', 82, 152);

    // Decorative divider
    ctx.strokeStyle = accent + '88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(82, 178);
    ctx.lineTo(220, 178);
    ctx.stroke();

    // Giant quote mark
    ctx.fillStyle = 'rgba(212, 175, 55, 0.16)';
    ctx.font = '700 130px Georgia, serif';
    ctx.fillText('“', 66, 320);

    // Main quote text
    ctx.fillStyle = '#fffdf7';
    ctx.font = '600 36px "Songti SC", "Noto Serif SC", Georgia, serif';
    const lines = wrapLines(ctx, quote.text, W - 164);
    const startY = Math.max(330, 460 - lines.length * 24);
    lines.forEach((line, i) => {
      ctx.fillText(line, 82, startY + i * 62);
    });

    // Attribution
    const attrY = Math.min(H - 210, startY + lines.length * 62 + 64);
    ctx.fillStyle = '#f5d77f';
    ctx.font = '500 24px "Songti SC", "Noto Serif SC", Georgia, serif';
    ctx.fillText(`—— ${quote.speaker}`, 82, attrY);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '400 18px "PingFang SC", system-ui, sans-serif';
    ctx.fillText(`${quote.chapterRef}  ·  ${quote.moodTag || '原著金句'}`, 82, attrY + 38);

    // Vermilion seal stamp "荒"
    ctx.strokeStyle = '#ef4444';
    ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
    ctx.lineWidth = 2.5;
    ctx.fillRect(W - 148, H - 170, 68, 68);
    ctx.strokeRect(W - 148, H - 170, 68, 68);
    ctx.fillStyle = '#f87171';
    ctx.font = '700 38px "Songti SC", "Noto Serif SC", serif';
    ctx.fillText('荒', W - 133, H - 122);

    // Footer caption
    ctx.fillStyle = '#6b7280';
    ctx.font = '400 15px "PingFang SC", system-ui, sans-serif';
    ctx.fillText('一粒尘可填海 · 一根草斩尽日月星辰', 82, H - 96);

    return canvas.toDataURL('image/png');
  }

  return { generateDataURL };
})();
