import { StyleSheet, View } from 'react-native';

import { BrandLogo } from './BrandLogo';

type BrandLockupProps = {
  /** Height of the mark in dp; the wordmark is sized from it so the text stays legible. */
  size?: number;
  tone?: 'auto' | 'onLight' | 'onDark';
};

/**
 * Mark and wordmark set side by side at their own sizes. Use this in headers instead of
 * the single `logo` image, whose padding and wide shape make the text too small to read.
 */
export function BrandLockup({ size = 30, tone = 'auto' }: BrandLockupProps) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="image"
      accessibilityLabel="CalNet"
    >
      <BrandLogo variant="mark" height={size} tone={tone} />
      <BrandLogo variant="wordmark" height={Math.round(size * 0.72)} tone={tone} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
