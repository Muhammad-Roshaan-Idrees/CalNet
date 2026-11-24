import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

import { AppIconButton } from './AppIconButton';
import { AppText } from './AppText';

type AppStepperProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
  minimum?: number;
  maximum?: number;
  formatValue?: (value: number) => string;
};

/** Minus / value / plus control for quantities, sets and reps. */
export function AppStepper({
  label,
  value,
  onChange,
  step = 1,
  minimum = 0,
  maximum = 999,
  formatValue = String,
}: AppStepperProps) {
  const { colors } = useAppTheme();
  const roundToStep = (next: number) => Math.round(next * 100) / 100;

  return (
    <View
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: formatValue(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'increment') onChange(Math.min(maximum, roundToStep(value + step)));
        if (event.nativeEvent.actionName === 'decrement') onChange(Math.max(minimum, roundToStep(value - step)));
      }}
      style={[styles.container, { backgroundColor: colors.surfaceMuted }]}
    >
      <AppIconButton
        icon="minus"
        accessibilityLabel={`Decrease ${label}`}
        isDisabled={value <= minimum}
        onPress={() => onChange(Math.max(minimum, roundToStep(value - step)))}
      />
      <AppText variant="heading" isNumeric style={styles.value}>
        {formatValue(value)}
      </AppText>
      <AppIconButton
        icon="add"
        accessibilityLabel={`Increase ${label}`}
        isDisabled={value >= maximum}
        onPress={() => onChange(Math.min(maximum, roundToStep(value + step)))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.xs,
  },
  value: { minWidth: 56, textAlign: 'center' },
});
