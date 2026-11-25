import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { SessionProvider, useSession } from '@/features/auth/providers/session-provider';
import { OnboardingProvider, useOnboarding } from '@/features/onboarding/providers/onboarding-provider';
import { AnimatedSplash } from '@/features/splash/components/AnimatedSplash';
import { useStartupTasks } from '@/hooks/use-startup-tasks';
import { ThemeProvider, useAppTheme } from '@/theme';

// Keep the native splash up until <AnimatedSplash> has painted its first frame.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider>
        <SessionProvider>
          <OnboardingProvider>
            <RootNavigator />
          </OnboardingProvider>
        </SessionProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Exactly one route group is reachable per session status (protected routes).
 * When the status changes, Expo Router redirects to the first reachable screen.
 */
function RootNavigator() {
  const { colors, isDark, isReady: isThemeReady } = useAppTheme();
  const { status } = useSession();
  const { status: onboardingStatus } = useOnboarding();
  const { areFontsReady, areAssetsReady } = useStartupTasks();
  const [isSplashVisible, setSplashVisible] = useState(true);
  const hideSplash = useCallback(() => setSplashVisible(false), []);

  const isAppReady =
    isThemeReady && areFontsReady && areAssetsReady && status !== 'loading' && onboardingStatus !== 'loading';

  const baseTheme = isDark ? DarkTheme : DefaultTheme;

  return (
    <NavigationThemeProvider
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
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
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
        <AnimatedSplash isAppReady={isAppReady} onFinish={hideSplash} />
      ) : null}
    </NavigationThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
