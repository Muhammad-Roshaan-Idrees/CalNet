import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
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
import { brandColors, spacing } from '@/theme';

/**
 * Motion spec (ms). Springs carry the physical moments; timing curves carry the exit.
 * Whole sequence is about 1.5 s.
 *
 *   0    mark springs in: scale 0.6 -> 1, swings -14deg -> 0 (the orbit settling), fades in
 *   430  mark lands: light haptic
 *   360  wordmark rises 14px with a soft spring
 *  1000  exit: mark + wordmark zoom toward the viewer and fade, surface dissolves,
 *        app content underneath scales 0.94 -> 1 (driven via `reveal`)
 */
const T = {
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

const SPRING = {
  markIn: { duration: 700, dampingRatio: 0.62 },
  wordIn: { duration: 650, dampingRatio: 0.85 },
} as const;

/** Apple-style "emphasised decelerate" curve. */
const DECELERATE = Easing.bezier(0.16, 1, 0.3, 1);
const ACCELERATE = Easing.bezier(0.4, 0, 1, 1);

function landHaptic() {
  if (Platform.OS !== 'web') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

type SplashOverlayProps = {
  /** True once the first screen has what it needs (fonts now, auth session later). */
  isAppReady: boolean;
  /** 0 → 1 as the overlay leaves; the root layout scales app content with it. */
  reveal: SharedValue<number>;
  /** First layout: the native launch screen can hide now that this covers it. */
  onLayout: () => void;
  /** After the exit; the parent unmounts the overlay. */
  onFinish: () => void;
};

export function SplashOverlay({ isAppReady, reveal, onLayout, onFinish }: SplashOverlayProps) {
  const reduceMotion = useReducedMotion();
  const [introDone, setIntroDone] = useState(false);

  const mark = useSharedValue(reduceMotion ? 1 : 0);
  const word = useSharedValue(reduceMotion ? 1 : 0);
  const exit = useSharedValue(0);
  const surface = useSharedValue(1);

  // Intro
  useEffect(() => {
    if (reduceMotion) {
      const id = setTimeout(() => setIntroDone(true), T.reducedHold);
      return () => clearTimeout(id);
    }

    mark.set(withSpring(1, SPRING.markIn));
    word.set(withDelay(T.wordDelay, withSpring(1, SPRING.wordIn)));

    // Gate the exit on the clock, not on an animation callback: callbacks don't
    // fire while frames are paused (app backgrounded), which would strand the splash.
    const hapticId = setTimeout(landHaptic, T.markLand);
    const introId = setTimeout(() => setIntroDone(true), T.introDone);
    return () => {
      clearTimeout(hapticId);
      clearTimeout(introId);
    };
  }, [reduceMotion, mark, word]);

  // Exit, once the intro has played AND the app is ready (whichever is later).
  useEffect(() => {
    if (!introDone || !isAppReady) return;

    if (reduceMotion) {
      reveal.set(1);
      surface.set(withTiming(0, { duration: T.reducedExit }));
      const reducedId = setTimeout(onFinish, T.reducedExit + 50);
      return () => clearTimeout(reducedId);
    }

    exit.set(withDelay(T.hold, withTiming(1, { duration: T.exitContent, easing: ACCELERATE })));
    reveal.set(withDelay(
      T.hold + T.exitSurfaceDelay,
      withSpring(1, { duration: 700, dampingRatio: 0.9 }),
    ));
    surface.set(
      withDelay(
        T.hold + T.exitSurfaceDelay,
        withTiming(0, { duration: T.exitSurface, easing: DECELERATE }, (finished) => {
          if (finished) scheduleOnRN(onFinish);
        }),
      ),
    );

    // Safety net: unmount even if the completion callback never fires. onFinish is idempotent.
    const fallbackId = setTimeout(onFinish, T.hold + T.exitSurfaceDelay + T.exitSurface + 200);
    return () => clearTimeout(fallbackId);
  }, [introDone, isAppReady, reduceMotion, exit, reveal, surface, onFinish]);

  const surfaceStyle = useAnimatedStyle(() => ({ opacity: surface.value }));

  const groupStyle = useAnimatedStyle(() => ({
    opacity: 1 - exit.value,
    transform: [{ scale: interpolate(exit.value, [0, 1], [1, 1.35]) }],
  }));

  const markStyle = useAnimatedStyle(() => ({
    opacity: interpolate(mark.value, [0, 0.4], [0, 1], 'clamp'),
    transform: [
      { scale: interpolate(mark.value, [0, 1], [0.6, 1]) },
      { rotate: `${interpolate(mark.value, [0, 1], [-14, 0])}deg` },
    ],
  }));

  const wordStyle = useAnimatedStyle(() => ({
    opacity: interpolate(word.value, [0, 0.6], [0, 1], 'clamp'),
    transform: [{ translateY: (1 - word.value) * 14 }],
  }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.surface, surfaceStyle]}
      onLayout={onLayout}
      pointerEvents={introDone ? 'none' : 'auto'}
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
