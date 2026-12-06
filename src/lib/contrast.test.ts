import { describe, expect, it } from 'vitest';
import { contrastRatio, fixContrast, formatRatio, luminance, readableOn, wcag } from './contrast';

describe('WCAG contrast', () => {
  it('computes luminance endpoints', () => {
    expect(luminance('#000000')).toBe(0);
    expect(luminance('#FFFFFF')).toBeCloseTo(1, 10);
  });
  it('gives 21:1 for black on white, symmetric', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 10);
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 10);
    expect(contrastRatio('#777777', '#777777')).toBe(1);
  });
  it('matches published reference ratios', () => {
    // #767676 on white is the classic "just passes AA" grey (4.54:1)
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#0000FF', '#FFFFFF')).toBeCloseTo(8.59, 2);
  });
  it('applies AA/AAA thresholds for normal and large text', () => {
    const pass = wcag('#767676', '#FFFFFF');
    expect(pass).toMatchObject({ aaNormal: true, aaLarge: true, aaaNormal: false, aaaLarge: true });
    const fail = wcag('#777777', '#FFFFFF');
    expect(fail).toMatchObject({ aaNormal: false, aaLarge: true, aaaNormal: false, aaaLarge: false });
    expect(wcag('#949494', '#FFFFFF').aaLarge).toBe(true); // 3.03:1
    expect(wcag('#959595', '#FFFFFF').aaLarge).toBe(false); // 2.96:1
    expect(wcag('#000000', '#FFFFFF').aaaNormal).toBe(true);
  });
  it('never rounds a failing ratio up to a pass', () => {
    expect(formatRatio(4.4999)).toBe('4.49:1');
  });
  it('fixes contrast with a minimal lightness change', () => {
    const fixed = fixContrast('#7A9CC6', '#FFFFFF', 4.5)!;
    expect(contrastRatio(fixed, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(fixContrast('#000000', '#FFFFFF')).toBe('#000000');
    expect(readableOn('#FFFF00')).toBe('#111111');
    expect(readableOn('#000080')).toBe('#FFFFFF');
  });
});
