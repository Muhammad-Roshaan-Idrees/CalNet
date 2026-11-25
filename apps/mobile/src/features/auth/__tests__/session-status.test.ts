import { describe, expect, it } from '@jest/globals';

import type { Account } from '../auth-types';
import { deriveSessionStatus, type SessionSnapshot } from '../lib/session-status';

const completeAccount: Account = {
  id: 'u1',
  email: 'a@b.co',
  fullName: 'A',
  details: { gender: null, phone: null, country: null, city: null, avatarUrl: null },
  targetsSource: 'recommended',
  createdAt: null,
  profile: { dateOfBirth: '1999-04-12', sex: 'female', heightCm: 163, weightKg: 64, activityLevel: 'light', goal: 'lose' },
  targets: { calories: 1650, proteinGrams: 115, carbsGrams: 180, fatGrams: 50 },
};
const newAccount: Account = { ...completeAccount, profile: null, targets: null };

const base: SessionSnapshot = {
  isRestored: true,
  hasSession: false,
  account: null,
  pendingVerificationEmail: null,
  isRecoveringPassword: false,
};

describe('deriveSessionStatus', () => {
  it('waits for the saved session to be read', () => {
    expect(deriveSessionStatus({ ...base, isRestored: false })).toBe('loading');
  });

  it('shows the auth screens when nobody is signed in', () => {
    expect(deriveSessionStatus(base)).toBe('signedOut');
  });

  it('returns to the code screen after an unfinished sign-up', () => {
    expect(deriveSessionStatus({ ...base, pendingVerificationEmail: 'a@b.co' })).toBe('unverified');
  });

  it('opens profile setup for a new account', () => {
    expect(deriveSessionStatus({ ...base, hasSession: true, account: newAccount })).toBe('needsProfile');
  });

  it('opens the app for a set-up account', () => {
    expect(deriveSessionStatus({ ...base, hasSession: true, account: completeAccount })).toBe('ready');
  });

  it('keeps a reset session on the new-password screen, never the app', () => {
    expect(
      deriveSessionStatus({ ...base, hasSession: true, account: completeAccount, isRecoveringPassword: true }),
    ).toBe('passwordRecovery');
  });

  it('waits for the account while a session exists', () => {
    expect(deriveSessionStatus({ ...base, hasSession: true, account: null })).toBe('loading');
  });

  it('a session wins over a stale pending verification', () => {
    expect(
      deriveSessionStatus({ ...base, hasSession: true, account: completeAccount, pendingVerificationEmail: 'a@b.co' }),
    ).toBe('ready');
  });

  it('a recovery flag alone (code not yet accepted) stays on the auth screens', () => {
    expect(deriveSessionStatus({ ...base, isRecoveringPassword: true })).toBe('signedOut');
  });
});
