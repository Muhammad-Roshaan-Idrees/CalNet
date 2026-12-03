import type { ActivityLevel, UserProfile, WeightGoal } from '@/features/profile/profile-types';

import type { NutritionTargets } from '../nutrition-types';

/** Standard activity multipliers applied to BMR to estimate maintenance calories. */
export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  veryActive: 1.9,
};

const GOAL_CALORIE_ADJUSTMENT: Record<WeightGoal, number> = {
  lose: -500,
  maintain: 0,
  gain: 300,
};

/** Grams of protein per kg of body weight; higher while losing to protect lean mass. */
const PROTEIN_GRAMS_PER_KG: Record<WeightGoal, number> = {
  lose: 1.8,
  maintain: 1.6,
  gain: 1.6,
};

const FAT_SHARE_OF_CALORIES = 0.25;
const CALORIES_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const;
const MINIMUM_DAILY_CALORIES = { female: 1200, male: 1500 } as const;

export function getAgeInYears(dateOfBirth: string, today: Date = new Date()): number {
  const birth = new Date(`${dateOfBirth}T00:00:00`);
  let age = today.getFullYear() - birth.getFullYear();
  const hasHadBirthdayThisYear =
    today.getMonth() > birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());
  if (!hasHadBirthdayThisYear) age -= 1;
  return age;
}

/** Mifflin–St Jeor basal metabolic rate (WBS 3.5.1.2). */
export function calculateBmr(profile: UserProfile): number {
  const age = getAgeInYears(profile.dateOfBirth);
  const sexConstant = profile.sex === 'male' ? 5 : -161;
  return 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * age + sexConstant;
}

export function calculateMaintenanceCalories(profile: UserProfile): number {
  return calculateBmr(profile) * ACTIVITY_MULTIPLIERS[profile.activityLevel];
}

/** Suggested daily targets (WBS 3.5.1.4–3.5.1.5). Rounded to friendly numbers. */
export function calculateSuggestedTargets(profile: UserProfile): NutritionTargets {
  const adjusted = calculateMaintenanceCalories(profile) + GOAL_CALORIE_ADJUSTMENT[profile.goal];
  const calories = roundTo(Math.max(adjusted, MINIMUM_DAILY_CALORIES[profile.sex]), 10);

  const proteinGrams = Math.round(profile.weightKg * PROTEIN_GRAMS_PER_KG[profile.goal]);
  const fatGrams = Math.round((calories * FAT_SHARE_OF_CALORIES) / CALORIES_PER_GRAM.fat);
  const remainingCalories =
    calories - proteinGrams * CALORIES_PER_GRAM.protein - fatGrams * CALORIES_PER_GRAM.fat;
  const carbsGrams = Math.max(0, Math.round(remainingCalories / CALORIES_PER_GRAM.carbs));

  return { calories, proteinGrams, carbsGrams, fatGrams };
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

/** Identifies the formula set stored with each profile, so targets can be recalculated later. */
export const FORMULA_VERSION = 'mifflin-st-jeor-v1';

export type NutritionPlan = {
  /** Energy used at complete rest (kcal/day). */
  bmrKcal: number;
  /** Energy used with the chosen activity level (kcal/day). */
  maintenanceKcal: number;
  /** Daily targets adjusted for the goal. */
  targets: NutritionTargets;
};

/** Everything the app recommends for a profile, rounded the way it is stored. */
export function calculatePlan(profile: UserProfile): NutritionPlan {
  return {
    bmrKcal: Math.round(calculateBmr(profile)),
    maintenanceKcal: Math.round(calculateMaintenanceCalories(profile)),
    targets: calculateSuggestedTargets(profile),
  };
}

/** Stand-in until the account's own targets have loaded. */
export const DEFAULT_TARGETS: NutritionTargets = { calories: 2000, proteinGrams: 120, carbsGrams: 230, fatGrams: 60 };
