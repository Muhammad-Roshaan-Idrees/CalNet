import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
  Stack,
  type Href,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useFonts } from 'expo-font';

import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';

// Only the weights the app uses: every extra font delays the first screen.
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope';

import { OnboardingContext, type OnboardingIntent } from '@/features/onboarding/onboarding-context';
import {
  clearOnboarded,
  markOnboarded,
  readHasOnboarded,
} from '@/features/onboarding/onboarding-storage';
import { SplashOverlay } from '@/features/splash/SplashOverlay';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { brandColors, darkColors, lightColors } from '@/theme';

SplashScreen.preventAutoHideAsync();

const CalNetLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: lightColors.primary,
    background: lightColors.background,
    card: lightColors.surface,
    text: lightColors.text,
    border: lightColors.border,
    notification: lightColors.coral,
  },
};

const CalNetDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: darkColors.primary,
    background: darkColors.background,
    card: darkColors.surface,
    text: darkColors.text,
    border: darkColors.border,
    notification: darkColors.coral,
  },
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  const [fontsLoaded, fontError] = useFonts({
    DMSans: DMSans_400Regular,
    'DMSans-Medium': DMSans_500Medium,
    'DMSans-SemiBold': DMSans_600SemiBold,
    'DMSans-Bold': DMSans_700Bold,
    'Manrope-ExtraBold': Manrope_800ExtraBold,
  });

  const [showSplash, setShowSplash] = useState(true);

  const reveal = useSharedValue(0);
  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(reveal.value, [0, 1], [0.94, 1]) }],
  }));

  // Read while the splash plays, so the first screen is decided before it leaves.
  const [hasOnboarded, setHasOnboarded] = useState<boolean | null>(null);
  useEffect(() => {
    readHasOnboarded().then(setHasOnboarded);
  }, []);

  // Where onboarding hands over to, chosen by the button the user tapped.
  const [postOnboardingRoute, setPostOnboardingRoute] = useState<Href>('/sign-up');

  const onboardingActions = useMemo(
    () => ({
      complete: (intent: OnboardingIntent) => {
        // TODO(auth): send 'sign-in' to the sign-in screen once it exists.
        setPostOnboardingRoute(intent === 'sign-up' ? '/sign-up' : '/');
        setHasOnboarded(true);
        markOnboarded();
      },
      reset: () => {
        setHasOnboarded(false);
        clearOnboarded();
      },
    }),
    [],
  );

  const isAppReady = (fontsLoaded || Boolean(fontError)) && hasOnboarded !== null;

  const hideNativeSplash = useCallback(() => SplashScreen.hide(), []);
  const finishSplash = useCallback(() => setShowSplash(false), []);

  if (!isAppReady) {
    return null;
  }

  return (
    <ThemeProvider
      value={colorScheme === 'dark' ? CalNetDarkTheme : CalNetLightTheme}
    >
      <View style={styles.root}>
        <Animated.View style={[styles.root, contentStyle]}>
          <OnboardingContext.Provider value={onboardingActions}>
            <Stack screenOptions={{ headerShown: false }}>
              {/* Explicit redirects: without them the router's fallback starts at the
                  guarded `index` and can end on an empty screen. */}
              <Stack.Protected guard={!hasOnboarded} redirectTo={postOnboardingRoute}>
                <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
              </Stack.Protected>
              <Stack.Protected guard={Boolean(hasOnboarded)} redirectTo="/onboarding">
                <Stack.Screen name="index" options={{ animation: 'fade' }} />
                <Stack.Screen name="sign-up" options={{ animation: 'fade' }} />
                <Stack.Screen name="verify-email" />
                <Stack.Screen name="profile-setup" />
              </Stack.Protected>
              <Stack.Screen name="legal/[document]" />
            </Stack>
          </OnboardingContext.Provider>
        </Animated.View>
        {showSplash && (
          <SplashOverlay
            isAppReady={isAppReady}
            reveal={reveal}
            onLayout={hideNativeSplash}
            onFinish={finishSplash}
          />
        )}
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: brandColors.night,
  },
});