import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';

import { SessionProvider, useSession } from '@/features/auth/session-context';
import { AnimatedSplash } from '@/features/splash/components/AnimatedSplash';
import { useAppTheme } from '@/hooks/use-app-theme';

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
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <RootNavigator />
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
  const [isSplashVisible, setSplashVisible] = useState(true);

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
        <AnimatedSplash isAppReady={status !== 'loading'} onFinish={() => setSplashVisible(false)} />
      ) : null}
    </>
  );
}
