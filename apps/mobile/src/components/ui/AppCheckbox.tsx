import { Check } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/use-app-theme';
import { useShake } from '@/hooks/use-shake';
import { haptics } from '@/lib/haptics';
import { motion, radius, spacing } from '@/theme';

import { AppText } from './AppText';

type AppCheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Plain text or text with inline links. */
  label: ReactNode;
  /** Short label for screen readers when `label` contains links. */
  accessibilityLabel?: string;
  error?: string;
};

export function AppCheckbox({ checked, onChange, label, accessibilityLabel, error }: AppCheckboxProps) {
  const { colors } = useAppTheme();
  const shakeStyle = useShake(Boolean(error));
  const checkProgress = useSharedValue(checked ? 1 : 0);
  const boxBorder = error ? colors.danger : checked ? colors.primary : colors.borderStrong;

  useEffect(() => {
    checkProgress.set(withTiming(checked ? 1 : 0, { duration: motion.duration.feedback, easing: motion.easeOut }));
  }, [checked, checkProgress]);

  const checkStyle = useAnimatedStyle(() => ({
    opacity: checkProgress.value,
    transform: [{ scale: interpolate(checkProgress.value, [0, 1], [0.5, 1]) }],
  }));

  const toggle = () => {
    haptics.selection();
    onChange(!checked);
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Pressable
          onPress={toggle}
          hitSlop={11}
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
          accessibilityLabel={accessibilityLabel}
          style={styles.hitArea}
        >
          <Animated.View
            style={[
              styles.box,
              { borderColor: boxBorder, backgroundColor: checked ? colors.primary : colors.surface },
              shakeStyle,
            ]}
          >
            <Animated.View style={checkStyle}>
              <Check size={16} color={colors.onPrimary} strokeWidth={3} />
            </Animated.View>
          </Animated.View>
        </Pressable>
        <View style={styles.label}>
          {typeof label === 'string' ? (
            <AppText variant="sm" color={colors.muted} onPress={toggle}>
              {label}
            </AppText>
          ) : (
            label
          )}
        </View>
      </View>
      {error && (
        <AppText variant="xs" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  hitArea: {
    paddingTop: 1,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: radius.sm - 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
  },
});
