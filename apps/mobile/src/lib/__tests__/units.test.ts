import { describe, expect, it } from '@jest/globals';

import { cmToFeetInches, feetInchesToCm, formatHeight, formatWeight, kgToLb, lbToKg } from '../units';

describe('units', () => {
  it('converts weight both ways', () => {
    expect(kgToLb(70)).toBeCloseTo(154.32, 1);
    expect(lbToKg(kgToLb(70))).toBeCloseTo(70, 6);
  });

  it('converts height both ways', () => {
    expect(cmToFeetInches(180)).toEqual({ feet: 5, inches: 11 });
    expect(feetInchesToCm(5, 11)).toBeCloseTo(180.34, 1);
  });

  it('formats for display without changing stored values', () => {
    expect(formatWeight(64.46, 'metric')).toBe('64.5 kg');
    expect(formatWeight(70, 'imperial')).toBe('154 lb');
    expect(formatHeight(163, 'metric')).toBe('163 cm');
    expect(formatHeight(163, 'imperial')).toBe('5′ 4″');
  });
});
