import type { Session, User } from '@supabase/supabase-js';
import Constants, { ExecutionEnvironment } from 'expo-constants';

import { isSupabaseConfigured, supabase } from '@/lib/supabase/client';

import { normalizeEmail, type SignInValues, type SignUpValues } from '../auth-schema';
import { AuthError } from '../auth-types';
import { AUTH_MESSAGES, formatLockMessage, toAuthError } from '../lib/auth-errors';

type GoogleSignInModule = typeof import('@react-native-google-signin/google-signin');

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
let isGoogleConfigured = false;

function getGoogleSignIn(): GoogleSignInModule {
  if (isExpoGo) {
    throw new AuthError(
      'Google Sign-In is not available in Expo Go. Use email/password or a development build.',
      'unknown',
    );
  }
  try {
    // Lazy-loaded so Expo Go never evaluates the native RNGoogleSignin module at startup.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-google-signin/google-signin') as GoogleSignInModule;
    if (!isGoogleConfigured) {
      mod.GoogleSignin.configure({
        webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
      });
      isGoogleConfigured = true;
    }
    return mod;
  } catch {
    throw new AuthError(
      'Google Sign-In native module is not available in this build.',
      'unknown',
    );
  }
}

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

export async function requestPasswordReset(email: string): Promise<void> {
  assertConfigured();
  const { error } = await supabase.auth.resetPasswordForEmail(normalizeEmail(email));
  if (error) throw toAuthError(error);
}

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
  await supabase.auth.signOut({ scope: 'others' });
}

// ---------------------------------------------------------------------------------------
// Signed-in account security (FR-02, FR-09, FR-10, FR-11)
// ---------------------------------------------------------------------------------------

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
  await confirmPassword(email, currentPassword);
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw toAuthError(error);
  await supabase.auth.signOut({ scope: 'others' });
}

export async function requestEmailChange(newEmail: string): Promise<void> {
  assertConfigured();
  const { error } = await supabase.auth.updateUser({ email: normalizeEmail(newEmail) });
  if (error) throw toAuthError(error);
}

export async function verifyEmailChangeCode(newEmail: string, code: string): Promise<User> {
  assertConfigured();
  const { data, error } = await supabase.auth.verifyOtp({
    email: normalizeEmail(newEmail),
    token: code,
    type: 'email_change',
  });
  if (error) throw toAuthError(error);
  if (!data.user) throw new AuthError(AUTH_MESSAGES['invalid-code'], 'invalid-code');
  return data.user;
}

/**
 * Clears Google's cached account so the system account picker appears next time.
 * Pass `revoke: true` on account deletion to disconnect CalNet from the Google account.
 */
export async function clearGoogleSession(revoke = false): Promise<void> {
  if (isExpoGo) return;
  try {
    const { GoogleSignin } = getGoogleSignIn();
    if (!GoogleSignin.hasPreviousSignIn()) return;
    if (revoke) await GoogleSignin.revokeAccess();
    await GoogleSignin.signOut();
  } catch {
    // Non-blocking: user may have signed in with email/password or be offline.
  }
}

export async function signOut(scope: 'local' | 'global' = 'local'): Promise<void> {
  await clearGoogleSession(false);
  const { error } = await supabase.auth.signOut({ scope });
  if (error && scope === 'global') throw toAuthError(error);
}

// ---------------------------------------------------------------------------------------
// Native Google Sign-In (Android system account picker via SHA-1)
// ---------------------------------------------------------------------------------------

export async function signInWithGoogle(): Promise<Session> {
  assertConfigured();
  const { GoogleSignin, isErrorWithCode, statusCodes } = getGoogleSignIn();
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    const idToken = response.data?.idToken;
    if (!idToken) {
      throw new AuthError('Google sign-in did not return an ID token.', 'unknown');
    }

    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    });
    if (error) throw toAuthError(error);
    if (!data.session) throw new AuthError('Could not complete Google sign-in.', 'unknown');
    return data.session;
  } catch (error) {
    if (isErrorWithCode(error) && error.code === statusCodes.SIGN_IN_CANCELLED) {
      throw new AuthError('Google sign-in was cancelled.', 'unknown');
    }
    throw toAuthError(error);
  }
}