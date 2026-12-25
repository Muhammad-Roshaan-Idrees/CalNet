import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppChipRow,
  AppIcon,
  AppInput,
  AppText,
  BottomSheet,
  EmptyState,
  FormAlert,
  MonoLabel,
  Screen,
  type IconName,
} from '@/components/ui';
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
  type MuscleGroup,
} from '../fitness-types';

const ALL = 'all';
const EXERCISE_COLUMNS =
  'id, slug, name, muscle_group, equipment, measure, level, met_value, instructions, demo_video_url, demo_thumb_url' as const;

const LEVEL_LABELS: Record<ExerciseLevel, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};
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

type DemoMedia = { videoUrl: string | null; thumbUrl: string | null };
type ExerciseWithMedia = Exercise & { demoVideoUrl?: string | null; demoThumbUrl?: string | null };

const muscleOptions = [
  { value: ALL, label: 'All' },
  ...MUSCLE_GROUPS.map((group) => ({ value: group, label: MUSCLE_GROUP_LABELS[group] })),
];
const equipmentOptions = [
  { value: ALL, label: 'Any' },
  ...(Object.keys(EQUIPMENT_LABELS) as Equipment[]).map((item) => ({ value: item, label: EQUIPMENT_LABELS[item] })),
];
const levelOptions = [
  { value: ALL, label: 'Any' },
  ...(Object.keys(LEVEL_LABELS) as ExerciseLevel[]).map((item) => ({ value: item, label: LEVEL_LABELS[item] })),
];

function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function isMuscleGroup(value: string): value is MuscleGroup {
  return value in GROUP_ICONS;
}

function isEquipment(value: string): value is Equipment {
  return value in EQUIPMENT_LABELS;
}

function isExerciseLevel(value: string): value is ExerciseLevel {
  return value in LEVEL_LABELS;
}

function isMeasure(value: string): value is Exercise['measure'] {
  return value === 'reps' || value === 'time';
}

/** Every exercise, searchable and filtered by muscle, equipment and level, with a demo for each. */
export function ExerciseLibraryScreen() {
  const { colors } = useAppTheme();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<string>(ALL);
  const [equipment, setEquipment] = useState<string>(ALL);
  const [level, setLevel] = useState<string>(ALL);
  const [open, setOpen] = useState<ExerciseWithMedia | null>(null);
  const [exercises, setExercises] = useState<readonly ExerciseWithMedia[]>(EXERCISE_LIBRARY);
  const [syncError, setSyncError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      void (async () => {
        const { data, error } = await supabase
          .from('catalog_exercises')
          .select(EXERCISE_COLUMNS)
          .eq('is_published', true)
          .order('muscle_group')
          .order('name');

        if (!active) return;

        if (error) {
          setSyncError('Showing saved exercises — could not refresh from server.');
          return;
        }

        setSyncError(null);
        if (!Array.isArray(data) || data.length === 0) return;

        const mediaByKey = new Map<string, DemoMedia>();
        const mapped: ExerciseWithMedia[] = [];

        for (const row of data) {
          if (
            !isMuscleGroup(row.muscle_group) ||
            !isEquipment(row.equipment) ||
            !isExerciseLevel(row.level) ||
            !isMeasure(row.measure)
          ) {
            continue;
          }

          const media: DemoMedia = { videoUrl: row.demo_video_url, thumbUrl: row.demo_thumb_url };
          mediaByKey.set(row.id, media);
          mediaByKey.set(normalizeKey(row.slug), media);
          mediaByKey.set(normalizeKey(row.name), media);

          mapped.push({
            id: row.id,
            name: row.name,
            muscleGroup: row.muscle_group,
            equipment: row.equipment,
            measure: row.measure,
            level: row.level,
            metValue: Number(row.met_value),
            instructions: Array.isArray(row.instructions) ? row.instructions : [],
            demoVideoUrl: row.demo_video_url,
            demoThumbUrl: row.demo_thumb_url,
          });
        }

        if (mapped.length === 0) return;

        setExercises(mapped);
        setOpen((current) => {
          if (!current) return null;
          const found = mediaByKey.get(current.id) ?? mediaByKey.get(normalizeKey(current.name));
          return found ? { ...current, demoVideoUrl: found.videoUrl, demoThumbUrl: found.thumbUrl } : current;
        });
      })();

      return () => {
        active = false;
      };
    }, []),
  );

  const search = query.trim().toLowerCase();
  const results = exercises.filter(
    (exercise) =>
      (muscle === ALL || exercise.muscleGroup === muscle) &&
      (equipment === ALL || exercise.equipment === equipment) &&
      (level === ALL || exercise.level === level) &&
      (search === '' ||
        exercise.name.toLowerCase().includes(search) ||
        MUSCLE_GROUP_LABELS[exercise.muscleGroup].toLowerCase().includes(search)),
  );
  const isFiltered = muscle !== ALL || equipment !== ALL || level !== ALL || search !== '';

  return (
    <>
      <Screen hasNativeHeader>
        {syncError ? <FormAlert tone="info" message={syncError} /> : null}
        <AppInput
          label="Search exercises"
          value={query}
          onChangeText={setQuery}
          leadingIcon="search"
          placeholder="Squat, plank, chest…"
          autoCorrect={false}
        />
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
                style={({ pressed }) => [
                  styles.tile,
                  { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.75 : 1 },
                ]}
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

/** Looping muted MP4 inside the detail sheet; static cached thumbnail inside the grid. */
function DemoThumb({ exercise, isLarge = false }: { exercise: ExerciseWithMedia; isLarge?: boolean }) {
  const { colors } = useAppTheme();
  const hasVideo = isLarge && Boolean(exercise.demoVideoUrl);

  return (
    <View style={[styles.thumb, isLarge ? styles.thumbLarge : null, { backgroundColor: colors.surfaceMuted }]}>
      {hasVideo && exercise.demoVideoUrl ? (
        <LoopingDemoVideo uri={exercise.demoVideoUrl} />
      ) : exercise.demoThumbUrl ? (
        <Image source={{ uri: exercise.demoThumbUrl }} style={styles.media} contentFit="cover" transition={180} />
      ) : (
        <AppIcon name={GROUP_ICONS[exercise.muscleGroup]} size={isLarge ? 56 : 36} color={colors.accent} />
      )}
      {!hasVideo ? (
        <View style={[styles.demo, { backgroundColor: colors.primary }]}>
          <AppIcon name="play" size={10} color={colors.onPrimary} />
          <AppText variant="caption" style={{ color: colors.onPrimary }}>
            Demo
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

function LoopingDemoVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = true;
    instance.muted = true;
    instance.play();
  });

  return <VideoView player={player} style={styles.media} contentFit="cover" nativeControls={false} />;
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

function ExerciseDetailSheet({ exercise, onClose }: { exercise: ExerciseWithMedia; onClose: () => void }) {
  const { colors } = useAppTheme();
  return (
    <BottomSheet
      isOpen
      isTall
      onClose={onClose}
      title={exercise.name}
      subtitle={`${MUSCLE_GROUP_LABELS[exercise.muscleGroup]} · ${EQUIPMENT_LABELS[exercise.equipment]}`}
    >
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
  thumb: { height: 110, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumbLarge: { height: 200, borderRadius: RADIUS.xl },
  media: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  demo: {
    position: 'absolute',
    left: SPACING.sm,
    bottom: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  levelDot: { width: 6, height: 6, borderRadius: RADIUS.pill },
  facts: { flexDirection: 'row', gap: SPACING.sm },
  fact: { flex: 1, gap: 2, padding: SPACING.md, borderRadius: RADIUS.lg },
  step: { flexDirection: 'row', gap: SPACING.md, alignItems: 'flex-start' },
  stepNumber: { width: 28, height: 28, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
});