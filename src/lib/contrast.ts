import { hexToOklch, hexToRgb, oklchToHex, srgbToLinear } from './color';

/** WCAG 2.x relative luminance. */
export function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex) ?? { r: 0, g: 0, b: 0 };
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export type WcagResult = { ratio: number; aaNormal: boolean; aaLarge: boolean; aaaNormal: boolean; aaaLarge: boolean };

// WCAG 2.2 SC 1.4.3 / 1.4.6. Ratios are compared unrounded, as the spec requires.
export function wcag(fg: string, bg: string): WcagResult {
  const ratio = contrastRatio(fg, bg);
  return { ratio, aaNormal: ratio >= 4.5, aaLarge: ratio >= 3, aaaNormal: ratio >= 7, aaaLarge: ratio >= 4.5 };
}

export const formatRatio = (r: number) => `${(Math.floor(r * 100) / 100).toFixed(2)}:1`;

/**
 * Smallest OKLCH lightness change to `fg` (keeping hue and chroma) that reaches
 * `target` against `bg`. Returns null if neither direction can reach it.
 */
export function fixContrast(fg: string, bg: string, target = 4.5): string | null {
  if (contrastRatio(fg, bg) >= target) return fg;
  const c = hexToOklch(fg);
  const candidates: string[] = [];
  for (const dir of [-1, 1]) {
    for (let step = 1; step <= 100; step++) {
      const L = c.L + (dir * step) / 100;
      if (L < 0 || L > 1) break;
      const hex = oklchToHex({ ...c, L });
      if (contrastRatio(hex, bg) >= target) {
        candidates.push(hex);
        break;
      }
    }
  }
  if (!candidates.length) return null;
  return candidates.sort((x, y) => Math.abs(hexToOklch(x).L - c.L) - Math.abs(hexToOklch(y).L - c.L))[0];
}

/** Black or white, whichever reads better on `bg`. */
export const readableOn = (bg: string) => (contrastRatio('#000000', bg) >= contrastRatio('#FFFFFF', bg) ? '#111111' : '#FFFFFF');
