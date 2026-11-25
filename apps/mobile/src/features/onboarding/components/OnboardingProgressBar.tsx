import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { RADIUS } from '@/theme';

type OnboardingProgressBarProps = {
  stepCount: number;
  /** Pager position in pages. */
  progress: SharedValue<number>;
};

/**
 * Story-style segments across the top of the photo. Each one fills continuously as the
 * user swipes, so the line moves with the finger instead of jumping between steps.
 */
export function OnboardingProgressBar({ stepCount, progress }: OnboardingProgressBarProps) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Introduction progress"
    >
      {Array.from({ length: stepCount }, (_, index) => (
        <Segment key={index} index={index} progress={progress} />
      ))}
    </View>
  );
}

function Segment({ index, progress }: { index: number; progress: SharedValue<number> }) {
  const fillStyle = useAnimatedStyle(() => {
    const fill = Math.min(Math.max(progress.get() - index + 1, 0), 1);
    return { transform: [{ scaleX: fill }] };
  });

  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, fillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  track: {
    flex: 1,
    height: 3,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.32)',
  },
  fill: {
    width: '100%',
    height: '100%',
    borderRadius: RADIUS.pill,
    backgroundColor: '#FFFFFF',
    transformOrigin: 'left center',
  },
});
