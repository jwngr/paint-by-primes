import { Eye } from "./Eye";
import { smooth, move, pivot, pulse, type Motion } from "./motion";
const { sin, PI } = Math;

export function Seahorse() {
  return (
    <>
      <g fill="#448ed5">
        <path data-part="ear0" d="M201 156L163 33Q280 20 327 135Z" />
        <path data-part="ear1" d="M282 145Q362 13 415 73L390 171Z" />
      </g>
      <path
        data-part="fin"
        fill="#2d70af"
        d="M380 269Q563 269 478 356Q568 432 448 449L367 440Z"
      />
      <path
        fill="#448ed5"
        fill-rule="evenodd"
        data-part="spine"
        d={
          "M196 111Q296 68 399 137" +
          "C528 228 461 465 388 564C283 732 77 720 63 583C52 455 235 441 235 547Q232 612 182 577Q154 549 141 578C159 650 313 558 312 394Q220 435 141 366L67 391Q12 389 22 318Q19 282 94 265Q93 156 196 111M280 210C193 210 193 322 280 322C367 322 367 210 280 210"
        }
      />
      <Eye at="158 212" />
      <g fill="none" stroke="#d6efff" stroke-width="13" stroke-linecap="round">
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            data-part={"gill" + i}
            d={
              [
                "M380 356q26 14 59 8",
                "M369 405q24 15 56 11",
                "M361 455q17 12 41 11",
              ][i]
            }
          />
        ))}
      </g>
      <g fill="none" stroke="#62b6e6" stroke-width="9">
        {[18, 11, 25, 14, 20].map((r, i) => (
          <circle key={i} data-part={"bubble" + i} r={r} opacity="0" />
        ))}
      </g>
    </>
  );
}

export function animate({
  parts,
  pose,
  body,
  age,
  t,
  attention,
  drift,
  breath,
  leap,
  variant,
}: Motion) {
  body.lift += 30 + breath * 25 + leap * 93;
  body.tilt += drift * 4 - 5 * leap;
  const flutter = sin(t * 5) * (7 + attention * 9 + leap * 14);
  pose("fin", pivot(394, 352, flutter));
  pose("ear0", pivot(242, 121, flutter * 0.73));
  pose("ear1", pivot(368, 122, flutter * 0.62));
  const tail = breath * 10 + sin(t * 1.6) * 8 + leap * 35;
  parts.spine.setAttribute(
    "d",
    `M196 111Q296 68 399 137C528 228 461 465 388 564C283 ${732 - tail * 0.32} ${77 - tail * 0.4} ${720 - tail * 0.56} ${63 - tail * 0.3} ${583 - tail}C${52 - tail * 0.25} ${455 - tail} 235 ${441 - tail} 235 ${547 - tail}C235 ${604 - tail} 178 ${604 - tail} 167 ${571 - tail}Q139 ${548 - tail} 141 ${578 - tail}C159 ${650 - tail} 313 558 312 394Q220 435 141 366L67 391Q12 389 22 318Q19 282 94 265Q93 156 196 111M280 210C193 210 193 322 280 322C367 322 367 210 280 210`,
  );
  for (let i = 0; i < 3; i++) {
    const opening = 0.77 + 0.23 * sin(t * 1.8 - i * 0.55);
    pose(
      "gill" + i,
      pulse([380, 369, 361][i], [356, 405, 455][i], opening, opening),
    );
  }
  variant.bubbles.forEach((flight, i) => {
    const bubble = parts["bubble" + i];
    const progress = (age - flight.delay) / flight.duration;
    if (progress <= 0 || progress >= 1) {
      if (bubble.getAttribute("opacity") !== "0")
        bubble.setAttribute("opacity", "0");
      return;
    }
    const start = 332;
    bubble.setAttribute(
      "transform",
      move(
        12 -
          32 * sin(progress * PI) +
          flight.offset * progress +
          sin(progress * 8 + flight.phase) * 20 * sin(progress * PI),
        start - 340 * progress,
      ) + `scale(${0.4 + 0.7 * smooth(progress * 3)})`,
    );
    bubble.setAttribute("opacity", String(sin(PI * progress)));
  });
}
