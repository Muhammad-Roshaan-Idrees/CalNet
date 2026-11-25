import { StyleSheet, View } from 'react-native';

import { RADIUS, SPACING } from '@/theme';

import type { OnboardingPalette } from '../onboarding-tokens';

type OnboardingProgressProps = {
  stepCount: number;
  activeIndex: number;
  palette: OnboardingPalette;
};

/** Segmented position indicator. It never auto-advances; people move on themselves. */
export function OnboardingProgress({ stepCount, activeIndex, palette }: OnboardingProgressProps) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Onboarding progress"
      accessibilityValue={{ min: 1, max: stepCount, now: activeIndex + 1, text: `Step ${activeIndex + 1} of ${stepCount}` }}
      style={styles.row}
    >
      {Array.from({ length: stepCount }, (_, index) => (
        <View
          key={index}
          style={[styles.segment, { backgroundColor: index <= activeIndex ? palette.progressDone : palette.progressTrack }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: SPACING.sm - 2, height: 4 },
  segment: { flex: 1, borderRadius: RADIUS.pill },
});
