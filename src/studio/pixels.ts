import { maxDigits } from "./protocol";
export function dimensions(ratio: number, target: number) {
  const width = Math.max(
    1,
    Math.min(target, Math.round(Math.sqrt(target * ratio))),
  );
  const height = Math.max(1, Math.round(target / width));
  return { width, height: Math.min(height, Math.floor(maxDigits / width)) };
}

// Split the color cloud along its widest channel, keeping frequent colors prominent.
export function quantize(colors: number[][]) {
  const boxes = [[...colors]];
  while (boxes.length < 10) {
    let best = 0,
      index = 0,
      axis = 0;
    boxes.forEach((box, i) => {
      for (let channel = 0; channel < 3; channel++) {
        const values = box.map((rgb) => rgb[channel]);
        const score =
          (Math.max(...values) - Math.min(...values)) * Math.sqrt(box.length);
        if (score > best) {
          best = score;
          index = i;
          axis = channel;
        }
      }
    });
    if (!best) break;
    const box = boxes[index].sort((a, b) => a[axis] - b[axis]);
    let cut = Math.floor(box.length / 2);
    while (cut > 0 && box[cut - 1][axis] === box[cut][axis]) cut--;
    if (!cut) cut = box.findIndex((rgb) => rgb[axis] !== box[0][axis]);
    boxes.splice(index, 1, box.slice(0, cut), box.slice(cut));
  }
  const ids = new Map();
  const palette = boxes.map((box, i) => {
    for (const rgb of box) ids.set(rgb, i);
    return (
      "#" +
      [0, 1, 2]
        .map((c) =>
          Math.round(box.reduce((sum, p) => sum + p[c], 0) / box.length)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    );
  });
  return { palette, pixels: colors.map((p) => ids.get(p)).join("") };
}

export function pixelate(image: HTMLImageElement, target: number) {
  const { width, height } = dimensions(
    image.naturalWidth / image.naturalHeight,
    target,
  );
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  const colors = Array.from({ length: width * height }, (_, i) =>
    Array.from(data.slice(i * 4, i * 4 + 3)),
  );
  return { width, height, ...quantize(colors) };
}
