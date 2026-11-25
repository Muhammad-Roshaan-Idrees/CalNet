import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

type AppCardProps = {
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  tone?: 'surface' | 'brand' | 'muted';
  /** For a card holding ListRows: a slim inset, since each row already has its own padding. */
  isList?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function AppCard({ children, onPress, accessibilityLabel, tone = 'surface', isList = false, style }: AppCardProps) {
  const { colors } = useAppTheme();
  const toneStyle = {
    surface: { backgroundColor: colors.surface, borderColor: colors.border },
    brand: { backgroundColor: colors.primary, borderColor: colors.primary },
    muted: { backgroundColor: colors.surfaceMuted, borderColor: colors.surfaceMuted },
  }[tone];

  if (!onPress) {
    return <View style={[styles.card, isList && styles.list, toneStyle, style]}>{children}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.card, isList && styles.list, toneStyle, { opacity: pressed ? 0.85 : 1 }, style]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
  },
  list: { padding: SPACING.xs },
});
