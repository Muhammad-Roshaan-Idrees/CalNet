import { isSetupComplete } from '@/features/profile/lib/profile-mapper';

import type { Account, SessionStatus } from '../auth-types';

export type SessionSnapshot = {
  /** False until the saved session (if any) has been read from the device. */
  isRestored: boolean;
  hasSession: boolean;
  account: Account | null;
  /** Set after sign-up until the emailed code is entered. */
  pendingVerificationEmail: string | null;
  /** Set while a reset code has been accepted but no new password chosen yet. */
  isRecoveringPassword: boolean;
};

/** Which part of the app the user may see. Pure, so every path is covered by unit tests. */
export function deriveSessionStatus(snapshot: SessionSnapshot): SessionStatus {
  if (!snapshot.isRestored) return 'loading';
  if (snapshot.hasSession) {
    if (snapshot.isRecoveringPassword) return 'passwordRecovery';
    if (!snapshot.account) return 'loading';
    return isSetupComplete(snapshot.account) ? 'ready' : 'needsProfile';
  }
  if (snapshot.pendingVerificationEmail) return 'unverified';
  return 'signedOut';
}
