import type { Account } from '@/features/auth/auth-types';
import type { NutritionTargets } from '@/features/nutrition/nutrition-types';
import type { ProfileRow } from '@/lib/supabase/database.types';

import {
  GENDER_OPTIONS,
  type ActivityLevel,
  type BiologicalSex,
  type Gender,
  type PersonalDetails,
  type UserProfile,
  type WeightGoal,
} from '../profile-types';

export const PROFILE_SELECT_COLUMNS =
  'id, full_name, date_of_birth, sex, height_cm, weight_kg, activity_level, goal, calorie_target, protein_target_g, carbs_target_g, fat_target_g, country, city, phone, avatar_url, setup_completed_at, email, gender, bmr_kcal, maintenance_kcal, targets_source, targets_updated_at, formula_version, created_at, updated_at' as const;

export type MappedProfileRow = Pick<
  ProfileRow,
  | 'id'
  | 'full_name'
  | 'date_of_birth'
  | 'sex'
  | 'height_cm'
  | 'weight_kg'
  | 'activity_level'
  | 'goal'
  | 'calorie_target'
  | 'protein_target_g'
  | 'carbs_target_g'
  | 'fat_target_g'
  | 'country'
  | 'city'
  | 'phone'
  | 'avatar_url'
  | 'setup_completed_at'
  | 'email'
  | 'gender'
  | 'bmr_kcal'
  | 'maintenance_kcal'
  | 'targets_source'
  | 'targets_updated_at'
  | 'formula_version'
  | 'created_at'
  | 'updated_at'
>;

/** Builds the app's account from a `profiles` row. Incomplete setups have a null profile. */
export function toAccount(row: MappedProfileRow, email: string, fallbackName = ''): Account {
  return {
    id: row.id,
    email,
    fullName: row.full_name || fallbackName,
    details: toDetails(row),
    profile: toUserProfile(row),
    targets: toTargets(row),
    targetsSource: row.targets_source === 'custom' ? 'custom' : 'recommended',
    createdAt: row.created_at ?? null,
  };
}

export function emptyDetails(): PersonalDetails {
  return { gender: null, phone: null, country: null, city: null, avatarUrl: null };
}

/** A brand-new account before anything has loaded from the server. */
export function blankAccount(id: string, email: string, fullName = ''): Account {
  return {
    id,
    email,
    fullName,
    details: emptyDetails(),
    profile: null,
    targets: null,
    targetsSource: 'recommended',
    createdAt: null,
  };
}

function toDetails(row: MappedProfileRow): PersonalDetails {
  return {
    gender: toGender(row.gender),
    phone: row.phone ?? null,
    country: row.country ?? null,
    city: row.city ?? null,
    avatarUrl: row.avatar_url ?? null,
  };
}

/** Older rows may hold free-text gender values; anything unknown is treated as unset. */
function toGender(value: string | null | undefined): Gender | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase().replace(/[\s_-]/g, '');
  const match = GENDER_OPTIONS.find((option) => option.value.toLowerCase() === normalized);
  if (match) return match.value;
  if (normalized === 'prefernottosay') return 'preferNotToSay';
  return null;
}

function isBiologicalSex(value: string): value is BiologicalSex {
  return value === 'female' || value === 'male';
}

function isActivityLevel(value: string): value is ActivityLevel {
  return (
    value === 'sedentary' ||
    value === 'light' ||
    value === 'moderate' ||
    value === 'active' ||
    value === 'veryActive'
  );
}

function isWeightGoal(value: string): value is WeightGoal {
  return value === 'lose' || value === 'maintain' || value === 'gain';
}

function toUserProfile(row: MappedProfileRow): UserProfile | null {
  if (
    !row.setup_completed_at ||
    !row.date_of_birth ||
    !row.sex ||
    !isBiologicalSex(row.sex) ||
    row.height_cm === null ||
    row.weight_kg === null ||
    !row.activity_level ||
    !isActivityLevel(row.activity_level) ||
    !row.goal ||
    !isWeightGoal(row.goal)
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

function toTargets(row: MappedProfileRow): NutritionTargets | null {
  if (
    row.calorie_target === null ||
    row.protein_target_g === null ||
    row.carbs_target_g === null ||
    row.fat_target_g === null
  ) {
    return null;
  }
  return {
    calories: Number(row.calorie_target),
    proteinGrams: Number(row.protein_target_g),
    carbsGrams: Number(row.carbs_target_g),
    fatGrams: Number(row.fat_target_g),
  };
}

/** Database columns for a set of targets, rounded to whole numbers. */
export function toTargetsColumns(targets: NutritionTargets) {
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

/** What a profile edit may change, in app terms. */
export type AccountChanges = {
  fullName?: string;
  details?: Partial<PersonalDetails>;
  profile?: Partial<UserProfile>;
  targets?: NutritionTargets;
  targetsSource?: Account['targetsSource'];
  bmrKcal?: number;
  maintenanceKcal?: number;
};

/** Applies an edit to the local account, exactly as the server will once it syncs. */
export function applyAccountChanges(account: Account, changes: AccountChanges): Account {
  return {
    ...account,
    fullName: changes.fullName ?? account.fullName,
    details: { ...account.details, ...changes.details },
    profile: account.profile && changes.profile ? { ...account.profile, ...changes.profile } : account.profile,
    targets: changes.targets ?? account.targets,
    targetsSource: changes.targetsSource ?? account.targetsSource,
  };
}

/** The `update_my_profile` payload: only keys that changed, in database column names. */
export function toProfileColumns(changes: AccountChanges): Record<string, unknown> {
  const columns: Record<string, unknown> = {};
  if (changes.fullName !== undefined) columns.full_name = changes.fullName.trim();
  const details = changes.details ?? {};
  if ('gender' in details) columns.gender = details.gender ?? '';
  if ('phone' in details) columns.phone = details.phone ?? '';
  if ('country' in details) columns.country = details.country ?? '';
  if ('city' in details) columns.city = details.city ?? '';
  if ('avatarUrl' in details) columns.avatar_url = details.avatarUrl ?? '';
  const profile = changes.profile ?? {};
  if (profile.dateOfBirth !== undefined) columns.date_of_birth = profile.dateOfBirth;
  if (profile.sex !== undefined) columns.sex = profile.sex;
  if (profile.heightCm !== undefined) columns.height_cm = profile.heightCm;
  if (profile.weightKg !== undefined) columns.weight_kg = profile.weightKg;
  if (profile.activityLevel !== undefined) columns.activity_level = profile.activityLevel;
  if (profile.goal !== undefined) columns.goal = profile.goal;
  if (changes.targets) Object.assign(columns, toTargetsColumns(changes.targets));
  if (changes.targetsSource) columns.targets_source = changes.targetsSource;
  if (changes.bmrKcal !== undefined) columns.bmr_kcal = Math.round(changes.bmrKcal);
  if (changes.maintenanceKcal !== undefined) columns.maintenance_kcal = Math.round(changes.maintenanceKcal);
  return columns;
}