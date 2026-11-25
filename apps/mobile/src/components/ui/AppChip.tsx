import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SCREEN_GUTTER, SPACING, TOUCH_TARGET } from '@/theme';

import { AppText } from './AppText';

type AppChipProps = {
  label: string;
  isSelected: boolean;
  onPress: () => void;
};

export function AppChip({ label, isSelected, onPress }: AppChipProps) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: isSelected ? colors.primary : colors.surface,
          borderColor: isSelected ? colors.primary : colors.border,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <AppText variant="footnoteStrong" style={{ color: isSelected ? colors.onPrimary : colors.textPrimary }}>
        {label}
      </AppText>
    </Pressable>
  );
}

type ChipOption<Value extends string> = { value: Value; label: string };

type AppChipRowProps<Value extends string> = {
  options: readonly ChipOption<Value>[];
  selectedValue: Value;
  onChange: (value: Value) => void;
  accessibilityLabel: string;
};

/** Horizontally scrolling single-select filter row that bleeds to the screen edges. */
export function AppChipRow<Value extends string>({
  options,
  selectedValue,
  onChange,
  accessibilityLabel,
}: AppChipRowProps<Value>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={accessibilityLabel}
      style={styles.row}
      contentContainerStyle={styles.rowContent}
    >
      {options.map((option) => (
        <AppChip
          key={option.value}
          label={option.label}
          isSelected={option.value === selectedValue}
          onPress={() => onChange(option.value)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: TOUCH_TARGET.minimum - 8,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  row: { marginHorizontal: -SCREEN_GUTTER, flexGrow: 0 },
  rowContent: { paddingHorizontal: SCREEN_GUTTER, gap: SPACING.sm, paddingVertical: SPACING.xs },
});
