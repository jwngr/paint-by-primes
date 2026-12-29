const { sin, PI } = Math;
export const clamp = (n: number) => Math.max(-1, Math.min(1, n));
export const smooth = (t: number) =>
  t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
export const bell = (n: number) => (n > 0 && n < 1 ? sin(PI * n) ** 2 : 0);
export const pivot = (x: number, y: number, angle: number) =>
  `rotate(${angle} ${x} ${y})`;
export const move = (x: number, y: number) => `translate(${x} ${y})`;
export const pulse = (cx: number, cy: number, sx: number, sy = sx) =>
  move(cx, cy) + `scale(${sx} ${sy})` + move(-cx, -cy);
// Sample once per gesture. Randomness in a frame loop would make the edges shake.
const between = (low: number, high: number) =>
  low + Math.random() * (high - low);

export function variation(digit: number) {
  let delay = 0.1;
  const pair =
    digit === 5
      ? {
          size: between(0.76, 1.2),
          angle: between(-17, 17),
          duration: between(0.64, 0.89),
        }
      : undefined;
  return {
    bubbles:
      digit === 9
        ? Array.from({ length: 5 }, (_, i) => {
            const start = delay;
            delay += 0.14 + Math.random() * 0.18;
            return {
              delay: start,
              duration: 0.85 + Math.random() * 0.55,
              offset: (i % 2 ? 1 : -1) * (18 + Math.random() * 41),
              phase: Math.random() * PI * 2,
            };
          })
        : [],
    pair,
    twist:
      digit === 6 ? (Math.random() < 0.5 ? -1 : 1) * between(0.68, 1.8) : 1,
    tempo: between(0.86, 1.14),
    reach: between(0.75, 1.18),
    beats: digit === 2 ? between(1.45, 2.7) : between(2.7, 4.6),
    ink:
      digit === 8
        ? Array.from({ length: 15 }, (_, i) => ({
            delay: between(0.08, 0.27),
            end: between(1.06, 1.48),
            drift: between(-18, 18),
            x:
              i < 9
                ? (i - 4) * between(37, 45)
                : (i % 2 ? -1 : 1) * between(153, 224),
            y: i < 9 ? between(-19, 15) : between(-53, 32),
            radius: i < 9 ? between(32, 52) : between(8, 19),
          }))
        : [],
    jets: pair
      ? [0, 1].map((i) => ({
          duration: pair.duration,
          span: i ? 89 : 140,
          height: i ? 136 : 88,
          beads: Array.from({ length: 4 }, (_, j) => ({
            speed: between(0.85, 1.25),
            x: between(-51, 21),
            y: between(-54, 22),
            delay: 0.26 + j * 0.074,
            scale: between(0.63, 1.23),
          })),
        }))
      : [],
  };
}

export type Variation = ReturnType<typeof variation>;
export type Parts = Record<string, SVGElement>;
export function opacity(part: SVGElement, value: number) {
  const next = String(value);
  if (part.getAttribute("opacity") !== next) part.setAttribute("opacity", next);
}

export function place(
  part: SVGElement,
  x: number,
  y: number,
  scale: number,
  angle = 0,
) {
  part.setAttribute(
    "transform",
    `translate(${x} ${y}) rotate(${angle}) scale(${scale})`,
  );
}

export function flap(
  parts: Parts,
  v: Variation,
  digit: number,
  age: number,
  t: number,
  attention: number,
  gesture: number,
) {
  const u = Math.max(0, Math.min(1, age / 1.45));
  const effort = sin(PI * u) ** 1.4;
  const cycle = 2 * PI * v.beats * u;
  const rest = sin(t * 1.45) * 3;
  const explore =
    (attention * (0.65 + 0.35 * sin(t * 3.3)) + gesture * 0.65) * (1 - effort);
  const beat = effort * v.reach;
  if (digit === 2) {
    const angle = rest - 12 * explore - beat * (15 + 14 * sin(cycle));
    parts.plume.setAttribute("transform", `rotate(${angle} 210 564)`);
    parts.barbs.setAttribute(
      "transform",
      `translate(0 ${rest + beat * 7 * sin(cycle + 0.6)})`,
    );
  } else {
    const far = 3 + rest + 26 * explore + beat * (33 + 20 * sin(cycle));
    const near =
      -4 + rest + 10 * explore + beat * (10 + 22 * sin(cycle - 0.68));
    parts.farWing.setAttribute(
      "transform",
      `translate(${-26 * (beat + explore)} 0) rotate(${far} 265 435)`,
    );
    parts.wing.setAttribute("transform", `rotate(${near} 265 435)`);
  }
}

export type Motion = {
  parts: Parts;
  changed: (key: string, value: number | boolean) => boolean;
  pose: (part: string, transform: string) => void;
  body: { lift: number; tilt: number; stretch: number; sway: number };
  variant: Variation;
  age: number;
  time: number;
  t: number;
  x: number;
  y: number;
  attention: number;
  breath: number;
  drift: number;
  leap: number;
  squash: number;
  wiggle: number;
  gesture: number;
  curl: number;
  turnSide: number;
};
