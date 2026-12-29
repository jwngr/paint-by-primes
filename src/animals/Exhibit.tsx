import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { savePNG, type Painting } from "../painting/render";
import { Animal, animals } from "./Animal";
import { AnimalGrid, withBackground, yellow } from "./AnimalGrid";
import styles from "./Exhibit.module.css";

const steps = ["Picture", "Pixels", "Digits", "Prime"];
const actions = ["Pixelate", "Add digits", "Make prime", "Start again"];

interface Props {
  digit: number;
  painting: Painting;
  step: number;
  go: (step: number) => void;
}

// Release the outgoing canvas or animated SVG as soon as the wipe finishes.
function PreviousFrame({ children }: { children: ComponentChildren }) {
  const [visible, setVisible] = useState(
    () => matchMedia("(prefers-reduced-motion: no-preference)").matches,
  );
  return visible ? (
    <div
      class={styles.under}
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setVisible(false);
      }}
    >
      {children}
    </div>
  ) : null;
}

function Counter({ before, after }: { before: string; after: string }) {
  return (
    <div class={styles.counter} aria-hidden="true">
      {Array.from(after, (d, i) => {
        const changed = d !== before[i];
        return (
          <span key={i} class={changed ? styles.flip : undefined}>
            <i>
              {changed && (
                <>
                  <b>{before[i]}</b>
                  <b>{(Number(d) + 8) % 10}</b>
                  <b>{(Number(d) + 9) % 10}</b>
                </>
              )}
              <b>{d}</b>
            </i>
          </span>
        );
      })}
    </div>
  );
}

function PrimeDetails({
  painting,
  name,
}: {
  painting: Painting;
  name: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        class={styles.read}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        Read number
      </button>
      <dialog
        ref={dialog}
        class={styles.details}
        aria-labelledby="animal-prime-title"
      >
        <h3 id="animal-prime-title">{name} · 1,452 digits</h3>
        <textarea
          aria-label="Full prime number"
          readOnly
          value={painting.digits}
          onFocus={(e) => e.currentTarget.select()}
        />
        <div class={styles.moves}>
          <button
            onClick={() => savePNG(withBackground(painting, yellow), name)}
          >
            Save PNG
          </button>
          <button onClick={() => dialog.current?.close()}>Close</button>
        </div>
      </dialog>
    </>
  );
}

export function Exhibit({ digit, painting, step, go }: Props) {
  const [playing, play] = useState(false);
  const { palette, pixels, digits } = painting;
  const name = animals[digit].name.toLowerCase();
  const prime = step === 3;
  const draft = { ...painting, digits: pixels };
  const changes = Array.from(digits, (d, i) =>
    pixels[i] === d ? -1 : i,
  ).filter((i) => i >= 0);
  // Show one unchanged digit before the edits for context.
  const start = Math.max(0, changes[0] - 1);
  const before = pixels.slice(start);
  const after = digits.slice(start);
  // The owl and elephant have a secondary color before their body color.
  const accent = palette[digit === 0 || digit === 5 ? 3 : 2];
  const slides = [
    {
      title: "How is this a prime?",
      body: "It starts with a picture.",
    },
    {
      title: "Pictures are grids",
      body: `Each of these 1,452 squares has one of ${palette.length} colors.`,
    },
    {
      title: "Give every color a digit",
      body: "Read the rows from left to right, top to bottom. That’s one 1,452-digit number.",
    },
    {
      title: `Tweak ${changes.length} ${changes.length === 1 ? "digit" : "digits"} to make a prime`,
      body: "Its only factors are 1 and itself.",
    },
  ];
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (step === 2) play(false);
      go(step + 1);
    }, 3200);
    return () => clearTimeout(timer);
  }, [playing, step, go]);

  function choose(i: number) {
    play(false);
    go(i);
  }

  const animal = <Animal digit={digit} />;
  return (
    <section
      class={styles.exhibit}
      aria-label="How it works"
      data-prime={prime}
      style={{
        "--accent": accent,
        "--progress": step / (steps.length - 1),
        "--yellow": yellow,
      }}
    >
      {/* Keep the digit canvas mounted through the zoom. Only the edits change. */}
      <div key={Math.min(step, 2)} class={styles.screen}>
        {step === 0 ? (
          <button class={styles.art} aria-label={"Prod the " + name}>
            {animal}
          </button>
        ) : (
          <div class={styles.art}>
            {!prime && (
              <PreviousFrame>
                {step === 1 ? (
                  animal
                ) : (
                  <AnimalGrid painting={draft} letters={false} />
                )}
              </PreviousFrame>
            )}
            <div class={styles.over}>
              <AnimalGrid
                painting={draft}
                letters={step >= 2}
                label={name + " · " + steps[step]}
              />
            </div>
            {prime && (
              <div class={styles.edits} aria-hidden="true">
                {changes.map((i) => (
                  <mark
                    key={i}
                    style={{
                      gridColumn: (i % painting.width) + 1,
                      gridRow: Math.floor(i / painting.width) + 1,
                    }}
                  >
                    {digits[i]}
                  </mark>
                ))}
              </div>
            )}
          </div>
        )}
        {prime && <Counter before={before} after={after} />}
      </div>
      <div class={styles.caption} aria-live="polite">
        {slides.map(({ title, body }, i) => (
          <div key={title} aria-hidden={step !== i}>
            <h2>{title}</h2>
            {i === 3 && (
              <div class={styles.tail}>
                …{before} → …
                {Array.from(after, (d, j) =>
                  before[j] === d ? d : <mark key={j}>{d}</mark>,
                )}
              </div>
            )}
            <p>{body}</p>
            {i === 3 && (
              <PrimeDetails painting={painting} name={animals[digit].name} />
            )}
          </div>
        ))}
      </div>
      <div class={styles.dock}>
        <div class={styles.tabs}>
          {steps.map((s, i) => (
            <button key={s} aria-pressed={step === i} onClick={() => choose(i)}>
              {s}
            </button>
          ))}
        </div>
        <div class={styles.moves}>
          <button
            class={styles.round}
            aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
            onClick={() => {
              if (prime) go(0);
              play(!playing);
            }}
          >
            {playing ? "Ⅱ" : "▶"}
          </button>
          <button
            class={styles.round}
            aria-label="Previous step"
            disabled={!step}
            onClick={() => choose(step - 1)}
          >
            ←
          </button>
          <button
            class={styles.next}
            onClick={() => choose((step + 1) % steps.length)}
          >
            {actions[step]} <span>{prime ? "↻" : "→"}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
