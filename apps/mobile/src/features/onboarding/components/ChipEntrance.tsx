import { useEffect, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { EASING, MOTION } from '@/theme';

type ChipEntranceProps = {
  /** Plays the entrance each time its slide becomes the visible one. */
  isActive: boolean;
  children: ReactNode;
};

const ENTRANCE_DELAY_MS = 200;
const RISE_DISTANCE = 12;

/** Positions a data chip over the photo's bottom-left edge and lets it rise in. */
export function ChipEntrance({ isActive, children }: ChipEntranceProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      isActive
        ? withDelay(
            ENTRANCE_DELAY_MS,
            withTiming(1, { duration: MOTION.surfaceEnter, easing: Easing.bezier(...EASING.enter) }),
          )
        : 0,
    );
  }, [isActive, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: interpolate(progress.get(), [0, 1], [RISE_DISTANCE, 0]) }],
  }));

  return <Animated.View style={[styles.anchor, animatedStyle]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', left: 16, bottom: -28 },
});
