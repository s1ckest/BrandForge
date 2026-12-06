import { hexToOklch, oklchToHex, type OKLCH } from './color';
import { mulberry32 } from './quantize';

export type Harmony = 'complementary' | 'analogous' | 'monochromatic' | 'triadic';
export const HARMONIES: { id: Harmony; label: string; hint: string }[] = [
  { id: 'complementary', label: 'Complementary', hint: 'Opposite hue for the accent: maximum tension and pop.' },
  { id: 'analogous', label: 'Analogous', hint: 'Neighbouring hues ±30°: calm and cohesive.' },
  { id: 'monochromatic', label: 'Monochromatic', hint: 'One hue in several lightness steps: restrained and elegant.' },
  { id: 'triadic', label: 'Triadic', hint: 'Three hues 120° apart: vibrant and playful.' },
];

/** Palette slots have fixed roles; reordering swatches reassigns roles. */
export const ROLES = ['Primary', 'Secondary', 'Accent', 'Light', 'Dark'] as const;

export type Swatch = { id: string; hex: string; locked: boolean };

const rot = (h: number, d: number) => (((h + d) % 360) + 360) % 360;
const clampL = (L: number) => Math.min(0.92, Math.max(0.2, L));

/**
 * Lightness near `L0` where hue `h` can be most saturated in sRGB. Keeps
 * accents vivid: a complementary yellow at the base's dark lightness would be olive.
 */
function vividL(h: number, L0: number): number {
  let best = L0, bestScore = -Infinity;
  for (let L = Math.max(0.3, L0 - 0.3); L <= Math.min(0.85, L0 + 0.3); L += 0.01) {
    const score = hexToOklch(oklchToHex({ L, C: 0.4, h })).C - 0.08 * Math.abs(L - L0);
    if (score > bestScore) { bestScore = score; best = L; }
  }
  return best;
}

/**
 * Five colors (Primary, Secondary, Accent, Light, Dark) from a base color.
 * Hue math is done in OKLCH so rotated hues keep similar perceived lightness;
 * out-of-gamut results are chroma-reduced rather than hue-shifted.
 */
export function generatePalette(baseHex: string, harmony: Harmony): string[] {
  const b = hexToOklch(baseHex);
  // Keep a usable chroma floor so harmonies of near-greys still read as color.
  const C = Math.max(b.C, 0.06);
  const lighter = b.L < 0.6;
  const shift = (d: number) => clampL(b.L + (lighter ? d : -d));
  let secondary: OKLCH, accent: OKLCH;
  switch (harmony) {
    case 'complementary':
      secondary = { L: shift(0.16), C: C * 0.7, h: b.h };
      accent = { L: vividL(rot(b.h, 180), b.L), C, h: rot(b.h, 180) };
      break;
    case 'analogous':
      secondary = { L: b.L, C, h: rot(b.h, -30) };
      accent = { L: shift(0.1), C, h: rot(b.h, 30) };
      break;
    case 'triadic':
      secondary = { L: b.L, C, h: rot(b.h, 120) };
      accent = { L: vividL(rot(b.h, 240), b.L), C, h: rot(b.h, 240) };
      break;
    case 'monochromatic':
      secondary = { L: shift(0.2), C: C * 0.6, h: b.h };
      accent = { L: shift(-0.14), C: C * 1.15, h: b.h };
      break;
  }
  const light: OKLCH = { L: 0.97, C: Math.min(0.018, b.C * 0.2), h: b.h };
  const dark: OKLCH = { L: 0.22, C: Math.min(0.035, b.C * 0.35), h: b.h };
  return [baseHex.toUpperCase(), oklchToHex(secondary), oklchToHex(accent), oklchToHex(light), oklchToHex(dark)];
}

/**
 * New colors for every unlocked slot. A locked primary anchors the result;
 * otherwise the primary itself is nudged (hue ±14°, lightness ±0.06) by `seed`.
 */
export function regeneratePalette(swatches: Swatch[], harmony: Harmony, seed: number): Swatch[] {
  const rand = mulberry32(seed);
  const j = (amt: number) => (rand() * 2 - 1) * amt;
  const anchor = swatches[0];
  let base = anchor.hex;
  if (!anchor.locked) {
    const b = hexToOklch(anchor.hex);
    base = oklchToHex({ L: clampL(b.L + j(0.06)), C: b.C * (1 + j(0.15)), h: rot(b.h, j(14)) });
  }
  const fresh = generatePalette(base, harmony).map((hex, i) => {
    if (i === 0 || i >= 3) return hex; // neutrals stay neutral
    const c = hexToOklch(hex);
    return oklchToHex({ L: clampL(c.L + j(0.05)), C: c.C * (1 + j(0.12)), h: rot(c.h, j(8)) });
  });
  return swatches.map((s, i) => (s.locked ? s : { ...s, hex: fresh[i] ?? s.hex }));
}

export const makeSwatches = (hexes: string[]): Swatch[] =>
  hexes.map((hex) => ({ id: Math.random().toString(36).slice(2, 10), hex, locked: false }));

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
