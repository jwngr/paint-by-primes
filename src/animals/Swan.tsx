import { Eye } from "./Eye";
import { bell, move, pivot, flap, type Motion } from "./motion";

export function Swan() {
  return (
    <>
      <path
        data-part="neck"
        fill="none"
        stroke="#70adeb"
        stroke-width="126"
        stroke-linecap="round"
        d="M132 575C223 463 459 339 436 214C415 103 286 92 211 180"
      />
      <path
        fill="#70adeb"
        d="M58 598Q66 510 205 493Q385 523 503 458Q535 457 529 586Q525 670 450 670H123Q51 670 58 598"
      />
      <g data-part="plume">
        <path
          fill="#9ccefa"
          d="M163 584C211 435 365 527 507 418Q505 495 458 515Q481 514 500 505Q482 558 411 571Q435 578 452 574C396 633 242 641 163 584"
        />
        <path
          data-part="barbs"
          stroke="#e8f6ff"
          stroke-width="13"
          stroke-linecap="round"
          fill="none"
          d="M245 548Q356 558 423 509M267 584Q335 590 380 565"
        />
      </g>
      <g data-part="head">
        <path
          data-part="lower"
          fill="#ed651b"
          d="M162 209L44 246Q54 272 96 260L173 233Z"
        />
        <path
          fill="#ff9f1a"
          d="M145 171L178 214L45 249Q29 233 58 220Q112 196 145 171"
        />
        <circle cx="211" cy="180" r="84" fill="#70adeb" />

        <Eye at="200 170" />
      </g>
    </>
  );
}

export function animate({
  parts,
  pose,
  changed,
  body,
  age,
  t,
  x,
  y,
  gesture,
  attention,
  breath,
  leap,
  variant,
}: Motion) {
  body.lift += 9 * breath;
  const raise = leap * 96 + attention * 36 + breath * 15 - y * 14;
  const hx = 211 + x * 24 - leap * 26,
    hy = 180 - raise;
  parts.neck.setAttribute(
    "d",
    `M132 575C223 463 459 339 436 ${214 - raise * 0.6}C415 ${103 - raise} 286 ${92 - raise} ${hx} ${hy}`,
  );
  pose(
    "head",
    move(hx - 211, hy - 180) +
      pivot(211, 180, breath * 4 + 18 * attention + leap * 35),
  );
  const angle =
    -42 * (bell((age - 0.18) / 0.64) + 0.65 * bell((age - 0.82) / 0.4));
  if (changed("lower", angle)) pose("lower", pivot(150, 216, angle));
  flap(parts, variant, 2, age, t, attention, gesture);
}
