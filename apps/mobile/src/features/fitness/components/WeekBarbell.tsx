import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/use-app-theme';
import { EASING } from '@/theme';

const PLATE_HEIGHTS = [132, 112, 92, 72, 60, 50] as const;
const SLIDE_DISTANCE = 26;

type WeekBarbellProps = { sessionsDone: number; sessionGoal: number };

/** The training week as a barbell: each finished workout loads the next pair of plates. */
export function WeekBarbell({ sessionsDone, sessionGoal }: WeekBarbellProps) {
  const { colors } = useAppTheme();
  const plates = PLATE_HEIGHTS.slice(0, Math.max(sessionGoal, 1));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${sessionsDone} of ${sessionGoal} workouts done this week`}
      style={styles.barbell}
    >
      <View style={[styles.bar, { backgroundColor: colors.onHeroMuted }]} />
      <View style={[styles.side, styles.leftSide]}>
        {plates.map((height, index) => (
          <Plate key={height} height={height} index={index} isLoaded={index < sessionsDone} from={-SLIDE_DISTANCE} />
        ))}
      </View>
      <View style={[styles.grip, { backgroundColor: colors.onHero }]} />
      <View style={styles.side}>
        {plates.map((height, index) => (
          <Plate key={height} height={height} index={index} isLoaded={index < sessionsDone} from={SLIDE_DISTANCE} />
        ))}
      </View>
    </View>
  );
}

function Plate({ height, index, isLoaded, from }: { height: number; index: number; isLoaded: boolean; from: number }) {
  const { colors } = useAppTheme();
  const isReducedMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    const target = isLoaded ? 1 : 0;
    progress.set(
      isReducedMotion ? target : withDelay(200 + index * 130, withTiming(target, { duration: 480, easing: Easing.bezier(...EASING.emphasized) })),
    );
  }, [index, isLoaded, isReducedMotion, progress]);

  const plateStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateX: from * (1 - progress.get()) }],
  }));

  return (
    <View style={[styles.slot, { height, borderColor: colors.heroTrack, backgroundColor: colors.heroDeep }]}>
      <Animated.View style={[styles.plate, { backgroundColor: index % 2 === 0 ? colors.heroAccent : colors.onHero }, plateStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  barbell: { height: 140, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', left: 0, right: 0, height: 7, borderRadius: 4 },
  side: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  leftSide: { flexDirection: 'row-reverse' },
  grip: { width: 92, height: 11, marginHorizontal: 6, borderRadius: 6 },
  slot: { width: 20, borderRadius: 7, borderWidth: 1.5 },
  plate: { position: 'absolute', top: -1.5, left: -1.5, right: -1.5, bottom: -1.5, borderRadius: 7 },
});
