import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { draw, type Painting } from "../painting/render";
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

function Digits({ painting }: { painting: Painting }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    draw(ref.current!, painting, { cell: 26 });
  }, [painting]);
  return <canvas ref={ref} />;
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
    if (!playing || !visible || revealed) return;
    const timer = setInterval(() => {
      if (!document.hidden) select(next(1));
    }, 6000);
    return () => clearInterval(timer);
  }, [digit, playing, visible, revealed, select]);

  function move(offset: number) {
    play(false);
    select(next(offset));
  }

  return (
    <section class={styles.poster} ref={ref} aria-label="Animal primes">
      <Header />
      <div class={styles.stage}>
        <h1 aria-live={playing ? "off" : "polite"}>
          This <span>{name}</span> <span>is a prime.</span>
        </h1>
        <div class={styles.giant}>
          {!revealed && (
            <button
              key={digit}
              class={styles.picture}
              aria-label={"Prod the " + name.toLowerCase()}
              onClick={() => play(false)}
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
              play(false);
              reveal(!revealed);
            }}
          >
            {revealed ? (
              <>
                <Digits painting={painting} />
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
            aria-label={playing ? "Pause rotation" : "Play rotation"}
            onClick={() => {
              reveal(false);
              play(!playing);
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
                d={playing ? "M4 2h3v14H4zM11 2h3v14h-3z" : "M4 2l12 7-12 7z"}
              />
            </svg>
          </button>
          <button aria-label="Next animal" onClick={() => move(1)}>
            →
          </button>
          <p>
            One picture. 1,452 digits.
            <br />
            One enormous prime number.
          </p>
        </div>
      </div>
      <div class={styles.ticker} aria-hidden="true">
        {painting.digits.slice(633)}
      </div>
    </section>
  );
}
