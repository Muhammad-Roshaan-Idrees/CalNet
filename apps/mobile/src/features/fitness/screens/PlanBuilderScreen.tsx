import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton, AppIconButton, AppInput, AppStepper, AppText, AppTextButton, FormAlert, Reveal, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { createId } from '@/lib/mock-network';
import { RADIUS, SPACING } from '@/theme';

import { ExerciseSheet } from '../components/ExerciseSheet';
import { findExercise } from '../data/exercise-library';
import { WEEKDAY_SHORT_LABELS, type PlanExercise, type Weekday, type WorkoutPlan } from '../fitness-types';
import { estimatePlanMinutes } from '../lib/workout-math';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

const WEEKDAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6];

/** Create or edit a workout plan: its days, exercises, sets and targets (FR 51–54). */
export function PlanBuilderScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { plans, savePlan, deletePlan, openWorkout } = useFitnessPrototype();
  const existing = id ? plans.find((plan) => plan.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [weekdays, setWeekdays] = useState<Weekday[]>(existing?.weekdays ?? []);
  const [exercises, setExercises] = useState<PlanExercise[]>(existing?.exercises ?? []);
  const [isPicking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const draft: WorkoutPlan = { id: existing?.id ?? createId('plan'), name: name.trim(), weekdays: [...weekdays].sort(), exercises };
  const update = (index: number, changes: Partial<PlanExercise>) =>
    setExercises((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...changes } : item)));
  const move = (index: number, step: number) =>
    setExercises((current) => {
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(index + step, 0, item);
      return next;
    });

  const save = () => {
    if (draft.name.length < 2) return setError('Give the plan a name, like “Push day”.');
    if (exercises.length === 0) return setError('Add at least one exercise.');
    savePlan(draft);
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit plan' : 'New plan' }} />
      <Screen
        hasNativeHeader
        footer={
          <View style={styles.footer}>
            {existing ? (
              <AppButton
                label="Start"
                icon="play"
                variant="secondary"
                onPress={() => {
                  savePlan(draft);
                  openWorkout(draft);
                }}
              />
            ) : null}
            <AppButton label={existing ? 'Save plan' : 'Create plan'} onPress={save} style={styles.flex} />
          </View>
        }
      >
        {error ? <FormAlert message={error} /> : null}
        <Reveal order={0} style={styles.group}>
          <AppInput label="Plan name" value={name} onChangeText={setName} placeholder="Push day" autoCapitalize="sentences" />
          <AppText variant="footnoteStrong" tone="secondary">
            Repeat on
          </AppText>
          <View style={styles.weekdays}>
            {WEEKDAYS.map((day) => {
              const isOn = weekdays.includes(day);
              return (
                <Pressable
                  key={day}
                  onPress={() => setWeekdays((current) => (isOn ? current.filter((item) => item !== day) : [...current, day]))}
                  accessibilityRole="checkbox"
                  accessibilityLabel={WEEKDAY_SHORT_LABELS[day]}
                  accessibilityState={{ checked: isOn }}
                  style={[styles.weekday, { backgroundColor: isOn ? colors.primary : colors.surface, borderColor: isOn ? colors.primary : colors.border }]}
                >
                  <AppText variant="footnoteStrong" style={{ color: isOn ? colors.onPrimary : colors.textSecondary }}>
                    {WEEKDAY_SHORT_LABELS[day].slice(0, 2)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </Reveal>

        <Reveal order={1} style={styles.group}>
          <View style={styles.listHeader}>
            <AppText variant="heading" style={styles.flex}>
              Exercises
            </AppText>
            {exercises.length > 0 ? (
              <AppText variant="footnote" tone="secondary" isNumeric>
                About {estimatePlanMinutes(draft)} min
              </AppText>
            ) : null}
          </View>
          {exercises.map((item, index) => {
            const exercise = findExercise(item.exerciseId);
            if (!exercise) return null;
            const isTimed = exercise.measure === 'time';
            return (
              <View key={`${item.exerciseId}-${index}`} style={[styles.exercise, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.exerciseHeader}>
                  <View style={[styles.number, { backgroundColor: colors.hero }]}>
                    <AppText variant="footnoteStrong" isNumeric style={{ color: colors.heroAccent }}>
                      {index + 1}
                    </AppText>
                  </View>
                  <AppText variant="bodyStrong" style={styles.flex} numberOfLines={1}>
                    {exercise.name}
                  </AppText>
                  {index > 0 ? <AppIconButton icon="arrowUp" accessibilityLabel={`Move ${exercise.name} up`} onPress={() => move(index, -1)} /> : null}
                  <AppIconButton icon="delete" accessibilityLabel={`Remove ${exercise.name}`} onPress={() => setExercises((current) => current.filter((_, itemIndex) => itemIndex !== index))} />
                </View>
                <View style={styles.steppers}>
                  <Field label="Sets">
                    <AppStepper label={`${exercise.name} sets`} value={item.sets} minimum={1} maximum={10} onChange={(sets) => update(index, { sets })} />
                  </Field>
                  <Field label={isTimed ? 'Seconds' : 'Reps'}>
                    <AppStepper
                      label={`${exercise.name} ${isTimed ? 'seconds' : 'reps'}`}
                      value={item.target}
                      step={isTimed ? 15 : 1}
                      minimum={isTimed ? 15 : 1}
                      maximum={isTimed ? 600 : 100}
                      onChange={(target) => update(index, { target })}
                    />
                  </Field>
                </View>
                <Field label="Rest between sets">
                  <AppStepper
                    label={`${exercise.name} rest`}
                    value={item.restSeconds}
                    step={15}
                    minimum={15}
                    maximum={300}
                    formatValue={(value) => `${value} s`}
                    onChange={(restSeconds) => update(index, { restSeconds })}
                  />
                </Field>
              </View>
            );
          })}
          <Pressable
            onPress={() => setPicking(true)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.add, { borderColor: colors.borderStrong, opacity: pressed ? 0.6 : 1 }]}
          >
            <AppText variant="bodyStrong" tone="brand">
              + Add exercise
            </AppText>
          </Pressable>
        </Reveal>

        {existing ? (
          <AppTextButton
            label="Delete plan"
            tone="danger"
            onPress={() => {
              deletePlan(existing.id);
              router.back();
            }}
          />
        ) : null}
      </Screen>
      {isPicking ? (
        <ExerciseSheet
          initialGroup="chest"
          onPick={(exercise) =>
            setExercises((current) => [...current, { exerciseId: exercise.id, sets: 3, target: exercise.measure === 'time' ? 45 : 10, restSeconds: 60 }])
          }
          onClose={() => setPicking(false)}
        />
      ) : null}
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <AppText variant="caption" tone="tertiary">
        {label}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footer: { flexDirection: 'row', gap: SPACING.sm },
  group: { gap: SPACING.md },
  weekdays: { flexDirection: 'row', gap: SPACING.xs },
  weekday: { flex: 1, height: 44, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  listHeader: { flexDirection: 'row', alignItems: 'baseline' },
  exercise: { gap: SPACING.md, padding: SPACING.md, paddingTop: SPACING.sm, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  exerciseHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  number: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  steppers: { flexDirection: 'row', gap: SPACING.md },
  field: { flex: 1, gap: SPACING.xs },
  add: { height: 56, borderRadius: RADIUS.xl, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
});
