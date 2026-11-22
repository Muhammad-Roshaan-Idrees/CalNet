
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
  Stack,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useFonts } from 'expo-font';

import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';

import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';

import { SplashOverlay } from '@/features/splash/SplashOverlay';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { brandColors, darkColors, lightColors } from '@/theme';

// Keep the native launch screen (brand colour only) up until the animated overlay has laid out.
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
    Manrope: Manrope_400Regular,
    'Manrope-Medium': Manrope_500Medium,
    'Manrope-SemiBold': Manrope_600SemiBold,
    'Manrope-Bold': Manrope_700Bold,
    'Manrope-ExtraBold': Manrope_800ExtraBold,
  });

  const [showSplash, setShowSplash] = useState(true);

  // 0 while the splash covers the app, 1 once revealed. The app content scales up
  // into place as the splash leaves, so the hand-off reads as one continuous motion.
  const reveal = useSharedValue(0);
  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(reveal.value, [0, 1], [0.94, 1]) }],
  }));

  // Add future startup work here (e.g. restoring the Supabase session).
  const isAppReady = fontsLoaded || Boolean(fontError);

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
          <Stack screenOptions={{ headerShown: false }} />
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
