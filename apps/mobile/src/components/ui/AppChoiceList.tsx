import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/use-app-theme';
import { haptics } from '@/lib/haptics';
import { motion, radius, spacing } from '@/theme';

import { AppText } from './AppText';

export type ChoiceOption<Value extends string> = {
  value: Value;
  label: string;
  description?: string;
};

type AppChoiceListProps<Value extends string> = {
  options: readonly ChoiceOption<Value>[];
  value: Value | undefined;
  onChange: (value: Value) => void;
  accessibilityLabel: string;
};

/** Single choice from a short vertical list of cards, each with an optional description. */
export function AppChoiceList<Value extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: AppChoiceListProps<Value>) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.list} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              if (isSelected) return;
              haptics.selection();
              onChange(option.value);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={
              option.description ? `${option.label}, ${option.description}` : option.label
            }
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: isSelected ? colors.accentSoft : colors.surface,
                borderColor: isSelected ? colors.primary : colors.borderStrong,
                borderWidth: isSelected ? 1.5 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
          >
            <RadioMark isSelected={isSelected} />
            <View style={styles.text}>
              <AppText weight="semibold">{option.label}</AppText>
              {option.description && (
                <AppText variant="sm" color={colors.muted}>
                  {option.description}
                </AppText>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

function RadioMark({ isSelected }: { isSelected: boolean }) {
  const { colors } = useAppTheme();
  const selection = useSharedValue(isSelected ? 1 : 0);

  useEffect(() => {
    selection.set(withTiming(isSelected ? 1 : 0, { duration: motion.duration.feedback, easing: motion.easeOut }));
  }, [isSelected, selection]);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: selection.value,
    transform: [{ scale: interpolate(selection.value, [0, 1], [0.3, 1]) }],
  }));

  return (
    <View style={[styles.radio, { borderColor: isSelected ? colors.primary : colors.borderStrong }]}>
      <Animated.View style={[styles.radioDot, { backgroundColor: colors.primary }, dotStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  card: {
    minHeight: 60,
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },
  text: {
    flex: 1,
    gap: 2,
  },
});
