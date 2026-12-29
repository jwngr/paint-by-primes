import { Eye } from "./Eye";
import {
  opacity,
  bell,
  smooth,
  move,
  pivot,
  pulse,
  type Motion,
} from "./motion";
const { sin, PI } = Math;

export function Owl() {
  return (
    <>
      <path
        stroke="#ffab14"
        stroke-width="23"
        stroke-linecap="round"
        d="M201 645v34m40-20v26m58-26v26m40-40v34"
      />
      <path
        fill="#8259ae"
        fill-rule="evenodd"
        d="M270 54C580 54 580 669 270 669C-40 669 -40 54 270 54M270 218C116 218 116 553 270 553C424 553 424 218 270 218"
      />
      <g data-part="breast" fill="#a77ace">
        <path d="M129 254Q155 276 179 254Q154 319 129 254M361 254Q385 276 411 254Q385 319 361 254M177 554Q200 576 222 563Q205 613 177 554M318 563Q340 576 363 554Q335 613 318 563M245 581Q270 598 295 581Q270 632 245 581" />
      </g>
      {["left", "right"].map((name, i) => (
        <g key={name} data-part={name}>
          <g transform={i ? "translate(540 0) scale(-1 1)" : undefined}>
            <path
              fill="#603589"
              d={
                "M62 295Q151 337 105 505Q89 499 82 476L78 492Q59 478 55 446L48 460Q19 370 62 295"
              }
            />
            {
              <path
                data-part={"feathers" + i}
                fill="#9261bb"
                d="M57 336Q69 358 89 352Q76 397 57 336M49 383Q61 401 78 395Q70 435 49 383M82 407Q94 422 105 413Q98 456 82 407"
              />
            }
          </g>
        </g>
      ))}
      <g data-part="crown">
        {[0, 1].map((i) => (
          <path
            key={i}
            data-part={"tuft" + i}
            fill="#71469f"
            d={i ? "M358 113Q410 -50 455 140Z" : "M182 113Q130 -50 85 140Z"}
          />
        ))}
        <ellipse cx="270" cy="145" rx="202" ry="103" fill="#8259ae" />
        <g data-part="nape" fill="#71469f" opacity="0">
          <path d="M189 116Q215 167 237 124Q220 202 189 116M237 118Q270 184 303 118Q270 222 237 118M303 124Q325 167 351 116Q320 202 303 124" />
        </g>
        {[0, 1].map((i) => (
          <g key={i} data-part={"cheek" + i}>
            <circle cx={i ? 349 : 191} cy="144" r="76" fill="#c5a1dd" />
            <Eye at={i ? "349 144" : "191 144"} />
          </g>
        ))}
        <path
          data-part="beak"
          fill="#ffab14"
          d={
            "M243 176Q270 153 297 176Q302 181 278 207Q270 216 262 207Q238 181 243 176"
          }
        />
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
  time,
  x,
  y,
  attention,
  drift,
  breath,
  wiggle,
  leap,
  squash,
  turnSide,
}: Motion) {
  // Compress at the feet, stretch at takeoff, then settle after landing.
  const settle = bell((age - 0.94) / 0.42);
  body.stretch =
    0.037 * breath -
    0.047 * attention +
    0.082 * leap -
    0.142 * squash +
    0.043 * settle -
    0.03 * y;
  body.tilt += drift * 0.6 + wiggle * 3;
  body.lift = 55 * leap;
  const flap = 5 + 4 * breath + (attention + leap) * (10 + 9 * sin(time * 18));
  pose("left", pivot(72, 324, flap));
  pose("right", pivot(468, 324, -flap));
  // Project features around the vertical axis of an ellipsoid. Only
  // the near hemisphere is visible, including when looking backward.
  const yaw =
    x * (0.72 + attention * 0.52) +
    drift * 0.09 +
    2 * PI * turnSide * smooth(age / 1.28);
  const pitch = 26 * y;
  pose(
    "crown",
    move(drift * 9 + x * 9, pitch * 0.45 + (6 * sin(t - 0.8) + wiggle * 16)),
  );
  const rear = Math.max(0, -Math.cos(yaw));
  opacity(parts.nape, rear);
  pose(
    "nape",
    move(270 - 158 * sin(yaw), 145) + `scale(${rear} 1)` + move(-270, -145),
  );
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    const angle = yaw + side * 0.47;
    const depth = Math.max(0, Math.cos(angle));
    const center = 270 + 175 * sin(angle);
    pose(
      "cheek" + i,
      move(center, 144 + pitch * depth * 0.7) +
        `scale(${depth} ${0.85 + 0.15 * depth})` +
        move(-270 - side * 79, -144),
    );
    const tuft = yaw + side * 1.08;
    pose(
      "tuft" + i,
      move(270 + 149 * sin(tuft), 104 - 15 * Math.cos(tuft)) +
        `scale(${0.54 + 0.46 * Math.abs(sin(tuft))} 1)` +
        move(-270 - side * 140, -105),
    );
  }
  pose(
    "beak",
    move(270 + 195 * sin(yaw), 181 + pitch * 0.5) +
      `scale(${Math.max(0, Math.cos(yaw))} 1)` +
      move(-270, -181),
  );
  pose("breast", pulse(270, 420, 1 + 0.015 * breath, 1 + 0.027 * breath));
  for (let i = 0; i < 2; i++)
    pose("feathers" + i, move(0, sin(t * 1.4 + i) * 5 + wiggle * 7));
}
