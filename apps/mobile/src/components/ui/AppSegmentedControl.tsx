import { Pressable, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING, TOUCH_TARGET } from '@/theme';

import { AppText } from './AppText';

type SegmentOption<Value extends string> = { value: Value; label: string };

type AppSegmentedControlProps<Value extends string> = {
  options: readonly SegmentOption<Value>[];
  selectedValue: Value | undefined;
  onChange: (value: Value) => void;
  accessibilityLabel: string;
};

/** Two to four mutually exclusive choices, shown side by side (Hick's law: all visible at once). */
export function AppSegmentedControl<Value extends string>({
  options,
  selectedValue,
  onChange,
  accessibilityLabel,
}: AppSegmentedControlProps<Value>) {
  const { colors } = useAppTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={[styles.track, { backgroundColor: colors.surfaceMuted }]}
    >
      {options.map((option) => {
        const isSelected = option.value === selectedValue;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            style={[
              styles.segment,
              isSelected && [styles.selected, { backgroundColor: colors.surface, borderColor: colors.border }],
            ]}
          >
            <AppText variant="footnoteStrong" tone={isSelected ? 'primary' : 'secondary'} numberOfLines={1}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    padding: SPACING.xs,
    gap: SPACING.xs,
  },
  segment: {
    flex: 1,
    minHeight: TOUCH_TARGET.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: SPACING.sm,
  },
  selected: {
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
});
