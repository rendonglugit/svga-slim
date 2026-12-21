import { decodeSvga, encodeSvga, inspectSvga } from "./codec.js";
import { optimizeSvga } from "./optimizer.js";
import { DualSvgaPlayer } from "./player.js";

const ICON_PLAY = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>`;
const ICON_PAUSE = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>`;

const I18N = {
  zh: {
    title: "SVGA Slim",
    subtitle: "纯前端本地处理 · 降帧降功耗 · 缩图降内存 · 可选 WebP",
    lblReupload: "选择文件",
    lblReuploadFolder: "选择文件夹",
    btnPickFiles: "选择 .svga 文件",
    btnPickFolder: "选择文件夹（自动识别）",
    btnOpenLogModal: "从日志 / URL 检测",
    lblHeaderLog: "日志检测",
    logModalTitle: "日志 / 服务端下发 SVGA 检测",
    logModalHint: "粘贴接口/客户端日志，或上传 .log / .txt / .json / .har 文件自动提取 .svga 地址",
    btnUploadLogFile: "上传日志文件",
    logPlaceholder: "在此粘贴包含 .svga 链接的日志内容、JSON 响应或 URL 列表...",
    btnScanLog: "提取并检测 SVGA",
    btnScanningLog: "检测中...",
    colLogUrl: "SVGA 地址",
    colLogHits: "出现次数",
    colLogStatus: "拉取状态",
    logNoUrls: "未在文本中提取到任何 .svga 链接",
    logSummary: (total, ok, cors, fail) => `共提取 ${total} 个唯一链接：${ok} 个可直连体检 · ${cors} 个受 CORS 限制 · ${fail} 个异常`,
    logStatusPending: "拉取中...",
    logStatusOk: "已加载",
    logStatusCors: "CORS 受限",
    logStatus1x: "1.x 不支持",
    logStatusFail: "拉取失败",
    btnDownloadCurlScript: "导出 curl 下载脚本 (.sh)",
    btnLoadRemoteSvga: (n) => `载入 ${n} 个到工作台`,
    dropTitle: "拖拽文件夹或 .svga 文件到这里",
    dropHint: "支持递归扫描子目录中的 .svga 文件，导出 ZIP 时保留原目录结构，全程本地处理",
    noSvgaFound: "未在所选内容中检测到有效的 .svga 文件",
    detectedCount: (n) => `已自动识别 ${n} 个 .svga 文件`,
    secOpt: "优化参数",
    lblFps: "目标帧率 (FPS)",
    fpsKeep: "保持原帧率",
    fpsCustom: "自定义...",
    lblScale: "分辨率缩放（降低运行时内存）",
    lblMaxDim: "单图最大边长 (px，0 为不限)",
    lblWebp: "启用 WebP 有损压缩",
    webpNote: "iOS 14 以下或部分老旧 SVGAPlayer 可能不支持内嵌 WebP；svga-next 可放心开启。",
    lblQuality: "质量",
    lblPruneOrphans: "清理孤立未引用图片",
    pruneOrphansNote: "仅移除不被任何 Sprite 引用的废图；被图层引用的动态替换图不会被删除。",
    btnApply: "应用优化并对比",
    btnApplying: "处理中...",
    btnDownloadSingle: "下载优化后 .svga",
    btnCopyReport: "复制对比报告",
    copiedReport: "已复制 Markdown 对比报告",
    btnBatchZip: "批量打包 ZIP",
    btnBatchWorking: "打包中...",
    origLabel: "原版 (Original)",
    optLabel: "优化版 (Optimized)",
    bgChecker: "网格",
    bgDark: "纯黑",
    bgLight: "纯白",
    statSize: "体积",
    statMem: "内存",
    assetsTitle: "内嵌素材明细（按内存降序）",
    assetsMeta: (n, orphans, prot) => `共 ${n} 张${orphans ? ` · ${orphans} 张孤立` : ""}${prot ? ` · ${prot} 张已保护` : ""}`,
    colAssetPreview: "预览",
    colAssetKey: "imageKey",
    colAssetDim: "尺寸",
    colAssetMem: "预估内存",
    colAssetSize: "文件体积",
    colAssetProtect: "保护动态 Key",
    badgeOrphan: "孤立",
    badgeProtected: "已保护",
    batchTitle: "批量文件队列",
    colFile: "文件名",
    colFps: "帧率",
    colRes: "画布",
    colMem: "预估内存",
    colSize: "体积",
    colStatus: "状态",
    err1x: "暂不支持 SVGA 1.x (ZIP+JSON) 格式，请使用 SVGA 2.0 文件。",
    warnFps60: (v) => `帧率过高 (${v}fps > 60fps)`,
    warnFps30: (v) => `帧率偏高 (${v}fps > 30fps，建议 24~30fps)`,
    warnMem: (v) => `预估内存较高 (${v} MB)`,
    warnImg: (v) => `存在大图 (最长边 ${v}px)`,
    okHealth: "指标健康",
  },
  en: {
    title: "SVGA Slim",
    subtitle: "100% Client-Side · FPS Downsampling · Resolution Scaling · Optional WebP",
    lblReupload: "Open Files",
    lblReuploadFolder: "Open Folder",
    btnPickFiles: "Select .svga Files",
    btnPickFolder: "Select Folder (Auto-Detect)",
    btnOpenLogModal: "Scan Logs / URLs",
    lblHeaderLog: "Log Scan",
    logModalTitle: "Log / Remote SVGA Scanner",
    logModalHint: "Paste API/client logs or upload .log / .txt / .json / .har to extract .svga URLs",
    btnUploadLogFile: "Upload Log File",
    logPlaceholder: "Paste log text, JSON payload, or .svga URLs here...",
    btnScanLog: "Extract & Check SVGA",
    btnScanningLog: "Scanning...",
    colLogUrl: "SVGA URL",
    colLogHits: "Hits",
    colLogStatus: "Status",
    logNoUrls: "No .svga URLs found in the input",
    logSummary: (total, ok, cors, fail) => `${total} unique URL(s): ${ok} ready · ${cors} CORS blocked · ${fail} failed`,
    logStatusPending: "Fetching...",
    logStatusOk: "Ready",
    logStatusCors: "CORS Blocked",
    logStatus1x: "1.x Unsupported",
    logStatusFail: "Failed",
    btnDownloadCurlScript: "Export curl Script (.sh)",
    btnLoadRemoteSvga: (n) => `Load ${n} into Workbench`,
    dropTitle: "Drop a folder or .svga files here",
    dropHint: "Recursively detects .svga files in subfolders and preserves directory structure in ZIP export.",
    noSvgaFound: "No .svga files detected in the selected items",
    detectedCount: (n) => `Detected ${n} .svga file(s)`,
    secOpt: "Optimization",
    lblFps: "Target Frame Rate (FPS)",
    fpsKeep: "Keep Original",
    fpsCustom: "Custom...",
    lblScale: "Image Scale Ratio (Reduces RAM)",
    lblMaxDim: "Max Image Dimension (px, 0 = unlimited)",
    lblWebp: "Enable Lossy WebP Compression",
    webpNote: "Legacy SVGAPlayer on iOS < 14 may not decode WebP; modern players like svga-next work great.",
    lblQuality: "Quality",
    lblPruneOrphans: "Prune orphan unreferenced images",
    pruneOrphansNote: "Only removes images not referenced by any Sprite. Dynamic placeholder keys remain intact.",
    btnApply: "Optimize & Compare",
    btnApplying: "Optimizing...",
    btnDownloadSingle: "Download Optimized .svga",
    btnCopyReport: "Copy Report",
    copiedReport: "Copied Markdown report",
    btnBatchZip: "Batch Download ZIP",
    btnBatchWorking: "Packaging...",
    origLabel: "Original",
    optLabel: "Optimized",
    bgChecker: "Grid",
    bgDark: "Dark",
    bgLight: "Light",
    statSize: "Size",
    statMem: "Est. RAM",
    assetsTitle: "Embedded Assets (Top RAM)",
    assetsMeta: (n, orphans, prot) => `${n} image(s)${orphans ? ` · ${orphans} orphan` : ""}${prot ? ` · ${prot} protected` : ""}`,
    colAssetPreview: "Preview",
    colAssetKey: "imageKey",
    colAssetDim: "Dimensions",
    colAssetMem: "Est. RAM",
    colAssetSize: "File Size",
    colAssetProtect: "Protect Key",
    badgeOrphan: "Orphan",
    badgeProtected: "Protected",
    batchTitle: "Batch Queue",
    colFile: "File",
    colFps: "FPS",
    colRes: "Canvas",
    colMem: "Est. RAM",
    colSize: "Size",
    colStatus: "Health",
    err1x: "SVGA 1.x (ZIP+JSON) is not supported yet. Please use SVGA 2.0.",
    warnFps60: (v) => `FPS too high (${v}fps > 60fps)`,
    warnFps30: (v) => `High FPS (${v}fps > 30fps, 24-30fps recommended)`,
    warnMem: (v) => `High Est. RAM (${v} MB)`,
    warnImg: (v) => `Oversized image (${v}px)`,
    okHealth: "Healthy",
  },
};

let lang = localStorage.getItem("svga_slim_lang") || (navigator.language.startsWith("zh") ? "zh" : "en");
let loadedFiles = []; // [{ name, rawBytes, movie, report }]
let activeIndex = 0;
let lastOptBytes = null;
let lastOptName = "";
let lastOptReport = null;

function t(k) { return I18N[lang][k]; }

let _assetThumbUrls = [];

function showToast(msg, type = "error") {
  const container = document.getElementById("toastContainer");
  if (!container) return;
  const el = document.createElement("div");
  el.className = type === "ok" ? "toast ok" : "toast";
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4500);
}

function updatePlayButton(playing) {
  const btn = document.getElementById("playBtn");
  if (btn) btn.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
}

function updateTimeReadout(pct) {
  const el = document.getElementById("timeReadout");
  const item = loadedFiles[activeIndex];
  if (!el || !item) return;
  const totalSec = item.report.duration || 0;
  const totalFrames = item.report.frames || 0;
  const curSec = (pct * totalSec).toFixed(2);
  const curFrame = totalFrames > 0 ? Math.min(totalFrames, Math.round(pct * (totalFrames - 1)) + 1) : 0;
  el.textContent = `${curSec}s · ${curFrame}/${totalFrames}f`;
}

const dualPlayer = new DualSvgaPlayer(
  "#canvasLeft",
  "#canvasRight",
  (pct) => {
    const seeker = document.getElementById("seeker");
    if (seeker) seeker.value = Math.round(pct * 1000);
    updateTimeReadout(pct);
  },
  (playing) => updatePlayButton(playing)
);

function formatBytes(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDeltaBadge(origVal, newVal) {
  if (!origVal || origVal <= 0) return "";
  const pct = ((newVal - origVal) / origVal) * 100;
  const absStr = Math.abs(pct).toFixed(1);
  if (pct < -0.05) return `<span class="delta-good">(-${absStr}%)</span>`;
  if (pct > 0.05) return `<span class="delta-bad">(+${absStr}%)</span>`;
  return `<span>(0.0%)</span>`;
}

function renderStats() {
  const item = loadedFiles[activeIndex];
  if (!item || !lastOptReport) return;
  const origR = item.report;
  const optR = lastOptReport;

  document.getElementById("origStats").innerHTML = `
    <span>${origR.fps} fps · ${origR.frames}f · ${origR.duration.toFixed(2)}s</span>
    <span>${t("statSize")}: <b>${formatBytes(origR.fileSize)}</b></span>
    <span>${t("statMem")}: <b>${origR.estMemMb.toFixed(1)} MB</b></span>
  `;
  document.getElementById("optStats").innerHTML = `
    <span>${optR.fps} fps · ${optR.frames}f · ${optR.duration.toFixed(2)}s</span>
    <span>${t("statSize")}: <b>${formatBytes(optR.fileSize)}</b> ${formatDeltaBadge(origR.fileSize, optR.fileSize)}</span>
    <span>${t("statMem")}: <b>${optR.estMemMb.toFixed(1)} MB</b> ${formatDeltaBadge(origR.estMemBytes, optR.estMemBytes)}</span>
  `;
}

function applyI18n() {
  const d = I18N[lang];
  const textIds = [
    "title", "subtitle", "lblReupload", "lblReuploadFolder", "lblHeaderLog",
    "btnPickFiles", "btnPickFolder", "btnOpenLogModal",
    "logModalTitle", "logModalHint", "btnUploadLogFile", "btnScanLog",
    "colLogUrl", "colLogHits", "colLogStatus", "btnDownloadCurlScript",
    "dropTitle", "dropHint", "secOpt", "lblFps",
    "lblScale", "lblMaxDim", "lblWebp", "webpNote", "lblQuality",
    "lblPruneOrphans", "pruneOrphansNote",
    "btnApply", "btnDownloadSingle", "btnCopyReport", "btnBatchZip",
    "origLabel", "optLabel", "assetsTitle",
    "colAssetPreview", "colAssetKey", "colAssetDim", "colAssetMem", "colAssetSize", "colAssetProtect",
    "batchTitle", "colFile", "colFps", "colRes", "colMem", "colSize", "colStatus"
  ];
  for (const id of textIds) {
    const el = document.getElementById(id);
    if (el && typeof d[id] === "string") el.textContent = d[id];
  }
  const keepOpt = document.getElementById("fpsKeepOpt");
  if (keepOpt) keepOpt.textContent = d.fpsKeep;
  const customOpt = document.getElementById("fpsCustomOpt");
  if (customOpt) customOpt.textContent = d.fpsCustom;
  const logInput = document.getElementById("logTextInput");
  if (logInput) logInput.placeholder = d.logPlaceholder;
  document.getElementById("bgCheckerBtn").textContent = d.bgChecker;
  document.getElementById("bgDarkBtn").textContent = d.bgDark;
  document.getElementById("bgLightBtn").textContent = d.bgLight;
  document.getElementById("langBtn").textContent = lang === "zh" ? "English" : "中文";

  renderBatchTable();
  if (loadedFiles[activeIndex]) {
    renderWarnings(loadedFiles[activeIndex].report);
    renderAssetsTable(loadedFiles[activeIndex]);
    renderStats();
  }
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
  const pruneOrphans = document.getElementById("pruneOrphansCheck").checked;
  const item = loadedFiles[activeIndex];
  const protectedKeys = item?.protectedKeys || new Set();
  return { targetFps, scaleRatio, maxDim, useWebp, webpQuality, pruneOrphans, protectedKeys };
}

function renderWarnings(report) {
  const box = document.getElementById("warnList");
  box.innerHTML = "";
  if (!report.warnings.length) {
    box.innerHTML = `<span class="badge ok">${t("okHealth")}</span>`;
    return;
  }
  for (const w of report.warnings) {
    const span = document.createElement("span");
    span.className = `badge ${w.level}`;
    if (w.code === "FPS_GT_60") span.textContent = I18N[lang].warnFps60(w.value);
    else if (w.code === "FPS_GT_30") span.textContent = I18N[lang].warnFps30(w.value);
    else if (w.code === "MEM_HIGH") span.textContent = I18N[lang].warnMem(w.value);
    else if (w.code === "IMG_OVERSIZE") span.textContent = I18N[lang].warnImg(w.value);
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
      ? `<span class="badge warn">${r.warnings.length}</span>`
      : `<span class="badge ok">OK</span>`;
    const nameCell = document.createElement("td");
    nameCell.textContent = item.relativePath || item.name;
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

function clearAssetThumbUrls() {
  for (const url of _assetThumbUrls) {
    URL.revokeObjectURL(url);
  }
  _assetThumbUrls = [];
}

function renderAssetsTable(item) {
  clearAssetThumbUrls();
  const tbody = document.getElementById("assetsBody");
  const meta = document.getElementById("assetsMeta");
  if (!tbody || !item) return;

  const details = item.report.imageDetails || [];
  const totalMem = item.report.estMemBytes || 0;
  const protSet = item.protectedKeys || (item.protectedKeys = new Set());
  if (meta) {
    meta.textContent = I18N[lang].assetsMeta(details.length, item.report.orphanCount || 0, protSet.size);
  }

  tbody.innerHTML = "";
  for (const imgInfo of details) {
    const tr = document.createElement("tr");
    tr.style.cursor = "default";

    // Preview cell
    const tdPrev = document.createElement("td");
    const thumbBox = document.createElement("div");
    thumbBox.className = "thumb-box";
    const rawBytes = item.movie.images?.[imgInfo.key];
    if (rawBytes instanceof Uint8Array && imgInfo.mime !== "unknown") {
      const url = URL.createObjectURL(new Blob([rawBytes], { type: imgInfo.mime }));
      _assetThumbUrls.push(url);
      const img = document.createElement("img");
      img.src = url;
      img.alt = imgInfo.key;
      thumbBox.appendChild(img);
    }
    tdPrev.appendChild(thumbBox);
    tr.appendChild(tdPrev);

    // Key + badges
    const tdKey = document.createElement("td");
    const keySpan = document.createElement("span");
    keySpan.className = "mono";
    keySpan.textContent = imgInfo.key;
    tdKey.appendChild(keySpan);
    if (!imgInfo.referenced) {
      const b = document.createElement("span");
      b.className = "badge warn";
      b.style.marginLeft = "6px";
      b.textContent = t("badgeOrphan");
      tdKey.appendChild(b);
    }
    if (protSet.has(imgInfo.key)) {
      const b = document.createElement("span");
      b.className = "badge ok";
      b.style.marginLeft = "6px";
      b.textContent = t("badgeProtected");
      tdKey.appendChild(b);
    }
    tr.appendChild(tdKey);

    // Dimensions
    const tdDim = document.createElement("td");
    tdDim.className = "mono";
    tdDim.textContent = `${imgInfo.width}×${imgInfo.height}`;
    tr.appendChild(tdDim);

    // Est RAM
    const tdMem = document.createElement("td");
    tdMem.className = "mono";
    const memPct = totalMem > 0 ? ((imgInfo.memBytes / totalMem) * 100).toFixed(0) : "0";
    tdMem.textContent = `${(imgInfo.memBytes / (1024 * 1024)).toFixed(2)} MB (${memPct}%)`;
    tr.appendChild(tdMem);

    // File Size
    const tdSize = document.createElement("td");
    tdSize.className = "mono";
    tdSize.textContent = formatBytes(imgInfo.fileBytes);
    tr.appendChild(tdSize);

    // Protect checkbox
    const tdProt = document.createElement("td");
    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.checked = protSet.has(imgInfo.key);
    chk.disabled = !imgInfo.referenced;
    chk.onchange = () => {
      if (chk.checked) protSet.add(imgInfo.key);
      else protSet.delete(imgInfo.key);
      renderAssetsTable(item);
      runOptimizeAndCompare();
    };
    tdProt.appendChild(chk);
    tr.appendChild(tdProt);

    tbody.appendChild(tr);
  }
}

async function selectFile(idx) {
  activeIndex = idx;
  renderBatchTable();
  const item = loadedFiles[idx];
  if (!item) return;

  document.getElementById("emptyState").classList.add("hidden");
  document.getElementById("workbench").classList.remove("hidden");
  document.getElementById("btnReupload").classList.remove("hidden");
  document.getElementById("btnReuploadFolder").classList.remove("hidden");

  renderWarnings(item.report);
  renderAssetsTable(item);
  await runOptimizeAndCompare();
}

async function runOptimizeAndCompare() {
  const item = loadedFiles[activeIndex];
  if (!item) return;

  const btnApply = document.getElementById("btnApply");
  if (btnApply) {
    btnApply.disabled = true;
    btnApply.textContent = t("btnApplying");
  }
  try {
    const opts = getOptions();
    const optMovie = await optimizeSvga(item.movie, opts);
    const optBytes = await encodeSvga(optMovie);
    const optReport = await inspectSvga(optMovie, optBytes.byteLength);

    lastOptBytes = optBytes;
    lastOptReport = optReport;
    lastOptName = item.name.replace(/\.svga$/i, "") + `_${optReport.fps}fps.svga`;

    renderStats();
    await dualPlayer.load(item.rawBytes, optBytes, item.report.duration);
  } catch (err) {
    showToast(`${item.name}: ${err.message}`);
  } finally {
    if (btnApply) {
      btnApply.disabled = false;
      btnApply.textContent = t("btnApply");
    }
  }
}

async function readDirectoryHandle(dirHandle, prefix = "") {
  const results = [];
  const nextPrefix = prefix ? `${prefix}/${dirHandle.name}` : dirHandle.name;
  for await (const entry of dirHandle.values()) {
    if (entry.kind === "file") {
      if (entry.name.toLowerCase().endsWith(".svga")) {
        const file = await entry.getFile();
        results.push({ file, relativePath: `${nextPrefix}/${file.name}` });
      }
    } else if (entry.kind === "directory") {
      const nested = await readDirectoryHandle(entry, nextPrefix);
      results.push(...nested);
    }
  }
  return results;
}

async function pickFolder(folderInput) {
  if (typeof window.showDirectoryPicker === "function") {
    try {
      const dirHandle = await window.showDirectoryPicker({ mode: "read" });
      const entries = await readDirectoryHandle(dirHandle);
      await handleFileEntries(entries);
      return;
    } catch (err) {
      if (err?.name === "AbortError") return;
      // Fallback to webkitdirectory input if File System Access API is blocked
    }
  }
  folderInput.click();
}

async function readEntryFiles(entry, prefix = "") {
  if (!entry) return [];
  if (entry.isFile) {
    const file = await new Promise((resolve, reject) => entry.file(resolve, reject));
    const rel = prefix ? `${prefix}/${file.name}` : file.name;
    return [{ file, relativePath: rel }];
  }
  if (entry.isDirectory) {
    const reader = entry.createReader();
    const entries = [];
    while (true) {
      const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
      if (!batch.length) break;
      entries.push(...batch);
    }
    const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
    const nested = await Promise.all(entries.map((child) => readEntryFiles(child, nextPrefix)));
    return nested.flat();
  }
  return [];
}

async function extractFilesFromDataTransfer(dataTransfer) {
  const items = Array.from(dataTransfer?.items || []);
  const entries = items
    .map((it) => (typeof it.webkitGetAsEntry === "function" ? it.webkitGetAsEntry() : null))
    .filter(Boolean);

  if (entries.length > 0) {
    const nested = await Promise.all(entries.map((entry) => readEntryFiles(entry)));
    return nested.flat();
  }
  return Array.from(dataTransfer?.files || []).map((file) => ({
    file,
    relativePath: file.webkitRelativePath || file.name,
  }));
}

async function handleFileEntries(entries) {
  const svgaEntries = entries.filter(({ file }) => file.name.toLowerCase().endsWith(".svga"));
  if (!svgaEntries.length) {
    const logEntry = entries.find(({ file }) => /\.(log|txt|json|har)$/i.test(file.name));
    if (logEntry) {
      const text = await logEntry.file.text();
      openLogModalWithText(text);
      return;
    }
    showToast(t("noSvgaFound"));
    return;
  }

  const parsed = [];
  for (const { file, relativePath } of svgaEntries) {
    try {
      const buf = await file.arrayBuffer();
      const { movie, fileSize } = await decodeSvga(buf);
      const report = await inspectSvga(movie, fileSize);
      parsed.push({
        name: file.name,
        relativePath: relativePath || file.name,
        rawBytes: new Uint8Array(buf),
        movie,
        report,
        protectedKeys: new Set(),
      });
    } catch (err) {
      if (err.message === "SVGA_1X_UNSUPPORTED") {
        showToast(`${relativePath || file.name}: ${t("err1x")}`);
      } else {
        showToast(`${relativePath || file.name}: ${err.message}`);
      }
    }
  }
  if (!parsed.length) return;
  loadedFiles = parsed;
  if (loadedFiles.length > 1) {
    showToast(I18N[lang].detectedCount(loadedFiles.length));
  }
  document.getElementById("btnBatchZip").classList.toggle("hidden", loadedFiles.length <= 1);
  await selectFile(0);
}

async function handleFiles(fileList) {
  const entries = Array.from(fileList || []).map((file) => ({
    file,
    relativePath: file.webkitRelativePath || file.name,
  }));
  await handleFileEntries(entries);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// --- Log / URL Scanner ---
let logScanResults = []; // [{ url, name, hits, status: 'pending'|'ok'|'cors'|'1x'|'fail', item }]

function extractSvgaUrlsFromText(text) {
  const normalized = (text || "").replace(/\\\//g, "/");
  const regex = /https?:\/\/[^\s"'<>\\`\])]+?\.svga(?:\?[^\s"'<>\\`\])]*)?/gi;
  const counts = new Map();
  let match;
  while ((match = regex.exec(normalized)) !== null) {
    const url = match[0];
    counts.set(url, (counts.get(url) || 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([url, hits]) => {
      let name = "remote.svga";
      try {
        const u = new URL(url);
        const seg = u.pathname.split("/").filter(Boolean).pop();
        if (seg) name = decodeURIComponent(seg);
      } catch {
        // fallback name
      }
      return { url, name, hits, status: "pending", item: null };
    });
}

function renderLogResults() {
  const box = document.getElementById("logResultBox");
  const tbody = document.getElementById("logResultBody");
  const summary = document.getElementById("logSummary");
  const btnCurl = document.getElementById("btnDownloadCurlScript");
  const btnLoad = document.getElementById("btnLoadRemoteSvga");
  if (!box || !tbody) return;

  box.classList.remove("hidden");
  let okCount = 0;
  let corsCount = 0;
  let failCount = 0;

  tbody.innerHTML = "";
  for (const row of logScanResults) {
    if (row.status === "ok") okCount++;
    else if (row.status === "cors") corsCount++;
    else if (row.status === "1x" || row.status === "fail") failCount++;

    const tr = document.createElement("tr");
    tr.style.cursor = "default";

    const tdUrl = document.createElement("td");
    tdUrl.className = "url-cell mono";
    tdUrl.title = row.url;
    tdUrl.textContent = row.url;
    tr.appendChild(tdUrl);

    const tdHits = document.createElement("td");
    tdHits.className = "mono";
    tdHits.textContent = String(row.hits);
    tr.appendChild(tdHits);

    const tdStatus = document.createElement("td");
    const badge = document.createElement("span");
    if (row.status === "ok") {
      badge.className = "badge ok";
      badge.textContent = t("logStatusOk");
    } else if (row.status === "cors") {
      badge.className = "badge warn";
      badge.textContent = t("logStatusCors");
    } else if (row.status === "pending") {
      badge.className = "badge";
      badge.textContent = t("logStatusPending");
    } else if (row.status === "1x") {
      badge.className = "badge high";
      badge.textContent = t("logStatus1x");
    } else {
      badge.className = "badge high";
      badge.textContent = t("logStatusFail");
    }
    tdStatus.appendChild(badge);
    tr.appendChild(tdStatus);
    tbody.appendChild(tr);
  }

  summary.textContent = I18N[lang].logSummary(logScanResults.length, okCount, corsCount, failCount);
  btnLoad.classList.toggle("hidden", okCount === 0);
  btnLoad.textContent = I18N[lang].btnLoadRemoteSvga(okCount);
  btnCurl.classList.toggle("hidden", corsCount + failCount === 0);
}

async function scanLogText() {
  const text = document.getElementById("logTextInput").value;
  const extracted = extractSvgaUrlsFromText(text);
  if (!extracted.length) {
    showToast(t("logNoUrls"));
    return;
  }

  const btnScan = document.getElementById("btnScanLog");
  btnScan.disabled = true;
  btnScan.textContent = t("btnScanningLog");

  logScanResults = extracted;
  renderLogResults();

  const queue = [...logScanResults];
  const worker = async () => {
    while (queue.length > 0) {
      const entry = queue.shift();
      try {
        const res = await fetch(entry.url, { mode: "cors" });
        if (!res.ok) {
          entry.status = "fail";
        } else {
          const buf = await res.arrayBuffer();
          const { movie, fileSize } = await decodeSvga(buf);
          const report = await inspectSvga(movie, fileSize);
          entry.status = "ok";
          entry.item = {
            name: entry.name,
            relativePath: entry.name,
            rawBytes: new Uint8Array(buf),
            movie,
            report,
            protectedKeys: new Set(),
          };
        }
      } catch (err) {
        if (err?.message === "SVGA_1X_UNSUPPORTED") {
          entry.status = "1x";
        } else if (err instanceof TypeError) {
          // Network or CORS block in browser fetch()
          entry.status = "cors";
        } else {
          entry.status = "fail";
        }
      }
      renderLogResults();
    }
  };

  try {
    await Promise.all(Array.from({ length: Math.min(4, logScanResults.length) }, worker));
  } finally {
    btnScan.disabled = false;
    btnScan.textContent = t("btnScanLog");
  }
}

function openLogModalWithText(initialText = "") {
  const modal = document.getElementById("logModal");
  const textarea = document.getElementById("logTextInput");
  modal.classList.remove("hidden");
  if (initialText) {
    textarea.value = initialText;
    scanLogText();
  }
}

window.addEventListener("DOMContentLoaded", () => {
  applyI18n();
  updatePlayButton(false);

  const dropZone = document.getElementById("dropZone");
  const fileInput = document.getElementById("fileInput");
  const folderInput = document.getElementById("folderInput");

  document.getElementById("btnPickFiles").onclick = (e) => {
    e.stopPropagation();
    fileInput.click();
  };
  document.getElementById("btnPickFolder").onclick = (e) => {
    e.stopPropagation();
    pickFolder(folderInput);
  };
  document.getElementById("btnOpenLogModal").onclick = (e) => {
    e.stopPropagation();
    openLogModalWithText();
  };
  document.getElementById("btnHeaderLog").onclick = () => openLogModalWithText();
  document.getElementById("btnCloseLogModal").onclick = () => {
    document.getElementById("logModal").classList.add("hidden");
  };
  document.getElementById("logModal").onclick = (e) => {
    if (e.target.id === "logModal") document.getElementById("logModal").classList.add("hidden");
  };
  document.getElementById("btnUploadLogFile").onclick = () => document.getElementById("logFileInput").click();
  document.getElementById("logFileInput").onchange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const text = await file.text();
    document.getElementById("logTextInput").value = text;
    await scanLogText();
  };
  document.getElementById("btnScanLog").onclick = scanLogText;
  document.getElementById("btnLoadRemoteSvga").onclick = async () => {
    const readyItems = logScanResults.filter((r) => r.status === "ok" && r.item).map((r) => r.item);
    if (!readyItems.length) return;
    loadedFiles = readyItems;
    document.getElementById("logModal").classList.add("hidden");
    document.getElementById("btnBatchZip").classList.toggle("hidden", loadedFiles.length <= 1);
    await selectFile(0);
  };
  document.getElementById("btnDownloadCurlScript").onclick = () => {
    const targets = logScanResults.filter((r) => r.status === "cors" || r.status === "fail");
    if (!targets.length) return;
    const used = new Map();
    const lines = [
      "#!/usr/bin/env bash",
      "set -euo pipefail",
      "mkdir -p svga_from_logs",
      "cd svga_from_logs",
    ];
    for (const r of targets) {
      const base = r.name.replace(/[^a-zA-Z0-9._-]/g, "_") || "remote.svga";
      const c = used.get(base) || 0;
      used.set(base, c + 1);
      const outName = c === 0 ? base : base.replace(/(\.svga)?$/i, `_${c}$1`);
      const safeUrl = r.url.replace(/'/g, `'\\''`);
      lines.push(`curl -fsSL -o '${outName}' '${safeUrl}' || echo "FAILED: ${safeUrl}"`);
    }
    downloadBlob(new Blob([lines.join("\n") + "\n"], { type: "text/x-shellscript" }), "download_svga.sh");
  };
  document.getElementById("btnReupload").onclick = () => fileInput.click();
  document.getElementById("btnReuploadFolder").onclick = () => pickFolder(folderInput);

  fileInput.onchange = (e) => {
    handleFiles(e.target.files);
    e.target.value = "";
  };
  folderInput.onchange = (e) => {
    handleFiles(e.target.files);
    e.target.value = "";
  };

  dropZone.ondragover = (e) => { e.preventDefault(); dropZone.classList.add("drag"); };
  dropZone.ondragleave = () => dropZone.classList.remove("drag");
  dropZone.ondrop = async (e) => {
    e.preventDefault();
    dropZone.classList.remove("drag");
    const entries = await extractFilesFromDataTransfer(e.dataTransfer);
    await handleFileEntries(entries);
  };

  // Also allow dropping files/folders anywhere when already in workbench
  document.body.ondragover = (e) => e.preventDefault();
  document.body.ondrop = async (e) => {
    if (e.target.closest("#dropZone")) return;
    e.preventDefault();
    const entries = await extractFilesFromDataTransfer(e.dataTransfer);
    if (entries.length) await handleFileEntries(entries);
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

  document.getElementById("bgSwitcher").onclick = (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    const bgClass = btn.dataset.bg;
    document.querySelectorAll("#bgSwitcher .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".stage").forEach((st) => {
      st.classList.remove("bg-checker", "bg-dark", "bg-light");
      st.classList.add(bgClass);
    });
  };

  document.getElementById("btnApply").onclick = runOptimizeAndCompare;
  document.getElementById("playBtn").onclick = () => dualPlayer.toggle();

  const stepFrame = (delta) => {
    const item = loadedFiles[activeIndex];
    if (!item || !item.report.frames) return;
    dualPlayer.pause();
    const total = item.report.frames;
    const curFrame = Math.round(dualPlayer.progress * (total - 1));
    const nextFrame = Math.max(0, Math.min(total - 1, curFrame + delta));
    dualPlayer.seek(total > 1 ? nextFrame / (total - 1) : 0);
  };
  document.getElementById("prevFrameBtn").onclick = () => stepFrame(-1);
  document.getElementById("nextFrameBtn").onclick = () => stepFrame(1);

  document.getElementById("seeker").oninput = (e) => {
    dualPlayer.pause();
    dualPlayer.seek(Number(e.target.value) / 1000);
  };

  document.getElementById("btnDownloadSingle").onclick = () => {
    if (!lastOptBytes) return;
    downloadBlob(new Blob([lastOptBytes], { type: "application/octet-stream" }), lastOptName);
  };

  document.getElementById("btnCopyReport").onclick = async () => {
    const item = loadedFiles[activeIndex];
    if (!item || !lastOptReport) return;
    const origR = item.report;
    const optR = lastOptReport;
    const sizePct = origR.fileSize > 0 ? (((optR.fileSize - origR.fileSize) / origR.fileSize) * 100).toFixed(1) : "0.0";
    const memPct = origR.estMemBytes > 0 ? (((optR.estMemBytes - origR.estMemBytes) / origR.estMemBytes) * 100).toFixed(1) : "0.0";
    const md = [
      `### SVGA Slim Report: \`${item.relativePath || item.name}\``,
      `| Metric | Original | Optimized | Delta |`,
      `| --- | --- | --- | --- |`,
      `| FPS | ${origR.fps} fps | ${optR.fps} fps | ${optR.frames}/${origR.frames}f |`,
      `| File Size | ${formatBytes(origR.fileSize)} | ${formatBytes(optR.fileSize)} | ${Number(sizePct) > 0 ? "+" : ""}${sizePct}% |`,
      `| Est. RAM | ${origR.estMemMb.toFixed(2)} MB | ${optR.estMemMb.toFixed(2)} MB | ${Number(memPct) > 0 ? "+" : ""}${memPct}% |`,
      `| Assets | ${origR.imageCount} (${origR.orphanCount || 0} orphan) | ${optR.imageCount} | - |`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(md);
      showToast(t("copiedReport"), "ok");
    } catch (err) {
      showToast(`Copy failed: ${err.message}`);
    }
  };

  document.getElementById("btnBatchZip").onclick = async () => {
    if (!loadedFiles.length) return;
    const btnZip = document.getElementById("btnBatchZip");
    btnZip.disabled = true;
    btnZip.textContent = t("btnBatchWorking");
    try {
      const opts = getOptions();
      const zip = new window.JSZip();
      const usedNames = new Map();
      for (const item of loadedFiles) {
        const optMovie = await optimizeSvga(item.movie, {
          ...opts,
          protectedKeys: item.protectedKeys || new Set(),
        });
        const optBytes = await encodeSvga(optMovie);
        const relPath = item.relativePath || item.name;
        const count = usedNames.get(relPath) || 0;
        usedNames.set(relPath, count + 1);
        const outPath = count === 0 ? relPath : relPath.replace(/(\.svga)?$/i, ` (${count})$1`);
        zip.file(outPath, optBytes);
      }
      const zipBlob = await zip.generateAsync({ type: "blob" });
      downloadBlob(zipBlob, "svga-optimized.zip");
    } catch (err) {
      showToast(`Batch ZIP failed: ${err.message}`);
    } finally {
      btnZip.disabled = false;
      btnZip.textContent = t("btnBatchZip");
    }
  };
});
