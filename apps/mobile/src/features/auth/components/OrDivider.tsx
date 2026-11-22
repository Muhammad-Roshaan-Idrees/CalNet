import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { spacing } from '@/theme';

type OrDividerProps = {
  label: string;
};

export function OrDivider({ label }: OrDividerProps) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.row} accessibilityRole="text" accessibilityLabel={label}>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
      <AppText variant="sm" color={colors.muted}>
        {label}
      </AppText>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
});
