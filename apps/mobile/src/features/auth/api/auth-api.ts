import type { UserProfile } from '@/features/profile/profile-types';
import type { NutritionTargets } from '@/features/nutrition/nutrition-types';
import { createId, simulateNetwork } from '@/lib/mock-network';

import type { SignInValues, SignUpValues } from '../auth-schema';
import { AuthError, type UserAccount } from '../auth-types';
import { DEMO_ACCOUNT, SEED_USERS } from '../data/mock-users';

/**
 * In-memory auth API. This is the only module to change when Supabase Auth is wired in:
 * screens and the session provider call these functions and nothing else.
 */

/** WBS 3.3.2.3: verification links expire after 15 minutes. */
export const VERIFICATION_LINK_LIFETIME_MS = 15 * 60 * 1000;

const accounts = new Map<string, UserAccount>(SEED_USERS.map((user) => [user.email, user]));
const passwords = new Map<string, string>([[DEMO_ACCOUNT.email, DEMO_ACCOUNT.password]]);

function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function signInWithEmail({ email, password }: SignInValues): Promise<UserAccount> {
  await simulateNetwork();
  const key = normaliseEmail(email);
  const account = accounts.get(key);
  if (!account || passwords.get(key) !== password) {
    throw new AuthError('That email and password don’t match an account.', 'invalid-credentials');
  }
  return account;
}

export async function signInWithGoogle(): Promise<UserAccount> {
  await simulateNetwork(900);
  const email = 'google.user@gmail.com';
  const existing = accounts.get(email);
  if (existing) return existing;

  const account: UserAccount = {
    id: createId('user'),
    fullName: 'Google User',
    email,
    provider: 'google',
    roles: ['customer'],
    isEmailVerified: true,
    profile: null,
    targets: null,
  };
  accounts.set(email, account);
  return account;
}

export async function signUpWithEmail({ fullName, email, password }: SignUpValues): Promise<UserAccount> {
  await simulateNetwork();
  const key = normaliseEmail(email);
  if (accounts.has(key)) {
    throw new AuthError('An account with this email already exists. Sign in instead.', 'email-in-use');
  }
  const account: UserAccount = {
    id: createId('user'),
    fullName: fullName.trim(),
    email: key,
    provider: 'email',
    roles: ['customer'],
    isEmailVerified: false,
    profile: null,
    targets: null,
  };
  accounts.set(key, account);
  passwords.set(key, password);
  return account;
}

/** Sends a fresh single-use link and returns when it expires. */
export async function sendVerificationEmail(email: string): Promise<{ expiresAt: number }> {
  await simulateNetwork(500);
  void email;
  return { expiresAt: Date.now() + VERIFICATION_LINK_LIFETIME_MS };
}

/** Stand-in for the user tapping the link in their inbox. */
export async function confirmEmailVerification(email: string): Promise<UserAccount> {
  await simulateNetwork(600);
  const account = accounts.get(normaliseEmail(email));
  if (!account) throw new AuthError('We couldn’t find that account.', 'unknown');
  const verified = { ...account, isEmailVerified: true };
  accounts.set(verified.email, verified);
  return verified;
}

/** Always resolves, so the screen never reveals which emails have accounts. */
export async function requestPasswordReset(email: string): Promise<void> {
  await simulateNetwork();
  void email;
}

export async function resetPassword(email: string, newPassword: string): Promise<void> {
  await simulateNetwork();
  const key = normaliseEmail(email);
  if (accounts.has(key)) passwords.set(key, newPassword);
}

export async function saveProfile(
  userId: string,
  profile: UserProfile,
  targets: NutritionTargets,
): Promise<UserAccount> {
  await simulateNetwork(600);
  const account = [...accounts.values()].find((candidate) => candidate.id === userId);
  if (!account) throw new AuthError('We couldn’t find that account.', 'unknown');
  const updated = { ...account, profile, targets };
  accounts.set(updated.email, updated);
  return updated;
}

export async function signOut(): Promise<void> {
  await simulateNetwork(300);
}
