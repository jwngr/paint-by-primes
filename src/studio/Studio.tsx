import { useEffect, useMemo, useRef, useState } from "react";
import { Viewer } from "../painting/Viewer";
import { ink } from "../painting/render";
import catalog from "../gallery/catalog.json";
import type { Artwork } from "../gallery/Gallery";
import { pixelate } from "./pixels";
import type { SearchMessage } from "./protocol";
import styles from "./Studio.module.css";
import ui from "../App.module.css";

const targets = [256, 625, 1024, 1600, 2500, 3969];
const wave = catalog.find((art) => art.id === "wave")!;
export type Source = File | Artwork;

export function Studio({
  source,
  onChoose,
}: {
  source?: Source;
  onChoose: (s: Source) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const section = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [accepted, setAccepted] = useState<{
    image: HTMLImageElement;
    title: string;
    revision: number;
  }>();
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!source) return;
    let active = true;
    const next = new Image();
    const url =
      source instanceof File ? URL.createObjectURL(source) : source.src;
    next.src = url;
    setError(false);
    next
      .decode()
      .then(() => {
        if (!active) return;
        const aspect = next.naturalWidth / next.naturalHeight;
        if (!(aspect >= 0.1 && aspect <= 10)) throw Error();
        setAccepted((previous) => ({
          image: next,
          title: source instanceof File ? source.name : source.title,
          revision: (previous?.revision ?? 0) + 1,
        }));
      })
      .catch(() => {
        if (active) setError(true);
      });
    if (!(source instanceof File))
      heading.current?.focus({ preventScroll: true });
    section.current?.scrollIntoView();
    return () => {
      active = false;
      if (source instanceof File) URL.revokeObjectURL(url);
    };
  }, [source]);
  function browse() {
    file.current?.click();
  }
  return (
    <section
      id="studio"
      className={styles.studio}
      ref={section}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const f = e.dataTransfer.files[0];
        if (f) onChoose(f);
      }}
    >
      <small>Make your own</small>
      <h2 ref={heading} tabIndex={-1}>
        Paint a prime
      </h2>
      <p>Choose a picture. Everything stays in your browser.</p>
      <input
        type="file"
        hidden
        ref={file}
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onChoose(f);
          e.target.value = "";
        }}
      />
      {error && (
        <p role="alert">
          Couldn’t open that image. Choose a valid picture with an aspect ratio
          up to 10∶1.
        </p>
      )}
      {accepted ? (
        <Editor
          key={accepted.revision}
          image={accepted.image}
          title={accepted.title}
          browse={browse}
        />
      ) : (
        <div className={styles.drop}>
          <button className={ui.button} onClick={browse}>
            Choose an image
          </button>
          <p role="status">
            {source && !error ? "Loading image…" : "or drop it here"}
          </p>
          <button className={ui.link} onClick={() => onChoose(wave)}>
            Try The Great Wave
          </button>
        </div>
      )}
    </section>
  );
}

function Editor({
  image,
  title,
  browse,
}: {
  image: HTMLImageElement;
  title: string;
  browse: () => void;
}) {
  const [size, setSize] = useState(2);
  const grid = useMemo(() => pixelate(image, targets[size]), [image, size]);
  const [mapping, setMapping] = useState<number[]>();
  const order = mapping ?? defaultMapping(grid.pixels);
  const input = Array.from(grid.pixels, (i) => order[+i]).join("");
  const [search, setSearch] = useState<SearchMessage>();
  const [warning, setWarning] = useState("");
  const digits = search?.type === "result" ? search.digits : input;
  const painting = useMemo(() => ({ ...grid, digits }), [grid, digits]);
  const result = search?.type === "result";
  const busy = search?.type === "progress";
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  function reset() {
    worker.current?.terminate();
    worker.current = null;
    setSearch(undefined);
    setWarning("");
  }
  function run() {
    reset();
    if (busy || result) return;
    const failure: SearchMessage = {
      type: "error",
      message: "Search failed. Try refreshing the page.",
    };
    try {
      const job = new Worker(new URL("./search.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.current = job;
      setSearch({ type: "progress", checked: 0 });
      function receive(message: SearchMessage) {
        if (worker.current !== job) return;
        if (message.type !== "progress") {
          job.terminate();
          worker.current = null;
        }
        setWarning("");
        setSearch(message);
      }
      job.onmessage = (e: MessageEvent<SearchMessage>) => receive(e.data);
      job.onerror = job.onmessageerror = () => receive(failure);
      job.postMessage(input);
    } catch {
      reset();
      setSearch(failure);
    }
  }
  function swap(i: number, digit: number) {
    const next = order.slice();
    const j = next.indexOf(digit);
    [next[i], next[j]] = [next[j], next[i]];
    if (!next[+grid.pixels[0]]) {
      setWarning("The first digit can’t be zero.");
      return;
    }
    reset();
    setMapping(next);
  }
  return (
    <div className={styles.editor}>
      <Viewer painting={painting} title="Paint by Primes" draft={!result} />
      <div className={styles.settings}>
        <h3>{title}</h3>
        <button className={ui.link} onClick={browse}>
          Choose another image
        </button>
        <label>
          Picture size <output>{digits.length.toLocaleString()} digits</output>
          <input
            type="range"
            min={0}
            max={targets.length - 1}
            value={size}
            onChange={(e) => {
              reset();
              setSize(e.target.valueAsNumber);
              setMapping(undefined);
            }}
          />
        </label>
        <div className={styles.palette}>
          {grid.palette.map((color, i) => (
            <select
              key={i}
              aria-label={"Digit for " + color}
              style={{ backgroundColor: color, color: ink(color) }}
              value={order[i]}
              onChange={(e) => swap(i, Number(e.target.value))}
            >
              {order.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          ))}
        </div>
        <p className={styles.status} role="status">
          {warning || status(search, input)}
        </p>
        <button className={ui.button} onClick={run}>
          {busy ? "Stop search" : result ? "Back to preview" : "Find a prime"}
        </button>
      </div>
    </div>
  );
}
function defaultMapping(pixels: string) {
  const order = [1, 8, 7, 2, 6, 3, 9, 4, 5, 0];
  return order[+pixels[0]] === 0 ? order.reverse() : order;
}
function status(search: SearchMessage | undefined, input: string) {
  switch (search?.type) {
    case "error":
      return search.message;
    case "progress":
      return search.checked
        ? "Tested " + search.checked + " candidates…"
        : "Testing nearby numbers…";
    case "result": {
      const count = Array.from(search.digits).filter(
        (d, i) => d !== input[i],
      ).length;
      return (
        "Probable prime found! " +
        count +
        " digit" +
        (count === 1 ? "" : "s") +
        " changed."
      );
    }
    default:
      return input.length > 1200
        ? "Larger pictures can take minutes. You can stop at any time."
        : "Try swapping digits, or search with these colors.";
  }
}
