import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { EASING } from '@/theme';

const STEP_DELAY = 60;
const DURATION = 460;
const RISE = 14;

type RevealProps = {
  /** Position in the screen's reading order; each step arrives a beat after the previous one. */
  order?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * A quiet entrance: content rises a few points and fades in, one block after another.
 * Plain transform + opacity (never a layout animation), so the block keeps its place in
 * the layout on every platform. Skipped when the system asks for reduced motion.
 */
export function Reveal({ order = 0, style, children }: RevealProps) {
  const isReducedMotion = useReducedMotion();
  const progress = useSharedValue(isReducedMotion ? 1 : 0);

  useEffect(() => {
    if (isReducedMotion) return;
    progress.set(
      withDelay(order * STEP_DELAY, withTiming(1, { duration: DURATION, easing: Easing.bezier(...EASING.enter) })),
    );
  }, [isReducedMotion, order, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: interpolate(progress.get(), [0, 1], [RISE, 0]) }],
  }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}
