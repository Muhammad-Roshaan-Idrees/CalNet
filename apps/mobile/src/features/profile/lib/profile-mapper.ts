import type { Account } from '@/features/auth/auth-types';
import type { NutritionTargets } from '@/features/nutrition/nutrition-types';
import type { ProfileRow } from '@/lib/supabase/database.types';

import type { UserProfile } from '../profile-types';

/** Builds the app's account from a `profiles` row. Incomplete setups have a null profile. */
export function toAccount(row: ProfileRow, email: string, fallbackName = ''): Account {
  return {
    id: row.id,
    email,
    fullName: row.full_name || fallbackName,
    profile: toUserProfile(row),
    targets: toTargets(row),
  };
}

function toUserProfile(row: ProfileRow): UserProfile | null {
  if (
    !row.setup_completed_at ||
    !row.date_of_birth ||
    !row.sex ||
    row.height_cm === null ||
    row.weight_kg === null ||
    !row.activity_level ||
    !row.goal
  ) {
    return null;
  }
  return {
    dateOfBirth: row.date_of_birth,
    sex: row.sex,
    heightCm: Number(row.height_cm),
    weightKg: Number(row.weight_kg),
    activityLevel: row.activity_level,
    goal: row.goal,
  };
}

function toTargets(row: ProfileRow): NutritionTargets | null {
  if (
    row.calorie_target === null ||
    row.protein_target_g === null ||
    row.carbs_target_g === null ||
    row.fat_target_g === null
  ) {
    return null;
  }
  return {
    calories: row.calorie_target,
    proteinGrams: row.protein_target_g,
    carbsGrams: row.carbs_target_g,
    fatGrams: row.fat_target_g,
  };
}

/** Columns written when profile setup finishes. */
export function toProfileSetupUpdate(profile: UserProfile, targets: NutritionTargets, completedAt: string) {
  return {
    date_of_birth: profile.dateOfBirth,
    sex: profile.sex,
    height_cm: profile.heightCm,
    weight_kg: profile.weightKg,
    activity_level: profile.activityLevel,
    goal: profile.goal,
    ...toTargetsUpdate(targets),
    setup_completed_at: completedAt,
  } satisfies Partial<ProfileRow>;
}

export function toTargetsUpdate(targets: NutritionTargets) {
  return {
    calorie_target: Math.round(targets.calories),
    protein_target_g: Math.round(targets.proteinGrams),
    carbs_target_g: Math.round(targets.carbsGrams),
    fat_target_g: Math.round(targets.fatGrams),
  } satisfies Partial<ProfileRow>;
}

/** The account is usable once both the profile and its targets exist. */
export function isSetupComplete(account: Account | null): boolean {
  return Boolean(account?.profile && account.targets);
}
