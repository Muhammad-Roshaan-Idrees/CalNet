export type BiologicalSex = 'female' | 'male';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'veryActive';

export type WeightGoal = 'lose' | 'maintain' | 'gain';

/** Optional, for the profile only (FR-UA-01.5). Calorie maths uses `BiologicalSex`. */
export type Gender = 'female' | 'male' | 'nonBinary' | 'preferNotToSay';

export const GENDER_OPTIONS: readonly { value: Gender; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'nonBinary', label: 'Non-binary' },
  { value: 'preferNotToSay', label: 'Prefer not to say' },
];

/** Contact and identity details shown on the profile (FR-UA-01). */
export type PersonalDetails = {
  gender: Gender | null;
  phone: string | null;
  country: string | null;
  city: string | null;
  avatarUrl: string | null;
};

export type TargetsSource = 'recommended' | 'custom';

export type UserProfile = {
  /** ISO date, YYYY-MM-DD. */
  dateOfBirth: string;
  sex: BiologicalSex;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: WeightGoal;
};

export const ACTIVITY_LEVEL_OPTIONS: readonly { value: ActivityLevel; label: string; description: string }[] = [
  { value: 'sedentary', label: 'Mostly sitting', description: 'Desk job, little exercise' },
  { value: 'light', label: 'Lightly active', description: 'Walks or light exercise 1–3 days a week' },
  { value: 'moderate', label: 'Moderately active', description: 'Exercise 3–5 days a week' },
  { value: 'active', label: 'Very active', description: 'Hard exercise 6–7 days a week' },
  { value: 'veryActive', label: 'Athlete', description: 'Physical job or training twice a day' },
];

export const GOAL_OPTIONS: readonly { value: WeightGoal; label: string }[] = [
  { value: 'lose', label: 'Lose weight' },
  { value: 'maintain', label: 'Maintain' },
  { value: 'gain', label: 'Gain weight' },
];

export const SEX_OPTIONS: readonly { value: BiologicalSex; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  
];
