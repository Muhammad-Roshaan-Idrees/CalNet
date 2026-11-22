import { z } from 'zod';

/** WBS 3.3.3.3: passwords must be at least 12 characters. */
export const PASSWORD_MIN_LENGTH = 12;

export const signUpSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Enter your full name')
    .max(80, 'Use 80 characters or fewer'),
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email, like name@example.com')),
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
    .max(128, 'Use 128 characters or fewer'),
  acceptedTerms: z.literal(true, 'Accept the terms to create your account'),
});

/** What the form holds while editing (terms starts unchecked). */
export type SignUpFormValues = z.input<typeof signUpSchema>;
/** What a valid submission contains, ready for the auth service. */
export type SignUpData = z.output<typeof signUpSchema>;
