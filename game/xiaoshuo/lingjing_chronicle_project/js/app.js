/* 《灵境行者》编年史与金句典藏交互复盘终端 — 主控引擎 */
(function () {
  const DATA = window.LINGJING_ARCHIVE;
  if (!DATA) return;

  const STORAGE_KEY = 'lingjing_chronicle_state_v1';

  const state = {
    activeTab: 'timeline',
    activeStageId: DATA.stages[0].id,
    spoilerShield: false,
    prehistoryOpen: false,
    unlockedSpoilers: new Set(),
    // 故事筛选
    storyQuery: '',
    storyTag: '全部',
    storyFaction: '全部',
    storyRank: '全部',
    storyFavOnly: false,
    // 金句筛选
    quoteQuery: '',
    quoteCat: '全部',
    quoteFavOnly: false,
    gachaQuoteId: DATA.quotes[0].id,
    // 人物筛选
    charFaction: '全部',
    // 本地持久化
    reviewedStories: new Set(),
    favStories: new Set(),
    favQuotes: new Set()
  };

  function loadPersisted() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.reviewedStories)) state.reviewedStories = new Set(parsed.reviewedStories);
      if (Array.isArray(parsed.favStories)) state.favStories = new Set(parsed.favStories);
      if (Array.isArray(parsed.favQuotes)) state.favQuotes = new Set(parsed.favQuotes);
    } catch (e) { /* sandbox storage fallback */ }
  }

  function savePersisted() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        reviewedStories: Array.from(state.reviewedStories),
        favStories: Array.from(state.favStories),
        favQuotes: Array.from(state.favQuotes)
      }));
    } catch (e) { /* ignore */ }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast('已复制原著金句到剪贴板'),
        () => fallbackCopy(text)
      );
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
    try {
      document.execCommand('copy');
      showToast('已复制原著金句到剪贴板');
    } catch (e) {
      showToast('复制失败，请手动选中复制');
    }
    document.body.removeChild(ta);
  }

  function updateStatsHUD() {
    const revEl = document.getElementById('stat-reviewed');
    const favEl = document.getElementById('stat-favs');
    if (revEl) revEl.textContent = `${state.reviewedStories.size}/${DATA.stories.length}`;
    if (favEl) favEl.textContent = String(state.favStories.size + state.favQuotes.size);
  }

  function setActiveStageHUD(stageId) {
    const stg = DATA.stages.find(s => s.id === stageId);
    if (!stg) return;
    state.activeStageId = stageId;
    const realmEl = document.getElementById('hud-realm');
    const titleEl = document.getElementById('hud-stage-title');
    if (realmEl) realmEl.textContent = stg.realm;
    if (titleEl) titleEl.textContent = `阶段 ${stg.index} · ${stg.title}`;
    document.querySelectorAll('.stage-dot-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.stage === stageId);
    });
    if (window.setAtmoTheme) window.setAtmoTheme(stg.themeColor);
  }

  function renderStageRail() {
    const rail = document.getElementById('stage-rail');
    if (!rail) return;
    rail.innerHTML = DATA.stages.map(s =>
      `<button class="stage-dot-btn ${s.id === state.activeStageId ? 'active' : ''}" data-stage="${esc(s.id)}" title="${esc(s.title)} · ${esc(s.realm)}">0${s.index} ${esc(s.title)}</button>`
    ).join('');
    rail.querySelectorAll('.stage-dot-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (state.activeTab !== 'timeline') switchTab('timeline');
        const id = btn.dataset.stage;
        setActiveStageHUD(id);
        const target = document.getElementById(id);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (window.LingjingSound) window.LingjingSound.playChime();
      });
    });
  }

  function renderPrehistory() {
    const grid = document.getElementById('prehistory-grid');
    const arrow = document.getElementById('prehistory-arrow');
    if (!grid) return;
    grid.classList.toggle('collapsed', !state.prehistoryOpen);
    if (arrow) arrow.textContent = state.prehistoryOpen ? '收起 ▲' : '展开 5 大暗线 ▼';

    grid.innerHTML = DATA.prehistory.map(p => {
      const masked = state.spoilerShield && p.spoiler && !state.unlockedSpoilers.has(p.id);
      return `
        <article class="pre-card ${masked ? 'spoiler-masked' : ''}" data-unlock-id="${esc(p.id)}">
          ${masked ? `<div class="spoiler-hint"><span>剧透加密 · 点击解密</span></div>` : ''}
          <div class="spoiler-body">
            <div class="pre-era">${esc(p.era)} · ${esc(p.period)}</div>
            <h4>${esc(p.title)} ${p.spoiler ? '<span class="spoiler-tag">核心暗线</span>' : ''}</h4>
            <p>${esc(p.summary)}</p>
            <div class="pre-sig">历史意义：${esc(p.significance)}</div>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('.pre-card.spoiler-masked').forEach(card => {
      card.style.cursor = 'pointer';
      card.addEventListener('click', () => {
        state.unlockedSpoilers.add(card.dataset.unlockId);
        renderPrehistory();
      });
    });
  }

  function getFilteredStories() {
    const q = state.storyQuery.trim().toLowerCase();
    return DATA.stories.filter(s => {
      if (state.storyTag !== '全部' && !s.tags.includes(state.storyTag)) return false;
      if (state.storyFaction !== '全部' && s.faction !== state.storyFaction) return false;
      if (state.storyRank !== '全部' && s.rank !== state.storyRank) return false;
      if (state.storyFavOnly && !state.favStories.has(s.id)) return false;
      if (q) {
        const hay = `${s.title} ${s.dungeonCode} ${s.chapter} ${s.hook} ${s.summary} ${s.highlight} ${s.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderTimeline() {
    const container = document.getElementById('timeline-stages');
    const countEl = document.getElementById('story-result-count');
    if (!container) return;

    const filtered = getFilteredStories();
    if (countEl) countEl.textContent = `显示 ${filtered.length} / ${DATA.stories.length} 个故事`;

    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">没有找到匹配的故事节点，试试放宽筛选条件或清空搜索词。</div>`;
      return;
    }

    const byStage = {};
    filtered.forEach(s => {
      if (!byStage[s.stageId]) byStage[s.stageId] = [];
      byStage[s.stageId].push(s);
    });

    container.innerHTML = DATA.stages.filter(stg => byStage[stg.id] && byStage[stg.id].length > 0).map(stg => {
      const cardsHtml = byStage[stg.id].map(s => {
        const isRev = state.reviewedStories.has(s.id);
        const isFav = state.favStories.has(s.id);
        const masked = state.spoilerShield && s.spoiler && !state.unlockedSpoilers.has(s.id);
        const tagsHtml = s.tags.map(t => `<span class="tag-chip tag-${esc(t)}">${esc(t)}</span>`).join('');
        return `
          <article class="story-card ${isRev ? 'reviewed' : ''} ${masked ? 'spoiler-masked' : ''}" data-story-id="${esc(s.id)}" style="--stage-color:${esc(stg.themeColor)}">
            ${masked ? `<div class="spoiler-hint"><span>核心反转 · 点击查看详情</span></div>` : ''}
            <div class="story-top">
              <span class="story-code">${esc(s.dungeonCode)}</span>
              <div class="badge-row">
                <span class="rank-badge rank-${esc(s.rank)}">${esc(s.rank)}</span>
                <span class="faction-badge">${esc(s.faction)}</span>
                ${isFav ? '<span class="faction-badge" style="color:#fbbf24;border-color:rgba(251,191,36,0.4)">★ 收藏</span>' : ''}
                ${isRev ? '<span class="faction-badge" style="color:#34d399;border-color:rgba(16,185,129,0.4)">✓ 已复盘</span>' : ''}
              </div>
            </div>
            <div class="spoiler-body">
              <h3>${esc(s.title)}</h3>
              <p class="story-hook">${esc(s.hook)}</p>
            </div>
            <div class="story-footer">
              <div class="tag-list">${tagsHtml}</div>
              <span class="story-chapter">${esc(s.chapter)}</span>
            </div>
          </article>
        `;
      }).join('');

      return `
        <section class="stage-section" id="${esc(stg.id)}" data-stage-id="${esc(stg.id)}" style="--stage-color:${esc(stg.themeColor)}">
          <div class="stage-banner">
            <div class="stage-banner-img-wrap">
              <img class="stage-banner-img" src="${esc(stg.image)}" alt="${esc(stg.title)}概念画" loading="lazy" />
              <div class="stage-banner-overlay">
                <div class="stage-meta-top">
                  <span class="stage-num">STAGE 0${stg.index}</span>
                  <span class="stage-vol">${esc(stg.volume)} · ${esc(stg.chapterRange)}</span>
                  <span class="stage-realm">${esc(stg.realm)}</span>
                </div>
                <h2 class="stage-title">${esc(stg.title)} — ${esc(stg.subtitle)}</h2>
                <p class="stage-summary">${esc(stg.summary)}</p>
              </div>
            </div>
          </div>
          <div class="stories-grid">${cardsHtml}</div>
        </section>
      `;
    }).join('');

    container.querySelectorAll('.story-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.storyId;
        state.unlockedSpoilers.add(id);
        openStoryModal(id);
        if (window.LingjingSound) window.LingjingSound.playChime();
      });
    });
  }

  function openStoryModal(storyId) {
    const idx = DATA.stories.findIndex(s => s.id === storyId);
    if (idx < 0) return;
    const s = DATA.stories[idx];
    const stg = DATA.stages.find(x => x.id === s.stageId);
    const linkedQuotes = (s.quoteIds || [])
      .map(qid => DATA.quotes.find(q => q.id === qid))
      .filter(Boolean);

    const isRev = state.reviewedStories.has(s.id);
    const isFav = state.favStories.has(s.id);

    const body = document.getElementById('modal-body');
    const backdrop = document.getElementById('modal-backdrop');
    if (!body || !backdrop) return;

    const prevId = idx > 0 ? DATA.stories[idx - 1].id : null;
    const nextId = idx < DATA.stories.length - 1 ? DATA.stories[idx + 1].id : null;

    body.innerHTML = `
      <div class="badge-row" style="margin-bottom:10px;">
        <span class="stage-num" style="background:${esc(stg ? stg.themeColor : '#38bdf8')}">STAGE 0${stg ? stg.index : 1}</span>
        <span class="rank-badge rank-${esc(s.rank)}">${esc(s.dungeonCode)} · ${esc(s.rank)}</span>
        <span class="faction-badge">${esc(s.faction)}</span>
        <span class="story-chapter">${esc(s.chapter)}</span>
      </div>
      <h2 style="margin:0 0 8px;font-size:22px;line-height:1.35;">${esc(s.title)}</h2>
      <div class="tag-list" style="margin-bottom:14px;">
        ${s.tags.map(t => `<span class="tag-chip tag-${esc(t)}">${esc(t)}</span>`).join('')}
      </div>
      <div class="modal-section-lbl">一句话钩子</div>
      <p style="margin:0;color:#e2e8f0;font-weight:600;">${esc(s.hook)}</p>
      <div class="modal-section-lbl">完整剧情复盘</div>
      <p style="margin:0;color:#cbd5e1;font-size:14.5px;line-height:1.8;">${esc(s.summary)}</p>
      <div class="modal-section-lbl">高光看点与余韵</div>
      <p style="margin:0;color:#93c5fd;font-size:14px;line-height:1.75;">${esc(s.highlight)}</p>
      ${linkedQuotes.length ? `
        <div class="modal-section-lbl">关联原著金句</div>
        ${linkedQuotes.map(q => `
          <div class="modal-quote-box">
            <div style="font-size:14.5px;font-weight:600;color:#fff;margin-bottom:6px;">「${esc(q.text)}」</div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:#94a3b8;">
              <span>—— ${esc(q.speaker)}（${esc(q.chapter)}）</span>
              <button class="icon-btn modal-copy-quote" data-text="${esc(q.text)}">复制金句</button>
            </div>
          </div>
        `).join('')}
      ` : ''}
      <div class="modal-actions">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="ctrl-btn ${isRev ? 'sound-on' : ''}" id="modal-toggle-rev">${isRev ? '✓ 已复盘' : '标记已复盘'}</button>
          <button class="ctrl-btn ${isFav ? 'active' : ''}" id="modal-toggle-fav">${isFav ? '★ 已收藏' : '☆ 收藏故事'}</button>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="ctrl-btn" id="modal-prev" ${prevId ? '' : 'disabled style="opacity:0.35;cursor:not-allowed"'}>← 上一段</button>
          <button class="ctrl-btn" id="modal-next" ${nextId ? '' : 'disabled style="opacity:0.35;cursor:not-allowed"'}>下一段 →</button>
        </div>
      </div>
    `;

    body.querySelectorAll('.modal-copy-quote').forEach(btn => {
      btn.addEventListener('click', () => copyText(btn.dataset.text));
    });

    const revBtn = document.getElementById('modal-toggle-rev');
    if (revBtn) revBtn.addEventListener('click', () => {
      if (state.reviewedStories.has(s.id)) state.reviewedStories.delete(s.id);
      else state.reviewedStories.add(s.id);
      savePersisted();
      updateStatsHUD();
      renderTimeline();
      openStoryModal(s.id);
      showToast(state.reviewedStories.has(s.id) ? '已标记为复盘完成' : '已取消复盘标记');
    });

    const favBtn = document.getElementById('modal-toggle-fav');
    if (favBtn) favBtn.addEventListener('click', () => {
      if (state.favStories.has(s.id)) state.favStories.delete(s.id);
      else state.favStories.add(s.id);
      savePersisted();
      updateStatsHUD();
      renderTimeline();
      openStoryModal(s.id);
      showToast(state.favStories.has(s.id) ? '已加入故事收藏夹' : '已移除收藏');
    });

    const prevBtn = document.getElementById('modal-prev');
    if (prevBtn && prevId) prevBtn.addEventListener('click', () => openStoryModal(prevId));
    const nextBtn = document.getElementById('modal-next');
    if (nextBtn && nextId) nextBtn.addEventListener('click', () => openStoryModal(nextId));

    backdrop.classList.add('open');
  }

  function renderGacha() {
    const q = DATA.quotes.find(x => x.id === state.gachaQuoteId) || DATA.quotes[0];
    const txtEl = document.getElementById('gacha-text');
    const metaEl = document.getElementById('gacha-meta-left');
    const catEl = document.getElementById('gacha-cat');
    if (txtEl) txtEl.textContent = `「${q.text}」`;
    if (metaEl) metaEl.textContent = `—— ${q.speaker} · ${q.chapter}｜${q.context}`;
    if (catEl) catEl.textContent = `灵境语录终端 · ${q.category}`;
  }

  function drawRandomQuote() {
    const pool = state.spoilerShield ? DATA.quotes.filter(q => !q.spoiler) : DATA.quotes;
    const list = pool.length ? pool : DATA.quotes;
    let pick = list[Math.floor(Math.random() * list.length)];
    if (list.length > 1 && pick.id === state.gachaQuoteId) {
      pick = list[(list.indexOf(pick) + 1) % list.length];
    }
    state.gachaQuoteId = pick.id;
    renderGacha();
    if (window.LingjingSound) window.LingjingSound.playChime();
  }

  function renderQuotes() {
    const grid = document.getElementById('quotes-grid');
    const countEl = document.getElementById('quote-result-count');
    if (!grid) return;
    const kw = state.quoteQuery.trim().toLowerCase();

    const list = DATA.quotes.filter(q => {
      if (state.quoteCat !== '全部' && q.category !== state.quoteCat) return false;
      if (state.quoteFavOnly && !state.favQuotes.has(q.id)) return false;
      if (kw) {
        const hay = `${q.text} ${q.speaker} ${q.chapter} ${q.context} ${q.category}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    if (countEl) countEl.textContent = `显示 ${list.length} / ${DATA.quotes.length} 条金句`;
    if (list.length === 0) {
      grid.innerHTML = `<div class="empty-state">没有找到匹配的金句，试试切换标签或清空搜索。</div>`;
      return;
    }

    grid.innerHTML = list.map(q => {
      const isFav = state.favQuotes.has(q.id);
      const masked = state.spoilerShield && q.spoiler && !state.unlockedSpoilers.has(q.id);
      return `
        <article class="quote-card ${masked ? 'spoiler-masked' : ''}" data-quote-id="${esc(q.id)}">
          ${masked ? `<div class="spoiler-hint" data-unlock-q="${esc(q.id)}" style="cursor:pointer;"><span>剧透金句 · 点击解密</span></div>` : ''}
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span class="tag-chip tag-${esc(q.category)}">${esc(q.category)}</span>
            <span class="story-chapter">${esc(q.chapter)}</span>
          </div>
          <div class="spoiler-body">
            <p class="quote-body">「${esc(q.text)}」</p>
            <p class="quote-context">${esc(q.context)}</p>
          </div>
          <div class="quote-foot">
            <span>—— ${esc(q.speaker)}</span>
            <div style="display:flex;gap:6px;">
              <button class="icon-btn btn-copy-q" data-text="${esc(q.text)}">复制</button>
              <button class="icon-btn btn-fav-q ${isFav ? 'saved' : ''}" data-qid="${esc(q.id)}">${isFav ? '★ 已藏' : '☆ 收藏'}</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-unlock-q]').forEach(el => {
      el.addEventListener('click', () => {
        state.unlockedSpoilers.add(el.dataset.unlockQ);
        renderQuotes();
      });
    });

    grid.querySelectorAll('.btn-copy-q').forEach(btn => {
      btn.addEventListener('click', () => copyText(btn.dataset.text));
    });

    grid.querySelectorAll('.btn-fav-q').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.qid;
        if (state.favQuotes.has(id)) state.favQuotes.delete(id);
        else state.favQuotes.add(id);
        savePersisted();
        updateStatsHUD();
        renderQuotes();
        showToast(state.favQuotes.has(id) ? '已收藏这条原著金句' : '已取消收藏');
      });
    });
  }

  function renderCharacters() {
    const grid = document.getElementById('chars-grid');
    if (!grid) return;
    const list = DATA.characters.filter(c => state.charFaction === '全部' || c.faction === state.charFaction);

    grid.innerHTML = list.map(c => `
      <article class="char-card" data-char-id="${esc(c.id)}">
        <div class="char-head">
          <div style="display:flex;align-items:center;gap:12px;">
            <div class="char-avatar">${esc(c.name.slice(0, 1))}</div>
            <div>
              <h3 class="char-name">${esc(c.name)}</h3>
              <div class="char-alias">${esc(c.alias)}</div>
            </div>
          </div>
          <span class="faction-badge">${esc(c.faction)}</span>
        </div>
        <div class="char-prof">${esc(c.profession)}</div>
        <div style="font-size:12.5px;color:#94a3b8;">${esc(c.org)}</div>
        <div class="tag-list">${c.tags.map(t => `<span class="tag-chip">${esc(t)}</span>`).join('')}</div>
        <p class="char-quote">${esc(c.signatureQuote)}</p>
      </article>
    `).join('');

    grid.querySelectorAll('.char-card').forEach(card => {
      card.addEventListener('click', () => {
        openCharModal(card.dataset.charId);
        if (window.LingjingSound) window.LingjingSound.playChime();
      });
    });
  }

  function openCharModal(charId) {
    const c = DATA.characters.find(x => x.id === charId);
    if (!c) return;
    const body = document.getElementById('modal-body');
    const backdrop = document.getElementById('modal-backdrop');
    if (!body || !backdrop) return;

    const relStories = (c.relatedStories || [])
      .map(sid => DATA.stories.find(s => s.id === sid))
      .filter(Boolean);

    body.innerHTML = `
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px;">
        <div class="char-avatar" style="width:54px;height:54px;font-size:22px;">${esc(c.name.slice(0, 1))}</div>
        <div>
          <h2 style="margin:0;font-size:22px;">${esc(c.name)} <span style="font-size:14px;color:var(--accent);font-weight:500;">${esc(c.alias)}</span></h2>
          <div style="font-size:13px;color:var(--text-secondary);margin-top:3px;">${esc(c.org)} · ${esc(c.faction)}阵营</div>
        </div>
      </div>
      <div class="char-prof" style="margin-bottom:12px;">职业序列：${esc(c.profession)}</div>
      <div class="modal-section-lbl">人物档案</div>
      <p style="margin:0;color:#cbd5e1;font-size:14.5px;line-height:1.8;">${esc(c.bio)}</p>
      <div class="modal-section-lbl">核心羁绊与魅力</div>
      <p style="margin:0;color:#93c5fd;font-size:14px;line-height:1.75;">${esc(c.bond)}</p>
      <div class="modal-section-lbl">代表台词</div>
      <div class="modal-quote-box">
        <div style="font-size:15px;font-weight:600;color:#fff;">${esc(c.signatureQuote)}</div>
      </div>
      ${relStories.length ? `
        <div class="modal-section-lbl">关联高光名场面（点击直达复盘）</div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
          ${relStories.map(s => `
            <button class="ctrl-btn jump-story-btn" data-sid="${esc(s.id)}" style="justify-content:space-between;width:100%;text-align:left;padding:10px 14px;">
              <span>${esc(s.title)}</span>
              <span class="story-chapter">${esc(s.chapter)} →</span>
            </button>
          `).join('')}
        </div>
      ` : ''}
    `;

    body.querySelectorAll('.jump-story-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.sid;
        state.unlockedSpoilers.add(sid);
        openStoryModal(sid);
      });
    });

    backdrop.classList.add('open');
  }

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.querySelectorAll('.view-panel').forEach(p => {
      p.classList.toggle('active', p.id === `view-${tab}`);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setupScrollSpy() {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (state.activeTab !== 'timeline' || ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const sections = document.querySelectorAll('.stage-section');
        let current = state.activeStageId;
        sections.forEach(sec => {
          const rect = sec.getBoundingClientRect();
          if (rect.top <= 180) current = sec.dataset.stageId;
        });
        if (current && current !== state.activeStageId) {
          setActiveStageHUD(current);
        }
        ticking = false;
      });
    }, { passive: true });
  }

  function bindEvents() {
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        switchTab(btn.dataset.tab);
        if (window.LingjingSound) window.LingjingSound.playChime();
      });
    });

    const brand = document.getElementById('brand-home');
    if (brand) brand.addEventListener('click', () => switchTab('timeline'));

    const spoilerBtn = document.getElementById('btn-spoiler');
    if (spoilerBtn) {
      spoilerBtn.addEventListener('click', () => {
        state.spoilerShield = !state.spoilerShield;
        spoilerBtn.classList.toggle('active', state.spoilerShield);
        spoilerBtn.textContent = state.spoilerShield ? '🛡️ 防剧透：开启' : '🛡️ 防剧透：关闭';
        renderPrehistory();
        renderTimeline();
        renderQuotes();
        showToast(state.spoilerShield ? '已开启核心反转防剧透遮罩' : '已解除全局防剧透遮罩');
      });
    }

    const soundBtn = document.getElementById('btn-sound');
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        if (!window.LingjingSound) return;
        const on = window.LingjingSound.toggle();
        soundBtn.classList.toggle('sound-on', on);
        soundBtn.textContent = on ? '🔊 夜雨声景：开' : '🔇 夜雨声景：关';
        showToast(on ? '已开启暗夜细雨与灵境低频声景' : '已静音氛围声景');
      });
    }

    const preBtn = document.getElementById('prehistory-toggle');
    if (preBtn) {
      preBtn.addEventListener('click', () => {
        state.prehistoryOpen = !state.prehistoryOpen;
        renderPrehistory();
      });
    }

    const ctaStart = document.getElementById('cta-start-review');
    if (ctaStart) {
      ctaStart.addEventListener('click', () => {
        const el = document.getElementById('stage-1');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      });
    }

    const ctaQuote = document.getElementById('cta-random-quote');
    if (ctaQuote) {
      ctaQuote.addEventListener('click', () => {
        drawRandomQuote();
        switchTab('quotes');
      });
    }

    // 故事筛选事件
    const sSearch = document.getElementById('story-search');
    if (sSearch) sSearch.addEventListener('input', e => { state.storyQuery = e.target.value; renderTimeline(); });

    document.querySelectorAll('#story-tag-pills .pill').forEach(p => {
      p.addEventListener('click', () => {
        state.storyTag = p.dataset.val;
        document.querySelectorAll('#story-tag-pills .pill').forEach(x => x.classList.toggle('active', x === p));
        renderTimeline();
      });
    });

    const sFac = document.getElementById('story-faction');
    if (sFac) sFac.addEventListener('change', e => { state.storyFaction = e.target.value; renderTimeline(); });

    const sRank = document.getElementById('story-rank');
    if (sRank) sRank.addEventListener('change', e => { state.storyRank = e.target.value; renderTimeline(); });

    const sFav = document.getElementById('story-fav-only');
    if (sFav) sFav.addEventListener('click', () => {
      state.storyFavOnly = !state.storyFavOnly;
      sFav.classList.toggle('active', state.storyFavOnly);
      renderTimeline();
    });

    // 金句抽卡与筛选事件
    const gDraw = document.getElementById('btn-gacha-draw');
    if (gDraw) gDraw.addEventListener('click', drawRandomQuote);

    const gCopy = document.getElementById('btn-gacha-copy');
    if (gCopy) gCopy.addEventListener('click', () => {
      const q = DATA.quotes.find(x => x.id === state.gachaQuoteId);
      if (q) copyText(`「${q.text}」—— ${q.speaker}（${q.chapter}）`);
    });

    const qSearch = document.getElementById('quote-search');
    if (qSearch) qSearch.addEventListener('input', e => { state.quoteQuery = e.target.value; renderQuotes(); });

    document.querySelectorAll('#quote-cat-pills .pill').forEach(p => {
      p.addEventListener('click', () => {
        state.quoteCat = p.dataset.val;
        document.querySelectorAll('#quote-cat-pills .pill').forEach(x => x.classList.toggle('active', x === p));
        renderQuotes();
      });
    });

    const qFav = document.getElementById('quote-fav-only');
    if (qFav) qFav.addEventListener('click', () => {
      state.quoteFavOnly = !state.quoteFavOnly;
      qFav.classList.toggle('active', state.quoteFavOnly);
      renderQuotes();
    });

    // 人物筛选
    document.querySelectorAll('#char-faction-pills .pill').forEach(p => {
      p.addEventListener('click', () => {
        state.charFaction = p.dataset.val;
        document.querySelectorAll('#char-faction-pills .pill').forEach(x => x.classList.toggle('active', x === p));
        renderCharacters();
      });
    });

    // 模态关闭
    const closeBtn = document.getElementById('modal-close');
    const backdrop = document.getElementById('modal-backdrop');
    if (closeBtn && backdrop) {
      closeBtn.addEventListener('click', () => backdrop.classList.remove('open'));
      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) backdrop.classList.remove('open');
      });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape') backdrop.classList.remove('open');
      });
    }
  }

  function init() {
    loadPersisted();
    renderStageRail();
    setActiveStageHUD(DATA.stages[0].id);
    renderPrehistory();
    renderTimeline();
    renderGacha();
    renderQuotes();
    renderCharacters();
    updateStatsHUD();
    bindEvents();
    setupScrollSpy();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
