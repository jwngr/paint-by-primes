export const maxDigits = 4000;
export type SearchMessage =
  | { type: "progress"; checked: number }
  | { type: "result"; digits: string }
  | { type: "error"; message: string };

export type WorkerRequest =
  | { type: "search"; input: string }
  | { type: "prepare"; input: string }
  | { type: "init"; input: string }
  | { type: "test"; index: number; offset: number; reps: number }
  | { type: "verify"; index: number; offset: number; bases: number[] };

export type WorkerResponse =
  | SearchMessage
  | { type: "ready" }
  | { type: "prepared"; offsets: Int32Array }
  | { type: "tested"; index: number; probablePrime: boolean }
  | { type: "verified"; index: number; passed: boolean };
