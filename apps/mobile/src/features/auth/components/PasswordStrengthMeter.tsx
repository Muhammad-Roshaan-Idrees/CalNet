import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { motion, spacing } from '@/theme';

import { getPasswordStrength } from '../password-strength';

const SEGMENT_COUNT = 4;

type PasswordStrengthMeterProps = {
  password: string;
};

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const { colors } = useAppTheme();
  const { score, label } = getPasswordStrength(password);

  const fillColor = score <= 1 ? colors.danger : score === 2 ? colors.gold : colors.primary;

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Password strength: ${label}`}
      accessibilityValue={{ min: 0, max: SEGMENT_COUNT, now: score }}
    >
      <View style={styles.segments}>
        {Array.from({ length: SEGMENT_COUNT }, (_, segmentIndex) => (
          <StrengthSegment
            key={segmentIndex}
            isFilled={segmentIndex < score}
            fillColor={fillColor}
            trackColor={colors.border}
          />
        ))}
      </View>
      <AppText variant="xs" color={score === 1 ? colors.danger : colors.muted} style={styles.label}>
        {label}
      </AppText>
    </View>
  );
}

type StrengthSegmentProps = {
  isFilled: boolean;
  fillColor: string;
  trackColor: string;
};

/** Fills from the left as strength rises, empties as it drops. */
function StrengthSegment({ isFilled, fillColor, trackColor }: StrengthSegmentProps) {
  const fill = useSharedValue(isFilled ? 1 : 0);

  useEffect(() => {
    fill.set(withTiming(isFilled ? 1 : 0, { duration: motion.duration.state, easing: motion.easeOut }));
  }, [isFilled, fill]);

  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: fill.value }] }));

  return (
    <View style={[styles.segment, { backgroundColor: trackColor }]}>
      <Animated.View style={[styles.segmentFill, { backgroundColor: fillColor }, fillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  segments: {
    flex: 1,
    flexDirection: 'row',
    gap: spacing.xs,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  segmentFill: {
    flex: 1,
    transformOrigin: 'left',
  },
  label: {
    minWidth: 120,
    textAlign: 'right',
  },
});
