import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppIcon, AppSegmentedControl, AppText, HeroScreen, Reveal, SectionHeader, TrendChart } from '@/components/ui';
import { SHOW_PROTOTYPE_DATA } from '@/config/dev-flags';
import { useSession } from '@/features/auth/providers/session-provider';
import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY, RADIUS, SCREEN_GUTTER, SPACING } from '@/theme';

import { ActivitySheet } from '../components/ActivitySheet';
import { ExerciseSheet } from '../components/ExerciseSheet';
import { TodayWorkoutCard } from '../components/TodayWorkoutCard';
import { WeekBarbell } from '../components/WeekBarbell';
import { EXERCISE_LIBRARY, findExercise, MUSCLE_GROUPS } from '../data/exercise-library';
import {
  ACTIVITY_KINDS,
  PROTOTYPE_PLANS,
  PROTOTYPE_PROGRESS,
  PROTOTYPE_RECORDS,
  WEEKLY_SESSION_GOAL,
  type ProgressPeriod,
} from '../data/prototype-data';
import { MUSCLE_GROUP_LABELS, type MuscleGroup } from '../fitness-types';
import { estimatePlanMinutes } from '../lib/workout-math';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

const DEFAULT_WEIGHT_KG = 70;
const PERIODS: readonly { value: ProgressPeriod; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

/** Training: the week as a barbell, today's session, then plans, progress and the library. */
export function FitnessScreen() {
  const { colors } = useAppTheme();
  const { account } = useSession();
  const { sessionsDone, activities, openWorkout } = useFitnessPrototype();
  const [isActivityOpen, setActivityOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<MuscleGroup | null>(null);
  const sessionsLeft = WEEKLY_SESSION_GOAL - sessionsDone;

  return (
    <>
      <HeroScreen
        tone="deep"
        hero={
          <View style={styles.hero}>
            <AppText variant="largeTitle" accessibilityRole="header" style={{ color: colors.onHero }}>
              Fitness
            </AppText>
            <WeekBarbell sessionsDone={sessionsDone} sessionGoal={WEEKLY_SESSION_GOAL} />
            <AppText variant="callout" align="center" isNumeric style={{ color: colors.onHeroMuted }}>
              {sessionsLeft > 0 ? `${sessionsDone} of ${WEEKLY_SESSION_GOAL} workouts this week. ${sessionsLeft} more to load the bar.` : 'Full bar. Every workout this week is done.'}
            </AppText>
          </View>
        }
      >
        <Reveal order={0}>
          <TodayWorkoutCard />
        </Reveal>

        <Reveal order={1} style={styles.section}>
          <SectionHeader title="Your plans" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.plans}>
            {PROTOTYPE_PLANS.map((plan) => (
              <Pressable
                key={plan.id}
                onPress={() => openWorkout(plan)}
                accessibilityRole="button"
                accessibilityLabel={`Start ${plan.name}`}
                style={({ pressed }) => [styles.plan, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
              >
                <AppText isNumeric style={[styles.planMinutes, { color: colors.accent }]}>
                  {estimatePlanMinutes(plan)}
                  <AppText variant="footnote" tone="tertiary" style={styles.planUnit}>
                    {' '}
                    min
                  </AppText>
                </AppText>
                <View>
                  <AppText variant="bodyStrong">{plan.name}</AppText>
                  <AppText variant="footnote" tone="secondary" isNumeric>
                    {plan.exercises.length} exercises
                  </AppText>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </Reveal>

        {SHOW_PROTOTYPE_DATA ? (
          <Reveal order={2}>
            <ProgressSection />
          </Reveal>
        ) : null}

        <Reveal order={3} style={styles.section}>
          <SectionHeader title="Activities" actionLabel="Log" onActionPress={() => setActivityOpen(true)} />
          {activities.length === 0 ? (
            <AppText variant="callout" tone="secondary">
              Walks, runs, rides and swims you log appear here.
            </AppText>
          ) : (
            activities.map((activity) => {
              const kind = ACTIVITY_KINDS.find((option) => option.value === activity.kind) ?? ACTIVITY_KINDS[0];
              return (
                <View key={activity.id} style={styles.activity}>
                  <View style={[styles.activityIcon, { backgroundColor: colors.accentSoft }]}>
                    <AppIcon name={kind.icon} size={22} color={colors.accent} />
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong" isNumeric>
                      {kind.label}, {activity.minutes} min
                    </AppText>
                    <AppText variant="footnote" tone="secondary">
                      {activity.dayLabel}
                    </AppText>
                  </View>
                  <AppText variant="callout" tone="secondary" isNumeric>
                    {activity.calories} kcal
                  </AppText>
                </View>
              );
            })
          )}
        </Reveal>

        <Reveal order={4} style={styles.section}>
          <SectionHeader title="Exercises" />
          <View style={styles.groups}>
            {MUSCLE_GROUPS.map((group) => (
              <Pressable
                key={group}
                onPress={() => setOpenGroup(group)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.group, { backgroundColor: colors.surfaceMuted, opacity: pressed ? 0.6 : 1 }]}
              >
                <AppText variant="bodyStrong">{MUSCLE_GROUP_LABELS[group]}</AppText>
                <AppText variant="footnoteStrong" tone="tertiary" isNumeric>
                  {EXERCISE_LIBRARY.filter((exercise) => exercise.muscleGroup === group).length}
                </AppText>
              </Pressable>
            ))}
          </View>
        </Reveal>
      </HeroScreen>
      {isActivityOpen ? <ActivitySheet weightKg={account?.profile?.weightKg ?? DEFAULT_WEIGHT_KG} onClose={() => setActivityOpen(false)} /> : null}
      {openGroup ? <ExerciseSheet initialGroup={openGroup} onClose={() => setOpenGroup(null)} /> : null}
    </>
  );
}

function ProgressSection() {
  const { colors } = useAppTheme();
  const [period, setPeriod] = useState<ProgressPeriod>('month');
  const progress = PROTOTYPE_PROGRESS[period];
  const best = progress.values[progress.values.length - 1];

  return (
    <View style={styles.section}>
      <SectionHeader title="Progress" />
      <AppSegmentedControl options={PERIODS} selectedValue={period} onChange={setPeriod} accessibilityLabel="Progress period" />
      <View style={[styles.progress, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.progressHeader}>
          <View style={styles.flex}>
            <AppText variant="footnote" tone="secondary">
              Dumbbell bench press
            </AppText>
            <AppText variant="title" isNumeric>
              {best} kg
            </AppText>
          </View>
          <AppText variant="footnoteStrong" tone="success" isNumeric>
            +{best - progress.values[0]} kg
          </AppText>
        </View>
        <TrendChart key={period} values={progress.values} height={120} accessibilityLabel={`Bench press went from ${progress.values[0]} to ${best} kilograms`} />
        <View style={[styles.totals, { borderTopColor: colors.border }]}>
          <Total value={progress.workouts} label="workouts" />
          <Total value={progress.minutes} label="minutes" />
          <Total value={progress.calories} label="kcal burned" />
        </View>
      </View>

      <View>
        {PROTOTYPE_RECORDS.map((record) => (
          <View key={record.exerciseId} style={[styles.record, { borderBottomColor: colors.border }]}>
            <AppIcon name="trophy" color={colors.warning} />
            <AppText variant="body" style={styles.flex} numberOfLines={1}>
              {findExercise(record.exerciseId)?.name}
            </AppText>
            <View style={styles.recordValue}>
              <AppText variant="bodyStrong" isNumeric>
                {record.value}
              </AppText>
              <AppText variant="caption" tone="success" isNumeric>
                {record.change}
              </AppText>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function Total({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.flex}>
      <AppText variant="heading" isNumeric>
        {value.toLocaleString()}
      </AppText>
      <AppText variant="caption" tone="secondary">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { gap: SPACING.lg },
  section: { gap: SPACING.md },
  bleed: { marginHorizontal: -SCREEN_GUTTER },
  plans: { paddingHorizontal: SCREEN_GUTTER, gap: SPACING.md },
  plan: { width: 156, height: 140, justifyContent: 'space-between', padding: SPACING.lg, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  planMinutes: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 34, lineHeight: 40, letterSpacing: -1 },
  planUnit: { letterSpacing: 0 },
  progress: { gap: SPACING.md, padding: SPACING.lg, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  progressHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  totals: { flexDirection: 'row', paddingTop: SPACING.md, borderTopWidth: StyleSheet.hairlineWidth },
  record: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: 62, borderBottomWidth: StyleSheet.hairlineWidth },
  recordValue: { alignItems: 'flex-end' },
  activity: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  activityIcon: { width: 48, height: 48, borderRadius: RADIUS.lg, alignItems: 'center', justifyContent: 'center' },
  groups: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  group: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, height: 48, paddingHorizontal: SPACING.lg, borderRadius: RADIUS.pill },
});
