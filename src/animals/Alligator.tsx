import { Eye } from "./Eye";
import { smooth, type Motion } from "./motion";

export function Alligator() {
  return (
    <>
      <path
        data-part="back"
        fill="#408400"
        d="M322 196L486 253L218 638C150 742 30 644 93 554Z"
      />
      <g data-part="spots" fill="#245808">
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={339 - 54 * i} cy={376 + 80 * i} r={26 - i * 3} />
        ))}
      </g>
      <g data-part="face">
        <path
          data-part="chin"
          fill="#539713"
          d="M10 207H407L360 280H96Q10 280 10 207"
        />
        <path
          data-part="snout"
          fill="#408400"
          d="M8 216Q-2 116 98 116H270C298 47 340 48 356 115C371 42 425 52 451 118Q522 143 486 253L360 216Z"
        />
        <path
          data-part="teeth"
          fill="#fff5c6"
          d="M32 215H316L281 262L245 215L210 262L174 215L139 262L103 215L68 262Z"
        />
        <path
          data-part="nose"
          fill="#245808"
          d="M51 162q16 -22 32 -6q-10 15 -32 6"
        />
        <Eye at="322 122" up />
        <Eye at="405 122" up />
      </g>
    </>
  );
}

export function animate({
  parts,
  changed,
  age,
  x,
  y,
  gesture,
  attention,
  breath,
  variant,
}: Motion) {
  const reach = variant.reach;
  // The snout draws back before the bite. The chin closes faster than the
  // head moves, and the same impulse passes down the spine a little later.
  const pull = smooth((age - 0.04) / 0.38) * (1 - smooth((age - 0.44) / 0.16));
  const strike =
    smooth((age - 0.438) / 0.14) * (1 - smooth((age - 0.59) / 0.38));
  const rebound =
    smooth((age - 0.59) / 0.14) * (1 - smooth((age - 0.73) / 0.4));
  const recovery = smooth((age - 0.7) / 0.46);
  const idle = 1 - smooth(age / 0.12) + recovery;
  const gape = pull * (0.8 + 0.17 * reach);
  const headX = 32 * pull - 52 * strike + 12 * rebound + 10 * x;
  const headY = -34 * pull + 14 * strike - 9 * rebound + 10 * y + 4 * breath;
  const bend = (lag: number) =>
    32 * smooth((age - lag) / 0.36) * (1 - smooth((age - 0.45 - lag) / 0.18)) -
    53 *
      smooth((age - 0.43 - lag) / 0.17) *
      (1 - smooth((age - 0.61 - lag) / 0.41));
  const curve = bend(0.12);
  parts.face.setAttribute("transform", `translate(${headX} ${headY})`);
  parts.back.setAttribute(
    "d",
    `M${322 + headX} ${196 + headY}L${486 + headX} ${253 + headY}
    Q${339 + curve} 448 218 638C150 742 30 644 93 554Q${208 + curve} 375 ${322 + headX} ${196 + headY}`,
  );
  // One rigid group follows the middle of the back.
  parts.spots.setAttribute(
    "transform",
    `translate(${0.24 * headX + 0.5 * curve} ${0.24 * headY})`,
  );

  // Follow the pointer with a small sniff. On click both lips change
  // curvature, with the upper teeth riding along the snout's lower edge.
  const sniff = idle * (attention * (0.6 - 0.4 * y) + 0.43 * gesture);
  const resting = sniff === 0 && gape === 0 && strike === 0;
  if (!changed("resting", resting) && resting) return;
  const flare = sniff * (0.24 + 0.15 * breath);
  const noseX = 8 + 14 * gape - 10 * sniff;
  const rise = 103 * gape + 24 * sniff - 9 * strike;
  const lip = (u: number) => 216 - rise * (1 - u) * (1 - u * 0.56);
  const along = (u: number) => noseX + (360 - noseX) * u;
  parts.snout.setAttribute(
    "d",
    `M${noseX} ${lip(0)}
    Q${noseX - 5} ${116 - rise} ${noseX + 93} ${116 - rise * 0.63}
    Q196 ${116 - rise * 0.18} 270 116C298 47 340 48 356 115C371 42 425 52 451 118
    Q522 143 486 253L360 216Q${along(0.5)} ${216 - rise * 0.22} ${noseX} ${lip(0)}Z`,
  );
  parts.nose.setAttribute(
    "transform",
    `translate(${noseX - 8 + 67} ${157 - rise * 0.79}) scale(${1 + flare} ${1 + flare}) translate(-67 -157)`,
  );
  let teeth = "";
  for (let i = 0; i < 4; i++) {
    const start = 0.065 + i * 0.2;
    const end = start + 0.2;
    teeth += `M${along(start)} ${lip(start) - 2}L${along(end)} ${lip(end) - 2}L${along(start + 0.1) - 14 * gape} ${lip(start + 0.1) + 46}Z`;
  }
  parts.teeth.setAttribute("d", teeth);
  const drop = 172 * gape - 24 * sniff;
  const jawX = 10 + 57 * gape - 9 * sniff;
  parts.chin.setAttribute(
    "d",
    `M${jawX} ${206 + drop}
    Q${177 + 51 * gape} ${205 + drop * 0.59} 402 203L364 276
    Q${195 + 47 * gape} ${284 + drop * 0.63} ${jawX + 68} ${280 + drop * 0.9}
    Q${jawX - 12} ${277 + drop * 0.89} ${jawX} ${206 + drop}Z`,
  );
}
