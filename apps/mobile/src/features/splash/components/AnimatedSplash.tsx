import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { BRAND_COLORS, EASING, SPACING } from '@/theme';

import { SPLASH_EXIT, SPLASH_MIN_DURATION, SPLASH_REDUCED_MOTION_DURATION, SPLASH_TIMELINE } from '../lib/splash-timeline';
import { PulseMark } from './PulseMark';

const LOGO_MAX_WIDTH = 220;

type AnimatedSplashProps = {
  /** True once start-up work (saved session, theme, fonts, images) has finished. */
  isAppReady: boolean;
  /** Called after the exit, when the splash can be unmounted. */
  onFinish: () => void;
};

/**
 * Branded intro on a cold start only: it is mounted once by the root layout, so returning
 * to the app from the background never replays it. Start-up work runs underneath, and the
 * splash leaves only when that work is done and at least one wave has played.
 *
 * Just the logo and its waves. The native splash (app.json) is the same white canvas,
 * so the hand-over is seamless.
 */
export function AnimatedSplash({ isAppReady, onFinish }: AnimatedSplashProps) {
  const { width } = useWindowDimensions();
  const isReducedMotion = useReducedMotion();
  const [isIntroComplete, setIntroComplete] = useState(false);

  const logoProgress = useSharedValue(0);
  const contentExit = useSharedValue(0);
  const canvasExit = useSharedValue(0);

  const logoWidth = width > 0 ? Math.min(LOGO_MAX_WIDTH, width - SPACING.xxxl * 2) : LOGO_MAX_WIDTH;

  useEffect(() => {
    if (isReducedMotion) logoProgress.set(1);
    else play(logoProgress, SPLASH_TIMELINE.logo, EASING.emphasized);
    const introTimer = setTimeout(
      () => setIntroComplete(true),
      isReducedMotion ? SPLASH_REDUCED_MOTION_DURATION : SPLASH_MIN_DURATION,
    );
    return () => clearTimeout(introTimer);
    // Plays once on mount; shared values are stable references.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isIntroComplete || !isAppReady) return;
    play(contentExit, SPLASH_EXIT.content, EASING.exit);
    canvasExit.set(
      withDelay(
        SPLASH_EXIT.canvas.delay,
        withTiming(1, { duration: SPLASH_EXIT.canvas.duration, easing: Easing.bezier(...EASING.exit) }, (isFinished) => {
          if (isFinished) scheduleOnRN(onFinish);
        }),
      ),
    );
  }, [isIntroComplete, isAppReady, onFinish, contentExit, canvasExit]);

  const canvasStyle = useAnimatedStyle(() => ({ opacity: 1 - canvasExit.get() }));
  const contentStyle = useAnimatedStyle(() => ({
    opacity: 1 - contentExit.get(),
    transform: [{ scale: interpolate(contentExit.get(), [0, 1], [1, 1.05]) }],
  }));

  return (
    <Animated.View
      style={[styles.root, { backgroundColor: BRAND_COLORS.splash }, canvasStyle]}
      // Hide the native splash only once this view has painted, so there is no flash between them.
      onLayout={() => SplashScreen.hide()}
      accessibilityViewIsModal
      accessibilityLabel="CalNet is loading"
    >
      <StatusBar style="dark" />
      <Animated.View style={[styles.center, contentStyle]}>
        <PulseMark logoWidth={logoWidth} progress={logoProgress} isReducedMotion={isReducedMotion} />
      </Animated.View>
    </Animated.View>
  );
}

function play(value: SharedValue<number>, step: { delay: number; duration: number }, curve: readonly [number, number, number, number]) {
  value.set(withDelay(step.delay, withTiming(1, { duration: step.duration, easing: Easing.bezier(...curve) })));
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, zIndex: 10, overflow: 'hidden' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
