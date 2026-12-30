import { checkPrimeSync } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { init } from "gmp-wasm/dist/mini.esm.js";
import {
  applyDecimalOffset,
  findNearbyPrime,
  generateCandidates,
  generateRankedOffsets,
  getSearchBounds,
  millerRabinBase,
  primesInRange,
  rankCandidates,
  rankOffsetsFromMask,
  firstProbablePrime,
  sieveRange,
} from "../src/studio/search";
import { samples } from "../src/animals/numbers";

const { binding } = await init();
const search = (n: string) => findNearbyPrime(binding, n);

// An independent oracle for small cases. Enumerate every number with the same
// length and rank by edit count, then the binary mask of changed positions.
function prime(n: number) {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}
function expected(n: number) {
  const s = String(n);
  const first = 10 ** (s.length - 1);
  let best: number[] | undefined;
  let answer = "";
  for (
    let p = Math.max(first, n - 10000);
    p <= Math.min(first * 10 - 1, n + 10000);
    p++
  ) {
    if (!prime(p)) continue;
    const mask = Array.from(s, (digit, i) => Number(digit !== String(p)[i]));
    const rank = [
      mask.reduce((a, b) => a + b, 0),
      parseInt(mask.join(""), 2),
      Math.abs(p - n),
      -p,
    ];
    const diff = rank.findIndex((v, i) => v !== best?.[i]);
    if (!best || rank[diff] < best[diff]) {
      best = rank;
      answer = String(p);
    }
  }
  return answer;
}
test("all one and two digit inputs agree with exhaustive trial division and edit ranking", () => {
  for (let i = 1; i < 100; i++)
    assert.equal(search(String(i)), expected(i), String(i));
});
test("preserves the grid at powers of ten and across long carries and borrows", () => {
  for (const n of [
    100, 999, 1000, 9999, 10000, 10001, 99999, 100000, 100001, 999999, 1000000,
    1299999, 9999999,
  ]) {
    assert.equal(search(String(n)), expected(n), String(n));
  }
});
test("a prime is unchanged, even when it is itself a sieve divisor", () => {
  for (const p of ["2", "97", "101", "65537", "2147483647"])
    assert.equal(search(p), p);
});
test("rejects composites with no factor in the small-prime sieve", () => {
  const n = 100003 * 100019;
  assert.ok(prime(100003) && prime(100019));
  const result = Number(search(String(n)));
  assert.notEqual(result, n);
  assert.ok(prime(result));
  assert.ok(Math.abs(result - n) <= 10000);
});
test("rejects malformed grids and oversized input before the search", () => {
  for (const n of ["", "0", "0002", "1.2", "-7", " 7", "7\n", "1".repeat(4001)])
    assert.throws(() => search(n), RangeError);
});
test("the real 1,452-digit seahorse passes GMP and its original is composite", () => {
  const { digits, prime } = samples[9];
  assert.equal(BigInt(digits) % 3n, 0n);
  assert.equal(search(prime), prime);
});
test("a 256-digit composite image becomes a same-width probable prime confirmed independently by OpenSSL", () => {
  const earth = JSON.parse(readFileSync("public/art/earth.json", "utf8"))[0];
  // Preserve the artwork's prefix but force a composite ending.
  const input = earth.digits.slice(0, -1) + "0";
  const result = search(input);
  assert.ok(result);
  assert.equal(result.length, 256);
  const delta = BigInt(result) - BigInt(input);
  assert.ok(delta !== 0n && delta >= -10000n && delta <= 10000n);
  assert.ok(checkPrimeSync(BigInt(result)));
});

test("protecting pixels beats numerical distance, with deterministic ties", () => {
  // 89 is closest to 90, but 97 preserves the first pixel.
  assert.equal(search("90"), "97");
  // 13 and 17 preserve the same digit and are equally far away.
  assert.equal(search("15"), "17");
  // 23 and 29 both preserve the first pixel. 23 is nearer.
  assert.equal(search("25"), "23");
});

test("the sieve keeps every single-digit prime and excludes one", () => {
  assert.deepEqual(
    generateCandidates(binding, "8").map((c) => c.digits),
    ["2", "3", "5", "7"],
  );
});

test("ranking prefers fewer edits, then later edits, then distance and positive offsets", () => {
  const candidates = [1254, 1236, 1232, 1239, 1235, 9234, 1234, 1225].map(
    (n) => ({ digits: String(n), offset: n - 1234 }),
  );
  assert.deepEqual(
    rankCandidates("1234", candidates).map((c) => c.digits),
    ["1234", "1235", "1236", "1232", "1239", "1254", "9234", "1225"],
  );
});

test("primality testing respects the supplied order and reports exhaustion", () => {
  const candidates = [561, 1105, 1729, 29, 23].map((n) => ({
    digits: String(n),
    offset: n - 561,
  }));
  assert.equal(firstProbablePrime(binding, candidates.slice(0, 3)), null);
  assert.equal(firstProbablePrime(binding, candidates), "29");
});

test("applyDecimalOffset matches BigInt arithmetic across carries, borrows and 4000-digit inputs", () => {
  const cases: [string, number][] = [
    ["1000", 0],
    ["1000", 1],
    ["1000", 999],
    ["1999", 1],
    ["2000", -1],
    ["20000", -9999],
    ["10999999999", 1],
    ["11000000000", -1],
    ["9" + "0".repeat(3999), -10000],
    ["1" + "9".repeat(3999), 10000],
    ["5" + "9".repeat(2500) + "0".repeat(1499), -7777],
    ["5" + "9".repeat(2500) + "0".repeat(1499), 7777],
  ];
  for (const [input, offset] of cases) {
    assert.equal(
      applyDecimalOffset(input, offset),
      (BigInt(input) + BigInt(offset)).toString(),
      `${input} + ${offset}`,
    );
  }
});

test("generateRankedOffsets matches generateCandidates + rankCandidates exactly", () => {
  const earth = JSON.parse(readFileSync("public/art/earth.json", "utf8"))[0];
  for (const input of ["90", "100000", "1299999", earth.digits, samples[9].digits]) {
    const viaStrings = rankCandidates(
      input,
      generateCandidates(binding, input),
    ).map((c) => c.offset);
    const viaOffsets = Array.from(generateRankedOffsets(binding, input));
    assert.deepEqual(viaOffsets, viaStrings, `len=${input.length}`);
  }
});

test("millerRabinBase accepts primes and rejects composites including Carmichael numbers", () => {
  const n = binding.mpz_t();
  binding.mpz_init(n);
  try {
    for (const p of ["17", "65537", "2147483647", samples[9].prime]) {
      binding.mpz_set_string(n, p, 10);
      for (const base of [2, 3, 5, 7, 11, 13]) {
        assert.equal(millerRabinBase(binding, n, base), true, `${p} base ${base}`);
      }
    }
    for (const c of ["561", "1105", "1729", "2465", "2821", "6601", samples[9].digits]) {
      binding.mpz_set_string(n, c, 10);
      const passesAll = [2, 3, 5, 7, 11, 13].every((base) =>
        millerRabinBase(binding, n, base),
      );
      assert.equal(passesAll, false, `composite ${c}`);
    }
  } finally {
    binding.mpz_clear(n);
    binding.mpz_t_free(n);
  }
});

test("primesInRange matches direct trial division across disjoint segments", () => {
  const limit = 20000;
  const expectedPrimes: number[] = [];
  for (let n = 2; n <= limit; n++) if (prime(n)) expectedPrimes.push(n);

  const step = Math.ceil(limit / 7);
  const segmented: number[] = [];
  for (let i = 0; i < 7; i++) {
    const lo = i === 0 ? 2 : i * step + 1;
    const hi = Math.min(limit, (i + 1) * step);
    segmented.push(...primesInRange(lo, hi));
  }
  assert.deepEqual(segmented, expectedPrimes);
  assert.deepEqual(Array.from(primesInRange(10, 5)), []);
  assert.deepEqual(Array.from(primesInRange(2, 2)), [2]);
});

test("split sieveRange masks merge to the exact same ranked offsets as single-pass sieving", () => {
  const input = JSON.parse(readFileSync("public/art/earth.json", "utf8"))[0]
    .digits as string;
  const { min, max } = getSearchBounds(input);
  const start = binding.mpz_t();
  binding.mpz_init(start);
  try {
    binding.mpz_set_string(start, input, 10);
    // Single-pass sieve up to 250,000 (the exact limit for 256-digit inputs).
    const singlePass = generateRankedOffsets(binding, input, start);

    const limit = 250000;
    const parts = 4;
    const step = Math.ceil(limit / parts);
    const merged = new Uint8Array(max - min + 1);
    for (let i = 0; i < parts; i++) {
      const lo = i === 0 ? 2 : i * step + 1;
      const hi = Math.min(limit, (i + 1) * step);
      const mask = sieveRange(binding, start, min, max, lo, hi);
      for (let k = 0; k < mask.length; k++) if (mask[k]) merged[k] = 1;
    }
    const splitPass = rankOffsetsFromMask(input, min, max, merged);
    assert.deepEqual(Array.from(splitPass), Array.from(singlePass));
  } finally {
    binding.mpz_clear(start);
    binding.mpz_t_free(start);
  }
});
