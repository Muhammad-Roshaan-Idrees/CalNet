import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

const LIGHT_LOGO = require('@/assets/images/brand/calnet-logo.png');
const DARK_LOGO = require('@/assets/images/brand/calnet-logo-dark.png');

/** Pixel geometry of the logo assets (both share it). */
const LOGO_ASSET = {
  width: 879,
  height: 342,
  /** Transparent margin around the artwork, leaving room for the dark-mode glow. */
  padding: 24,
} as const;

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
  const scale = width / (LOGO_ASSET.width - LOGO_ASSET.padding * 2);
  const assetWidth = LOGO_ASSET.width * scale;
  const assetHeight = LOGO_ASSET.height * scale;
  const assetPadding = LOGO_ASSET.padding * scale;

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
          source={isDark ? DARK_LOGO : LIGHT_LOGO}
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
