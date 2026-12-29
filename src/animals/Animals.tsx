import { useCallback, useRef, useState } from "preact/hooks";
import { Poster, order } from "./Poster";
import { Animal, animals } from "./Animal";
import { samples } from "./numbers";
import { ink } from "../painting/render";
import { AnimalGrid } from "./AnimalGrid";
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
  const changes = Array.from(prime, (d, i) =>
    d !== digits[i] ? i : -1,
  ).filter((i) => i >= 0);
  // Include one unchanged digit for context in the magnified ending.
  const start = Math.max(0, changes[0] - 1);
  const slides = [
    {
      title: `Meet the ${name.toLowerCase()}.`,
      body: `See the ${selected}? Let’s turn the whole picture into one huge number.`,
    },
    {
      title: "Make pixels.",
      body: `33 across × 44 down. That’s 1,452 squares in ${colors.length} colors.`,
    },
    {
      title: "Give colors digits.",
      body: (
        <>
          <div class={styles.key}>
            {colors.map((color, i) => (
              <b key={i} style={{ background: color, color: ink(color) }}>
                {i}
              </b>
            ))}
          </div>
          Read left to right, row by row. You’ve got a 1,452-digit number.
        </>
      ),
    },
    {
      title: "Make it prime.",
      body: (
        <>
          <div class={styles.ending}>
            <span>…{digits.slice(start)}</span> →{" "}
            <span>
              …
              {Array.from(prime.slice(start), (d, i) =>
                digits[start + i] === d ? d : <mark key={i}>{d}</mark>,
              )}
            </span>
          </div>
          Only {changes.length} digits changed. The only factors now are 1 and
          the number itself.
        </>
      ),
    },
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
            <div class={styles.grid}>
              <AnimalGrid
                painting={step === 3 ? painting : { ...painting, digits }}
                label={name + " · " + steps[step]}
                letters={step >= 2}
                highlights={step === 3 ? changes : undefined}
              />
              {step === 3 && (
                <span
                  class={styles.ring}
                  style={{
                    width:
                      ((digits.length - start) / painting.width) * 100 + "%",
                  }}
                />
              )}
            </div>
          </div>
        )}
        <div class={styles.lesson}>
          <div class={styles.copy} aria-live="polite">
            {slides.map(({ title, body }, i) => (
              <div key={i} aria-hidden={step !== i}>
                <h2>{title}</h2>
                {body}
              </div>
            ))}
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
