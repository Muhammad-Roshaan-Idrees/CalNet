import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { BRAND_COLORS, EASING, FONT_FAMILY, SPACING } from '@/theme';

import {
  SPLASH_EXIT,
  SPLASH_MIN_DURATION,
  SPLASH_REDUCED_MOTION_DURATION,
  SPLASH_SLOW_HINT_DELAY,
  SPLASH_TIMELINE,
} from '../lib/splash-timeline';
import { PulseMark } from './PulseMark';
import { SplashWordmark } from './SplashWordmark';

const MARK_SIZE = 104;
const TAGLINE_COLOR = '#5B6E71';
const HINT_COLOR = '#8A9A9C';

type AnimatedSplashProps = {
  /** True once start-up work (saved session, theme, fonts, images) has finished. */
  isAppReady: boolean;
  /** Fonts load first; the wordmark waits for them so it never changes typeface mid-animation. */
  isFontReady: boolean;
  /** Called after the exit, when the splash can be unmounted. */
  onFinish: () => void;
};

/**
 * Branded intro on a cold start only: it is mounted once by the root layout, so returning
 * to the app from the background never replays it. Start-up work runs underneath, and the
 * splash leaves only when that work is done and the intro has finished playing.
 *
 * The native splash (app.json) is a plain white canvas, so this takes over seamlessly.
 */
export function AnimatedSplash({ isAppReady, isFontReady, onFinish }: AnimatedSplashProps) {
  const insets = useSafeAreaInsets();
  const isReducedMotion = useReducedMotion();
  const [isIntroComplete, setIntroComplete] = useState(false);
  const [isSlowHintVisible, setSlowHintVisible] = useState(false);

  const markProgress = useSharedValue(0);
  const taglineProgress = useSharedValue(0);
  const contentExit = useSharedValue(0);
  const canvasExit = useSharedValue(0);

  useEffect(() => {
    if (isReducedMotion) {
      markProgress.set(1);
      taglineProgress.set(1);
    } else {
      play(markProgress, SPLASH_TIMELINE.mark);
      play(taglineProgress, SPLASH_TIMELINE.tagline);
    }
    const introTimer = setTimeout(
      () => setIntroComplete(true),
      isReducedMotion ? SPLASH_REDUCED_MOTION_DURATION : SPLASH_MIN_DURATION,
    );
    const hintTimer = setTimeout(() => setSlowHintVisible(true), SPLASH_SLOW_HINT_DELAY);
    return () => {
      clearTimeout(introTimer);
      clearTimeout(hintTimer);
    };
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
    transform: [{ scale: interpolate(contentExit.get(), [0, 1], [1, 1.06]) }],
  }));
  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineProgress.get(),
    transform: [{ translateY: interpolate(taglineProgress.get(), [0, 1], [8, 0]) }],
  }));

  return (
    <Animated.View
      style={[styles.root, { backgroundColor: BRAND_COLORS.splash }, canvasStyle]}
      // Hide the native splash only once this view has painted, so there is no flash between them.
      onLayout={() => SplashScreen.hide()}
      accessibilityViewIsModal
    >
      <StatusBar style="dark" />
      <Animated.View style={[styles.center, contentStyle]}>
        <PulseMark size={MARK_SIZE} progress={markProgress} isReducedMotion={isReducedMotion} />
        <View style={styles.wordmark}>
          <SplashWordmark isFontReady={isFontReady} isReducedMotion={isReducedMotion} />
        </View>
        <Animated.View style={taglineStyle}>
          <Text style={[styles.tagline, isFontReady && styles.taglineBrandFont]}>
            Nutrition · Fitness · Expert care
          </Text>
        </Animated.View>
      </Animated.View>

      {isSlowHintVisible && !isAppReady ? (
        <SlowStartHint bottom={insets.bottom + SPACING.xxxl} isFontReady={isFontReady} />
      ) : null}
    </Animated.View>
  );
}

/** Shown only when start-up is slower than the intro, so a fast launch stays clean. */
function SlowStartHint({ bottom, isFontReady }: { bottom: number; isFontReady: boolean }) {
  const appear = useSharedValue(0);
  const breathe = useSharedValue(0);

  useEffect(() => {
    appear.set(withTiming(1, { duration: 360 }));
    breathe.set(withRepeat(withSequence(withTiming(1, { duration: 700 }), withTiming(0, { duration: 700 })), -1));
  }, [appear, breathe]);

  const style = useAnimatedStyle(() => ({ opacity: appear.get() * interpolate(breathe.get(), [0, 1], [0.55, 1]) }));

  return (
    <Animated.View style={[styles.hint, { bottom }, style]} accessibilityLiveRegion="polite">
      <Text style={[styles.hintText, isFontReady && styles.hintBrandFont]}>Preparing your day…</Text>
    </Animated.View>
  );
}

function play(
  value: SharedValue<number>,
  step: { delay: number; duration: number },
  curve: readonly [number, number, number, number] = EASING.emphasized,
) {
  value.set(withDelay(step.delay, withTiming(1, { duration: step.duration, easing: Easing.bezier(...curve) })));
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, zIndex: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: SPACING.xxxl },
  wordmark: { marginTop: SPACING.sm },
  tagline: {
    marginTop: SPACING.md,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: TAGLINE_COLOR,
  },
  taglineBrandFont: { fontFamily: FONT_FAMILY.bodySemiBold },
  hint: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  hintText: { fontSize: 13, lineHeight: 18, color: HINT_COLOR },
  hintBrandFont: { fontFamily: FONT_FAMILY.bodyMedium },
});
