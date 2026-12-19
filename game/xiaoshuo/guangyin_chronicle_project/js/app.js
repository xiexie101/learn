/* 《光阴之外》编年史与金句典藏 · 主应用逻辑 */
const ARCHIVE = window.GUANGYIN_ARCHIVE;
const STAGE_IMAGES = window.GUANGYIN_STAGE_IMAGES;

/* ---------- Persistence & State ---------- */
const STORAGE_KEY = "guangyin_chronicle_state_v1";

function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { reviewed: {}, notes: {}, favQuotes: {} };
    const parsed = JSON.parse(raw);
    return {
      reviewed: parsed.reviewed || {},
      notes: parsed.notes || {},
      favQuotes: parsed.favQuotes || {}
    };
  } catch (e) {
    return { reviewed: {}, notes: {}, favQuotes: {} };
  }
}

function savePersisted() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      reviewed: state.reviewed,
      notes: state.notes,
      favQuotes: state.favQuotes
    }));
  } catch (e) {}
}

const persisted = loadPersisted();

const state = {
  view: "timeline",
  sourceMode: "all",       // "all" | "original"
  spoilerShield: false,    // false = open by default
  revealedSpoilers: {},    // id -> true
  activeEraId: ARCHIVE.worldEras[1].id,
  activeStageId: ARCHIVE.stages[0].id,
  moodFilter: "all",
  charFilter: null,
  timelineQuery: "",
  quoteFilter: "all",
  quoteQuery: "",
  openStoryId: null,
  blindQuote: null,
  blindRevealed: false,
  reviewed: persisted.reviewed,
  notes: persisted.notes,
  favQuotes: persisted.favQuotes
};

/* ---------- Helpers ---------- */
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toastEl");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isSpoilerBlurred(source, itemId) {
  return state.spoilerShield && source === "supplement" && !state.revealedSpoilers[itemId];
}

function applyStageTheme(stageId) {
  const st = ARCHIVE.stages.find(s => s.id === stageId);
  if (!st) return;
  state.activeStageId = stageId;
  document.documentElement.style.setProperty("--accent", st.accent);
  document.documentElement.style.setProperty("--accent-soft", st.accentSoft);
  AtmoEngine.setAccent(st.accent);
  document.querySelectorAll(".stage-pill").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.stage === stageId);
  });
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast("金句已复制到剪贴板")).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); showToast("金句已复制到剪贴板"); } catch (e) {}
  document.body.removeChild(ta);
}

/* ---------- Rendering ---------- */
function renderStats() {
  const visibleStories = ARCHIVE.stories.filter(s => state.sourceMode === "all" || s.source === "original");
  const visibleQuotes = ARCHIVE.quotes.filter(q => state.sourceMode === "all" || q.source === "original");
  const visibleStages = ARCHIVE.stages.filter(st => state.sourceMode === "all" || st.source === "original");
  const reviewedCount = visibleStories.filter(s => state.reviewed[s.id]).length;

  document.getElementById("reviewCounterText").textContent = `已复盘 ${reviewedCount} / ${visibleStories.length}`;
  document.getElementById("sourceBoundaryHint").textContent = state.sourceMode === "all"
    ? "当前视野：全书完整版（第1–603章原文核验 + 第604–1354章及番外公开资料补全）"
    : "当前视野：仅原文核验模式（严格锁定 Google Drive 原著第 1–603 章）";

  document.getElementById("statsStrip").innerHTML = [
    { n: visibleStages.length, label: "节气大阶段" },
    { n: visibleStories.length, label: "里程碑故事" },
    { n: visibleQuotes.length, label: "典藏金句" },
    { n: ARCHIVE.characters.length, label: "核心人物" },
    { n: `${reviewedCount}/${visibleStories.length}`, label: "复盘打卡" }
  ].map(s => `<div class="stat-chip"><strong>${s.n}</strong><span>${s.label}</span></div>`).join("");
}

function renderEraRuler() {
  const track = document.getElementById("eraTrack");
  track.innerHTML = ARCHIVE.worldEras.map(era => `
    <button type="button" class="era-node ${era.id === state.activeEraId ? "active" : ""}" data-era="${era.id}" style="--node-accent:${era.accent}">
      <div class="era-node-name"><span class="era-dot"></span>${escapeHtml(era.name)}</div>
      <div class="era-node-span">${escapeHtml(era.span)}</div>
    </button>
  `).join("");

  const activeEra = ARCHIVE.worldEras.find(e => e.id === state.activeEraId) || ARCHIVE.worldEras[0];
  const detailBox = document.getElementById("eraDetailBox");
  detailBox.style.borderLeftColor = activeEra.accent;
  detailBox.innerHTML = `<strong style="color:#fff;font-family:var(--font-serif);">${escapeHtml(activeEra.name)}（${escapeHtml(activeEra.span)}）：</strong>${escapeHtml(activeEra.summary)}`;
}

function renderStageNav() {
  const nav = document.getElementById("stageNav");
  const stages = ARCHIVE.stages.filter(st => state.sourceMode === "all" || st.source === "original");
  nav.innerHTML = stages.map(st => `
    <button type="button" class="stage-pill ${st.id === state.activeStageId ? "active" : ""}" data-stage="${st.id}" style="--pill-accent:${st.accent}">
      <span class="stage-pill-term">${escapeHtml(st.solarTerm)}</span>
      <div>
        <div style="font-size:12px;font-weight:600;color:var(--text-primary);">${escapeHtml(st.title.split(" · ")[1] || st.title)}</div>
        <div class="stage-pill-meta">${escapeHtml(st.chapters)}</div>
      </div>
    </button>
  `).join("");
}

function renderTimeline() {
  renderStageNav();
  const container = document.getElementById("timelineContainer");
  const q = state.timelineQuery.trim().toLowerCase();
  const stages = ARCHIVE.stages.filter(st => state.sourceMode === "all" || st.source === "original");

  const charWrap = document.getElementById("activeCharFilterWrap");
  const clearBtn = document.getElementById("clearCharFilterBtn");
  if (state.charFilter) {
    charWrap.classList.remove("hidden");
    clearBtn.textContent = `人物：${state.charFilter} ✕`;
  } else {
    charWrap.classList.add("hidden");
  }

  let totalMatched = 0;
  const htmlParts = stages.map(st => {
    const stories = ARCHIVE.stories.filter(s => {
      if (s.stageId !== st.id) return false;
      if (state.sourceMode === "original" && s.source !== "original") return false;
      if (state.moodFilter !== "all" && s.tag !== state.moodFilter) return false;
      if (state.charFilter && !s.characters.includes(state.charFilter)) return false;
      if (q) {
        const hay = `${s.title} ${s.chapter} ${s.summary} ${s.detail} ${s.takeaway} ${s.characters.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (stories.length === 0) return "";
    totalMatched += stories.length;

    const srcBadge = st.source === "original"
      ? `<span class="badge badge-original">原文核验 · 第1-603章</span>`
      : `<span class="badge badge-supplement">公开资料补全 · 604+</span>`;

    const imgSrc = STAGE_IMAGES[st.image] || "";

    const cardsHtml = stories.map(s => {
      const blurred = isSpoilerBlurred(s.source, s.id);
      const rev = !!state.reviewed[s.id];
      const hasNote = !!(state.notes[s.id] && state.notes[s.id].trim());
      return `
        <article class="story-card ${rev ? "reviewed" : ""} ${blurred ? "spoiler-blurred" : ""}" data-story-id="${s.id}" style="--card-accent:${st.accent}">
          ${blurred ? `<div class="spoiler-veil" data-reveal-id="${s.id}"><span>防剧透已开启 · 604章以后</span><small>点击揭晓此故事卡片</small></div>` : ""}
          <div class="story-card-top">
            <span class="chapter-tag">${escapeHtml(s.chapter)}</span>
            <span class="mood-tag mood-${s.tag}">${escapeHtml(s.tagLabel)}</span>
          </div>
          <div class="spoiler-body" style="display:flex;flex-direction:column;gap:8px;flex:1;">
            <h3>${escapeHtml(s.title)}</h3>
            <p class="story-summary">${escapeHtml(s.summary)}</p>
            <div class="story-takeaway">${escapeHtml(s.takeaway)}</div>
          </div>
          <div class="story-footer">
            <div class="char-mini-list">${s.characters.map(c => `<span class="char-mini">${escapeHtml(c)}</span>`).join("")}</div>
            <span>${rev ? "✓ 已复盘" : ""}${hasNote ? " ✎ 有批注" : ""}</span>
          </div>
        </article>
      `;
    }).join("");

    return `
      <div class="stage-section" id="stage-${st.id}" data-stage-section="${st.id}">
        <div class="stage-banner">
          <div class="stage-banner-media">
            <img src="${imgSrc}" alt="${escapeHtml(st.title)}" loading="lazy">
            <div class="stage-banner-gradient"></div>
            <div class="stage-banner-content">
              <div class="stage-badges">
                ${srcBadge}
                <span class="badge">${escapeHtml(st.chapters)}</span>
                <span class="badge">${escapeHtml(st.realm)}</span>
              </div>
              <div class="stage-title-row">
                <h2>${escapeHtml(st.title)}</h2>
              </div>
              <p class="stage-epigraph">${escapeHtml(st.epigraph)}</p>
            </div>
          </div>
          <div class="stage-overview-bar">
            <span>${escapeHtml(st.overview)}</span>
            <span style="color:var(--text-muted);white-space:nowrap;">疆域：${escapeHtml(st.location)}</span>
          </div>
        </div>
        <div class="cards-grid">${cardsHtml}</div>
      </div>
    `;
  });

  container.innerHTML = totalMatched > 0
    ? htmlParts.join("")
    : `<div class="empty-state">当前筛选条件下未找到匹配的故事节点，试试清空搜索词或切换气质标签。</div>`;
}

function renderQuotes() {
  const container = document.getElementById("quotesContainer");
  const q = state.quoteQuery.trim().toLowerCase();
  const list = ARCHIVE.quotes.filter(item => {
    if (state.sourceMode === "original" && item.source !== "original") return false;
    if (state.quoteFilter === "fav" && !state.favQuotes[item.id]) return false;
    if (state.quoteFilter !== "all" && state.quoteFilter !== "fav" && item.tag !== state.quoteFilter) return false;
    if (q) {
      const hay = `${item.text} ${item.speaker} ${item.chapter} ${item.context}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (list.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">没有符合条件的金句，试试切换筛选条件。</div>`;
    return;
  }

  container.innerHTML = list.map(item => {
    const blurred = isSpoilerBlurred(item.source, item.id);
    const isFav = !!state.favQuotes[item.id];
    const badge = item.source === "original"
      ? `<span class="badge badge-original">原文核验</span>`
      : `<span class="badge badge-supplement">公开补全</span>`;
    return `
      <article class="quote-card ${blurred ? "spoiler-blurred" : ""}" data-quote-id="${item.id}">
        ${blurred ? `<div class="spoiler-veil" data-reveal-id="${item.id}"><span>防剧透 · 604+ 金句</span><small>点击揭晓</small></div>` : ""}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          ${badge}
          <span class="chapter-tag">${escapeHtml(item.chapter)}</span>
        </div>
        <div class="spoiler-body" style="display:flex;flex-direction:column;gap:10px;flex:1;">
          <p class="quote-text">“${escapeHtml(item.text)}”</p>
          <div class="quote-context">${escapeHtml(item.context)}</div>
        </div>
        <div class="quote-meta">
          <span>—— ${escapeHtml(item.speaker)}</span>
          <div class="quote-actions">
            <button type="button" class="icon-btn ${isFav ? "fav" : ""}" data-fav-quote="${item.id}">${isFav ? "♥ 已藏" : "♡ 收藏"}</button>
            <button type="button" class="icon-btn" data-copy-quote="${item.id}">复制</button>
            <button type="button" class="icon-btn" data-jump-stage="${item.stageId}">看阶段</button>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function renderCharacters() {
  const container = document.getElementById("charsContainer");
  const chars = ARCHIVE.characters.filter(c => state.sourceMode === "all" || c.source === "original");

  container.innerHTML = chars.map(c => {
    const blurred = isSpoilerBlurred(c.source, c.id);
    const badge = c.source === "original"
      ? `<span class="badge badge-original">原文核心</span>`
      : `<span class="badge badge-supplement">后半部真相</span>`;
    return `
      <article class="char-card ${blurred ? "spoiler-blurred" : ""}">
        ${blurred ? `<div class="spoiler-veil" data-reveal-id="${c.id}"><span>防剧透 · 核心真相人物</span><small>点击揭晓</small></div>` : ""}
        <div class="char-head">
          <div class="char-avatar" style="background:linear-gradient(135deg, ${c.accent}55, #0b1117);border-color:${c.accent};">${escapeHtml(c.name[0])}</div>
          <div style="flex:1;">
            <div class="char-name">${escapeHtml(c.name)}</div>
            <div class="char-title">${escapeHtml(c.title)}</div>
          </div>
          ${badge}
        </div>
        <div class="spoiler-body" style="display:flex;flex-direction:column;gap:8px;flex:1;">
          <p style="font-size:13px;color:var(--text-primary);">${escapeHtml(c.bond)}</p>
          <p style="font-size:12px;color:var(--text-secondary);flex:1;">${escapeHtml(c.arc)}</p>
          <div class="char-quote" style="border-left-color:${c.accent};">“${escapeHtml(c.signatureQuote)}”</div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;">
          <span style="font-size:11px;color:var(--text-muted);">定位：${escapeHtml(c.role)}</span>
          <button type="button" class="pill-btn" data-filter-char="${escapeHtml(c.name)}">查看TA的故事线 →</button>
        </div>
      </article>
    `;
  }).join("");
}

function renderNotebook() {
  const total = ARCHIVE.stories.length;
  const done = ARCHIVE.stories.filter(s => state.reviewed[s.id]).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById("nbProgressText").textContent = `你已复盘 ${done} / ${total} 个故事节点（完成度 ${pct}%）`;
  document.getElementById("nbProgressFill").style.width = `${pct}%`;

  const notesEl = document.getElementById("nbNotesList");
  const notedStories = ARCHIVE.stories.filter(s => state.notes[s.id] && state.notes[s.id].trim());
  notesEl.innerHTML = notedStories.length
    ? notedStories.map(s => `
        <div class="story-card" data-story-id="${s.id}" style="padding:12px 14px;">
          <div style="display:flex;justify-content:space-between;font-size:12px;">
            <strong>${escapeHtml(s.title)}</strong>
            <span class="chapter-tag">${escapeHtml(s.chapter)}</span>
          </div>
          <p style="font-size:13px;color:var(--text-secondary);white-space:pre-wrap;">${escapeHtml(state.notes[s.id])}</p>
        </div>
      `).join("")
    : `<div class="empty-state" style="padding:24px;">还没有写过故事批注。点击时间线中的任意故事卡片，即可记录你的复盘感悟。</div>`;

  const favEl = document.getElementById("nbFavQuotesList");
  const favList = ARCHIVE.quotes.filter(q => state.favQuotes[q.id]);
  favEl.innerHTML = favList.length
    ? favList.map(q => `
        <div class="quote-card" style="padding:14px;">
          <p class="quote-text" style="font-size:14px;">“${escapeHtml(q.text)}”</p>
          <div class="quote-meta">
            <span>—— ${escapeHtml(q.speaker)} · ${escapeHtml(q.chapter)}</span>
            <button type="button" class="icon-btn fav" data-fav-quote="${q.id}">移除</button>
          </div>
        </div>
      `).join("")
    : `<div class="empty-state" style="padding:24px;">还没有收藏金句。在「金句典藏」页面点击 ♡ 收藏喜欢的句子。</div>`;
}

function renderAll() {
  renderStats();
  renderEraRuler();
  if (state.view === "timeline") renderTimeline();
  if (state.view === "quotes") renderQuotes();
  if (state.view === "characters") renderCharacters();
  if (state.view === "notebook") renderNotebook();
}

function switchView(viewName) {
  state.view = viewName;
  document.querySelectorAll(".nav-tab").forEach(t => t.classList.toggle("active", t.dataset.view === viewName));
  ["timeline", "quotes", "characters", "notebook"].forEach(v => {
    document.getElementById(`view-${v}`).classList.toggle("hidden", v !== viewName);
  });
  SoundEngine.playChime();
  renderAll();
}

/* ---------- Story Drawer ---------- */
function openStoryDrawer(storyId) {
  const s = ARCHIVE.stories.find(x => x.id === storyId);
  if (!s) return;
  const st = ARCHIVE.stages.find(x => x.id === s.stageId);
  state.openStoryId = storyId;
  applyStageTheme(s.stageId);

  const srcBadge = s.source === "original"
    ? `<span class="badge badge-original">原文核验</span>`
    : `<span class="badge badge-supplement">公开资料补全</span>`;

  document.getElementById("drawerBadges").innerHTML = `
    ${srcBadge}
    <span class="badge">${escapeHtml(s.chapter)}</span>
    <span class="mood-tag mood-${s.tag}">${escapeHtml(s.tagLabel)}</span>
  `;
  document.getElementById("drawerTitle").textContent = s.title;

  const relatedQuotes = ARCHIVE.quotes.filter(q => q.stageId === s.stageId && (state.sourceMode === "all" || q.source === "original")).slice(0, 3);

  document.getElementById("drawerBody").innerHTML = `
    <div style="font-size:13px;color:var(--text-muted);">所属阶段：${escapeHtml(st ? st.title : "")}</div>
    <p style="font-size:15px;color:#f1f5f9;">${escapeHtml(s.summary)}</p>
    <div style="padding:14px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid var(--border-subtle);font-size:13.5px;color:var(--text-secondary);line-height:1.8;">
      ${escapeHtml(s.detail)}
    </div>
    <div class="story-takeaway" style="font-size:13px;">✦ 光阴印记：${escapeHtml(s.takeaway)}</div>
    <div>
      <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">涉及核心人物（点击筛选TA的故事线）</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${s.characters.map(c => `<button type="button" class="pill-btn" data-filter-char="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("")}
      </div>
    </div>
    ${relatedQuotes.length ? `
      <div>
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">同阶段精选金句</div>
        ${relatedQuotes.map(q => `<div class="char-quote" style="margin-bottom:8px;">“${escapeHtml(q.text)}” <span style="font-size:11px;color:var(--text-muted);">—— ${escapeHtml(q.speaker)}</span></div>`).join("")}
      </div>
    ` : ""}
  `;

  const revBtn = document.getElementById("drawerReviewBtn");
  const isRev = !!state.reviewed[storyId];
  revBtn.textContent = isRev ? "✓ 已复盘" : "标记已复盘";
  revBtn.classList.toggle("active", isRev);

  document.getElementById("drawerNoteArea").value = state.notes[storyId] || "";
  document.getElementById("storyDrawer").classList.add("open");
  SoundEngine.playChime(3);
}

function closeStoryDrawer() {
  document.getElementById("storyDrawer").classList.remove("open");
  state.openStoryId = null;
}

/* ---------- Blind Box Quiz ---------- */
function drawBlindQuote() {
  const pool = ARCHIVE.quotes.filter(q => {
    if (state.sourceMode === "original" && q.source !== "original") return false;
    if (state.spoilerShield && q.source === "supplement") return false;
    return true;
  });
  if (!pool.length) {
    showToast("当前模式下没有可抽取的金句");
    return;
  }
  let pick = pool[Math.floor(Math.random() * pool.length)];
  if (state.blindQuote && pool.length > 1 && pick.id === state.blindQuote.id) {
    pick = pool[(pool.indexOf(pick) + 1) % pool.length];
  }
  state.blindQuote = pick;
  state.blindRevealed = false;
  document.getElementById("blindQuoteText").textContent = `“${pick.text}”`;
  const ans = document.getElementById("blindAnswerBox");
  ans.className = "blind-answer hidden-ans";
  ans.innerHTML = "✦ 点击翻牌揭晓说话人、出处章节与语境";
  document.getElementById("blindModal").classList.add("open");
  SoundEngine.playChime(4);
}

function revealBlindQuote() {
  if (!state.blindQuote || state.blindRevealed) return;
  state.blindRevealed = true;
  const q = state.blindQuote;
  const ans = document.getElementById("blindAnswerBox");
  ans.className = "blind-answer";
  ans.innerHTML = `
    <div style="color:#f4cb77;font-weight:700;margin-bottom:4px;">${escapeHtml(q.speaker)} · ${escapeHtml(q.chapter)}</div>
    <div>${escapeHtml(q.context)}</div>
  `;
  SoundEngine.playChime(6);
}

/* ---------- Event Listeners ---------- */
document.getElementById("brandHome").addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.querySelectorAll(".nav-tab").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

document.getElementById("sourceToggleBtn").addEventListener("click", (e) => {
  state.sourceMode = state.sourceMode === "all" ? "original" : "all";
  e.currentTarget.textContent = state.sourceMode === "all" ? "双源：全书完整" : "双源：仅原文 1-603";
  e.currentTarget.classList.toggle("active", state.sourceMode === "original");
  SoundEngine.playChime(1);
  renderAll();
});

document.getElementById("spoilerToggleBtn").addEventListener("click", (e) => {
  state.spoilerShield = !state.spoilerShield;
  e.currentTarget.textContent = state.spoilerShield ? "防剧透：开" : "防剧透：关";
  e.currentTarget.classList.toggle("active", state.spoilerShield);
  SoundEngine.playChime(5);
  showToast(state.spoilerShield ? "已开启 604+ 防剧透遮罩，单卡点击可逐条揭晓" : "已关闭防剧透遮罩");
  renderAll();
});

document.getElementById("blindBoxBtn").addEventListener("click", drawBlindQuote);
document.getElementById("closeBlindBtn").addEventListener("click", () => document.getElementById("blindModal").classList.remove("open"));
document.getElementById("blindAnswerBox").addEventListener("click", revealBlindQuote);
document.getElementById("blindNextBtn").addEventListener("click", drawBlindQuote);
document.getElementById("blindJumpBtn").addEventListener("click", () => {
  if (!state.blindQuote) return;
  const targetStage = state.blindQuote.stageId;
  document.getElementById("blindModal").classList.remove("open");
  state.charFilter = null;
  state.moodFilter = "all";
  state.timelineQuery = "";
  document.getElementById("timelineSearch").value = "";
  switchView("timeline");
  applyStageTheme(targetStage);
  setTimeout(() => {
    const el = document.getElementById(`stage-${targetStage}`);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }, 60);
});

document.getElementById("audioToggleBtn").addEventListener("click", (e) => {
  const on = SoundEngine.toggle();
  e.currentTarget.textContent = on ? "🔊 氛围音" : "🔇 氛围音";
  e.currentTarget.classList.toggle("active", on);
});

document.getElementById("volSlider").addEventListener("input", (e) => {
  SoundEngine.setVolume(Number(e.target.value) / 100);
});

document.getElementById("eraTrack").addEventListener("click", (e) => {
  const btn = e.target.closest(".era-node");
  if (!btn) return;
  state.activeEraId = btn.dataset.era;
  SoundEngine.playChime(0);
  renderEraRuler();
});

document.getElementById("stageNav").addEventListener("click", (e) => {
  const btn = e.target.closest(".stage-pill");
  if (!btn) return;
  const sid = btn.dataset.stage;
  applyStageTheme(sid);
  SoundEngine.playChime(2);
  const target = document.getElementById(`stage-${sid}`);
  if (target) target.scrollIntoView({ behavior: "smooth" });
});

document.getElementById("timelineSearch").addEventListener("input", (e) => {
  state.timelineQuery = e.target.value;
  renderTimeline();
});

document.getElementById("moodFilterPills").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-mood]");
  if (!btn) return;
  state.moodFilter = btn.dataset.mood;
  document.querySelectorAll("#moodFilterPills .pill-btn").forEach(b => b.classList.toggle("active", b === btn));
  renderTimeline();
});

document.getElementById("clearCharFilterBtn").addEventListener("click", () => {
  state.charFilter = null;
  renderTimeline();
});

document.getElementById("quoteSearch").addEventListener("input", (e) => {
  state.quoteQuery = e.target.value;
  renderQuotes();
});

document.getElementById("quoteFilterPills").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-qfilter]");
  if (!btn) return;
  state.quoteFilter = btn.dataset.qfilter;
  document.querySelectorAll("#quoteFilterPills .pill-btn").forEach(b => b.classList.toggle("active", b === btn));
  renderQuotes();
});

// Delegated click handler for cards, spoilers, favorites, copy, char filter
document.addEventListener("click", (e) => {
  const reveal = e.target.closest("[data-reveal-id]");
  if (reveal) {
    e.stopPropagation();
    state.revealedSpoilers[reveal.dataset.revealId] = true;
    SoundEngine.playChime(5);
    renderAll();
    return;
  }

  const favBtn = e.target.closest("[data-fav-quote]");
  if (favBtn) {
    e.stopPropagation();
    const qid = favBtn.dataset.favQuote;
    if (state.favQuotes[qid]) delete state.favQuotes[qid];
    else state.favQuotes[qid] = true;
    savePersisted();
    SoundEngine.playChime(6);
    renderAll();
    return;
  }

  const copyBtn = e.target.closest("[data-copy-quote]");
  if (copyBtn) {
    e.stopPropagation();
    const q = ARCHIVE.quotes.find(x => x.id === copyBtn.dataset.copyQuote);
    if (q) copyText(`“${q.text}” —— ${q.speaker}（《光阴之外》${q.chapter}）`);
    return;
  }

  const jumpBtn = e.target.closest("[data-jump-stage]");
  if (jumpBtn) {
    e.stopPropagation();
    const sid = jumpBtn.dataset.jumpStage;
    switchView("timeline");
    applyStageTheme(sid);
    setTimeout(() => {
      const el = document.getElementById(`stage-${sid}`);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }, 60);
    return;
  }

  const charBtn = e.target.closest("[data-filter-char]");
  if (charBtn) {
    e.stopPropagation();
    state.charFilter = charBtn.dataset.filterChar;
    closeStoryDrawer();
    switchView("timeline");
    showToast(`已筛选人物「${state.charFilter}」的故事线`);
    return;
  }

  const storyCard = e.target.closest("[data-story-id]");
  if (storyCard) {
    openStoryDrawer(storyCard.dataset.storyId);
  }
});

// Drawer events
document.getElementById("closeDrawerBtn").addEventListener("click", closeStoryDrawer);
document.getElementById("storyDrawer").addEventListener("click", (e) => {
  if (e.target.id === "storyDrawer") closeStoryDrawer();
});

document.getElementById("drawerReviewBtn").addEventListener("click", (e) => {
  if (!state.openStoryId) return;
  const id = state.openStoryId;
  if (state.reviewed[id]) delete state.reviewed[id];
  else state.reviewed[id] = true;
  savePersisted();
  const isRev = !!state.reviewed[id];
  e.currentTarget.textContent = isRev ? "✓ 已复盘" : "标记已复盘";
  e.currentTarget.classList.toggle("active", isRev);
  SoundEngine.playChime(isRev ? 6 : 1);
  renderAll();
});

document.getElementById("drawerNoteArea").addEventListener("input", (e) => {
  if (!state.openStoryId) return;
  state.notes[state.openStoryId] = e.target.value;
  savePersisted();
  renderStats();
});

// Export & Import JSON notes
document.getElementById("exportNotesBtn").addEventListener("click", () => {
  const payload = JSON.stringify({
    exportedAt: new Date().toISOString(),
    reviewed: state.reviewed,
    notes: state.notes,
    favQuotes: state.favQuotes
  }, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "guangyin_review_notes.json";
  a.click();
  URL.revokeObjectURL(url);
  showToast("复盘笔记已导出为 JSON");
});

document.getElementById("importNotesBtn").addEventListener("click", () => {
  document.getElementById("importNotesInput").click();
});

document.getElementById("importNotesInput").addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      state.reviewed = Object.assign({}, state.reviewed, data.reviewed || {});
      state.notes = Object.assign({}, state.notes, data.notes || {});
      state.favQuotes = Object.assign({}, state.favQuotes, data.favQuotes || {});
      savePersisted();
      renderAll();
      showToast("复盘笔记导入成功");
    } catch (err) {
      showToast("导入失败：请检查 JSON 格式");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

// ESC closes modal/drawer
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeStoryDrawer();
    document.getElementById("blindModal").classList.remove("open");
  }
});

// Init
AtmoEngine.start();
applyStageTheme(ARCHIVE.stages[0].id);
renderAll();
