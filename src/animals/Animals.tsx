import { useCallback, useRef, useState } from "preact/hooks";
import { Poster, order } from "./Poster";
import { Animal, animals } from "./Animal";
import { samples } from "./numbers";
import { ink } from "../painting/render";
import { Viewer } from "../painting/Viewer";
import ui from "../App.module.css";
import styles from "./Animals.module.css";

const steps = ["Picture", "Pixels", "Digits", "Prime"];
const actions = [
  "Pixelate it →",
  "Show digits →",
  "Find a prime →",
  "Start again ↺",
];

export function Animals() {
  const picker = useRef<HTMLDivElement>(null);
  const [selected, select] = useState(order[0]);
  const [step, go] = useState(0);
  const choose = useCallback((digit: number) => {
    select(digit);
    go(0);
  }, []);
  const { name } = animals[selected];
  const { digits, colors, prime } = samples[selected];
  const digitSum = [...digits].reduce((sum, d) => sum + Number(d), 0);
  const changes = Array.from(prime, (d, i) =>
    d !== digits[i] ? i : -1,
  ).filter((i) => i >= 0);
  const start = changes[0];
  const span = digits.length - start;
  const titles = [
    `Meet the ${name.toLowerCase()}.`,
    "Break it into squares.",
    "Give each color a digit.",
    "Make it prime.",
  ];
  const painting = {
    width: 33,
    height: 44,
    pixels: digits,
    palette: colors,
    digits: prime,
  };
  return (
    <>
      <Poster digit={selected} select={choose} painting={painting} />
      <div class={ui.wrap + " " + styles.picker}>
        <nav>
          <a href="#story">How it works ↓</a>
          <a href="#gallery">Gallery ↓</a>
          <a href="#inspiration">Inspiration ↓</a>
        </nav>
        <div id="story" ref={picker}>
          <h2 id="picker-title">Select an animal</h2>
          <div
            id="animal-picker"
            class={styles.animals}
            role="group"
            aria-labelledby="picker-title"
          >
            {animals.map(({ name: title }, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={i === selected}
                aria-label={i + ", " + title}
                onClick={() => {
                  choose(i);
                  picker.current?.scrollIntoView({ block: "start" });
                }}
              >
                <Animal digit={i} />
              </button>
            ))}
          </div>
        </div>
      </div>
      <section class={ui.wrap + " " + styles.story}>
        {step === 0 ? (
          <button
            key={selected}
            class={styles.scene}
            aria-label={"Prod the " + name.toLowerCase()}
          >
            <Animal digit={selected} />
          </button>
        ) : (
          <div key={step} class={styles.scene}>
            <Viewer
              painting={step === 3 ? painting : { ...painting, digits }}
              title={name}
              compact
              letters={step >= 2}
              draft={step !== 3}
              highlights={step === 3 ? changes : undefined}
            />
          </div>
        )}
        <div class={styles.lesson}>
          <small>How it works</small>
          <h2>{titles[step]}</h2>
          <div class={styles.explanation} aria-live="polite">
            {step === 0 && (
              <>
                You can see the digit {selected}. The number hidden in this
                picture is much, much longer. Let’s build it together.
              </>
            )}
            {step === 1 && (
              <>
                Shrink the picture to 33 squares across and 44 down. Each of the
                1,452 squares gets one of {colors.length} colors.
              </>
            )}
            {step === 2 && (
              <>
                <div class={styles.key}>
                  {colors.map((color, i) => (
                    <b key={i} style={{ background: color, color: ink(color) }}>
                      {i}
                    </b>
                  ))}
                </div>
                Read left to right, one row after another. That’s one enormous
                number.{" "}
                {digitSum % 3 === 0 &&
                  `Its digits add up to ${digitSum.toLocaleString("en-US")}, so it’s divisible by 3.`}
              </>
            )}
            {step === 3 && (
              <>
                A prime has only two positive divisors, 1 and itself. We tried
                nearby numbers until one passed our prime tests. We changed{" "}
                {changes.length === span
                  ? "just the last " + span
                  : changes.length + " of the last " + span}{" "}
                digits and kept the colors in place.
                <div class={styles.ending}>
                  …{digits.slice(start)} → …
                  {Array.from(prime.slice(start), (d, i) =>
                    digits[start + i] === d ? d : <mark key={i}>{d}</mark>,
                  )}
                </div>
              </>
            )}
          </div>
          <div class={styles.steps}>
            {steps.map((label, i) => (
              <button
                key={label}
                aria-pressed={i === step}
                onClick={() => go(i)}
              >
                {label}
              </button>
            ))}
          </div>
          <div class={styles.actions}>
            <button
              class={styles.prev}
              disabled={!step}
              aria-label="Previous step"
              onClick={() => go(step - 1)}
            >
              ←
            </button>
            <button
              class={ui.button}
              onClick={() => go((step + 1) % steps.length)}
            >
              {actions[step]}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
