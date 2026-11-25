import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { slideDistance } from '../lib/slide-motion';

/** Vertical drift (px) of a layer that is a full page away from the centre. */
const OFFCENTRE_DRIFT = 22;
/** Rise (px) of each layer during the first appearance. */
const ENTRANCE_RISE = 18;
/** How much of the entrance timeline each layer takes to arrive. */
const ENTRANCE_SPAN = 0.45;

type ParallaxLayerProps = {
  index: number;
  width: number;
  /** Pager position in pages. */
  progress: SharedValue<number>;
  /** Fraction of the screen width this layer moves against the page. */
  factor: number;
  /** First-appearance timeline (0 → 1) and when, within it, this layer arrives. */
  entrance: SharedValue<number>;
  entranceStart: number;
  motionScale: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * One layer of a slide. Layers move at different speeds while swiping and arrive one after
 * another on first appearance, so the content feels stacked in depth rather than flat.
 */
export function ParallaxLayer({
  index,
  width,
  progress,
  factor,
  entrance,
  entranceStart,
  motionScale,
  style,
  children,
}: ParallaxLayerProps) {
  const animatedStyle = useAnimatedStyle(() => {
    const distance = slideDistance(progress.get(), index);
    const arrival = interpolate(entrance.get(), [entranceStart, entranceStart + ENTRANCE_SPAN], [0, 1], 'clamp');
    return {
      opacity: interpolate(Math.abs(distance), [0, 0.45], [1, 0], 'clamp') * arrival,
      transform: [
        { translateX: distance * width * factor * motionScale },
        { translateY: (Math.abs(distance) * OFFCENTRE_DRIFT + (1 - arrival) * ENTRANCE_RISE) * motionScale },
      ],
    };
  });

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}
