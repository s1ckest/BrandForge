import { hexToOklch, hexToRgb, oklabToRgb, rgbToHex, rgbToOklab, type OKLab } from './color';

export type ExtractedColor = { hex: string; weight: number };

/** Deterministic PRNG so extraction and regeneration are repeatable. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dist2 = (p: OKLab, q: OKLab) => (p.L - q.L) ** 2 + (p.a - q.a) ** 2 + (p.b - q.b) ** 2;

/**
 * k-means clustering in OKLab (perceptually uniform, so clusters match what
 * people see), seeded with k-means++. `rgba` is ImageData-style RGBA bytes;
 * mostly transparent pixels are ignored.
 */
export function extractColors(rgba: Uint8ClampedArray | number[], k = 6, seed = 1, maxIter = 30): ExtractedColor[] {
  const pts: OKLab[] = [];
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue;
    pts.push(rgbToOklab({ r: rgba[i], g: rgba[i + 1], b: rgba[i + 2] }));
  }
  if (!pts.length) return [];
  const rand = mulberry32(seed);

  // k-means++ initialisation
  const centers: OKLab[] = [pts[Math.floor(rand() * pts.length)]];
  const d = new Float64Array(pts.length).fill(Infinity);
  while (centers.length < Math.min(k, pts.length)) {
    const last = centers[centers.length - 1];
    let sum = 0;
    for (let i = 0; i < pts.length; i++) {
      d[i] = Math.min(d[i], dist2(pts[i], last));
      sum += d[i];
    }
    if (sum === 0) break; // fewer distinct colors than k
    let r = rand() * sum, idx = 0;
    while ((r -= d[idx]) > 0 && idx < pts.length - 1) idx++;
    centers.push(pts[idx]);
  }

  const assign = new Int32Array(pts.length);
  for (let iter = 0; iter < maxIter; iter++) {
    let moved = false;
    for (let i = 0; i < pts.length; i++) {
      let best = 0, bd = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const dd = dist2(pts[i], centers[c]);
        if (dd < bd) { bd = dd; best = c; }
      }
      if (assign[i] !== best) { assign[i] = best; moved = true; }
    }
    const acc = centers.map(() => ({ L: 0, a: 0, b: 0, n: 0 }));
    for (let i = 0; i < pts.length; i++) {
      const s = acc[assign[i]];
      s.L += pts[i].L; s.a += pts[i].a; s.b += pts[i].b; s.n++;
    }
    acc.forEach((s, c) => { if (s.n) centers[c] = { L: s.L / s.n, a: s.a / s.n, b: s.b / s.n }; });
    if (!moved && iter > 0) break;
  }

  const counts = new Array(centers.length).fill(0);
  for (let i = 0; i < pts.length; i++) counts[assign[i]]++;

  // Merge clusters that land on the same visible color.
  const out: ExtractedColor[] = [];
  centers.forEach((c, i) => {
    if (!counts[i]) return;
    const hex = rgbToHex(oklabToRgb(c));
    const weight = counts[i] / pts.length;
    const twin = out.find((o) => dist2(rgbToOklab(hexToRgb(o.hex)!), c) < 0.0004);
    if (twin) twin.weight += weight;
    else out.push({ hex, weight });
  });
  // Drop anti-aliasing slivers (<0.4% of pixels) unless nothing else is left.
  const kept = out.filter((o) => o.weight >= 0.004);
  return (kept.length ? kept : out).sort((x, y) => y.weight - x.weight);
}

/**
 * Dominant = the color that best represents the brand: among chromatic
 * colors covering at least 3% of the image, the one with the most area
 * weighted by chroma, so a white page background does not win over the logo.
 * With no chromatic color, the most common mid-tone (else the most common).
 * Accent = the most saturated remaining color whose hue differs noticeably.
 */
export function classifyExtracted(colors: ExtractedColor[]): { dominant: string; accent: string | null } | null {
  if (!colors.length) return null;
  const scored = colors.map((c) => ({ ...c, lch: hexToOklch(c.hex) }));
  const chromatic = scored.filter((c) => c.lch.C >= 0.04 && c.weight >= 0.03);
  const dominant = chromatic.length
    ? chromatic.sort((x, y) => y.weight * (y.lch.C + 0.02) - x.weight * (x.lch.C + 0.02))[0]
    : scored.find((c) => c.lch.L > 0.15 && c.lch.L < 0.9) ?? scored[0];
  const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  const accent = scored
    .filter((c) => c.hex !== dominant.hex && c.lch.C > 0.05 && (dominant.lch.C < 0.03 || hueGap(c.lch.h, dominant.lch.h) > 25))
    .sort((x, y) => y.lch.C - x.lch.C)[0];
  return { dominant: dominant.hex, accent: accent?.hex ?? null };
}
