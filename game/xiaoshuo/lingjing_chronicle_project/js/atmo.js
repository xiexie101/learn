/* 60fps 暗夜都市细雨 × 灵境微粒 Canvas 氛围引擎 */
(function () {
  const canvas = document.getElementById('atmo-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1;
  let rafId = null;

  let targetRGB = [56, 189, 248];
  let currRGB = [56, 189, 248];

  function hexToRgb(hex) {
    const clean = (hex || '#38bdf8').replace('#', '');
    if (clean.length !== 6) return [56, 189, 248];
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
  }

  window.setAtmoTheme = function (hex) {
    targetRGB = hexToRgb(hex);
  };

  const raindrops = [];
  const motes = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seed() {
    raindrops.length = 0;
    motes.length = 0;
    const rainCount = Math.min(85, Math.max(36, Math.floor(w / 18)));
    for (let i = 0; i < rainCount; i++) {
      raindrops.push({
        x: Math.random() * w,
        y: Math.random() * h,
        len: 10 + Math.random() * 18,
        speed: 4.5 + Math.random() * 5.5,
        alpha: 0.05 + Math.random() * 0.12
      });
    }
    const moteCount = Math.min(48, Math.max(22, Math.floor(w / 32)));
    for (let i = 0; i < moteCount; i++) {
      motes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.0 + Math.random() * 2.1,
        vy: -0.25 - Math.random() * 0.55,
        vx: (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function tick() {
    for (let i = 0; i < 3; i++) {
      currRGB[i] += (targetRGB[i] - currRGB[i]) * 0.035;
    }
    const r = Math.round(currRGB[0]);
    const g = Math.round(currRGB[1]);
    const b = Math.round(currRGB[2]);

    ctx.clearRect(0, 0, w, h);

    // 顶部柔和霓虹雾光
    const grad = ctx.createRadialGradient(w * 0.78, h * 0.12, 10, w * 0.78, h * 0.12, Math.max(w, h) * 0.65);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.12)`);
    grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.03)`);
    grad.addColorStop(1, 'rgba(6, 9, 17, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 暗夜细雨
    ctx.lineWidth = 1;
    for (let i = 0; i < raindrops.length; i++) {
      const d = raindrops[i];
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${d.alpha})`;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.16, d.y + d.len);
      ctx.stroke();

      d.y += d.speed;
      d.x -= d.speed * 0.16;
      if (d.y > h + 20) {
        d.y = -20;
        d.x = Math.random() * (w + 120);
      }
    }

    // 灵境微粒上升
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.phase += 0.02;
      m.y += m.vy;
      m.x += m.vx + Math.sin(m.phase) * 0.15;
      if (m.y < -10) {
        m.y = h + 10;
        m.x = Math.random() * w;
      }
      const alpha = 0.18 + Math.sin(m.phase) * 0.14;
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener('resize', () => {
    resize();
    seed();
  });

  resize();
  seed();
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(tick);
})();
