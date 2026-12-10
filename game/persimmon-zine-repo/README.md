# 柿子周报微刊（3D 翻页小书 + 热区彩蛋书架）

零依赖纯静态个人漫画微刊项目（Vanilla HTML / CSS / JS），采用极简黑白手绘线描 + 柿子橙 `#E86A33` + 米白 Risograph 纸纹视觉规范。

## 目录结构

```text
persimmon-zine-repo/
├── index.html            # 完整交互式书架 + 3D 翻页小书 + 富媒体彩蛋卡片 + 热区标定器
├── issues.json           # 多期书架与每页热区彩蛋配置（支持纯文本、图片、视频、外链）
├── assets/
│   └── vol-017/
│       ├── p1.webp        # 起・封面
│       ├── p2.webp        # 承・四格
│       ├── p3.webp        # 转・上1下2
│       └── p4.webp        # 合・本期结账
└── README.md
```

## 本地预览与部署

- **本地静态服务预览**（推荐，自动读取 `issues.json`）：
  ```bash
  python3 -m http.server 8080
  # 访问 http://localhost:8080
  ```
- **直接双击 `index.html` 打开**：内置完整回退数据，无需启动服务器也能正常翻阅 `VOL.017`；在书架页还支持手动选择本地 `issues.json` 即时预览。
- **静态托管部署**：直接将整个目录推送到 GitHub Pages、Vercel、Cloudflare Pages 或 Netlify 即可上线。

## 如何配置热区彩蛋（文本 / 图片 / 视频 / 外链）

在 `issues.json` 中，每个 `hotspot` 的 `blocks` 数组支持自由组合以下内容块：

1. **纯文本**：`{ "type": "text", "body": "段落内容" }`
2. **引用金句**：`{ "type": "quote", "text": "金句内容", "cite": "出处" }`
3. **关键指标**：`{ "type": "metrics", "items": [{ "label": "天数", "value": "23 天", "accent": true }] }`
4. **图片（支持点击放大）**：`{ "type": "image", "src": "assets/vol-017/photo.jpg", "caption": "图注" }`
5. **视频（支持本地 MP4/WebM 或外链嵌入）**：`{ "type": "video", "src": "assets/vol-017/demo.mp4", "title": "演示视频", "duration": "00:15" }`（也支持 `embedUrl` 嵌入 Bilibili / YouTube 播放器）
6. **清单列表**：`{ "type": "checklist", "title": "标题", "items": ["条目1", "条目2"] }`
7. **外部作品链接**：`{ "type": "links", "items": [{ "label": "打开作品", "url": "https://...", "meta": "说明", "primary": true }] }`

## 新增一期漫画 & 可视化热区标定

1. 将新期漫画放入 `assets/vol-018/p1.webp` ~ `p4.webp`。
2. 在 `issues.json` 的 `issues` 数组追加一期对象。
3. 打开页面后按快捷键 **`H`**（或点击顶栏「标定」按钮）进入 **热区标定模式**：直接在漫画道具上拖拽画框即可自动生成百分比坐标，编辑内容后一键导出更新后的 `issues.json`。
