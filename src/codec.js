/**
 * SVGA 2.0 Decoder, Encoder & Health Inspector
 */

let _movieEntityType = null;

export async function getMovieEntityType() {
  if (_movieEntityType) return _movieEntityType;
  const root = await window.protobuf.load("./src/svga.proto");
  _movieEntityType = root.lookupType("com.opensource.svga.MovieEntity");
  return _movieEntityType;
}

export function isZipHeader(bytes) {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

export function detectImageMime(bytes) {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return "image/png";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return "image/png";
}

export async function getImageDimensions(bytes) {
  const mime = detectImageMime(bytes);
  const blob = new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    return { width: img.naturalWidth, height: img.naturalHeight, mime };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function decodeSvga(arrayBuffer) {
  const rawBytes = new Uint8Array(arrayBuffer);
  if (isZipHeader(rawBytes)) {
    throw new Error("SVGA_1X_UNSUPPORTED");
  }
  const inflated = window.pako.inflate(rawBytes);
  const MovieEntity = await getMovieEntityType();
  const message = MovieEntity.decode(inflated);
  const movie = MovieEntity.toObject(message, {
    longs: Number,
    enums: Number,
    bytes: Uint8Array,
    defaults: false,
    arrays: true,
    objects: true,
  });
  return { movie, fileSize: rawBytes.byteLength };
}

export async function encodeSvga(movieObj) {
  const MovieEntity = await getMovieEntityType();
  const err = MovieEntity.verify(movieObj);
  if (err) {
    throw new Error(`SVGA encode verification failed: ${err}`);
  }
  const message = MovieEntity.create(movieObj);
  const encoded = MovieEntity.encode(message).finish();
  return window.pako.deflate(encoded);
}

export async function inspectSvga(movie, fileSize) {
  const params = movie.params || {};
  const fps = params.fps || 20;
  const frames = params.frames || 0;
  const duration = fps > 0 ? frames / fps : 0;
  const width = Math.round(params.viewBoxWidth || 0);
  const height = Math.round(params.viewBoxHeight || 0);
  const imagesMap = movie.images || {};
  const audioKeys = new Set((movie.audios || []).map((a) => a.audioKey).filter(Boolean));
  const referencedKeys = new Set();
  for (const sp of movie.sprites || []) {
    if (sp.imageKey) referencedKeys.add(sp.imageKey);
    if (sp.matteKey) referencedKeys.add(sp.matteKey);
  }
  const imageKeys = Object.keys(imagesMap).filter((k) => !audioKeys.has(k));

  let totalBitmapBytes = 0;
  let orphanCount = 0;
  const imageDetails = [];
  for (const key of imageKeys) {
    const bytes = imagesMap[key];
    if (!(bytes instanceof Uint8Array)) continue;
    const referenced = referencedKeys.has(key);
    if (!referenced) orphanCount++;
    try {
      const dim = await getImageDimensions(bytes);
      const memBytes = dim.width * dim.height * 4;
      totalBitmapBytes += memBytes;
      imageDetails.push({
        key,
        width: dim.width,
        height: dim.height,
        mime: dim.mime,
        fileBytes: bytes.byteLength,
        memBytes,
        referenced,
      });
    } catch {
      imageDetails.push({
        key,
        width: 0,
        height: 0,
        mime: "unknown",
        fileBytes: bytes.byteLength,
        memBytes: 0,
        referenced,
      });
    }
  }
  imageDetails.sort((a, b) => b.memBytes - a.memBytes || b.fileBytes - a.fileBytes);

  const warnings = [];
  if (fps > 60) {
    warnings.push({ level: "high", code: "FPS_GT_60", value: fps });
  } else if (fps > 30) {
    warnings.push({ level: "warn", code: "FPS_GT_30", value: fps });
  }
  const estMemMb = totalBitmapBytes / (1024 * 1024);
  if (estMemMb > 30) {
    warnings.push({ level: "high", code: "MEM_HIGH", value: estMemMb.toFixed(1) });
  }
  const maxImgDim = imageDetails.reduce((m, it) => Math.max(m, it.width, it.height), 0);
  if (maxImgDim > 1080) {
    warnings.push({ level: "warn", code: "IMG_OVERSIZE", value: maxImgDim });
  }

  return {
    version: movie.version || "2.0",
    fps,
    frames,
    duration,
    width,
    height,
    spriteCount: (movie.sprites || []).length,
    audioCount: (movie.audios || []).length,
    imageCount: imageDetails.length,
    orphanCount,
    fileSize,
    estMemBytes: totalBitmapBytes,
    estMemMb,
    imageDetails,
    warnings,
  };
}
