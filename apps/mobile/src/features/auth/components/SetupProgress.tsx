import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { motion, spacing } from '@/theme';

/**
 * Account setup, in order. The intro (onboarding) is a real completed step, so people
 * arrive at sign-up with progress already made instead of starting from zero.
 */
export const SETUP_STEPS = ['Intro', 'Account', 'Verify', 'Profile'] as const;
export type SetupStep = (typeof SETUP_STEPS)[number];

type SetupProgressProps = {
  current: SetupStep;
};

/**
 * The flow's one focal moment: arriving on a step, the step just finished fills in,
 * then the current step lights up. Progress visibly carries over from screen to screen.
 */
export function SetupProgress({ current }: SetupProgressProps) {
  const { colors } = useAppTheme();
  const currentIndex = SETUP_STEPS.indexOf(current);
  const stepNumber = currentIndex + 1;
  const isFinalStep = stepNumber === SETUP_STEPS.length;

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Setup step ${stepNumber} of ${SETUP_STEPS.length}: ${current}`}
      accessibilityValue={{ min: 1, max: SETUP_STEPS.length, now: stepNumber }}
    >
      <View style={styles.segments}>
        {SETUP_STEPS.map((step, stepIndex) => (
          <ProgressSegment
            key={step}
            trackColor={colors.border}
            fillColor={stepIndex === currentIndex ? colors.accent : colors.primary}
            state={
              stepIndex < currentIndex - 1
                ? 'done'
                : stepIndex === currentIndex - 1
                  ? 'justDone'
                  : stepIndex === currentIndex
                    ? 'current'
                    : 'upcoming'
            }
          />
        ))}
      </View>
      <AppText variant="xs" color={colors.muted}>
        {isFinalStep ? 'Final step' : `Step ${stepNumber} of ${SETUP_STEPS.length}`}
      </AppText>
    </View>
  );
}

type SegmentState = 'done' | 'justDone' | 'current' | 'upcoming';

type ProgressSegmentProps = {
  state: SegmentState;
  fillColor: string;
  trackColor: string;
};

function ProgressSegment({ state, fillColor, trackColor }: ProgressSegmentProps) {
  // Already-finished steps start full; the one just finished starts empty and fills.
  const fill = useSharedValue(state === 'done' ? 1 : 0);

  useEffect(() => {
    if (state === 'justDone') {
      fill.set(withTiming(1, { duration: motion.duration.focal, easing: motion.easeOut }));
    } else if (state === 'current') {
      fill.set(
        withDelay(
          motion.duration.focal - motion.duration.state,
          withTiming(1, { duration: motion.duration.state, easing: motion.easeOut }),
        ),
      );
    } else {
      fill.set(state === 'done' ? 1 : 0);
    }
  }, [state, fill]);

  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: fill.value }] }));

  return (
    <View style={[styles.segment, { backgroundColor: trackColor }]}>
      <Animated.View style={[styles.segmentFill, { backgroundColor: fillColor }, fillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
});
