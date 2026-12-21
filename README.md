# SVGA Slim — Inspector & Optimizer

English | [简体中文](README.zh-CN.md)

A 100% client-side, zero-install web workbench to inspect, downsample, scale, and compress **SVGA 2.0** animations directly in your browser.

---

## Why SVGA Slim?

1. **FPS Downsampling (Lower CPU/GPU Load)**: Many mobile animations ship at 60fps when 24–30fps looks nearly identical on mobile screens. SVGA Slim resamples frames while preserving duration, endpoints, and sudden alpha transitions.
2. **Resolution Downscaling (Lower Runtime Memory)**: Converting PNG to WebP reduces *file size*, not *decoded RGBA memory*. SVGA Slim scales oversized embedded images down and automatically compensates `SpriteEntity` transform matrices so visual size and alignment remain pixel-accurate.
3. **Optional Lossy WebP Compression (Smaller File Size)**: Shrink `.svga` file size by 50%–80% with a configurable quality slider (with compatibility guidance for legacy players).
4. **Synchronized Side-by-Side Comparison**: Inspect FPS, duration, estimated decoded RAM, and warnings, then scrub both Original and Optimized animations frame-by-frame in sync.
5. **Batch Processing**: Drop multiple `.svga` files, inspect health at a glance, and download an optimized `.zip` bundle.

## Local Preview

Since the app uses ES Modules, serve the folder with any static HTTP server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser.
