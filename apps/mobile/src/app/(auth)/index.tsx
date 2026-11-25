import { Redirect } from 'expo-router';

import { useOnboarding } from '@/features/onboarding/providers/onboarding-provider';

/**
 * Entry to the signed-out screens: "Get started" on onboarding opens sign-up, everything
 * else (Skip, Sign in, or a later launch) opens sign-in.
 */
export default function AuthIndex() {
  const { nextAuthRoute } = useOnboarding();
  return <Redirect href={nextAuthRoute} />;
}
