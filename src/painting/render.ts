export interface Painting {
  width: number;
  height: number;
  pixels: string;
  palette: string[];
  digits: string;
}
export interface View {
  zoom: number;
  x: number;
  y: number;
}
export const initialView: View = { zoom: 1, x: 0, y: 0 };
interface Size {
  width: number;
  height: number;
}
interface Options {
  cell?: number;
  letters?: boolean;
  opacity?: number;
  highlights?: number[];
}

export function ink(hex: string) {
  const rgb = parseInt(hex.slice(1), 16);
  const brightness =
    (rgb >> 16) * 0.299 + ((rgb >> 8) & 255) * 0.587 + (rgb & 255) * 0.114;
  return brightness > 145 ? "#211c18" : "#fff";
}

export function surfaceSize(frame: Size, density: number) {
  const scale = Math.min(density, 1024 / Math.max(frame.width, frame.height));
  return {
    width: Math.round(frame.width * scale),
    height: Math.round(frame.height * scale),
  };
}

function fit(grid: Size, frame: Size) {
  return Math.min(frame.width / grid.width, frame.height / grid.height);
}

// Coordinates are in CSS pixels, relative to the center of the frame.
export function clampView(grid: Size, frame: Size, view: View): View {
  const cell = fit(grid, frame) * view.zoom;
  function clamp(offset: number, extent: number) {
    const limit = Math.max(0, extent / 2);
    return Math.min(limit, Math.max(-limit, offset));
  }
  return {
    zoom: view.zoom,
    x: clamp(view.x, cell * grid.width - frame.width),
    y: clamp(view.y, cell * grid.height - frame.height),
  };
}

// Export uses a fixed cell size. The interactive surface only covers the viewport.
export function draw(
  canvas: HTMLCanvasElement,
  painting: Painting,
  options: Options = {},
  viewport?: { frame: Size; view: View; density: number },
) {
  const { width, height, pixels, palette, digits } = painting;
  const { letters = true, opacity = 1, highlights = [] } = options;
  const unit = options.cell ?? 20;
  const frame = viewport?.frame ?? {
    width: width * unit,
    height: height * unit,
  };
  if (!frame.width || !frame.height) return;
  const size = viewport ? surfaceSize(frame, viewport.density) : frame;
  if (canvas.width !== size.width) canvas.width = size.width;
  if (canvas.height !== size.height) canvas.height = size.height;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size.width, size.height);
  const view = clampView(painting, frame, viewport?.view ?? initialView);
  const cell = (fit(painting, frame) * view.zoom * size.width) / frame.width;
  const left =
    (size.width - width * cell) / 2 + (view.x * size.width) / frame.width;
  const top =
    (size.height - height * cell) / 2 + (view.y * size.height) / frame.height;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold " + cell * 0.86 + "px monospace";
  const textColors = palette.map(ink);
  const marked = new Set(highlights);
  // Round shared edges so fractional pixel sizes don't leave seams.
  for (
    let row = Math.max(0, Math.floor(-top / cell));
    row < height && top + row * cell < size.height;
    row++
  ) {
    const y = Math.round(top + row * cell);
    const bottom = Math.round(top + (row + 1) * cell);
    for (
      let col = Math.max(0, Math.floor(-left / cell));
      col < width && left + col * cell < size.width;
      col++
    ) {
      const x = Math.round(left + col * cell);
      const right = Math.round(left + (col + 1) * cell);
      const index = row * width + col;
      const color = Number(pixels[index]);
      ctx.fillStyle = marked.has(index) ? "#ffb42e" : palette[color];
      ctx.fillRect(x, y, right - x, bottom - y);
      if (letters) {
        ctx.fillStyle = marked.has(index) ? "#211c18" : textColors[color];
        ctx.globalAlpha = opacity;
        ctx.fillText(
          digits[index],
          (x + right) / 2,
          (y + bottom) / 2 + cell * 0.04,
        );
        ctx.globalAlpha = 1;
      }
    }
  }
}
export function savePNG(data: Painting, title: string) {
  const canvas = document.createElement("canvas");
  draw(canvas, data, { cell: 24 });
  canvas.toBlob((blob) => {
    canvas.width = canvas.height = 0;
    if (!blob) return;
    const a = document.createElement("a");
    a.download = title + "-" + data.digits.length + ".png";
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  });
}
