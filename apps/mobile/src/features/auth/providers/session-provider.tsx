import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAuthRetryableFetchError, type Session, type User } from '@supabase/supabase-js';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import type { NutritionTargets } from '@/features/nutrition/nutrition-types';
import { clearCachedAccount, loadAccount, readCachedAccount, saveProfileSetup, saveTargets } from '@/features/profile/api/profile-api';
import type { UserProfile } from '@/features/profile/profile-types';
import { AUTH_STORAGE_KEY, supabase } from '@/lib/supabase/client';

import * as authApi from '../api/auth-api';
import type { SignInValues, SignUpValues } from '../auth-schema';
import { AuthError, type Account, type SessionStatus } from '../auth-types';
import { AUTH_MESSAGES } from '../lib/auth-errors';
import { readPendingVerificationEmail, savePendingVerificationEmail } from '../lib/pending-verification';
import { deriveSessionStatus } from '../lib/session-status';

type SessionContextValue = {
  status: SessionStatus;
  account: Account | null;
  /** The address waiting for its sign-up code, when `status` is `unverified`. */
  pendingVerificationEmail: string | null;

  signUp: (values: SignUpValues) => Promise<void>;
  verifyEmail: (code: string) => Promise<void>;
  resendVerificationCode: () => Promise<void>;
  /** Leaves the code screen to sign up with another address. */
  cancelVerification: () => Promise<void>;

  signIn: (values: SignInValues) => Promise<void>;

  requestPasswordReset: (email: string) => Promise<void>;
  verifyResetCode: (email: string, code: string) => Promise<void>;
  /** Saves the new password; the user stays on the screen to see the confirmation. */
  completePasswordReset: (password: string) => Promise<void>;
  /** Leaves the recovery screen for the app once the confirmation has been shown. */
  finishPasswordRecovery: () => void;
  cancelPasswordReset: () => Promise<void>;

  completeProfile: (profile: UserProfile, targets: NutritionTargets) => Promise<void>;
  updateTargets: (targets: NutritionTargets) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;

  signOut: () => Promise<void>;
  signOutEverywhere: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

/**
 * Owns who is signed in and which part of the app they may see. Supabase keeps the session
 * on the device; the account (profile + targets) is cached too, so the app opens offline.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [isRestored, setRestored] = useState(false);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [isRecoveringPassword, setRecoveringPassword] = useState(false);
  /** The user whose account is loaded (or loading), so repeated auth events don't refetch. */
  const adoptedUserId = useRef<string | null>(null);

  const setPending = useCallback((email: string | null) => {
    setPendingVerificationEmail(email);
    void savePendingVerificationEmail(email);
  }, []);

  /** Makes `nextUser` the signed-in user and loads their account (cached copy first). */
  const adoptUser = useCallback(async (nextUser: User | null) => {
    if (!nextUser) {
      adoptedUserId.current = null;
      setUser(null);
      setAccount(null);
      setRecoveringPassword(false);
      return;
    }
    if (adoptedUserId.current === nextUser.id) {
      setUser(nextUser);
      return;
    }
    adoptedUserId.current = nextUser.id;

    const cached = await readCachedAccount(nextUser.id);
    if (cached) {
      setUser(nextUser);
      setAccount(cached);
      // Refresh quietly; offline this simply keeps the cached copy.
      loadAccount(nextUser)
        .then((fresh) => {
          if (adoptedUserId.current === nextUser.id) setAccount(fresh);
        })
        .catch(() => undefined);
      return;
    }

    let loaded: Account;
    try {
      loaded = await loadAccount(nextUser);
    } catch {
      // No network and nothing cached: start from the basics; setup fills in the rest.
      loaded = { id: nextUser.id, email: nextUser.email ?? '', fullName: '', profile: null, targets: null };
    }
    if (adoptedUserId.current !== nextUser.id) return;
    setUser(nextUser);
    setAccount(loaded);
  }, []);

  useEffect(() => {
    let isActive = true;

    async function restore() {
      const [pending, sessionResult] = await Promise.all([readPendingVerificationEmail(), supabase.auth.getSession()]);
      let session = sessionResult.data.session;
      // Offline with an expired access token: keep the user signed in on this device;
      // Supabase refreshes the token by itself once the network is back.
      if (!session && sessionResult.error && isAuthRetryableFetchError(sessionResult.error)) {
        session = await readStoredSession();
      }
      if (!isActive) return;
      setPendingVerificationEmail(session ? null : pending);
      await adoptUser(session?.user ?? null);
      if (isActive) setRestored(true);
    }
    void restore();

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return;
      // Deferred: calling Supabase inside this callback can deadlock its auth lock.
      setTimeout(() => {
        if (isActive) void adoptUser(session?.user ?? null);
      }, 0);
    });

    return () => {
      isActive = false;
      data.subscription.unsubscribe();
    };
  }, [adoptUser]);

  const value = useMemo<SessionContextValue>(() => {
    const requireAccount = (): Account => {
      if (!account) throw new AuthError(AUTH_MESSAGES.unknown, 'unknown');
      return account;
    };

    return {
      status: deriveSessionStatus({
        isRestored,
        hasSession: user !== null,
        account,
        pendingVerificationEmail,
        isRecoveringPassword,
      }),
      account,
      pendingVerificationEmail,

      signUp: async (values) => {
        const result = await authApi.signUp(values);
        if (result.kind === 'signed-in') {
          await adoptUser(result.session.user);
          return;
        }
        setPending(result.email);
      },
      verifyEmail: async (code) => {
        if (!pendingVerificationEmail) throw new AuthError(AUTH_MESSAGES.unknown, 'unknown');
        const session = await authApi.verifySignUpCode(pendingVerificationEmail, code);
        await adoptUser(session.user);
        setPending(null);
      },
      resendVerificationCode: async () => {
        if (!pendingVerificationEmail) return;
        await authApi.resendSignUpCode(pendingVerificationEmail);
      },
      cancelVerification: async () => setPending(null),

      signIn: async (values) => {
        try {
          const session = await authApi.signIn(values);
          await adoptUser(session.user);
        } catch (error) {
          // Signed up earlier but never entered the code: send a fresh one and go to that step.
          if (error instanceof AuthError && error.code === 'email-not-confirmed') {
            await authApi.resendSignUpCode(values.email).catch(() => undefined);
            setPending(values.email.trim().toLowerCase());
            return;
          }
          throw error;
        }
      },

      requestPasswordReset: (email) => authApi.requestPasswordReset(email),
      verifyResetCode: async (email, code) => {
        // Flag first so the brand-new recovery session opens the new-password screen, not the app.
        setRecoveringPassword(true);
        try {
          const session = await authApi.verifyResetCode(email, code);
          await adoptUser(session.user);
        } catch (error) {
          setRecoveringPassword(false);
          throw error;
        }
      },
      completePasswordReset: (password) => authApi.setNewPassword(password),
      finishPasswordRecovery: () => setRecoveringPassword(false),
      cancelPasswordReset: async () => {
        await authApi.signOut('local');
        await adoptUser(null);
      },

      completeProfile: async (profile, targets) => {
        setAccount(await saveProfileSetup(requireAccount(), profile, targets));
      },
      updateTargets: async (targets) => {
        setAccount(await saveTargets(requireAccount(), targets));
      },
      changePassword: async (currentPassword, newPassword) => {
        await authApi.changePassword(requireAccount().email, currentPassword, newPassword);
      },

      signOut: async () => {
        const userId = user?.id;
        await authApi.signOut('local');
        if (userId) await clearCachedAccount(userId);
        await adoptUser(null);
      },
      signOutEverywhere: async () => {
        const userId = user?.id;
        await authApi.signOut('global');
        if (userId) await clearCachedAccount(userId);
        await adoptUser(null);
      },
    };
  }, [account, adoptUser, isRecoveringPassword, isRestored, pendingVerificationEmail, setPending, user]);

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionContextValue {
  const session = use(SessionContext);
  if (!session) throw new Error('useSession must be used inside <SessionProvider>.');
  return session;
}

/** For screens that only render once signed in and set up. */
export function useSignedInAccount(): Account & { profile: UserProfile; targets: NutritionTargets } {
  const { account } = useSession();
  if (!account?.profile || !account.targets) {
    throw new Error('useSignedInAccount must be used on screens behind the "ready" guard.');
  }
  return account as Account & { profile: UserProfile; targets: NutritionTargets };
}

/** The last session Supabase saved, read directly (used only when offline at start-up). */
async function readStoredSession(): Promise<Session | null> {
  try {
    const raw = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Session>;
    return parsed.user && parsed.refresh_token ? (parsed as Session) : null;
  } catch {
    return null;
  }
}
