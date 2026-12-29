import { useMemo, useState } from "preact/hooks";
import { Viewer } from "../painting/Viewer";
import { ink } from "../painting/render";
import { usePrimeSearch } from "./usePrimeSearch";
import { pixelate } from "./pixels";
import type { SearchMessage } from "./protocol";
import styles from "./Studio.module.css";
import ui from "../App.module.css";

const targets = [256, 625, 1024, 1600, 2500, 3969];

export function Editor({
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
  const { search, start, reset } = usePrimeSearch();
  const firstColor = Number(grid.pixels[0]);
  const digits = search?.type === "result" ? search.digits : input;
  const painting = useMemo(() => ({ ...grid, digits }), [grid, digits]);
  const result = search?.type === "result";
  const busy = search?.type === "progress";
  function swap(i: number, digit: number) {
    const next = order.slice();
    const j = next.indexOf(digit);
    [next[i], next[j]] = [next[j], next[i]];
    reset();
    setMapping(next);
  }
  return (
    <div class={styles.editor}>
      <Viewer painting={painting} title="Paint by Primes" draft={!result} />
      <div class={styles.settings}>
        <h3>{title}</h3>
        <button class={ui.link} onClick={browse}>
          Choose another image
        </button>
        <label>
          Picture size <output>{digits.length.toLocaleString()} digits</output>
          <input
            type="range"
            min={0}
            max={targets.length - 1}
            value={size}
            onInput={(e) => {
              reset();
              setSize(e.currentTarget.valueAsNumber);
              setMapping(undefined);
            }}
          />
        </label>
        <div class={styles.palette}>
          {grid.palette.map((color, i) => (
            <select
              key={i}
              aria-label={"Digit for " + color}
              style={{ backgroundColor: color, color: ink(color) }}
              value={order[i]}
              onChange={(e) => swap(i, Number(e.currentTarget.value))}
            >
              {order.map((d) => (
                <option
                  key={d}
                  disabled={
                    (i === firstColor && d === 0) ||
                    (order[i] === 0 && d === order[firstColor])
                  }
                >
                  {d}
                </option>
              ))}
            </select>
          ))}
        </div>
        <p class={styles.status} role="status">
          {status(search, input)}
        </p>
        <button
          class={ui.button}
          onClick={busy || result ? reset : () => start(input)}
        >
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
