import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppButton,
  AppCard,
  AppIcon,
  AppSegmentedControl,
  AppText,
  BottomSheet,
  HeroScreen,
  ListRow,
  MonthCalendar,
  Reveal,
  SectionHeader,
  TrendChart,
} from '@/components/ui';
import { SHOW_PROTOTYPE_DATA } from '@/config/dev-flags';
import { useSession } from '@/features/auth/providers/session-provider';
import { useAppTheme } from '@/hooks/use-app-theme';
import { addDaysToKey, formatDayLabel, fromDateKey, getTodayKey } from '@/lib/dates';
import { FONT_FAMILY, RADIUS, SCREEN_GUTTER, SPACING } from '@/theme';

import { ActivitySheet } from '../components/ActivitySheet';
import { ExerciseSheet } from '../components/ExerciseSheet';
import { TodayWorkoutCard } from '../components/TodayWorkoutCard';
import { WeekBarbell } from '../components/WeekBarbell';
import { EXERCISE_LIBRARY, findExercise, MUSCLE_GROUPS } from '../data/exercise-library';
import {
  ACTIVITY_KINDS,
  PROTOTYPE_PROGRESS,
  PROTOTYPE_RECORDS,
  WEEKLY_SESSION_GOAL,
  type ActivityRecord,
  type ProgressPeriod,
} from '../data/prototype-data';
import { MUSCLE_GROUP_LABELS, type MuscleGroup } from '../fitness-types';
import { estimatePlanMinutes } from '../lib/workout-math';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

const DEFAULT_WEIGHT_KG = 70;
const PERIODS: readonly { value: ProgressPeriod; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'custom', label: 'Custom' },
];

/** Training: the week as a barbell, today's session, then plans, progress and the library. */
export function FitnessScreen() {
  const { colors } = useAppTheme();
  const { account } = useSession();
  const router = useRouter();
  const { plans, sessionsDone, activities } = useFitnessPrototype();
  const [activitySheet, setActivitySheet] = useState<ActivityRecord | 'new' | null>(null);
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
          <SectionHeader title="Your plans" actionLabel="New" onActionPress={() => router.push('/fitness/plan')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.plans}>
            {plans.map((plan) => (
              <Pressable
                key={plan.id}
                onPress={() => router.push({ pathname: '/fitness/plan', params: { id: plan.id } })}
                accessibilityRole="button"
                accessibilityLabel={`${plan.name}, open plan`}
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
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {plan.name}
                  </AppText>
                  <AppText variant="footnote" tone="secondary" isNumeric>
                    {plan.exercises.length} exercises
                  </AppText>
                </View>
              </Pressable>
            ))}
            <Pressable
              onPress={() => router.push('/fitness/plan')}
              accessibilityRole="button"
              accessibilityLabel="New plan"
              style={({ pressed }) => [styles.plan, styles.newPlan, { borderColor: colors.borderStrong, opacity: pressed ? 0.6 : 1 }]}
            >
              <AppIcon name="add" size={28} color={colors.accent} />
              <AppText variant="bodyStrong" tone="brand">
                New plan
              </AppText>
            </Pressable>
          </ScrollView>
        </Reveal>

        <Reveal order={2}>
          <AppCard isList>
            <ListRow title="Schedule" subtitle="Plan workouts on dates" leadingIcon="calendar" onPress={() => router.push('/fitness/schedule')} />
            <ListRow title="Workout history" subtitle="Every finished session" leadingIcon="history" onPress={() => router.push('/fitness/history')} />
            <ListRow title="Goals" subtitle="Weights, distances, habits" leadingIcon="target" onPress={() => router.push('/fitness/goals')} />
          </AppCard>
        </Reveal>

        {SHOW_PROTOTYPE_DATA ? (
          <Reveal order={3}>
            <ProgressSection />
          </Reveal>
        ) : null}

        <Reveal order={3} style={styles.section}>
          <SectionHeader title="Activities" actionLabel="Log" onActionPress={() => setActivitySheet('new')} />
          {activities.length === 0 ? (
            <AppText variant="callout" tone="secondary">
              Walks, runs, rides and swims you log appear here.
            </AppText>
          ) : (
            activities.map((activity) => {
              const kind = ACTIVITY_KINDS.find((option) => option.value === activity.kind) ?? ACTIVITY_KINDS[0];
              return (
                <Pressable
                  key={activity.id}
                  onPress={() => setActivitySheet(activity)}
                  accessibilityRole="button"
                  accessibilityHint="Change or delete it"
                  style={({ pressed }) => [styles.activity, { opacity: pressed ? 0.6 : 1 }]}
                >
                  <View style={[styles.activityIcon, { backgroundColor: colors.accentSoft }]}>
                    <AppIcon name={kind.icon} size={22} color={colors.accent} />
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong" isNumeric>
                      {activity.name ?? kind.label}, {activity.minutes} min
                    </AppText>
                    <AppText variant="footnote" tone="secondary" isNumeric>
                      {formatDayLabel(activity.date)}
                      {activity.distanceKm ? ` · ${activity.distanceKm} km` : ''}
                    </AppText>
                  </View>
                  <AppText variant="callout" tone="secondary" isNumeric>
                    {activity.calories} kcal
                  </AppText>
                </Pressable>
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
      {activitySheet ? (
        <ActivitySheet
          weightKg={account?.profile?.weightKg ?? DEFAULT_WEIGHT_KG}
          activity={activitySheet === 'new' ? undefined : activitySheet}
          onClose={() => setActivitySheet(null)}
        />
      ) : null}
      {openGroup ? <ExerciseSheet initialGroup={openGroup} onClose={() => setOpenGroup(null)} /> : null}
    </>
  );
}

function ProgressSection() {
  const { colors } = useAppTheme();
  const [period, setPeriod] = useState<ProgressPeriod>('month');
  const today = getTodayKey();
  const [range, setRange] = useState({ start: addDaysToKey(today, -13), end: today });
  const [draftRange, setDraftRange] = useState<{ start: string; end: string } | null>(null);
  const progress = period === 'custom' ? customProgress(range) : PROTOTYPE_PROGRESS[period];
  const best = progress.values[progress.values.length - 1];

  return (
    <View style={styles.section}>
      <SectionHeader title="Progress" />
      <AppSegmentedControl
        options={PERIODS}
        selectedValue={period}
        onChange={(next) => {
          setPeriod(next);
          if (next === 'custom') setDraftRange(range);
        }}
        accessibilityLabel="Progress period"
      />
      {period === 'custom' ? (
        <Pressable onPress={() => setDraftRange(range)} accessibilityRole="button" style={[styles.rangeRow, { backgroundColor: colors.surfaceMuted }]}>
          <AppIcon name="calendar" size={18} color={colors.textSecondary} />
          <AppText variant="footnoteStrong" style={styles.flex}>
            {formatShortDate(range.start)} – {formatShortDate(range.end)}
          </AppText>
          <AppText variant="footnote" tone="brand">
            Change
          </AppText>
        </Pressable>
      ) : null}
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
        <TrendChart key={`${period}-${range.start}-${range.end}`} values={progress.values} height={120} accessibilityLabel={`Bench press went from ${progress.values[0]} to ${best} kilograms`} />
        <View style={[styles.totals, { borderTopColor: colors.border }]}>
          <Total value={progress.workouts} label="workouts" />
          <Total value={progress.minutes} label="minutes" />
          <Total value={progress.calories} label="kcal burned" />
        </View>
      </View>

      {draftRange ? (
        <BottomSheet
          isOpen
          onClose={() => setDraftRange(null)}
          title="Choose dates"
          subtitle="Tap the first day, then the last"
          footer={
            <AppButton
              label="Show this range"
              onPress={() => {
                setRange(draftRange);
                setDraftRange(null);
              }}
            />
          }
        >
          <MonthCalendar
            selected={draftRange}
            latest={today}
            onSelect={(day) =>
              setDraftRange((current) =>
                !current || current.start !== current.end || day < current.start ? { start: day, end: day } : { start: current.start, end: day },
              )
            }
          />
        </BottomSheet>
      ) : null}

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

function formatShortDate(dateKey: string): string {
  return fromDateKey(dateKey).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** Sample figures scaled to the chosen number of days. */
function customProgress(range: { start: string; end: string }) {
  const days = Math.round((fromDateKey(range.end).getTime() - fromDateKey(range.start).getTime()) / 86_400_000) + 1;
  const month = PROTOTYPE_PROGRESS.month;
  const share = Math.min(days / 30, 1);
  return {
    values: month.values.slice(-Math.max(2, Math.ceil(month.values.length * share))),
    workouts: Math.round(month.workouts * share),
    minutes: Math.round(month.minutes * share),
    calories: Math.round(month.calories * share),
  };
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
  newPlan: { borderStyle: 'dashed', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: SPACING.sm },
  rangeRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, height: 44, paddingHorizontal: SPACING.md, borderRadius: RADIUS.md },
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
