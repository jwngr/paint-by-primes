import { useEffect, useRef, useState } from "preact/hooks";
import catalog from "../gallery/catalog.json";
import type { Artwork } from "../gallery/Gallery";
import styles from "./Studio.module.css";
import ui from "../App.module.css";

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
    Editor: typeof import("./Editor").Editor;
    image: HTMLImageElement;
    title: string;
    revision: number;
  }>();
  const [error, setError] = useState("");
  useEffect(() => {
    if (!source) return;
    let active = true;
    const next = new Image();
    const url =
      source instanceof File ? URL.createObjectURL(source) : source.src;
    next.src = url;
    setError("");
    const editor = import("./Editor").catch(() => null);
    Promise.all([next.decode(), editor])
      .then(([, module]) => {
        if (!active) return;
        if (!module) {
          setError("Couldn’t load the editor. Refresh the page and try again.");
          return;
        }
        const aspect = next.naturalWidth / next.naturalHeight;
        if (!(aspect >= 0.1 && aspect <= 10)) throw Error();
        setAccepted((previous) => ({
          Editor: module.Editor,
          image: next,
          title: source instanceof File ? source.name : source.title,
          revision: (previous?.revision ?? 0) + 1,
        }));
      })
      .catch(() => {
        if (active)
          setError(
            "Couldn’t open that image. Choose a valid picture with an aspect ratio up to 10∶1.",
          );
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
      class={styles.studio}
      ref={section}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const f = e.dataTransfer?.files[0];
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
          const f = e.currentTarget.files?.[0];
          if (f) onChoose(f);
          e.currentTarget.value = "";
        }}
      />
      {error && <p role="alert">{error}</p>}
      {accepted ? (
        <accepted.Editor
          key={accepted.revision}
          image={accepted.image}
          title={accepted.title}
          browse={browse}
        />
      ) : (
        <div class={styles.drop}>
          <button class={ui.button} onClick={browse}>
            Choose an image
          </button>
          <p role="status">
            {source && !error ? "Loading image…" : "or drop it here"}
          </p>
          <button class={ui.link} onClick={() => onChoose(wave)}>
            Try The Great Wave
          </button>
        </div>
      )}
    </section>
  );
}
