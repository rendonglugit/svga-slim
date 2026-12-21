/**
 * SVGA Optimization Engine:
 * 1. FPS resampling with first/last & alpha-transition frame preservation
 * 2. Image downscaling (scale ratio + max dimension cap) with Sprite transform compensation
 * 3. Optional lossy WebP compression
 */

import { detectImageMime } from "./codec.js?v=20261221j";

let _nativeWebpSupport = null;
function supportsNativeWebpEncode() {
  if (_nativeWebpSupport !== null) return _nativeWebpSupport;
  const c = document.createElement("canvas");
  c.width = 1;
  c.height = 1;
  _nativeWebpSupport = c.toDataURL("image/webp").startsWith("data:image/webp");
  return _nativeWebpSupport;
}

let _wasmWebpEncodePromise = null;
function getWasmWebpEncoder() {
  if (!_wasmWebpEncodePromise) {
    _wasmWebpEncodePromise = import("https://cdn.jsdelivr.net/npm/@jsquash/webp@1.4.0/encode.js/+esm")
      .then((mod) => mod.default || mod.encode);
  }
  return _wasmWebpEncodePromise;
}

function cloneMovieShallow(movie) {
  return {
    version: movie.version || "2.0",
    params: { ...(movie.params || {}) },
    images: { ...(movie.images || {}) },
    sprites: (movie.sprites || []).map((s) => ({
      ...s,
      frames: (s.frames || []).map((f) => ({
        ...f,
        layout: f.layout ? { ...f.layout } : undefined,
        transform: f.transform ? { ...f.transform } : undefined,
        shapes: f.shapes ? f.shapes.slice() : undefined,
      })),
    })),
    audios: (movie.audios || []).map((a) => ({ ...a })),
  };
}

/**
 * Compute resampled frame indices [0..srcFrames-1] preserving duration, endpoints,
 * and sudden alpha visibility transitions.
 */
export function buildResampledIndices(movie, targetFps) {
  const srcFps = movie.params?.fps || 20;
  const srcFrames = movie.params?.frames || 0;
  if (srcFrames <= 2 || targetFps >= srcFps) {
    return Array.from({ length: srcFrames }, (_, i) => i);
  }

  const dstFrames = Math.max(2, Math.round((srcFrames * targetFps) / srcFps));
  if (dstFrames >= srcFrames) {
    return Array.from({ length: srcFrames }, (_, i) => i);
  }

  // Detect alpha jump frames across all sprites
  const criticalFrames = new Set([0, srcFrames - 1]);
  for (const sp of movie.sprites || []) {
    const frames = sp.frames || [];
    for (let i = 1; i < frames.length; i++) {
      const prevA = frames[i - 1]?.alpha ?? 0;
      const curA = frames[i]?.alpha ?? 0;
      if ((prevA === 0 && curA > 0) || (prevA > 0 && curA === 0)) {
        criticalFrames.add(i);
      }
    }
  }

  const indices = [];
  for (let i = 0; i < dstFrames; i++) {
    if (i === dstFrames - 1) {
      indices.push(srcFrames - 1);
    } else {
      const mapped = Math.min(srcFrames - 1, Math.round((i * (srcFrames - 1)) / (dstFrames - 1)));
      indices.push(mapped);
    }
  }

  // Snap nearest unlocked slot to unmapped critical frames
  const included = new Set(indices);
  const lockedPositions = new Set([0, indices.length - 1]);
  const maxSnapDist = Math.max(1, Math.floor(srcFrames / dstFrames));

  for (const crit of criticalFrames) {
    if (included.has(crit)) continue;
    let bestPos = -1;
    let bestDist = Infinity;
    for (let pos = 1; pos < indices.length - 1; pos++) {
      if (lockedPositions.has(pos)) continue;
      const dist = Math.abs(indices[pos] - crit);
      if (dist < bestDist && dist <= maxSnapDist) {
        bestDist = dist;
        bestPos = pos;
      }
    }
    if (bestPos !== -1) {
      const prevVal = indices[bestPos];
      indices[bestPos] = crit;
      lockedPositions.add(bestPos);
      included.add(crit);
      if (!indices.includes(prevVal)) {
        included.delete(prevVal);
      }
    }
  }

  indices.sort((a, b) => a - b);
  return indices;
}

async function transformImageBytes(bytes, { scaleRatio, maxDim, usePngQuant, useWebp, webpQuality }) {
  const mime = detectImageMime(bytes);
  const blob = new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  let img;
  try {
    img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
  } catch {
    return { bytes, scaleX: 1, scaleY: 1 };
  } finally {
    URL.revokeObjectURL(url);
  }

  const origW = img.naturalWidth;
  const origH = img.naturalHeight;
  if (!origW || !origH) {
    return { bytes, scaleX: 1, scaleY: 1 };
  }

  let effectiveScale = scaleRatio > 0 && scaleRatio < 1 ? scaleRatio : 1;
  if (maxDim > 0) {
    const longest = Math.max(origW * effectiveScale, origH * effectiveScale);
    if (longest > maxDim) {
      effectiveScale = maxDim / Math.max(origW, origH);
    }
  }

  const targetW = Math.max(1, Math.round(origW * effectiveScale));
  const targetH = Math.max(1, Math.round(origH * effectiveScale));
  const actualScaleX = targetW / origW;
  const actualScaleY = targetH / origH;

  const needsResize = targetW !== origW || targetH !== origH;
  const needsWebp = useWebp && mime !== "image/webp";
  const needsPngQuant = !useWebp && usePngQuant && mime === "image/png" && typeof window !== "undefined" && typeof window.UPNG?.encode === "function";

  if (!needsResize && !needsWebp && !needsPngQuant) {
    return { bytes, scaleX: 1, scaleY: 1 };
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const outMime = useWebp ? "image/webp" : mime === "image/jpeg" ? "image/jpeg" : "image/png";
  let outBuf = null;
  if (outMime === "image/webp" && !supportsNativeWebpEncode()) {
    try {
      const encodeWebp = await getWasmWebpEncoder();
      const imageData = ctx.getImageData(0, 0, targetW, targetH);
      const ab = await encodeWebp(imageData, { quality: Math.round((webpQuality || 0.78) * 100) });
      outBuf = new Uint8Array(ab);
    } catch {
      outBuf = null;
    }
  } else if (outMime === "image/png" && usePngQuant && typeof window !== "undefined" && typeof window.UPNG?.encode === "function") {
    try {
      const imageData = ctx.getImageData(0, 0, targetW, targetH);
      const quantAb = window.UPNG.encode([imageData.data.buffer], targetW, targetH, 256);
      outBuf = new Uint8Array(quantAb);
    } catch {
      outBuf = null;
    }
  }

  if (!outBuf) {
    const quality = outMime === "image/png" ? undefined : webpQuality;
    const outBlob = await new Promise((resolve) => canvas.toBlob(resolve, outMime, quality));
    if (outBlob && (outMime !== "image/webp" || outBlob.type === "image/webp")) {
      outBuf = new Uint8Array(await outBlob.arrayBuffer());
    }
  }

  if (!outBuf) {
    return { bytes, scaleX: 1, scaleY: 1 };
  }

  // Only keep smaller output if only WebP conversion happened without resize
  if (!needsResize && outBuf.byteLength >= bytes.byteLength) {
    return { bytes, scaleX: 1, scaleY: 1 };
  }
  return { bytes: outBuf, scaleX: actualScaleX, scaleY: actualScaleY };
}

/**
 * Compensate SpriteEntity frame transform when the underlying image was scaled by (sx, sy).
 * Matrix composition: M' = M * Scale(1/sx, 1/sy)
 */
function compensateSpriteTransform(frame, sx, sy) {
  if (sx === 1 && sy === 1) return;
  const invX = 1 / sx;
  const invY = 1 / sy;
  if (!frame.transform) {
    frame.transform = { a: invX, b: 0, c: 0, d: invY, tx: 0, ty: 0 };
    return;
  }
  const t = frame.transform;
  frame.transform = {
    a: (t.a ?? 0) * invX,
    b: (t.b ?? 0) * invX,
    c: (t.c ?? 0) * invY,
    d: (t.d ?? 0) * invY,
    tx: t.tx ?? 0,
    ty: t.ty ?? 0,
  };
}

const HARDWARE_TEXTURE_LIMIT_PX = 2048;

export async function optimizeSvga(movie, options) {
  const {
    targetFps = 30,
    scaleRatio = 1.0,
    maxCanvasRatio = 2.0,
    maxDim = 0,
    usePngQuant = true,
    useWebp = false,
    webpQuality = 0.78,
    pruneOrphans = false,
    protectedKeys = new Set(),
  } = options;

  const out = cloneMovieShallow(movie);
  const srcFps = out.params?.fps || 20;
  const srcFrames = out.params?.frames || 0;

  // 1. FPS Resampling
  if (targetFps > 0 && targetFps < srcFps && srcFrames > 2) {
    const indices = buildResampledIndices(out, targetFps);
    out.params.fps = targetFps;
    out.params.frames = indices.length;

    for (const sp of out.sprites) {
      const oldFrames = sp.frames || [];
      if (!oldFrames.length) continue;

      // Track the last concrete (non-KEEP) shapes group per original frame index
      const resolvedGroupId = new Array(oldFrames.length).fill(-1);
      const concreteShapesByGroup = new Map();
      let currentGroupId = -1;
      for (let i = 0; i < oldFrames.length; i++) {
        const shapes = oldFrames[i]?.shapes;
        if (shapes && shapes.length > 0) {
          if (shapes[0]?.type === 3) {
            resolvedGroupId[i] = currentGroupId;
          } else {
            currentGroupId = i;
            resolvedGroupId[i] = currentGroupId;
            concreteShapesByGroup.set(currentGroupId, shapes);
          }
        } else {
          currentGroupId = -1;
        }
      }

      let prevKeptGroupId = -1;
      sp.frames = indices.map((idx) => {
        const clampedIdx = Math.min(idx, oldFrames.length - 1);
        const srcFrame = oldFrames[clampedIdx];
        const groupId = resolvedGroupId[clampedIdx];
        let nextShapes = srcFrame.shapes ? srcFrame.shapes.slice() : undefined;

        if (srcFrame.shapes?.[0]?.type === 3 && groupId !== -1) {
          if (prevKeptGroupId === groupId) {
            nextShapes = [{ type: 3 }];
          } else {
            nextShapes = (concreteShapesByGroup.get(groupId) || []).slice();
          }
        }
        prevKeptGroupId = groupId;

        return {
          ...srcFrame,
          layout: srcFrame.layout ? { ...srcFrame.layout } : undefined,
          transform: srcFrame.transform ? { ...srcFrame.transform } : undefined,
          shapes: nextShapes,
        };
      });
    }

    const ratio = indices.length / srcFrames;
    const maxAudioFrame = indices.length;
    for (const audio of out.audios || []) {
      if (typeof audio.startFrame === "number") {
        audio.startFrame = Math.max(0, Math.min(maxAudioFrame, Math.round(audio.startFrame * ratio)));
      }
      if (typeof audio.endFrame === "number") {
        const scaledEnd = Math.max(0, Math.min(maxAudioFrame, Math.round(audio.endFrame * ratio)));
        audio.endFrame = typeof audio.startFrame === "number" ? Math.max(audio.startFrame, scaledEnd) : scaledEnd;
      }
    }
  }

  // 2. Image Downscaling, Orphan Pruning & WebP Compression + Transform Compensation
  const audioKeys = new Set((out.audios || []).map((a) => a.audioKey).filter(Boolean));
  const referencedKeys = new Set();
  for (const sp of out.sprites || []) {
    if (sp.imageKey) referencedKeys.add(sp.imageKey);
    if (sp.matteKey) referencedKeys.add(sp.matteKey);
  }

  const viewBoxMax = Math.max(out.params?.viewBoxWidth || 0, out.params?.viewBoxHeight || 0);
  const ratioCapDim = maxCanvasRatio > 0 && viewBoxMax > 0 ? Math.round(viewBoxMax * maxCanvasRatio) : 0;
  let effectiveMaxDim = HARDWARE_TEXTURE_LIMIT_PX;
  if (ratioCapDim > 0) effectiveMaxDim = Math.min(effectiveMaxDim, ratioCapDim);
  if (maxDim > 0) effectiveMaxDim = Math.min(effectiveMaxDim, maxDim);

  const scaleMap = new Map();
  for (const key of Object.keys(out.images || {})) {
    if (audioKeys.has(key)) continue;
    if (pruneOrphans && !referencedKeys.has(key)) {
      delete out.images[key];
      continue;
    }
    if (protectedKeys && protectedKeys.has(key)) {
      continue;
    }
    const rawBytes = out.images[key];
    if (!(rawBytes instanceof Uint8Array)) continue;
    const res = await transformImageBytes(rawBytes, {
      scaleRatio,
      maxDim: effectiveMaxDim,
      usePngQuant,
      useWebp,
      webpQuality,
    });
    out.images[key] = res.bytes;
    if (res.scaleX !== 1 || res.scaleY !== 1) {
      scaleMap.set(key, { sx: res.scaleX, sy: res.scaleY });
    }
  }

  if (scaleMap.size > 0) {
    for (const sp of out.sprites) {
      const sc = scaleMap.get(sp.imageKey);
      if (!sc) continue;
      for (const frame of sp.frames || []) {
        compensateSpriteTransform(frame, sc.sx, sc.sy);
      }
    }
  }

  return out;
}
