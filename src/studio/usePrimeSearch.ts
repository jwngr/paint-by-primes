import { useEffect, useRef, useState } from "preact/hooks";
import type { SearchMessage, WorkerRequest, WorkerResponse } from "./protocol";
import {
  applyDecimalOffset,
  chooseParallelSieveLimit,
  EXTRA_MR_ROUNDS,
  getSearchBounds,
  rankOffsetsFromMask,
  validateInput,
} from "./search";

const PARALLEL_MIN_DIGITS = 400;
const WARM_IDLE_MS = 20000;

function choosePoolSize(inputLength: number): number {
  if (inputLength < PARALLEL_MIN_DIGITS) return 1;
  const cores = navigator.hardwareConcurrency || 4;
  // Leave headroom for the OS and browser UI thread.
  const available = Math.max(1, cores - (cores >= 8 ? 2 : 1));
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  // Cap worker count on low-RAM devices and browsers without deviceMemory (e.g. Safari).
  const cap = mem === undefined ? 8 : mem <= 4 ? 4 : mem >= 8 ? 12 : 6;
  return Math.min(available, cap);
}

function randomMrBases(count: number): number[] {
  const seen = new Set<number>();
  const bases: number[] = [];
  const buf = new Uint32Array(count * 2);
  while (bases.length < count) {
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && bases.length < count; i++) {
      // Distinct random bases in [3, 2^31 - 1]; base 2 is already checked by screening & BPSW.
      const b = (buf[i] & 0x7fffffff) | 0;
      if (b >= 3 && !seen.has(b)) {
        seen.add(b);
        bases.push(b);
      }
    }
  }
  return bases;
}

type VerifyJob = { type: "bpsw" } | { type: "verify"; base: number };

export function usePrimeSearch() {
  const [search, setSearch] = useState<SearchMessage>();
  const activeWorkers = useRef<Worker[]>([]);
  const warmWorkers = useRef<Worker[]>([]);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jobId = useRef(0);

  function clearIdleTimer() {
    if (idleTimer.current !== null) {
      clearTimeout(idleTimer.current);
      idleTimer.current = null;
    }
  }

  function releaseWarmWorkers() {
    clearIdleTimer();
    for (const w of warmWorkers.current) w.terminate();
    warmWorkers.current = [];
  }

  function scheduleWarmCleanup() {
    clearIdleTimer();
    if (warmWorkers.current.length === 0) return;
    idleTimer.current = setTimeout(releaseWarmWorkers, WARM_IDLE_MS);
  }

  function terminateAll() {
    jobId.current++;
    for (const w of activeWorkers.current) w.terminate();
    activeWorkers.current = [];
    releaseWarmWorkers();
  }

  useEffect(() => terminateAll, []);

  function reset() {
    terminateAll();
    setSearch(undefined);
  }

  function acquireWorkers(count: number): Worker[] {
    clearIdleTimer();
    const acquired: Worker[] = [];
    while (acquired.length < count && warmWorkers.current.length > 0) {
      acquired.push(warmWorkers.current.pop()!);
    }
    while (acquired.length < count) {
      acquired.push(
        new Worker(new URL("./search.worker.ts", import.meta.url), {
          type: "module",
        }),
      );
    }
    activeWorkers.current = acquired;
    return acquired;
  }

  function start(input: string) {
    // Cancel any in-flight active workers immediately, but keep idle warm workers.
    clearIdleTimer();
    jobId.current++;
    for (const w of activeWorkers.current) w.terminate();
    activeWorkers.current = [];

    const currentJob = jobId.current;
    const failure: SearchMessage = {
      type: "error",
      message: "Search failed. Try refreshing the page.",
    };

    const poolSize = choosePoolSize(input.length);

    function finish(message: SearchMessage, idleToKeep?: Worker[]) {
      if (jobId.current !== currentJob) return;
      jobId.current++;
      const keepSet = new Set(idleToKeep ?? []);
      for (const w of activeWorkers.current) {
        w.onmessage = null;
        w.onerror = null;
        w.onmessageerror = null;
        if (keepSet.has(w)) {
          warmWorkers.current.push(w);
        } else {
          w.terminate();
        }
      }
      activeWorkers.current = [];
      scheduleWarmCleanup();
      setSearch(message);
    }

    try {
      validateInput(input);
      setSearch({ type: "progress", checked: 0 });

      if (poolSize === 1) {
        const [job] = acquireWorkers(1);
        job.onmessage = (e: MessageEvent<WorkerResponse>) => {
          if (jobId.current !== currentJob) return;
          const msg = e.data;
          if (msg.job !== undefined && msg.job !== currentJob) return;
          if (msg.type === "progress") {
            setSearch({ type: "progress", checked: msg.checked });
          } else if (msg.type === "result" || msg.type === "error") {
            finish(msg, [job]);
          }
        };
        job.onerror = job.onmessageerror = () => finish(failure);
        const req: WorkerRequest = { type: "search", job: currentJob, input };
        job.postMessage(req);
        return;
      }

      // Parallel segmented sieve across all workers, followed by base-2 MR
      // screening and concurrent [BPSW + 10 extra MR rounds] confirmation.
      const { min, max } = getSearchBounds(input);
      const sieveLimit = chooseParallelSieveLimit(input.length);
      const combinedMask = new Uint8Array(max - min + 1);
      const pool = acquireWorkers(poolSize);

      let sieveRemaining = poolSize;
      let offsets: Int32Array | null = null;
      let nextIndex = 0;
      let checked = 0;
      let lastUpdate = performance.now();
      let bestIndex = Infinity;
      const screenedPassed = new Set<number>();
      let verifyTarget = -1;
      let verifyRemaining = 0;
      let verifyQueue: VerifyJob[] = [];
      const idleWorkers: Worker[] = [];
      const inFlightScreen = new Map<Worker, number>();

      function startVerification(index: number) {
        verifyTarget = index;
        // Dispatch BPSW first since it is the longest single verification job;
        // the 10 extra MR rounds run concurrently on the remaining workers.
        verifyQueue = [
          { type: "bpsw" },
          ...randomMrBases(EXTRA_MR_ROUNDS).map(
            (base): VerifyJob => ({ type: "verify", base }),
          ),
        ];
        verifyRemaining = verifyQueue.length;
      }

      function checkDone() {
        if (!offsets) return;
        if (bestIndex < Infinity) {
          let hasLowerInFlight = false;
          for (const idx of inFlightScreen.values()) {
            if (idx < bestIndex) {
              hasLowerInFlight = true;
              break;
            }
          }
          const hasLowerPending = nextIndex < bestIndex;
          if (
            !hasLowerInFlight &&
            !hasLowerPending &&
            verifyTarget === bestIndex &&
            verifyRemaining === 0
          ) {
            finish(
              {
                type: "result",
                digits: applyDecimalOffset(input, offsets[bestIndex]),
              },
              idleWorkers,
            );
          }
          return;
        }
        if (nextIndex >= offsets.length && inFlightScreen.size === 0) {
          finish(
            {
              type: "error",
              message:
                "No nearby prime was found. Try a different digit mapping or pixel size.",
            },
            idleWorkers,
          );
        }
      }

      function dispatch() {
        if (!offsets || jobId.current !== currentJob) return;
        while (idleWorkers.length > 0) {
          if (verifyTarget === bestIndex && verifyQueue.length > 0) {
            const worker = idleWorkers.pop()!;
            const job = verifyQueue.shift()!;
            const req: WorkerRequest =
              job.type === "bpsw"
                ? {
                    type: "bpsw",
                    job: currentJob,
                    index: bestIndex,
                    offset: offsets[bestIndex],
                  }
                : {
                    type: "verify",
                    job: currentJob,
                    index: bestIndex,
                    offset: offsets[bestIndex],
                    base: job.base,
                  };
            worker.postMessage(req);
            continue;
          }
          if (nextIndex < offsets.length && nextIndex < bestIndex) {
            const worker = idleWorkers.pop()!;
            const index = nextIndex++;
            inFlightScreen.set(worker, index);
            const req: WorkerRequest = {
              type: "screen",
              job: currentJob,
              index,
              offset: offsets[index],
            };
            worker.postMessage(req);
            continue;
          }
          break;
        }
        checkDone();
      }

      const step = Math.ceil(sieveLimit / poolSize);
      for (let i = 0; i < poolSize; i++) {
        const w = pool[i];
        w.onerror = w.onmessageerror = () => finish(failure);
        w.onmessage = (e: MessageEvent<WorkerResponse>) => {
          if (jobId.current !== currentJob) return;
          const msg = e.data;
          if (msg.job !== undefined && msg.job !== currentJob) return;

          switch (msg.type) {
            case "error":
              finish(msg);
              return;
            case "sieved": {
              const mask = msg.mask;
              for (let k = 0; k < mask.length; k++) {
                if (mask[k]) combinedMask[k] = 1;
              }
              idleWorkers.push(w);
              sieveRemaining--;
              if (sieveRemaining === 0) {
                offsets = rankOffsetsFromMask(input, min, max, combinedMask);
                dispatch();
              }
              return;
            }
            case "screened": {
              inFlightScreen.delete(w);
              checked++;
              const now = performance.now();
              if (now - lastUpdate >= 200) {
                setSearch({ type: "progress", checked });
                lastUpdate = now;
              }
              if (msg.passed) {
                screenedPassed.add(msg.index);
                if (msg.index < bestIndex) {
                  bestIndex = msg.index;
                  startVerification(bestIndex);
                }
              }
              idleWorkers.push(w);
              dispatch();
              return;
            }
            case "verified": {
              if (msg.index === verifyTarget) {
                if (!msg.passed) {
                  // Base-2 pseudoprime rejected by BPSW or extra MR round: promote next candidate.
                  screenedPassed.delete(msg.index);
                  bestIndex = Infinity;
                  for (const idx of screenedPassed) {
                    if (idx < bestIndex) bestIndex = idx;
                  }
                  if (bestIndex < Infinity) {
                    startVerification(bestIndex);
                  } else {
                    verifyTarget = -1;
                    verifyRemaining = 0;
                    verifyQueue = [];
                  }
                } else {
                  verifyRemaining--;
                }
              }
              idleWorkers.push(w);
              dispatch();
              return;
            }
          }
        };

        const lo = i === 0 ? 2 : i * step + 1;
        const hi = Math.min(sieveLimit, (i + 1) * step);
        const req: WorkerRequest = {
          type: "sieve",
          job: currentJob,
          input,
          min,
          max,
          lo,
          hi,
        };
        w.postMessage(req);
      }
    } catch {
      finish(failure);
    }
  }

  return { search, start, reset };
}
