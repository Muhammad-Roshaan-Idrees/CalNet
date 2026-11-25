import { Pressable, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING, TOUCH_TARGET } from '@/theme';

import { AppText } from './AppText';

type Choice<Value extends string> = { value: Value; label: string; description?: string };

type AppChoiceListProps<Value extends string> = {
  options: readonly Choice<Value>[];
  selectedValue: Value | undefined;
  onChange: (value: Value) => void;
  accessibilityLabel: string;
};

/** Vertical radio cards for choices that need a description (e.g. activity level). */
export function AppChoiceList<Value extends string>({
  options,
  selectedValue,
  onChange,
  accessibilityLabel,
}: AppChoiceListProps<Value>) {
  const { colors } = useAppTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={styles.list}>
      {options.map((option) => {
        const isSelected = option.value === selectedValue;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={[option.label, option.description].filter(Boolean).join(', ')}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: isSelected ? colors.primarySoft : pressed ? colors.surfaceMuted : colors.surface,
                borderColor: isSelected ? colors.primary : colors.border,
                borderWidth: isSelected ? 2 : 1,
              },
            ]}
          >
            <View style={styles.text}>
              <AppText variant="bodyStrong">{option.label}</AppText>
              {option.description ? (
                <AppText variant="footnote" tone="secondary">
                  {option.description}
                </AppText>
              ) : null}
            </View>
            <View style={[styles.radio, { borderColor: isSelected ? colors.primary : colors.borderStrong }]}>
              {isSelected ? <View style={[styles.radioDot, { backgroundColor: colors.primary }]} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: SPACING.sm },
  card: {
    minHeight: TOUCH_TARGET.primary + 8,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  text: { flex: 1, gap: SPACING.xxs },
  radio: { width: 22, height: 22, borderRadius: RADIUS.pill, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: RADIUS.pill },
});
