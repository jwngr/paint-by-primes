import { useLayoutEffect, useRef, useState } from "preact/hooks";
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
  const paint = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    paint.current = () => {
      const canvas = surface.current;
      const container = frame.current;
      if (!canvas || !container) return;
      draw(
        canvas,
        painting,
        {
          letters,
          highlights,
          opacity: compact || view.zoom >= 2 ? 0.95 : 0.48,
        },
        {
          frame: {
            width: container.clientWidth,
            height: container.clientHeight,
          },
          density: window.devicePixelRatio,
          view,
        },
      );
    };
    if (visible) paint.current();
  }, [painting, visible, view, letters, highlights, compact]);
  useLayoutEffect(() => {
    const canvas = surface.current;
    if (!visible || !canvas) return;
    const observer = new ResizeObserver(() => paint.current());
    observer.observe(frame.current!);
    return () => {
      observer.disconnect();
      canvas.width = canvas.height = 0;
    };
  }, [visible]);

  function panBy(dx: number, dy: number) {
    const rect = frame.current!.getBoundingClientRect();
    setView((v) =>
      clampView(painting, rect, { ...v, x: v.x + dx, y: v.y + dy }),
    );
  }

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
    <div class={compact ? styles.compact : styles.viewer}>
      <div
        ref={frame}
        class={styles.viewport}
        data-zoomed={view.zoom > 1}
        role="group"
        tabIndex={view.zoom > 1 ? 0 : undefined}
        aria-label={
          view.zoom > 1 ? title + ". Use the arrow keys to pan." : title
        }
        onKeyDown={(e) => {
          if (view.zoom === 1 || e.altKey || e.metaKey || e.ctrlKey) return;
          switch (e.key) {
            case "ArrowLeft":
              panBy(64, 0);
              break;
            case "ArrowRight":
              panBy(-64, 0);
              break;
            case "ArrowUp":
              panBy(0, 64);
              break;
            case "ArrowDown":
              panBy(0, -64);
              break;
            default:
              return;
          }
          e.preventDefault();
        }}
        onPointerDown={(e) => {
          if (view.zoom === 1 || !e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId))
            return;
          const dx = e.clientX - drag.current.x,
            dy = e.clientY - drag.current.y;
          drag.current = { x: e.clientX, y: e.clientY };
          panBy(dx, dy);
        }}
        onLostPointerCapture={() => (drag.current = null)}
      >
        {visible && <canvas ref={surface} aria-label={title} />}
      </div>
      <div class={styles.tools}>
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
            <button class={ui.link} onClick={() => setReading(!reading)}>
              {reading ? "Hide number" : "Read number"}
            </button>
            <button class={ui.link} onClick={() => savePNG(painting, title)}>
              Save PNG
            </button>
          </>
        )}
      </div>
      {!draft && reading && <pre tabIndex={0}>{painting.digits}</pre>}
    </div>
  );
}
