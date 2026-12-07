# Impermanence

> 一个隐藏在极简个人主页里的打砖块游戏——页面排版文字本身就是游戏关卡（*"A brick-breaker game hidden inside a homepage — where the page itself becomes the level."*）。

---

## ✨ 项目概述

**Impermanence** 表面上是一个为设计师 **Thiago Costa**（Fey.com 联合创始人，2025 年被 Wealthsimple 收购；曾联合创立设计工作室 Narative）打造的极简暗色系个人主页。

当访问者点击底部的 **Impermanence** 按钮或按下键盘 `↓` 方向键时，页面会在单帧内将 DOM 排版文字无缝接管为 Canvas 实体砖块——原本用于阅读的每一个字母都会化作可被击碎的几何体，开启一场共 **5 个关卡** 的打砖块旅程。

---

## 🎮 关卡与进程设计

游戏共包含 **5 关**（`main.js` + `engine.js`）：

1. **Level 1（初始主页）**：直接接管首页 DOM 简介文本作为砖块阵列。
2. **Level 2（双栏叙事）**：讲述作者早期在游戏行业、巴西出生、加拿大生活及联合创立 Narative 的经历。
3. **Level 3（设计细节网格）**：围绕 *"little things"* 展开的 16 个设计关键词网格（`light`、`shadow`、`depth`、`motion`、`rhythm`、`balance`、`tension`、`restraint`、`texture`、`warmth`、`clarity`、`silence`、`proportion`、`contrast`、`detail`、`patience`）。
4. **Level 4（序曲过渡）**：*"Anyway, that's enough about me... Might as well see how it ends."*，为终章铺垫。
5. **Level 5（作品集展台与终章）**：在可击碎文字旁展示 **11 张程序化绘制的动态 UI 作品卡片**（`deck.js`，如 `Wealthsimple native`、`Swipeable cards`、`Trade with AI button`、`Pending order island` 等），同时 HUD 亮起曲目信息条（*See how it ends — Anderholm*）。

通关后会进入 **WebGL 结局结算画面**：根据得分与失误次数实时计算 `S` / `A` / `B` / `C` 评级，并渲染一座带字母挤出雕刻的 3D 光线步进（Raymarched）水晶奖杯。

---

## 🛠️ 技术架构与核心特性

本项目采用 **零构建依赖、原生 ES Modules** 实现，所有视觉动画、几何破碎、音效与 Shader 均由纯代码实时生成，无外部图片或音频素材文件。

### 1. 240Hz 固定步长物理引擎与文字多边形破碎 (`engine.js`)
- **确定性物理步进**：使用 `FIXED_DT = 1 / 240` 固定时间步长，确保不同刷新率屏幕下球体碰撞与反弹表现一致。
- **DOM-to-Canvas 单帧无缝切换**：在启动游戏时精确测量每个字母的排版边界，并原地替换为 Canvas 砖块。
- **Sutherland-Hodgman 多边形切割**：字母被击中后按撞击方向实时切割成多边形碎片（`shatterLetter`）并伴随火花粒子飞溅（碎片上限 `MAX_SHARDS = 180`，粒子上限 `MAX_SPARKS = 900`）。
- **19 种增益与减益道具**：
  - **增益/辅助（12 种）**：`wide`（加宽挡板）、`multiball`（多球）、`big`（大球）、`bomb`（炸弹爆破）、`electricity`（连锁闪电）、`magnet`（磁力吸球）、`pierce`（穿透）、`defense`（底部护盾）、`walls`（两侧墙体）、`laser`（激光射击）、`double`（双倍/最高 8× 得分）、`life`（额外生命）。
  - **减益/挑战（7 种）**：`indestructible`（临时无敌砖块）、`shrink`（缩小挡板）、`fast`（加速）、`anchor`（锚定限制移动范围）、`ghostball`（幽灵球）、`ghost`（半透明幽灵挡板）、`swap`（左右操作反转）。
- **隐式自适应难度（Hidden Mercy & Dynamic Pressure）**：
  - 玩家陷入困境时，引擎通过 `mercyEdge` 悄然放宽挡板边缘接球容错；若长时间未击中砖块，会自动触发救援道具掉落（`IDLE_POWER_SEC = 5`）或砖块自动坠落（`IDLE_FALL_SEC = 9`）避免卡死。
  - 玩家处于高生命值且连续流畅推进时，会逐步提高减益道具出现概率（最高 `0.55`）并施加轻微走位压力。

### 2. Web Audio 程序化音乐与音效合成器 (`audio.js`)
- 零 `.mp3` / `.wav` 文件依赖，在用户首次交互时解锁 `AudioContext`。
- 和声随关卡演进：Level 1 以温暖的 `B♭` 大调/九和弦铺底，Level 2–4 逐步转向 `Fm` 张力循环，Level 5 展开带鼓组与旋律声部的 4 小节律动循环（`120 BPM`）。
- 砖块碰撞音高自动锁定在当前和弦音阶内，配合程序化合成的爆炸缓冲（`synthesizeBoomBuffers`）与空间混响/延迟混合。

### 3. 双重 WebGL 结局渲染 (`webgl.js`)
- **流动光影背景 (`createEndingGlow`)**：基于 4 层域扭曲（Domain-Warped）fBm 噪声的片元着色器，在焦点周围生成流动的暖橙与冷蓝微光。
- **3D 水晶奖杯 (`createTrophy`)**：纯片元着色器光线步进（Raymarching）渲染凸多面体全内反射水晶，并利用二维欧几里得距离变换（EDT）实时生成奖杯内部的 `S / A / B / C` 评级字母 SDF 纹理。

### 4. 程序化 UI 卡片画廊 (`deck.js`)
- 无需静态截图，使用 Canvas 2D 实时绘制 Level 5 的 11 张金融产品微交互组件动画卡片及曲目封面。

---

## 🕹️ 操作说明

| 功能 | 桌面端（鼠标 / 键盘） | 移动端（触屏） |
|---|---|---|
| **启动游戏** | 点击 `Impermanence` 按钮 或 按 `↓` | 点击 `Impermanence` 按钮 |
| **移动挡板** | 移动鼠标（支持点击捕获指针锁定） / `←` `→` / `A` `D` | 屏幕横向拖拽 |
| **发球 / 释放磁力球** | 鼠标左键 / `Space` / `↑` / `W` | 轻触屏幕 |
| **暂停 / 继续** | `P` 键 或 右上角暂停按钮 | 点击暂停按钮（暂停时点击空白处可继续） |
| **退出回主页** | `Esc` 键 或 左上角停止按钮 | 点击停止按钮 |
| **失败/通关后重开** | `Enter` / `↓` / 点击屏幕（失败时） | 轻触屏幕 |

---

## 📂 文件结构

```text
webapp/impermanence/
├── index.html   # 个人主页 DOM 结构、SVG 签名与控制栏入口
├── styles.css   # 暗色极简排版、动画过渡、HUD 与结算浮层样式
├── main.js      # 应用生命周期管理、音频解锁与全局快捷键绑定
├── engine.js    # 240Hz 物理引擎、多边形破碎、5 关配置与 19 种道具逻辑
├── deck.js      # Level 5 的 11 张动态 UI 展示卡片与封面绘制
├── audio.js     # Web Audio API 程序化音乐与音效合成器
├── webgl.js     # 通关流动背景 Shader 与 3D 光线步进水晶奖杯
├── CUSTOMIZE.md # 内容调整与二次定制指南（个人介绍/关卡/卡片/外链修改对照）
└── README.md    # 项目说明文档
```

---

## 🚀 本地运行

由于使用了原生 ES Modules（`<script type="module">`），请通过任意静态 HTTP 服务器打开（不要直接用 `file://` 协议）：

```bash
# 在 webapp 根目录启动服务
python3 -m http.server 8000 --directory /Users/xieshijin/jin/learn/ai/webapp

# 浏览器访问
# http://localhost:8000/impermanence/
```
