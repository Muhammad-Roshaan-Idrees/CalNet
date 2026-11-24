import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

type BrandWordmarkProps = {
  size?: 'small' | 'large';
};

/** Typographic CalNet mark: a forest tile with a mint leaf-dot, then the name. */
export function BrandWordmark({ size = 'small' }: BrandWordmarkProps) {
  const { colors } = useAppTheme();
  const tileSize = size === 'large' ? 44 : 32;

  return (
    <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel="CalNet">
      <View
        style={[
          styles.tile,
          { width: tileSize, height: tileSize, borderRadius: tileSize * 0.3, backgroundColor: colors.primary },
        ]}
      >
        <AppText
          variant={size === 'large' ? 'title' : 'heading'}
          style={{ color: colors.onPrimary, fontWeight: '800' }}
        >
          c
        </AppText>
        <View
          style={[
            styles.dot,
            { backgroundColor: colors.accent, width: tileSize * 0.22, height: tileSize * 0.22 },
          ]}
        />
      </View>
      <AppText variant={size === 'large' ? 'title' : 'heading'} style={styles.name}>
        calnet
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  tile: { alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: '18%', right: '18%', borderRadius: RADIUS.pill },
  name: { fontWeight: '800', letterSpacing: -0.5 },
});
