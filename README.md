# Paint by Primes

Turn a picture into one large probable prime. The site runs locally in the browser, including image processing, search and PNG export.

## Development

Use Node 22.12+ and run `npm ci`, then `npm run dev`. The main site uses Preact, TypeScript, CSS Modules and Vite.

- `npm test` runs the search engine with the real WebAssembly bindings, checks small searches against exhaustive trial division, verifies a larger result with OpenSSL, and checks the saved data and palette logic.
- `npm run build` type-checks the project and builds the static site. Serve `dist/` at the site root. No API or environment variables are required.

## Page weight

The editor loads when someone chooses a picture. The GMP worker loads when they start a search. The gallery loads separately as described below.

Body text uses system fonts. The poster uses uppercase Anton. Fraunces covers the wordmark and section headings. Other characters in filenames fall back to system fonts. To change the font subsets, update `scripts/fonts.py` and regenerate the fonts after `npm ci`. In a Python environment with `fonttools[woff]==4.69.1` and `brotli==1.2.1`, run `python scripts/fonts.py`. Normal builds need only Node.

## Hosting

Firebase Hosting serves `dist/`. GitHub Actions tests and builds each same-repository PR targeting `master` and publishes a dev preview. After each successful deployment, GitHub Actions creates or updates one PR comment with the preview link, commit and expiration time. The link also appears in the workflow summary. Previews expire seven days after the latest deployment. Pushes to `master` deploy to production after tests and build pass. Both workflows authenticate through Workload Identity Federation.

Run `npm run build` first, then use the Firebase CLI from the repository root. The default project is `dev`. To publish to production, run `firebase deploy --only hosting --project prod`.

## How it fits together

- `src/animals` owns the ten SVG characters, their 33 × 44 digit grids and the walkthrough.
- `src/painting` draws a grid, handles zoom and pan, displays the full number and exports PNGs. Each painting has a width, height, color palette, pixel indices and decimal digits. Pixel indices and digits are separate strings in row order so changing the number preserves the picture.
- `src/studio` samples a local image, assigns up to ten colors and searches within 10,000 of its number in a Web Worker. GMP tests candidates in order of fewest changed digits, preferring edits farther right. Results are probable primes. A search can fail within this finite range.
- `src/gallery/catalog.json` lists the original images and credits. Each matching file in `public/art` contains precomputed paintings ordered by increasing size. The slider uses every entry, so different pieces can have different steps. The original image opens in the studio.

The initial gallery uses existing outputs from the local prototype/prime-exhibit branch. The nine targets are 256, 625, 1,024, 1,600, 2,500, 3,969, 6,000, 8,000 and 12,000 digits. Actual lengths vary with aspect ratio. No searches run on page load or slider movement.

## Regenerating animal grids

Run `npm install --no-save playwright` and start `npm run dev`. With Chrome installed, run `node --import tsx scripts/animals.mjs http://localhost:5173` in a second terminal using the printed dev server URL. The script samples the ten resting SVGs, uses GMP to find probable primes for changed grids and recheck the rest, and writes `src/animals/numbers.ts`. Run `npm test` to check the walkthrough, particularly the seahorse example. Gallery files are independent.

## Gallery memory

Each exhibit fetches its data when it comes within 120 CSS pixels of the viewport. Leaving that area releases its canvas while keeping the data and selected resolution. The preview canvas is at most 1,024 pixels on its longer side. Zoom changes which cells are drawn. PNG export temporarily allocates a separate canvas with 24 pixels per cell.

## Distribution

The search worker bundles the mini build of gmp-wasm 1.3.2, including GNU MP 6.3.0. The site links to notices, licenses, sources and rebuild instructions at `/licenses/`. Build releases from a clean Git checkout so the application source link points to the deployed commit. Builds without Git use `GITHUB_SHA` when available and otherwise link to the repository. Update the notices when changing dependencies.
