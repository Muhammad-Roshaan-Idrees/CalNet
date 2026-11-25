import { useEffect } from 'react';
import { Easing, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';

import { EASING } from '@/theme';

/**
 * 0 → 1 each time its slide becomes the visible one, and back to 0 when it leaves, so the
 * data inside a card (rings, bars, checks) replays whenever the user returns to it.
 */
export function useActivation(isActive: boolean, delay = 0, duration = 700): SharedValue<number> {
  const value = useSharedValue(0);
  const isReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isActive) {
      value.set(withTiming(0, { duration: 160 }));
      return;
    }
    value.set(
      isReducedMotion
        ? 1
        : withDelay(delay, withTiming(1, { duration, easing: Easing.bezier(...EASING.emphasized) })),
    );
  }, [isActive, delay, duration, isReducedMotion, value]);

  return value;
}
