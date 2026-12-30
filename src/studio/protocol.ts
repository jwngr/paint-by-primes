export const maxDigits = 4000;
export type SearchMessage =
  | { type: "progress"; checked: number }
  | { type: "result"; digits: string }
  | { type: "error"; message: string };

export type WorkerRequest =
  | { type: "search"; job: number; input: string }
  | {
      type: "sieve";
      job: number;
      input: string;
      min: number;
      max: number;
      lo: number;
      hi: number;
    }
  | { type: "screen"; job: number; index: number; offset: number }
  | { type: "bpsw"; job: number; index: number; offset: number }
  | { type: "verify"; job: number; index: number; offset: number; base: number };

export type WorkerResponse =
  | (SearchMessage & { job?: number })
  | { type: "sieved"; job: number; mask: Uint8Array }
  | { type: "screened"; job: number; index: number; passed: boolean }
  | { type: "verified"; job: number; index: number; passed: boolean };
