import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppCard, AppChipRow, AppText, BottomSheet, ListRow } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { supabase } from '@/lib/supabase/client';
import { RADIUS, SPACING } from '@/theme';

import { EXERCISE_LIBRARY, MUSCLE_GROUPS } from '../data/exercise-library';
import {
  EQUIPMENT_LABELS,
  MUSCLE_GROUP_LABELS,
  type Equipment,
  type Exercise,
  type ExerciseLevel,
  type ExerciseMeasure,
  type MuscleGroup,
} from '../fitness-types';

const GROUP_OPTIONS = MUSCLE_GROUPS.map((group) => ({ value: group, label: MUSCLE_GROUP_LABELS[group] }));
const EXERCISE_COLUMNS = 'id, slug, name, muscle_group, equipment, measure, level, met_value, instructions' as const;

const isMuscleGroup = (value: string): value is MuscleGroup => MUSCLE_GROUPS.includes(value as MuscleGroup);
const isEquipment = (value: string): value is Equipment => value in EQUIPMENT_LABELS;
const isMeasure = (value: string): value is ExerciseMeasure => value === 'reps' || value === 'time';
const isExerciseLevel = (value: string): value is ExerciseLevel =>
  value === 'beginner' || value === 'intermediate' || value === 'advanced';

const normalizeKey = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');

type ExerciseSheetProps = {
  initialGroup: MuscleGroup;
  /** Turns the sheet into a picker: each exercise gets an Add button. */
  onPick?: (exercise: Exercise) => void;
  onClose: () => void;
};

/** Browse exercises by muscle group and read how to do them. Pulls live published exercises from Supabase with offline fallback. */
export function ExerciseSheet({ initialGroup, onPick, onClose }: ExerciseSheetProps) {
  const { colors } = useAppTheme();
  const [group, setGroup] = useState(initialGroup);
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [exercises, setExercises] = useState<readonly Exercise[]>(EXERCISE_LIBRARY);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data, error } = await supabase
        .from('catalog_exercises')
        .select(EXERCISE_COLUMNS)
        .eq('is_published', true)
        .order('muscle_group')
        .order('name');

      if (!active || error || !Array.isArray(data) || data.length === 0) return;

      const byKey = new Map<string, Exercise>();
      for (const local of EXERCISE_LIBRARY) {
        byKey.set(normalizeKey(local.id), local);
        byKey.set(normalizeKey(local.name), local);
      }

      const merged: Exercise[] = [];
      const seen = new Set<string>();

      for (const row of data) {
        if (
          !isMuscleGroup(row.muscle_group) ||
          !isEquipment(row.equipment) ||
          !isExerciseLevel(row.level) ||
          !isMeasure(row.measure)
        ) {
          continue;
        }
        const existing = byKey.get(normalizeKey(row.slug)) ?? byKey.get(normalizeKey(row.name));
        const item: Exercise = {
          id: existing?.id ?? row.id,
          name: row.name,
          muscleGroup: row.muscle_group,
          equipment: row.equipment,
          measure: row.measure,
          level: row.level,
          metValue: Number(row.met_value),
          instructions: Array.isArray(row.instructions) ? row.instructions : [],
        };
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        merged.push(item);
      }

      if (merged.length > 0) setExercises(merged);
    })();
    return () => {
      active = false;
    };
  }, []);

  if (exercise) {
    return (
      <BottomSheet
        isOpen
        isTall
        onClose={onClose}
        onBack={() => setExercise(null)}
        title={exercise.name}
        subtitle={`${MUSCLE_GROUP_LABELS[exercise.muscleGroup]}, ${EQUIPMENT_LABELS[exercise.equipment].toLowerCase()}`}
        footer={
          onPick ? (
            <AppButton
              label="Add to plan"
              icon="add"
              onPress={() => {
                onPick(exercise);
                onClose();
              }}
            />
          ) : undefined
        }
      >
        {exercise.instructions.map((step, index) => (
          <View key={step} style={styles.step}>
            <View style={[styles.stepNumber, { backgroundColor: colors.hero }]}>
              <AppText variant="footnoteStrong" isNumeric style={{ color: colors.heroAccent }}>
                {index + 1}
              </AppText>
            </View>
            <AppText variant="body" style={styles.flex}>
              {step}
            </AppText>
          </View>
        ))}
      </BottomSheet>
    );
  }

  return (
    <BottomSheet isOpen isTall onClose={onClose} title={onPick ? 'Add an exercise' : 'Exercises'}>
      <AppChipRow options={GROUP_OPTIONS} selectedValue={group} onChange={setGroup} accessibilityLabel="Muscle group" />
      <AppCard isList>
        {exercises
          .filter((item) => item.muscleGroup === group)
          .map((item) => (
            <ListRow key={item.id} title={item.name} subtitle={EQUIPMENT_LABELS[item.equipment]} onPress={() => setExercise(item)} />
          ))}
      </AppCard>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  step: { flexDirection: 'row', gap: SPACING.md, paddingVertical: SPACING.xs },
  stepNumber: { width: 30, height: 30, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
});