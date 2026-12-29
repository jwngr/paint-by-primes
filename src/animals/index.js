import { animal, names } from "./art";
import { samples } from "./numbers";
import { viewer } from "../painting/viewer";
import { ink } from "../painting/render";
import "./animals.css";

export function mountAnimals() {
  const row = document.querySelector("#animals");
  const scene = document.querySelector(".scene");
  const story = document.querySelector("#story");
  const steps = ["Picture", "Pixels", "Digits", "Prime"];
  const next = story.querySelector("#next");
  const prev = story.querySelector("#prev");
  let selected = 9,
    stage = 0;
  row.innerHTML = names
    .map(
      (name, i) =>
        `<a href="#story" aria-label="${i}, ${name}">${animal(i)}</a>`,
    )
    .join("");
  const tabs = story.querySelector(".steps");
  tabs.innerHTML = steps.map((name) => `<button>${name}</button>`).join("");
  function select(i) {
    selected = i;
    stage = 0;
    Array.from(row.children).forEach((a, j) =>
      a.setAttribute("aria-current", i === j),
    );
    show();
  }
  function show() {
    const name = names[selected];
    const { digits, colors, prime } = samples[selected];
    const changes = Array.from(prime, (d, i) =>
      d !== digits[i] ? i : -1,
    ).filter((i) => i >= 0);
    const suffix = changes[0] - digits.length;
    const ending = Array.from(prime.slice(suffix), (d, i) =>
      digits.at(suffix + i) === d ? d : "<mark>" + d + "</mark>",
    ).join("");
    const key = colors
      .map(
        (color, i) =>
          `<b style="background:${color};color:${ink(color)}">${i}</b>`,
      )
      .join("");
    const titles = [
      `Meet the ${name.toLowerCase()}.`,
      "Break it into squares.",
      "Give each color a digit.",
      "Make it prime.",
    ];
    const text = [
      `You can see the digit ${selected}. The number hidden in this picture is much, much longer. Let’s build it together.`,
      "Shrink the picture to 33 squares across and 44 down. Each of the 1,452 squares gets one of " +
        colors.length +
        " colors.",
      `<div class="key">${key}</div>Read left to right, one row after another. That’s one enormous number. ${selected === 9 ? "Its digits add up to 2,712, so it’s divisible by 3." : ""}`,
      `A prime has only two positive divisors, 1 and itself. We tried nearby numbers until one passed our prime tests. We changed ${changes.length === -suffix ? "just the last " + changes.length + " digits" : changes.length + " of the last " + -suffix + " digits"} and kept the colors in place.`,
    ];
    story.querySelector("h2").textContent = titles[stage];
    story.querySelector("#explanation").innerHTML =
      text[stage] +
      (stage === 3
        ? `<div class="ending">…${digits.slice(suffix)} → …${ending}</div>`
        : "");
    Array.from(tabs.children).forEach((b, i) =>
      b.setAttribute("aria-pressed", stage === i),
    );
    prev.disabled = stage === 0;
    next.textContent = [
      "Pixelate it →",
      "Show digits →",
      "Find a prime →",
      "Start again ↺",
    ][stage];
    if (stage === 0) scene.innerHTML = animal(selected);
    else
      viewer(scene, name)(
        {
          width: 33,
          height: 44,
          pixels: digits,
          palette: colors,
          digits: stage === 3 ? prime : digits,
        },
        {
          letters: stage >= 2,
          highlights: stage === 3 ? changes : [],
          draft: stage !== 3,
          cell: 32,
        },
      );
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      scene.animate(
        [
          { opacity: 0.25, scale: ".97" },
          { opacity: 1, scale: 1 },
        ],
        { duration: 350 },
      );
  }
  Array.from(row.children).forEach((a, i) => (a.onclick = () => select(i)));
  Array.from(tabs.children).forEach(
    (b, i) =>
      (b.onclick = () => {
        stage = i;
        show();
      }),
  );
  next.onclick = () => {
    stage = (stage + 1) % steps.length;
    show();
  };
  prev.onclick = () => {
    stage--;
    show();
  };
  select(9);
}
