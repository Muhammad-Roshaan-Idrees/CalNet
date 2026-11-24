import { Image } from 'expo-image';
import { View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';

import { getLogoLayout, LOGO_SOURCES } from './logo-asset';

type BrandLogoProps = {
  /** Visible artwork width in px. */
  width?: number;
};

/** The official CalNet logo (mark and wordmark), never recoloured. */
export function BrandLogo({ width = 112 }: BrandLogoProps) {
  const { isDark } = useAppTheme();
  const { assetWidth, assetHeight, assetPadding } = getLogoLayout(width);

  return (
    <View style={{ width: assetWidth, height: assetHeight, margin: -assetPadding }}>
      <Image
        source={isDark ? LOGO_SOURCES.dark : LOGO_SOURCES.light}
        style={{ width: assetWidth, height: assetHeight }}
        contentFit="contain"
        accessibilityRole="image"
        accessibilityLabel="CalNet"
      />
    </View>
  );
}
