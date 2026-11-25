import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { EASING, RADIUS, SPACING, type BezierCurve } from '@/theme';

import {
  SPLASH_EXIT_DURATION,
  SPLASH_INTRO_DURATION,
  SPLASH_REDUCED_MOTION_DURATION,
  SPLASH_RISE_DISTANCE,
  SPLASH_TIMELINE,
} from '../lib/splash-timeline';
import { DARK_SPLASH_PALETTE, LIGHT_SPLASH_PALETTE } from '../splash-tokens';
import { SplashBackdrop } from './SplashBackdrop';
import { SplashLogo } from './SplashLogo';

/** Visible logo width from the design (340 on a 390-wide screen). */
const LOGO_MAX_WIDTH = 340;
/** Space between the content and the bottom edge, and the optical lift of the centre stack. */
const BOTTOM_OFFSET = 64;
const PROGRESS_TRACK_WIDTH = 120;
const PROGRESS_TRACK_HEIGHT = 4;

type AnimatedSplashProps = {
  /** True once start-up work (session restore, fonts, config) has finished. */
  isAppReady: boolean;
  /** Called after the exit fade, when the splash can be unmounted. */
  onFinish: () => void;
};

/**
 * Branded intro shown over the navigator on cold start.
 *
 * The native splash (configured in `app.json`) shows only the background colour, so
 * this screen can take over on its first frame and play the intro from a blank canvas.
 * It leaves once the intro has played and `isAppReady` is true.
 */
export function AnimatedSplash({ isAppReady, onFinish }: AnimatedSplashProps) {
  const { isDark } = useAppTheme();
  const palette = isDark ? DARK_SPLASH_PALETTE : LIGHT_SPLASH_PALETTE;
  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isReducedMotion = useReducedMotion();
  const [isIntroComplete, setIntroComplete] = useState(false);

  const backdropProgress = useSharedValue(0);
  const markProgress = useSharedValue(0);
  const revealProgress = useSharedValue(0);
  const taglineProgress = useSharedValue(0);
  const progressGroupProgress = useSharedValue(0);
  const progressFill = useSharedValue(0);
  const visibility = useSharedValue(1);

  // Width is 0 during server rendering on web; fall back to the design width there.
  const logoWidth = screenWidth > 0 ? Math.min(LOGO_MAX_WIDTH, screenWidth - SPACING.lg * 2) : LOGO_MAX_WIDTH;

  useEffect(() => {
    // Reanimated honours the system Reduce Motion setting, so these resolve instantly there.
    playStep(backdropProgress, SPLASH_TIMELINE.backdrop, EASING.exit);
    playStep(markProgress, SPLASH_TIMELINE.logoMark, EASING.enter);
    playStep(revealProgress, SPLASH_TIMELINE.wordmarkReveal, EASING.emphasized);
    playStep(taglineProgress, SPLASH_TIMELINE.tagline, EASING.enter);
    playStep(progressGroupProgress, SPLASH_TIMELINE.progressGroup, EASING.exit);
    playStep(progressFill, SPLASH_TIMELINE.progressFill, EASING.emphasized);

    const introTimer = setTimeout(
      () => setIntroComplete(true),
      isReducedMotion ? SPLASH_REDUCED_MOTION_DURATION : SPLASH_INTRO_DURATION,
    );
    return () => clearTimeout(introTimer);
    // Plays once on mount; shared values are stable references.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isIntroComplete || !isAppReady) return;
    visibility.set(
      withTiming(0, { duration: SPLASH_EXIT_DURATION, easing: Easing.bezier(...EASING.exit) }, (isFinished) => {
        if (isFinished) scheduleOnRN(onFinish);
      }),
    );
  }, [isIntroComplete, isAppReady, onFinish, visibility]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: visibility.get() }));
  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineProgress.get(),
    transform: [{ translateY: interpolate(taglineProgress.get(), [0, 1], [SPLASH_RISE_DISTANCE, 0]) }],
  }));
  const progressGroupStyle = useAnimatedStyle(() => ({ opacity: progressGroupProgress.get() }));
  const progressFillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: progressFill.get() }] }));

  return (
    <Animated.View
      style={[styles.root, { backgroundColor: palette.background }, rootStyle]}
      // Hide the native splash only once this view has painted, so there is no flash between them.
      onLayout={() => SplashScreen.hide()}
      accessibilityViewIsModal
    >
      <SplashBackdrop washes={palette.washes} progress={backdropProgress} />

      <View style={styles.centerStack}>
        <SplashLogo
          width={logoWidth}
          isDark={isDark}
          markProgress={markProgress}
          revealProgress={revealProgress}
        />
        <Animated.View style={taglineStyle}>
          <AppText variant="body" align="center" style={[styles.tagline, { color: palette.tagline }]}>
            Eat well. Move more. Ask an expert.
          </AppText>
        </Animated.View>
      </View>

      <Animated.View
        style={[styles.progressGroup, { bottom: BOTTOM_OFFSET + insets.bottom }, progressGroupStyle]}
      >
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Loading CalNet"
          style={[styles.progressTrack, { backgroundColor: palette.progressTrack }]}
        >
          <Animated.View
            style={[
              styles.progressFill,
              { backgroundColor: palette.progressFill, boxShadow: palette.progressGlow },
              progressFillStyle,
            ]}
          />
        </View>
        <AppText variant="caption" align="center" style={{ color: palette.caption }}>
          Setting up your day…
        </AppText>
      </Animated.View>
    </Animated.View>
  );
}

/** Animates a 0 → 1 shared value along one timeline step. */
function playStep(
  value: SharedValue<number>,
  step: { delay: number; duration: number },
  curve: BezierCurve,
) {
  value.set(withDelay(step.delay, withTiming(1, { duration: step.duration, easing: Easing.bezier(...curve) })));
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
  },
  centerStack: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: BOTTOM_OFFSET,
  },
  tagline: {
    marginTop: SPACING.lg,
    lineHeight: 24,
  },
  progressGroup: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    alignItems: 'center',
    gap: SPACING.md,
  },
  progressTrack: {
    width: PROGRESS_TRACK_WIDTH,
    height: PROGRESS_TRACK_HEIGHT,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  progressFill: {
    width: '100%',
    height: '100%',
    borderRadius: RADIUS.pill,
    transformOrigin: 'left center',
  },
});
