# SVGA Slim — Inspector & Optimizer

English | [简体中文](README.zh-CN.md)

Online Workbench: https://rendonglugit.github.io/svga-slim/

A 100% client-side, zero-install web workbench to inspect, downsample, scale, and compress **SVGA 2.0** animations directly in your browser.

---

## Key Features

1. **FPS Downsampling (Lower CPU/GPU Load)**
   Resamples frames (e.g., 60fps -> 24/30fps) while preserving total duration, endpoints, and sudden alpha visibility transitions, with automatic audio frame alignment.
2. **Resolution Downscaling (Lower Runtime Memory)**
   Converting PNG to WebP reduces *file size*, not *decoded RGBA memory* (`w × h × 4`). SVGA Slim scales oversized embedded images down and automatically compensates `SpriteEntity` transform matrices so visual size and alignment remain pixel-accurate.
3. **Optional Lossy WebP Compression (Smaller File Size)**
   Shrink `.svga` file size by 50%–80% with a configurable quality slider (with compatibility guidance for legacy players).
4. **Embedded Asset Top-RAM Ranking & Dynamic Key Protection**
   Inspect embedded images sorted by decoded RAM usage, identify unreferenced orphan images (with an optional prune toggle), and mark specific `imageKey`s as **Protected** so runtime-replaced placeholders (`setImage`) are never resized or distorted.
5. **Synchronized Side-by-Side Comparison**
   Inspect FPS, duration, estimated decoded RAM, and warnings. Scrub or step frame-by-frame (`-1f` / `+1f`), switch stage backgrounds (**Grid / Dark / Light**), and copy a **Markdown optimization report** in one click.
6. **Recursive Folder Scanning & Batch ZIP Export**
   Drop an entire folder (or use **Select Folder**) to recursively detect `.svga` files across subdirectories and export an optimized `.zip` preserving the original directory hierarchy.
7. **Log & Remote URL Scanner**
   Upload `.log` / `.txt` / `.json` / `.har` files or paste log text to extract and deduplicate server-delivered `.svga` URLs. Fetches CORS-enabled assets directly into the workbench, and exports a `download_svga.sh` (`curl`) script for CORS-blocked URLs.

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
