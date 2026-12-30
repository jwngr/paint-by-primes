import type { GMPFunctions } from "gmp-wasm";
import { maxDigits } from "./protocol";

const SEARCH_RADIUS = 10000;
const SMALL_SIEVE_LIMIT = 100000;
export const BPSW_REPS = 24;
export const EXTRA_MR_ROUNDS = 10;
const PRIMALITY_REPS = BPSW_REPS + EXTRA_MR_ROUNDS;

// Cached odd-only prime sieve so repeated searches reuse the prime table.
let cachedPrimeLimit = 0;
let cachedPrimes = new Uint32Array(0);

function getPrimesUpTo(limit: number): Uint32Array {
  if (limit < 2) return new Uint32Array(0);
  if (limit <= cachedPrimeLimit) {
    let lo = 0;
    let hi = cachedPrimes.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (cachedPrimes[mid] <= limit) lo = mid + 1;
      else hi = mid;
    }
    return cachedPrimes.subarray(0, lo);
  }

  const half = (limit - 1) >>> 1;
  const composite = new Uint8Array(half + 1);
  const root = Math.floor(Math.sqrt(limit));
  for (let i = 1; (i << 1) + 1 <= root; i++) {
    if (composite[i]) continue;
    const p = (i << 1) + 1;
    for (let j = (p * p - 1) >>> 1; j <= half; j += p) {
      composite[j] = 1;
    }
  }

  let count = 1;
  for (let i = 1; i <= half; i++) {
    if (!composite[i]) count++;
  }
  const primes = new Uint32Array(count);
  primes[0] = 2;
  let k = 1;
  for (let i = 1; i <= half; i++) {
    if (!composite[i]) primes[k++] = (i << 1) + 1;
  }

  cachedPrimeLimit = limit;
  cachedPrimes = primes;
  return primes;
}

// L1/L2-cache-friendly segmented odd-only sieve returning primes in [lo, hi].
export function primesInRange(lo: number, hi: number): Uint32Array {
  if (hi < 2 || lo > hi) return new Uint32Array(0);
  if (lo <= 2 && hi <= cachedPrimeLimit) return getPrimesUpTo(hi);

  const out: number[] = [];
  if (lo <= 2 && hi >= 2) out.push(2);
  const start = lo <= 3 ? 3 : lo | 1;
  if (start > hi) return new Uint32Array(out);

  const root = Math.floor(Math.sqrt(hi));
  const small = getPrimesUpTo(root);
  // 65,536 odd slots covers a span of 131,072 integers per segment (~64 KB).
  const SEG = 65536;
  const seg = new Uint8Array(SEG);

  for (let segLo = start; segLo <= hi; segLo += SEG * 2) {
    const segHi = Math.min(hi, segLo + SEG * 2 - 2);
    const count = ((segHi - segLo) >>> 1) + 1;
    seg.fill(0, 0, count);
    // Start at index 1 to skip prime 2 (segment only holds odd numbers).
    for (let i = 1; i < small.length; i++) {
      const p = small[i];
      const p2 = p * p;
      if (p2 > segHi) break;
      let first = p2 >= segLo ? p2 : Math.ceil(segLo / p) * p;
      if ((first & 1) === 0) first += p;
      for (let m = (first - segLo) >>> 1; m < count; m += p) {
        seg[m] = 1;
      }
    }
    for (let i = 0; i < count; i++) {
      if (!seg[i]) out.push(segLo + (i << 1));
    }
  }
  return new Uint32Array(out);
}

// Scale single-worker sieve depth with digit count.
function chooseSieveLimit(input: string, max: number): number {
  const len = input.length;
  if (len <= 10) {
    return Math.min(SMALL_SIEVE_LIMIT, Math.floor(Math.sqrt(Number(input) + max)));
  }
  if (len <= 200) return 50000;
  if (len <= 600) return 250000;
  if (len <= 1200) return 1000000;
  if (len <= 2200) return 2500000;
  return 5000000;
}

// Deeper sieve limits when work is split across the parallel worker pool.
export function chooseParallelSieveLimit(length: number): number {
  if (length <= 600) return 500000;
  if (length <= 1200) return 2000000;
  if (length <= 2200) return 8000000;
  return 20000000;
}

// Clamp the interval to the original digit count, including across long
// runs of zeros or nines. Only the final, bounded offsets must fit a number.
export function getSearchBounds(input: string) {
  const n = BigInt(input);
  const first = 10n ** BigInt(input.length - 1);
  // The smallest one-digit prime candidate is 2.
  const low = (first === 1n ? 2n : first) - n;
  const high = 10n * first - 1n - n;
  return {
    min: low < -SEARCH_RADIUS ? -SEARCH_RADIUS : Number(low),
    max: high > SEARCH_RADIUS ? SEARCH_RADIUS : Number(high),
  };
}

// Apply a small signed offset to a decimal string without bignum base conversion.
// Assumes the result stays within the same digit length (guaranteed by getSearchBounds).
export function applyDecimalOffset(input: string, offset: number): string {
  if (offset === 0) return input;
  const len = input.length;
  const changed: number[] = [];
  let i = len - 1;

  if (offset > 0) {
    let carry = offset;
    while (carry > 0 && i >= 0) {
      const sum = input.charCodeAt(i) - 48 + carry;
      changed.push(sum % 10);
      carry = (sum / 10) | 0;
      i--;
    }
  } else {
    let borrow = -offset;
    while (borrow > 0 && i >= 0) {
      const diff = input.charCodeAt(i) - 48 - borrow;
      if (diff >= 0) {
        changed.push(diff);
        borrow = 0;
      } else {
        const q = ((-diff + 9) / 10) | 0;
        changed.push(diff + q * 10);
        borrow = q;
      }
      i--;
    }
  }

  let suffix = "";
  for (let j = changed.length - 1; j >= 0; j--) {
    suffix += changed[j];
  }
  return i >= 0 ? input.slice(0, i + 1) + suffix : suffix;
}

// Pack consecutive primes into 32-bit products to cut modular reductions.
function packPrimesU32(primes: Uint32Array) {
  const prods: number[] = [];
  const starts: number[] = [];
  const ends: number[] = [];
  const n = primes.length;
  let i = 0;
  while (i < n) {
    const startIdx = i;
    let prod = primes[i++];
    while (i < n && prod * primes[i] <= 0xffffffff) {
      prod *= primes[i++];
    }
    prods.push(prod);
    starts.push(startIdx);
    ends.push(i);
  }
  return {
    prods: new Uint32Array(prods),
    starts: new Uint32Array(starts),
    ends: new Uint32Array(ends),
  };
}

type ProductNode = {
  prod: number;
  lo: number;
  hi: number;
  left?: ProductNode;
  right?: ProductNode;
};

function sievePrimesIntoMask(
  gmp: GMPFunctions,
  start: number,
  min: number,
  primes: Uint32Array,
  composite: Uint8Array,
  useTree: boolean,
) {
  if (primes.length === 0) return;

  const { prods, starts, ends } = packPrimesU32(primes);
  const groupCount = prods.length;

  function markGroup(groupIdx: number, remU32: number) {
    const s = starts[groupIdx];
    const e = ends[groupIdx];
    for (let i = s; i < e; i++) {
      const p = primes[i];
      const rem = remU32 % p;
      let first = (-rem - min) % p;
      if (first < 0) first += p;
      for (let index = first; index < composite.length; index += p) {
        composite[index] = 1;
      }
    }
  }

  if (!useTree || groupCount <= 64) {
    for (let g = 0; g < groupCount; g++) {
      markGroup(g, gmp.mpz_fdiv_ui(start, prods[g]));
    }
    return;
  }

  // Remainder tree over chunks of 512 packed u32 products (~16K bits per chunk).
  const CHUNK = 512;
  const LEAF = 16;
  const allocated: number[] = [];

  function allocMpz(): number {
    const ptr = gmp.mpz_t();
    gmp.mpz_init(ptr);
    allocated.push(ptr);
    return ptr;
  }

  function freeAll() {
    while (allocated.length > 0) {
      const ptr = allocated.pop()!;
      gmp.mpz_clear(ptr);
      gmp.mpz_t_free(ptr);
    }
  }

  function buildProduct(lo: number, hi: number): ProductNode {
    const prod = allocMpz();
    if (hi - lo <= LEAF) {
      gmp.mpz_set_ui(prod, prods[lo]);
      for (let i = lo + 1; i < hi; i++) {
        gmp.mpz_mul_ui(prod, prod, prods[i]);
      }
      return { prod, lo, hi };
    }
    const mid = (lo + hi) >>> 1;
    const left = buildProduct(lo, mid);
    const right = buildProduct(mid, hi);
    gmp.mpz_mul(prod, left.prod, right.prod);
    return { prod, lo, hi, left, right };
  }

  function descend(node: ProductNode, parentRem: number) {
    const rem = allocMpz();
    gmp.mpz_fdiv_r(rem, parentRem, node.prod);
    if (!node.left || !node.right) {
      for (let i = node.lo; i < node.hi; i++) {
        markGroup(i, gmp.mpz_fdiv_ui(rem, prods[i]));
      }
    } else {
      descend(node.left, rem);
      descend(node.right, rem);
    }
  }

  for (let c = 0; c < groupCount; c += CHUNK) {
    const hi = Math.min(c + CHUNK, groupCount);
    try {
      const tree = buildProduct(c, hi);
      descend(tree, start);
    } finally {
      freeAll();
    }
  }
}

// Sieve a slice of primes [lo, hi] against [start + min, start + max] for large
// inputs (where every candidate is strictly larger than hi^2).
export function sieveRange(
  gmp: GMPFunctions,
  start: number,
  min: number,
  max: number,
  lo: number,
  hi: number,
): Uint8Array {
  const composite = new Uint8Array(max - min + 1);
  const primes = primesInRange(lo, hi);
  sievePrimesIntoMask(gmp, start, min, primes, composite, true);
  return composite;
}

function sieveInterval(
  gmp: GMPFunctions,
  start: number,
  input: string,
  min: number,
  max: number,
): Uint8Array {
  const composite = new Uint8Array(max - min + 1);
  const limit = chooseSieveLimit(input, max);
  const primes = getPrimesUpTo(limit);
  if (primes.length === 0) return composite;

  if (input.length <= 10) {
    const numericInput = Number(input);
    for (let i = 0; i < primes.length; i++) {
      const prime = primes[i];
      const remainder = gmp.mpz_fdiv_ui(start, prime);
      let first = (-remainder - min) % prime;
      if (first < 0) first += prime;
      // For short inputs, begin at prime squared so the prime itself stays eligible.
      first = Math.max(first, prime * prime - numericInput - min);
      for (let index = first; index < composite.length; index += prime) {
        composite[index] = 1;
      }
    }
    return composite;
  }

  sievePrimesIntoMask(gmp, start, min, primes, composite, input.length > 100);
  return composite;
}

export type Candidate = { digits: string; offset: number };

export function validateInput(input: string) {
  if (input.length > maxDigits || !/^[1-9][0-9]*$/.test(input)) {
    throw new RangeError(
      "Expected 1 to " + maxDigits + " digits without a leading zero.",
    );
  }
}

export function generateCandidates(
  gmp: GMPFunctions,
  input: string,
): Candidate[] {
  validateInput(input);
  const { min, max } = getSearchBounds(input);
  const start = gmp.mpz_t();
  gmp.mpz_init(start);

  try {
    gmp.mpz_set_string(start, input, 10);
    const composite = sieveInterval(gmp, start, input, min, max);
    const candidates: Candidate[] = [];
    for (let offset = min; offset <= max; offset++) {
      if (composite[offset - min]) continue;
      candidates.push({ offset, digits: applyDecimalOffset(input, offset) });
    }
    return candidates;
  } finally {
    gmp.mpz_clear(start);
    gmp.mpz_t_free(start);
  }
}

export function rankCandidates(input: string, candidates: Candidate[]) {
  const len = input.length;
  const safePrefix = Math.max(0, len - 12);
  const inputPrefix = safePrefix > 0 ? input.slice(0, safePrefix) : "";

  const ranked = candidates.map(({ digits, offset }) => {
    const scanStart =
      safePrefix > 0 && digits.slice(0, safePrefix) === inputPrefix
        ? safePrefix
        : 0;
    let edits = 0;
    let firstDiff = len;
    for (let index = scanStart; index < len; index++) {
      if (digits.charCodeAt(index) !== input.charCodeAt(index)) {
        if (edits === 0) firstDiff = index;
        edits++;
      }
    }
    return { digits, offset, edits, firstDiff };
  });

  ranked.sort((a, b) => {
    if (a.edits !== b.edits) return a.edits - b.edits;
    // At the first differing edit, prefer the candidate preserving that pixel.
    const startIdx = a.firstDiff < b.firstDiff ? a.firstDiff : b.firstDiff;
    for (let i = startIdx; i < len; i++) {
      const ca = a.digits.charCodeAt(i);
      const cb = b.digits.charCodeAt(i);
      if (ca === cb) continue;
      const ci = input.charCodeAt(i);
      if (ca === ci) return -1;
      if (cb === ci) return 1;
    }
    return Math.abs(a.offset) - Math.abs(b.offset) || b.offset - a.offset;
  });

  return ranked.map(({ digits, offset, edits }) => ({ digits, offset, edits }));
}

// Rank surviving offsets from a composite mask without allocating full digit strings.
export function rankOffsetsFromMask(
  input: string,
  min: number,
  max: number,
  composite: Uint8Array,
): Int32Array {
  const len = input.length;
  type RankedOffset = {
    offset: number;
    edits: number;
    firstDiff: number;
    suffix: string;
  };
  const items: RankedOffset[] = [];

  for (let offset = min; offset <= max; offset++) {
    if (composite[offset - min]) continue;
    if (offset === 0) {
      items.push({ offset: 0, edits: 0, firstDiff: len, suffix: "" });
      continue;
    }

    const changed: number[] = [];
    let i = len - 1;
    if (offset > 0) {
      let carry = offset;
      while (carry > 0 && i >= 0) {
        const sum = input.charCodeAt(i) - 48 + carry;
        changed.push(sum % 10);
        carry = (sum / 10) | 0;
        i--;
      }
    } else {
      let borrow = -offset;
      while (borrow > 0 && i >= 0) {
        const diff = input.charCodeAt(i) - 48 - borrow;
        if (diff >= 0) {
          changed.push(diff);
          borrow = 0;
        } else {
          const q = ((-diff + 9) / 10) | 0;
          changed.push(diff + q * 10);
          borrow = q;
        }
        i--;
      }
    }

    const startPos = i + 1;
    let edits = 0;
    let firstDiff = len;
    let suffix = "";
    for (let j = changed.length - 1; j >= 0; j--) {
      const d = changed[j];
      const pos = startPos + (changed.length - 1 - j);
      suffix += d;
      if (d !== input.charCodeAt(pos) - 48) {
        if (edits === 0) firstDiff = pos;
        edits++;
      }
    }
    items.push({ offset, edits, firstDiff, suffix });
  }

  items.sort((a, b) => {
    if (a.edits !== b.edits) return a.edits - b.edits;
    const startIdx = a.firstDiff < b.firstDiff ? a.firstDiff : b.firstDiff;
    const aStart = len - a.suffix.length;
    const bStart = len - b.suffix.length;
    for (let i = startIdx; i < len; i++) {
      const ca =
        i >= aStart ? a.suffix.charCodeAt(i - aStart) : input.charCodeAt(i);
      const cb =
        i >= bStart ? b.suffix.charCodeAt(i - bStart) : input.charCodeAt(i);
      if (ca === cb) continue;
      const ci = input.charCodeAt(i);
      if (ca === ci) return -1;
      if (cb === ci) return 1;
    }
    return Math.abs(a.offset) - Math.abs(b.offset) || b.offset - a.offset;
  });

  const offsets = new Int32Array(items.length);
  for (let i = 0; i < items.length; i++) {
    offsets[i] = items[i].offset;
  }
  return offsets;
}

export function generateRankedOffsets(
  gmp: GMPFunctions,
  input: string,
  existingStart?: number,
): Int32Array {
  validateInput(input);
  const { min, max } = getSearchBounds(input);
  const ownStart = existingStart === undefined;
  const start = ownStart ? gmp.mpz_t() : existingStart;
  if (ownStart) {
    gmp.mpz_init(start);
    gmp.mpz_set_string(start, input, 10);
  }

  try {
    const composite = sieveInterval(gmp, start, input, min, max);
    return rankOffsetsFromMask(input, min, max, composite);
  } finally {
    if (ownStart) {
      gmp.mpz_clear(start);
      gmp.mpz_t_free(start);
    }
  }
}

// Single strong probable prime (Miller-Rabin) test for an odd integer n > 3
// with an unsigned 32-bit base.
export function millerRabinBase(
  gmp: GMPFunctions,
  n: number,
  baseVal: number,
): boolean {
  const n1 = gmp.mpz_t();
  const d = gmp.mpz_t();
  const base = gmp.mpz_t();
  const x = gmp.mpz_t();
  gmp.mpz_init(n1);
  gmp.mpz_init(d);
  gmp.mpz_init_set_ui(base, baseVal);
  gmp.mpz_init(x);

  try {
    gmp.mpz_sub_ui(n1, n, 1);
    gmp.mpz_fdiv_r(base, base, n);
    if (gmp.mpz_cmp_ui(base, 1) <= 0 || gmp.mpz_cmp(base, n1) === 0) {
      return true;
    }

    const s = gmp.mpz_scan1(n1, 0);
    gmp.mpz_tdiv_q_2exp(d, n1, s);
    gmp.mpz_powm(x, base, d, n);
    if (gmp.mpz_cmp_ui(x, 1) === 0 || gmp.mpz_cmp(x, n1) === 0) {
      return true;
    }
    for (let r = 1; r < s; r++) {
      gmp.mpz_powm_ui(x, x, 2, n);
      if (gmp.mpz_cmp(x, n1) === 0) return true;
      if (gmp.mpz_cmp_ui(x, 1) === 0) return false;
    }
    return false;
  } finally {
    gmp.mpz_clear(n1);
    gmp.mpz_clear(d);
    gmp.mpz_clear(base);
    gmp.mpz_clear(x);
    gmp.mpz_t_free(n1);
    gmp.mpz_t_free(d);
    gmp.mpz_t_free(base);
    gmp.mpz_t_free(x);
  }
}

export function firstProbablePrime(
  gmp: GMPFunctions,
  candidates: Candidate[],
  onProgress: (checked: number) => void = () => {},
) {
  const candidate = gmp.mpz_t();
  gmp.mpz_init(candidate);
  try {
    let checked = 0;
    let lastUpdate = performance.now();
    for (const { digits } of candidates) {
      gmp.mpz_set_string(candidate, digits, 10);
      checked++;
      if (gmp.mpz_probab_prime_p(candidate, PRIMALITY_REPS) !== 0) {
        return digits;
      }

      const now = performance.now();
      if (now - lastUpdate >= 250) {
        onProgress(checked);
        lastUpdate = now;
      }
    }

    return null;
  } finally {
    gmp.mpz_clear(candidate);
    gmp.mpz_t_free(candidate);
  }
}

export function findNearbyPrime(
  gmp: GMPFunctions,
  input: string,
  onProgress: (checked: number) => void = () => {},
) {
  validateInput(input);
  const start = gmp.mpz_t();
  const candidate = gmp.mpz_t();
  gmp.mpz_init(start);
  gmp.mpz_init(candidate);

  try {
    gmp.mpz_set_string(start, input, 10);
    const offsets = generateRankedOffsets(gmp, input, start);
    let checked = 0;
    let lastUpdate = performance.now();

    for (let i = 0; i < offsets.length; i++) {
      const offset = offsets[i];
      if (offset >= 0) {
        gmp.mpz_add_ui(candidate, start, offset);
      } else {
        gmp.mpz_sub_ui(candidate, start, -offset);
      }
      checked++;
      if (gmp.mpz_probab_prime_p(candidate, PRIMALITY_REPS) !== 0) {
        return applyDecimalOffset(input, offset);
      }

      const now = performance.now();
      if (now - lastUpdate >= 250) {
        onProgress(checked);
        lastUpdate = now;
      }
    }

    return null;
  } finally {
    gmp.mpz_clear(start);
    gmp.mpz_clear(candidate);
    gmp.mpz_t_free(start);
    gmp.mpz_t_free(candidate);
  }
}
