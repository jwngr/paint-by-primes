import test from "node:test";
import assert from "node:assert/strict";
import { dimensions, quantize } from "../src/studio/pixels";

test("portrait, landscape and square sizes fit the browser search limit", () => {
  for (const ratio of [0.1, 0.5, 1, 1.5, 10]) {
    const { width, height } = dimensions(ratio, 3969);
    assert.ok(width * height <= 4000);
    assert.ok(Math.abs(width / height / ratio - 1) < 0.05);
  }
});
test("quantization preserves pixel order, flat colors and the ten digit limit", () => {
  const colors = [
    [255, 0, 0],
    [0, 255, 0],
    [255, 0, 0],
  ];
  const { pixels, palette } = quantize(colors);
  assert.deepEqual(
    [...pixels].map((i) => palette[+i]),
    ["#ff0000", "#00ff00", "#ff0000"],
  );
  assert.equal(
    quantize([
      [0, 0, 0],
      [0, 0, 0],
    ]).palette.length,
    1,
  );
  assert.equal(
    quantize(Array.from({ length: 256 }, (_, i) => [i, i, i])).palette.length,
    10,
  );
});

test("every distinct shade survives when the palette has capacity, even with a dominant background", () => {
  const pixels = Array.from({ length: 1024 }, (_, i) =>
    i < 9 ? [i, 0, 128] : [255, 255, 255],
  );
  const result = quantize(pixels);
  assert.equal(new Set(result.pixels).size, 10);
  assert.equal(result.pixels.length, pixels.length);
  assert.equal(result.palette[+result.pixels[0]], "#000080");
  assert.equal(result.palette[+result.pixels.at(-1)!], "#ffffff");
});
