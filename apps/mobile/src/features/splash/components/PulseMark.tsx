import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { getLogoLayout, LOGO_SOURCES } from '@/components/brand/logo-asset';
import { BRAND_COLORS } from '@/theme';

import { SPLASH_TIMELINE, WAVE_COUNT } from '../lib/splash-timeline';

type PulseMarkProps = {
  /** Visible width of the logo artwork. */
  logoWidth: number;
  /** 0 → 1 entrance of the logo. */
  progress: SharedValue<number>;
  isReducedMotion: boolean;
};

/** Wave size when it is born (behind the logo) and when it fades out, relative to the logo width. */
const WAVE_START_SCALE = 0.55;
const WAVE_END_SCALE = 2.1;
/** Waves slow down as they travel, like a ripple on water (higher = slows sooner). */
const WAVE_DECELERATION = 2.4;

/** The official CalNet logo, with soft waves rippling outward from behind it. */
export function PulseMark({ logoWidth, progress, isReducedMotion }: PulseMarkProps) {
  const { assetWidth, assetHeight, assetPadding } = getLogoLayout(logoWidth);

  const logoStyle = useAnimatedStyle(() => {
    const value = progress.get();
    return {
      opacity: interpolate(value, [0, 0.5], [0, 1], 'clamp'),
      transform: [{ scale: interpolate(value, [0, 1], [0.92, 1]) }],
    };
  });

  return (
    <View style={styles.stage}>
      {isReducedMotion
        ? null
        : Array.from({ length: WAVE_COUNT }, (_, index) => <Wave key={index} index={index} diameter={logoWidth} />)}
      <Animated.View style={[{ width: assetWidth, height: assetHeight, margin: -assetPadding }, logoStyle]}>
        <Image
          source={LOGO_SOURCES.light}
          style={{ width: assetWidth, height: assetHeight }}
          contentFit="contain"
          accessibilityLabel="CalNet"
          accessibilityRole="image"
        />
      </Animated.View>
    </View>
  );
}

function Wave({ index, diameter }: { index: number; diameter: number }) {
  const life = useSharedValue(0);
  const { delay, duration } = SPLASH_TIMELINE.wave;

  useEffect(() => {
    life.set(
      withDelay(
        delay + (duration / WAVE_COUNT) * index,
        withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false),
      ),
    );
  }, [life, delay, duration, index]);

  const waveStyle = useAnimatedStyle(() => {
    const value = life.get();
    // Ease-out applied here (not in the timing) keeps every wave on one steady clock.
    const travel = 1 - Math.pow(1 - value, WAVE_DECELERATION);
    return {
      // Fades in gently behind the logo, peaks early, then dissolves as it travels out.
      opacity: interpolate(value, [0, 0.18, 0.55, 1], [0, 0.42, 0.18, 0]),
      transform: [{ scale: interpolate(travel, [0, 1], [WAVE_START_SCALE, WAVE_END_SCALE]) }],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wave,
        { width: diameter, height: diameter, borderRadius: diameter / 2 },
        waveStyle,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', justifyContent: 'center' },
  wave: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: BRAND_COLORS.green,
    backgroundColor: 'rgba(31, 163, 92, 0.035)',
  },
});
