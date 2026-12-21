# SVGA Slim — SVGA 动画体检与瘦身工作台

[English](README.md) | 简体中文

在线工作台：https://rendonglugit.github.io/svga-slim/

100% 纯前端、零安装的 **SVGA 2.0** 在线体检与瘦身工具：支持降帧、降分辨率（降运行时内存）、可选 WebP 压缩、内嵌素材透视、文件夹批量处理以及服务端下发日志检测。

---

## 核心特性

1. **智能降帧（降低移动端功耗）**
   支持将 60fps 动效重采样至 24～30fps，保持原动画总时长 100% 不变，保护首尾帧与 Alpha 显隐突变帧，并同步对齐音频起止帧。
2. **图片降分辨率 + 矩阵补偿（真正降低运行时内存）**
   PNG 转 WebP 只能减小文件体积，无法降低解码后的位图内存（`宽 × 高 × 4`）。工具支持统一缩放比例与单图最大边长限制，并**自动逆向补偿 `Sprite` 的 `transform` 矩阵**，确保视觉尺寸与位置像素级一致。
3. **可选 WebP 有损压缩（大幅瘦身文件体积）**
   可减小 50%～80% 文件体积，支持质量调节，并附带老旧播放器兼容性提示。
4. **内嵌素材 Top 内存排行 & 动态 Key 保护**
   按预估内存降序展示所有内嵌图片（缩略图、尺寸、内存占比、体积），自动标出不被任何图层引用的孤立废图（提供可选清理开关）；支持手动勾选「**保护动态 Key**」，跳过缩放与转码，防止客户端 `setImage` 动态替换头像/文案时发生变形。
5. **双屏同步对比 & 一键复制报告**
   原版 vs 优化版统一时钟同步播放，支持单帧步进（`-1f` / `+1f`）与 **网格 / 纯黑 / 纯白** 舞台背景切换；支持一键复制 Markdown 格式对比报告。
6. **文件夹递归扫描 & 保留目录结构打包**
   支持直接拖拽整个文件夹（或点击「选择文件夹」），自动递归识别多层子目录中的 `.svga` 文件，批量导出 ZIP 时保留原目录层级。
7. **日志 / 服务端下发 SVGA 检测**
   支持粘贴日志文本或上传 `.log` / `.txt` / `.json` / `.har` 文件，自动提取并去重 `.svga` 链接：允许跨域（CORS）的资源直接拉取进工作台体检，受 CORS 限制的链接可一键导出 `download_svga.sh` 本地下载。

---

## Android 端采集助手（`tools/collect_android_svga.sh`）

方便 Android 开发同学直接从真机/模拟器或抓包日志中收集服务端下发的 `.svga` 素材：

```bash
# 1. 实时监听 adb logcat，操作完 App 后按 Ctrl+C 自动提取并下载
./tools/collect_android_svga.sh --live

# 2. 从当前 adb logcat 缓冲区提取并下载
./tools/collect_android_svga.sh --dump

# 3. 从 Debug 包私有缓存拉取已下载的 .svga（支持自动识别 MD5 无后缀的 zlib SVGA 2.0 缓存）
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
