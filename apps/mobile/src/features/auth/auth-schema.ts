import { z } from 'zod';

/** FR-05: passwords need at least 8 characters. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;
export const OTP_LENGTH = 6;

const emailField = z.string().trim().min(1, 'Enter your email.').email('Enter a valid email.');

const newPasswordField = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(PASSWORD_MAX_LENGTH, `Use ${PASSWORD_MAX_LENGTH} characters or fewer.`);

export const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password.'),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.').max(80, 'Use 80 characters or fewer.'),
  email: emailField,
  password: newPasswordField,
  hasAcceptedTerms: z.boolean().refine((isAccepted) => isAccepted, 'Accept the terms to continue.'),
});

export const emailOnlySchema = z.object({
  email: emailField,
});

export const newPasswordSchema = z
  .object({
    password: newPasswordField,
    confirmPassword: z.string().min(1, 'Re-enter your password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords don’t match.',
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    password: newPasswordField,
    confirmPassword: z.string().min(1, 'Re-enter your new password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords don’t match.',
  })
  .refine((values) => values.password !== values.currentPassword, {
    path: ['password'],
    message: 'Your new password must be different.',
  });

export const otpSchema = z.string().regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), `Enter the ${OTP_LENGTH}-digit code.`);

/** Keeps digits only and caps the length, so pasted codes like "123 456" work. */
export function sanitizeOtp(input: string): string {
  return input.replace(/\D/g, '').slice(0, OTP_LENGTH);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;
export type EmailOnlyValues = z.infer<typeof emailOnlySchema>;
export type NewPasswordValues = z.infer<typeof newPasswordSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
