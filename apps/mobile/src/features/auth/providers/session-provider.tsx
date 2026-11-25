import { createContext, use, useMemo, useState, type ReactNode } from 'react';

import type { UserProfile } from '@/features/profile/profile-types';
import type { NutritionTargets } from '@/features/nutrition/nutrition-types';

import * as authApi from '../api/auth-api';
import type { SignInValues, SignUpValues } from '../auth-schema';
import type { SessionStatus, UserAccount } from '../auth-types';

type SessionContextValue = {
  status: SessionStatus;
  user: UserAccount | null;
  signIn: (values: SignInValues) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signUp: (values: SignUpValues) => Promise<void>;
  confirmEmailVerification: () => Promise<void>;
  completeProfile: (profile: UserProfile, targets: NutritionTargets) => Promise<void>;
  updateTargets: (targets: NutritionTargets) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

function getSessionStatus(user: UserAccount | null): SessionStatus {
  if (!user) return 'signedOut';
  if (!user.isEmailVerified) return 'unverified';
  if (!user.profile || !user.targets) return 'needsProfile';
  return 'ready';
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserAccount | null>(null);

  const value = useMemo<SessionContextValue>(
    () => ({
      status: getSessionStatus(user),
      user,
      signIn: async (values) => setUser(await authApi.signInWithEmail(values)),
      signInWithGoogle: async () => setUser(await authApi.signInWithGoogle()),
      signUp: async (values) => {
        const account = await authApi.signUpWithEmail(values);
        await authApi.sendVerificationEmail(account.email);
        setUser(account);
      },
      confirmEmailVerification: async () => {
        if (!user) return;
        setUser(await authApi.confirmEmailVerification(user.email));
      },
      completeProfile: async (profile, targets) => {
        if (!user) return;
        setUser(await authApi.saveProfile(user.id, profile, targets));
      },
      updateTargets: async (targets) => {
        if (!user?.profile) return;
        setUser(await authApi.saveProfile(user.id, user.profile, targets));
      },
      signOut: async () => {
        await authApi.signOut();
        setUser(null);
      },
    }),
    [user],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionContextValue {
  const session = use(SessionContext);
  if (!session) throw new Error('useSession must be used inside <SessionProvider>.');
  return session;
}

/** For screens that only render once signed in and set up. */
export function useSignedInUser(): UserAccount & { profile: UserProfile; targets: NutritionTargets } {
  const { user } = useSession();
  if (!user?.profile || !user.targets) {
    throw new Error('useSignedInUser must be used on screens behind the "ready" guard.');
  }
  return user as UserAccount & { profile: UserProfile; targets: NutritionTargets };
}
