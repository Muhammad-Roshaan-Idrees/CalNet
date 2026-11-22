import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/use-app-theme';

const DOT_SIZE = 8;
const DOT_GAP = 8;
const PILL_WIDTH = 22;

type PageIndicatorProps = {
  count: number;
  /** Continuous page position (0 … count - 1), so the pill tracks the finger. */
  position: SharedValue<number>;
  /** Settled page, announced to screen readers. */
  activeIndex: number;
};

export function PageIndicator({ count, position, activeIndex }: PageIndicatorProps) {
  const { colors } = useAppTheme();

  // The pill slides with transform only; dots stay static underneath.
  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value * (DOT_SIZE + DOT_GAP) - (PILL_WIDTH - DOT_SIZE) / 2 }],
  }));

  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Page ${activeIndex + 1} of ${count}`}
    >
      {Array.from({ length: count }, (_, dotIndex) => (
        <View key={dotIndex} style={[styles.dot, { backgroundColor: colors.border }]} />
      ))}
      <Animated.View style={[styles.pill, { backgroundColor: colors.primary }, pillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: DOT_GAP,
    height: 44,
    paddingHorizontal: (PILL_WIDTH - DOT_SIZE) / 2,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
  pill: {
    position: 'absolute',
    left: (PILL_WIDTH - DOT_SIZE) / 2,
    width: PILL_WIDTH,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
});
