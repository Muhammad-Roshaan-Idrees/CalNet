import { z } from 'zod';

import type { ChoiceOption, SegmentOption } from '@/components/ui';

export const MIN_AGE = 13;
export const MAX_AGE = 100;

/** Mifflin–St Jeor needs biological sex; the formula differs by 166 kcal between the two. */
export const SEX_OPTIONS = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
] as const satisfies readonly SegmentOption<string>[];

export const GOAL_OPTIONS = [
  { value: 'lose', label: 'Lose weight' },
  { value: 'maintain', label: 'Maintain' },
  { value: 'gain', label: 'Build muscle' },
] as const satisfies readonly SegmentOption<string>[];

/** Multipliers applied to BMR to estimate maintenance calories (WBS 3.5.1.3). */
export const ACTIVITY_OPTIONS = [
  { value: 'light', label: 'Light', description: 'Mostly seated, little exercise', multiplier: 1.2 },
  { value: 'moderate', label: 'Moderate', description: 'Active 3 to 4 days a week', multiplier: 1.55 },
  { value: 'very_active', label: 'Very active', description: 'Training most days', multiplier: 1.725 },
] as const satisfies readonly (ChoiceOption<string> & { multiplier: number })[];

type Sex = (typeof SEX_OPTIONS)[number]['value'];
type Goal = (typeof GOAL_OPTIONS)[number]['value'];
type ActivityLevel = (typeof ACTIVITY_OPTIONS)[number]['value'];

function ageOn(dateOfBirth: Date, today: Date) {
  let age = today.getFullYear() - dateOfBirth.getFullYear();
  const birthdayPassed =
    today.getMonth() > dateOfBirth.getMonth() ||
    (today.getMonth() === dateOfBirth.getMonth() && today.getDate() >= dateOfBirth.getDate());
  if (!birthdayPassed) age -= 1;
  return age;
}

/** Accepts "YYYY-MM-DD" and rejects impossible dates such as 31 February. */
const dateOfBirthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter your full date of birth')
  .refine((value) => {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }, 'Enter a real date')
  .refine((value) => {
    const [year, month, day] = value.split('-').map(Number);
    const age = ageOn(new Date(year, month - 1, day), new Date());
    return age >= MIN_AGE && age <= MAX_AGE;
  }, `You need to be between ${MIN_AGE} and ${MAX_AGE} years old`);

function measurement(label: string, unit: string, min: number, max: number) {
  return z
    .string()
    .trim()
    .min(1, `Enter your ${label}`)
    .transform(Number)
    .pipe(
      z
        .number(`Enter your ${label} as a number`)
        .min(min, `Enter a ${label} between ${min} and ${max} ${unit}`)
        .max(max, `Enter a ${label} between ${min} and ${max} ${unit}`),
    );
}

export const profileSchema = z.object({
  dateOfBirth: dateOfBirthSchema,
  sex: z.enum(SEX_OPTIONS.map((option) => option.value) as [Sex, ...Sex[]], 'Choose one'),
  heightCm: measurement('height', 'cm', 100, 250),
  weightKg: measurement('weight', 'kg', 30, 300),
  goal: z.enum(GOAL_OPTIONS.map((option) => option.value) as [Goal, ...Goal[]]),
  activityLevel: z.enum(
    ACTIVITY_OPTIONS.map((option) => option.value) as [ActivityLevel, ...ActivityLevel[]],
  ),
});

export type ProfileFormValues = z.input<typeof profileSchema>;
export type ProfileData = z.output<typeof profileSchema>;
