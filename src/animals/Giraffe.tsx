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
const { sin } = Math;

export function Giraffe() {
  return (
    <>
      <path
        fill="#f5aa16"
        d="M113 560H427C512 560 512 675 427 675H113C28 675 28 560 113 560Z"
      />
      <g data-part="neck">
        {
          <rect
            data-part="extension"
            fill="#f5aa16"
            x="205"
            y="490"
            width="150"
            height="124"
          />
        }
        <path
          fill="#db7921"
          d="M318 151Q421 222 350 246Q441 303 350 339Q429 393 350 439Q419 493 349 548L307 555Z"
        />
        <path fill="#f5aa16" d="M205 182A75 75 0 0 1 355 182V641H205Z" />
        <path
          fill="#bb5b20"
          d="M334 277C284 254 253 327 311 344Q350 349 342 295Q341 281 334 277M205 394C291 376 287 480 205 472M342 492C301 463 272 531 321 538Q350 541 342 492"
        />
      </g>
      <g data-part="head">
        <g data-part="horns" fill="#ad5621">
          <path
            d="M219 55L242 137M329 53L307 136"
            stroke="#ad5621"
            stroke-width="25"
          />
          <circle cx="219" cy="55" r="26" />
          <circle cx="329" cy="53" r="26" />
        </g>
        <g data-part="ear">
          <path
            fill="#f5aa16"
            d="M298 141Q343 76 444 83Q480 84 453 128Q410 199 312 170Z"
          />
          <path fill="#df7924" d="M341 148Q368 112 430 109Q401 155 341 148" />
        </g>
        <path
          fill="#f5aa16"
          d="M101 216L194 129C250 64 363 85 356 176Q355 240 210 286L144 315Z"
        />
        <g data-part="snout">
          <g transform="translate(67 310)">
            <g data-part="tongue" opacity="0">
              <path
                d="M17 -10 C-25 17 -76 25 -93 -12"
                fill="none"
                stroke="#943fb1"
                stroke-width="27"
                stroke-linecap="round"
              />
              <path
                d="M-48 9 Q-76 10 -86 -8"
                fill="none"
                stroke="#b46ccd"
                stroke-width="7"
                stroke-linecap="round"
              />
            </g>
          </g>
          <path
            fill="#ffcf78"
            d="M58 232C127 174 171 215 188 292C90 397 -22 313 58 232Z"
          />
          <ellipse
            data-part="nostril"
            cx="82"
            cy="265"
            rx="12"
            ry="15"
            fill="#854519"
          />
        </g>
        <Eye at="220 185" />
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
  drift,
  breath,
  wiggle,
  leap,
  variant,
}: Motion) {
  body.lift = 0;
  body.tilt = 0;
  body.stretch = 0;
  body.sway = 0;

  // The neck slides behind the base. The head tips independently to browse.
  const browse =
    smooth((age - 0.09) / 0.41) * (1 - smooth((age - 1.02) / 0.54));
  const nip = bell((age - 0.79) / 0.34);
  const rise =
    attention * 70 +
    gesture * 6 +
    breath * 3 +
    browse * (variant.reach * 73 - 21 - 19 * attention) -
    bell(age / 0.26) * 9;
  const lean = (x * 7 + drift * 1.6) * (1 - browse * 0.85) - browse * 2;
  const pitch =
    (breath * 2 - y * 9) * (1 - browse) +
    browse * (39 + variant.reach * 13) -
    nip * 6;
  const neck = pivot(280, 560, lean) + move(0, -rise);
  pose("neck", neck);
  pose("extension", move(0, rise));
  pose("head", neck + pivot(280, 180, pitch));
  pose("horns", pivot(275, 120, breath * 2 + wiggle * 7));
  const extend = smooth((age - 0.36) / 0.24);
  const pull = 1 - smooth((age - 0.81) / 0.24);
  const tongue = extend * pull;

  if (changed("tongue", tongue)) {
    pose("tongue", `scale(${tongue})`);
    opacity(parts.tongue, Number(tongue > 0));
  }
  const sniff = sin(3 * t) * (1 + attention + gesture);
  pose(
    "ear",
    pivot(
      329,
      146,
      4 * breath + gesture * 13 * sin(t * 6) + wiggle * 29 - 10 * attention,
    ),
  );
  pose(
    "snout",
    pivot(156, 266, breath * 3 + sniff * 1.6 + leap * 8) +
      move(-3 * attention, 0),
  );
  pose("nostril", pulse(82, 265, 1 + sniff * 0.13, 1 - sniff * 0.08));
}
