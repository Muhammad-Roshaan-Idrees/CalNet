import { useMemo, useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import {
  Easing,
  useAnimatedReaction,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { EASING } from '@/theme';

/** A drag past this share of the screen width turns the page, like standard pagers. */
const DISTANCE_THRESHOLD = 0.16;
/** A flick faster than this (px/s) turns the page however short it was. */
const VELOCITY_THRESHOLD = 350;
/** Resistance when dragging past the first or last page. */
const EDGE_RESISTANCE = 0.3;
/** Horizontal travel before the pan claims the touch, so taps and vertical scrolls still work. */
const ACTIVATION_OFFSET = 10;

const SETTLE_SPRING = { damping: 30, stiffness: 260, mass: 1, overshootClamping: true } as const;
const BUTTON_TIMING = { duration: 520, easing: Easing.bezier(...EASING.emphasized) } as const;

export type SwipePager = {
  /** Position in pages; drives every animated layer. */
  progress: SharedValue<number>;
  activeIndex: number;
  gesture: ReturnType<typeof Gesture.Pan>;
  goTo: (index: number) => void;
};

/**
 * A pager that turns on a short swipe or a quick flick (instead of the half-screen drag
 * native paging needs), with a spring settle that carries the finger's speed.
 */
export function useSwipePager(pageCount: number, pageWidth: number): SwipePager {
  const progress = useSharedValue(0);
  const startProgress = useSharedValue(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const isReducedMotion = useReducedMotion();
  const lastIndex = pageCount - 1;

  useAnimatedReaction(
    () => Math.round(progress.get()),
    (index, previous) => {
      if (index !== previous) scheduleOnRN(setActiveIndex, Math.min(Math.max(index, 0), lastIndex));
    },
  );

  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-ACTIVATION_OFFSET, ACTIVATION_OFFSET])
        .failOffsetY([-ACTIVATION_OFFSET * 1.5, ACTIVATION_OFFSET * 1.5])
        .onStart(() => {
          startProgress.set(progress.get());
        })
        .onUpdate((event) => {
          if (pageWidth === 0) return;
          let next = startProgress.get() - event.translationX / pageWidth;
          if (next < 0) next *= EDGE_RESISTANCE;
          if (next > lastIndex) next = lastIndex + (next - lastIndex) * EDGE_RESISTANCE;
          progress.set(next);
        })
        .onEnd((event) => {
          if (pageWidth === 0) return;
          const origin = Math.round(startProgress.get());
          const dragged = -event.translationX / pageWidth;
          let target = origin;
          if (dragged > DISTANCE_THRESHOLD || -event.velocityX > VELOCITY_THRESHOLD) target = origin + 1;
          else if (dragged < -DISTANCE_THRESHOLD || event.velocityX > VELOCITY_THRESHOLD) target = origin - 1;
          target = Math.min(Math.max(target, 0), lastIndex);
          progress.set(withSpring(target, { ...SETTLE_SPRING, velocity: -event.velocityX / pageWidth }));
        }),
    [lastIndex, pageWidth, progress, startProgress],
  );

  const goTo = (index: number) => {
    const target = Math.min(Math.max(index, 0), lastIndex);
    progress.set(isReducedMotion ? target : withTiming(target, BUTTON_TIMING));
  };

  return { progress, activeIndex, gesture, goTo };
}
