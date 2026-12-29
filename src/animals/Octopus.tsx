import { Eye } from "./Eye";
import {
  opacity,
  bell,
  smooth,
  pulse,
  place,
  type Parts,
  type Variation,
  type Motion,
} from "./motion";
const { sin, PI } = Math;

export function Octopus() {
  return (
    <>
      <g fill="none" stroke="#d94e52" stroke-linecap="round" stroke-width="47">
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} data-part={"arm" + i} d={armPath(i, 0, 0, 0)} />
        ))}
      </g>
      <path
        fill="#d94e52"
        fill-rule="evenodd"
        d="M270 42C34 42 28 267 133 343C-54 484 73 664 270 664C467 664 594 484 407 343C512 267 506 42 270 42M270 229C354 229 354 312 270 312C186 312 186 229 270 229M270 412C392 412 392 548 270 548C148 548 148 412 270 412"
      />
      <Eye at="188 165" />
      <Eye at="352 165" />
      <g data-part="freckles" fill="#ff9990">
        <circle cx="148" cy="446" r="18" />
        <circle cx="135" cy="502" r="14" />
        <circle cx="392" cy="446" r="18" />
        <circle cx="405" cy="502" r="14" />
      </g>
    </>
  );
}

export function Ink() {
  return (
    <g data-part="ink" opacity="0" fill="#483264">
      {Array.from({ length: 15 }, (_, i) => (
        <circle key={i} data-part={"puff" + i} r="1" />
      ))}
    </g>
  );
}

function armPath(i: number, t: number, attention: number, leap: number) {
  const side = i < 4 ? -1 : 1;
  const pair = i < 4 ? i : 7 - i;
  const x = 270 + side * [146, 110, 69, 23][pair];
  const y = [545, 574, 599, 608][pair];
  // Keep the tips outside the belly, carrying a slow ripple along the row.
  const wave = t * 0.66 - i * 0.82;
  const fan = attention * 4 + leap * 9;
  const ripple = sin(wave);
  const tipX = x + side * ([86, 42, 30, 9][pair] + fan) + 8 * ripple;
  const tipY = [564, 616, 665, 650][pair] + 6 * sin(wave + 0.9) + fan * 0.5;
  return `M${x} ${y} Q${x + side * 24} ${tipY + 61 - pair * 15 + 7 * ripple} ${tipX} ${tipY}`;
}

function scatter(parts: Parts, v: Variation, age: number, lift: number) {
  const active = age > 0.06 && age < 1.5;
  opacity(parts.ink, Number(active));
  if (!active) return;
  v.ink.forEach((p, i) => {
    const u = (age - p.delay) / (p.end - p.delay);
    const spread = smooth(u * 1.58);
    const r = p.radius * smooth(u * 4) * (1 - smooth((u - 0.52) * 2.09));
    place(
      parts["puff" + i],
      270 + p.x * spread * 1.16 + p.drift * sin(u * PI),
      698 - lift * 0.32 + p.y * spread + 12 * sin(6 * u + i),
      r,
    );
  });
}

export function animate({
  parts,
  pose,
  body,
  age,
  t,
  attention,
  breath,
  leap,
  variant,
}: Motion) {
  const squeeze = smooth(age / 0.32) * (1 - smooth((age - 0.48) / 0.48));
  body.lift += 19 + 11 * breath + 11 * squeeze;
  body.stretch =
    breath * 0.023 -
    0.21 * squeeze * variant.reach +
    0.024 * bell((age - 0.88) / 0.42);
  for (let i = 0; i < 8; i++)
    parts["arm" + i].setAttribute("d", armPath(i, t, attention, leap));
  pose("freckles", pulse(270, 474, 1 + breath * 0.038, 1 + sin(t + 0.8) * 0.1));
  scatter(parts, variant, age, body.lift);
}
