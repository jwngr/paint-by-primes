export const maxDigits = 4000;
export type SearchMessage =
  | { type: "progress"; checked: number }
  | { type: "result"; digits: string }
  | { type: "error"; message: string };
