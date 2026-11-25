import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';

import { SessionProvider, useSession } from '@/features/auth/providers/session-provider';
import { OnboardingProvider, useOnboarding } from '@/features/onboarding/providers/onboarding-provider';
import { AnimatedSplash } from '@/features/splash/components/AnimatedSplash';
import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_ASSETS } from '@/theme';

// Keep the native splash up until <AnimatedSplash> has painted its first frame.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { colors, isDark } = useAppTheme();
  const baseTheme = isDark ? DarkTheme : DefaultTheme;

  return (
    <ThemeProvider
      value={{
        ...baseTheme,
        colors: {
          ...baseTheme.colors,
          primary: colors.primary,
          background: colors.background,
          card: colors.background,
          text: colors.textPrimary,
          border: colors.border,
        },
      }}
    >
      <SessionProvider>
        <OnboardingProvider>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <RootNavigator />
        </OnboardingProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}

/**
 * Exactly one route group is reachable per session status (protected routes, SDK 58).
 * When the status changes, Expo Router redirects to the first reachable screen.
 */
function RootNavigator() {
  const { status } = useSession();
  const { status: onboardingStatus } = useOnboarding();
  // A font that fails to load falls back to the system font rather than blocking start-up.
  const [areFontsLoaded, fontError] = useFonts(FONT_ASSETS);
  const [isSplashVisible, setSplashVisible] = useState(true);

  const isAppReady =
    status !== 'loading' && onboardingStatus !== 'loading' && (areFontsLoaded || fontError !== null);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={status === 'ready'}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'signedOut'}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'unverified'}>
          <Stack.Screen name="verify-email" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'needsProfile'}>
          <Stack.Screen name="profile-setup" />
        </Stack.Protected>
      </Stack>
      {isSplashVisible ? (
        <AnimatedSplash isAppReady={isAppReady} onFinish={() => setSplashVisible(false)} />
      ) : null}
    </>
  );
}
