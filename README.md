# Paint by Primes

Turn a picture into one large probable prime. The site runs locally in the browser, including image processing, search and PNG export.

## Development

Use Node 22.12+ and run `npm ci`, then `npm run dev`. Run `npm test` for the data and image processing checks. Run `npm run build` and serve `dist/` at the site root. No API or environment variables are required.

## How it fits together

- `src/animals` owns the ten SVG characters, their 33 × 44 digit grids and the walkthrough.
- `src/painting` draws a grid, handles zoom and pan, displays the full number and exports PNGs. Each painting has a width, height, color palette, pixel indices and decimal digits. Pixel indices and digits are separate strings in row order so changing the number preserves the picture.
- `src/studio` samples a local image, assigns up to ten colors and searches within 10,000 of its number in a Web Worker. GMP tests candidates in order of fewest changed digits, preferring edits farther right. Results are probable primes. A search can fail within this finite range.
- `src/gallery/catalog.json` lists the original images and credits. Each matching file in `public/art` contains precomputed paintings ordered by increasing size. The slider uses every entry, so different pieces can have different steps. The original image opens in the studio.

The initial gallery uses existing outputs from the local prototype/prime-exhibit branch. The nine targets are 256, 625, 1,024, 1,600, 2,500, 3,969, 6,000, 8,000 and 12,000 digits. Actual lengths vary with aspect ratio. No searches run on page load or slider movement.
