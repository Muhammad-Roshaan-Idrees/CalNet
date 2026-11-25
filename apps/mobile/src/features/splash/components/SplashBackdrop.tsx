import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { SplashWash } from '../splash-tokens';

type SplashBackdropProps = {
  washes: readonly SplashWash[];
  /** 0 → 1 fade-in progress. */
  progress: SharedValue<number>;
};

/** Where each wash fades to fully transparent, as a fraction of its radius. */
const WASH_FADE_STOP = 0.7;

/**
 * Atmospheric colour washes behind the splash content. Purely decorative.
 * Gradients use bounding-box units, so the drawing never depends on the measured
 * screen size (which is unknown during server rendering on web).
 */
export function SplashBackdrop({ washes, progress }: SplashBackdropProps) {
  const animatedStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  return (
    <Animated.View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[StyleSheet.absoluteFill, animatedStyle]}
    >
      <Svg width="100%" height="100%">
        <Defs>
          {washes.map((wash) => (
            <RadialGradient
              key={wash.id}
              id={`splash-wash-${wash.id}`}
              gradientUnits="objectBoundingBox"
              cx={wash.centerX}
              cy={wash.centerY}
              rx={wash.radiusX}
              ry={wash.radiusY}
            >
              <Stop offset={0} stopColor={wash.color} stopOpacity={wash.opacity} />
              <Stop offset={WASH_FADE_STOP} stopColor={wash.color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {washes.map((wash) => (
          <Rect key={wash.id} width="100%" height="100%" fill={`url(#splash-wash-${wash.id})`} />
        ))}
      </Svg>
    </Animated.View>
  );
}
