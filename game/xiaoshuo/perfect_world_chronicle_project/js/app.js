/* === MODULE: MAIN APPLICATION CONTROLLER === */
(() => {
  const DATA = window.PERFECT_WORLD_ARCHIVE;
  if (!DATA) return;

  const eraMap = Object.fromEntries(DATA.eras.map(e => [e.id, e]));
  const charMap = Object.fromEntries(DATA.characters.map(c => [c.id, c]));

  // Aggregate all quotes (from events + extraQuotes)
  const ALL_QUOTES = [];
  DATA.events.forEach(ev => {
    (ev.quotes || []).forEach(q => {
      ALL_QUOTES.push({ ...q, eraId: ev.eraId, eventId: ev.id, eventTitle: ev.title });
    });
  });
  (DATA.extraQuotes || []).forEach(q => {
    ALL_QUOTES.push({ ...q, eventId: null, eventTitle: '典藏补遗' });
  });

  // App UI State
  const ui = {
    view: 'chronicle', // 'chronicle' | 'quotes'
    activeMacroEra: DATA.macroEras[2].id, // default 乱古纪元
    activeTag: '全部',
    activeChar: null,
    activeEraId: DATA.eras[0].id,
    search: '',
    dashboardCollapsed: false,
    drawerEventId: null,
    currentPosterDataURL: null,
    currentPosterName: '完美世界_金句签.png'
  };

  // DOM Cache
  const $ = id => document.getElementById(id);
  const toastEl = $('toast');
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('已复制金句到剪贴板')).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast('已复制金句到剪贴板'); } catch (_) { showToast('复制失败，请手动选中复制'); }
    document.body.removeChild(ta);
  }

  function escapeHTML(str) {
    return String(str || '').replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
  }

  function getFilteredEvents() {
    const q = ui.search.trim().toLowerCase();
    return DATA.events.filter(ev => {
      if (ui.activeTag !== '全部' && !ev.tags.includes(ui.activeTag)) return false;
      if (ui.activeChar && !ev.characters.includes(ui.activeChar)) return false;
      if (q) {
        const hay = [
          ev.title, ev.hook, ev.story, ev.realm, ev.location, ev.chapterRef,
          ...(ev.tags || []),
          ...(ev.treasures || []),
          ...(ev.characters || []).map(c => charMap[c]?.name || ''),
          ...(ev.quotes || []).map(qt => qt.text + ' ' + qt.speaker)
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function getFilteredQuotes() {
    const q = ui.search.trim().toLowerCase();
    return ALL_QUOTES.filter(qt => {
      if (ui.activeTag !== '全部' && ui.activeTag !== '原著金句' && qt.moodTag !== ui.activeTag) return false;
      if (q) {
        const hay = `${qt.text} ${qt.speaker} ${qt.chapterRef} ${qt.eventTitle || ''} ${eraMap[qt.eraId]?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  // === RENDER: MACRO RULER ===
  function renderMacroRuler() {
    const ruler = $('macro-ruler');
    const detail = $('macro-detail');
    if (!ruler || !detail) return;
    ruler.innerHTML = DATA.macroEras.map(m => `
      <button type="button" class="macro-node ${m.id === ui.activeMacroEra ? 'active' : ''}" data-macro="${m.id}">
        <div class="macro-node-name">${escapeHTML(m.name)}</div>
        <div class="macro-node-span">${escapeHTML(m.span)}</div>
      </button>`).join('');
    const active = DATA.macroEras.find(m => m.id === ui.activeMacroEra) || DATA.macroEras[0];
    detail.innerHTML = `<strong>${escapeHTML(active.name)}（${escapeHTML(active.span)}）：</strong>${escapeHTML(active.summary)}`;
    ruler.querySelectorAll('.macro-node').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.activeMacroEra = btn.dataset.macro;
        renderMacroRuler();
      });
    });
  }

  // === RENDER: FILTERS ===
  function renderFilters() {
    const tagRow = $('tag-filters');
    const charRow = $('char-filters');
    const charBanner = $('active-character-banner');
    const tags = ['全部', ...DATA.meta.tags];

    tagRow.innerHTML = tags.map(t => `
      <button type="button" class="pill ${ui.activeTag === t ? 'active' : ''}" data-tag="${escapeHTML(t)}">${escapeHTML(t)}</button>
    `).join('');
    tagRow.querySelectorAll('.pill').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.activeTag = btn.dataset.tag;
        renderFilters();
        renderMainView();
      });
    });

    charRow.innerHTML = `
      <button type="button" class="pill ${!ui.activeChar ? 'active' : ''}" data-char="">全员轨迹</button>
      ${DATA.characters.map(c => `
        <button type="button" class="pill ${ui.activeChar === c.id ? 'active' : ''}" data-char="${c.id}">
          <span class="char-dot" style="background:${c.color}"></span>${escapeHTML(c.name.split('（')[0])}
        </button>`).join('')}`;
    charRow.querySelectorAll('.pill').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.activeChar = btn.dataset.char || null;
        if (ui.activeChar && ui.view !== 'chronicle') switchView('chronicle');
        renderFilters();
        renderMainView();
      });
    });

    if (ui.activeChar && charMap[ui.activeChar]) {
      const ch = charMap[ui.activeChar];
      const count = DATA.events.filter(ev => ev.characters.includes(ch.id)).length;
      charBanner.innerHTML = `
        <div>
          <strong style="color:${ch.color};font-family:var(--font-serif);font-size:15px;">${escapeHTML(ch.name)}</strong>
          <span style="color:var(--text-muted);font-size:12px;margin-left:8px;">${escapeHTML(ch.role)} · 涉及 ${count} 个核心节点</span>
          <div style="font-size:12.5px;color:var(--text-secondary);margin-top:2px;">「${escapeHTML(ch.tagline)}」</div>
        </div>
        <button type="button" class="btn" id="clear-char-btn">退出羁绊轨迹</button>`;
      charBanner.classList.add('visible');
      $('clear-char-btn').addEventListener('click', () => {
        ui.activeChar = null;
        renderFilters();
        renderMainView();
      });
    } else {
      charBanner.classList.remove('visible');
    }
  }

  // === RENDER: LEFT STAR RAIL ===
  function renderEraRail() {
    const rail = $('era-rail-list');
    if (!rail) return;
    rail.innerHTML = DATA.eras.map(era => `
      <button type="button" class="rail-item ${era.id === ui.activeEraId ? 'active' : ''}" data-era="${era.id}" style="--item-color:${era.accent}">
        <span class="rail-node"></span>
        <div>
          <div class="rail-name">${era.index}. ${escapeHTML(era.name)}</div>
          <div class="rail-sub">${escapeHTML(era.realmRange)}</div>
        </div>
      </button>`).join('');
    rail.querySelectorAll('.rail-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = document.getElementById('block-' + btn.dataset.era);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveEra(btn.dataset.era);
      });
    });
  }

  function setActiveEra(eraId) {
    if (!eraMap[eraId]) return;
    ui.activeEraId = eraId;
    CanvasEngine.setEra(eraMap[eraId]);
    document.querySelectorAll('.rail-item').forEach(el => {
      el.classList.toggle('active', el.dataset.era === eraId);
    });
  }

  // === RENDER: CHRONICLE TIMELINE ===
  function renderChronicle() {
    const container = $('chronicle-stream');
    if (!container) return;
    const filtered = getFilteredEvents();
    if (!filtered.length) {
      container.innerHTML = `<div class="empty-state">当前筛选条件下暂无匹配故事节点，试试清空搜索词或切换标签。</div>`;
      return;
    }

    const html = DATA.eras.map(era => {
      const evs = filtered.filter(e => e.eraId === era.id);
      if (!evs.length) return '';
      const cardsHtml = evs.map(ev => {
        const mark = ReviewStore.getMark(ev.id);
        const note = ReviewStore.getNote(ev.id);
        const firstQuote = ev.quotes && ev.quotes[0];
        const badges = [
          mark.reviewed ? `<span class="r-badge">✓ 已重温</span>` : '',
          mark.tear ? `<span class="r-badge tear">泪目</span>` : '',
          mark.fire ? `<span class="r-badge fire">极燃</span>` : '',
          note ? `<span class="r-badge note">有批注</span>` : ''
        ].filter(Boolean).join('');

        return `
          <article class="event-card ${mark.reviewed ? 'reviewed' : ''}" data-event-id="${ev.id}" id="card-${ev.id}">
            <div class="event-card-top">
              <div class="event-num-realm">
                <span class="event-num">#${String(ev.order).padStart(2, '0')}</span>
                <span class="realm-badge">${escapeHTML(ev.realm)}</span>
              </div>
              <span class="chapter-ref">${escapeHTML(ev.chapterRef)}</span>
            </div>
            <h3 class="event-title">${escapeHTML(ev.title)}</h3>
            <p class="event-hook">${escapeHTML(ev.hook)}</p>
            ${firstQuote ? `<div class="event-quote-preview">「${escapeHTML(firstQuote.text)}」</div>` : ''}
            <div class="event-card-footer">
              <div class="tag-list">
                ${ev.tags.map(t => `<span class="tag-chip" data-tag="${escapeHTML(t)}">${escapeHTML(t)}</span>`).join('')}
              </div>
              <div class="review-badges">${badges}</div>
            </div>
          </article>`;
      }).join('');

      const artSrc = (window.ERA_ARTWORKS && window.ERA_ARTWORKS[era.id]) || `assets/${era.id}.webp`;
      return `
        <section class="era-block" id="block-${era.id}" data-era-block="${era.id}" style="--block-accent:${era.accent}">
          <div class="era-banner">
            <img class="era-banner-art" src="${artSrc}" alt="${escapeHTML(era.name)}卷首水墨概念画" loading="lazy" />
            <div class="era-banner-scrim"></div>
            <button type="button" class="era-art-btn" data-art-era="${era.id}">✦ 赏析卷首画</button>
            <div class="era-banner-content">
              <div>
                <div class="era-banner-meta">
                  <span>第 ${era.index} 卷 · ${escapeHTML(era.macroEra)}</span>
                  <span>·</span>
                  <span>${escapeHTML(era.realmRange)}</span>
                  <span>·</span>
                  <span>${escapeHTML(era.chapterSpan)}</span>
                </div>
                <h2>${escapeHTML(era.name)} — ${escapeHTML(era.subtitle)}</h2>
                <p class="era-banner-epigraph">${escapeHTML(era.epigraph)}</p>
              </div>
              ${CanvasEngine.getTotemSVG(era.totem, era.accent, era.accentSecondary)}
            </div>
          </div>
          <div class="events-timeline">${cardsHtml}</div>
        </section>`;
    }).join('');

    container.innerHTML = html;
    container.querySelectorAll('.event-card').forEach(card => {
      card.addEventListener('click', () => openDrawer(card.dataset.eventId));
    });
    container.querySelectorAll('[data-art-era]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        openArtModal(btn.dataset.artEra);
      });
    });
    setupEraObserver();
  }

  let eraObserver = null;
  function setupEraObserver() {
    if (eraObserver) eraObserver.disconnect();
    if (!('IntersectionObserver' in window)) return;
    eraObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const eid = entry.target.dataset.eraBlock;
          if (eid) setActiveEra(eid);
        }
      });
    }, { rootMargin: '-25% 0px -60% 0px', threshold: 0.01 });
    document.querySelectorAll('.era-block').forEach(el => eraObserver.observe(el));
  }

  // === RENDER: QUOTES GALLERY ===
  function renderQuotesGallery() {
    const grid = $('quotes-grid');
    if (!grid) return;
    const list = getFilteredQuotes();
    if (!list.length) {
      grid.innerHTML = `<div class="empty-state">没有找到符合条件的原著金句。</div>`;
      return;
    }
    grid.innerHTML = list.map((qt, idx) => {
      const era = eraMap[qt.eraId];
      return `
        <div class="quote-card">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;">
              <span class="tag-chip" data-tag="${escapeHTML(qt.moodTag || '原著金句')}">${escapeHTML(qt.moodTag || '原著金句')}</span>
              <span style="font-size:11px;color:${era ? era.accent : '#d4af37'}">${era ? escapeHTML(era.name) : ''}</span>
            </div>
            <p class="quote-text-lg">「${escapeHTML(qt.text)}」</p>
          </div>
          <div>
            <div class="quote-meta">
              <span>—— ${escapeHTML(qt.speaker)}</span>
              <span>${escapeHTML(qt.chapterRef)}</span>
            </div>
            <div class="quote-actions">
              <button type="button" class="btn" data-copy-idx="${idx}">复制金句</button>
              <button type="button" class="btn btn-gold" data-poster-idx="${idx}">导出金句签 PNG</button>
              ${qt.eventId ? `<button type="button" class="btn" data-jump-ev="${qt.eventId}">查看出处故事</button>` : ''}
            </div>
          </div>
        </div>`;
    }).join('');

    grid.querySelectorAll('[data-copy-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qt = list[Number(btn.dataset.copyIdx)];
        copyText(`「${qt.text}」—— ${qt.speaker}（《完美世界》${qt.chapterRef}）`);
      });
    });
    grid.querySelectorAll('[data-poster-idx]').forEach(btn => {
      btn.addEventListener('click', () => openPosterModal(list[Number(btn.dataset.posterIdx)]));
    });
    grid.querySelectorAll('[data-jump-ev]').forEach(btn => {
      btn.addEventListener('click', () => jumpToEvent(btn.dataset.jumpEv));
    });
  }

  function renderMainView() {
    updateReviewCounter();
    if (ui.view === 'chronicle') {
      $('chronicle-view').classList.remove('hidden');
      $('quotes-view').classList.remove('active');
      renderChronicle();
    } else {
      $('chronicle-view').classList.add('hidden');
      $('quotes-view').classList.add('active');
      renderQuotesGallery();
    }
  }

  function switchView(v) {
    ui.view = v;
    document.querySelectorAll('.view-tab').forEach(b => b.classList.toggle('active', b.dataset.view === v));
    renderMainView();
  }

  // === RIGHT IMMERSIVE READING DRAWER ===
  function openDrawer(eventId) {
    const ev = DATA.events.find(e => e.id === eventId);
    if (!ev) return;
    ui.drawerEventId = eventId;
    const era = eraMap[ev.eraId];
    const mark = ReviewStore.getMark(ev.id);
    const note = ReviewStore.getNote(ev.id);

    $('drawer-era-label').textContent = `#${String(ev.order).padStart(2, '0')} · ${era ? era.name : ''}`;
    $('drawer-body').innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        ${ev.tags.map(t => `<span class="tag-chip" data-tag="${escapeHTML(t)}">${escapeHTML(t)}</span>`).join('')}
      </div>
      <h2 class="drawer-title">${escapeHTML(ev.title)}</h2>
      <div class="drawer-meta-grid">
        <div class="meta-box"><small>石昊境界</small><strong>${escapeHTML(ev.realm)}</strong></div>
        <div class="meta-box"><small>发生地域</small><strong>${escapeHTML(ev.location)}</strong></div>
        <div class="meta-box"><small>章回锚点</small><strong>${escapeHTML(ev.chapterRef)}</strong></div>
        <div class="meta-box"><small>心境 / 跃迁指数</small><strong>心境 ${ev.moodValue} · 战力 ${ev.powerValue}%</strong></div>
      </div>

      <p class="drawer-story">${escapeHTML(ev.story)}</p>

      ${(ev.quotes || []).map((qt, i) => `
        <div class="drawer-quote-box">
          <p>「${escapeHTML(qt.text)}」</p>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--text-muted);">
            <span>—— ${escapeHTML(qt.speaker)} · ${escapeHTML(qt.chapterRef)}</span>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn" data-dq-copy="${i}">复制</button>
              <button type="button" class="btn btn-gold" data-dq-poster="${i}">金句签 PNG</button>
            </div>
          </div>
        </div>`).join('')}

      ${ev.foreshadowing ? `<div class="foreshadow-box"><strong>【万古伏笔 · 遮天/圣墟联动】</strong><br/>${escapeHTML(ev.foreshadowing)}</div>` : ''}

      <div style="margin:16px 0;">
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">出场核心人物（点击查看羁绊轨迹）：</div>
        <div class="tag-list">
          ${ev.characters.map(cid => {
            const ch = charMap[cid];
            return ch ? `<button type="button" class="pill" data-drawer-char="${cid}"><span class="char-dot" style="background:${ch.color}"></span>${escapeHTML(ch.name)}</button>` : '';
          }).join('')}
        </div>
      </div>

      <div style="margin:14px 0;">
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">关键宝术 / 机缘 / 法器：</div>
        <div class="tag-list">
          ${(ev.treasures || []).map(tr => `<span class="stat-chip">${escapeHTML(tr)}</span>`).join('')}
        </div>
      </div>

      <div class="review-box">
        <div style="font-size:13px;font-weight:600;color:var(--gold-bright);margin-bottom:10px;">我的回忆与复盘打卡</div>
        <div class="review-toggles">
          <button type="button" class="toggle-btn ${mark.reviewed ? 'active-reviewed' : ''}" data-mark="reviewed">${mark.reviewed ? '✓ 已重温' : '标记已重温'}</button>
          <button type="button" class="toggle-btn ${mark.tear ? 'active-tear' : ''}" data-mark="tear">${mark.tear ? '♥ 最意难平' : '标记意难平'}</button>
          <button type="button" class="toggle-btn ${mark.fire ? 'active-fire' : ''}" data-mark="fire">${mark.fire ? '★ 最燃名场面' : '标记最燃'}</button>
        </div>
        <textarea class="note-textarea" id="drawer-note-input" placeholder="写下你对这一幕的回忆、感悟或吐槽（自动本地保存）...">${escapeHTML(note)}</textarea>
      </div>
    `;

    // Wire drawer buttons
    $('drawer-body').querySelectorAll('[data-dq-copy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qt = ev.quotes[Number(btn.dataset.dqCopy)];
        copyText(`「${qt.text}」—— ${qt.speaker}（《完美世界》${qt.chapterRef}）`);
      });
    });
    $('drawer-body').querySelectorAll('[data-dq-poster]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qt = ev.quotes[Number(btn.dataset.dqPoster)];
        openPosterModal({ ...qt, eraId: ev.eraId });
      });
    });
    $('drawer-body').querySelectorAll('[data-drawer-char]').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.activeChar = btn.dataset.drawerChar;
        closeDrawer();
        switchView('chronicle');
        renderFilters();
        renderMainView();
        showToast(`已切换至「${charMap[ui.activeChar].name}」羁绊轨迹`);
      });
    });
    $('drawer-body').querySelectorAll('[data-mark]').forEach(btn => {
      btn.addEventListener('click', () => {
        ReviewStore.toggleMark(ev.id, btn.dataset.mark);
        openDrawer(ev.id);
        renderChronicle();
        updateReviewCounter();
      });
    });
    const noteInput = $('drawer-note-input');
    if (noteInput) {
      noteInput.addEventListener('input', () => {
        ReviewStore.setNote(ev.id, noteInput.value);
        updateReviewCounter();
        renderChronicle();
      });
    }

    $('drawer-prev').disabled = ev.order <= 1;
    $('drawer-next').disabled = ev.order >= DATA.events.length;
    $('drawer-backdrop').classList.add('open');
    $('drawer').classList.add('open');
  }

  function closeDrawer() {
    $('drawer-backdrop').classList.remove('open');
    $('drawer').classList.remove('open');
    ui.drawerEventId = null;
  }

  function stepDrawer(delta) {
    if (!ui.drawerEventId) return;
    const idx = DATA.events.findIndex(e => e.id === ui.drawerEventId);
    const next = DATA.events[idx + delta];
    if (next) openDrawer(next.id);
  }

  function jumpToEvent(eventId) {
    ui.activeTag = '全部';
    ui.activeChar = null;
    ui.search = '';
    $('search-input').value = '';
    $('search-clear').classList.remove('visible');
    switchView('chronicle');
    renderFilters();
    setTimeout(() => {
      const card = document.getElementById('card-' + eventId);
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      openDrawer(eventId);
    }, 60);
  }

  // === MODALS: RANDOM RECALL, POSTER, REVIEW MANAGER ===
  function openRandomModal() {
    const pick = ALL_QUOTES[Math.floor(Math.random() * ALL_QUOTES.length)];
    const era = eraMap[pick.eraId];
    $('random-body').innerHTML = `
      <div style="font-size:12px;color:${era ? era.accent : '#d4af37'};margin-bottom:8px;">
        ${era ? escapeHTML(era.name + ' · ' + era.subtitle) : '乱古遗韵'} · ${escapeHTML(pick.chapterRef)}
      </div>
      <div class="drawer-quote-box" style="margin-bottom:14px;">
        <p style="font-size:19px;">「${escapeHTML(pick.text)}」</p>
        <div style="font-size:13px;color:var(--text-secondary);">—— ${escapeHTML(pick.speaker)}</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
        <button type="button" class="btn" id="rnd-reroll">再抽一签</button>
        <button type="button" class="btn btn-gold" id="rnd-poster">导出金句签 PNG</button>
        ${pick.eventId ? `<button type="button" class="btn" id="rnd-jump">重温这段故事 →</button>` : ''}
      </div>`;
    $('rnd-reroll').addEventListener('click', openRandomModal);
    $('rnd-poster').addEventListener('click', () => {
      $('random-modal').classList.remove('open');
      openPosterModal(pick);
    });
    if (pick.eventId) {
      $('rnd-jump').addEventListener('click', () => {
        $('random-modal').classList.remove('open');
        jumpToEvent(pick.eventId);
      });
    }
    $('random-modal').classList.add('open');
  }

  function openArtModal(eraId) {
    const era = eraMap[eraId];
    if (!era) return;
    const artSrc = (window.ERA_ARTWORKS && window.ERA_ARTWORKS[era.id]) || `assets/${era.id}.webp`;
    $('art-modal-title').textContent = `第 ${era.index} 卷 · ${era.name}（${era.subtitle}）`;
    $('art-modal-img').src = artSrc;
    $('art-modal-caption').textContent = era.epigraph;
    $('art-modal-download').dataset.artSrc = artSrc;
    $('art-modal-download').dataset.artName = `完美世界_第${era.index}卷_${era.name}.webp`;
    $('art-modal').classList.add('open');
  }

  function openPosterModal(quote) {
    const era = eraMap[quote.eraId];
    const dataURL = QuotePoster.generateDataURL(quote, era);
    ui.currentPosterDataURL = dataURL;
    ui.currentPosterName = `完美世界_金句签_${(quote.speaker || '荒').replace(/\s+/g, '')}.png`;
    $('poster-img').src = dataURL;
    $('poster-modal').classList.add('open');
  }

  function updateReviewCounter() {
    const s = ReviewStore.getStats();
    const el = $('review-pill-count');
    if (el) el.textContent = `${s.reviewed}/${DATA.events.length}`;
  }

  function openReviewModal() {
    const s = ReviewStore.getStats();
    $('review-stats-summary').innerHTML = `
      <div class="hero-stats" style="margin-bottom:14px;">
        <div class="stat-chip"><strong>${s.reviewed}/${DATA.events.length}</strong> 已重温故事</div>
        <div class="stat-chip"><strong>${s.tear}</strong> 最意难平</div>
        <div class="stat-chip"><strong>${s.fire}</strong> 最燃名场面</div>
        <div class="stat-chip"><strong>${s.notesCount}</strong> 个人批注</div>
      </div>`;
    $('review-modal').classList.add('open');
  }

  // === INIT & EVENT BINDING ===
  function init() {
    CanvasEngine.init($('era-canvas'));
    CanvasEngine.setEra(DATA.eras[0]);

    renderMacroRuler();
    renderFilters();
    renderEraRail();

    ChartsSVG.renderDualCurve(
      $('dual-curve-viz'),
      $('curve-tooltip'),
      DATA.realmProgression,
      evId => jumpToEvent(evId)
    );
    ChartsSVG.renderRealmsMap(
      $('realms-map-viz'),
      $('map-tooltip'),
      DATA.realmsMap,
      DATA.eras,
      evId => jumpToEvent(evId)
    );

    renderMainView();

    // Topbar bindings
    $('brand-home').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    document.querySelectorAll('.view-tab').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    const searchInput = $('search-input');
    const searchClear = $('search-clear');
    searchInput.addEventListener('input', () => {
      ui.search = searchInput.value;
      searchClear.classList.toggle('visible', ui.search.length > 0);
      renderMainView();
    });
    searchClear.addEventListener('click', () => {
      ui.search = '';
      searchInput.value = '';
      searchClear.classList.remove('visible');
      renderMainView();
    });

    $('dashboard-toggle').addEventListener('click', () => {
      ui.dashboardCollapsed = !ui.dashboardCollapsed;
      $('dashboard-body').classList.toggle('collapsed', ui.dashboardCollapsed);
      $('dashboard-toggle-label').textContent = ui.dashboardCollapsed ? '展开宏观视图 ▼' : '收起宏观视图 ▲';
    });

    $('btn-random').addEventListener('click', openRandomModal);
    $('btn-review-center').addEventListener('click', openReviewModal);

    // Drawer bindings
    $('drawer-backdrop').addEventListener('click', closeDrawer);
    $('drawer-close').addEventListener('click', closeDrawer);
    $('drawer-prev').addEventListener('click', () => stepDrawer(-1));
    $('drawer-next').addEventListener('click', () => stepDrawer(1));

    // Modal bindings
    $('random-close').addEventListener('click', () => $('random-modal').classList.remove('open'));
    $('poster-close').addEventListener('click', () => $('poster-modal').classList.remove('open'));
    $('review-close').addEventListener('click', () => $('review-modal').classList.remove('open'));
    $('art-close').addEventListener('click', () => $('art-modal').classList.remove('open'));
    $('art-modal-download').addEventListener('click', () => {
      const btn = $('art-modal-download');
      if (!btn.dataset.artSrc) return;
      const a = document.createElement('a');
      a.href = btn.dataset.artSrc;
      a.download = btn.dataset.artName || '完美世界_卷首画.webp';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('已开始下载卷首水墨概念画');
    });

    $('poster-download').addEventListener('click', () => {
      if (!ui.currentPosterDataURL) return;
      const a = document.createElement('a');
      a.href = ui.currentPosterDataURL;
      a.download = ui.currentPosterName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('已开始下载高清金句签 PNG');
    });

    $('btn-export-review').addEventListener('click', () => {
      const blob = new Blob([ReviewStore.exportJSON()], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '完美世界_个人复盘记录.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('已导出个人复盘 JSON');
    });

    $('btn-import-review').addEventListener('click', () => $('import-review-file').click());
    $('import-review-file').addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          ReviewStore.importJSON(reader.result);
          openReviewModal();
          renderMainView();
          showToast('个人复盘记录已成功导入');
        } catch (err) {
          showToast('导入失败：' + err.message);
        }
      };
      reader.readAsText(file, 'utf-8');
      e.target.value = '';
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closeDrawer();
        $('random-modal').classList.remove('open');
        $('poster-modal').classList.remove('open');
        $('review-modal').classList.remove('open');
        $('art-modal').classList.remove('open');
      } else if (ui.drawerEventId && document.activeElement?.tagName !== 'TEXTAREA') {
        if (e.key === 'ArrowLeft') stepDrawer(-1);
        if (e.key === 'ArrowRight') stepDrawer(1);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
