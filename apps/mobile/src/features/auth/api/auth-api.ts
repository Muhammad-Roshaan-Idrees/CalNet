import type { Session } from '@supabase/supabase-js';

import { isSupabaseConfigured, supabase } from '@/lib/supabase/client';

import { normalizeEmail, type SignInValues, type SignUpValues } from '../auth-schema';
import { AuthError } from '../auth-types';
import { AUTH_MESSAGES, formatLockMessage, toAuthError } from '../lib/auth-errors';

/**
 * Every call to Supabase Auth goes through here, and every failure leaves as an
 * `AuthError` with a message ready to show. Screens never talk to Supabase directly.
 */

function assertConfigured(): void {
  if (!isSupabaseConfigured) throw new AuthError(AUTH_MESSAGES['not-configured'], 'not-configured');
}

// ---------------------------------------------------------------------------------------
// Sign up and email verification (6-digit code)
// ---------------------------------------------------------------------------------------

export type SignUpResult =
  /** The usual case: a code was emailed and must be entered next. */
  | { kind: 'verification-needed'; email: string }
  /** Email confirmation is switched off in Supabase, so the user is already signed in. */
  | { kind: 'signed-in'; session: Session };

export async function signUp({ fullName, email, password }: SignUpValues): Promise<SignUpResult> {
  assertConfigured();
  const address = normalizeEmail(email);
  const { data, error } = await supabase.auth.signUp({
    email: address,
    password,
    options: { data: { full_name: fullName.trim() } },
  });
  if (error) throw toAuthError(error);

  // With email confirmation on, Supabase hides whether an address exists; a confirmed
  // account comes back with no identities.
  if (data.user && data.user.identities?.length === 0) {
    throw new AuthError(AUTH_MESSAGES['email-in-use'], 'email-in-use');
  }
  if (data.session) return { kind: 'signed-in', session: data.session };
  return { kind: 'verification-needed', email: address };
}

export async function verifySignUpCode(email: string, code: string): Promise<Session> {
  assertConfigured();
  const { data, error } = await supabase.auth.verifyOtp({ email: normalizeEmail(email), token: code, type: 'email' });
  if (error) throw toAuthError(error);
  if (!data.session) throw new AuthError(AUTH_MESSAGES['invalid-code'], 'invalid-code');
  return data.session;
}

export async function resendSignUpCode(email: string): Promise<void> {
  assertConfigured();
  const { error } = await supabase.auth.resend({ type: 'signup', email: normalizeEmail(email) });
  if (error) throw toAuthError(error);
}

// ---------------------------------------------------------------------------------------
// Sign in, with the 5-attempt / 15-minute lockout (FR-07)
// ---------------------------------------------------------------------------------------

export async function signIn({ email, password }: SignInValues): Promise<Session> {
  assertConfigured();
  const address = normalizeEmail(email);

  const lockedUntil = await getLockedUntil(address);
  if (lockedUntil) throw new AuthError(formatLockMessage(lockedUntil), 'locked', lockedUntil);

  const { data, error } = await supabase.auth.signInWithPassword({ email: address, password });
  if (error) {
    const authError = toAuthError(error);
    if (authError.code === 'invalid-credentials') {
      const newLock = await recordFailedLogin(address);
      if (newLock) throw new AuthError(formatLockMessage(newLock), 'locked', newLock);
    }
    throw authError;
  }

  void clearFailedLogins();
  return data.session;
}

/**
 * The lockout functions come from `supabase/migrations/0001`. If that SQL has not been run
 * yet, sign-in still works; only the lockout is skipped (and logged in development).
 */
async function getLockedUntil(email: string): Promise<number | null> {
  const { data, error } = await supabase.rpc('login_lock_status', { p_email: email });
  if (error) {
    warnLockoutUnavailable(error.message);
    return null;
  }
  return data ? new Date(data).getTime() : null;
}

async function recordFailedLogin(email: string): Promise<number | null> {
  const { data, error } = await supabase.rpc('record_failed_login', { p_email: email });
  if (error) {
    warnLockoutUnavailable(error.message);
    return null;
  }
  return data ? new Date(data).getTime() : null;
}

async function clearFailedLogins(): Promise<void> {
  const { error } = await supabase.rpc('clear_failed_logins');
  if (error) warnLockoutUnavailable(error.message);
}

function warnLockoutUnavailable(reason: string): void {
  if (__DEV__) console.warn(`CalNet: login lockout unavailable (${reason}). Run supabase/migrations/0001.`);
}

// ---------------------------------------------------------------------------------------
// Forgotten password (6-digit code, then a new password)
// ---------------------------------------------------------------------------------------

/** Always looks successful for unknown emails, so the screen never reveals who has an account. */
export async function requestPasswordReset(email: string): Promise<void> {
  assertConfigured();
  const { error } = await supabase.auth.resetPasswordForEmail(normalizeEmail(email));
  if (error) throw toAuthError(error);
}

/** A correct code signs the user in with a recovery session, used only to set a new password. */
export async function verifyResetCode(email: string, code: string): Promise<Session> {
  assertConfigured();
  const { data, error } = await supabase.auth.verifyOtp({ email: normalizeEmail(email), token: code, type: 'recovery' });
  if (error) throw toAuthError(error);
  if (!data.session) throw new AuthError(AUTH_MESSAGES['invalid-code'], 'invalid-code');
  return data.session;
}

export async function setNewPassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw toAuthError(error);
  // A reset means the old password may be known to someone else: end every other session.
  await supabase.auth.signOut({ scope: 'others' });
}

// ---------------------------------------------------------------------------------------
// Signed-in account security (FR-09, FR-10, FR-11)
// ---------------------------------------------------------------------------------------

/** Re-checks the signed-in user's password before a sensitive action. */
export async function confirmPassword(email: string, password: string): Promise<void> {
  assertConfigured();
  const { error } = await supabase.auth.signInWithPassword({ email: normalizeEmail(email), password });
  if (error) {
    const authError = toAuthError(error);
    if (authError.code === 'invalid-credentials') {
      throw new AuthError(AUTH_MESSAGES['wrong-current-password'], 'wrong-current-password');
    }
    throw authError;
  }
}

export async function changePassword(email: string, currentPassword: string, newPassword: string): Promise<void> {
  // Confirm the current password first; Supabase would otherwise accept any signed-in change.
  await confirmPassword(email, currentPassword);
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw toAuthError(error);
  await supabase.auth.signOut({ scope: 'others' });
}

/** `local` ends this device only; `global` ends every device signed in to this account. */
export async function signOut(scope: 'local' | 'global' = 'local'): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope });
  // Signing out locally must always work, even offline: the session is removed from the device.
  if (error && scope === 'global') throw toAuthError(error);
}
