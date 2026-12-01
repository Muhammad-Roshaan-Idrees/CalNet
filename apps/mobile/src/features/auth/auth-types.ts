import type { NutritionTargets } from '@/features/nutrition/nutrition-types';
import type { PersonalDetails, TargetsSource, UserProfile } from '@/features/profile/profile-types';

/**
 * Drives which route group is reachable (see `src/app/_layout.tsx`):
 * signedOut → auth screens, unverified → verify email, passwordRecovery → new password,
 * needsProfile → setup, ready → app.
 */
export type SessionStatus = 'loading' | 'signedOut' | 'unverified' | 'passwordRecovery' | 'needsProfile' | 'ready';

/** The signed-in person as the app sees them. */
export type Account = {
  id: string;
  email: string;
  fullName: string;
  details: PersonalDetails;
  /** Null until profile setup is finished. */
  profile: UserProfile | null;
  targets: NutritionTargets | null;
  /** Recommended from the profile, or set by hand in Body & goals. */
  targetsSource: TargetsSource;
  /** When the account was created (ISO), if known. */
  createdAt: string | null;
};

export type AuthErrorCode =
  | 'invalid-credentials'
  | 'email-not-confirmed'
  | 'email-in-use'
  | 'weak-password'
  | 'same-password'
  | 'wrong-current-password'
  | 'invalid-code'
  | 'rate-limited'
  | 'locked'
  | 'suspended'
  | 'offline'
  | 'email-send-failed'
  | 'email-not-authorized'
  | 'server-error'
  | 'not-configured'
  | 'unknown';

export class AuthError extends Error {
  constructor(
    message: string,
    readonly code: AuthErrorCode,
    /** For `locked`: when the account can try again. For `rate-limited`: when a resend is allowed. */
    readonly retryAt?: number,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}
