import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';

import { readHasSeenOnboarding, saveHasSeenOnboarding } from '../lib/onboarding-storage';

export type OnboardingStatus = 'loading' | 'notSeen' | 'seen';

type OnboardingContextValue = {
  status: OnboardingStatus;
  /** Marks onboarding as done on this device (Skip, Get Started or Sign In). */
  completeOnboarding: () => Promise<void>;
};

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<OnboardingStatus>('loading');

  useEffect(() => {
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
      completeOnboarding: async () => {
        setStatus('seen');
        await saveHasSeenOnboarding();
      },
    }),
    [status],
  );

  return <OnboardingContext value={value}>{children}</OnboardingContext>;
}

export function useOnboarding(): OnboardingContextValue {
  const onboarding = use(OnboardingContext);
  if (!onboarding) throw new Error('useOnboarding must be used inside <OnboardingProvider>.');
  return onboarding;
}
