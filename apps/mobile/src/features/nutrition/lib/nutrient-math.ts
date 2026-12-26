import type { Nutrients, NutritionTargets } from '../nutrition-types';

export const EMPTY_NUTRIENTS: Nutrients = { calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0 };

/** WBS 3.5.5.1: quantity-based calculation. */
export function scaleNutrients(nutrients: Nutrients, factor: number): Nutrients {
  return {
    calories: nutrients.calories * factor,
    proteinGrams: nutrients.proteinGrams * factor,
    carbsGrams: nutrients.carbsGrams * factor,
    fatGrams: nutrients.fatGrams * factor,
  };
}

export function sumNutrients(list: readonly Nutrients[]): Nutrients {
  return list.reduce<Nutrients>(
    (total, item) => ({
      calories: total.calories + item.calories,
      proteinGrams: total.proteinGrams + item.proteinGrams,
      carbsGrams: total.carbsGrams + item.carbsGrams,
      fatGrams: total.fatGrams + item.fatGrams,
    }),
    EMPTY_NUTRIENTS,
  );
}

/** Calories to whole numbers, grams to one decimal — what the UI shows and stores. */
export function roundNutrients(nutrients: Nutrients): Nutrients {
  return {
    calories: Math.round(nutrients.calories),
    proteinGrams: Math.round(nutrients.proteinGrams * 10) / 10,
    carbsGrams: Math.round(nutrients.carbsGrams * 10) / 10,
    fatGrams: Math.round(nutrients.fatGrams * 10) / 10,
  };
}

export function formatGrams(grams: number): string {
  return `${grams >= 10 ? Math.round(grams) : Math.round(grams * 10) / 10} g`;
}

export function formatCalories(calories: number): string {
  return `${Math.round(calories).toLocaleString()} kcal`;
}

export type MacroKey = 'proteinGrams' | 'carbsGrams' | 'fatGrams';

export const MACROS: readonly { key: MacroKey; label: string; colorKey: 'protein' | 'carbs' | 'fat' }[] = [
  { key: 'proteinGrams', label: 'Protein', colorKey: 'protein' },
  { key: 'carbsGrams', label: 'Carbs', colorKey: 'carbs' },
  { key: 'fatGrams', label: 'Fat', colorKey: 'fat' },
];

/** WBS 3.5.5.6: comparison against targets. */
export function getRemainingCalories(consumed: Nutrients, targets: NutritionTargets): number {
  return Math.round(targets.calories - consumed.calories);
}

export function getMacroRebalanceHint(consumed: Nutrients, targets: NutritionTargets): string | null {
  const caloriesLeft = Math.round(targets.calories - consumed.calories);
  if (caloriesLeft <= 0) return null;
  const fatOver = Math.round(consumed.fatGrams - targets.fatGrams);
  const carbsOver = Math.round(consumed.carbsGrams - targets.carbsGrams);
  const proteinLeft = Math.max(0, Math.round(targets.proteinGrams - consumed.proteinGrams));
  if (fatOver > 0) {
    const adjustedCarbs = Math.max(0, Math.round((caloriesLeft - proteinLeft * 4) / 4));
    const extraKcal = fatOver * 9;
    return `Fat is ${fatOver} g over (+${extraKcal} kcal). Aim for ~${proteinLeft} g protein and ~${adjustedCarbs} g carbs, and keep fats light.`;
  }
  if (carbsOver > 0) {
    const adjustedFat = Math.max(0, Math.round((caloriesLeft - proteinLeft * 4) / 9));
    const extraKcal = carbsOver * 4;
    return `Carbs are ${carbsOver} g over (+${extraKcal} kcal). Aim for ~${proteinLeft} g protein and ~${adjustedFat} g fat for the rest of the day.`;
  }
  return null;
}
