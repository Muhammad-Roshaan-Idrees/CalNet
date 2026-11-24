import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { SPACING } from '@/theme';

export function OrDivider() {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row} accessible={false}>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
      <AppText variant="footnote" tone="secondary">
        or
      </AppText>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  line: { flex: 1, height: StyleSheet.hairlineWidth * 2 },
});
