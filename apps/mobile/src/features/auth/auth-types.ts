import type { UserProfile } from '@/features/profile/profile-types';
import type { NutritionTargets } from '@/features/nutrition/nutrition-types';

/** WBS 3.3.4: account roles. Admin roles live in the Admin Panel, not the mobile app. */
export type UserRole = 'customer' | 'expert';

export type AuthProvider = 'email' | 'google';

export type UserAccount = {
  id: string;
  fullName: string;
  email: string;
  provider: AuthProvider;
  roles: UserRole[];
  isEmailVerified: boolean;
  profile: UserProfile | null;
  targets: NutritionTargets | null;
};

/**
 * Drives which route group is reachable (see `src/app/_layout.tsx`):
 * signedOut → auth screens, unverified → verify email, needsProfile → setup, ready → app.
 */
export type SessionStatus = 'loading' | 'signedOut' | 'unverified' | 'needsProfile' | 'ready';

export class AuthError extends Error {
  constructor(
    message: string,
    readonly code: 'invalid-credentials' | 'email-in-use' | 'link-expired' | 'unknown',
  ) {
    super(message);
    this.name = 'AuthError';
  }
}
