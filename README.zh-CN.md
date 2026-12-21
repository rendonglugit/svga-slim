# SVGA Slim — SVGA 动画体检与瘦身工作台

[English](README.md) | 简体中文

在线工作台：https://rendonglugit.github.io/svga-slim/

100% 纯前端、零安装的 **SVGA 2.0** 在线体检与瘦身工具：支持只降不升帧率上限、按画布倍率缩图（降运行时内存）、全端兼容的 8-bit PNG 量化压缩、内嵌素材透视、智能分诊与服务端下发日志检测。

---

## 核心特性

1. **帧率上限（只降不升，降低移动端功耗）**
   仅对高于目标上限的动画（如 60fps → 24/30fps）安全抽帧，保持原动画总时长，保护首尾帧与 Alpha 显隐突变帧，并同步对齐音频起止帧。若目标整数帧率无法精确表示原时长，或无法保留全部关键帧，则保持原帧率并提示，其他图片优化仍可继续。原本已达标的低帧率动画保持不变。
2. **按画布倍率缩图 + 矩阵补偿（真正降低运行时内存）**
   支持统一比例缩放（`1.0x / 0.75x / 0.5x`）及「贴图相对画布（`viewBox`）上限」（`≤ 3.0x / 2.0x / 1.5x / 1.0x`，内置 `2048px` 硬件纹理封顶），并**自动逆向补偿 `Sprite` 的 `transform` 矩阵**，确保视觉尺寸与位置像素级一致。
3. **8-bit PNG 量化压缩（默认开启，全端 100% 兼容）**
   默认采用 `UPNG.js`（TinyPNG 原理）将 32-bit PNG 量化为带完整透明通道的 8-bit PNG，兼顾体积瘦身与 Android / iOS / Safari / Web 全端可播性，零兼容黑屏风险。
4. **内嵌素材 Top 内存排行 & 动态 Key 保护**
   按预估内存降序展示所有内嵌图片（缩略图、尺寸、内存占比、体积），标出不被任何图层引用的孤立废图（提供可选清理开关）；支持手动勾选「**保护动态 Key**」，跳过缩放与转码，防止客户端 `setImage` 动态替换头像/文案时发生变形。
5. **智能分诊队列 & 真实收益校验**
   批量队列分为 **异常 / 可优化 / 全部 / 健康** 四个 Tab，默认聚焦异常文件并按严重度置顶；「可优化」分组会在后台实测当前参数下的优化结果，过滤掉零收益文件，支持自定义检测基线（自动记忆到 `localStorage`）与一键导出异常整改清单。
6. **双屏同步对比 & 一键复制报告**
   原版 vs 优化版统一时钟同步播放，支持单帧步进（`-1f` / `+1f`）与 **网格 / 纯黑 / 纯白** 舞台背景切换；支持一键复制 Markdown 格式对比报告。
7. **文件夹递归扫描 & 日志/URL 检测**
   支持直接拖拽整个文件夹（保留原目录结构打包 ZIP），或上传/粘贴 `.log` / `.txt` / `.json` / `.har` 自动提取服务端下发的 `.svga` 链接（CORS 受限链接支持一键导出 `download_svga.sh`）。

---

## Android 端采集助手（`tools/collect_android_svga.sh`）

方便 Android 开发同学直接从真机/模拟器或抓包日志中收集服务端下发的 `.svga` 素材：

```bash
# 1. 实时监听 adb logcat，操作完 App 后按 Ctrl+C 自动提取并下载
./tools/collect_android_svga.sh --live

# 2. 从当前 adb logcat 缓冲区提取并下载
./tools/collect_android_svga.sh --dump

# 3. 从 Debug 包私有缓存拉取已下载的 .svga（支持内部 run-as 与外部缓存）
./tools/collect_android_svga.sh --pkg com.your.app.package

# 4. 从已有的 .log / .json / .har 文件批量下载
./tools/collect_android_svga.sh --log /path/to/app.log
```

采集完成后，直接把生成的 `./collected_svga` 文件夹拖入 **SVGA Slim** 即可批量体检与优化。

---

## 本地预览

由于使用了原生 ES Modules，请在项目目录启动任意静态服务即可打开：

```bash
python3 -m http.server 8080
```

浏览器访问 `http://localhost:8080`。

## 回归测试

使用 Node.js 22 或以上版本运行无额外依赖的降帧回归测试：

```bash
node --test tests/resampling.test.mjs
```
