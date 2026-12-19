# 完美世界 · 荒天帝编年史与金句典藏（多文件工程版）

零外部依赖的纯原生 HTML / CSS / JS 交互式复盘长卷，支持直接离线双击运行或部署至任意静态托管平台。

## 目录结构

```text
perfect_world_chronicle_project/
├── index.html                        # 入口页面
├── css/
│   └── styles.css                    # 玄黑鎏金「纪元流动色谱」样式与响应式布局
├── js/
│   ├── canvas_engine.js              # 程序化粒子场与 7 大纪元东方 SVG 图腾引擎
│   ├── charts_svg.js                 # 境界×心境双轨曲线与界域迁徙星图
│   ├── review_store.js               # localStorage 复盘打卡、个人批注与 JSON 导入导出
│   ├── quote_poster.js               # 竖版水墨金句签高清 PNG 渲染导出引擎
│   └── app.js                        # 主交互、筛选、人物羁绊轨迹与沉浸式抽屉控制器
├── data/
│   ├── perfect_world_archive.json    # 纯净结构化数据源（5 纪元、7 阶段、45 故事、64 金句）
│   └── archive_data.js               # 同步数据脚本（确保 file:// 双击离线打开无 CORS 限制）
├── assets/
│   └── era-1.webp ~ era-7.webp       # 7 大纪元定制黑金水墨卷首概念画（1024×576 WebP）
└── docs/
    └── 完美世界_编年史与金句典藏.md   # 人类易读的完整编年史与金句 Markdown 存档
```

## 使用方式

1. **直接离线打开**：解压后双击 `index.html` 即可在任意现代浏览器中完整体验。
2. **本地服务运行**：在项目目录执行 `python3 -m http.server 8080`，浏览器访问 `http://localhost:8080`。
3. **扩展内容**：在 `data/perfect_world_archive.json`（并同步 `data/archive_data.js`）中增补故事节点、人物或金句即可自动渲染。
