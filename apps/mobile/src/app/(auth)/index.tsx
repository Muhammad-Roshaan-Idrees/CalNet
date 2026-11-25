import { Redirect } from 'expo-router';

import { useOnboarding } from '@/features/onboarding/providers/onboarding-provider';

/**
 * The app opens at `/`. While signed out: first launch goes to onboarding, every later
 * launch goes straight to Sign In. The splash covers the brief `loading` state.
 */
export default function AuthIndex() {
  const { status } = useOnboarding();
  if (status === 'loading') return null;
  return <Redirect href={status === 'seen' ? '/sign-in' : '/onboarding'} />;
}
