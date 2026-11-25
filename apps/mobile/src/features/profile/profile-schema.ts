import { z } from 'zod';

import { getAgeInYears } from '@/features/nutrition/lib/nutrition-targets';

const MINIMUM_AGE = 13;
const MAXIMUM_AGE = 100;

/** Raw text values from the setup form; numbers are parsed and range-checked here. */
export const aboutYouSchema = z
  .object({
    sex: z.enum(['female', 'male'], { error: 'Choose one — it changes how we calculate your energy needs.' }),
    birthDay: z.string().regex(/^\d{1,2}$/, 'Enter a day.'),
    birthMonth: z.string().regex(/^\d{1,2}$/, 'Enter a month.'),
    birthYear: z.string().regex(/^\d{4}$/, 'Enter a 4-digit year.'),
  })
  .superRefine((values, context) => {
    const dateOfBirth = toIsoDate(values.birthYear, values.birthMonth, values.birthDay);
    if (!dateOfBirth) {
      context.addIssue({ code: 'custom', path: ['birthDay'], message: 'That date doesn’t exist.' });
      return;
    }
    const age = getAgeInYears(dateOfBirth);
    if (age < MINIMUM_AGE || age > MAXIMUM_AGE) {
      context.addIssue({
        code: 'custom',
        path: ['birthDay'],
        message: `CalNet is for people aged ${MINIMUM_AGE}–${MAXIMUM_AGE}.`,
      });
    }
  });

export const bodySchema = z.object({
  heightCm: z
    .string()
    .min(1, 'Enter your height.')
    .refine((value) => isNumberInRange(value, 100, 250), 'Enter a height between 100 and 250 cm.'),
  weightKg: z
    .string()
    .min(1, 'Enter your weight.')
    .refine((value) => isNumberInRange(value, 30, 300), 'Enter a weight between 30 and 300 kg.'),
});

/** Returns YYYY-MM-DD, or null if the parts don't form a real calendar date. */
export function toIsoDate(year: string, month: string, day: string): string | null {
  const yearNumber = Number(year);
  const monthNumber = Number(month);
  const dayNumber = Number(day);
  const date = new Date(yearNumber, monthNumber - 1, dayNumber);
  const isRealDate =
    date.getFullYear() === yearNumber && date.getMonth() === monthNumber - 1 && date.getDate() === dayNumber;
  if (!isRealDate) return null;
  return `${year.padStart(4, '0')}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

function isNumberInRange(value: string, minimum: number, maximum: number): boolean {
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) && parsed >= minimum && parsed <= maximum;
}
