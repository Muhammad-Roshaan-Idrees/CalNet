import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

/**
 * Darkens the top (for the white progress bar and buttons) and the bottom (for the floating
 * card), leaving the middle of the photo untouched.
 */
export function PhotoShade() {
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} preserveAspectRatio="none" pointerEvents="none">
      <Defs>
        <LinearGradient id="onboarding-shade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#04161A" stopOpacity={0.55} />
          <Stop offset="0.26" stopColor="#04161A" stopOpacity={0} />
          <Stop offset="0.55" stopColor="#04161A" stopOpacity={0} />
          <Stop offset="1" stopColor="#04161A" stopOpacity={0.5} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#onboarding-shade)" />
    </Svg>
  );
}
