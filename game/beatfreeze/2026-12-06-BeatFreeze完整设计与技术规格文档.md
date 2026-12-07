# BeatFreeze：网页体感街舞定格与四格小人书完整设计与技术规格文档 (v3.0)

> 本文档融合初始产品设计方案（v2.1）与最终工程化落地的架构重审、100× 孔版视觉升级及全边界条件加固成果，对应核心实现文件 [index.html](file:///Users/xieshijin/jin/learn/ai/webapp/beatfreeze/index.html) 与原始设计基线 [2026-12-06-网页体感街舞定格与四格小人书小游戏设计文档.md](file:///Users/xieshijin/jin/learn/ai/docs/designs/2026-12-06-%E7%BD%91%E9%A1%B5%E4%BD%93%E6%84%9F%E8%A1%97%E8%88%9E%E5%AE%9A%E6%A0%84%E4%B8%8E%E5%9B%9B%E6%A0%BC%E5%B0%8F%E4%BA%BA%E4%B9%A6%E5%B0%8F%E6%B8%B8%E6%88%8F%E8%AE%BE%E8%AE%A1%E6%96%87%E6%A1%A3.md)。

---

## 1. 产品定位与演进总览

* **项目定位**：一款零安装、无镜头包袱、100% 浏览器本地运行的 Hip-Hop 体感卡点轻互动 Web 小游戏（单 HTML 文件零构建依赖）。玩家通过前置摄像头隔空控场或使用内置仿真模式，在 4 拍重音鼓点内完成“3 拍标准动作 + 1 拍自由加戏”定格（Freeze），实时映射为高表现力孔版印刷手绘小人，结算生成带剧情吐槽旁白、多种排版及沸腾线条动图的社交成品，专为 **Pillowfort** 等视觉轻博客平台分享与接力挑战而设计。
* **核心体验关键词**：
  * **绝对本地隐私**：摄像头视频流仅在浏览器内存中推理与缓存，全程零上传；默认隐藏真人画面，仅在用户主动点击暗房彩蛋开关时渲染网点滤镜。
  * **静音可玩视觉卡点**：`AudioContext.currentTime` 前瞻鼓机 + 同步脉冲网格、4 颗鼓机节拍灯、舞台底部进度轨与向内收缩靶环。
  * **3+1 神反转剧本**：前 3 拍对标经典街头定格，第 4 拍 `FREESTYLE!` 鼓励夸张张力与喜剧反转。
  * **真孔版印刷美学**：45° 旋转圆形网点、三版错位孔版套印、Retina 2× 街头热敏小票与 32 色异步 GIF89a 沸腾线条手翻书。
* **v2.1 → v3.0 核心工程与视觉跃迁**：
  1. **音频调度架构升级**：由 `setTimeout` 触发改为主循环 20ms Lookahead 直接写入 `AudioContext.currentTime`，并支持初始 `suspended` 状态点击「试听 1 小节」时自动 `resume()` 后无损补调度。
  2. **真网点与三版错位套印**：`RealHalftone` 与 `RisoDuotone` 从粗粒度 2×2 Bayer 方块升级为旋转角度连续覆盖率函数 `halftoneCoverage` 与 Ink/Blue/Red 三版整数像素错位叠印模型。
  3. **Retina 与移动端全适配**：所有舞台字体、靶环、进度轨均经 `getCanvasDpr` 等比折算，`80mm` 热敏小票采用 `2×` 物理像素输出，390px 窄屏零横向溢出。
  4. **全边界与无障碍闭环**：补齐 `lm2d` 离屏关节防幻觉校验、主线程卡顿防跨轮次漂移、摄像头断流自动清空、URL Hash 历史回退重置、`Space` 控件焦点不劫持与 `Cmd/Ctrl+R` 刷新保护。

---

## 2. 核心玩法循环与页面状态机

单局围绕 **1 轮 4 拍预备倒计时 + 4 轮 × 4 拍（共 20 拍）** 的程序化 Hip-Hop 鼓点展开，单局约 15–20 秒：

```text
[IDLE 授权与待机]
   │  • 解析 URL Hash 同款挑战码 (#b{bpm}-{p1}-{p2}-{p3}-F)
   │  • 支持：开启摄像头体感 / 无摄像头试玩(单人/双人) / 取景轮廓辅助(ghostCamAssist)
   │  • 隔空控场：双手举过头顶保持 0.8s（或按空格键 / 点击开始按钮）
   ▼
[PREPARE 4 拍预备倒计时]
   │  • 第 1–4 拍依次显示 3 - 2 - 1 - DROP! 星爆倒计时
   │  • 1 秒采样窗口内自动完成：
   │    1. 单/双人判定（>=2 人同框自动进入 Duo 合拍模式）
   │    2. 动作库自适应（Auto 下根据膝部入画可见性切换 HalfBody / FullBody）
   │    3. 动态头身比归一化（采样肩宽 sampledShoulderSpans）
   ▼
[PLAYING 4 轮 × 4 拍定格抓拍]
   │  • 第 1–3 轮（Standard）：1:1 空间重合示范剪影 + 腕部锁定脉冲靶环 + 实时匹配槽
   │  • 第 4 轮（Freestyle）：取消标准剪影限制，按 3D 舒展与不对称戏剧张力计分
   │  • 每轮第 4 拍窗口 [-100ms, +200ms] 内环形缓冲（最多 6 帧）优选最佳帧
   │  • 快门闭合黑边 + 白屏闪光 + 粒子飞溅 + 漫画星爆拟声词
   │  • 无人入画容错：触发 OutOfFrameGag 喜剧降级（"WHERE?! / 瞬移出画了！"）
   ▼
[RESULT 四格小人书印刷暗房]
   ├─ 印刷画风：[手绘孔版小人] / [荧光黄波普] / [敢看真人黑白网点?] / [真人红蓝套印]
   ├─ 成品版式：[2×2 报纸方图] / [1×4 竖版长图] / [80mm 热敏小票 (2× Retina)]
   ├─ 旁白与动效：[换一批旁白]（4 套剧情模板轮换）/ [手翻书动态预览 <dialog>]
   ├─ 社交导出：[保存当前排版 PNG] / [导出沸腾线条 32 色 GIF] / [复制同款挑战链接]
   └─ 快捷重玩：浮动雷达监测双臂胸前交叉比 X 保持 0.8s，或按 R 键 / 点击「再来一局」
```

### 2.1 关键状态守卫与边界防御机制

| 边界场景 | 工程处理策略 |
| :--- | :--- |
| **切出标签页 (`visibilitychange`)** | `Prepare` / `Playing` 阶段一旦 `document.hidden === true`，立即执行 `transitionToIdle()` 清理定时器和缓冲并弹出提示，防止浏览器节流计时器导致节拍错位。 |
| **主线程卡顿导致第 4 拍延迟** | `onBeatHit` 进入新一轮时，先检查 `while (state.activeRoundIndex < expectedRound)` 强制冲刷结束上一轮窗口；`activeBeat4PerfMs` 仅在轮次守卫通过后的 `closeFreezeWindowAndAdvance` 内部置空，彻底避免过期定时器误杀新轮次状态。 |
| **摄像头视频帧停滞 / 断流** | `runInferenceStep` 持续比对 `els.video.currentTime`，若超过 `1200ms` 未推进或 `readyState < 2`，自动清空 `runtime.latestPlayers`，防止残留过期骨骼继续得分。 |
| **URL Hash 变更与历史回退** | `hashchange` 监听支持在 `Idle`、`Prepare`、`Playing`、`Result` 任意状态下热切换；遇到空 Hash 或格式非法 Hash 时，自动清空 `pendingChallenge` 并恢复用户先前选定的合法预设 `state.preferredBpm`（`90 / 96 / 104`）。 |
| **键盘无障碍与快捷键安全** | `Idle` 下按下 `Space` 仅在焦点**不在**任何交互控件（`button`, `a`, `summary`, `[role="button"]` 等）且弹窗未打开时触发开局，确保键盘 Tab 导航至曲风/BPM 按钮按空格时正常切换；`Result` 下 `R` 键忽略 `Cmd/Ctrl/Alt` 修饰键与长按重复，绝不拦截 `Cmd+R / Ctrl+R` 页面刷新。 |
| **离屏 Canvas 内存防泄漏** | `sampleIntoBestFrameBuffer` 先计算综合得分，仅当优于环形缓冲最差帧或未满 6 帧时才分配 480px 抓拍画布；被淘汰帧、切局或退出时通过 `releaseCanvas` / `releasePanelResources` 主动清零释放显存。 |

---

## 3. 动作库设计与评分算法规格

### 3.1 自适应动作库（9 套预设动作）

| 动作库 | ID | 名称 | 拟声词 | 动作要点与镜像提示 |
| :--- | :--- | :--- | :--- | :--- |
| **桌面半身库 (`HalfBody`)** | `H1` | Locking 指天 | `POINT!` | 左臂斜上指天，右臂叉腰锁腕 |
| | `H2` | Dab 酷盖 | `DAB!` | 左臂斜上拉满，右臂折肘遮脸低头 |
| | `H3` | 抱臂歪头杀 | `CHILL!` | 双臂胸前抱紧，自信歪头定格 |
| | `H4` | Tutting 几何手 | `LOCK!` | 双肘呈 90 度一上一下摆出埃及框 |
| | `H5` | DJ 扶耳搓碟 | `SCRATCH!` | 左手高扶耳机，右手横伸做搓碟状 |
| **站立全身库 (`FullBody`)** | `F1` | 街头跨步 | `STEP!` | 双腿跨步压低重心，左臂冲天右臂斜拉 |
| | `F2` | 单手撑膝 | `LOW!` | 低重心屈膝，左手撑膝右手指天 |
| | `F3` | 倾斜冻结 | `FREEZE!` | 身体大幅侧倾，双臂拉成斜对角直线 |
| | `F4` | 冠军举手 | `CHAMP!` | 扎稳马步，双臂高举 V 字统治 Cypher |

### 3.2 严格镜像映射与 3D 抗透视评分

1. **镜像坐标一致性**：前置摄像头水平镜像映射（`x = 1 - p.x`）。MediaPipe 人体左侧关键点 `11/13/15/23/25/27` 直接对应屏幕左侧 `L`，右侧 `12/14/16/24/26/28` 对应屏幕右侧 `R`，与示范剪影及玩家直觉“照镜子”方向 100% 一致。
2. **下肢入画安全门禁 (`usableLower`)**：提取 `worldLandmarks` 3D 肢体夹角时，同步校验 `lm2d` 坐标是否处于 `[0.02..0.98] × [0.02..0.96]` 入画安全框且 `visibility >= 0.3`。若玩家坐姿近景导致髋/膝/踝出画，自动退化为竖直向下参考矢量与默认膝角 `165°`，避免半身场景下因模型幻觉坐标扣分。
3. **单人与双人计分公式**：
   * **单人标准拍 (`SoloStandard`)**：`accuracy` 由肩-髋-肘夹角（权重 `0.28×2`）、肘角弯曲（`0.17×2`）、头倾斜角（`0.10`）及全身模式下的双膝角（`0.18×2`）与躯干倾斜（`0.12`）加权算出；`finalScore = round(accuracy * 0.8 + stability * 0.2)`。
   * **双人标准拍 (`DuoStandard`)**：基于上一帧髋部中心 `x` 执行最近邻身份锁定（阈值 `0.36`），稳定绑定 `P1`（渔夫帽+红墨）与 `P2`（头戴耳机墨镜+钴蓝）。计算两人同向同步率 `unison` 与镜像对称率 `mirrored` 取较高值作为 `syncRate`，综合单人还原均值：`finalScore = round(syncRate * 0.65 + avgSolo * 0.35)`。分镜角标、战绩条与热敏小票统一调用 `getPanelScore(panel)`，确保全页面分数严格一致。
   * **第 4 拍自由加戏 (`FreestyleTension`)**：综合手臂上举幅度、手腕相对肩宽跨度比 `wristSpanRatio`、左右臂/肩不对称度与歪头幅度，计算 `spanScore`（权重 `0.58`）与 `asymmetryScore`（权重 `0.42`）。
4. **300ms 最佳帧优选权重**：在第 4 拍 `[-100ms, +200ms]` 窗口内的候选帧中按 `poseScore * 0.70 + stabilityScore * 0.22 + timingCloseness * 0.08` 选取最优瞬间作为定格。

---

## 4. 视觉系统、角色美术与暗房渲染规格

### 4.1 孔版印刷视觉令牌（Risograph Zine Tokens）

* **调色板**：纸张米白 `#F6F1E7`、深暖纸 `#EAE2D3`、卡片底 `#FAF7F0`、油墨黑 `#121212`、荧光红 `#FF3B30`、钴蓝 `#1D4ED8`、荧光黄 `#FFE600`、薄荷绿 `#00C896`。
* **字体栈**：`Anton`（冲击大字/拟声词）+ `Space Mono`（BPM/暗号/小票编码）+ `Noto Sans SC`（中文正文与吐槽旁白），内建系统无衬线/等宽回退，并通过 `document.fonts.ready` 在字体异步加载完成后自动重绘结算画布。
* **动效无障碍**：全局遵循 `prefers-reduced-motion: reduce`（标准顶层 `@media` 包裹），自动收敛晃动抖动、收缩闪光强度并默认暂停手翻书自动播放。

### 4.2 主舞台与角色绘制升级 (`drawRisoStreetCharacter` & `drawReferenceSilhouette`)

1. **动态头身比归一化 (`computeNormalizedMetrics`)**：基于 `Prepare` 阶段采样平均肩宽 `calSpan`，平滑压缩远近极端缩放，动态计算圆头半径 `headR` 与描边线宽 `lineW`。
2. **高表现力街头角色**：
   * 底层孔版错位彩色底影 + 脚下 Cypher 聚光灯椭圆（全身站立可见时）。
   * **Oversize 卫衣**：填充躯干 + 兜帽领口弧线 + 下摆罗纹线 + 随 `seed` 摆动的卫衣抽绳 + 差异化配饰（P1 渔夫帽与金链红星吊坠，P2 DJ 头戴耳机、Y2K 锐角反光墨镜与钴蓝胸前双杠）。
   * **全身街头裤腿 (`drawBaggyPantLeg`) & 球鞋**：高对比侧边条纹、膝部折痕、束脚罗纹与荧光鞋底倾斜球鞋。
   * **动态肢体速度线与表情**：当 `limbVelocity > 0.42` 时在手肘至手腕间绘制漫画速度线；手腕配戴护腕与连指手套造型；支持 `normal` / `high`（挑眉笑）/ `low`（`><` 眼 + 流汗水滴）/ `freestyle`（`★` 眼 + `D` 字大笑呐喊嘴）四种表情。
3. **1:1 示范剪影与靶环对齐**：示范剪影与玩家小人严格共用 `{ x: 0, y: 0, w, h }` `4:3` 映射区，叠加柔和半透明底影、虚线墨线轮廓、关节锚点，以及随匹配状态从红转薄荷绿的呼吸脉冲腕部靶环。
4. **舞台 HUD 与避让布局**：左上角显示 `drawIdleSensorIndicator` 状态药丸，底部配置紧凑型 `drawStageBeatRail` 4 拍进度条（高位置避让不压住全身球鞋），主舞台提示横幅 `drawStageBanner` 基于 `getCanvasDpr` 以 CSS 像素折算字号与自动换行。

### 4.3 暗房四画风与三版式输出矩阵

1. **四画风严格隐私隔离**：
   * `StickFigure`（默认）：纯矢量手绘孔版小人 + 纸张点阵 + 高分集中放射线。
   * `AcidZine`（波普安全模式）：纯矢量荧光黄底 + 错行红波普点阵 + 钴蓝放射线，**不读取任何摄像头照片**。
   * `RealHalftone`（主动开启真人彩蛋）：基于连续平滑距离场 `halftoneCoverage` 生成 **45° 旋转圆形漫画网点** + 纸纤维颗粒；若处于无摄像头试玩模式，则基于地下街头聚光灯暗房仿真底图（`createDemoMockCameraFrame`）渲染。
   * `RisoDuotone`（主动开启真人彩蛋）：**Ink 45° / Blue 15° / Red 75° 三版整数像素错位叠印**，采用大豆油墨相乘吸收混合模型（Red + Blue 叠印自然呈现深靛紫）。
2. **三版式与沸腾线条导出**：
   * **2×2 报纸方图 (`Grid2x2`)**：`1002×1066` 像素，四角裁切角线、孔版四色色标块、动态测宽不碰撞页眉、居中双行防压扁旁白栏与底部挑战暗号。
   * **1×4 竖版长图 (`Strip1x4`)**：`684×2318` 像素，专为移动端信息流纵向滑屏阅读优化。
   * **80mm 街头热敏小票 (`Receipt80mm`)**：**Retina 2×（`880px` 物理宽 / `440px` 逻辑宽）** 锯齿撕纸造型，包含热敏横纹、剪刀虚线撕票线、4 拍明细计分单、平均战力总计与由挑战码驱动的条形码。
   * **沸腾线条手翻书与 32 色 GIF**：原生 `<dialog>` 弹窗（支持播放/暂停、慢/标准/鬼畜 3 档调速、页码圆点跳转、点击画布切换、Safari `closedby="any"` 兼容）；`ComicGifEncoder` 将 4 格 × 3 帧（含 `±2px` 手绘抖动及照片模式下三版油墨微小错位抖动）编码为带 `NETSCAPE2.0` 无限循环的 32 色 GIF89a，每帧间通过 `setTimeout(..., 0)` 切分异步执行并实时反馈百分比进度。

---

## 5. 纯前端技术栈与核心模块

`index.html` 采用单一 IIFE 严格模式组织，内聚 14 个逻辑分区，无外部 CSS 框架或构建工具依赖：

| 模块 | 核心实现类/函数 | 职责与技术亮点 |
| :--- | :--- | :--- |
| **1. 音频鼓机层** | `HipHopGrooveEngine` | Web Audio `DynamicsCompressorNode` 混音防削波；支持 `BoomBap`（摇摆拍 + 和弦刺音）、`Trap808`（滚奏 Hi-Hat + 808 Sub Kick + Clap）、`FunkOld`（交替和弦 + 切分底鼓）及双脉冲快门声与结算和弦音。 |
| **2. 视觉感知层** | `initWebcamAndMediaPipe` / `runInferenceStep` | 按需动态加载 `@mediapipe/tasks-vision@0.10.14` (`PoseLandmarker`, `numPoses: 2`, `GPU` 委托)，15s 分阶段超时保护与 `cameraRequestToken` 竞态清理；15–20 FPS 推理节流 + 60 FPS Lerp 平滑。 |
| **3. 仿真试玩层** | `DemoPoseSimulator` | 无需摄像头与网络即可驱动单人/双人、半身/全身、同向/镜像演示及随机动作误差，供桌面与离线环境即开即玩。 |
| **4. 图像与排版层** | `getProcessedPhotoCanvas` / `drawComicPanel` / `renderFullComicSheet` / `renderThermalReceipt` | 离屏缓存（`panel._filterCache`）实现四画风与三版式秒切零卡顿；自动换行与页眉安全测宽防裁切。 |
| **5. 动图编码层** | `ComicGifEncoder` | 5-bit RGB 查表量化加速（32 色孔版调色板）+ 动态变长 12-bit LZW 压缩 + 分段异步防卡顿。 |
| **6. 接力编解码** | `parseChallengeHash` / `encodeChallengeHash` | 纯前端解析 `#b{bpm}-{p1}-{p2}-{p3}-F`（校验 `90 <= bpm <= 105` 及 `POSE_LIBRARY` 合法性），一键写入剪贴板并附带 `textarea` 降级复制。 |

---

## 6. 质量验证记录与实机联调指引

### 6.1 已完成的自动化与视觉验证
* 在无头 Chromium（Playwright `1280×800 @2x` 与移动 `390×844 @2x`）下实测通过：
  * 全部 9 套动作库与 3D 夹角还原算法、非法/空 Hash 解析回退及 `preferredBpm` 恢复；
  * `AudioContext` 初始 `suspended` 下首次试听恢复调度（4 拍全发）、20 拍前瞻音频调度与 850ms 主线程卡顿压力容错；
  * 焦点在按钮上按 `Space` 不劫持、`Cmd/Ctrl+R` 刷新不拦截、弹窗开启屏蔽 `R` 键；
  * 四画风切换（含 `RisoDuotone` 小尺寸整数偏移）、三版式像素校验（`1002px` / `684px` / `880px`）、`OutOfFrameGag` 降级、异步 GIF89a 导出与移动端零横向溢出，全程 `0` 控制台/页面报错，并通过截图人工审阅确认排版无遮挡、无文字截断。

### 6.2 真机部署与摄像头实测建议
由于沙盒环境缺少物理硬件摄像头与真实扬声器，若需正式对外发布（如部署至静态托管或接入导航站），建议在真机完成以下终验：
1. **HTTPS / `localhost` 实机摄像头测试**：在桌面 Chrome 与移动 iOS Safari（需 HTTPS）下实际站立录制半身与全身各一局，确认远端 MediaPipe CDN 模型加载速度、弱光环境下 `minPoseDetectionConfidence (0.5)` 稳定性与 `lm2d` 全身下肢边界体验。
2. **真机交互与声音体感**：验证双人同框错身走位时的 `BucketHat` / `Sunglasses` 身份锁定表现、结算页比 X 重玩雷达灵敏度以及真机扬声器鼓点卡点延迟。
