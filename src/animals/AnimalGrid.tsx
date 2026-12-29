import { useLayoutEffect, useRef } from "preact/hooks";
import { draw, type Painting } from "../painting/render";

interface Props {
  painting: Painting;
  letters?: boolean;
  highlights?: number[];
  label?: string;
}

export function AnimalGrid({
  painting,
  letters = true,
  highlights,
  label,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    draw(ref.current!, painting, { cell: 26, letters, highlights });
  }, [painting, letters, highlights]);
  return <canvas ref={ref} aria-label={label} />;
}
