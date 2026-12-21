# SVGA Slim — Inspector & Optimizer

English | [简体中文](README.zh-CN.md)

Online Workbench: https://rendonglugit.github.io/svga-slim/

A 100% client-side, zero-install web workbench to inspect, downsample, scale, and compress **SVGA 2.0** animations directly in your browser.

---

## Key Features

1. **Max FPS Cap (Downsample Only)**
   Resamples animations exceeding your FPS cap (e.g., 60fps -> 24/30fps) only when the exact duration, endpoints, and sudden alpha transitions can be preserved, with automatic audio frame alignment. If the requested integer FPS cannot represent the exact duration or the required frames cannot be retained, the original FPS is kept and reported; other image optimizations still run. Animations already at or below the cap are left untouched.
2. **Canvas-Ratio Scaling + Transform Compensation (Lower Runtime Memory)**
   Scales embedded images down by scale ratio (`1.0x / 0.75x / 0.5x`) and caps textures relative to the SVGA `viewBox` canvas (`≤ 3.0x / 2.0x / 1.5x / 1.0x`, plus a built-in `2048px` hardware texture ceiling), automatically compensating `SpriteEntity` transform matrices so visual size and alignment remain pixel-accurate.
3. **8-bit PNG Quantization (Default, 100% Cross-Platform Safe)**
   Uses `UPNG.js` (TinyPNG-style 8-bit palette PNG quantization) by default—shrinking file size while staying 100% compatible with Android, iOS, Safari, and Web players with zero format-compatibility risks.
4. **Embedded Asset Top-RAM Ranking & Dynamic Key Protection**
   Inspect embedded images sorted by decoded RAM usage, identify unreferenced orphan images (with an optional prune toggle), and mark specific `imageKey`s as **Protected** so runtime-replaced placeholders (`setImage`) are never resized or re-encoded.
5. **Smart Triage Queue & Verified Positive Optimization**
   Separates batch files into **Issues / Optimizable / All / Healthy** tabs. The **Optimizable** tab pre-evaluates real optimization outputs under your current settings so you only see and export files with verified improvements, alongside configurable audit thresholds (persisted in `localStorage`) and a one-click Markdown issue list.
6. **Synchronized Side-by-Side Comparison**
   Inspect FPS, duration, estimated decoded RAM, and warnings. Scrub or step frame-by-frame (`-1f` / `+1f`), switch stage backgrounds (**Grid / Dark / Light**), and copy a **Markdown optimization report** in one click.
7. **Recursive Folder Scanning & Log/URL Scanner**
   Drop an entire folder (or use **Select Folder**) to recursively detect `.svga` files and preserve directory hierarchy in `.zip` export; or upload/paste `.log` / `.txt` / `.json` / `.har` logs to extract server-delivered `.svga` URLs (with `download_svga.sh` export for CORS-blocked CDNs).

---

## Android Collector (`tools/collect_android_svga.sh`)

For Android developers who need to collect server-delivered `.svga` assets from a connected device or log file:

```bash
# 1. Live adb logcat capture (press Ctrl+C when done to auto-download)
./tools/collect_android_svga.sh --live

# 2. Dump existing adb logcat buffer
./tools/collect_android_svga.sh --dump

# 3. Pull cached .svga (and zlib-cached SVGA 2.0) files from a debuggable app
./tools/collect_android_svga.sh --pkg com.your.app.package

# 4. Extract & download from an existing log / HAR file
./tools/collect_android_svga.sh --log /path/to/app.log
```

Then drag the generated `./collected_svga` folder directly into **SVGA Slim**.

---

## Local Preview

Since the app uses native ES Modules, serve the folder with any static HTTP server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Regression Tests

Run the dependency-free resampling tests with Node.js 22 or later:

```bash
node --test tests/resampling.test.mjs
```
