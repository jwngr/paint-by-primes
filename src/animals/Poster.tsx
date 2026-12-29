import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { AnimalGrid, yellow } from "./AnimalGrid";
import type { Painting } from "../painting/render";
import { Animal, animals } from "./Animal";
import styles from "./Poster.module.css";

// Start with the cat and seahorse, then visit every other digit once.
export const order = [3, 9, 1, 6, 4, 0, 7, 2, 8, 5];

function Header() {
  const [pets] = useState(() => {
    const pool = [...order];
    return Array.from(
      { length: 4 },
      () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
    );
  });
  const pet = (digit: number) => (
    <button
      aria-label={"Prod the " + animals[digit].name.toLowerCase()}
      class={styles.pet}
    >
      <Animal digit={digit} />
    </button>
  );
  return (
    <header class={styles.header}>
      <a href="#story">How it works</a>
      <div class={styles.brand}>
        {pet(pets[0])}
        {pet(pets[1])}
        <a href="#">Paint by Primes</a>
        {pet(pets[2])}
        {pet(pets[3])}
      </div>
      <a href="#studio">Make your own ↗</a>
    </header>
  );
}

function Headline({ name, playing }: { name: string; playing: boolean }) {
  const [words, setWords] = useState({ current: name, previous: "" });
  useLayoutEffect(() => {
    setWords((old) =>
      old.current === name ? old : { current: name, previous: old.current },
    );
  }, [name]);

  function word(text: string, leaving: boolean) {
    return (
      <span class={leaving ? styles.leaving : styles.entering}>
        <span class={styles.this}>This </span>
        <span class={styles.name}>
          {Array.from(text, (letter, i) => (
            <span key={i} style={{ "--stagger": i * 20 + "ms" }}>
              {letter}
            </span>
          ))}
        </span>
      </span>
    );
  }

  return (
    <h1
      aria-live={playing ? "off" : "polite"}
      aria-label={`This ${name} is a prime`}
    >
      <span class={styles.line} key={words.current} aria-hidden="true">
        {words.previous && word(words.previous, true)}
        {word(words.current, false)}
      </span>
      <span class={styles.prime} aria-hidden="true">
        is a prime
      </span>
    </h1>
  );
}

export function Poster({
  digit,
  painting,
  select,
}: {
  digit: number;
  painting: Painting;
  select: (digit: number) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const name = animals[digit].name;
  const [revealed, reveal] = useState(false);
  const [playing, play] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const rotating = playing && !revealed;
  const [visible, setVisible] = useState(false);
  const next = (offset: number) =>
    order[(order.indexOf(digit) + offset + order.length) % order.length];

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.intersectionRatio >= 0.7);
      },
      { threshold: 0.7 },
    );
    observer.observe(ref.current!);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => play(false);
    motion.addEventListener("change", stop);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", stop);
    };
  }, []);

  useEffect(() => {
    if (!rotating || !visible) return;
    const timer = setInterval(() => {
      if (!document.hidden) select(next(1));
    }, 6000);
    return () => clearInterval(timer);
  }, [digit, rotating, visible, select]);

  function move(offset: number) {
    select(next(offset));
  }

  return (
    <section
      class={styles.poster}
      style={{ background: yellow }}
      ref={ref}
      aria-label="Animal primes"
    >
      <Header />
      <div class={styles.stage}>
        <Headline name={name} playing={rotating} />
        <div class={styles.giant}>
          {!revealed && (
            <button
              key={digit}
              class={styles.picture}
              aria-label={"Prod the " + name.toLowerCase()}
            >
              <Animal digit={digit} />
            </button>
          )}
          <button
            class={revealed ? styles.revealed : styles.burst}
            aria-label={
              revealed
                ? "Show the " + name + " illustration"
                : "See the digits of the " + name
            }
            onClick={() => {
              reveal(!revealed);
            }}
          >
            {revealed ? (
              <>
                <AnimalGrid painting={painting} background={yellow} />
                <span class={styles.back}>Back to art ↺</span>
              </>
            ) : (
              <>
                See the
                <br />
                digits!
              </>
            )}
          </button>
        </div>
        <div class={styles.controls}>
          <button aria-label="Previous animal" onClick={() => move(-1)}>
            ←
          </button>
          <button
            aria-label={rotating ? "Pause rotation" : "Play rotation"}
            onClick={() => {
              reveal(false);
              play(!rotating);
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                d={rotating ? "M4 2h3v14H4zM11 2h3v14h-3z" : "M4 2l12 7-12 7z"}
              />
            </svg>
          </button>
          <button aria-label="Next animal" onClick={() => move(1)}>
            →
          </button>
        </div>
      </div>
      <nav class={styles.links} aria-label="Explore">
        <a href="#story">How it works ↓</a>
        <a href="#gallery">Gallery ↓</a>
        <a href="#inspiration">Inspiration ↓</a>
      </nav>
    </section>
  );
}
