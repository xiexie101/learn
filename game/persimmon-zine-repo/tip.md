**高清 WebP**，后续每次发新刊（比如 `VOL.018`），直接按下面任选一种方式处理就能把 4 MB 的 PNG 压到 130 KB 左右且肉眼几乎无损：

### 1. 一键命令行批量转（最推荐，适合日常发刊）

如果你用 macOS，先装一次 Google 官方工具 `brew install webp`，以后把新图放进 `assets/vol-018/` 后跑这一行即可（固定 1080px 宽、`3:4` 自动等比缩放，质量 80）：

```bash
for f in assets/vol-018/*.png; do
  cwebp -q 80 -m 6 -resize 1080 0 "$f" -o "${f%.png}.webp"
done

```

### 2. Python 脚本（同时生成高清 WebP + 0ms 模糊占位 `lqip`）

如果你想把「首屏秒出模糊图（LQIP）」也一起自动化，把下面脚本保存为仓库里的 `optimize.py`（只需 `pip install pillow`），以后运行 `python3 optimize.py assets/vol-018` 即可批量输出 `.webp` 并打印可直接粘贴到 `issues.json` 的 `lqip` 字符串：

```python
import base64, io, sys, pathlib
from PIL import Image

folder = pathlib.Path(sys.argv[1])
for png in sorted(folder.glob("*.png")):
    im = Image.open(png).convert("RGB")
    im.resize((1080, int(1080 * im.height / im.width)), Image.Resampling.LANCZOS)\
      .save(png.with_suffix(".webp"), "WEBP", quality=80, method=6)
    buf = io.BytesIO()
    im.resize((24, 32), Image.Resampling.BILINEAR).save(buf, "WEBP", quality=40)
    lqip = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
    print(f'"{png.stem}": "{lqip}"')

```

### 3. 零命令行图形化方式

直接在浏览器搜索打开 Google 开源的 **Squoosh**（纯本地浏览器转换，不上传隐私图片），拖入 PNG 后在右侧选择 **WebP**，开启 **Resize** 将宽度设为 `1080`，**Quality** 设为 `80` 下载即可。

需要的话，我也可以直接把上面的 `optimize.py` 打包进你的源码仓库里，或者在页面「标定工作台」里直接做一个拖入 PNG 自动生成 WebP 并导出新期配置的功能。