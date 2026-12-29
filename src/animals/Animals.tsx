import { useState } from "react";
import { animal, names } from "./art";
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
  const [selected, select] = useState(9);
  const [step, go] = useState(0);
  const name = names[selected];
  const { digits, colors, prime } = samples[selected];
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
    digits: step === 3 ? prime : digits,
  };
  return (
    <>
      <section className={ui.wrap + " " + styles.hero}>
        <h1>
          What does a <em>prime number</em> look like?
        </h1>
        <p>Each of these animals is a single, 1,452-digit prime number.</p>
        <div className={styles.animals} aria-label="Choose an animal">
          {names.map((title, i) => (
            <a
              key={i}
              href="#story"
              aria-current={i === selected}
              aria-label={i + ", " + title}
              onClick={() => {
                select(i);
                go(0);
              }}
              dangerouslySetInnerHTML={{ __html: animal(i) }}
            />
          ))}
        </div>
        <a className={styles.hint} href="#story">
          Pick an animal to see how <span>↓</span>
        </a>
      </section>
      <section className={ui.wrap + " " + styles.story} id="story">
        {step === 0 ? (
          <div
            key={selected}
            className={styles.scene}
            dangerouslySetInnerHTML={{ __html: animal(selected) }}
          />
        ) : (
          <div key={step} className={styles.scene}>
            <Viewer
              painting={painting}
              title={name}
              compact
              letters={step >= 2}
              draft={step !== 3}
              highlights={step === 3 ? changes : undefined}
            />
          </div>
        )}
        <div className={styles.lesson}>
          <small>How it works</small>
          <h2>{titles[step]}</h2>
          <div className={styles.explanation} aria-live="polite">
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
                <div className={styles.key}>
                  {colors.map((color, i) => (
                    <b key={i} style={{ background: color, color: ink(color) }}>
                      {i}
                    </b>
                  ))}
                </div>
                Read left to right, one row after another. That’s one enormous
                number.{" "}
                {selected === 9 &&
                  "Its digits add up to 2,712, so it’s divisible by 3."}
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
                <div className={styles.ending}>
                  …{digits.slice(start)} → …
                  {Array.from(prime.slice(start), (d, i) =>
                    digits[start + i] === d ? d : <mark key={i}>{d}</mark>,
                  )}
                </div>
              </>
            )}
          </div>
          <div className={styles.steps}>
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
          <div className={styles.actions}>
            <button
              className={styles.prev}
              disabled={!step}
              aria-label="Previous step"
              onClick={() => go(step - 1)}
            >
              ←
            </button>
            <button
              className={ui.button}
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
