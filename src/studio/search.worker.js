/* eslint-env es2021 */

import { init } from "gmp-wasm/dist/mini.esm.js";

const PRIME_IMAGE_MAX_DIGIT_COUNT = 4000;

const SEARCH_RADIUS = 10000;
const SIEVE_LIMIT = 100000;
const PRIMALITY_REPS = 34;

function primesUpTo(limit) {
  const composite = new Uint8Array(limit + 1);
  const primes = [];
  for (let prime = 2; prime <= limit; prime++) {
    if (composite[prime]) continue;

    primes.push(prime);
    for (let multiple = prime * prime; multiple <= limit; multiple += prime) {
      composite[multiple] = 1;
    }
  }
  return primes;
}

function getSearchBounds(input) {
  if (input.length <= 5) {
    const value = Number(input);
    return {
      min: Math.max(-SEARCH_RADIUS, 10 ** (input.length - 1) - value),
      max: Math.min(SEARCH_RADIUS, 10 ** input.length - 1 - value),
    };
  }

  const prefix = input.slice(0, -5);
  const suffix = Number(input.slice(-5));
  return {
    min: /^10*$/.test(prefix)
      ? Math.max(-SEARCH_RADIUS, -suffix)
      : -SEARCH_RADIUS,
    max: /^9+$/.test(prefix)
      ? Math.min(SEARCH_RADIUS, 99999 - suffix)
      : SEARCH_RADIUS,
  };
}

function findNearbyPrime(gmp, input, onProgress) {
  const { min, max } = getSearchBounds(input);
  const composite = new Uint8Array(max - min + 1);
  const start = gmp.mpz_t();
  const candidate = gmp.mpz_t();
  gmp.mpz_init(start);
  gmp.mpz_init(candidate);

  try {
    gmp.mpz_set_string(start, input, 10);

    // A small candidate can equal a sieving prime. Only mark divisors up to sqrt(max).
    const limit =
      input.length <= 10
        ? Math.min(SIEVE_LIMIT, Math.floor(Math.sqrt(Number(input) + max)))
        : SIEVE_LIMIT;
    for (const prime of primesUpTo(limit)) {
      const remainder = gmp.mpz_fdiv_ui(start, prime);
      let first = (((-remainder - min) % prime) + prime) % prime;
      // For short inputs, begin at prime squared so the prime itself stays eligible.
      if (input.length <= 10) {
        first = Math.max(first, prime * prime - Number(input) - min);
      }
      for (let index = first; index < composite.length; index += prime) {
        composite[index] = 1;
      }
    }

    const candidates = [];
    for (let offset = min; offset <= max; offset++) {
      if (composite[offset - min]) continue;

      if (offset >= 0) {
        gmp.mpz_add_ui(candidate, start, offset);
      } else {
        gmp.mpz_sub_ui(candidate, start, -offset);
      }

      const digits = gmp.mpz_to_string(candidate, 10);
      const edits = [];
      for (let index = 0; index < input.length; index++) {
        if (digits[index] !== input[index]) edits.push(index);
      }
      candidates.push({ offset, digits, edits });
    }

    candidates.sort((a, b) => {
      if (a.edits.length !== b.edits.length)
        return a.edits.length - b.edits.length;
      // Compare the leftmost changed positions first. A larger index is farther right.
      for (let index = 0; index < a.edits.length; index++) {
        if (a.edits[index] !== b.edits[index])
          return b.edits[index] - a.edits[index];
      }
      return Math.abs(a.offset) - Math.abs(b.offset) || b.offset - a.offset;
    });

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
    gmp.mpz_clear(start);
    gmp.mpz_clear(candidate);
    gmp.mpz_t_free(start);
    gmp.mpz_t_free(candidate);
  }
}

globalThis.onmessage = async ({ data: input }) => {
  try {
    if (
      !/^[1-9][0-9]*$/.test(input) ||
      input.length > PRIME_IMAGE_MAX_DIGIT_COUNT
    ) {
      globalThis.postMessage({
        type: "error",
        message: `Use a digit image with up to ${PRIME_IMAGE_MAX_DIGIT_COUNT} digits that starts with a nonzero digit.`,
      });
      return;
    }

    const { binding } = await init();
    const primeNumberString = findNearbyPrime(binding, input, (checked) => {
      globalThis.postMessage({ type: "progress", checked });
    });

    if (primeNumberString === null) {
      globalThis.postMessage({
        type: "error",
        message:
          "No nearby prime was found. Try a different digit mapping or pixel size.",
      });
      return;
    }

    globalThis.postMessage({ type: "result", primeNumberString });
  } catch {
    globalThis.postMessage({
      type: "error",
      message:
        "The prime search could not run. Try reloading the page or using another browser.",
    });
  }
};
