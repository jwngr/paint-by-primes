import { Eye } from "./Eye";
import { pivot, pulse, type Motion } from "./motion";

export function Snail() {
  return (
    <>
      <path
        fill="none"
        stroke="#059588"
        stroke-width="132"
        stroke-linecap="round"
        d="M348 137Q101 204 113 470C130 670 393 667 435 524"
      />
      <path fill="#059588" d="M310 559Q443 589 517 643Q542 677 444 677H263Z" />
      <g data-part="stalks">
        <path
          stroke="#059588"
          stroke-width="24"
          d="M287 128L270 60M361 127L412 68"
        />
        <g fill="#059588">
          <circle cx="268" cy="66" r="45" />
          <circle cx="414" cy="70" r="45" />
        </g>
        <Eye at="268 66" />
        <Eye at="414 70" />
      </g>
      <g data-part="shell">
        <circle fill="#37ba91" cx="301" cy="470" r="195" />
        <path
          fill="none"
          data-part="spiral"
          stroke="#006863"
          stroke-width="43"
          stroke-linecap="round"
          d="M300 469C339 428 396 514 318 545C201 589 163 414 267 374C415 316 501 501 395 591"
        />
      </g>
    </>
  );
}

export function animate({
  pose,
  body,
  x,
  attention,
  drift,
  breath,
  wiggle,
  leap,
  variant,
}: Motion) {
  body.lift = 3 * attention + leap * 4;
  body.sway = drift * 13 + x * 6;
  body.tilt = 1.35 * drift + 0.8 * x;
  body.stretch = 0.021 * breath + 0.008 * attention - 0.18 * leap;
  pose(
    "stalks",
    pivot(348, 145, 7 * x + drift * 5 + wiggle * 14 * variant.twist),
  );
  pose("shell", pivot(301, 470, drift * 9 + leap * 63 * variant.twist));
  pose(
    "spiral",
    pulse(300, 470, 1 + breath * 0.026 + 0.08 * leap * variant.twist),
  );
}
