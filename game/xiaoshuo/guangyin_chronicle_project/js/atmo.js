/* 60fps Canvas Blood-Rain & Violet Crystal Motes Engine */
/* ---------- Canvas 60fps Blood-Rain & Violet Motes Engine ---------- */
const AtmoEngine = (() => {
  const canvas = document.getElementById("atmoCanvas");
  const ctx = canvas.getContext("2d");
  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w = 0, h = 0, rafId = null;
  let accentHex = "#c83737";
  let drops = [];
  let motes = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initParticles();
  }

  function initParticles() {
    const dropCount = Math.min(75, Math.floor(w / 18));
    drops = Array.from({ length: dropCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      len: 12 + Math.random() * 20,
      vy: 4 + Math.random() * 4.5,
      vx: -0.9 - Math.random() * 0.6,
      alpha: 0.08 + Math.random() * 0.16
    }));
    const moteCount = Math.min(36, Math.floor(w / 36));
    motes = Array.from({ length: moteCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.1 + Math.random() * 2.1,
      vy: -0.25 - Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.18 + Math.random() * 0.32
    }));
  }

  function setAccent(hex) { accentHex = hex || "#c83737"; }

  function frame() {
    if (document.hidden) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    ctx.clearRect(0, 0, w, h);

    // Subtle blood rain / ink streaks
    ctx.lineWidth = 1;
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      ctx.strokeStyle = accentHex;
      ctx.globalAlpha = d.alpha;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + d.vx * 2.6, d.y + d.len);
      ctx.stroke();
      d.x += d.vx;
      d.y += d.vy;
      if (d.y > h + 20) { d.y = -20; d.x = Math.random() * (w + 80); }
      if (d.x < -20) { d.x = w + 10; }
    }

    // Rising violet crystal / dawn motes
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.phase += 0.015;
      m.y += m.vy;
      m.x += Math.sin(m.phase) * 0.28;
      if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
      ctx.globalAlpha = m.alpha;
      ctx.fillStyle = accentHex === "#f0c27b" ? "#f0c27b" : "#a78bfa";
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    resize();
    window.addEventListener("resize", resize);
    if (!prefersReduced) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(frame);
    }
  }

  return { start, setAccent };
})();
window.AtmoEngine = AtmoEngine;
