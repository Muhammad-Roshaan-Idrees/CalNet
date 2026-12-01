import { describe, expect, it } from '@jest/globals';

import { AuthError } from '../auth-types';
import { AUTH_MESSAGES, formatLockMessage, parseWaitSeconds, toAuthError } from '../lib/auth-errors';

describe('toAuthError', () => {
  it.each([
    ['invalid_credentials', 'invalid-credentials'],
    ['email_not_confirmed', 'email-not-confirmed'],
    ['user_already_exists', 'email-in-use'],
    ['email_exists', 'email-in-use'],
    ['weak_password', 'weak-password'],
    ['same_password', 'same-password'],
    ['otp_expired', 'invalid-code'],
    ['user_banned', 'suspended'],
  ])('maps Supabase code %s to %s', (code, expected) => {
    const error = toAuthError({ name: 'AuthApiError', code, status: 400, message: 'x' });
    expect(error).toBeInstanceOf(AuthError);
    expect(error.code).toBe(expected);
    expect(error.message).toBe(AUTH_MESSAGES[expected as keyof typeof AUTH_MESSAGES]);
  });

  it('treats retryable fetch errors as offline', () => {
    expect(toAuthError({ name: 'AuthRetryableFetchError', status: 0, message: 'Failed to fetch' }).code).toBe('offline');
  });

  it('never calls a server failure (HTTP 5xx) "offline"', () => {
    const sendFailure = toAuthError({ name: 'AuthRetryableFetchError', status: 500, message: 'Error sending confirmation email' });
    expect(sendFailure.code).toBe('email-send-failed');
    const dbFailure = toAuthError({ name: 'AuthRetryableFetchError', status: 500, message: 'Database error saving new user' });
    expect(dbFailure.code).toBe('server-error');
    expect(toAuthError({ name: 'AuthRetryableFetchError', status: 504, message: 'Gateway Timeout' }).code).toBe('server-error');
  });

  it('explains addresses the email service may not send to', () => {
    expect(toAuthError({ code: 'email_address_not_authorized', status: 400, message: 'x' }).code).toBe('email-not-authorized');
  });

  it('treats a raw network TypeError as offline', () => {
    expect(toAuthError(new TypeError('Network request failed')).code).toBe('offline');
  });

  it('reads the wait time from email rate limits', () => {
    const error = toAuthError({
      code: 'over_email_send_rate_limit',
      status: 429,
      message: 'For security purposes, you can only request this after 42 seconds.',
    });
    expect(error.code).toBe('rate-limited');
    expect(error.message).toBe('Please wait 42 seconds and try again.');
    expect(error.retryAt).toBeGreaterThan(Date.now());
  });

  it('falls back to message text when the server sends no code', () => {
    expect(toAuthError({ message: 'Invalid login credentials' }).code).toBe('invalid-credentials');
    expect(toAuthError({ message: 'Token has expired or is invalid' }).code).toBe('invalid-code');
    expect(toAuthError({ message: 'User already registered' }).code).toBe('email-in-use');
  });

  it('never leaks unknown server text', () => {
    const error = toAuthError({ code: 'something_new', message: 'stack trace at line 12' });
    expect(error.code).toBe('unknown');
    expect(error.message).toBe(AUTH_MESSAGES.unknown);
  });

  it('returns existing AuthErrors unchanged', () => {
    const original = new AuthError('Custom', 'locked', 123);
    expect(toAuthError(original)).toBe(original);
  });

  it('handles non-objects', () => {
    expect(toAuthError('boom').code).toBe('unknown');
    expect(toAuthError(undefined).code).toBe('unknown');
  });
});

describe('parseWaitSeconds', () => {
  it('extracts seconds', () => {
    expect(parseWaitSeconds('you can only request this after 1 second.')).toBe(1);
    expect(parseWaitSeconds('no number here')).toBeUndefined();
  });
});

describe('formatLockMessage', () => {
  const now = 1_000_000;
  it('rounds up to whole minutes', () => {
    expect(formatLockMessage(now + 14.2 * 60_000, now)).toBe('Too many failed attempts. Try again in 15 minutes.');
  });
  it('uses the singular and never shows zero', () => {
    expect(formatLockMessage(now + 10_000, now)).toBe('Too many failed attempts. Try again in 1 minute.');
    expect(formatLockMessage(now - 5_000, now)).toBe('Too many failed attempts. Try again in 1 minute.');
  });
});
