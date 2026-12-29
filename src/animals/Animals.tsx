import { useCallback, useRef, useState } from "preact/hooks";
import { Poster, order } from "./Poster";
import { Animal, animals } from "./Animal";
import { samples } from "./numbers";
import { Exhibit } from "./Exhibit";
import ui from "../App.module.css";
import styles from "./Animals.module.css";

export function Animals() {
  const picker = useRef<HTMLDivElement>(null);
  const [selected, select] = useState(order[0]);
  const [step, go] = useState(0);
  const choose = useCallback((digit: number) => {
    select(digit);
    go(0);
  }, []);
  const { digits, colors, prime } = samples[selected];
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
      <Exhibit
        key={selected}
        digit={selected}
        painting={painting}
        step={step}
        go={go}
      />
    </>
  );
}
