import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';

import { SHOW_ONBOARDING_EVERY_LAUNCH } from '@/config/dev-flags';

import { readHasSeenOnboarding, saveHasSeenOnboarding } from '../lib/onboarding-storage';

export type OnboardingStatus = 'loading' | 'notSeen' | 'seen';

/** Where a signed-out user goes after the slides. */
export type PostOnboardingRoute = '/sign-up' | '/sign-in';

type OnboardingContextValue = {
  status: OnboardingStatus;
  /** Chosen on the last slide: "Get started" (sign up) or "Sign in". */
  nextAuthRoute: PostOnboardingRoute;
  /** Marks onboarding as done (Skip, Get started or Sign in). */
  completeOnboarding: (next: PostOnboardingRoute) => Promise<void>;
  /** Which signed-out screen opens next time the auth screens appear. */
  setNextAuthRoute: (next: PostOnboardingRoute) => void;
};

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<OnboardingStatus>(SHOW_ONBOARDING_EVERY_LAUNCH ? 'notSeen' : 'loading');
  const [nextAuthRoute, setNextAuthRoute] = useState<PostOnboardingRoute>('/sign-in');

  useEffect(() => {
    // During development the slides show on every launch (see config/dev-flags.ts).
    if (SHOW_ONBOARDING_EVERY_LAUNCH) return;
    let isMounted = true;
    readHasSeenOnboarding().then((hasSeen) => {
      if (isMounted) setStatus(hasSeen ? 'seen' : 'notSeen');
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const value = useMemo<OnboardingContextValue>(
    () => ({
      status,
      nextAuthRoute,
      completeOnboarding: async (next) => {
        setNextAuthRoute(next);
        setStatus('seen');
        await saveHasSeenOnboarding();
      },
      setNextAuthRoute,
    }),
    [status, nextAuthRoute],
  );

  return <OnboardingContext value={value}>{children}</OnboardingContext>;
}

export function useOnboarding(): OnboardingContextValue {
  const onboarding = use(OnboardingContext);
  if (!onboarding) throw new Error('useOnboarding must be used inside <OnboardingProvider>.');
  return onboarding;
}
