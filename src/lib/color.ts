// Color conversions. RGB channels are 0–255, HSL is h 0–360 / s,l 0–100,
// OKLab/OKLCH follow Björn Ottosson's definition (L 0–1).

export type RGB = { r: number; g: number; b: number };
export type HSL = { h: number; s: number; l: number };
export type OKLab = { L: number; a: number; b: number };
export type OKLCH = { L: number; C: number; h: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function hexToRgb(hex: string): RGB | null {
  let h = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHex({ r, g, b }: RGB): string {
  return '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function normalizeHex(hex: string): string | null {
  const rgb = hexToRgb(hex);
  return rgb ? rgbToHex(rgb) : null;
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l: l * 100 };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return { h, s: s * 100, l: l * 100 };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const sn = clamp(s, 0, 100) / 100, ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const [r1, g1, b1] =
    hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
  const m = ln - c / 2;
  return { r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255 };
}

export const srgbToLinear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const linearToSrgb = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

export function rgbToOklab({ r, g, b }: RGB): OKLab {
  const lr = srgbToLinear(r), lg = srgbToLinear(g), lb = srgbToLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/** Unclamped linear-light result; use inGamut() to test before rounding. */
function oklabToLinear({ L, a, b }: OKLab): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export function oklabToRgb(lab: OKLab): RGB {
  const [r, g, b] = oklabToLinear(lab).map((v) => clamp(linearToSrgb(v), 0, 255));
  return { r, g, b };
}

export const oklabToOklch = ({ L, a, b }: OKLab): OKLCH => {
  const h = (Math.atan2(b, a) * 180) / Math.PI;
  return { L, C: Math.hypot(a, b), h: h < 0 ? h + 360 : h };
};
export const oklchToOklab = ({ L, C, h }: OKLCH): OKLab => ({
  L,
  a: C * Math.cos((h * Math.PI) / 180),
  b: C * Math.sin((h * Math.PI) / 180),
});

const inGamut = (lab: OKLab) => oklabToLinear(lab).every((v) => v >= -1e-4 && v <= 1 + 1e-4);

/** OKLCH → hex, reducing chroma (keeping L and h) until the color fits sRGB. */
export function oklchToHex(c: OKLCH): string {
  const L = clamp(c.L, 0, 1);
  let lo = 0, hi = Math.max(0, c.C);
  if (inGamut(oklchToOklab({ L, C: hi, h: c.h }))) return rgbToHex(oklabToRgb(oklchToOklab({ L, C: hi, h: c.h })));
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklchToOklab({ L, C: mid, h: c.h }))) lo = mid;
    else hi = mid;
  }
  return rgbToHex(oklabToRgb(oklchToOklab({ L, C: lo, h: c.h })));
}

export const hexToOklch = (hex: string): OKLCH => oklabToOklch(rgbToOklab(hexToRgb(hex) ?? { r: 0, g: 0, b: 0 }));

export const formatRgb = ({ r, g, b }: RGB) => `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
export const formatHsl = ({ h, s, l }: HSL) => `hsl(${Math.round(h)}, ${Math.round(s)}%, ${Math.round(l)}%)`;

/** Perceptual distance (ΔE in OKLab, ×100 so ~2 is a just-noticeable difference). */
export function deltaE(a: string, b: string): number {
  const x = rgbToOklab(hexToRgb(a)!), y = rgbToOklab(hexToRgb(b)!);
  return 100 * Math.hypot(x.L - y.L, x.a - y.a, x.b - y.b);
}

/** A plain-language name for a color, from its OKLCH hue/lightness/chroma. */
export function describeColor(hex: string): string {
  const { L, C, h } = hexToOklch(hex);
  const tone = L > 0.9 ? 'Pale' : L > 0.75 ? 'Light' : L < 0.3 ? 'Deep' : L < 0.45 ? 'Dark' : '';
  if (C < 0.03) return L > 0.95 ? 'White' : L < 0.2 ? 'Black' : `${tone} Gray`.trim();
  const hues: [number, string][] = [
    [20, 'Rose'], [45, 'Red'], [70, 'Orange'], [95, 'Amber'], [115, 'Yellow'], [135, 'Lime'],
    [165, 'Green'], [200, 'Teal'], [235, 'Cyan'], [280, 'Blue'], [300, 'Indigo'], [325, 'Violet'], [355, 'Magenta'], [361, 'Rose'],
  ];
  const name = hues.find(([max]) => h < max)![1];
  const muted = C < 0.07 ? 'Muted ' : '';
  return `${tone} ${muted}${name}`.replace(/\s+/g, ' ').trim();
}
