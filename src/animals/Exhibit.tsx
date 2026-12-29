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
      title: "Meet the " + name,
      body: `See the ${digit}? Let’s turn this whole picture into one enormous number.`,
    },
    {
      title: "Break it into pixels",
      body: `33 across, 44 down. That’s 1,452 squares in just ${palette.length} colors.`,
    },
    {
      title: "A digit for every color",
      body: "Read each row from left to right. Together they form one 1,452-digit number.",
    },
    {
      title: "It’s prime!",
      body: `Just ${changes.length} digits changed. Same picture.`,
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
      <div key={step} class={styles.screen}>
        {step === 0 ? (
          <button class={styles.art} aria-label={"Prod the " + name}>
            {animal}
          </button>
        ) : (
          <div class={styles.art}>
            <PreviousFrame>
              {step === 1 ? (
                animal
              ) : (
                <AnimalGrid painting={draft} letters={prime} />
              )}
            </PreviousFrame>
            <div class={styles.over}>
              <AnimalGrid
                painting={prime ? painting : draft}
                background={prime ? yellow : undefined}
                letters={step >= 2}
                label={name + " · " + steps[step]}
                highlights={prime ? changes : undefined}
              />
            </div>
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
