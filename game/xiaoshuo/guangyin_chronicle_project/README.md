# 光阴之外 · 编年史与金句典藏（模块化工程版）

「残面血雨 × 节气长卷」暗黑东方志怪策展风交互式复盘系统，零外部依赖原生 HTML / CSS / JS 构建。

## 目录结构

```text
guangyin_chronicle_project/
├── index.html                           # 主入口（支持直接双击浏览器打开，无需构建）
├── css/
│   └── styles.css                       # 暗黑东方志怪策展风样式与动态节气色谱
├── js/
│   ├── sound.js                         # Web Audio API 原生合成血雨与五声古琴点触音效
│   ├── atmo.js                          # 60fps Canvas 血雨与紫晶光尘氛围引擎
│   └── app.js                           # 双源切换、防剧透、时间线、金句盲盒与复盘手记逻辑
├── data/
│   ├── archive.js                       # 浏览器直读数据模块（兼容 file:// 协议）
│   └── guangyin_zhiwai_archive.json     # 标准 JSON 编年史与金句归档数据
├── assets/
│   └── era-1.webp ~ era-8.webp          # 8 幅定制暗黑水墨志怪风卷首概念画
├── docs/
│   └── 光阴之外_编年史与金句典藏.md       # 精排 Markdown 编年史与金句典藏文档
└── README.md
```

## 快速打开

- **直接打开**：解压后双击 `index.html` 即可在任意现代浏览器中完整运行（包含全部 8 幅概念画与 Web Audio 氛围音效）。
- **本地静态服务（可选）**：在项目根目录执行 `python3 -m http.server 8080`，访问 `http://localhost:8080`。

## 数据扩展说明

如需后续补充更多故事、金句或人物，同步更新 `data/guangyin_zhiwai_archive.json` 与 `data/archive.js` 中的 `stages` / `stories` / `quotes` / `characters` 数组即可自动渲染。
