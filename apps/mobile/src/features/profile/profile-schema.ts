import { z } from 'zod';

/** Height and weight as typed (text), parsed and range-checked here. Metric values. */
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

/** Personal details form (FR-UA-01): name and country required, the rest optional. */
export const personalDetailsSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.').max(80, 'Use 80 characters or fewer.'),
  phone: z
    .string()
    .trim()
    .refine((value) => value === '' || /^\+?[\d\s()-]{7,20}$/.test(value), 'Enter a valid phone number, like +92 300 1234567.'),
  country: z.string().trim().min(1, 'Choose your country.'),
  city: z.string().trim().max(60, 'Use 60 characters or fewer.'),
});

export type PersonalDetailsValues = z.infer<typeof personalDetailsSchema>;

export function parseDecimal(value: string): number {
  return Number(value.replace(',', '.'));
}

function isNumberInRange(value: string, minimum: number, maximum: number): boolean {
  const parsed = parseDecimal(value);
  return Number.isFinite(parsed) && parsed >= minimum && parsed <= maximum;
}
