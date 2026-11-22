import { useEffect, useRef } from 'react';
import {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

const STEP_MS = 50;

/**
 * A short horizontal shake when `isInvalid` turns on, the platform's familiar
 * "that didn't work" signal (as on the iOS passcode screen). Under Reduce Motion
 * Reanimated skips the movement; the error colour and message still show.
 */
export function useShake(isInvalid: boolean) {
  const offset = useSharedValue(0);
  const wasInvalid = useRef(isInvalid);

  useEffect(() => {
    if (isInvalid && !wasInvalid.current) {
      offset.set(
        withSequence(
          withTiming(-6, { duration: STEP_MS }),
          withTiming(6, { duration: STEP_MS }),
          withTiming(-4, { duration: STEP_MS }),
          withTiming(4, { duration: STEP_MS }),
          withTiming(0, { duration: STEP_MS }),
        ),
      );
    }
    wasInvalid.current = isInvalid;
  }, [isInvalid, offset]);

  return useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
}
