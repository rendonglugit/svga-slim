import { detectImageMime } from "./codec.js?v=20261221h";

/**
 * Synchronized Dual-Screen SVGA Player (Original vs Optimized)
 * Drives both SVGA.Player instances from a unified master clock so frames stay aligned.
 */

export class DualSvgaPlayer {
  constructor(leftCanvasSelector, rightCanvasSelector, onTick, onStateChange) {
    this.leftSel = leftCanvasSelector;
    this.rightSel = rightCanvasSelector;
    this.onTick = onTick;
    this.onStateChange = onStateChange;
    this.leftPlayer = null;
    this.rightPlayer = null;
    this.durationMs = 1000;
    this.playing = false;
    this.progress = 0;
    this._raf = null;
    this._lastTs = 0;
    this._loadToken = 0;
  }

  _disposePlayer(player, selector) {
    if (player) {
      try {
        player.stopAnimation?.();
        player.clear?.();
      } catch {
        // ignore cleanup errors from third-party player
      }
    }
    const container = document.querySelector(selector);
    if (container) {
      container.innerHTML = "";
    }
  }

  async _patchWebpImages(videoItem, imagesMap) {
    if (!videoItem?.images || !imagesMap) return;
    const tasks = [];
    for (const [key, bytes] of Object.entries(imagesMap)) {
      if (!(bytes instanceof Uint8Array)) continue;
      if (detectImageMime(bytes) !== "image/webp") continue;
      const blob = new Blob([bytes], { type: "image/webp" });
      const url = URL.createObjectURL(blob);
      tasks.push(
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            URL.revokeObjectURL(url);
            videoItem.images[key] = img;
            resolve();
          };
          img.onerror = () => {
            URL.revokeObjectURL(url);
            resolve();
          };
          img.src = url;
        })
      );
    }
    if (tasks.length) await Promise.all(tasks);
  }

  async _loadInto(selector, bytes, imagesMap = null) {
    const blob = new Blob([bytes], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);

    try {
      const player = new window.SVGA.Player(selector);
      player.loops = 0;
      player.clearsAfterStop = false;
      player.setContentMode?.("AspectFit");
      const parser = new window.SVGA.Parser();

      const videoItem = await new Promise((resolve, reject) => {
        parser.load(url, resolve, reject);
      });
      await this._patchWebpImages(videoItem, imagesMap);
      player.setVideoItem(videoItem);
      player.stepToPercentage(0, false);
      return { player, videoItem };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async load(origBytes, optBytes, durationSec, origImages = null, optImages = null) {
    const token = ++this._loadToken;
    this.pause();
    this._disposePlayer(this.leftPlayer, this.leftSel);
    this._disposePlayer(this.rightPlayer, this.rightSel);
    this.leftPlayer = null;
    this.rightPlayer = null;
    this.durationMs = Math.max(200, (durationSec || 1) * 1000);
    this.progress = 0;

    const [left, right] = await Promise.all([
      this._loadInto(this.leftSel, origBytes, origImages),
      this._loadInto(this.rightSel, optBytes, optImages),
    ]);
    if (token !== this._loadToken) {
      try {
        left.player.stopAnimation?.();
        left.player.clear?.();
        right.player.stopAnimation?.();
        right.player.clear?.();
      } catch {
        // ignore cleanup errors
      }
      return;
    }
    this.leftPlayer = left.player;
    this.rightPlayer = right.player;
    this.seek(0);
    this.play();
  }

  seek(pct) {
    this.progress = Math.max(0, Math.min(1, pct));
    if (this.leftPlayer) this.leftPlayer.stepToPercentage(this.progress, false);
    if (this.rightPlayer) this.rightPlayer.stepToPercentage(this.progress, false);
    if (this.onTick) this.onTick(this.progress);
  }

  play() {
    if (this.playing) return;
    this.playing = true;
    this.onStateChange?.(true);
    this._lastTs = performance.now();
    const tick = (now) => {
      if (!this.playing) return;
      const dt = now - this._lastTs;
      this._lastTs = now;
      let next = this.progress + dt / this.durationMs;
      if (next >= 1) next = next % 1;
      this.seek(next);
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  pause() {
    const wasPlaying = this.playing;
    this.playing = false;
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
    if (wasPlaying) this.onStateChange?.(false);
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
    return this.playing;
  }
}
