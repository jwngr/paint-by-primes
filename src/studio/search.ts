import type { GMPFunctions } from "gmp-wasm";
import { maxDigits } from "./protocol";
const SEARCH_RADIUS = 10000;
const SIEVE_LIMIT = 100000;
const PRIMALITY_REPS = 34;

function primesUpTo(limit: number) {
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

// Clamp the interval to the original digit count, including across long
// runs of zeros or nines. Only the final, bounded offsets must fit a number.
function getSearchBounds(input: string) {
  const n = BigInt(input);
  const first = 10n ** BigInt(input.length - 1);
  // The smallest one-digit prime candidate is 2.
  const low = (first === 1n ? 2n : first) - n,
    high = 10n * first - 1n - n;
  return {
    min: low < -SEARCH_RADIUS ? -SEARCH_RADIUS : Number(low),
    max: high > SEARCH_RADIUS ? SEARCH_RADIUS : Number(high),
  };
}

type Candidate = { digits: string; offset: number };

export function generateCandidates(
  gmp: GMPFunctions,
  input: string,
): Candidate[] {
  if (input.length > maxDigits || !/^[1-9][0-9]*$/.test(input))
    throw new RangeError(
      "Expected 1 to " + maxDigits + " digits without a leading zero.",
    );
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

    const candidates: Candidate[] = [];
    for (let offset = min; offset <= max; offset++) {
      if (composite[offset - min]) continue;

      if (offset >= 0) {
        gmp.mpz_add_ui(candidate, start, offset);
      } else {
        gmp.mpz_sub_ui(candidate, start, -offset);
      }

      const digits = gmp.mpz_to_string(candidate, 10);
      candidates.push({ offset, digits });
    }
    return candidates;
  } finally {
    gmp.mpz_clear(start);
    gmp.mpz_clear(candidate);
    gmp.mpz_t_free(start);
    gmp.mpz_t_free(candidate);
  }
}

export function rankCandidates(input: string, candidates: Candidate[]) {
  const ranked = candidates.map(({ digits, offset }) => {
    let edits = 0;
    for (let index = 0; index < input.length; index++) {
      if (digits[index] !== input[index]) edits++;
    }
    return { digits, offset, edits };
  });
  return ranked.sort((a, b) => {
    if (a.edits !== b.edits) return a.edits - b.edits;
    // At the first differing edit, prefer the candidate preserving that pixel.
    for (let i = 0; i < input.length; i++) {
      if (a.digits[i] === b.digits[i]) continue;
      if (a.digits[i] === input[i]) return -1;
      if (b.digits[i] === input[i]) return 1;
    }
    return Math.abs(a.offset) - Math.abs(b.offset) || b.offset - a.offset;
  });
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
  const candidates = generateCandidates(gmp, input);
  return firstProbablePrime(gmp, rankCandidates(input, candidates), onProgress);
}
