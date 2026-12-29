import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import { init } from "gmp-wasm/dist/mini.esm.js";
import { format } from "prettier";
import { samples } from "../src/animals/numbers.ts";

async function sampleAnimals(url) {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.goto(url);
    const picker = page.locator('[aria-label="Choose an animal"] svg');
    await picker.first().waitFor({ state: "attached" });
    const grids = await picker.evaluateAll(async (animals) => {
      const paper = "#fff6d7",
        ink = "#201b19";
      const width = 33,
        height = 44,
        scale = 16;
      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const result = [];
      for (const animal of animals) {
        // Use the resting pose and exclude the floor shadow and hidden effects.
        const svg = animal.cloneNode(true);
        svg
          .querySelectorAll('[data-shadow],[opacity="0"]')
          .forEach((node) => node.remove());
        svg.setAttribute("width", canvas.width);
        svg.setAttribute("height", canvas.height);
        const image = new Image();
        image.src =
          "data:image/svg+xml," +
          encodeURIComponent(new XMLSerializer().serializeToString(svg));
        await image.decode();
        ctx.fillStyle = paper;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0);
        const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const colors = [
          ...new Set([
            ink,
            paper,
            ...Array.from(svg.querySelectorAll("[fill],[stroke]"))
              .flatMap((el) => [
                el.getAttribute("fill"),
                el.getAttribute("stroke"),
              ])
              .filter((c) => /^#[0-9a-f]{6}$/i.test(c)),
          ]),
        ];
        const ids = new Map(
          colors.map((hex, i) => [parseInt(hex.slice(1), 16), i]),
        );
        const cells = [];
        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++) {
            const votes = colors.map(() => 0);
            for (let dy = 0; dy < scale; dy++)
              for (let dx = 0; dx < scale; dx++) {
                const pos =
                  ((y * scale + dy) * canvas.width + x * scale + dx) * 4;
                const id = ids.get(
                  (rgba[pos] << 16) | (rgba[pos + 1] << 8) | rgba[pos + 2],
                );
                // Count solid source colors only. Give thin dark lines extra weight.
                if (id !== undefined)
                  votes[id] += id === 0 || colors[id] === "#52271d" ? 2 : 1;
              }
            cells.push(votes.indexOf(Math.max(...votes)));
          }
        const palette = colors.filter((c, i) => cells.includes(i));
        if (palette.length > 10 || palette[1] !== paper)
          throw Error(palette.join());
        result.push({
          colors: palette,
          digits: cells.map((i) => palette.indexOf(colors[i])).join(""),
        });
      }
      return result;
    });
    if (grids.length !== 10) throw Error("Expected ten drawings");
    return grids;
  } finally {
    await browser.close();
  }
}

// Map the seahorse's light gills to 3 and its fin to 4. The resulting
// digit sum illustrates divisibility by three without changing the image.
function mapSeahorse(grid) {
  const palette = ["#201b19", "#fff6d7", "#448ed5", "#d6efff", "#2d70af"];
  const mapping = grid.colors.map((color) => palette.indexOf(color));
  if (mapping.includes(-1)) throw Error("Update the seahorse palette");
  grid.digits = [...grid.digits].map((d) => mapping[d]).join("");
  grid.colors = palette;
  if (BigInt(grid.digits) % 3n)
    throw Error("Choose a seahorse mapping divisible by 3");
}

const grids = await sampleAnimals(process.argv[2] ?? "http://localhost:5173");
mapSeahorse(grids[9]);
const { binding: gmp } = await init();
const n = gmp.mpz_t();
gmp.mpz_init(n);
try {
  for (const [digit, grid] of grids.entries()) {
    const { digits } = grid;
    // A drawing can change without affecting the digit grid. Recheck the
    // saved prime in that case and only repeat searches for changed grids.
    const saved = samples[digit];
    if (saved?.digits === digits) {
      gmp.mpz_set_string(n, saved.prime, 10);
    } else {
      console.log("Finding a probable prime for animal", digit);
      gmp.mpz_set_string(n, digits, 10);
      gmp.mpz_nextprime(n, n);
    }
    const prime = gmp.mpz_to_string(n, 10);
    if (prime.length !== digits.length || !gmp.mpz_probab_prime_p(n, 34))
      throw Error("Invalid result");
    const start = [...digits].findIndex((d, i) => prime[i] !== d);
    grid.primeEnding = prime.slice(start);
  }
} finally {
  gmp.mpz_clear(n);
  gmp.mpz_t_free(n);
}
const source = `// Generated by scripts/animals.mjs
export const samples = ${JSON.stringify(grids)}.map(({ colors, digits, primeEnding }) => ({
  colors,
  digits,
  prime: digits.slice(0, -primeEnding.length) + primeEnding,
}));`;
writeFileSync(
  "src/animals/numbers.ts",
  await format(source, { parser: "typescript" }),
);
