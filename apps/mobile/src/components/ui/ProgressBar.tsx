import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS } from '@/theme';

type ProgressBarProps = {
  /** 0–1; values above 1 are drawn full. */
  progress: number;
  color?: string;
  height?: number;
  accessibilityLabel?: string;
};

export function ProgressBar({ progress, color, height = 6, accessibilityLabel }: ProgressBarProps) {
  const { colors } = useAppTheme();
  const clampedProgress = Math.min(Math.max(progress, 0), 1);
  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clampedProgress * 100) }}
      style={[styles.track, { height, backgroundColor: colors.progressTrack }]}
    >
      <View
        style={[
          styles.fill,
          { width: `${clampedProgress * 100}%`, backgroundColor: color ?? colors.progress },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', borderRadius: RADIUS.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: RADIUS.pill },
});
