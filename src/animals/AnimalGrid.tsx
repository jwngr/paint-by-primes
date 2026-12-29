import { useLayoutEffect, useRef } from "preact/hooks";
import { draw, type Painting } from "../painting/render";

const paper = "#fff6d7";
export const yellow = "#e8ff32";

export function withBackground(painting: Painting, background: string) {
  return {
    ...painting,
    palette: painting.palette.map((color) =>
      color === paper ? background : color,
    ),
  };
}

interface Props {
  background?: string;
  painting: Painting;
  letters?: boolean;
  label?: string;
}

export function AnimalGrid({
  painting,
  background,
  letters = true,
  label,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { width, height, pixels, palette, digits } = painting;
  useLayoutEffect(() => {
    const grid = { width, height, pixels, palette, digits };
    draw(ref.current!, background ? withBackground(grid, background) : grid, {
      cell: 26,
      letters,
      // Let the cream-to-yellow reveal show through the existing digits.
      transparentColor: letters && !background ? paper : undefined,
    });
  }, [width, height, pixels, palette, digits, background, letters]);
  return <canvas ref={ref} aria-label={label} />;
}
