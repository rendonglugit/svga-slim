import assert from "node:assert/strict";
import test from "node:test";
import { buildResampledIndices, optimizeSvga } from "../src/optimizer.js";

function movie(fps, ...alphaTracks) {
  return {
    params: { fps, frames: alphaTracks[0].length },
    sprites: alphaTracks.map((alphas, n) => ({
      imageKey: "sprite" + n,
      frames: alphas.map((alpha, sourceIndex) => ({ alpha, sourceIndex })),
    })),
    images: {}, audios: [],
  };
}

const optimize = (input, targetFps) => optimizeSvga(input, { targetFps, usePngQuant: false });
const framesOf = (output) => output.sprites[0].frames.map((f) => f.sourceIndex);

test("a one-frame alpha pulse survives default 60 -> 30 fps", async () => {
  const input = movie(60, [0, 0, 1, 0, 0, 0, 0, 0]);
  const output = await optimize(input, 30);
  assert.equal(output.params.fps, 30);
  assert.equal(output.params.frames, 4);
  assert.deepEqual(framesOf(output), [0, 2, 3, 7]);
  assert.equal(output.sprites[0].frames.filter((f) => f.alpha > 0).length, 1);
  assert.equal(output.params.frames / output.params.fps, input.params.frames / input.params.fps);
  assert.equal(input.params.frames, 8);
});

test("keeps original FPS when multiple sprites exhaust the transition budget", async () => {
  const input = movie(60, [0, 1, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 1, 0, 0, 0]);
  const output = await optimize(input, 30);
  assert.deepEqual(output.params, input.params);
  assert.deepEqual(framesOf(output), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(output.sprites[1].frames.map((f) => f.alpha), input.sprites[1].frames.map((f) => f.alpha));
});

test("keeps original FPS when an exact duration cannot be represented", async () => {
  const input = movie(60, [1, 1, 1]);
  for (const target of [30, 24]) {
    const output = await optimize(input, target);
    assert.deepEqual(output.params, input.params);
    assert.equal(output.params.frames / output.params.fps, 0.05);
  }
});

test("preserves endpoints, duration, and audio frame remapping on a safe reduction", async () => {
  const input = movie(60, Array(120).fill(1));
  input.audios = [{ audioKey: "track", startFrame: 20, endFrame: 100 }];
  const output = await optimize(input, 24);
  assert.equal(output.params.fps, 24);
  assert.equal(output.params.frames, 48);
  assert.equal(framesOf(output)[0], 0);
  assert.equal(framesOf(output).at(-1), 119);
  assert.deepEqual(output.audios, [{ audioKey: "track", startFrame: 8, endFrame: 40 }]);
  assert.equal(input.audios[0].startFrame, 20);
});

test("keep-original, at/below cap, and very short clips do not change timing", async () => {
  for (const [input, target] of [
    [movie(60, [0, 1, 0]), 0], [movie(24, [1, 1, 1]), 30],
    [movie(60, [1, 0]), 30], [movie(60, [1]), 30],
    [movie(60, [1, 1, 1, 1]), 29.5],
  ]) {
    assert.deepEqual((await optimize(input, target)).params, input.params);
  }
});

test("fallback still permits image optimizations", async () => {
  const input = movie(60, [0, 1, 0]);
  input.images = { orphan: new Uint8Array([1]) };
  const output = await optimizeSvga(input, { targetFps: 30, pruneOrphans: true, usePngQuant: false });
  assert.deepEqual(output.params, input.params);
  assert.equal("orphan" in output.images, false);
  assert.equal("orphan" in input.images, true);
});

test("all binary visibility patterns for eight frames preserve critical transitions or fall back", () => {
  for (let mask = 0; mask < 256; mask++) {
    const alphas = Array.from({ length: 8 }, (_, i) => (mask >> i) & 1);
    const input = movie(60, alphas);
    const indices = buildResampledIndices(input, 30);
    const critical = [0, 7, ...alphas.map((a, i) => i && a !== alphas[i - 1] ? i : null).filter((i) => i !== null)];
    assert.ok(indices.length === 4 || indices.length === 8);
    assert.ok(critical.every((i) => indices.includes(i)), `lost a critical frame for mask ${mask}: ${indices}`);
    assert.deepEqual(indices, [...new Set(indices)].sort((a, b) => a - b));
  }
});
