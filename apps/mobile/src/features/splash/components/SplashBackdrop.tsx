import { StyleSheet, useWindowDimensions } from 'react-native';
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

/** Atmospheric colour washes behind the splash content. Purely decorative. */
export function SplashBackdrop({ washes, progress }: SplashBackdropProps) {
  const { width, height } = useWindowDimensions();
  const animatedStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  return (
    <Animated.View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[StyleSheet.absoluteFill, animatedStyle]}
    >
      <Svg width={width} height={height}>
        <Defs>
          {washes.map((wash) => (
            <RadialGradient
              key={wash.id}
              id={`splash-wash-${wash.id}`}
              gradientUnits="userSpaceOnUse"
              cx={wash.centerX * width}
              cy={wash.centerY * height}
              rx={wash.radiusX * width}
              ry={wash.radiusY * height}
            >
              <Stop offset={0} stopColor={wash.color} stopOpacity={wash.opacity} />
              <Stop offset={WASH_FADE_STOP} stopColor={wash.color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {washes.map((wash) => (
          <Rect key={wash.id} width={width} height={height} fill={`url(#splash-wash-${wash.id})`} />
        ))}
      </Svg>
    </Animated.View>
  );
}
