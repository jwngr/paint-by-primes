import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { draw, savePNG, clampView, initialView, type Painting } from "./render";
import styles from "./Viewer.module.css";
import ui from "../App.module.css";

interface Props {
  painting: Painting;
  title: string;
  visible?: boolean;
  draft?: boolean;
  letters?: boolean;
  highlights?: number[];
  compact?: boolean;
}

export function Viewer({
  painting,
  title,
  visible = true,
  draft = false,
  letters = true,
  highlights,
  compact = false,
}: Props) {
  const surface = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(initialView);
  const [reading, setReading] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);
  // Keep the same surface while scrubbing resolution. A new grid starts at fit.
  useLayoutEffect(() => setView(initialView), [painting.digits]);
  const paint = useEffectEvent(() => {
    const canvas = surface.current;
    const container = frame.current;
    if (!canvas || !container) return;
    draw(
      canvas,
      painting,
      { letters, highlights, opacity: compact || view.zoom >= 2 ? 0.95 : 0.48 },
      {
        frame: { width: container.clientWidth, height: container.clientHeight },
        density: window.devicePixelRatio,
        view,
      },
    );
  });
  useLayoutEffect(() => {
    const canvas = surface.current;
    if (!visible || !canvas) return;
    const observer = new ResizeObserver(() => paint());
    observer.observe(frame.current!);
    return () => {
      observer.disconnect();
      canvas.width = canvas.height = 0;
    };
  }, [visible]);
  useLayoutEffect(() => {
    if (visible) paint();
  }, [painting, visible, view, letters, highlights, compact]);

  function zoomBy(factor: number, x = 0, y = 0) {
    const rect = frame.current!.getBoundingClientRect();
    setView((old) => {
      const zoom = Math.max(1, Math.min(16, old.zoom * factor));
      const ratio = zoom / old.zoom;
      return clampView(painting, rect, {
        zoom,
        x: x + (old.x - x) * ratio,
        y: y + (old.y - y) * ratio,
      });
    });
  }
  useLayoutEffect(() => {
    const container = frame.current!;
    function wheel(e: WheelEvent) {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = container.getBoundingClientRect();
      zoomBy(
        Math.exp(-e.deltaY * 0.012),
        e.clientX - r.left - r.width / 2,
        e.clientY - r.top - r.height / 2,
      );
    }
    container.addEventListener("wheel", wheel, { passive: false });
    return () => container.removeEventListener("wheel", wheel);
  }, [painting]);
  return (
    <div className={compact ? styles.compact : styles.viewer}>
      <div
        ref={frame}
        className={styles.viewport}
        data-zoomed={view.zoom > 1}
        onPointerDown={(e) => {
          if (view.zoom === 1) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId))
            return;
          const dx = e.clientX - drag.current.x,
            dy = e.clientY - drag.current.y;
          drag.current = { x: e.clientX, y: e.clientY };
          const rect = e.currentTarget.getBoundingClientRect();
          setView((v) =>
            clampView(painting, rect, { ...v, x: v.x + dx, y: v.y + dy }),
          );
        }}
        onLostPointerCapture={() => (drag.current = null)}
      >
        {visible && <canvas ref={surface} aria-label={title} />}
      </div>
      <div className={styles.tools}>
        <button
          aria-label="Zoom out"
          disabled={view.zoom === 1}
          onClick={() => zoomBy(1 / 1.6)}
        >
          −
        </button>
        <button aria-label="Reset zoom" onClick={() => setView(initialView)}>
          {Math.round(view.zoom * 100)}%
        </button>
        <button
          aria-label="Zoom in"
          disabled={view.zoom === 16}
          onClick={() => zoomBy(1.6)}
        >
          +
        </button>
        {!draft && (
          <>
            <button className={ui.link} onClick={() => setReading(!reading)}>
              {reading ? "Hide number" : "Read number"}
            </button>
            <button
              className={ui.link}
              onClick={() => savePNG(painting, title)}
            >
              Save PNG
            </button>
          </>
        )}
      </div>
      {!draft && reading && <pre tabIndex={0}>{painting.digits}</pre>}
    </div>
  );
}
