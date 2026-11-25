import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { BRAND_COLORS, EASING, FONT_FAMILY } from '@/theme';

import { SPLASH_TIMELINE, WORDMARK_LETTER_STAGGER } from '../lib/splash-timeline';

/** "Cal" in teal and "Net" in green, exactly like the logo wordmark. */
const LETTERS = [
  { char: 'C', color: BRAND_COLORS.teal },
  { char: 'a', color: BRAND_COLORS.teal },
  { char: 'l', color: BRAND_COLORS.teal },
  { char: 'N', color: BRAND_COLORS.green },
  { char: 'e', color: BRAND_COLORS.green },
  { char: 't', color: BRAND_COLORS.green },
] as const;

const FONT_SIZE = 40;
const LINE_HEIGHT = 50;

type SplashWordmarkProps = {
  /** Letters wait for the brand font so they never swap typeface mid-animation. */
  isFontReady: boolean;
  isReducedMotion: boolean;
};

/** The wordmark rises out of an invisible baseline mask, one letter after another. */
export function SplashWordmark({ isFontReady, isReducedMotion }: SplashWordmarkProps) {
  return (
    <View style={styles.mask} accessible accessibilityRole="header" accessibilityLabel="CalNet">
      {LETTERS.map((letter, index) => (
        <Letter
          key={index}
          char={letter.char}
          color={letter.color}
          delay={SPLASH_TIMELINE.wordmark.delay + index * WORDMARK_LETTER_STAGGER}
          isFontReady={isFontReady}
          isReducedMotion={isReducedMotion}
        />
      ))}
    </View>
  );
}

type LetterProps = {
  char: string;
  color: string;
  delay: number;
  isFontReady: boolean;
  isReducedMotion: boolean;
};

function Letter({ char, color, delay, isFontReady, isReducedMotion }: LetterProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!isFontReady) return;
    progress.set(
      isReducedMotion
        ? 1
        : withDelay(
            delay,
            withTiming(1, { duration: SPLASH_TIMELINE.wordmark.duration, easing: Easing.bezier(...EASING.emphasized) }),
          ),
    );
  }, [delay, isFontReady, isReducedMotion, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.4], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(progress.get(), [0, 1], [LINE_HEIGHT * 0.85, 0]) }],
  }));

  return <Animated.Text style={[styles.letter, { color }, style]}>{char}</Animated.Text>;
}

const styles = StyleSheet.create({
  mask: { flexDirection: 'row', height: LINE_HEIGHT, overflow: 'hidden' },
  letter: {
    fontFamily: FONT_FAMILY.displayExtraBold,
    fontSize: FONT_SIZE,
    lineHeight: LINE_HEIGHT,
    letterSpacing: -1.1,
  },
});
