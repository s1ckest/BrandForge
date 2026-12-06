import { describe, expect, it } from 'vitest';
import { hexToOklch } from './color';
import { contrastRatio } from './contrast';
import { generatePalette, HARMONIES, makeSwatches, moveItem, regeneratePalette } from './palette';
import { classifyExtracted, extractColors } from './quantize';
import { accessiblePairs } from './project';
import { sampleProjects } from './samples';
import { PAIRINGS, rankPairings } from './typography';

const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

describe('generatePalette', () => {
  const base = '#2F6FD0';
  const h = hexToOklch(base).h;

  it('returns five valid hex colors for every harmony, primary unchanged', () => {
    for (const { id } of HARMONIES) {
      const p = generatePalette(base, id);
      expect(p).toHaveLength(5);
      p.forEach((c) => expect(c).toMatch(/^#[0-9A-F]{6}$/));
      expect(p[0]).toBe(base);
    }
  });
  it('rotates hues according to the harmony', () => {
    expect(hueGap(hexToOklch(generatePalette(base, 'complementary')[2]).h, h + 180)).toBeLessThan(4);
    const tri = generatePalette(base, 'triadic');
    expect(hueGap(hexToOklch(tri[1]).h, h + 120)).toBeLessThan(4);
    expect(hueGap(hexToOklch(tri[2]).h, h + 240)).toBeLessThan(4);
    const ana = generatePalette(base, 'analogous');
    expect(hueGap(hexToOklch(ana[1]).h, h - 30)).toBeLessThan(4);
    expect(hueGap(hexToOklch(ana[2]).h, h + 30)).toBeLessThan(4);
  });
  it('keeps monochromatic palettes on one hue with distinct lightness', () => {
    const mono = generatePalette(base, 'monochromatic').slice(0, 3).map(hexToOklch);
    mono.forEach((c) => expect(hueGap(c.h, h)).toBeLessThan(4));
    expect(new Set(mono.map((c) => c.L.toFixed(2))).size).toBe(3);
  });
  it('always produces Light/Dark neutrals that pass AAA together', () => {
    for (const b of ['#FFD400', '#111111', '#E4572E', '#9B5DE5', '#FFFFFF']) {
      for (const { id } of HARMONIES) {
        const p = generatePalette(b, id);
        expect(contrastRatio(p[3], p[4])).toBeGreaterThanOrEqual(7);
      }
    }
  });
});

describe('regeneratePalette', () => {
  const sw = makeSwatches(generatePalette('#2F6FD0', 'analogous'));
  it('keeps locked swatches and is deterministic per seed', () => {
    const locked = sw.map((s, i) => ({ ...s, locked: i === 0 || i === 2 }));
    const a = regeneratePalette(locked, 'analogous', 42);
    expect(a[0]).toEqual(locked[0]);
    expect(a[2]).toEqual(locked[2]);
    expect(a.map((s) => s.id)).toEqual(locked.map((s) => s.id));
    expect(regeneratePalette(locked, 'analogous', 42)).toEqual(a);
    expect(regeneratePalette(locked, 'analogous', 43)[1].hex).not.toBe(a[1].hex);
  });
  it('reorders with moveItem', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
  });
});

describe('extractColors (k-means in OKLab)', () => {
  const px = (hex: string, n: number) => {
    const v = parseInt(hex.slice(1), 16);
    return Array.from({ length: n }, () => [(v >> 16) & 255, (v >> 8) & 255, v & 255, 255]).flat();
  };
  it('recovers the input colors and their proportions', () => {
    const img = [...px('#FFFFFF', 600), ...px('#1D4ED8', 300), ...px('#F59E0B', 100)];
    const out = extractColors(img, 3);
    expect(out.map((c) => c.hex)).toEqual(['#FFFFFF', '#1D4ED8', '#F59E0B']);
    expect(out.map((c) => +c.weight.toFixed(2))).toEqual([0.6, 0.3, 0.1]);
  });
  it('ignores transparent pixels and copes with fewer colors than k', () => {
    const img = [...px('#10B981', 50), ...Array(40).fill(0)];
    expect(extractColors(img, 6)).toEqual([{ hex: '#10B981', weight: 1 }]);
    expect(extractColors([0, 0, 0, 0], 4)).toEqual([]);
  });
  it('picks a chromatic dominant over a larger white background, and a distinct accent', () => {
    const img = [...px('#FFFFFF', 700), ...px('#1D4ED8', 250), ...px('#F59E0B', 50)];
    expect(classifyExtracted(extractColors(img, 3))).toEqual({ dominant: '#1D4ED8', accent: '#F59E0B' });
  });
  it('prefers the larger brand color when two are similarly vivid', () => {
    const img = [...px('#FFFFFF', 600), ...px('#0F5E4B', 260), ...px('#F2994A', 130), ...px('#85ADA3', 2)];
    const out = extractColors(img, 4);
    expect(out.map((c) => c.hex)).toEqual(['#FFFFFF', '#0F5E4B', '#F2994A']); // 0.2% sliver dropped
    expect(classifyExtracted(out)).toEqual({ dominant: '#0F5E4B', accent: '#F2994A' });
  });
  it('clusters noisy pixels around their true centers', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 16;
    const noisy: number[] = [];
    for (let i = 0; i < 500; i++) noisy.push(220 + rnd(), 40 + rnd(), 40 + rnd(), 255, 30 + rnd(), 60 + rnd(), 200 + rnd(), 255);
    const out = extractColors(noisy, 2);
    expect(out).toHaveLength(2);
    const reds = out.find((c) => hexToOklch(c.hex).h < 60)!;
    expect(contrastRatio(reds.hex, '#DC2828')).toBeLessThan(1.1);
  });
});

describe('typography ranking and samples', () => {
  it('ranks pairings from brief keywords first', () => {
    expect(rankPairings('artisan sourdough bakery', '#B5562B')[0].pairing.id).toBe('craft');
    expect(rankPairings('saas for developers', '#3B4CCA')[0].pairing.id).toBe('tech');
    expect(rankPairings('', '#888888')).toHaveLength(PAIRINGS.length);
  });
  it('builds sample projects with pairings, guidelines and an AAA text pair', () => {
    for (const p of sampleProjects()) {
      expect(p.swatches).toHaveLength(5);
      expect(p.guidelines.map((g) => g.id)).toEqual(['story', 'voice', 'logo', 'color', 'type', 'imagery']);
      expect(accessiblePairs(p)[0].level).toBe('AAA');
    }
    expect(sampleProjects().map((p) => p.pairingId)).toEqual(['craft', 'tech', 'luxe']);
  });
});
