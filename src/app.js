import { DEFAULT_THRESHOLDS, decodeSvga, encodeSvga, evaluateWarnings, inspectSvga } from "./codec.js?v=20261221j";
import { optimizeSvga } from "./optimizer.js?v=20261221j";
import { DualSvgaPlayer } from "./player.js?v=20261221j";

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
    lblFps: "帧率上限 (FPS，只降不升)",
    fpsKeep: "保持原帧率",
    fpsCustom: "自定义...",
    lblScale: "分辨率缩放（降低运行时内存）",
    lblMaxCanvasRatio: "贴图相对画布上限 (防过采样)",
    ratio2x: "≤ 2.0x 画布 (保留二倍高清图)",
    ratio15x: "≤ 1.5x 画布",
    ratio1x: "≤ 1.0x 画布 (严格1:1)",
    ratioOff: "不限 (仅 2048px 硬件封顶)",
    lblPngQuant: "8-bit PNG 量化压缩 (TinyPNG 原理，全端兼容)",
    pngQuantNote: "输出标准 PNG，Android / iOS / Safari 100% 原生可播，无黑屏风险。",
    lblWebp: "启用 WebP 有损压缩（进阶）",
    webpUnsupportedBrowser: "当前浏览器不支持原生 WebP 编码，已自动启用 WASM 编码器（首次加载需几秒）。",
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
    tabIssues: (n) => `异常 (${n})`,
    tabOptimizable: (n, evaluating) => evaluating ? `可优化 (${n}…)` : `可优化 (${n})`,
    tabAll: (n) => `全部 (${n})`,
    tabOk: (n) => `健康 (${n})`,
    batchSummary: (issues, opt, ok) => `${issues} 个异常 · ${opt} 个可优化 · ${ok} 个达标`,
    btnCopyIssues: "复制异常清单",
    copiedIssues: "已复制异常文件整改清单 (Markdown)",
    btnBatchOptimizableZip: (n) => `仅打包可优化 (${n})`,
    btnBatchIssuesZip: (n) => `仅打包优化异常 (${n})`,
    lblThresholds: "检测基线标准",
    lblThFps: "FPS 上限 (0=不限)",
    lblThMem: "内存上限 (MB)",
    lblThSize: "体积上限 (KB)",
    lblThRatio: "贴图超画布倍率 (0=不限)",
    emptyIssues: "所有文件均符合当前基线要求",
    err1x: "暂不支持 SVGA 1.x (ZIP+JSON) 格式，请使用 SVGA 2.0 文件。",
    warnFpsHigh: (v, l) => `帧率超标 (${v} > ${l}fps)`,
    warnMem: (v, l) => `内存超标 (${v} > ${l}MB)`,
    warnSize: (v, l) => `体积超标 (${v} > ${l}KB)`,
    warnImg: (v, l) => `超硬件纹理红线 (${v} > ${l}px)`,
    warnImgGtCanvas: (v, l, r) => `贴图超画布 (${v} > ${l}px · ${r}x)`,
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
    lblFps: "Max FPS Cap (Downsample Only)",
    fpsKeep: "Keep Original",
    fpsCustom: "Custom...",
    lblScale: "Image Scale Ratio (Reduces RAM)",
    lblMaxCanvasRatio: "Max Texture / Canvas Ratio",
    ratio2x: "≤ 2.0x Canvas (Keep 2x Retina)",
    ratio15x: "≤ 1.5x Canvas",
    ratio1x: "≤ 1.0x Canvas (Strict 1:1)",
    ratioOff: "Unlimited (2048px HW cap only)",
    lblPngQuant: "8-bit PNG Quantization (TinyPNG style, 100% safe)",
    pngQuantNote: "Outputs standard PNG with full Android/iOS/Safari compatibility.",
    lblWebp: "Enable Lossy WebP Compression (Advanced)",
    webpUnsupportedBrowser: "Browser lacks native WebP encoding; using WASM WebP encoder fallback.",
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
    tabIssues: (n) => `Issues (${n})`,
    tabOptimizable: (n, evaluating) => evaluating ? `Optimizable (${n}…)` : `Optimizable (${n})`,
    tabAll: (n) => `All (${n})`,
    tabOk: (n) => `Healthy (${n})`,
    batchSummary: (issues, opt, ok) => `${issues} issues · ${opt} optimizable · ${ok} healthy`,
    btnCopyIssues: "Copy Issues",
    copiedIssues: "Copied non-compliant list (Markdown)",
    btnBatchOptimizableZip: (n) => `Optimize Actionable (${n})`,
    btnBatchIssuesZip: (n) => `Optimize Issues ZIP (${n})`,
    lblThresholds: "Audit Thresholds",
    lblThFps: "Max FPS (0=off)",
    lblThMem: "Max RAM (MB)",
    lblThSize: "Max Size (KB)",
    lblThRatio: "Max Texture/Canvas Ratio",
    emptyIssues: "All files meet the current thresholds",
    err1x: "SVGA 1.x (ZIP+JSON) is not supported yet. Please use SVGA 2.0.",
    warnFpsHigh: (v, l) => `High FPS (${v} > ${l}fps)`,
    warnMem: (v, l) => `High RAM (${v} > ${l}MB)`,
    warnSize: (v, l) => `Large Size (${v} > ${l}KB)`,
    warnImg: (v, l) => `Exceeds 2048px limit (${v} > ${l}px)`,
    warnImgGtCanvas: (v, l, r) => `Texture > canvas (${v} > ${l}px · ${r}x)`,
    okHealth: "Healthy",
  },
};

let lang = localStorage.getItem("svga_slim_lang") || (navigator.language.startsWith("zh") ? "zh" : "en");
let loadedFiles = []; // [{ name, relativePath, rawBytes, movie, report, protectedKeys }]
let activeIndex = 0;
let batchFilter = "issues";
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
    "lblScale", "lblMaxCanvasRatio", "lblPngQuant", "pngQuantNote", "lblWebp", "webpNote", "lblQuality",
    "lblPruneOrphans", "pruneOrphansNote",
    "btnApply", "btnDownloadSingle", "btnCopyReport", "btnBatchZip",
    "origLabel", "optLabel", "assetsTitle",
    "colAssetPreview", "colAssetKey", "colAssetDim", "colAssetMem", "colAssetSize", "colAssetProtect",
    "batchTitle", "btnCopyIssues", "lblThresholds", "lblThFps", "lblThMem", "lblThSize", "lblThRatio",
    "colFile", "colFps", "colRes", "colMem", "colSize", "colStatus"
  ];
  for (const id of textIds) {
    const el = document.getElementById(id);
    if (el && typeof d[id] === "string") el.textContent = d[id];
  }
  const keepOpt = document.getElementById("fpsKeepOpt");
  if (keepOpt) keepOpt.textContent = d.fpsKeep;
  const customOpt = document.getElementById("fpsCustomOpt");
  if (customOpt) customOpt.textContent = d.fpsCustom;
  document.getElementById("ratio2xOpt").textContent = d.ratio2x;
  document.getElementById("ratio15xOpt").textContent = d.ratio15x;
  document.getElementById("ratio1xOpt").textContent = d.ratio1x;
  document.getElementById("ratioOffOpt").textContent = d.ratioOff;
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
  const maxCanvasRatio = Number(document.getElementById("maxCanvasRatioSelect").value) || 0;
  const usePngQuant = document.getElementById("pngQuantCheck").checked;
  const useWebp = document.getElementById("webpCheck").checked;
  const webpQuality = Number(document.getElementById("webpQuality").value) / 100;
  const pruneOrphans = document.getElementById("pruneOrphansCheck").checked;
  const item = loadedFiles[activeIndex];
  const protectedKeys = item?.protectedKeys || new Set();
  return { targetFps, scaleRatio, maxCanvasRatio, usePngQuant, useWebp, webpQuality, pruneOrphans, protectedKeys };
}

const PREFS_KEY = "svga_slim_prefs_v5";

function savePrefs() {
  try {
    const prefs = {
      fpsSelect: document.getElementById("fpsSelect").value,
      fpsCustom: document.getElementById("fpsCustom").value,
      scaleSelect: document.getElementById("scaleSelect").value,
      maxCanvasRatioSelect: document.getElementById("maxCanvasRatioSelect").value,
      pngQuantCheck: document.getElementById("pngQuantCheck").checked,
      webpCheck: document.getElementById("webpCheck").checked,
      webpQuality: document.getElementById("webpQuality").value,
      pruneOrphansCheck: document.getElementById("pruneOrphansCheck").checked,
      thFps: document.getElementById("thFps").value,
      thMem: document.getElementById("thMem").value,
      thSize: document.getElementById("thSize").value,
      thRatio: document.getElementById("thRatio").value,
    };
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return;
    const prefs = JSON.parse(raw);
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el && val !== undefined) el.value = val;
    };
    setVal("fpsSelect", prefs.fpsSelect);
    setVal("fpsCustom", prefs.fpsCustom);
    setVal("scaleSelect", prefs.scaleSelect);
    setVal("maxCanvasRatioSelect", prefs.maxCanvasRatioSelect);
    setVal("webpQuality", prefs.webpQuality);
    setVal("thFps", prefs.thFps);
    setVal("thMem", prefs.thMem);
    setVal("thSize", prefs.thSize);
    setVal("thRatio", prefs.thRatio);
    if (typeof prefs.pngQuantCheck === "boolean") {
      document.getElementById("pngQuantCheck").checked = prefs.pngQuantCheck;
    }
    if (typeof prefs.webpCheck === "boolean") {
      document.getElementById("webpCheck").checked = prefs.webpCheck;
    }
    if (typeof prefs.pruneOrphansCheck === "boolean") {
      document.getElementById("pruneOrphansCheck").checked = prefs.pruneOrphansCheck;
    }
    document.getElementById("fpsCustom").classList.toggle("hidden", document.getElementById("fpsSelect").value !== "-1");
    document.getElementById("webpQualityRow").classList.toggle("hidden", !document.getElementById("webpCheck").checked);
    document.getElementById("webpQualityVal").textContent = `${document.getElementById("webpQuality").value}%`;
  } catch {
    // ignore invalid stored prefs
  }
}

let _supportsWebpEncode = null;
function checkWebpEncodeSupport() {
  if (_supportsWebpEncode !== null) return _supportsWebpEncode;
  const c = document.createElement("canvas");
  c.width = 1;
  c.height = 1;
  _supportsWebpEncode = c.toDataURL("image/webp").startsWith("data:image/webp");
  return _supportsWebpEncode;
}

function syncOptionsToThresholds() {
  const { targetFps, maxCanvasRatio } = getOptions();
  if (targetFps > 0) {
    document.getElementById("thFps").value = String(targetFps);
  }
  if (maxCanvasRatio > 0) {
    document.getElementById("thRatio").value = String(maxCanvasRatio);
  }
  savePrefs();
  regradeLoadedFiles();
  if (loadedFiles.length > 0) {
    runOptimizeAndCompare();
  }
}

function getThresholds() {
  const thFps = document.getElementById("thFps");
  const thMem = document.getElementById("thMem");
  const thSize = document.getElementById("thSize");
  const thRatio = document.getElementById("thRatio");
  if (!thFps) return { ...DEFAULT_THRESHOLDS };
  return {
    maxFps: Math.max(0, Number(thFps.value) || 0),
    maxMemMb: Math.max(0, Number(thMem.value) || 0),
    maxSizeKb: Math.max(0, Number(thSize.value) || 0),
    maxCanvasRatio: Math.max(0, Number(thRatio.value) || 0),
  };
}

function updateThresholdsPreview(th) {
  const el = document.getElementById("thresholdsPreview");
  if (!el) return;
  el.textContent = `FPS≤${th.maxFps || "∞"} · RAM≤${th.maxMemMb || "∞"}MB · Size≤${th.maxSizeKb || "∞"}KB · ≤${th.maxCanvasRatio || "∞"}x画布 (≤2048px)`;
}

function regradeLoadedFiles() {
  const th = getThresholds();
  updateThresholdsPreview(th);
  for (const item of loadedFiles) {
    const { warnings, severity } = evaluateWarnings(item.report, th);
    item.report.warnings = warnings;
    item.report.severity = severity;
  }
  renderBatchTable();
  if (loadedFiles[activeIndex]) {
    renderWarnings(loadedFiles[activeIndex].report);
  }
}

function formatWarningText(w) {
  if (w.code === "FPS_HIGH") return I18N[lang].warnFpsHigh(w.value, w.limit);
  if (w.code === "MEM_HIGH") return I18N[lang].warnMem(w.value, w.limit);
  if (w.code === "SIZE_HIGH") return I18N[lang].warnSize(w.value, w.limit);
  if (w.code === "IMG_OVERSIZE") return I18N[lang].warnImg(w.value, w.limit);
  if (w.code === "IMG_GT_CANVAS") return I18N[lang].warnImgGtCanvas(w.value, w.limit, w.ratio);
  return w.code;
}

function formatWarningShort(w) {
  if (w.code === "FPS_HIGH") return `${w.value}fps`;
  if (w.code === "MEM_HIGH") return `${w.value}MB`;
  if (w.code === "SIZE_HIGH") return `${w.value}KB`;
  if (w.code === "IMG_OVERSIZE") return `${w.value}px`;
  if (w.code === "IMG_GT_CANVAS") return `>${w.ratio}x`;
  return w.code;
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
    span.textContent = formatWarningText(w);
    box.appendChild(span);
  }
}

let _evalToken = 0;
let _evaluatingOptimizable = false;

function getOptionsSignature(opts) {
  return JSON.stringify({
    targetFps: opts.targetFps,
    scaleRatio: opts.scaleRatio,
    maxCanvasRatio: opts.maxCanvasRatio,
    usePngQuant: opts.usePngQuant,
    useWebp: opts.useWebp,
    webpQuality: opts.webpQuality,
    pruneOrphans: opts.pruneOrphans,
  });
}

function isPositiveOptimization(origReport, optReport) {
  const sizeReduced = optReport.fileSize < origReport.fileSize;
  const memReduced = optReport.estMemBytes < origReport.estMemBytes;
  const fpsReduced = optReport.fps < origReport.fps;
  return sizeReduced || memReduced || fpsReduced;
}

function canOptimizeItem(item, opts) {
  const r = item.report;
  if (!r || (r.severity || 0) === 0) return false;
  if (opts.targetFps > 0 && r.fps > opts.targetFps && r.frames > 2) return true;
  if (opts.pruneOrphans && (r.orphanCount || 0) > 0) return true;

  const viewBoxMax = r.viewBoxMax || Math.max(r.width || 0, r.height || 0);
  const ratioCapDim = opts.maxCanvasRatio > 0 && viewBoxMax > 0 ? Math.round(viewBoxMax * opts.maxCanvasRatio) : 0;
  let effectiveMaxDim = 2048;
  if (ratioCapDim > 0) effectiveMaxDim = Math.min(effectiveMaxDim, ratioCapDim);

  const prot = item.protectedKeys || new Set();
  for (const img of r.imageDetails || []) {
    if (!img.referenced && opts.pruneOrphans) return true;
    if (prot.has(img.key)) continue;
    if (img.width <= 0 || img.height <= 0) continue;
    if (opts.scaleRatio > 0 && opts.scaleRatio < 1 && (img.width > 1 || img.height > 1)) return true;
    if (Math.max(img.width, img.height) > effectiveMaxDim) return true;
    if (opts.useWebp && img.mime !== "image/webp" && img.mime !== "unknown") return true;
    if (!opts.useWebp && opts.usePngQuant && img.mime === "image/png") return true;
  }
  return false;
}

function isItemVerifiedOptimizable(item, opts, sig) {
  if (!canOptimizeItem(item, opts)) return false;
  if (item.optCache && item.optCache.sig === sig && item.optCache.protKeyCount === (item.protectedKeys?.size || 0)) {
    return item.optCache.isPositive;
  }
  return false;
}

async function evaluateOptimizableItems() {
  if (loadedFiles.length <= 1) return;
  const token = ++_evalToken;
  const opts = getOptions();
  const sig = getOptionsSignature(opts);
  const candidates = loadedFiles.filter((it) => {
    if (!canOptimizeItem(it, opts)) return false;
    const protCount = it.protectedKeys?.size || 0;
    return !it.optCache || it.optCache.sig !== sig || it.optCache.protKeyCount !== protCount;
  });

  if (!candidates.length) {
    _evaluatingOptimizable = false;
    renderBatchTable();
    return;
  }

  _evaluatingOptimizable = true;
  renderBatchTable();

  for (const item of candidates) {
    if (token !== _evalToken) return;
    try {
      const optMovie = await optimizeSvga(item.movie, {
        ...opts,
        protectedKeys: item.protectedKeys || new Set(),
      });
      const optBytes = await encodeSvga(optMovie);
      const optReport = await inspectSvga(optMovie, optBytes.byteLength, getThresholds());
      const isPositive = isPositiveOptimization(item.report, optReport);
      item.optCache = {
        sig,
        protKeyCount: item.protectedKeys?.size || 0,
        optBytes,
        optReport,
        isPositive,
      };
    } catch {
      item.optCache = {
        sig,
        protKeyCount: item.protectedKeys?.size || 0,
        optBytes: null,
        optReport: null,
        isPositive: false,
      };
    }
    if (token !== _evalToken) return;
    renderBatchTable();
  }

  if (token === _evalToken) {
    _evaluatingOptimizable = false;
    renderBatchTable();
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
  updateThresholdsPreview(getThresholds());

  const opts = getOptions();
  const sig = getOptionsSignature(opts);
  let issueCount = 0;
  let optimizableCount = 0;
  let okCount = 0;
  for (const item of loadedFiles) {
    if ((item.report.severity || 0) > 0) issueCount++;
    else okCount++;
    if (isItemVerifiedOptimizable(item, opts, sig)) optimizableCount++;
  }

  document.getElementById("tabIssues").textContent = I18N[lang].tabIssues(issueCount);
  document.getElementById("tabOptimizable").textContent = I18N[lang].tabOptimizable(optimizableCount, _evaluatingOptimizable);
  document.getElementById("tabAll").textContent = I18N[lang].tabAll(loadedFiles.length);
  document.getElementById("tabOk").textContent = I18N[lang].tabOk(okCount);
  document.getElementById("batchSummaryMeta").textContent = I18N[lang].batchSummary(issueCount, optimizableCount, okCount);

  document.querySelectorAll("#batchFilterTabs .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.filter === batchFilter);
  });

  const btnCopyIssues = document.getElementById("btnCopyIssues");
  const btnBatchOptZip = document.getElementById("btnBatchOptimizableZip");
  const btnBatchIssuesZip = document.getElementById("btnBatchIssuesZip");
  btnCopyIssues.classList.toggle("hidden", issueCount === 0);
  btnBatchOptZip.classList.toggle("hidden", optimizableCount === 0);
  btnBatchOptZip.textContent = I18N[lang].btnBatchOptimizableZip(optimizableCount);
  btnBatchIssuesZip.classList.toggle("hidden", issueCount === 0);
  btnBatchIssuesZip.textContent = I18N[lang].btnBatchIssuesZip(issueCount);

  const sortedIndices = loadedFiles
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => {
      const sev = item.report.severity || 0;
      if (batchFilter === "issues") return sev > 0;
      if (batchFilter === "optimizable") return isItemVerifiedOptimizable(item, opts, sig);
      if (batchFilter === "ok") return sev === 0;
      return true;
    })
    .sort((a, b) => {
      const sevDiff = (b.item.report.severity || 0) - (a.item.report.severity || 0);
      if (sevDiff !== 0) return sevDiff;
      return (b.item.report.fileSize || 0) - (a.item.report.fileSize || 0);
    });

  tbody.innerHTML = "";
  if (!sortedIndices.length) {
    const tr = document.createElement("tr");
    tr.style.cursor = "default";
    const td = document.createElement("td");
    td.colSpan = 6;
    td.className = "note";
    td.style.textAlign = "center";
    td.style.padding = "18px";
    td.textContent = t("emptyIssues");
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  for (const { item, idx } of sortedIndices) {
    const r = item.report;
    const tr = document.createElement("tr");
    if (idx === activeIndex) tr.classList.add("active-row");
    if (r.severity === 2) tr.classList.add("row-high");
    else if (r.severity === 1) tr.classList.add("row-warn");
    tr.onclick = () => selectFile(idx);

    const nameCell = document.createElement("td");
    nameCell.textContent = item.relativePath || item.name;
    tr.appendChild(nameCell);

    const restCells = document.createElement("template");
    restCells.innerHTML = `
      <td>${r.fps}</td>
      <td>${r.width}×${r.height}</td>
      <td>${r.estMemMb.toFixed(1)} MB</td>
      <td>${formatBytes(r.fileSize)}</td>
    `;
    tr.appendChild(restCells.content);

    const statusCell = document.createElement("td");
    if (!r.warnings.length) {
      const okSpan = document.createElement("span");
      okSpan.className = "badge ok";
      okSpan.textContent = "OK";
      statusCell.appendChild(okSpan);
    } else {
      for (const w of r.warnings) {
        const b = document.createElement("span");
        b.className = `badge ${w.level}`;
        b.style.marginRight = "4px";
        b.textContent = formatWarningShort(w);
        b.title = formatWarningText(w);
        statusCell.appendChild(b);
      }
      if (item.optCache && item.optCache.sig === sig && item.optCache.optReport) {
        const oR = item.optCache.optReport;
        const memPct = r.estMemBytes > 0 ? Math.round(((oR.estMemBytes - r.estMemBytes) / r.estMemBytes) * 100) : 0;
        const sizePct = r.fileSize > 0 ? Math.round(((oR.fileSize - r.fileSize) / r.fileSize) * 100) : 0;
        const parts = [];
        if (oR.fps < r.fps) parts.push(`${oR.fps}fps`);
        if (memPct !== 0) parts.push(`${memPct > 0 ? "+" : ""}${memPct}% RAM`);
        if (sizePct !== 0) parts.push(`${sizePct > 0 ? "+" : ""}${sizePct}% Size`);
        if (parts.length) {
          const dSpan = document.createElement("span");
          dSpan.className = "note mono";
          dSpan.style.marginLeft = "4px";
          dSpan.textContent = `→ ${parts.join(" · ")}`;
          statusCell.appendChild(dSpan);
        }
      }
    }
    tr.appendChild(statusCell);
    tbody.appendChild(tr);
  }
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

  const th = getThresholds();
  const parsed = [];
  for (const { file, relativePath } of svgaEntries) {
    try {
      const buf = await file.arrayBuffer();
      const { movie, fileSize } = await decodeSvga(buf);
      const report = await inspectSvga(movie, fileSize, th);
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
  const hasIssues = loadedFiles.some((it) => (it.report.severity || 0) > 0);
  batchFilter = hasIssues ? "issues" : "all";
  let initialIdx = 0;
  let bestScore = -1;
  loadedFiles.forEach((it, idx) => {
    const score = (it.report.severity || 0) * 1e9 + (it.report.fileSize || 0);
    if (score > bestScore) {
      bestScore = score;
      initialIdx = idx;
    }
  });
  if (loadedFiles.length > 1) {
    showToast(I18N[lang].detectedCount(loadedFiles.length), "ok");
  }
  document.getElementById("btnBatchZip").classList.toggle("hidden", loadedFiles.length <= 1);
  await selectFile(initialIdx);
  evaluateOptimizableItems();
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
          const report = await inspectSvga(movie, fileSize, getThresholds());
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
  loadPrefs();
  applyI18n();
  updateThresholdsPreview(getThresholds());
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
    const hasIssues = loadedFiles.some((it) => (it.report.severity || 0) > 0);
    batchFilter = hasIssues ? "issues" : "all";
    document.getElementById("logModal").classList.add("hidden");
    document.getElementById("btnBatchZip").classList.toggle("hidden", loadedFiles.length <= 1);
    await selectFile(0);
    evaluateOptimizableItems();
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
    syncOptionsToThresholds();
    evaluateOptimizableItems();
  };
  document.getElementById("fpsCustom").oninput = () => {
    syncOptionsToThresholds();
    evaluateOptimizableItems();
  };
  document.getElementById("maxCanvasRatioSelect").onchange = () => {
    syncOptionsToThresholds();
    evaluateOptimizableItems();
  };
  document.getElementById("scaleSelect").onchange = () => {
    savePrefs();
    renderBatchTable();
    if (loadedFiles.length > 0) runOptimizeAndCompare();
    evaluateOptimizableItems();
  };
  document.getElementById("pngQuantCheck").onchange = () => {
    savePrefs();
    renderBatchTable();
    if (loadedFiles.length > 0) runOptimizeAndCompare();
    evaluateOptimizableItems();
  };
  document.getElementById("pruneOrphansCheck").onchange = () => {
    savePrefs();
    renderBatchTable();
    if (loadedFiles.length > 0) runOptimizeAndCompare();
    evaluateOptimizableItems();
  };
  document.getElementById("webpCheck").onchange = (e) => {
    document.getElementById("webpQualityRow").classList.toggle("hidden", !e.target.checked);
    if (e.target.checked && !checkWebpEncodeSupport()) {
      showToast(t("webpUnsupportedBrowser"), "ok");
    }
    savePrefs();
    renderBatchTable();
    if (loadedFiles.length > 0) runOptimizeAndCompare();
    evaluateOptimizableItems();
  };
  document.getElementById("webpQuality").oninput = (e) => {
    document.getElementById("webpQualityVal").textContent = `${e.target.value}%`;
  };
  document.getElementById("webpQuality").onchange = () => {
    savePrefs();
    if (loadedFiles.length > 0) runOptimizeAndCompare();
    evaluateOptimizableItems();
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

  const exportBatchZip = async (items, btn, restoreLabel, zipName) => {
    if (!items.length) return;
    btn.disabled = true;
    btn.textContent = t("btnBatchWorking");
    try {
      const opts = getOptions();
      const zip = new window.JSZip();
      const usedNames = new Map();
      for (const item of items) {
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
      downloadBlob(zipBlob, zipName);
    } catch (err) {
      showToast(`Batch ZIP failed: ${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = restoreLabel();
    }
  };

  document.getElementById("batchFilterTabs").onclick = (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    batchFilter = btn.dataset.filter;
    renderBatchTable();
  };

  for (const id of ["thFps", "thMem", "thSize", "thRatio"]) {
    document.getElementById(id).oninput = () => {
      savePrefs();
      regradeLoadedFiles();
    };
  }

  document.getElementById("btnCopyIssues").onclick = async () => {
    const issues = loadedFiles
      .filter((it) => (it.report.severity || 0) > 0)
      .sort((a, b) => (b.report.severity || 0) - (a.report.severity || 0) || b.report.fileSize - a.report.fileSize);
    if (!issues.length) return;
    const rows = [
      `### SVGA Slim Non-Compliant List (${issues.length}/${loadedFiles.length})`,
      `| File | FPS | Canvas | Est. RAM | Size | Issues |`,
      `| --- | --- | --- | --- | --- | --- |`,
      ...issues.map((it) => {
        const r = it.report;
        const reasons = r.warnings.map((w) => {
          const base = formatWarningText(w);
          if (w.code === "IMG_OVERSIZE" && r.width && r.height) {
            return `${base} [vs ${r.width}×${r.height}]`;
          }
          return base;
        }).join("; ");
        return `| \`${it.relativePath || it.name}\` | ${r.fps} | ${r.width}×${r.height} | ${r.estMemMb.toFixed(1)} MB | ${formatBytes(r.fileSize)} | ${reasons} |`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(rows.join("\n"));
      showToast(t("copiedIssues"), "ok");
    } catch (err) {
      showToast(`Copy failed: ${err.message}`);
    }
  };

  document.getElementById("btnBatchOptimizableZip").onclick = () => {
    const opts = getOptions();
    const sig = getOptionsSignature(opts);
    const optimizable = loadedFiles.filter((it) => isItemVerifiedOptimizable(it, opts, sig));
    exportBatchZip(
      optimizable,
      document.getElementById("btnBatchOptimizableZip"),
      () => I18N[lang].btnBatchOptimizableZip(loadedFiles.filter((it) => isItemVerifiedOptimizable(it, getOptions(), getOptionsSignature(getOptions()))).length),
      "svga-optimizable.zip"
    );
  };

  document.getElementById("btnBatchIssuesZip").onclick = () => {
    const issues = loadedFiles.filter((it) => (it.report.severity || 0) > 0);
    exportBatchZip(
      issues,
      document.getElementById("btnBatchIssuesZip"),
      () => I18N[lang].btnBatchIssuesZip(loadedFiles.filter((it) => (it.report.severity || 0) > 0).length),
      "svga-issues-optimized.zip"
    );
  };

  document.getElementById("btnBatchZip").onclick = () => {
    exportBatchZip(
      loadedFiles,
      document.getElementById("btnBatchZip"),
      () => t("btnBatchZip"),
      "svga-optimized.zip"
    );
  };
});
