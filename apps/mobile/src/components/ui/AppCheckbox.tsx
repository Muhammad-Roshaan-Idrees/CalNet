import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING, TOUCH_TARGET } from '@/theme';

import { AppIcon } from './AppIcon';
import { AppText } from './AppText';

type AppCheckboxProps = {
  isChecked: boolean;
  onChange: (isChecked: boolean) => void;
  /** Plain-text label used for screen readers. */
  accessibilityLabel: string;
  children: ReactNode;
  errorMessage?: string;
};

export function AppCheckbox({ isChecked, onChange, accessibilityLabel, children, errorMessage }: AppCheckboxProps) {
  const { colors } = useAppTheme();
  const borderColor = errorMessage ? colors.danger : isChecked ? colors.primary : colors.borderStrong;

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => onChange(!isChecked)}
        accessibilityRole="checkbox"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ checked: isChecked }}
        style={styles.row}
      >
        <View
          style={[
            styles.box,
            { borderColor, backgroundColor: isChecked ? colors.primary : colors.surface },
          ]}
        >
          {isChecked ? <AppIcon name="check" size={14} color={colors.onPrimary} /> : null}
        </View>
        <View style={styles.label}>{children}</View>
      </Pressable>
      {errorMessage ? (
        <AppText variant="footnote" tone="danger" accessibilityLiveRegion="polite">
          {errorMessage}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: SPACING.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: TOUCH_TARGET.minimum },
  box: {
    width: 22,
    height: 22,
    borderRadius: RADIUS.sm - 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { flex: 1 },
});
