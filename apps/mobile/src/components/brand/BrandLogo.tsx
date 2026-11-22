import { Image, type ImageStyle } from 'expo-image';
import type { StyleProp } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';

/**
 * Two tones of every asset: `onLight` is the original artwork; `onDark` swaps the
 * dark-teal parts (plus, "Cal", swoosh) to off-white so nothing disappears on dark
 * surfaces. Regenerate with `python scripts/export-brand-assets.py <source.png> assets/images/brand`.
 */
const ASSETS = {
  logo: {
    onLight: require('@/assets/images/brand/calnet-logo.png'),
    onDark: require('@/assets/images/brand/calnet-logo-on-dark.png'),
    aspectRatio: 863 / 326,
  },
  mark: {
    onLight: require('@/assets/images/brand/calnet-mark.png'),
    onDark: require('@/assets/images/brand/calnet-mark-on-dark.png'),
    aspectRatio: 1,
  },
  wordmark: {
    onLight: require('@/assets/images/brand/calnet-wordmark.png'),
    onDark: require('@/assets/images/brand/calnet-wordmark-on-dark.png'),
    aspectRatio: 508 / 139,
  },
} as const;

type BrandLogoProps = {
  variant?: keyof typeof ASSETS;
  /** Rendered height in dp; width follows the asset's aspect ratio. */
  height: number;
  /** `auto` follows the colour scheme. Force `onDark` on always-dark surfaces like the splash. */
  tone?: 'auto' | 'onLight' | 'onDark';
  style?: StyleProp<ImageStyle>;
};

export function BrandLogo({ variant = 'logo', height, tone = 'auto', style }: BrandLogoProps) {
  const { isDark } = useAppTheme();
  const asset = ASSETS[variant];
  const resolved = tone === 'auto' ? (isDark ? 'onDark' : 'onLight') : tone;

  return (
    <Image
      source={asset[resolved]}
      style={[{ height, width: height * asset.aspectRatio }, style]}
      contentFit="contain"
      accessibilityRole="image"
      accessibilityLabel="CalNet"
    />
  );
}
