import { createContext, useContext } from 'react';

export type OnboardingIntent = 'sign-up' | 'sign-in';

type OnboardingContextValue = {
  /** Persist completion and leave onboarding. `intent` picks the auth screen once it exists. */
  complete: (intent: OnboardingIntent) => void;
  /** Development and demo use: forget completion and return to onboarding. */
  reset: () => void;
};

export const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function useOnboarding() {
  const value = useContext(OnboardingContext);
  if (!value) throw new Error('useOnboarding must be used inside OnboardingContext');
  return value;
}
