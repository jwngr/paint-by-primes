import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { samples } from "../src/animals/numbers";
import { dimensions, quantize } from "../src/studio/pixels";

test("every gallery stop has a number and color for every cell", () => {
  const catalog = JSON.parse(readFileSync("src/gallery/catalog.json", "utf8"));
  for (const { id, src } of catalog) {
    assert.ok(readFileSync("public" + src).length);
    const versions = JSON.parse(
      readFileSync("public/art/" + id + ".json", "utf8"),
    );
    let count = 0;
    for (const { width, height, digits, pixels, palette } of versions) {
      assert.ok(digits.length > count);
      count = digits.length;
      assert.match(digits, /^[1-9]\d*[1379]$/);
      assert.equal(count, width * height);
      assert.equal(pixels.length, count);
      assert.ok([...pixels].every((n: string) => palette[n]));
    }
  }
});
test("all animals fit the walkthrough and the seahorse changes exactly its last four digits", () => {
  assert.equal(samples.length, 10);
  for (const { digits, prime, colors } of samples) {
    assert.ok(colors.length <= 10);
    assert.equal(new Set(digits).size, colors.length);
    assert.match(digits, /^[1-9][0-9]+$/);
    assert.match(prime, /^[1-9][0-9]+[1379]$/);
    assert.notEqual(digits, prime);
    assert.equal(digits.length, 33 * 44);
    assert.equal(prime.length, digits.length);
    assert.ok([...digits].every((n) => colors[+n]));
  }
  const { digits, prime } = samples[9];
  assert.equal(BigInt(digits) % 3n, 0n);
  assert.equal(digits.slice(0, -4), prime.slice(0, -4));
  assert.equal(digits.slice(-4), "1111");
  for (let i = 1; i <= 4; i++) assert.notEqual(prime.at(-i), digits.at(-i));
});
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
