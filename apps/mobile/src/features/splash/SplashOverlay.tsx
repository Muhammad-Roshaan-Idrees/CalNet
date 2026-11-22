import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { BrandLogo } from '@/components/brand/BrandLogo';
import { haptics } from '@/lib/haptics';
import { brandColors, spacing } from '@/theme';

const TIMING = {
  markLand: 430,
  wordDelay: 360,
  introDone: 900,
  hold: 160,
  exitContent: 320,
  exitSurfaceDelay: 120,
  exitSurface: 360,
  reducedHold: 450,
  reducedExit: 220,
} as const;

const MARK_SIZE = 112;
const WORDMARK_HEIGHT = 40;

const SPRINGS = {
  markIn: { duration: 700, dampingRatio: 0.62 },
  wordIn: { duration: 650, dampingRatio: 0.85 },
} as const;

const DECELERATE = Easing.bezier(0.16, 1, 0.3, 1);
const ACCELERATE = Easing.bezier(0.4, 0, 1, 1);


type SplashOverlayProps = {
  isAppReady: boolean;
  reveal: SharedValue<number>;
  onLayout: () => void;
  onFinish: () => void;
};

export function SplashOverlay({ isAppReady, reveal, onLayout, onFinish }: SplashOverlayProps) {
  const reduceMotion = useReducedMotion();
  const [isIntroDone, setIntroDone] = useState(false);

  const markProgress = useSharedValue(reduceMotion ? 1 : 0);
  const wordmarkProgress = useSharedValue(reduceMotion ? 1 : 0);
  const exitProgress = useSharedValue(0);
  const surfaceOpacity = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      const reducedIntroTimer = setTimeout(() => setIntroDone(true), TIMING.reducedHold);
      return () => clearTimeout(reducedIntroTimer);
    }

    markProgress.set(withSpring(1, SPRINGS.markIn));
    wordmarkProgress.set(withDelay(TIMING.wordDelay, withSpring(1, SPRINGS.wordIn)));

    const hapticTimer = setTimeout(haptics.light, TIMING.markLand);
    const introTimer = setTimeout(() => setIntroDone(true), TIMING.introDone);
    return () => {
      clearTimeout(hapticTimer);
      clearTimeout(introTimer);
    };
  }, [reduceMotion, markProgress, wordmarkProgress]);

  useEffect(() => {
    if (!isIntroDone || !isAppReady) return;

    if (reduceMotion) {
      reveal.set(1);
      surfaceOpacity.set(withTiming(0, { duration: TIMING.reducedExit }));
      const reducedExitTimer = setTimeout(onFinish, TIMING.reducedExit + 50);
      return () => clearTimeout(reducedExitTimer);
    }

    exitProgress.set(withDelay(TIMING.hold, withTiming(1, { duration: TIMING.exitContent, easing: ACCELERATE })));
    reveal.set(withDelay(
      TIMING.hold + TIMING.exitSurfaceDelay,
      withSpring(1, { duration: 700, dampingRatio: 0.9 }),
    ));
    surfaceOpacity.set(
      withDelay(
        TIMING.hold + TIMING.exitSurfaceDelay,
        withTiming(0, { duration: TIMING.exitSurface, easing: DECELERATE }, (finished) => {
          if (finished) scheduleOnRN(onFinish);
        }),
      ),
    );

    const exitFallbackTimer = setTimeout(onFinish, TIMING.hold + TIMING.exitSurfaceDelay + TIMING.exitSurface + 200);
    return () => clearTimeout(exitFallbackTimer);
  }, [isIntroDone, isAppReady, reduceMotion, exitProgress, reveal, surfaceOpacity, onFinish]);

  const surfaceStyle = useAnimatedStyle(() => ({ opacity: surfaceOpacity.value }));

  const groupStyle = useAnimatedStyle(() => ({
    opacity: 1 - exitProgress.value,
    transform: [{ scale: interpolate(exitProgress.value, [0, 1], [1, 1.35]) }],
  }));

  const markStyle = useAnimatedStyle(() => ({
    opacity: interpolate(markProgress.value, [0, 0.4], [0, 1], 'clamp'),
    transform: [
      { scale: interpolate(markProgress.value, [0, 1], [0.6, 1]) },
      { rotate: `${interpolate(markProgress.value, [0, 1], [-14, 0])}deg` },
    ],
  }));

  const wordStyle = useAnimatedStyle(() => ({
    opacity: interpolate(wordmarkProgress.value, [0, 0.6], [0, 1], 'clamp'),
    transform: [{ translateY: (1 - wordmarkProgress.value) * 14 }],
  }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.surface, surfaceStyle]}
      onLayout={onLayout}
      pointerEvents={isIntroDone ? 'none' : 'auto'}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="CalNet is loading"
    >
      <StatusBar style="light" />
      <Animated.View style={[styles.content, groupStyle]}>
        <Animated.View style={markStyle}>
          <BrandLogo variant="mark" tone="onDark" height={MARK_SIZE} />
        </Animated.View>
        <Animated.View style={wordStyle}>
          <BrandLogo variant="wordmark" tone="onDark" height={WORDMARK_HEIGHT} />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  surface: {
    backgroundColor: brandColors.night,
    zIndex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
  },
});