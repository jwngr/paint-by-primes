import { init } from "gmp-wasm/dist/mini.esm.js";
import type { GMPFunctions } from "gmp-wasm";
import {
  BPSW_REPS,
  findNearbyPrime,
  millerRabinBase,
  sieveRange,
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
  const request: WorkerRequest =
    typeof data === "string" ? { type: "search", job: 0, input: data } : data;
  try {
    const gmp = await getGmp();

    switch (request.type) {
      case "search": {
        const digits = findNearbyPrime(gmp, request.input, (checked) =>
          send({ type: "progress", job: request.job, checked }),
        );
        if (digits) send({ type: "result", job: request.job, digits });
        else
          send({
            type: "error",
            job: request.job,
            message:
              "No nearby prime was found. Try a different digit mapping or pixel size.",
          });
        break;
      }
      case "sieve": {
        setStart(gmp, request.input);
        const mask = sieveRange(
          gmp,
          startPtr,
          request.min,
          request.max,
          request.lo,
          request.hi,
        );
        send({ type: "sieved", job: request.job, mask }, [mask.buffer]);
        break;
      }
      case "screen": {
        setCandidate(gmp, request.offset);
        const passed = millerRabinBase(gmp, candidatePtr, 2);
        send({
          type: "screened",
          job: request.job,
          index: request.index,
          passed,
        });
        break;
      }
      case "bpsw": {
        setCandidate(gmp, request.offset);
        const passed = gmp.mpz_probab_prime_p(candidatePtr, BPSW_REPS) !== 0;
        send({
          type: "verified",
          job: request.job,
          index: request.index,
          passed,
        });
        break;
      }
      case "verify": {
        setCandidate(gmp, request.offset);
        const passed = millerRabinBase(gmp, candidatePtr, request.base);
        send({
          type: "verified",
          job: request.job,
          index: request.index,
          passed,
        });
        break;
      }
    }
  } catch {
    send({
      type: "error",
      job: request.job,
      message:
        "The prime search could not run. Try reloading the page or using another browser.",
    });
  }
};
