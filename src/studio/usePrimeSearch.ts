import { useEffect, useRef, useState } from "preact/hooks";
import type { SearchMessage, WorkerRequest, WorkerResponse } from "./protocol";
import { applyDecimalOffset, BPSW_REPS, EXTRA_MR_ROUNDS } from "./search";

const PARALLEL_MIN_DIGITS = 400;
const MAX_WORKERS = 8;

function randomMrBases(count: number): number[] {
  const seen = new Set<number>();
  const bases: number[] = [];
  const buf = new Uint32Array(count * 2);
  while (bases.length < count) {
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && bases.length < count; i++) {
      // Distinct random bases in [3, 2^31 - 1]; base 2 is already checked by BPSW.
      const b = (buf[i] & 0x7fffffff) | 0;
      if (b >= 3 && !seen.has(b)) {
        seen.add(b);
        bases.push(b);
      }
    }
  }
  return bases;
}

export function usePrimeSearch() {
  const [search, setSearch] = useState<SearchMessage>();
  const workers = useRef<Worker[]>([]);
  const jobId = useRef(0);

  function cleanup() {
    jobId.current++;
    for (const w of workers.current) w.terminate();
    workers.current = [];
  }

  useEffect(() => cleanup, []);

  function reset() {
    cleanup();
    setSearch(undefined);
  }

  function start(input: string) {
    cleanup();
    const currentJob = jobId.current;
    const failure: SearchMessage = {
      type: "error",
      message: "Search failed. Try refreshing the page.",
    };

    const poolSize =
      input.length >= PARALLEL_MIN_DIGITS
        ? Math.min(Math.max(1, navigator.hardwareConcurrency || 4), MAX_WORKERS)
        : 1;

    function finish(message: SearchMessage) {
      if (jobId.current !== currentJob) return;
      cleanup();
      setSearch(message);
    }

    try {
      setSearch({ type: "progress", checked: 0 });

      if (poolSize === 1) {
        const job = new Worker(new URL("./search.worker.ts", import.meta.url), {
          type: "module",
        });
        workers.current = [job];
        job.onmessage = (e: MessageEvent<WorkerResponse>) => {
          if (jobId.current !== currentJob) return;
          const msg = e.data;
          if (msg.type === "progress") {
            setSearch(msg);
          } else if (msg.type === "result" || msg.type === "error") {
            finish(msg);
          }
        };
        job.onerror = job.onmessageerror = () => finish(failure);
        const req: WorkerRequest = { type: "search", input };
        job.postMessage(req);
        return;
      }

      // Parallel multi-worker pool with exact priority ordering and parallel
      // confirmation of the extra Miller-Rabin rounds.
      let offsets: Int32Array | null = null;
      let nextIndex = 0;
      let checked = 0;
      let lastUpdate = performance.now();
      let bestIndex = Infinity;
      const bpswPassed = new Set<number>();
      let verifyTarget = -1;
      let verifyRemaining = 0;
      let verifyPendingBases: number[] = [];
      const idleWorkers: Worker[] = [];
      const inFlightTest = new Map<Worker, number>();

      function startVerification(index: number) {
        verifyTarget = index;
        verifyRemaining = EXTRA_MR_ROUNDS;
        verifyPendingBases = randomMrBases(EXTRA_MR_ROUNDS);
      }

      function checkDone() {
        if (!offsets) return;
        if (bestIndex < Infinity) {
          let hasLowerInFlight = false;
          for (const idx of inFlightTest.values()) {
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
            finish({
              type: "result",
              digits: applyDecimalOffset(input, offsets[bestIndex]),
            });
          }
          return;
        }
        if (nextIndex >= offsets.length && inFlightTest.size === 0) {
          finish({
            type: "error",
            message:
              "No nearby prime was found. Try a different digit mapping or pixel size.",
          });
        }
      }

      function dispatch() {
        if (!offsets || jobId.current !== currentJob) return;
        while (idleWorkers.length > 0) {
          if (verifyTarget === bestIndex && verifyPendingBases.length > 0) {
            const worker = idleWorkers.pop()!;
            const base = verifyPendingBases.pop()!;
            const req: WorkerRequest = {
              type: "verify",
              index: bestIndex,
              offset: offsets[bestIndex],
              bases: [base],
            };
            worker.postMessage(req);
            continue;
          }
          if (nextIndex < offsets.length && nextIndex < bestIndex) {
            const worker = idleWorkers.pop()!;
            const index = nextIndex++;
            inFlightTest.set(worker, index);
            const req: WorkerRequest = {
              type: "test",
              index,
              offset: offsets[index],
              reps: BPSW_REPS,
            };
            worker.postMessage(req);
            continue;
          }
          break;
        }
        checkDone();
      }

      const pool: Worker[] = [];
      for (let i = 0; i < poolSize; i++) {
        const w = new Worker(new URL("./search.worker.ts", import.meta.url), {
          type: "module",
        });
        pool.push(w);
        w.onerror = w.onmessageerror = () => finish(failure);
        w.onmessage = (e: MessageEvent<WorkerResponse>) => {
          if (jobId.current !== currentJob) return;
          const msg = e.data;
          switch (msg.type) {
            case "error":
              finish(msg);
              return;
            case "ready":
              idleWorkers.push(w);
              dispatch();
              return;
            case "prepared":
              offsets = msg.offsets;
              idleWorkers.push(w);
              dispatch();
              return;
            case "tested": {
              inFlightTest.delete(w);
              checked++;
              const now = performance.now();
              if (now - lastUpdate >= 200) {
                setSearch({ type: "progress", checked });
                lastUpdate = now;
              }
              if (msg.probablePrime) {
                bpswPassed.add(msg.index);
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
                  // Rare BPSW pseudoprime fallback: discard and promote next candidate.
                  bpswPassed.delete(msg.index);
                  bestIndex = Infinity;
                  for (const idx of bpswPassed) {
                    if (idx < bestIndex) bestIndex = idx;
                  }
                  if (bestIndex < Infinity) {
                    startVerification(bestIndex);
                  } else {
                    verifyTarget = -1;
                    verifyRemaining = 0;
                    verifyPendingBases = [];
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
      }

      workers.current = pool;
      pool[0].postMessage({ type: "prepare", input } satisfies WorkerRequest);
      for (let i = 1; i < pool.length; i++) {
        pool[i].postMessage({ type: "init", input } satisfies WorkerRequest);
      }
    } catch {
      finish(failure);
    }
  }

  return { search, start, reset };
}
