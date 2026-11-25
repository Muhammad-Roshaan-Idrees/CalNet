import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, interpolateColor, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { AppIcon } from '@/components/ui';
import { RADIUS } from '@/theme';

import { useActivation } from '../../lib/use-activation';
import { cardStyles } from './card-styles';

/** Dark in both themes, like a live workout tracker. */
const WORKOUT_COLORS = {
  background: 'rgba(7, 24, 28, 0.92)',
  border: 'rgba(255, 255, 255, 0.1)',
  text: '#F1F7F5',
  muted: '#9DB2AE',
  accent: '#9BE15D',
  chip: 'rgba(255, 255, 255, 0.07)',
  chipDone: 'rgba(155, 225, 93, 0.16)',
  live: '#FF6B57',
} as const;

const SETS = [
  { label: '60 kg × 8', isDone: true },
  { label: '60 kg × 8', isDone: true },
  { label: '62.5 × 6', isDone: false },
] as const;

/** A session in progress: the current exercise and its sets ticking off (workout tracking). */
export function WorkoutCard({ isActive }: { isActive: boolean }) {
  const progress = useActivation(isActive, 300, 1100);

  return (
    <View style={[cardStyles.card, { backgroundColor: WORKOUT_COLORS.background, borderColor: WORKOUT_COLORS.border }]}>
      <View style={styles.header}>
        <View style={styles.live}>
          <View style={[styles.liveDot, { backgroundColor: WORKOUT_COLORS.live }]} />
          <Text style={[cardStyles.overline, { color: WORKOUT_COLORS.muted }]}>Push day · Live</Text>
        </View>
        <Text style={[cardStyles.small, { color: WORKOUT_COLORS.text }]}>32:18</Text>
      </View>
      <View>
        <Text style={[cardStyles.title, { color: WORKOUT_COLORS.text }]}>Bench press</Text>
        <Text style={[cardStyles.label, { color: WORKOUT_COLORS.muted }]}>Set 3 of 3 · Rest 90 s</Text>
      </View>
      <View style={styles.sets}>
        {SETS.map((set, index) => (
          <SetChip key={index} label={set.label} isDone={set.isDone} index={index} progress={progress} />
        ))}
      </View>
    </View>
  );
}

type SetChipProps = { label: string; isDone: boolean; index: number; progress: SharedValue<number> };

function SetChip({ label, isDone, index, progress }: SetChipProps) {
  const chipStyle = useAnimatedStyle(() => {
    const local = isDone ? interpolate(progress.get(), [index * 0.3, index * 0.3 + 0.35], [0, 1], 'clamp') : 0;
    return {
      backgroundColor: interpolateColor(local, [0, 1], [WORKOUT_COLORS.chip, WORKOUT_COLORS.chipDone]),
    };
  });
  const checkStyle = useAnimatedStyle(() => {
    const local = isDone ? interpolate(progress.get(), [index * 0.3, index * 0.3 + 0.35], [0, 1], 'clamp') : 0;
    return { opacity: local, transform: [{ scale: interpolate(local, [0, 1], [0.4, 1]) }] };
  });

  return (
    <Animated.View style={[styles.chip, chipStyle]}>
      {isDone ? (
        <Animated.View style={checkStyle}>
          <AppIcon name="check" size={11} color={WORKOUT_COLORS.accent} />
        </Animated.View>
      ) : null}
      <Text style={[cardStyles.small, { color: isDone ? WORKOUT_COLORS.text : WORKOUT_COLORS.muted }]}>{label}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  live: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  sets: { flexDirection: 'row', gap: 6 },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
  },
});
