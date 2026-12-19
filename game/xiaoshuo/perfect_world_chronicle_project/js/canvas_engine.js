/* === MODULE: PROCEDURAL CANVAS PARTICLE & ORIENTAL TOTEM ENGINE === */
const CanvasEngine = (() => {
  let canvas, ctx, width = 0, height = 0, rafId = null;
  let currentTotem = 'willow';
  let currentAccent = '#4ade80';
  let currentSecondary = '#d4af37';
  const particles = [];
  const COUNT = 54;

  function init(canvasEl) {
    canvas = canvasEl;
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    for (let i = 0; i < COUNT; i++) particles.push(makeParticle(true));
    loop();
  }

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setEra(era) {
    if (!era) return;
    currentTotem = era.totem || 'willow';
    currentAccent = era.accent || '#4ade80';
    currentSecondary = era.accentSecondary || '#d4af37';
    document.documentElement.style.setProperty('--era-accent', currentAccent);
    document.documentElement.style.setProperty('--era-secondary', currentSecondary);
    document.documentElement.style.setProperty('--era-tint', era.bgTint || 'rgba(74,222,128,0.12)');
  }

  function makeParticle(randomY) {
    return {
      x: Math.random() * (width || 1200),
      y: randomY ? Math.random() * (height || 800) : height + 20,
      r: 1.1 + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -(0.2 + Math.random() * 0.55),
      phase: Math.random() * Math.PI * 2,
      alpha: 0.18 + Math.random() * 0.45,
      useSecondary: Math.random() > 0.62
    };
  }

  function loop() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    const t = performance.now() * 0.001;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.phase += 0.015;
      if (currentTotem === 'willow') {
        p.x += Math.sin(p.phase) * 0.45;
        p.y += Math.abs(p.vy) * 0.7;
        if (p.y > height + 20) { p.y = -15; p.x = Math.random() * width; }
      } else if (currentTotem === 'pass') {
        p.x += 0.9 + Math.sin(p.phase) * 0.3;
        p.y -= 0.25;
        if (p.x > width + 20) { p.x = -15; p.y = Math.random() * height; }
      } else if (currentTotem === 'sword') {
        p.y += p.vy * 1.3;
        if (p.y < -20) { p.y = height + 15; p.x = Math.random() * width; }
      } else {
        p.x += p.vx + Math.sin(p.phase) * 0.25;
        p.y += p.vy;
        if (p.y < -20) { p.y = height + 15; p.x = Math.random() * width; }
        if (p.x < -20) p.x = width + 15;
        if (p.x > width + 20) p.x = -15;
      }

      const color = p.useSecondary ? currentSecondary : currentAccent;
      ctx.save();
      ctx.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(t * 1.6 + p.phase));
      ctx.fillStyle = color;

      if (currentTotem === 'sword') {
        ctx.fillRect(p.x, p.y, 1.4, p.r * 7);
      } else if (currentTotem === 'willow') {
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.sin(p.phase) * 0.7);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 2.2, p.r * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    rafId = requestAnimationFrame(loop);
  }

  function getTotemSVG(totem, color, secondary) {
    const map = {
      willow: `<svg class="era-totem-svg" viewBox="0 0 120 120" fill="none">
        <circle cx="60" cy="60" r="48" stroke="${color}" stroke-opacity="0.28" stroke-dasharray="4 4"/>
        <path d="M60 102 C58 76 62 56 60 32" stroke="${secondary}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M60 44 C42 46 32 62 28 84 M60 40 C78 44 88 60 92 82 M60 34 C48 26 36 32 30 46 M60 34 C72 26 84 32 90 46" stroke="${color}" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="60" cy="24" r="4" fill="${color}"/>
      </svg>`,
      kunpeng: `<svg class="era-totem-svg" viewBox="0 0 120 120" fill="none">
        <circle cx="60" cy="60" r="46" stroke="${color}" stroke-opacity="0.3"/>
        <path d="M18 68 C34 36 52 38 60 56 C68 38 86 36 102 68 C86 58 72 62 60 76 C48 62 34 58 18 68 Z" stroke="${color}" stroke-width="2" fill="${color}" fill-opacity="0.1"/>
        <circle cx="60" cy="48" r="10" stroke="${secondary}" stroke-width="1.6"/>
        <circle cx="60" cy="48" r="3" fill="${secondary}"/>
      </svg>`,
      lightning: `<svg class="era-totem-svg" viewBox="0 0 120 120" fill="none">
        <polygon points="60,12 104,60 60,108 16,60" stroke="${color}" stroke-opacity="0.32" stroke-width="1.4"/>
        <path d="M66 20 L42 62 H60 L52 100 L80 54 H61 L66 20 Z" stroke="${color}" stroke-width="2" fill="${secondary}" fill-opacity="0.16"/>
      </svg>`,
      pass: `<svg class="era-totem-svg" viewBox="0 0 120 120" fill="none">
        <circle cx="60" cy="60" r="48" stroke="${color}" stroke-opacity="0.28"/>
        <path d="M22 90 H98 M30 90 V48 H44 V58 H54 V44 H66 V58 H76 V48 H90 V90" stroke="${color}" stroke-width="2"/>
        <path d="M52 90 V72 C52 67 68 67 68 72 V90" stroke="${secondary}" stroke-width="1.8"/>
      </svg>`,
      eclipse: `<svg class="era-totem-svg" viewBox="0 0 120 120" fill="none">
        <circle cx="60" cy="60" r="34" stroke="${color}" stroke-width="2.2"/>
        <circle cx="70" cy="54" r="28" fill="#0c0e15" stroke="${secondary}" stroke-opacity="0.45"/>
        <circle cx="60" cy="60" r="48" stroke="${color}" stroke-opacity="0.22" stroke-dasharray="2 6"/>
      </svg>`,
      sea: `<svg class="era-totem-svg" viewBox="0 0 120 120" fill="none">
        <circle cx="60" cy="60" r="46" stroke="${color}" stroke-opacity="0.25"/>
        <path d="M20 68 Q40 52 60 68 T100 68 M24 82 Q42 68 60 82 T96 82 M32 52 Q46 42 60 52 T88 52" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
        <circle cx="60" cy="34" r="5" fill="${secondary}"/>
      </svg>`,
      sword: `<svg class="era-totem-svg" viewBox="0 0 120 120" fill="none">
        <circle cx="60" cy="60" r="48" stroke="${color}" stroke-opacity="0.32"/>
        <line x1="60" y1="14" x2="60" y2="104" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M44 76 H76 M52 26 L60 14 L68 26" stroke="${secondary}" stroke-width="2" stroke-linecap="round"/>
        <path d="M24 60 H96" stroke="${color}" stroke-opacity="0.35" stroke-dasharray="3 5"/>
      </svg>`
    };
    return map[totem] || map.willow;
  }

  return { init, setEra, getTotemSVG };
})();
