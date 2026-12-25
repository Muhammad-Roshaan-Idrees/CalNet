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

/** When the current rest ends, as a timestamp. */
type Rest = { endsAt: number; total: number };

/** The running workout: tick sets as they're done, rest between them. Closing it keeps it going. */
export function WorkoutSheet() {
  const { colors } = useAppTheme();
  const { activeWorkout, doneSets, isWorkoutOpen, closeWorkout, toggleSet, finishWorkout } = useFitnessPrototype();
  const [rest, setRest] = useState<Rest | null>(null);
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
      footer={
        <AppButton
          label="Finish workout"
          isDisabled={doneSets.size === 0}
          onPress={() => {
            setRest(null);
            finishWorkout();
          }}
        />
      }
    >
      <View style={[styles.clock, { backgroundColor: colors.heroDeep }]}>
        {rest ? <RestClock rest={rest} onChange={setRest} /> : <Elapsed startedAt={startedAt} />}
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
          <View key={`${planExercise.exerciseId}-${exerciseIndex}`} style={styles.exercise}>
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
                      if (!isDone) setRest({ endsAt: Date.now() + planExercise.restSeconds * 1000, total: planExercise.restSeconds });
                    }}
                    accessibilityRole="checkbox"
                    accessibilityLabel={`${exercise.name}, set ${setIndex + 1}, ${formatSetTarget(exercise, planExercise.target)}`}
                    accessibilityState={{ checked: isDone }}
                    style={[styles.set, { backgroundColor: isDone ? colors.accent : colors.surface, borderColor: isDone ? colors.accent : colors.border }]}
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

function useNow(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);
  return now;
}

function Elapsed({ startedAt }: { startedAt: number }) {
  const { colors } = useAppTheme();
  const now = useNow();
  return (
    <View>
      <AppText isNumeric style={[styles.time, { color: colors.onHero }]}>
        {formatDuration(Math.floor((now - startedAt) / 1000))}
      </AppText>
      <AppText variant="caption" style={{ color: colors.onHeroMuted }}>
        Workout time
      </AppText>
    </View>
  );
}

/** Counts down the rest after a set; +15 s or Skip. Clears itself when it reaches zero. */
function RestClock({ rest, onChange }: { rest: Rest; onChange: (rest: Rest | null) => void }) {
  const { colors } = useAppTheme();
  const now = useNow();
  const secondsLeft = Math.max(0, Math.ceil((rest.endsAt - now) / 1000));

  useEffect(() => {
    if (secondsLeft > 0) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    onChange(null);
  }, [secondsLeft, onChange]);

  return (
    <View style={styles.rest}>
      <View>
        <AppText isNumeric style={[styles.time, { color: colors.heroAccent }]}>
          {formatDuration(secondsLeft)}
        </AppText>
        <AppText variant="caption" style={{ color: colors.onHeroMuted }}>
          Rest
        </AppText>
      </View>
      <View style={styles.restActions}>
        <Pressable
          onPress={() => onChange({ endsAt: rest.endsAt + 15_000, total: rest.total + 15 })}
          accessibilityRole="button"
          accessibilityLabel="Add 15 seconds"
          style={[styles.restButton, { backgroundColor: colors.heroSurface }]}
        >
          <AppText variant="footnoteStrong" style={{ color: colors.onHero }}>
            +15 s
          </AppText>
        </Pressable>
        <Pressable onPress={() => onChange(null)} accessibilityRole="button" accessibilityLabel="Skip rest" style={[styles.restButton, { backgroundColor: colors.heroSurface }]}>
          <AppText variant="footnoteStrong" style={{ color: colors.onHero }}>
            Skip
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  clock: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: RADIUS.xl, padding: SPACING.xl },
  clockSide: { alignItems: 'flex-end' },
  time: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 52, lineHeight: 58, letterSpacing: -1.5 },
  rest: { flex: 1, gap: SPACING.sm },
  restActions: { flexDirection: 'row', gap: SPACING.sm },
  restButton: { minHeight: TOUCH_TARGET.minimum, minWidth: TOUCH_TARGET.minimum, paddingHorizontal: SPACING.md, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  exercise: { gap: SPACING.sm, paddingTop: SPACING.sm },
  exerciseHeader: { flexDirection: 'row', alignItems: 'baseline', gap: SPACING.sm },
  sets: { flexDirection: 'row', gap: SPACING.sm },
  set: { flex: 1, height: TOUCH_TARGET.primary, alignItems: 'center', justifyContent: 'center', borderRadius: RADIUS.lg, borderWidth: 1.5 },
});
