import { decodeSvga, encodeSvga, inspectSvga } from "./codec.js";
import { optimizeSvga } from "./optimizer.js";
import { DualSvgaPlayer } from "./player.js";

const I18N = {
  zh: {
    title: "SVGA Slim — 动画体检与瘦身工作台",
    subtitle: "100% 纯前端本地处理 · 降帧降功耗 + 缩图降内存 + 可选 WebP 瘦体积",
    dropTitle: "拖拽一个或多个 .svga 文件到这里，或点击选择",
    dropHint: "所有解析与压缩均在浏览器本地完成，不会上传任何素材",
    secOpt: "优化参数配置",
    lblFps: "目标帧率 (FPS)",
    fpsKeep: "保持原帧率",
    lblScale: "图片分辨率缩放（直接降低运行时内存）",
    lblMaxDim: "单图最大边长上限 (px，0 表示不限)",
    lblWebp: "启用 WebP 有损压缩（大幅减小文件体积）",
    webpNote: "提示：iOS 14 以下或部分老旧 SVGAPlayer 可能不支持内嵌 WebP；svga-next 等现代播放器可放心开启。",
    lblQuality: "WebP 压缩质量",
    btnApply: "⚡ 应用优化并对比",
    btnDownloadSingle: "⬇️ 下载优化后 .svga",
    btnBatchZip: "📦 批量优化并打包 ZIP",
    secReport: "体检报告与优化对比",
    origLabel: "原版 (Original)",
    optLabel: "优化版 (Optimized)",
    playBtn: "⏯ 播放 / 暂停",
    batchTitle: "批量文件体检队列",
    colFile: "文件名",
    colFps: "帧率",
    colRes: "画布",
    colMem: "预估内存",
    colSize: "体积",
    colStatus: "体检状态",
    err1x: "暂不支持 SVGA 1.x (ZIP+JSON) 格式，请使用 SVGA 2.0 文件。",
    warnFps60: (v) => `帧率过高 (${v}fps > 60fps)，移动端易掉帧发烫`,
    warnFps30: (v) => `帧率偏高 (${v}fps > 30fps)，普通动效建议降为 24~30fps`,
    warnMem: (v) => `预估运行时内存较高 (${v} MB)，建议缩小图片分辨率`,
    warnImg: (v) => `存在超大内嵌图 (最长边 ${v}px)，建议限制最大边长`,
    okHealth: "指标健康",
  },
  en: {
    title: "SVGA Slim — Inspector & Optimizer",
    subtitle: "100% Client-Side · FPS Downsampling + Resolution Scaling + Optional WebP",
    dropTitle: "Drop one or more .svga files here, or click to browse",
    dropHint: "Everything runs locally in your browser. Zero files are uploaded.",
    secOpt: "Optimization Settings",
    lblFps: "Target Frame Rate (FPS)",
    fpsKeep: "Keep Original",
    lblScale: "Image Scale Ratio (Reduces Runtime Memory)",
    lblMaxDim: "Max Image Dimension (px, 0 = unlimited)",
    lblWebp: "Enable Lossy WebP Compression (Shrinks File Size)",
    webpNote: "Note: Legacy SVGAPlayer on iOS < 14 may not decode embedded WebP; modern players like svga-next work great.",
    lblQuality: "WebP Quality",
    btnApply: "⚡ Optimize & Compare",
    btnDownloadSingle: "⬇️ Download Optimized .svga",
    btnBatchZip: "📦 Batch Optimize & Download ZIP",
    secReport: "Inspection & Comparison",
    origLabel: "Original",
    optLabel: "Optimized",
    playBtn: "⏯ Play / Pause",
    batchTitle: "Batch Inspection Queue",
    colFile: "File",
    colFps: "FPS",
    colRes: "Canvas",
    colMem: "Est. RAM",
    colSize: "Size",
    colStatus: "Health",
    err1x: "SVGA 1.x (ZIP+JSON) is not supported yet. Please use SVGA 2.0.",
    warnFps60: (v) => `FPS too high (${v}fps > 60fps)`,
    warnFps30: (v) => `High FPS (${v}fps > 30fps), 24-30fps recommended`,
    warnMem: (v) => `High Est. RAM (${v} MB), consider downscaling images`,
    warnImg: (v) => `Oversized image (${v}px), consider max dimension cap`,
    okHealth: "Healthy",
  },
};

let lang = localStorage.getItem("svga_slim_lang") || (navigator.language.startsWith("zh") ? "zh" : "en");
let loadedFiles = []; // [{ name, rawBytes, movie, report }]
let activeIndex = 0;
let lastOptBytes = null;
let lastOptName = "";

const dualPlayer = new DualSvgaPlayer("#canvasLeft", "#canvasRight", (pct) => {
  const seeker = document.getElementById("seeker");
  if (seeker) seeker.value = Math.round(pct * 1000);
});

function t(k) { return I18N[lang][k]; }

function formatBytes(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function applyI18n() {
  const d = I18N[lang];
  const textIds = [
    "title", "subtitle", "dropTitle", "dropHint", "secOpt", "lblFps",
    "lblScale", "lblMaxDim", "lblWebp", "webpNote", "lblQuality",
    "btnApply", "btnDownloadSingle", "btnBatchZip", "secReport",
    "origLabel", "optLabel", "playBtn", "batchTitle",
    "colFile", "colFps", "colRes", "colMem", "colSize", "colStatus"
  ];
  for (const id of textIds) {
    const el = document.getElementById(id);
    if (el && typeof d[id] === "string") el.textContent = d[id];
  }
  const keepOpt = document.getElementById("fpsKeepOpt");
  if (keepOpt) keepOpt.textContent = d.fpsKeep;
  document.getElementById("langBtn").textContent = lang === "zh" ? "English" : "中文";
  renderBatchTable();
  if (loadedFiles[activeIndex]) renderWarnings(loadedFiles[activeIndex].report);
}

window.toggleLang = () => {
  lang = lang === "zh" ? "en" : "zh";
  localStorage.setItem("svga_slim_lang", lang);
  applyI18n();
};

function getOptions() {
  const fpsVal = Number(document.getElementById("fpsSelect").value);
  const customFps = Number(document.getElementById("fpsCustom").value);
  const targetFps = fpsVal === -1 ? (customFps || 30) : fpsVal;
  const scaleRatio = Number(document.getElementById("scaleSelect").value);
  const maxDim = Number(document.getElementById("maxDimInput").value) || 0;
  const useWebp = document.getElementById("webpCheck").checked;
  const webpQuality = Number(document.getElementById("webpQuality").value) / 100;
  return { targetFps, scaleRatio, maxDim, useWebp, webpQuality };
}

function renderWarnings(report) {
  const box = document.getElementById("warnList");
  box.innerHTML = "";
  if (!report.warnings.length) {
    box.innerHTML = `<span class="badge ok">✅ ${t("okHealth")}</span>`;
    return;
  }
  for (const w of report.warnings) {
    const span = document.createElement("span");
    span.className = `badge ${w.level}`;
    if (w.code === "FPS_GT_60") span.textContent = "⚠️ " + I18N[lang].warnFps60(w.value);
    else if (w.code === "FPS_GT_30") span.textContent = "💡 " + I18N[lang].warnFps30(w.value);
    else if (w.code === "MEM_HIGH") span.textContent = "⚠️ " + I18N[lang].warnMem(w.value);
    else if (w.code === "IMG_OVERSIZE") span.textContent = "💡 " + I18N[lang].warnImg(w.value);
    box.appendChild(span);
  }
}

function renderBatchTable() {
  const wrap = document.getElementById("batchCard");
  const tbody = document.getElementById("batchBody");
  if (loadedFiles.length <= 1) {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  tbody.innerHTML = "";
  loadedFiles.forEach((item, idx) => {
    const r = item.report;
    const tr = document.createElement("tr");
    if (idx === activeIndex) tr.className = "active-row";
    tr.onclick = () => selectFile(idx);
    const badge = r.warnings.length
      ? `<span class="badge warn">${r.warnings.length} ⚠️</span>`
      : `<span class="badge ok">OK</span>`;
    const nameCell = document.createElement("td");
    nameCell.textContent = item.name;
    tr.appendChild(nameCell);
    const restCells = document.createElement("template");
    restCells.innerHTML = `
      <td>${r.fps}</td>
      <td>${r.width}×${r.height}</td>
      <td>${r.estMemMb.toFixed(1)} MB</td>
      <td>${formatBytes(r.fileSize)}</td>
      <td>${badge}</td>
    `;
    tr.appendChild(restCells.content);
    tbody.appendChild(tr);
  });
}

async function selectFile(idx) {
  activeIndex = idx;
  renderBatchTable();
  const item = loadedFiles[idx];
  if (!item) return;

  document.getElementById("workspace").classList.remove("hidden");
  renderWarnings(item.report);
  await runOptimizeAndCompare();
}

async function runOptimizeAndCompare() {
  const item = loadedFiles[activeIndex];
  if (!item) return;

  const btnApply = document.getElementById("btnApply");
  if (btnApply) btnApply.disabled = true;
  try {
    const opts = getOptions();
    const optMovie = await optimizeSvga(item.movie, opts);
    const optBytes = await encodeSvga(optMovie);
    const optReport = await inspectSvga(optMovie, optBytes.byteLength);

    lastOptBytes = optBytes;
    lastOptName = item.name.replace(/\.svga$/i, "") + `_${optReport.fps}fps.svga`;

    const origR = item.report;
    const sizeDiff = origR.fileSize > 0 ? ((1 - optReport.fileSize / origR.fileSize) * 100).toFixed(1) : "0.0";
    const memDiff = origR.estMemBytes > 0 ? ((1 - optReport.estMemBytes / origR.estMemBytes) * 100).toFixed(1) : "0.0";

    document.getElementById("origStats").innerHTML = `
      <div>FPS: <b>${origR.fps}</b> (${origR.frames}f · ${origR.duration.toFixed(2)}s)</div>
      <div>Size: <b>${formatBytes(origR.fileSize)}</b> · Est. RAM: <b>${origR.estMemMb.toFixed(1)} MB</b></div>
    `;
    document.getElementById("optStats").innerHTML = `
      <div>FPS: <b>${optReport.fps}</b> (${optReport.frames}f · ${optReport.duration.toFixed(2)}s)</div>
      <div>Size: <b>${formatBytes(optReport.fileSize)}</b> (-${sizeDiff}%) · Est. RAM: <b>${optReport.estMemMb.toFixed(1)} MB</b> (-${memDiff}%)</div>
    `;

    await dualPlayer.load(item.rawBytes, optBytes, origR.duration);
  } catch (err) {
    alert(`${item.name}: ${err.message}`);
  } finally {
    if (btnApply) btnApply.disabled = false;
  }
}

async function handleFiles(fileList) {
  const files = Array.from(fileList).filter((f) => f.name.toLowerCase().endsWith(".svga"));
  if (!files.length) return;

  loadedFiles = [];
  for (const file of files) {
    try {
      const buf = await file.arrayBuffer();
      const { movie, fileSize } = await decodeSvga(buf);
      const report = await inspectSvga(movie, fileSize);
      loadedFiles.push({
        name: file.name,
        rawBytes: new Uint8Array(buf),
        movie,
        report,
      });
    } catch (err) {
      if (err.message === "SVGA_1X_UNSUPPORTED") {
        alert(`${file.name}: ${t("err1x")}`);
      } else {
        alert(`${file.name}: ${err.message}`);
      }
    }
  }
  if (!loadedFiles.length) return;
  document.getElementById("btnBatchZip").classList.toggle("hidden", loadedFiles.length <= 1);
  await selectFile(0);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

window.addEventListener("DOMContentLoaded", () => {
  applyI18n();

  const dropZone = document.getElementById("dropZone");
  const fileInput = document.getElementById("fileInput");

  dropZone.onclick = () => fileInput.click();
  fileInput.onchange = (e) => handleFiles(e.target.files);
  dropZone.ondragover = (e) => { e.preventDefault(); dropZone.classList.add("drag"); };
  dropZone.ondragleave = () => dropZone.classList.remove("drag");
  dropZone.ondrop = (e) => {
    e.preventDefault();
    dropZone.classList.remove("drag");
    handleFiles(e.dataTransfer.files);
  };

  document.getElementById("fpsSelect").onchange = (e) => {
    document.getElementById("fpsCustom").classList.toggle("hidden", e.target.value !== "-1");
  };
  document.getElementById("webpCheck").onchange = (e) => {
    document.getElementById("webpQualityRow").classList.toggle("hidden", !e.target.checked);
  };
  document.getElementById("webpQuality").oninput = (e) => {
    document.getElementById("webpQualityVal").textContent = `${e.target.value}%`;
  };

  document.getElementById("btnApply").onclick = runOptimizeAndCompare;
  document.getElementById("playBtn").onclick = () => dualPlayer.toggle();
  document.getElementById("seeker").oninput = (e) => {
    dualPlayer.pause();
    dualPlayer.seek(Number(e.target.value) / 1000);
  };

  document.getElementById("btnDownloadSingle").onclick = () => {
    if (!lastOptBytes) return;
    downloadBlob(new Blob([lastOptBytes], { type: "application/octet-stream" }), lastOptName);
  };

  document.getElementById("btnBatchZip").onclick = async () => {
    if (!loadedFiles.length) return;
    const btnZip = document.getElementById("btnBatchZip");
    btnZip.disabled = true;
    try {
      const opts = getOptions();
      const zip = new window.JSZip();
      const usedNames = new Map();
      for (const item of loadedFiles) {
        const optMovie = await optimizeSvga(item.movie, opts);
        const optBytes = await encodeSvga(optMovie);
        const count = usedNames.get(item.name) || 0;
        usedNames.set(item.name, count + 1);
        const outName = count === 0 ? item.name : item.name.replace(/(\.svga)?$/i, ` (${count})$1`);
        zip.file(outName, optBytes);
      }
      const zipBlob = await zip.generateAsync({ type: "blob" });
      downloadBlob(zipBlob, "svga-optimized.zip");
    } catch (err) {
      alert(`Batch ZIP failed: ${err.message}`);
    } finally {
      btnZip.disabled = false;
    }
  };
});
