const STORAGE_KEY = "guangyin_manga_reader_state_v1";

const dom = {
  chapterSelect: document.getElementById("chapter-select"),
  pageIndicator: document.getElementById("page-indicator"),
  stage: document.getElementById("stage"),
  btnPrev: document.getElementById("btn-prev"),
  btnNext: document.getElementById("btn-next"),
  btnMode: document.getElementById("btn-mode"),
  btnWarm: document.getElementById("btn-warm"),
  btnGlossary: document.getElementById("btn-glossary"),
  btnHud: document.getElementById("btn-hud"),
  excerptFab: document.getElementById("excerpt-fab"),
  excerptDrawer: document.getElementById("excerpt-drawer"),
  drawerSubtitle: document.getElementById("drawer-subtitle"),
  drawerBody: document.getElementById("drawer-body"),
  btnCloseDrawer: document.getElementById("btn-close-drawer"),
};

const state = {
  manifest: null,
  chapterId: null,
  storyboard: null,
  items: [], // 扁平化页面序列：[...comicPages, glossaryCard]
  spreads: [], // 按单/双页分组后的翻页单元
  spreadIndex: 0,
  mode: "double", // "double" | "single"
  warmFilter: true,
  drawerOpen: false,
  hudHidden: false,
};

function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function loadSavedState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveState() {
  const activeSpread = state.spreads[state.spreadIndex] || [];
  const primaryItemIndex = activeSpread[0] ?? 0;
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      chapterId: state.chapterId,
      itemIndex: primaryItemIndex,
      mode: state.mode,
      warmFilter: state.warmFilter,
    })
  );
}

/**
 * 构建当前章节的翻页单元（spreads）：
 * - 单页模式：每页独立
 * - 双页模式：若有第 0 页（卷首索引）则单页居中；正片两两配对；章末图鉴卡独立居中
 */
function rebuildSpreads(anchorItemIndex = 0) {
  const spreads = [];
  const items = state.items;

  if (state.mode === "single") {
    for (let i = 0; i < items.length; i += 1) spreads.push([i]);
  } else {
    let i = 0;
    while (i < items.length) {
      const curr = items[i];
      if (curr.kind === "glossary" || curr.page?.page_no === 0) {
        spreads.push([i]);
        i += 1;
        continue;
      }
      const next = items[i + 1];
      if (next && next.kind === "comic") {
        spreads.push([i, i + 1]);
        i += 2;
      } else {
        spreads.push([i]);
        i += 1;
      }
    }
  }

  state.spreads = spreads;
  const matched = spreads.findIndex((pair) => pair.includes(anchorItemIndex));
  state.spreadIndex = matched >= 0 ? matched : 0;
}

function createPendingPlaceholder(page, imgSrc) {
  const wrap = document.createElement("div");
  wrap.className = "pending-sheet";
  const pageTag = String(page.page_no).padStart(2, "0");

  const panelsHtml = (page.panels || [])
    .map((p) => {
      const bubbles = (p.bubbles || [])
        .map((b) => `【${escapeHtml(b.speaker)}】${escapeHtml(b.text)}`)
        .join(" / ");
      return `
        <div class="pending-panel">
          <div class="pending-shot">格 ${p.index} · ${escapeHtml(p.shot)}</div>
          <div>${escapeHtml(p.visual)}</div>
          ${bubbles ? `<div class="pending-bubbles">${bubbles}</div>` : ""}
        </div>`;
    })
    .join("");

  wrap.innerHTML = `
    <div class="pending-header">
      <span class="pending-title">Page ${pageTag}</span>
      <span class="pending-tag">待出图占位 · ${page.panel_count} 格</span>
    </div>
    <div class="pending-panels">${panelsHtml}</div>
    <div class="pending-footer">期望文件路径：${escapeHtml(imgSrc)}</div>
  `;
  return wrap;
}

function createComicSheetElement(item, isPrimary) {
  const page = item.page;
  const pageTag = String(page.page_no).padStart(2, "0");
  const imgSrc = `./comics/${state.chapterId}/page_${pageTag}.png`;

  const sheet = document.createElement("div");
  sheet.className = "comic-sheet";

  const img = document.createElement("img");
  img.className = "comic-img";
  img.src = imgSrc;
  img.alt = `${state.storyboard.title} - 第 ${pageTag} 页`;
  img.width = 1536;
  img.height = 2048;
  img.decoding = "async";
  if (isPrimary) img.fetchPriority = "high";

  img.addEventListener("error", () => {
    sheet.innerHTML = "";
    sheet.appendChild(createPendingPlaceholder(page, imgSrc));
  });

  const badge = document.createElement("span");
  badge.className = "sheet-badge";
  badge.textContent = page.page_no === 0 ? "卷首索引" : `P.${pageTag}`;

  sheet.appendChild(img);
  sheet.appendChild(badge);
  return sheet;
}

function createGlossarySheetElement() {
  const sb = state.storyboard;
  const entries = sb.glossary_card || [];
  const chapters = state.manifest?.chapters || [];
  const curIdx = chapters.findIndex((c) => c.chapter_id === state.chapterId);
  const nextChapter = curIdx >= 0 ? chapters[curIdx + 1] : null;

  const sheet = document.createElement("div");
  sheet.className = "comic-sheet";

  const listHtml =
    entries.length > 0
      ? `<ul class="glossary-list">
          ${entries
            .map(
              (g) => `
            <li class="glossary-item">
              <div class="glossary-term">${escapeHtml(g.term)}</div>
              <div class="glossary-brief">${escapeHtml(g.brief)}</div>
            </li>`
            )
            .join("")}
        </ul>`
      : `<div class="glossary-empty">本章无新增核心设定 · 主线推进完毕</div>`;

  sheet.innerHTML = `
    <article class="glossary-card">
      <header class="glossary-head">
        <div class="glossary-kicker">${escapeHtml(sb.volume || "第四卷 · 立夏")} · 章末图鉴卡</div>
        <h2 class="glossary-title">${escapeHtml(sb.title || state.chapterId)}</h2>
        ${sb.summary ? `<p class="glossary-summary">${escapeHtml(sb.summary)}</p>` : ""}
      </header>
      ${listHtml}
      <footer class="glossary-actions">
        <span class="glossary-page-count">共 ${sb.pages.length} 页正文</span>
        <button type="button" class="next-chapter-btn" id="btn-next-chapter" ${nextChapter ? "" : "disabled"}>
          ${nextChapter ? `下一章：${escapeHtml(nextChapter.title)} →` : "已是最新编译章节"}
        </button>
      </footer>
    </article>
  `;

  if (nextChapter) {
    sheet.querySelector("#btn-next-chapter").addEventListener("click", () => {
      loadChapter(nextChapter.chapter_id, 0);
    });
  }
  return sheet;
}

function updateExcerptDrawer() {
  const indices = state.spreads[state.spreadIndex] || [];
  const visibleItems = indices.map((idx) => state.items[idx]).filter(Boolean);
  const comicItems = visibleItems.filter((it) => it.kind === "comic");

  dom.drawerSubtitle.textContent = `${state.storyboard?.title || ""} · ${
    comicItems.length > 0
      ? comicItems.map((it) => `第 ${it.page.page_no} 页`).join(" & ")
      : "章末图鉴卡"
  }`;

  if (comicItems.length === 0) {
    dom.drawerBody.innerHTML = `
      <div class="excerpt-block">
        <div class="excerpt-page-label">本章梗概</div>
        <div class="excerpt-text">${escapeHtml(state.storyboard?.summary || "当前处于章末图鉴页。")}</div>
      </div>`;
    return;
  }

  dom.drawerBody.innerHTML = comicItems
    .map((it) => {
      const excerpt = it.page.source_excerpt || "（本页未绑定原著段落）";
      return `
        <div class="excerpt-block">
          <div class="excerpt-page-label">Page ${String(it.page.page_no).padStart(2, "0")} 对应原文</div>
          <div class="excerpt-text">${escapeHtml(excerpt)}</div>
        </div>`;
    })
    .join("");
}

function preloadNextSpread() {
  const nextIndices = state.spreads[state.spreadIndex + 1] || [];
  for (const idx of nextIndices) {
    const it = state.items[idx];
    if (it?.kind === "comic") {
      const img = new Image();
      img.src = `./comics/${state.chapterId}/page_${String(it.page.page_no).padStart(2, "0")}.png`;
    }
  }
}

function renderStage() {
  const indices = state.spreads[state.spreadIndex] || [];
  const visibleItems = indices.map((idx) => state.items[idx]).filter(Boolean);

  dom.stage.className = `stage ${visibleItems.length > 1 ? "double-mode" : "single-mode"}`;
  dom.stage.innerHTML = "";

  visibleItems.forEach((item, i) => {
    dom.stage.appendChild(
      item.kind === "comic" ? createComicSheetElement(item, i === 0) : createGlossarySheetElement()
    );
  });

  const labels = visibleItems.map((it) =>
    it.kind === "glossary" ? "图鉴" : `P.${String(it.page.page_no).padStart(2, "0")}`
  );
  dom.pageIndicator.textContent = `${labels.join(" - ")}  (${state.spreadIndex + 1} / ${state.spreads.length})`;

  dom.btnPrev.disabled = state.spreadIndex <= 0;
  dom.btnNext.disabled = state.spreadIndex >= state.spreads.length - 1;
  dom.btnMode.textContent = state.mode === "double" ? "双页" : "单页";
  dom.btnMode.classList.toggle("active", state.mode === "double");
  dom.btnMode.setAttribute("aria-pressed", String(state.mode === "double"));

  updateExcerptDrawer();
  preloadNextSpread();
  saveState();
}

function goSpread(delta) {
  const next = state.spreadIndex + delta;
  if (next < 0 || next >= state.spreads.length) return;
  state.spreadIndex = next;
  renderStage();
}

function jumpToGlossary() {
  if (state.spreads.length === 0) return;
  state.spreadIndex = state.spreads.length - 1;
  renderStage();
}

function toggleMode() {
  const anchor = (state.spreads[state.spreadIndex] || [0])[0];
  state.mode = state.mode === "double" ? "single" : "double";
  rebuildSpreads(anchor);
  renderStage();
}

function toggleWarmFilter() {
  state.warmFilter = !state.warmFilter;
  document.body.classList.toggle("warm-filter", state.warmFilter);
  dom.btnWarm.classList.toggle("active", state.warmFilter);
  dom.btnWarm.setAttribute("aria-pressed", String(state.warmFilter));
  saveState();
}

function setDrawerOpen(open) {
  state.drawerOpen = open;
  dom.excerptDrawer.classList.toggle("open", open);
  dom.excerptDrawer.setAttribute("aria-hidden", String(!open));
  dom.excerptDrawer.inert = !open;
  dom.excerptFab.classList.toggle("active", open);
  dom.excerptFab.setAttribute("aria-expanded", String(open));

  if (open) {
    dom.btnCloseDrawer.focus({ preventScroll: true });
  } else if (dom.excerptDrawer.contains(document.activeElement)) {
    dom.excerptFab.focus({ preventScroll: true });
  }
}

function toggleHud() {
  state.hudHidden = !state.hudHidden;
  document.body.classList.toggle("hud-hidden", state.hudHidden);
  dom.btnHud.classList.toggle("active", state.hudHidden);
  dom.btnHud.setAttribute("aria-pressed", String(state.hudHidden));
}

async function loadChapter(chapterId, initialItemIndex = 0) {
  try {
    const res = await fetch(`./comics/${chapterId}/storyboard.json?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const sb = await res.json();

    state.chapterId = chapterId;
    state.storyboard = sb;
    dom.chapterSelect.value = chapterId;

    const sortedPages = [...(sb.pages || [])].sort((a, b) => a.page_no - b.page_no);
    state.items = [
      ...sortedPages.map((page) => ({ kind: "comic", page })),
      { kind: "glossary" },
    ];

    rebuildSpreads(initialItemIndex);
    renderStage();
  } catch (err) {
    renderErrorGuide(
      `无法加载章节 ${chapterId}`,
      `请确认已运行 <code>node scripts/compile_chapter.mjs ${escapeHtml(chapterId)}</code> 生成分镜文件。（${escapeHtml(err.message)}）`
    );
  }
}

function renderErrorGuide(title, detailHtml) {
  dom.stage.innerHTML = `
    <div class="empty-guide">
      <h2>${escapeHtml(title)}</h2>
      <p>${detailHtml}</p>
      <p style="margin-top:12px;color:#92908a;">
        本地启动方式：在项目根目录运行 <code>python3 -m http.server 8080 -d reader</code>，随后浏览器访问 <code>http://localhost:8080</code>。
      </p>
    </div>
  `;
}

function bindEvents() {
  dom.btnPrev.addEventListener("click", () => goSpread(-1));
  dom.btnNext.addEventListener("click", () => goSpread(1));
  dom.btnMode.addEventListener("click", toggleMode);
  dom.btnWarm.addEventListener("click", toggleWarmFilter);
  dom.btnGlossary.addEventListener("click", jumpToGlossary);
  dom.btnHud.addEventListener("click", toggleHud);
  dom.excerptFab.addEventListener("click", () => setDrawerOpen(!state.drawerOpen));
  dom.btnCloseDrawer.addEventListener("click", () => setDrawerOpen(false));

  dom.chapterSelect.addEventListener("change", (e) => {
    e.target.blur();
    loadChapter(e.target.value, 0);
  });

  window.addEventListener("keydown", (e) => {
    if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;

    switch (e.key) {
      case "ArrowRight":
      case " ":
      case "j":
      case "J":
        e.preventDefault();
        goSpread(1);
        break;
      case "ArrowLeft":
      case "k":
      case "K":
        e.preventDefault();
        goSpread(-1);
        break;
      case "d":
      case "D":
        toggleMode();
        break;
      case "r":
      case "R":
        e.preventDefault();
        setDrawerOpen(!state.drawerOpen);
        break;
      case "g":
      case "G":
        jumpToGlossary();
        break;
      case "f":
      case "F":
        toggleWarmFilter();
        break;
      case "h":
      case "H":
        toggleHud();
        break;
      case "Escape":
        if (state.drawerOpen) setDrawerOpen(false);
        else if (state.hudHidden) toggleHud();
        break;
    }
  });
}

async function init() {
  bindEvents();
  const saved = loadSavedState();

  if (saved.mode === "single" || saved.mode === "double") state.mode = saved.mode;
  if (typeof saved.warmFilter === "boolean") state.warmFilter = saved.warmFilter;
  document.body.classList.toggle("warm-filter", state.warmFilter);
  dom.btnWarm.classList.toggle("active", state.warmFilter);
  dom.btnWarm.setAttribute("aria-pressed", String(state.warmFilter));

  try {
    const res = await fetch(`./manifest.json?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const manifest = await res.json();
    state.manifest = manifest;

    const chapters = manifest.chapters || [];
    if (chapters.length === 0) {
      renderErrorGuide(
        "还没有已编译的章节",
        "请先运行 <code>node scripts/compile_chapter.mjs ch_0001</code> 编译《立夏》第 1 章。"
      );
      return;
    }

    dom.chapterSelect.innerHTML = chapters
      .map(
        (c) =>
          `<option value="${escapeHtml(c.chapter_id)}">${escapeHtml(c.chapter_id)} · ${escapeHtml(c.title)}</option>`
      )
      .join("");

    const hasSaved = chapters.some((c) => c.chapter_id === saved.chapterId);
    const startChapter = hasSaved ? saved.chapterId : chapters[0].chapter_id;
    const startIndex = hasSaved ? Number(saved.itemIndex || 0) : 0;

    await loadChapter(startChapter, startIndex);
  } catch (err) {
    renderErrorGuide(
      "未读取到 reader/manifest.json",
      `请确认通过本地静态服务器打开（不可直接双击 file:// 打开），并已完成首章编译。（${escapeHtml(err.message)}）`
    );
  }
}

init();
