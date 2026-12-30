import { init } from "gmp-wasm/dist/mini.esm.js";
import type { GMPFunctions } from "gmp-wasm";
import {
  findNearbyPrime,
  generateRankedOffsets,
  millerRabinBase,
} from "./search";
import type { WorkerRequest, WorkerResponse } from "./protocol";

let gmpPromise: Promise<GMPFunctions> | null = null;
let startPtr = 0;
let candidatePtr = 0;

function getGmp(): Promise<GMPFunctions> {
  if (!gmpPromise) {
    gmpPromise = init().then(({ binding }) => binding);
  }
  return gmpPromise;
}

function setStart(gmp: GMPFunctions, input: string) {
  if (!startPtr) {
    startPtr = gmp.mpz_t();
    gmp.mpz_init(startPtr);
  }
  if (!candidatePtr) {
    candidatePtr = gmp.mpz_t();
    gmp.mpz_init(candidatePtr);
  }
  gmp.mpz_set_string(startPtr, input, 10);
}

function setCandidate(gmp: GMPFunctions, offset: number) {
  if (offset >= 0) {
    gmp.mpz_add_ui(candidatePtr, startPtr, offset);
  } else {
    gmp.mpz_sub_ui(candidatePtr, startPtr, -offset);
  }
}

function send(message: WorkerResponse, transfer?: Transferable[]) {
  if (transfer) {
    globalThis.postMessage(message, { transfer });
  } else {
    globalThis.postMessage(message);
  }
}

globalThis.onmessage = async ({ data }: MessageEvent<WorkerRequest | string>) => {
  try {
    const gmp = await getGmp();
    const request: WorkerRequest =
      typeof data === "string" ? { type: "search", input: data } : data;

    switch (request.type) {
      case "search": {
        const digits = findNearbyPrime(gmp, request.input, (checked) =>
          send({ type: "progress", checked }),
        );
        if (digits) send({ type: "result", digits });
        else
          send({
            type: "error",
            message:
              "No nearby prime was found. Try a different digit mapping or pixel size.",
          });
        break;
      }
      case "init": {
        setStart(gmp, request.input);
        send({ type: "ready" });
        break;
      }
      case "prepare": {
        setStart(gmp, request.input);
        const offsets = generateRankedOffsets(gmp, request.input, startPtr);
        send({ type: "prepared", offsets }, [offsets.buffer]);
        break;
      }
      case "test": {
        setCandidate(gmp, request.offset);
        const probablePrime =
          gmp.mpz_probab_prime_p(candidatePtr, request.reps) !== 0;
        send({ type: "tested", index: request.index, probablePrime });
        break;
      }
      case "verify": {
        setCandidate(gmp, request.offset);
        let passed = true;
        for (const base of request.bases) {
          if (!millerRabinBase(gmp, candidatePtr, base)) {
            passed = false;
            break;
          }
        }
        send({ type: "verified", index: request.index, passed });
        break;
      }
    }
  } catch {
    send({
      type: "error",
      message:
        "The prime search could not run. Try reloading the page or using another browser.",
    });
  }
};
