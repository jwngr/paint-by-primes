import { Eye } from "./Eye";
import { move, pivot, pulse, type Motion } from "./motion";
const { sin } = Math;
// Move the entire cream marking as a rigid patch. Its two seam points
// also form the ends of the orange tail, so the colors stay registered.
function tuckedTail(c: number, swish: number) {
  const angle = -c * 0.42;
  const cosine = Math.cos(angle),
    sine = sin(angle);
  const point = (dx: number, dy: number) =>
    [
      140 + 48 * c + dx * cosine - dy * sine,
      422 + 50 * c + swish * (1 - c) + dx * sine + dy * cosine,
    ].join(" ");
  const start = point(0, 0);
  const end = point(3, 84);
  const tip = `M${start}C${point(74, -6)} ${point(108, 39)} ${point(66, 83)}Q${point(47, 106)} ${end}`;
  return {
    base:
      tip +
      `C${point(-43, 64)} 112 573 240 573L260 665C${9 - 38 * c} 675 ${point(-141 - 22 * c, 12)} ${start}Z`,
    tip: tip + `Q${point(31, 44)} ${start}Z`,
  };
}

export function Cat() {
  return (
    <>
      <path
        data-part="coat"
        fill="#f07113"
        d="M196 140C364 38 596 208 415 362C600 484 480 699 239 665L178 567C334 604 387 437 242 418Q146 397 224 362C377 335 327 187 196 250Z"
      />
      <g data-part="head">
        <g data-part="ear">
          <path
            fill="#ff801b"
            d="M129 218C102 184 61 10 108 47L218 143L195 222Z"
          />
          <path fill="#ffb582" d="M110 161L102 81Q103 73 164 134Z" />
        </g>
        <path
          fill="#ff801b"
          d="M244 144L353 41C397 7 376 177 353 216L280 202Z"
        />
        <path fill="#ffb582" d="M300 129L353 75Q362 70 357 159Z" />
        <path
          fill="#ff801b"
          d="M79 220C79 62 387 60 387 220C387 352 79 352 79 220"
        />

        <Eye at="158 212" />
        <Eye at="310 212" />
        <path d="M215 246Q206 232 234 234Q262 232 253 246L239 259Q234 263 229 259Z" />
        <g
          data-part="whiskers"
          stroke="#52271d"
          fill="none"
          stroke-width="8"
          stroke-linecap="round"
        >
          <path d="M116 247Q69 231 29 239M122 268L49 289M351 247Q398 231 438 239M346 268L419 289" />
        </g>
      </g>
      <g>
        <path data-part="tailBase" fill="#f07113" d={tuckedTail(0, 0).base} />
        <path data-part="tailTip" fill="#ffdeb4" d={tuckedTail(0, 0).tip} />
      </g>
    </>
  );
}

// Interpolate corresponding control points so the chin settles inside the tail.
function curlTabby(
  parts: Record<string, SVGElement>,
  c: number,
  swish: number,
  redrawCoat: boolean,
) {
  if (redrawCoat) {
    const belly = Math.min(1, c * 1.27);
    const coat = `M${196 - 61 * c} ${140 + c * 162}C${364 - 94 * c} ${38 + c * 67} ${596 - c * 91} 208 ${415 + c * 82} 362C${600 - c * 75} 484 480 699 239 665L${178 - 86 * belly} 567C${334 - 253 * belly} 604 ${387 - 283 * belly} 437 ${242 - 113 * belly} 418Q${146 - 18 * c} 397 ${224 - 75 * c} 362C${377 - 223 * c} 335 ${327 - 145 * c} ${187 + 62 * c} ${196 - 61 * c} ${250 + c * 52}Z`;
    parts.coat.setAttribute("d", coat);
  }
  const { base, tip } = tuckedTail(c, swish);
  parts.tailBase.setAttribute("d", base);
  parts.tailTip.setAttribute("d", tip);
}

export function animate({
  parts,
  pose,
  changed,
  body,
  t,
  x,
  gesture,
  breath,
  wiggle,
  curl,
}: Motion) {
  const tuck = curl;
  body.tilt *= 1 - tuck;
  const relax = 1 - tuck;
  pose(
    "head",
    move(234 + 22 * tuck, 208 + 163 * tuck) +
      pivot(0, 0, (x * 6 + gesture * 7) * relax - 15 * tuck) +
      `scale(${1 - 0.12 * tuck})` +
      move(-234, -208),
  );
  const ear = (gesture * 10 * sin(t * 8) + wiggle * 17) * 0.72;
  if (changed("ear", ear)) pose("ear", pivot(147, 136, ear));
  body.stretch = 0;
  curlTabby(parts, tuck, breath * 8 + x * 6, changed("coat", tuck));
  pose(
    "whiskers",
    pulse(234, 249, 1 + 0.018 * breath, 1 + 0.1 * sin(t * 2) + 0.13 * curl),
  );
}
