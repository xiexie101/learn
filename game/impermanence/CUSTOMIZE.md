# 内容调整与二次定制指南（CUSTOMIZE）

这份文档用于记录 **Impermanence** 中所有个人介绍、关卡文案、作品卡片、外链、音乐信息及视觉参数的源码位置与修改规则，方便后续直接替换为自己的内容。

---

## 🗺️ 快速定位总表

| 你想修改的内容 | 所在文件 | 精确位置 / 符号 | 说明 |
|---|---|---|---|
| 网页标题与描述 | `index.html` | 第 7–8 行（`<title>`、`meta[name=description]`） | 浏览器标签页标题与简介 |
| **第 1 关（首页个人介绍）** | `index.html` | 第 14–62 行（`h1.sr-only`、`#bio-p1`、`#bio-p2`） | 首屏默认展示的个人介绍，开局即被转为砖块 |
| 首页底部手写签名 & 徽标 | `index.html` | 第 67–80 行（`.signature-wrapper`） | 两个指向 X 账号的 SVG 图形链接 |
| 启动按钮名称 | `index.html` | 第 87 行（`.game-name`） | 默认显示 `Impermanence` |
| **第 2～5 关个人自述** | `engine.js` | 第 9–66 行（`LEVELS` 数组） | 控制第 2～5 关文本、布局、速度、挡板宽度 |
| **第 5 关 11 张作品卡片** | `deck.js` | 第 4–16 行（`DECK_ITEMS`）& 第 50–278 行（`drawDeckCard`） | 卡片元信息与 Canvas 2D 动态绘制内容 |
| 左上角曲目卡片 & 外链 | `engine.js` / `deck.js` | `engine.js` 第 257–279 行；`deck.js` 第 18–42 行 | 曲名、艺人名、外链及 `84×84` 封面绘制 |
| 通关标题 & “关于”外链 | `engine.js` | 第 392–407、1921、2201–2204 行 | 通关 `Thanks for playing` 与 `about the game` 链接 |
| 奖杯评级分数线（S/A/B/C） | `webgl.js` | 第 147–159 行（`GRADE_THRESHOLDS`） | 默认 S ≥ 31000、A ≥ 28000、B ≥ 21000 |
| 全局配色与主栏宽 | `styles.css` | 第 1–9 行（`:root` CSS 变量） | 背景、正文灰、高亮黄、分割线与最大宽度 |

---

## 1️⃣ 修改第 1 关：首页个人介绍（`index.html`）

首页静态展示的内容就是游戏的**第 1 关**，集中在 [index.html](file:///Users/xieshijin/jin/learn/ai/webapp/impermanence/index.html#L14-L81)：

1. **无障碍/SEO 摘要（第 14–16 行）**：修改 `<h1 class="sr-only">` 内的个人一句话简介。
2. **主体段落 `#bio-p1` 与 `#bio-p2`（第 20–61 行）**：
   - 每个词组包裹在 `<span class="home-phrase" style="animation-delay:0ms">...</span>` 中，用来实现页面刚打开时的逐词渐显动画；新增词组时按约 `16ms` 递增 `animation-delay` 即可（也可整句放一个 `span`，只是没有逐词延迟效果）。
   - **重要机制**：带有 `class="highlight"` 的元素（如原版中的 `Fey.com`、`Wealthsimple`、`X`）在进入游戏后会被引擎识别为**硬质不可击碎的砖块**（`hard = true`），并在首次被球撞击时掉落金色奖励（`1-up` 或 `2× points`）。
   - 如果你只想让某些词高亮显示但**不掉落金色奖励**，请使用 `class="highlight empty"`。
3. **底部签名与个人徽标（第 67–80 行）**：
   - 可将 `<a href="https://x.com/tcosta" ...>` 替换为你的社交主页链接，并将两个 `<svg>` 替换为你的签名或个人 Logo。

---

## 2️⃣ 修改第 2～5 关：`LEVELS` 数组（`engine.js`）

`engine.js` 顶部的 `LEVELS` 数组（第 9–66 行）定义了第 2 关到第 5 关的全部内容（`TOTAL_LEVELS = LEVELS.length + 1 = 5`）：

- `LEVELS[0]` → **第 2 关**（双栏个人经历）
- `LEVELS[1]` → **第 3 关**（设计关键词网格）
- `LEVELS[2]` → **第 4 关**（转场序曲）
- `LEVELS[3]` → **第 5 关**（致谢文案 + 作品卡片展台）

### 文本中的两种特殊标记语法

`engine.js` 的 `renderLevelDom`（第 624–648 行）与 `revealGroupReward`（第 1181–1187 行）会按如下规则解析 `paragraphs` / `after` 字符串：

| 语法 | 生成的 DOM 类名 | 游戏内物理表现 |
|---|---|---|
| 普通文字 | 无 | 普通砖块，击中即破碎飞溅成多边形碎片 |
| `[文字]` | `<span class="highlight">` | **硬质金奖词组**：不可直接击碎，未触发前会泛金色微光，首次撞击掉落 `life`（生命+1）或 `double`（双倍积分） |
| `{文字}` | `<span class="highlight empty">` | **纯硬质高亮词组**：同样不可直接击碎（如原版 `{Brazil}`、`{Canada}`），但开局即标记为已解锁，**不泛金光也不掉落奖励** |
| `\n` | `<br>` | 段落内部强制换行（如 `LEVELS[3]` 第 54–55 行） |

### `LEVELS` 各项配置字段说明

| 字段 | 类型 / 可选值 | 作用 |
|---|---|---|
| `paragraphs` | `string[]` | 主体段落文本数组 |
| `words` | `string[]`（可选） | 仅用于 `layout: 'grid'`，会在正下方生成 4 列网格单词块（移动端自动变为 2 列） |
| `after` | `string[]`（可选） | 紧跟在 `words` 网格之后的总结段落 |
| `deck` | `Array`（可选） | 仅 `LEVELS[3]` 使用，传入 `DECK_ITEMS` 启用右侧/上方作品卡片区 |
| `layout` | `'columns'` / `'grid'` / `'stack'` | `columns` 为双栏网格；`grid` 为 4 列单词网格；`stack` 为纵向堆叠 |
| `align` | `'left'` / `'center'` | 文本水平对齐方式 |
| `y` | `0 ~ 1` 小数 | 文本块中心点在视口垂直方向的比例位置（如 `0.36`） |
| `width` | 像素数值 | 文本区域最大宽度（如 `1200`、`1000`、`900`、`470`） |
| `paddle` | 数值 | 挡板相对基准宽度的倍率（`0.8` 较窄更有挑战，`1.8` 较宽） |
| `speed` | 数值 | 球速基准倍率（默认从 `0.7` 递增到 `0.86`，第 5 关回落到 `0.6`） |
| `prelude` | `boolean`（可选） | 标记为第 5 关序曲（影响转场节奏） |
| `lap` | `boolean`（可选） | 第 5 关“胜利巡礼”模式开关（关闭动态高压惩罚，金色词组优先掉 `double`） |

> ⚠️ **修改中文文案时的注意事项**：
> 1. `engine.js` 会按单个字符切分文字生成砖块（第 539–545 行）。如果改成中文，每个汉字都会是一个独立可击碎的砖块，建议保持简洁（单关尽量控制在 **30～120 字** 以内），避免砖块过密导致画面拥挤或关卡过长。
> 2. 每一关尽量至少保留 1 组 `[...]` 硬质词组，既能维持原版的视觉锚点，也能让玩家吃到关键的金色奖励；第 5 关的 `[Thanks for playing]` 等硬质词组会在通关后保留在画面上，作为结算浮层的锚点。
> 3. 若增减关卡数量，`audio.js` 的 `getLevelHarmony(levelIndex)`（第 46–70 行）默认按 0～4 共 5 关编排和声，需同步确认索引 4 以上会复用 `CORE_LOOP`。

---

## 3️⃣ 修改第 5 关作品卡片（`deck.js`）

第 5 关的 11 张交互式 UI 卡片由 `deck.js` 驱动：

1. **修改卡片列表**：编辑 `DECK_ITEMS`（第 4–16 行），每项包含 `name`、`title`、`color`（卡片底色）。注意保持数量与 `drawDeckCard` 中的 `switch (index)` 一致。
2. **修改卡片画面内容**：编辑 `drawDeckCard(ctx, index, x, y, w, h, timeSec)`（第 50–278 行）。
   - 当前为纯 Canvas 2D 代码绘制的动态 UI 微缩画；
   - 如果想换成你自己的真实项目截图，可在模块顶部预加载 `new Image()`，然后在对应的 `case` 里使用 `ctx.drawImage(...)` 绘制（注意做好 `img.complete` 判断并适配裁剪圆角）。

---

## 4️⃣ 修改音乐条、通关外链与配色

- **HUD 左上角音乐信息**（`engine.js` 第 257–279 行）：
  - `trackEl.href`：音乐外链地址；
  - `trackTitle.textContent` / `trackArtist.textContent`：歌名与作者；
  - 封面图在 `deck.js` 第 18–42 行的 `createTrackCoverDataUrl()` 中用 Canvas 绘制。
- **通关结算页面**：
  - 结算主标题在 `engine.js` 第 1921 行：`overTitle.textContent = 'Thanks for playing'`；
  - `about the game` 外链在 `engine.js` 第 394、407、2203 行（原指向 `https://tcosta.com/impermanence/`，可改成你的博客或项目复盘文章地址）。
- **水晶奖杯评级标准**（`webgl.js` 第 147–159 行）：
  - `GRADE_THRESHOLDS`：`[['S', 31000], ['A', 28000], ['B', 21000], ['C', 0]]`（注：若 `misses > 1`，`S` 会降为 `A`；若 `misses === 0`，最低也能拿到 `A`）。如果调整了全关卡砖块总字数，导致总分明显变化，建议同步微调这里的分数线。
- **主配色与字体**（`styles.css` 第 1–9 行）：
  - `--text-color`（默认 `#979492`）
  - `--background`（默认 `#000`）
  - `--highlight`（默认 `#eaec8a`）
  - `--divider`（默认 `#3b3b3b`）
  - `--max-width`（默认 `583px`）

---

## ✅ 改完后如何快速验证

由于使用原生 ES Modules，修改后无需重新编译打包，只需通过本地静态 HTTP 服务刷新页面即可看到效果：

```bash
# 如尚未启动服务，可执行：
python3 -m http.server 8000 --directory /Users/xieshijin/jin/learn/ai/webapp

# 访问测试：
# http://localhost:8000/impermanence/
```

建议每次修改后重点检查：
1. 首页文本动画是否完整播放完毕，按 `↓` 能否顺利进入第 1 关。
2. 新文案在桌面端与窄屏下是否超出挡板上方安全区域（`positionLevelLayout` 会限制底部不越过 `paddleY() - 150`）。
3. 第 2～5 关中的 `[...]` 与 `{...}` 是否按预期生效，第 5 关卡片是否无报错渲染。
