import { Eye } from "./Eye";
import { pivot, flap, type Motion } from "./motion";

function Wing({ far = false }: { far?: boolean }) {
  return (
    <g data-part={far ? "farWing" : "wing"}>
      <path
        fill={far ? "#d84263" : "#ff899c"}
        d="M287 421C251 333 143 349 25 414Q45 437 80 437L49 452Q77 478 118 476L91 490C176 534 307 500 287 421"
      />
      <path
        fill="none"
        stroke={far ? "#ff97ab" : "#ffded2"}
        stroke-linecap="round"
        stroke-width="13"
        d="M115 416Q175 392 227 419"
      />
    </g>
  );
}

export function Flamingo() {
  return (
    <>
      <Wing far />
      <path
        fill="#ee5673"
        d="M295 211H393V603Q463 612 455 650Q451 676 420 676H312Q266 676 279 633L295 592Z"
      />
      <path
        fill="none"
        stroke="#ee5673"
        stroke-width="99"
        stroke-linejoin="round"
        stroke-linecap="round"
        d="M333 164L75 460H461"
      />
      <Wing />
      <g data-part="head">
        <circle fill="#ee5673" cx="345" cy="151" r="105" />
        <path
          fill="#ffb3a3"
          d="M392 155C468 149 504 187 509 222L494 252L436 248Q413 229 383 220Q372 190 392 155Z"
        />
        <path
          fill="#36252e"
          d="M436 248Q462 207 509 222C512 243 509 277 500 302Q495 314 484 305Q449 278 436 248"
        />
        <Eye at="346 145" />
      </g>
    </>
  );
}

export function animate({
  parts,
  pose,
  body,
  drift,
  wiggle,
  leap,
  y,
  breath,
  age,
  t,
  gesture,
  attention,
  variant,
}: Motion) {
  body.tilt += drift * 3 + wiggle * 5;
  body.lift += 65 * leap;
  pose("head", pivot(345, 175, 9 * y + 18 * leap - 6 * breath));
  flap(parts, variant, 4, age, t, attention, gesture);
}
