import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppText, BottomSheet } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { formatDuration } from '@/lib/dates';
import { FONT_FAMILY, RADIUS, SPACING, TOUCH_TARGET } from '@/theme';

import { findExercise } from '../data/exercise-library';
import { formatSetTarget } from '../lib/workout-math';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

/** The running workout: tick sets as they are done. Closing it keeps the workout going. */
export function WorkoutSheet() {
  const { colors } = useAppTheme();
  const { activeWorkout, doneSets, isWorkoutOpen, closeWorkout, toggleSet, finishWorkout } = useFitnessPrototype();
  if (!activeWorkout) return null;

  const { plan, startedAt } = activeWorkout;
  const totalSets = plan.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);

  return (
    <BottomSheet
      isOpen={isWorkoutOpen}
      isTall
      onClose={closeWorkout}
      title={plan.name}
      subtitle="Keeps running if you close it"
      footer={<AppButton label="Finish workout" isDisabled={doneSets.size === 0} onPress={finishWorkout} />}
    >
      <View style={[styles.clock, { backgroundColor: colors.heroDeep }]}>
        <Elapsed startedAt={startedAt} />
        <View style={styles.clockSide}>
          <AppText variant="title" isNumeric style={{ color: colors.heroAccent }}>
            {doneSets.size}/{totalSets}
          </AppText>
          <AppText variant="caption" style={{ color: colors.onHeroMuted }}>
            sets
          </AppText>
        </View>
      </View>

      {plan.exercises.map((planExercise, exerciseIndex) => {
        const exercise = findExercise(planExercise.exerciseId);
        if (!exercise) return null;
        return (
          <View key={planExercise.exerciseId} style={styles.exercise}>
            <View style={styles.exerciseHeader}>
              <AppText variant="heading" style={styles.flex}>
                {exercise.name}
              </AppText>
              <AppText variant="footnote" tone="tertiary">
                Rest {planExercise.restSeconds} s
              </AppText>
            </View>
            <View style={styles.sets}>
              {Array.from({ length: planExercise.sets }, (_, setIndex) => {
                const setKey = `${exerciseIndex}-${setIndex}`;
                const isDone = doneSets.has(setKey);
                return (
                  <Pressable
                    key={setKey}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => undefined);
                      toggleSet(setKey);
                    }}
                    accessibilityRole="checkbox"
                    accessibilityLabel={`${exercise.name}, set ${setIndex + 1}, ${formatSetTarget(exercise, planExercise.target)}`}
                    accessibilityState={{ checked: isDone }}
                    style={[
                      styles.set,
                      { backgroundColor: isDone ? colors.accent : colors.surface, borderColor: isDone ? colors.accent : colors.border },
                    ]}
                  >
                    {isDone ? (
                      <AppIcon name="check" size={18} color={colors.surface} />
                    ) : (
                      <AppText variant="footnoteStrong" isNumeric>
                        {formatSetTarget(exercise, planExercise.target)}
                      </AppText>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </BottomSheet>
  );
}

function Elapsed({ startedAt }: { startedAt: number }) {
  const { colors } = useAppTheme();
  const [seconds, setSeconds] = useState(() => Math.floor((Date.now() - startedAt) / 1000));

  useEffect(() => {
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [startedAt]);

  return (
    <AppText isNumeric style={[styles.time, { color: colors.onHero }]}>
      {formatDuration(seconds)}
    </AppText>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  clock: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: RADIUS.xl, padding: SPACING.xl },
  clockSide: { alignItems: 'flex-end' },
  time: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 52, lineHeight: 58, letterSpacing: -1.5 },
  exercise: { gap: SPACING.sm, paddingTop: SPACING.sm },
  exerciseHeader: { flexDirection: 'row', alignItems: 'baseline', gap: SPACING.sm },
  sets: { flexDirection: 'row', gap: SPACING.sm },
  set: { flex: 1, height: TOUCH_TARGET.primary, alignItems: 'center', justifyContent: 'center', borderRadius: RADIUS.lg, borderWidth: 1.5 },
});
