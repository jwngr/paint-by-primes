import { Eye } from "./Eye";
import {
  bell,
  pivot,
  pulse,
  place,
  smooth,
  type Parts,
  type Variation,
  type Motion,
} from "./motion";
const { sin, PI } = Math;

export function Elephant() {
  return (
    <>
      <path fill="#ceb796" d="M129 297Q64 347 2 292Q28 375 123 367Z" />
      <path
        fill="#7397b5"
        d="M62 219Q62 90 192 90H254Q325 90 325 170Q325 270 284 270H202V327C360 270 492 348 492 497C492 615 393 680 260 680V552C310 552 346 522 346 483C342 417 260 407 180 436Q62 454 62 365Z"
      />
      <circle cx="260" cy="616" r="64" fill="#7397b5" />
      <g data-part="trunk">
        <path
          fill="#7397b5"
          d="M51 488C28 613 130 680 261 680V552Q171 552 171 520Z"
        />
        <ellipse
          cx="111"
          cy="504"
          rx="63"
          ry="32"
          fill="#b6d5e6"
          transform="rotate(17 111 504)"
        />
        {[0, 1].map((i) => (
          <g key={i} transform={i ? "translate(133 511)" : "translate(87 497)"}>
            <circle fill="#335572" r="11" />
            <g data-part={"spray" + i} opacity="0" fill="#31afe1">
              <path
                data-part={"jet" + i}
                fill="none"
                stroke="#31afe1"
                stroke-width="15"
                stroke-linecap="round"
              />
              <circle data-part={"bead" + i} r="14" />
              <circle data-part={"mist" + i} r="8" />
              {[0, 1, 2, 3].map((k) => (
                <path
                  key={k}
                  data-part={`splash${i}-${k}`}
                  d="M0 -16C-16 2 -9 12 0 12C9 12 16 2 0 -16"
                />
              ))}
            </g>
          </g>
        ))}
      </g>
      <path
        fill="#fffaf0"
        d="M127 314C151 291 183 313 166 350Q112 436 9 365Q94 385 127 314"
      />
      <g data-part="ear">
        <path
          fill="#7397b5"
          d="M244 134C343 7 538 56 502 213C466 363 314 342 268 273Q233 207 244 134Z"
        />
        <path
          data-part="inner"
          fill="#a5c7df"
          d="M303 156C358 85 481 109 443 219Q392 330 320 257Q284 217 303 156"
        />
      </g>
      <Eye at="152 213" />
    </>
  );
}

function spurt(parts: Parts, v: Variation, age: number) {
  v.jets.forEach((jet, i) => {
    const u = age / jet.duration;
    const visible = u > 0 && u < 1.32;
    parts["spray" + i].setAttribute("opacity", visible ? "1" : "0");
    if (!visible) return;
    if (v.pair) place(parts["spray" + i], 0, 0, v.pair.size, v.pair.angle);
    const point = (t: number) => [
      -jet.span * t,
      -jet.height * (2 * t - t * t) + 40 * t ** 3,
    ];
    const head = smooth(u * 2.25);
    const tail = smooth((u - 0.34) * 2.25);
    const path = parts["jet" + i];
    const points = Array.from({ length: 14 }, (_, j) =>
      point(tail + ((head - tail) * j) / 13),
    );
    path.setAttribute("d", "M" + points.map((p) => p.join(" ")).join("L"));
    path.setAttribute(
      "stroke-width",
      String(18 * (1 - smooth((u - 0.32) * 2.2))),
    );
    const [x, y] = point(head);
    const size = smooth(u * 8) * (1 - smooth((u - 0.4) * 3));
    place(parts["bead" + i], x, y, size);
    place(parts["mist" + i], x + 20 * u, y - 27 * u, size);
    jet.beads.forEach((b, k) => {
      const t = Math.max(0, Math.min(1, (u - b.delay) * b.speed * 1.6));
      const [bx, by] = point(smooth(b.delay * 2.25));
      place(
        parts[`splash${i}-${k}`],
        bx + (b.x - 30) * t,
        by + (b.y - 95) * t + 161 * t * t,
        b.scale * sin(t * PI),
        -54 - 144 * t,
      );
    });
  });
}

export function animate({
  parts,
  pose,
  body,
  age,
  x,
  breath,
  wiggle,
  variant,
}: Motion) {
  const spray = bell(age / 1.15);
  pose("ear", pivot(277, 204, 5 * breath + wiggle * 24 + 8 * x));
  const angle = (3 * breath + 4 * x) * (1 - spray) - 12 * spray;
  pose("trunk", pivot(260, 616, angle));
  body.tilt = 0;
  body.stretch = 0;
  body.sway += 27 * spray;
  pose(
    "inner",
    pulse(360, 208, 1 + 0.045 * breath + wiggle * 0.09, 1 + 0.02 * breath),
  );
  spurt(parts, variant, age);
}
