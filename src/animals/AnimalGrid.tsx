import { useLayoutEffect, useRef } from "preact/hooks";
import { draw, type Painting } from "../painting/render";

export const yellow = "#e8ff32";

export function withBackground(painting: Painting, background: string) {
  return {
    ...painting,
    palette: painting.palette.map((color) =>
      color === "#fff6d7" ? background : color,
    ),
  };
}

interface Props {
  background?: string;
  painting: Painting;
  letters?: boolean;
  highlights?: number[];
  label?: string;
}

export function AnimalGrid({
  painting,
  background,
  letters = true,
  highlights,
  label,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const grid = background ? withBackground(painting, background) : painting;
    draw(ref.current!, grid, { cell: 26, letters, highlights });
  }, [painting, background, letters, highlights]);
  return <canvas ref={ref} aria-label={label} />;
}
