import { describe, expect, it } from '@jest/globals';

import { getFieldErrors } from '@/lib/validation';

import {
  changePasswordSchema,
  newPasswordSchema,
  normalizeEmail,
  otpSchema,
  sanitizeOtp,
  signInSchema,
  signUpSchema,
} from '../auth-schema';

const validSignUp = { fullName: 'Ayesha Khan', email: 'ayesha@example.com', password: 'Str0ng!pw', hasAcceptedTerms: true };

describe('signUpSchema', () => {
  it('accepts a complete form', () => {
    expect(getFieldErrors(signUpSchema, validSignUp)).toEqual({});
  });

  it('requires 8+ character passwords (FR-05)', () => {
    expect(getFieldErrors(signUpSchema, { ...validSignUp, password: 'Short1!' }).password).toBe('Use at least 8 characters.');
    expect(getFieldErrors(signUpSchema, { ...validSignUp, password: '12345678' }).password).toBeUndefined();
  });

  it('requires the terms', () => {
    expect(getFieldErrors(signUpSchema, { ...validSignUp, hasAcceptedTerms: false }).hasAcceptedTerms).toBe(
      'Accept the terms to continue.',
    );
  });

  it('validates name and email', () => {
    const errors = getFieldErrors(signUpSchema, { ...validSignUp, fullName: ' ', email: 'not-an-email' });
    expect(errors.fullName).toBe('Enter your full name.');
    expect(errors.email).toBe('Enter a valid email.');
  });

  it('trims the email before checking it', () => {
    expect(getFieldErrors(signUpSchema, { ...validSignUp, email: '  ayesha@example.com  ' }).email).toBeUndefined();
  });
});

describe('signInSchema', () => {
  it('needs both fields', () => {
    const errors = getFieldErrors(signInSchema, { email: '', password: '' });
    expect(errors.email).toBe('Enter your email.');
    expect(errors.password).toBe('Enter your password.');
  });

  it('does not apply the new-password rules to sign in', () => {
    expect(getFieldErrors(signInSchema, { email: 'a@b.co', password: 'x' })).toEqual({});
  });
});

describe('newPasswordSchema', () => {
  it('requires the passwords to match', () => {
    expect(getFieldErrors(newPasswordSchema, { password: 'abcdefgh', confirmPassword: 'abcdefgx' }).confirmPassword).toBe(
      'Passwords don’t match.',
    );
    expect(getFieldErrors(newPasswordSchema, { password: 'abcdefgh', confirmPassword: 'abcdefgh' })).toEqual({});
  });
});

describe('changePasswordSchema', () => {
  it('rejects reusing the current password', () => {
    const errors = getFieldErrors(changePasswordSchema, {
      currentPassword: 'abcdefgh',
      password: 'abcdefgh',
      confirmPassword: 'abcdefgh',
    });
    expect(errors.password).toBe('Your new password must be different.');
  });
});

describe('OTP helpers', () => {
  it('keeps digits only and caps at six', () => {
    expect(sanitizeOtp('12 34-56')).toBe('123456');
    expect(sanitizeOtp('1234567890')).toBe('123456');
    expect(sanitizeOtp('abc')).toBe('');
  });

  it('accepts exactly six digits', () => {
    expect(otpSchema.safeParse('123456').success).toBe(true);
    expect(otpSchema.safeParse('12345').success).toBe(false);
    expect(otpSchema.safeParse('12345a').success).toBe(false);
  });

  it('normalises emails', () => {
    expect(normalizeEmail('  Ayesha@Example.COM ')).toBe('ayesha@example.com');
  });
});
