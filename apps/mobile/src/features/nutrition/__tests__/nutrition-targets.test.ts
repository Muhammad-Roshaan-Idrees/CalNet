import { describe, expect, it } from '@jest/globals';

import type { UserProfile } from '@/features/profile/profile-types';

import { calculateBmr, calculateMaintenanceCalories, calculatePlan, calculateSuggestedTargets, getAgeInYears } from '../lib/nutrition-targets';

const baseProfile: UserProfile = {
  dateOfBirth: '2000-06-15',
  sex: 'male',
  heightCm: 175,
  weightKg: 75,
  activityLevel: 'moderate',
  goal: 'maintain',
};

describe('nutrition-targets', () => {
  it('calculates age accurately before and after birthday', () => {
    expect(getAgeInYears('2000-06-15', new Date('2026-06-14T12:00:00'))).toBe(25);
    expect(getAgeInYears('2000-06-15', new Date('2026-06-15T12:00:00'))).toBe(26);
  });

  it('calculates Mifflin-St Jeor BMR and maintenance calories', () => {
    const bmr = calculateBmr(baseProfile);
    expect(bmr).toBeGreaterThan(1500);
    expect(calculateMaintenanceCalories(baseProfile)).toBeCloseTo(bmr * 1.55, 5);
  });

  it('enforces safe minimum daily calories', () => {
    const tinyFemale: UserProfile = { ...baseProfile, sex: 'female', heightCm: 145, weightKg: 40, activityLevel: 'sedentary', goal: 'lose' };
    expect(calculateSuggestedTargets(tinyFemale).calories).toBeGreaterThanOrEqual(1200);
  });

  it('gives higher protein per kg when losing weight vs maintaining', () => {
    const lose = calculateSuggestedTargets({ ...baseProfile, goal: 'lose' });
    const maintain = calculateSuggestedTargets({ ...baseProfile, goal: 'maintain' });
    expect(lose.proteinGrams).toBeGreaterThan(maintain.proteinGrams);
    expect(lose.calories).toBeLessThan(maintain.calories);
  });

  it('returns rounded plan matching targets', () => {
    const plan = calculatePlan(baseProfile);
    expect(plan.bmrKcal).toBe(Math.round(calculateBmr(baseProfile)));
    expect(plan.targets).toEqual(calculateSuggestedTargets(baseProfile));
  });
});
