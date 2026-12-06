import { describe, expect, it } from 'vitest';
import { describeColor, hexToOklch, hexToRgb, hslToRgb, normalizeHex, oklabToRgb, oklchToHex, rgbToHex, rgbToHsl, rgbToOklab } from './color';

describe('hex/rgb', () => {
  it('parses 6- and 3-digit hex, with or without #', () => {
    expect(hexToRgb('#FF8000')).toEqual({ r: 255, g: 128, b: 0 });
    expect(hexToRgb('0f0')).toEqual({ r: 0, g: 255, b: 0 });
    expect(hexToRgb('#12345')).toBeNull();
    expect(hexToRgb('zzzzzz')).toBeNull();
  });
  it('formats uppercase hex and clamps', () => {
    expect(rgbToHex({ r: 255, g: 128, b: 0 })).toBe('#FF8000');
    expect(rgbToHex({ r: 300, g: -4, b: 15.6 })).toBe('#FF0010');
    expect(normalizeHex('abc')).toBe('#AABBCC');
  });
});

describe('hsl', () => {
  it('matches known values', () => {
    const red = rgbToHsl({ r: 255, g: 0, b: 0 });
    expect(red).toEqual({ h: 0, s: 100, l: 50 });
    const teal = rgbToHsl(hexToRgb('#008080')!);
    expect(teal.h).toBeCloseTo(180, 5);
    expect(teal.s).toBeCloseTo(100, 5);
    expect(teal.l).toBeCloseTo(25.1, 1);
    expect(rgbToHsl({ r: 128, g: 128, b: 128 }).s).toBe(0);
  });
  it('round-trips every 7th color through HSL', () => {
    for (let r = 0; r < 256; r += 51) for (let g = 0; g < 256; g += 37) for (let b = 0; b < 256; b += 29) {
      const hex = rgbToHex({ r, g, b });
      expect(rgbToHex(hslToRgb(rgbToHsl({ r, g, b })))).toBe(hex);
    }
  });
});

describe('oklab / oklch', () => {
  it('matches the reference values for white and pure red', () => {
    const w = rgbToOklab({ r: 255, g: 255, b: 255 });
    expect(w.L).toBeCloseTo(1, 4);
    expect(Math.abs(w.a) + Math.abs(w.b)).toBeLessThan(1e-4);
    // Reference: oklch(0.6279 0.2577 29.23) for #FF0000
    const red = hexToOklch('#FF0000');
    expect(red.L).toBeCloseTo(0.628, 3);
    expect(red.C).toBeCloseTo(0.2577, 3);
    expect(red.h).toBeCloseTo(29.23, 1);
  });
  it('round-trips through OKLab', () => {
    for (const hex of ['#000000', '#FFFFFF', '#3366CC', '#E4572E', '#76B041', '#17BEBB']) {
      expect(rgbToHex(oklabToRgb(rgbToOklab(hexToRgb(hex)!)))).toBe(hex);
    }
  });
  it('gamut-maps by reducing chroma, keeping hue', () => {
    const hex = oklchToHex({ L: 0.7, C: 0.5, h: 150 }); // far outside sRGB
    const back = hexToOklch(hex);
    expect(back.L).toBeCloseTo(0.7, 1);
    expect(Math.abs(back.h - 150)).toBeLessThan(3);
    expect(back.C).toBeLessThan(0.5);
  });
  it('names colors in plain language', () => {
    expect(describeColor('#FFFFFF')).toBe('White');
    expect(describeColor('#1E40AF')).toMatch(/Blue/);
    expect(describeColor('#808080')).toMatch(/Gray/);
  });
});
