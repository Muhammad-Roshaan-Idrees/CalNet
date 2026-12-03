import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppCard, AppChipRow, AppText, BottomSheet, ListRow } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

import { EXERCISE_LIBRARY, MUSCLE_GROUPS } from '../data/exercise-library';
import { EQUIPMENT_LABELS, MUSCLE_GROUP_LABELS, type Exercise, type MuscleGroup } from '../fitness-types';

const GROUP_OPTIONS = MUSCLE_GROUPS.map((group) => ({ value: group, label: MUSCLE_GROUP_LABELS[group] }));

type ExerciseSheetProps = {
  initialGroup: MuscleGroup;
  /** Turns the sheet into a picker: each exercise gets an Add button. */
  onPick?: (exercise: Exercise) => void;
  onClose: () => void;
};

/** Browse exercises by muscle group and read how to do them. Render it only while it is open. Pass onPick to choose exercises for a plan. */
export function ExerciseSheet({ initialGroup, onPick, onClose }: ExerciseSheetProps) {
  const { colors } = useAppTheme();
  const [group, setGroup] = useState(initialGroup);
  const [exercise, setExercise] = useState<Exercise | null>(null);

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
        {EXERCISE_LIBRARY.filter((item) => item.muscleGroup === group).map((item) => (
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
