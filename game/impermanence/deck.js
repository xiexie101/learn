// Level 5 showcase deck & track artwork (self-contained procedural UI renders).
// Matches the 11 project cards in Level 5 with bespoke animated UI vignettes.

export const DECK_ITEMS = [
  { name: 'wealthsimple-native', title: 'Wealthsimple native', color: '#0e0e0e' },
  { name: 'swipeable-cards', title: 'Swipeable cards', color: '#E9E9E9' },
  { name: 'wealthsimple-pro-button', title: 'Wealthsimple Pro button', color: '#0D0D0D' },
  { name: 'holdings-empty-state', title: 'Holdings empty state', color: '#F1F2F4' },
  { name: 'account-details-drawer', title: 'Account details drawer', color: '#E9E9E9' },
  { name: 'form-inputs', title: 'Form inputs', color: '#141414' },
  { name: 'trade-with-ai-button', title: 'Trade with AI button', color: '#0D0D0D' },
  { name: 'wealthsimple-wallet', title: 'Wealthsimple wallet', color: '#F2F2F2' },
  { name: 'inline-clock', title: 'Inline clock', color: '#F9F9F9' },
  { name: 'pending-order-island', title: 'Pending order island', color: '#F5F5F5' },
  { name: 'rearrange-widgets', title: 'Rearrange widgets', color: '#E9E9E9' },
];

export function createTrackCoverDataUrl() {
  const c = document.createElement('canvas');
  c.width = c.height = 84;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 84, 84);
  g.addColorStop(0, '#131d2d');
  g.addColorStop(0.55, '#2d2436');
  g.addColorStop(1, '#582e24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 84, 84);

  const glow = ctx.createRadialGradient(42, 46, 2, 42, 46, 36);
  glow.addColorStop(0, 'rgba(255, 196, 132, 0.72)');
  glow.addColorStop(0.45, 'rgba(130, 168, 224, 0.25)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 84, 84);

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(42, 42, 16, 0, Math.PI * 2);
  ctx.stroke();
  return c.toDataURL('image/png');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

export function drawDeckCard(ctx, index, x, y, w, h, timeSec) {
  const item = DECK_ITEMS[index] ?? DECK_ITEMS[0];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = item.color;
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2;
  const t = timeSec;
  const uiFont = '500 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const monoFont = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';

  switch (index) {
    case 0: {
      // Wealthsimple native — dark stock chart card
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#141517');
      g.addColorStop(1, '#09090a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      roundRect(ctx, w * 0.14, h * 0.16, w * 0.72, h * 0.68, 16);
      ctx.fillStyle = '#18191d';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '600 18px -apple-system, sans-serif';
      ctx.fillText('$148,920.42', w * 0.2, h * 0.34);
      ctx.fillStyle = '#56d39c';
      ctx.font = monoFont;
      ctx.fillText('+2.84% today', w * 0.2, h * 0.43);
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const px = w * 0.2 + (i / 24) * w * 0.6;
        const py = h * 0.68 - Math.sin(i * 0.42 + t * 0.9) * 10 - i * 1.1;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = '#56d39c';
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }
    case 1: {
      // Swipeable cards
      const shift = Math.sin(t * 1.2) * 16;
      for (let i = 2; i >= 0; i--) {
        ctx.save();
        ctx.translate(cx + i * 10 + (i === 0 ? shift : 0), cy + i * 5);
        ctx.rotate((i === 0 ? shift * 0.004 : i * 0.03));
        roundRect(ctx, -w * 0.26, -h * 0.28, w * 0.52, h * 0.56, 14);
        ctx.fillStyle = i === 0 ? '#161618' : i === 1 ? '#d5d5d7' : '#c6c6c8';
        ctx.fill();
        if (i === 0) {
          ctx.fillStyle = '#fff';
          ctx.font = '600 13px -apple-system, sans-serif';
          ctx.fillText('TFSA · Growth', -w * 0.2, -h * 0.14);
          ctx.fillStyle = '#9ca3af';
          ctx.font = monoFont;
          ctx.fillText('•••• 4092', -w * 0.2, h * 0.18);
        }
        ctx.restore();
      }
      break;
    }
    case 2: {
      // Wealthsimple Pro button
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.36);
      glow.addColorStop(0, `rgba(255, 214, 102, ${0.22 + 0.12 * pulse})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      roundRect(ctx, cx - 82, cy - 22, 164, 44, 22);
      ctx.fillStyle = '#1b1b1e';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 224, 140, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ffe599';
      ctx.font = '600 13px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Unlock Pro', cx, cy + 4);
      ctx.textAlign = 'left';
      break;
    }
    case 3: {
      // Holdings empty state
      ctx.strokeStyle = '#d4d6db';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        roundRect(ctx, w * 0.2, h * (0.24 + i * 0.19), w * 0.6, h * 0.13, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#5f6368';
      ctx.font = uiFont;
      ctx.textAlign = 'center';
      ctx.fillText('No active holdings yet', cx, h * 0.84);
      ctx.textAlign = 'left';
      break;
    }
    case 4: {
      // Account details drawer
      const slide = Math.sin(t * 1.1) * 8;
      roundRect(ctx, w * 0.16, h * 0.2 + slide, w * 0.68, h * 0.68, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      roundRect(ctx, cx - 18, h * 0.23 + slide, 36, 4, 2);
      ctx.fillStyle = '#d1d5db';
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.font = '600 14px -apple-system, sans-serif';
      ctx.fillText('Account Details', w * 0.23, h * 0.35 + slide);
      ctx.fillStyle = '#6b7280';
      ctx.font = monoFont;
      ctx.fillText('Routing   0260-0959-3', w * 0.23, h * 0.48 + slide);
      ctx.fillText('Currency  CAD · USD', w * 0.23, h * 0.58 + slide);
      break;
    }
    case 5: {
      // Form inputs
      const focusY = h * 0.34;
      roundRect(ctx, w * 0.18, focusY, w * 0.64, 38, 10);
      ctx.fillStyle = '#1f2024';
      ctx.fill();
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = monoFont;
      ctx.fillText('$2,500.00', w * 0.23, focusY + 23);
      if (Math.sin(t * 4) > 0) {
        ctx.fillRect(w * 0.23 + 68, focusY + 11, 1.5, 16);
      }
      roundRect(ctx, w * 0.18, focusY + 52, w * 0.64, 38, 10);
      ctx.fillStyle = '#191a1d';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
      break;
    }
    case 6: {
      // Trade with AI button
      const shift = (t * 0.4) % 1;
      const g = ctx.createLinearGradient(cx - 90 + shift * 180, cy, cx + 90, cy);
      g.addColorStop(0, '#3d8bff');
      g.addColorStop(0.5, '#7cc4ff');
      g.addColorStop(1, '#3fe6cf');
      roundRect(ctx, cx - 88, cy - 22, 176, 44, 22);
      ctx.fillStyle = '#16171b';
      ctx.fill();
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#f3f4f6';
      ctx.font = '600 13px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ Trade with AI', cx, cy + 4);
      ctx.textAlign = 'left';
      break;
    }
    case 7: {
      // Wealthsimple wallet
      for (let i = 0; i < 3; i++) {
        roundRect(ctx, w * 0.2 + i * 6, h * 0.24 + i * 16, w * 0.6 - i * 12, h * 0.42, 14);
        ctx.fillStyle = i === 0 ? '#111827' : i === 1 ? '#374151' : '#e5e7eb';
        ctx.fill();
      }
      ctx.fillStyle = '#111';
      ctx.font = '600 13px -apple-system, sans-serif';
      ctx.fillText('Cash Card', w * 0.27, h * 0.56);
      break;
    }
    case 8: {
      // Inline clock
      const sec = Math.floor(t) % 60;
      const mins = (42 + Math.floor(t / 60)) % 60;
      const str = `09:${String(mins).padStart(2, '0')}:${String(sec).padStart(2, '0')} EST`;
      roundRect(ctx, cx - 86, cy - 20, 172, 40, 20);
      ctx.fillStyle = '#111';
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = monoFont;
      ctx.textAlign = 'center';
      ctx.fillText(str, cx, cy + 4);
      ctx.textAlign = 'left';
      break;
    }
    case 9: {
      // Pending order island
      const wPill = 186 + Math.sin(t * 1.4) * 14;
      roundRect(ctx, cx - wPill / 2, cy - 22, wPill, 44, 22);
      ctx.fillStyle = '#111113';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - wPill / 2 + 22, cy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = uiFont;
      ctx.fillText('Pending · AAPL', cx - wPill / 2 + 38, cy + 4);
      break;
    }
    default: {
      // Rearrange widgets
      const wobble = Math.sin(t * 6) * 0.02;
      const boxes = [
        [0.18, 0.2, 0.28, 0.26],
        [0.52, 0.2, 0.3, 0.26],
        [0.18, 0.52, 0.64, 0.28],
      ];
      boxes.forEach(([bx, by, bw, bh], i) => {
        ctx.save();
        ctx.translate(w * (bx + bw / 2), h * (by + bh / 2));
        ctx.rotate(i === 1 ? wobble : -wobble * 0.7);
        roundRect(ctx, (-w * bw) / 2, (-h * bh) / 2, w * bw, h * bh, 12);
        ctx.fillStyle = i === 1 ? '#111827' : '#ffffff';
        ctx.fill();
        ctx.restore();
      });
      break;
    }
  }
  ctx.restore();
}
