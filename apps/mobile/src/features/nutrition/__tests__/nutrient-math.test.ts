import { describe, expect, it } from '@jest/globals';

import { EMPTY_NUTRIENTS, formatCalories, formatGrams, getRemainingCalories, roundNutrients, scaleNutrients, sumNutrients } from '../lib/nutrient-math';

describe('nutrient-math', () => {
  const sample = { calories: 250.4, proteinGrams: 18.26, carbsGrams: 22.14, fatGrams: 9.88 };

  it('scales nutrients by serving factor', () => {
    expect(scaleNutrients({ calories: 200, proteinGrams: 10, carbsGrams: 25, fatGrams: 5 }, 1.5)).toEqual({
      calories: 300,
      proteinGrams: 15,
      carbsGrams: 37.5,
      fatGrams: 7.5,
    });
  });

  it('sums a list of entries and returns zero for empty list', () => {
    expect(sumNutrients([])).toEqual(EMPTY_NUTRIENTS);
    expect(
      sumNutrients([
        { calories: 100, proteinGrams: 5, carbsGrams: 10, fatGrams: 3 },
        { calories: 250, proteinGrams: 20, carbsGrams: 15, fatGrams: 8 },
      ]),
    ).toEqual({ calories: 350, proteinGrams: 25, carbsGrams: 25, fatGrams: 11 });
  });

  it('rounds calories to whole numbers and grams to 1 decimal', () => {
    expect(roundNutrients(sample)).toEqual({
      calories: 250,
      proteinGrams: 18.3,
      carbsGrams: 22.1,
      fatGrams: 9.9,
    });
  });

  it('formats grams and calories consistently', () => {
    expect(formatGrams(4.26)).toBe('4.3 g');
    expect(formatGrams(14.6)).toBe('15 g');
    expect(formatCalories(1849.6)).toContain('kcal');
  });

  it('computes remaining calories against target (can be negative)', () => {
    const target = { calories: 2000, proteinGrams: 120, carbsGrams: 230, fatGrams: 60 };
    expect(getRemainingCalories({ calories: 1500.4, proteinGrams: 0, carbsGrams: 0, fatGrams: 0 }, target)).toBe(500);
    expect(getRemainingCalories({ calories: 2150, proteinGrams: 0, carbsGrams: 0, fatGrams: 0 }, target)).toBe(-150);
  });
});
