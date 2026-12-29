export function ink(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((n) => parseInt(n, 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 145 ? "#211c18" : "#fff";
}

// Keep the original color grid even when a digit changes in the prime search.
export function draw(
  canvas,
  painting,
  { cell = 20, letters = true, opacity = 1, highlights = [] } = {},
) {
  const { width, height, pixels, palette, digits } = painting;
  canvas.width = width * cell;
  canvas.height = height * cell;
  const ctx = canvas.getContext("2d");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold " + cell * 0.86 + "px monospace";
  const textColors = palette.map(ink);
  const marked = new Set(highlights);
  for (let i = 0; i < pixels.length; i++) {
    const x = (i % width) * cell,
      y = Math.floor(i / width) * cell;
    const color = pixels[i];
    ctx.fillStyle = marked.has(i) ? "#ffb42e" : palette[color];
    ctx.fillRect(x, y, cell, cell);
    if (letters) {
      ctx.fillStyle = marked.has(i) ? "#211c18" : textColors[color];
      ctx.globalAlpha = opacity;
      ctx.fillText(digits[i], x + cell / 2, y + cell * 0.54);
      ctx.globalAlpha = 1;
    }
  }
}
