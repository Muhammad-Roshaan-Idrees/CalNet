import * as Haptics from 'expo-haptics';
import { useEffect, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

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
  const reducedMotion = useReducedMotion();
  const borderColor = errorMessage ? colors.danger : isChecked ? colors.primary : colors.borderStrong;
  const scaleX = useSharedValue(1);
  const scaleY = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) {
      scaleX.value = 1;
      scaleY.value = 1;
      return;
    }
    scaleX.value = withSequence(
      withTiming(1.16, { duration: 75 }),
      withSpring(1, { damping: 12, stiffness: 280 }),
    );
    scaleY.value = withSequence(
      withTiming(0.84, { duration: 75 }),
      withSpring(1, { damping: 12, stiffness: 280 }),
    );
  }, [isChecked, reducedMotion, scaleX, scaleY]);

  const boxStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: scaleX.value }, { scaleY: scaleY.value }],
  }));

  const handlePress = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
    onChange(!isChecked);
  };

  return (
    <View style={styles.container}>
      <Pressable
        onPress={handlePress}
        accessibilityRole="checkbox"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ checked: isChecked }}
        style={styles.row}
      >
        <Animated.View
          style={[
            styles.box,
            { borderColor, backgroundColor: isChecked ? colors.primary : colors.surface },
            boxStyle,
          ]}
        >
          {isChecked ? (
            <Animated.View entering={reducedMotion ? undefined : ZoomIn.duration(140)}>
              <AppIcon name="check" size={14} color={colors.onPrimary} />
            </Animated.View>
          ) : null}
        </Animated.View>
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