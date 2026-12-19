/* === MODULE: INTERACTIVE SVG CHARTS (DUAL-TRACK CURVE & REALM MIGRATION MAP) === */
const ChartsSVG = (() => {
  function smoothPath(points) {
    if (!points.length) return '';
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  }

  function renderDualCurve(container, tooltipEl, data, onSelectEvent) {
    if (!container || !data || !data.length) return;
    const W = 640, H = 240, padL = 34, padR = 22, padT = 22, padB = 34;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;

    const powerPts = data.map((d, i) => ({
      x: padL + (i / (data.length - 1)) * innerW,
      y: padT + (1 - d.power / 100) * innerH,
      raw: d
    }));
    const moodPts = data.map((d, i) => ({
      x: padL + (i / (data.length - 1)) * innerW,
      y: padT + (1 - d.mood / 100) * innerH,
      raw: d
    }));

    const powerPath = smoothPath(powerPts);
    const moodPath = smoothPath(moodPts);
    const areaPath = `${powerPath} L ${powerPts[powerPts.length - 1].x} ${H - padB} L ${powerPts[0].x} ${H - padB} Z`;

    const gridLines = [25, 50, 75, 100].map(v => {
      const y = padT + (1 - v / 100) * innerH;
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3 4"/>`;
    }).join('');

    const xLabels = data.map((d, i) => {
      if (i % 2 !== 0 && i !== data.length - 1) return '';
      const x = powerPts[i].x;
      return `<text x="${x}" y="${H - 10}" text-anchor="middle" fill="#8b877d" font-size="9.5">${d.realm.split('/')[0]}</text>`;
    }).join('');

    const interactiveDots = data.map((d, i) => {
      const pp = powerPts[i];
      const mp = moodPts[i];
      return `
        <g class="curve-hit" data-idx="${i}" style="cursor:pointer;">
          <line x1="${pp.x}" y1="${padT}" x2="${pp.x}" y2="${H - padB}" stroke="rgba(212,175,55,0)" stroke-width="18"/>
          <circle cx="${pp.x}" cy="${pp.y}" r="4.2" fill="#f5d77f" stroke="#07080d" stroke-width="1.5"/>
          <circle cx="${mp.x}" cy="${mp.y}" r="3.8" fill="#fb7185" stroke="#07080d" stroke-width="1.5"/>
        </g>`;
    }).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
        <defs>
          <linearGradient id="pwGoldGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f5d77f" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#f5d77f" stop-opacity="0.01"/>
          </linearGradient>
        </defs>
        ${gridLines}
        <path d="${areaPath}" fill="url(#pwGoldGrad)"/>
        <path d="${powerPath}" fill="none" stroke="#f5d77f" stroke-width="2.4"/>
        <path d="${moodPath}" fill="none" stroke="#fb7185" stroke-width="2" stroke-dasharray="5 3"/>
        ${xLabels}
        ${interactiveDots}
      </svg>`;

    container.querySelectorAll('.curve-hit').forEach(node => {
      const idx = Number(node.dataset.idx);
      const item = data[idx];
      node.addEventListener('mouseenter', e => {
        if (!tooltipEl) return;
        const rect = container.getBoundingClientRect();
        tooltipEl.innerHTML = `
          <div style="font-family:var(--font-serif);color:#f5d77f;font-weight:700;margin-bottom:3px;">${item.realm}</div>
          <div style="font-size:11px;color:#cbd5e1;margin-bottom:4px;">境界跃迁 ${item.power}% · 心境指数 ${item.mood}</div>
          <div style="font-size:11.5px;color:#b4b0a5;">${item.note}</div>
          <div style="font-size:10px;color:#d4af37;margin-top:4px;">点击直达对应故事 →</div>
        `;
        const left = Math.min(Math.max(e.clientX - rect.left - 90, 6), rect.width - 220);
        tooltipEl.style.left = left + 'px';
        tooltipEl.style.top = '8px';
        tooltipEl.classList.add('visible');
      });
      node.addEventListener('mouseleave', () => tooltipEl && tooltipEl.classList.remove('visible'));
      node.addEventListener('click', () => onSelectEvent && onSelectEvent(item.eventId));
    });
  }

  function renderRealmsMap(container, tooltipEl, nodes, eras, onSelectNode) {
    if (!container || !nodes || !nodes.length) return;
    const W = 560, H = 240;
    const eraColorMap = Object.fromEntries(eras.map(e => [e.id, e.accent]));
    const pts = nodes.map(n => ({
      ...n,
      px: (n.x / 100) * (W - 44) + 22,
      py: (n.y / 100) * (H - 40) + 20,
      color: eraColorMap[n.eraId] || '#d4af37'
    }));

    const pathD = smoothPath(pts.map(p => ({ x: p.px, y: p.py })));
    const stars = Array.from({ length: 28 }, (_, i) => {
      const sx = ((i * 73) % (W - 20)) + 10;
      const sy = ((i * 47) % (H - 20)) + 10;
      return `<circle cx="${sx}" cy="${sy}" r="${(i % 2) + 0.7}" fill="rgba(255,255,255,0.16)"/>`;
    }).join('');

    const nodeEls = pts.map((p, idx) => {
      const labelY = p.py > H * 0.55 ? p.py + 18 : p.py - 12;
      return `
        <g class="map-node" data-idx="${idx}" style="cursor:pointer;">
          <circle cx="${p.px}" cy="${p.py}" r="11" fill="${p.color}" fill-opacity="0.16"/>
          <circle cx="${p.px}" cy="${p.py}" r="5.2" fill="${p.color}" stroke="#07080d" stroke-width="1.6"/>
          <text x="${p.px}" y="${labelY}" text-anchor="middle" fill="#e5e1d8" font-size="10.2" font-family="var(--font-serif)">${p.name.split('·')[0].trim()}</text>
        </g>`;
    }).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
        ${stars}
        <path d="${pathD}" fill="none" stroke="rgba(212,175,55,0.52)" stroke-width="1.8" stroke-dasharray="5 5"/>
        ${nodeEls}
      </svg>`;

    container.querySelectorAll('.map-node').forEach(el => {
      const item = pts[Number(el.dataset.idx)];
      el.addEventListener('mouseenter', e => {
        if (!tooltipEl) return;
        const rect = container.getBoundingClientRect();
        tooltipEl.innerHTML = `
          <div style="font-family:var(--font-serif);color:${item.color};font-weight:700;margin-bottom:3px;">${item.name}</div>
          <div style="font-size:11.5px;color:#b4b0a5;">${item.desc}</div>
          <div style="font-size:10px;color:#d4af37;margin-top:4px;">点击跳转此界域篇章 →</div>
        `;
        const left = Math.min(Math.max(e.clientX - rect.left - 90, 6), rect.width - 220);
        tooltipEl.style.left = left + 'px';
        tooltipEl.style.top = '8px';
        tooltipEl.classList.add('visible');
      });
      el.addEventListener('mouseleave', () => tooltipEl && tooltipEl.classList.remove('visible'));
      el.addEventListener('click', () => onSelectNode && onSelectNode(item.eventId, item.eraId));
    });
  }

  return { renderDualCurve, renderRealmsMap };
})();
