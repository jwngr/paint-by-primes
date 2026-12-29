import { useEffect, useRef, useState } from "react";
import { Viewer } from "../painting/Viewer";
import type { Painting } from "../painting/render";
import catalog from "./catalog.json";
import styles from "./Gallery.module.css";
import ui from "../App.module.css";

export type Artwork = (typeof catalog)[number];
type Open = (art: Artwork) => void;

function Exhibit({ art, open }: { art: Artwork; open: Open }) {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [versions, setVersions] = useState<Painting[]>();
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setNear(entry.isIntersecting),
      { rootMargin: "120px" },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!near || versions || failed) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/art/" + art.id + ".json", {
          signal: controller.signal,
        });
        if (!response.ok) throw Error();
        const data: Painting[] = await response.json();
        if (!data.length) throw Error();
        if (!controller.signal.aborted) {
          setIndex(data.length - 1);
          setVersions(data);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    load();
    return () => controller.abort();
  }, [art.id, near, versions, failed]);

  const data = versions?.[index];
  const count = data ? data.digits.length.toLocaleString() + " digits" : "";
  return (
    <article ref={ref} id={art.id}>
      {data ? (
        <Viewer painting={data} title={art.title} visible={near} />
      ) : (
        <div className={styles.placeholder}>
          {failed && (
            <button onClick={() => setFailed(false)}>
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
          max={(versions?.length ?? 1) - 1}
          disabled={!data}
          value={index}
          onChange={(e) => setIndex(e.target.valueAsNumber)}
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
