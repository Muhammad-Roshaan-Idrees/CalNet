import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { getLogoLayout, LOGO_SOURCES } from '@/components/brand/logo-asset';

/** Fraction of the asset width covered by the mark (leaf, cross, ring) before the wordmark. */
const MARK_WIDTH_FRACTION = 0.4;
const MARK_START_SCALE = 0.92;

type SplashLogoProps = {
  /** Visible artwork width in px, excluding the asset's transparent padding. */
  width: number;
  isDark: boolean;
  /** 0 → 1: the mark fades and scales in. */
  markProgress: SharedValue<number>;
  /** 0 → 1: a left-to-right mask reveals the wordmark. */
  revealProgress: SharedValue<number>;
};

/**
 * The CalNet logo, unaltered. Dark mode uses the same artwork with a baked-in light
 * outline so the deep-teal parts stay legible on dark surfaces.
 */
export function SplashLogo({ width, isDark, markProgress, revealProgress }: SplashLogoProps) {
  const { assetWidth, assetHeight, assetPadding } = getLogoLayout(width);

  const markStyle = useAnimatedStyle(() => ({
    opacity: markProgress.get(),
    transform: [{ scale: interpolate(markProgress.get(), [0, 1], [MARK_START_SCALE, 1]) }],
  }));

  const maskStyle = useAnimatedStyle(() => ({
    width: interpolate(revealProgress.get(), [0, 1], [MARK_WIDTH_FRACTION, 1]) * assetWidth,
  }));

  return (
    // Negative margins cancel the transparent padding so layout spacing matches the design.
    <View style={{ width: assetWidth, height: assetHeight, margin: -assetPadding }}>
      <Animated.View style={[styles.mask, { height: assetHeight }, markStyle, maskStyle]}>
        <Image
          source={isDark ? LOGO_SOURCES.dark : LOGO_SOURCES.light}
          style={{ width: assetWidth, height: assetHeight }}
          contentFit="contain"
          accessibilityLabel="CalNet"
          accessibilityRole="image"
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  mask: { overflow: 'hidden', transformOrigin: 'left center' },
});
