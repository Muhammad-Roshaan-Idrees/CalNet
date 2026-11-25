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
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { MARK_ASPECT_RATIO, MARK_SOURCE } from '@/components/brand/logo-asset';
import { BRAND_COLORS, EASING } from '@/theme';

import { PULSE_RING_COUNT, SPLASH_TIMELINE } from '../lib/splash-timeline';

type PulseMarkProps = {
  /** Visible width of the mark. */
  size: number;
  /** 0 → 1 entrance of the mark itself. */
  progress: SharedValue<number>;
  isReducedMotion: boolean;
};

/** How far a ring grows before it fades out, relative to the mark's halo. */
const RING_MAX_SCALE = 2.7;

/**
 * The logo mark with a soft halo and rings that breathe outward from it, like a heartbeat,
 * for as long as the app is still loading.
 */
export function PulseMark({ size, progress, isReducedMotion }: PulseMarkProps) {
  const haloSize = size * 1.35;
  const markStyle = useAnimatedStyle(() => {
    const value = progress.get();
    return {
      opacity: interpolate(value, [0, 0.35], [0, 1], 'clamp'),
      transform: [
        { scale: interpolate(value, [0, 1], [0.72, 1]) },
        { rotate: `${interpolate(value, [0, 1], [-14, 0])}deg` },
      ],
    };
  });
  const haloStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.2, 1], [0, 1], 'clamp'),
    transform: [{ scale: interpolate(progress.get(), [0, 1], [0.6, 1]) }],
  }));

  return (
    <View style={{ width: haloSize, height: haloSize, alignItems: 'center', justifyContent: 'center' }}>
      {isReducedMotion
        ? null
        : Array.from({ length: PULSE_RING_COUNT }, (_, index) => (
            <PulseRing key={index} index={index} diameter={haloSize} />
          ))}
      <Animated.View style={[StyleSheet.absoluteFill, haloStyle]}>
        <Svg width={haloSize} height={haloSize}>
          <Defs>
            <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={BRAND_COLORS.green} stopOpacity={0.16} />
              <Stop offset="0.6" stopColor={BRAND_COLORS.lime} stopOpacity={0.06} />
              <Stop offset="1" stopColor={BRAND_COLORS.lime} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={haloSize / 2} cy={haloSize / 2} r={haloSize / 2} fill="url(#halo)" />
        </Svg>
      </Animated.View>
      <Animated.View style={markStyle}>
        <Image
          source={MARK_SOURCE}
          style={{ width: size, height: size / MARK_ASPECT_RATIO }}
          contentFit="contain"
          accessibilityLabel="CalNet"
          accessibilityRole="image"
        />
      </Animated.View>
    </View>
  );
}

function PulseRing({ index, diameter }: { index: number; diameter: number }) {
  const cycle = useSharedValue(0);
  const { delay, duration } = SPLASH_TIMELINE.pulses;

  useEffect(() => {
    cycle.set(
      withDelay(
        delay + (duration / PULSE_RING_COUNT) * index,
        withRepeat(withTiming(1, { duration, easing: Easing.bezier(...EASING.emphasized) }), -1, false),
      ),
    );
  }, [cycle, delay, duration, index]);

  const ringStyle = useAnimatedStyle(() => {
    const value = cycle.get();
    return {
      opacity: interpolate(value, [0, 0.12, 1], [0, 0.55, 0]),
      transform: [{ scale: interpolate(value, [0, 1], [0.7, RING_MAX_SCALE]) }],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ring,
        { width: diameter, height: diameter, borderRadius: diameter / 2, borderColor: BRAND_COLORS.green },
        ringStyle,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 1.25 },
});
