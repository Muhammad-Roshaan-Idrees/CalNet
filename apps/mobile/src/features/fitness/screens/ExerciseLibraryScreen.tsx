import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppChipRow, AppIcon, AppInput, AppText, BottomSheet, EmptyState, MonoLabel, Screen, type IconName } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

import { EXERCISE_LIBRARY, MUSCLE_GROUPS } from '../data/exercise-library';
import { EQUIPMENT_LABELS, MUSCLE_GROUP_LABELS, type Equipment, type Exercise, type ExerciseLevel, type MuscleGroup } from '../fitness-types';

const ALL = 'all';
const LEVEL_LABELS: Record<ExerciseLevel, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
const GROUP_ICONS: Record<MuscleGroup, IconName> = {
  chest: 'exercise',
  back: 'exercise',
  legs: 'run',
  shoulders: 'exercise',
  arms: 'exercise',
  core: 'target',
  cardio: 'fire',
  flexibility: 'sparkles',
};

const muscleOptions = [{ value: ALL, label: 'All' }, ...MUSCLE_GROUPS.map((group) => ({ value: group, label: MUSCLE_GROUP_LABELS[group] }))];
const equipmentOptions = [{ value: ALL, label: 'Any' }, ...(Object.keys(EQUIPMENT_LABELS) as Equipment[]).map((item) => ({ value: item, label: EQUIPMENT_LABELS[item] }))];
const levelOptions = [{ value: ALL, label: 'Any' }, ...(Object.keys(LEVEL_LABELS) as ExerciseLevel[]).map((item) => ({ value: item, label: LEVEL_LABELS[item] }))];

/** Every exercise, searchable and filtered by muscle, equipment and level, with a demo for each. */
export function ExerciseLibraryScreen() {
  const { colors } = useAppTheme();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<string>(ALL);
  const [equipment, setEquipment] = useState<string>(ALL);
  const [level, setLevel] = useState<string>(ALL);
  const [open, setOpen] = useState<Exercise | null>(null);

  const search = query.trim().toLowerCase();
  const results = EXERCISE_LIBRARY.filter(
    (exercise) =>
      (muscle === ALL || exercise.muscleGroup === muscle) &&
      (equipment === ALL || exercise.equipment === equipment) &&
      (level === ALL || exercise.level === level) &&
      (search === '' || exercise.name.toLowerCase().includes(search) || MUSCLE_GROUP_LABELS[exercise.muscleGroup].toLowerCase().includes(search)),
  );
  const isFiltered = muscle !== ALL || equipment !== ALL || level !== ALL || search !== '';

  return (
    <>
      <Screen hasNativeHeader>
        <AppInput label="Search exercises" value={query} onChangeText={setQuery} leadingIcon="search" placeholder="Squat, plank, chest…" autoCorrect={false} />
        <View style={styles.filter}>
          <MonoLabel>Muscle</MonoLabel>
          <AppChipRow options={muscleOptions} selectedValue={muscle} onChange={setMuscle} accessibilityLabel="Muscle group" />
        </View>
        <View style={styles.filter}>
          <MonoLabel>Equipment</MonoLabel>
          <AppChipRow options={equipmentOptions} selectedValue={equipment} onChange={setEquipment} accessibilityLabel="Equipment" />
        </View>
        <View style={styles.filter}>
          <MonoLabel>Level</MonoLabel>
          <AppChipRow options={levelOptions} selectedValue={level} onChange={setLevel} accessibilityLabel="Level" />
        </View>

        <View style={styles.countRow}>
          <AppText variant="footnoteStrong" tone="secondary" isNumeric>
            {results.length} {results.length === 1 ? 'exercise' : 'exercises'}
          </AppText>
          {isFiltered ? (
            <Pressable
              onPress={() => {
                setQuery('');
                setMuscle(ALL);
                setEquipment(ALL);
                setLevel(ALL);
              }}
              accessibilityRole="button"
              hitSlop={8}
            >
              <AppText variant="footnoteStrong" tone="brand">
                Clear filters
              </AppText>
            </Pressable>
          ) : null}
        </View>

        {results.length === 0 ? (
          <EmptyState icon="search" title="No exercises match" message="Try another word or fewer filters." />
        ) : (
          <View style={styles.grid}>
            {results.map((exercise) => (
              <Pressable
                key={exercise.id}
                onPress={() => setOpen(exercise)}
                accessibilityRole="button"
                accessibilityLabel={`${exercise.name}, ${MUSCLE_GROUP_LABELS[exercise.muscleGroup]}, ${LEVEL_LABELS[exercise.level]}`}
                style={({ pressed }) => [styles.tile, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.75 : 1 }]}
              >
                <DemoThumb exercise={exercise} />
                <View style={styles.tileText}>
                  <AppText variant="footnoteStrong" numberOfLines={2}>
                    {exercise.name}
                  </AppText>
                  <AppText variant="caption" tone="tertiary" numberOfLines={1}>
                    {MUSCLE_GROUP_LABELS[exercise.muscleGroup]} · {EQUIPMENT_LABELS[exercise.equipment]}
                  </AppText>
                  <LevelDots level={exercise.level} />
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </Screen>
      {open ? <ExerciseDetailSheet exercise={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

/** Placeholder for the looping demo clip the catalogue will carry. */
function DemoThumb({ exercise, isLarge = false }: { exercise: Exercise; isLarge?: boolean }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.thumb, isLarge ? styles.thumbLarge : null, { backgroundColor: colors.surfaceMuted }]}>
      <AppIcon name={GROUP_ICONS[exercise.muscleGroup]} size={isLarge ? 56 : 36} color={colors.accent} />
      <View style={[styles.demo, { backgroundColor: colors.primary }]}>
        <AppIcon name="play" size={10} color={colors.onPrimary} />
        <AppText variant="caption" style={{ color: colors.onPrimary }}>
          Demo
        </AppText>
      </View>
    </View>
  );
}

function LevelDots({ level }: { level: ExerciseLevel }) {
  const { colors } = useAppTheme();
  const filled = level === 'beginner' ? 1 : level === 'intermediate' ? 2 : 3;
  return (
    <View style={styles.levelRow}>
      {[1, 2, 3].map((dot) => (
        <View key={dot} style={[styles.levelDot, { backgroundColor: dot <= filled ? colors.accent : colors.border }]} />
      ))}
      <AppText variant="caption" tone="secondary">
        {LEVEL_LABELS[level]}
      </AppText>
    </View>
  );
}

function ExerciseDetailSheet({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  const { colors } = useAppTheme();
  return (
    <BottomSheet isOpen isTall onClose={onClose} title={exercise.name} subtitle={`${MUSCLE_GROUP_LABELS[exercise.muscleGroup]} · ${EQUIPMENT_LABELS[exercise.equipment]}`}>
      <DemoThumb exercise={exercise} isLarge />
      <View style={styles.facts}>
        <Fact label="Level" value={LEVEL_LABELS[exercise.level]} />
        <Fact label="Measured in" value={exercise.measure === 'reps' ? 'Reps' : 'Time'} />
        <Fact label="Effort" value={`${exercise.metValue} MET`} />
      </View>
      <MonoLabel>How to do it</MonoLabel>
      {exercise.instructions.map((step, index) => (
        <View key={step} style={styles.step}>
          <View style={[styles.stepNumber, { backgroundColor: colors.primarySoft }]}>
            <AppText variant="footnoteStrong" style={{ color: colors.onPrimarySoft }}>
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

function Fact({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.fact, { backgroundColor: colors.surfaceMuted }]}>
      <MonoLabel>{label}</MonoLabel>
      <AppText variant="footnoteStrong">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  filter: { gap: SPACING.xs },
  countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  tile: { width: '48%', flexGrow: 1, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  tileText: { gap: 4, padding: SPACING.md },
  thumb: { height: 110, alignItems: 'center', justifyContent: 'center' },
  thumbLarge: { height: 180, borderRadius: RADIUS.xl },
  demo: { position: 'absolute', left: SPACING.sm, bottom: SPACING.sm, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 2, borderRadius: RADIUS.pill },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  levelDot: { width: 6, height: 6, borderRadius: 3 },
  facts: { flexDirection: 'row', gap: SPACING.sm },
  fact: { flex: 1, gap: 2, padding: SPACING.md, borderRadius: RADIUS.lg },
  step: { flexDirection: 'row', gap: SPACING.md, alignItems: 'flex-start' },
  stepNumber: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
