import { useEffect, useRef, useState } from "react";
import { Viewer } from "../painting/Viewer";
import type { Painting } from "../painting/render";
import catalog from "./catalog.json";
import styles from "./Gallery.module.css";
import ui from "../App.module.css";

export type Artwork = (typeof catalog)[number];
type Open = (art: Artwork) => void;

function useInView() {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setNear(entry.isIntersecting),
      { rootMargin: "120px" },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return { ref, near };
}

function Exhibit({ art, open }: { art: Artwork; open: Open }) {
  const { ref, near } = useInView();
  const [loadState, setLoadState] = useState<Painting[] | "error">();
  const [selection, setSelection] = useState<number>();
  useEffect(() => {
    if (!near || loadState) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/art/" + art.id + ".json", {
          signal: controller.signal,
        });
        if (!response.ok) throw Error();
        const data: Painting[] = await response.json();
        if (!Array.isArray(data) || !data.length) throw Error();
        if (!controller.signal.aborted) setLoadState(data);
      } catch {
        if (!controller.signal.aborted) setLoadState("error");
      }
    }
    load();
    return () => controller.abort();
  }, [art.id, near, loadState]);

  const versions = Array.isArray(loadState) ? loadState : [];
  const max = Math.max(0, versions.length - 1);
  const index = selection ?? max;
  const data = versions[index];
  const count = data ? data.digits.length.toLocaleString() + " digits" : "";
  return (
    <article ref={ref} id={art.id}>
      {data ? (
        <Viewer painting={data} title={art.title} visible={near} />
      ) : (
        <div className={styles.placeholder}>
          {loadState === "error" && (
            <button onClick={() => setLoadState(undefined)}>
              Retry loading artwork
            </button>
          )}
        </div>
      )}
      <h3>
        <a href={"#" + art.id}>{art.title}</a>
      </h3>
      <p>{art.credit}</p>
      <label>
        Resolution <output>{count}</output>
        <input
          type="range"
          min={0}
          max={max}
          disabled={!data}
          value={index}
          onChange={(e) => setSelection(e.target.valueAsNumber)}
          aria-label={art.title + " resolution"}
          aria-valuetext={count}
        />
      </label>
      <button className={ui.link} onClick={() => open(art)}>
        Make your own version ↗
      </button>
    </article>
  );
}
export function Gallery({ open }: { open: Open }) {
  return (
    <section id="gallery" className={styles.gallery}>
      <small>Gallery</small>
      <h2>Look closer</h2>
      <p>
        Slide from a few hundred digits to twelve thousand. Zoom in to read
        them.
      </p>
      <div className={styles.collection}>
        {catalog.map((art) => (
          <Exhibit key={art.id} art={art} open={open} />
        ))}
      </div>
    </section>
  );
}
