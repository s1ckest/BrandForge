# BrandForge

A browser-based brand identity workspace for designers, founders and small businesses. Drop in a logo or reference photo, extract its colors, build and tune a palette, check contrast, pick a type pairing, preview the brand on real layouts and export palettes and a brand guideline PDF.

Everything runs locally in the browser. Images are processed on your device, projects are stored in this browser's IndexedDB, and no AI or remote API is used: palettes, pairings and guideline copy come from deterministic algorithms and curated design rules.

## Run, test, build

Requires Node 20+ (developed with Node 26).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest unit tests
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

## What it does

| Area | How |
| --- | --- |
| Color extraction | Images are downscaled to ≤128 px and clustered with **k-means in OKLab** (k-means++ seeding, seeded PRNG so results repeat). Transparent pixels and anti-aliasing slivers are ignored. The *dominant* color is the chromatic cluster with the most chroma-weighted area (so a white background doesn't win over the logo); the *accent* is the most saturated cluster with a clearly different hue. `src/lib/quantize.ts` |
| Palettes | Complementary, analogous, monochromatic and triadic harmonies generated in **OKLCH**, with gamut mapping that reduces chroma instead of shifting hue. Accents pick a lightness where their hue can stay vivid. Every palette has five roles: Primary, Secondary, Accent, Light, Dark (Light/Dark always pass WCAG AAA together). `src/lib/palette.ts` |
| Editing | Click a swatch to edit HEX/RGB/HSL or use the HSL sliders; drag (or use the ‹ › buttons) to reorder, since roles follow position; lock colors so **Regenerate** (or <kbd>Space</kbd>) keeps them. Copy HEX/RGB/HSL from the swatch or the properties panel. |
| Contrast | WCAG 2.x relative luminance and contrast ratio for every text/background pair, with AA/AAA results for normal and large text. "Fix for AA/AAA" finds the smallest OKLCH lightness change to the text color that passes. `src/lib/contrast.ts` |
| Typography | 11 curated pairings of 15 OFL Google Fonts, ranked by keywords in the brand brief plus how well each pairing's energy/warmth fits the palette's mood. `src/lib/typography.ts` |
| Previews | Business card (front and back), website header, social post and packaging, all drawn from the current palette, type pairing, name, tagline, description and uploaded logo/photo. |
| Guidelines | Six sections (story, voice, logo, color, typography, imagery) generated from the brief and palette. Edit any section inline; edited sections stop auto-updating until you reset them. |
| Projects | Multiple projects saved automatically to IndexedDB, with duplicate and delete. Three fictional sample brands are created on first launch. |
| Export | Palette as PNG, JSON (HEX, RGB, HSL, OKLCH, contrast pairs, fonts) or CSS custom properties; the full guideline as an A4 PDF (jsPDF: body text is real PDF text, headings in brand fonts and mockups are embedded images). |

## Project layout

```
src/lib/        color math, quantizer, palettes, contrast, typography, project model, storage, exports
src/lib/*.test.ts  Vitest suites for color conversion, palette generation, extraction and contrast
src/components/ workspace UI: sidebar, palette, contrast, typography, mockups, guidelines, inspector, export
src/fonts.ts    self-hosted font imports (latin subset, only the weights used)
```

## Font licences

All typefaces are bundled from their [Fontsource](https://fontsource.org) npm packages (no requests to Google's CDN). Each is licensed under the **SIL Open Font License 1.1** (`OFL-1.1`, confirmed in each package's `package.json` and `LICENSE` file), which permits bundling, embedding in documents (including exported PDFs) and commercial use, provided the fonts are not sold on their own.

| Family | Designer | Package |
| --- | --- | --- |
| IBM Plex Sans (also the interface font) | Mike Abbink, Bold Monday (IBM) | `@fontsource/ibm-plex-sans` |
| Playfair Display | Claus Eggers Sørensen | `@fontsource/playfair-display` |
| Source Serif 4 | Frank Grießhammer (Adobe) | `@fontsource/source-serif-4` |
| Space Grotesk | Florian Karsten | `@fontsource/space-grotesk` |
| DM Sans | Colophon Foundry | `@fontsource/dm-sans` |
| Fraunces | Undercase Type | `@fontsource/fraunces` |
| Work Sans | Wei Huang | `@fontsource/work-sans` |
| Lora | Cyreal | `@fontsource/lora` |
| Montserrat | Julieta Ulanovsky | `@fontsource/montserrat` |
| Cormorant Garamond | Christian Thalmann | `@fontsource/cormorant-garamond` |
| Manrope | Mikhail Sharanda | `@fontsource/manrope` |
| Syne | Bonjour Monde | `@fontsource/syne` |
| Libre Baskerville | Impallari Type | `@fontsource/libre-baskerville` |
| Archivo | Omnibus-Type | `@fontsource/archivo` |
| Karla | Jonny Pinhorn | `@fontsource/karla` |

Other runtime dependencies: React (MIT), jsPDF (MIT), html-to-image (MIT).

## Limits

- Projects live in one browser's IndexedDB: clearing site data deletes them, and they don't sync between browsers or devices. Export JSON/PDF to keep copies.
- Uploaded images are stored as ≤800 px copies inside the project.
- Extraction samples a ≤128 px thumbnail, which is plenty for brand colors but can miss details smaller than about 0.4% of the image.
- The PDF uses Helvetica for body text; headings and type specimens are rendered in the brand fonts as images.
