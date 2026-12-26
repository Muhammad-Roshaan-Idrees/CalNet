import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppIconButton, AppText, MonoLabel, Reveal, Screen, SectionHeader, type IconName } from '@/components/ui';
import { useSession } from '@/features/auth/providers/session-provider';
import { useAppTheme } from '@/hooks/use-app-theme';
import { addDaysToKey, formatDayLabel, formatShortWeekday, fromDateKey, getTodayKey, getWeekdayIndex } from '@/lib/dates';
import { FONT_FAMILY, RADIUS, SCREEN_GUTTER, SPACING } from '@/theme';

import { ActivitySheet } from '../components/ActivitySheet';
import { TodayWorkoutCard } from '../components/TodayWorkoutCard';
import { ACTIVITY_KINDS, getPlanDetails, LIMITATIONS, TRAINING_GOALS, type ActivityRecord } from '../data/prototype-data';
import { EQUIPMENT_LABELS, type WorkoutPlan } from '../fitness-types';
import { estimatePlanMinutes } from '../lib/workout-math';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

const DEFAULT_WEIGHT_KG = 70;
const UPCOMING_DAYS = 6;

type DayStatus = 'done' | 'planned' | 'missed' | 'rest';

/** Training: profile, the week, today's session, what's coming, your plans, then tools. */
export function FitnessScreen() {
  const { colors } = useAppTheme();
  const { account } = useSession();
  const router = useRouter();
  const { plans, schedule, todaysPlan, sessions, sessionsDone, activities, fitnessProfile } = useFitnessPrototype();
  const [activitySheet, setActivitySheet] = useState<ActivityRecord | 'new' | null>(null);

  const today = getTodayKey();
  const planFor = (date: string): WorkoutPlan | undefined => {
    const scheduled = schedule.find((item) => item.date === date);
    if (scheduled) return plans.find((plan) => plan.id === scheduled.planId);
    if (date === today) return todaysPlan ?? undefined;
    return plans.find((plan) => plan.weekdays.includes(getWeekdayIndex(fromDateKey(date)) as WorkoutPlan['weekdays'][number]));
  };

  const weeklySubtitle = fitnessProfile
    ? `${sessionsDone} of ${fitnessProfile.daysPerWeek} workouts this week`
    : `${sessionsDone} ${sessionsDone === 1 ? 'workout' : 'workouts'} this week`;

  return (
    <>
      <Screen isTabRoot>
        <View style={styles.header}>
          <View style={styles.flex}>
            <AppText variant="largeTitle" accessibilityRole="header">
              Fitness
            </AppText>
            <AppText variant="callout" tone="secondary" isNumeric>
              {weeklySubtitle}
            </AppText>
          </View>
          <AppIconButton icon="library" variant="tonal" accessibilityLabel="Exercise library" onPress={() => router.push('/fitness/exercises')} />
          <AppIconButton icon="add" variant="filled" accessibilityLabel="Log an activity" onPress={() => setActivitySheet('new')} />
        </View>

        <Reveal order={0}>
          <ProfileCard />
        </Reveal>

        <Reveal order={1}>
          <WeekStrip planFor={planFor} doneDates={new Set(sessions.map((session) => session.date))} />
        </Reveal>

        <Reveal order={2}>
          <TodayWorkoutCard />
        </Reveal>

        <Reveal order={3} style={styles.section}>
          <SectionHeader title="Coming up" actionLabel="Schedule" onActionPress={() => router.push('/fitness/schedule')} />
          <View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {Array.from({ length: UPCOMING_DAYS }, (_, index) => {
              const date = addDaysToKey(today, index + 1);
              const plan = planFor(date);
              const details = plan ? getPlanDetails(plan) : null;
              return (
                <Pressable
                  key={date}
                  disabled={!plan}
                  onPress={() => plan && router.push({ pathname: '/fitness/plan', params: { id: plan.id } })}
                  accessibilityRole={plan ? 'button' : undefined}
                  style={({ pressed }) => [styles.upcoming, index > 0 ? { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth } : null, { opacity: pressed ? 0.6 : 1 }]}
                >
                  <View style={styles.upcomingDay}>
                    <AppText variant="caption" tone="tertiary">
                      {formatShortWeekday(date)}
                    </AppText>
                    <AppText variant="heading" isNumeric tone={plan ? 'primary' : 'tertiary'}>
                      {fromDateKey(date).getDate()}
                    </AppText>
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong" tone={plan ? 'primary' : 'tertiary'}>
                      {plan ? plan.name : 'Rest day'}
                    </AppText>
                    <AppText variant="footnote" tone="secondary" isNumeric>
                      {plan && details ? `${details.type} · ${details.intensity} · ${estimatePlanMinutes(plan)} min` : 'Recovery, a walk or a stretch'}
                    </AppText>
                  </View>
                  {plan && details ? <IntensityPill intensity={details.intensity} /> : null}
                </Pressable>
              );
            })}
          </View>
        </Reveal>

        <Reveal order={4} style={styles.section}>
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
                <MonoLabel>{getPlanDetails(plan).type}</MonoLabel>
                <AppText isNumeric style={[styles.planMinutes, { color: colors.accent }]}>
                  {estimatePlanMinutes(plan)}
                  <AppText variant="footnote" tone="tertiary">
                    {' '}
                    min
                  </AppText>
                </AppText>
                <View>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {plan.name}
                  </AppText>
                  <AppText variant="footnote" tone="secondary" isNumeric>
                    {plan.exercises.length} {plan.exercises.length === 1 ? 'exercise' : 'exercises'}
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

        <Reveal order={5} style={styles.tools}>
          <ToolTile icon="trophy" title="Progress" subtitle="Weight, workouts, body" href="/fitness/progress" />
          <ToolTile icon="library" title="Exercises" subtitle="Search and filter" href="/fitness/exercises" />
          <ToolTile icon="calendar" title="Schedule" subtitle="Plan on dates" href="/fitness/schedule" />
          <ToolTile icon="history" title="History" subtitle="Finished sessions" href="/fitness/history" />
          <ToolTile icon="target" title="Goals" subtitle="Targets to reach" href="/fitness/goals" />
          <ToolTile icon="edit" title="Questionnaire" subtitle="Rebuild your plan" href="/fitness/questionnaire" />
        </Reveal>

        <Reveal order={6} style={styles.section}>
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
      </Screen>
      {activitySheet ? (
        <ActivitySheet
          weightKg={account?.profile?.weightKg ?? DEFAULT_WEIGHT_KG}
          activity={activitySheet === 'new' ? undefined : activitySheet}
          onClose={() => setActivitySheet(null)}
        />
      ) : null}
    </>
  );
}

/** What the questionnaire said, as chips, with a way to answer it again. */
function ProfileCard() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { fitnessProfile: profile } = useFitnessPrototype();

  if (!profile) {
    return (
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <MonoLabel color={colors.accent}>Get a weekly plan</MonoLabel>
        <AppText variant="heading">Answer 6 quick questions</AppText>
        <AppText variant="callout" tone="secondary">
          Your goal, free days, equipment and anything that hurts. We build starter plans around it.
        </AppText>
        <AppButton label="Start questionnaire" icon="arrowRight" onPress={() => router.push('/fitness/questionnaire')} />
      </View>
    );
  }

  const goal = TRAINING_GOALS.find((item) => item.value === profile.goal) ?? TRAINING_GOALS[0];
  const chips = [
    goal.label,
    `${profile.daysPerWeek} days a week`,
    `${profile.sessionMinutes} min`,
    ...profile.equipment.map((item) => EQUIPMENT_LABELS[item]),
    ...profile.limitations.map((item) => `Careful: ${LIMITATIONS.find((option) => option.value === item)?.label.toLowerCase()}`),
  ];

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.cardTop}>
        <MonoLabel>Your training profile</MonoLabel>
        <Pressable onPress={() => router.push('/fitness/questionnaire')} accessibilityRole="button" hitSlop={8}>
          <AppText variant="footnoteStrong" tone="brand">
            Retake
          </AppText>
        </Pressable>
      </View>
      <View style={styles.chips}>
        {chips.map((chip, index) => (
          <View
            key={chip}
            style={[styles.chip, index === 0 ? { backgroundColor: colors.primary } : { backgroundColor: colors.surfaceMuted }]}
          >
            <AppText variant="footnoteStrong" style={{ color: index === 0 ? colors.onPrimary : chip.startsWith('Careful') ? colors.warning : colors.textSecondary }}>
              {chip}
            </AppText>
          </View>
        ))}
      </View>
      <AppText variant="footnote" tone="secondary">
        Sets your weekly target and starter plans. Tap Retake to rebuild them.
      </AppText>
      <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
        <View style={styles.flex}>
          <AppButton label="Build a plan" variant="primary" onPress={() => router.push('/fitness/plan')} />
        </View>
        <View style={styles.flex}>
          <AppButton label="Exercises" variant="secondary" onPress={() => router.push('/fitness/exercises')} />
        </View>
      </View>
    </View>
  );
}

type WeekStripProps = { planFor: (date: string) => WorkoutPlan | undefined; doneDates: ReadonlySet<string> };

/** Monday to Sunday with a dot for each day: done, planned, missed or rest. */
function WeekStrip({ planFor, doneDates }: WeekStripProps) {
  const { colors } = useAppTheme();
  const today = getTodayKey();
  const monday = addDaysToKey(today, -getWeekdayIndex(fromDateKey(today)));
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDaysToKey(monday, index);
    const plan = planFor(date);
    const status: DayStatus = doneDates.has(date) ? 'done' : plan ? (date < today ? 'missed' : 'planned') : 'rest';
    return { date, status };
  });
  const dot: Record<DayStatus, { backgroundColor: string; borderColor: string }> = {
    done: { backgroundColor: colors.accent, borderColor: colors.accent },
    planned: { backgroundColor: 'transparent', borderColor: colors.accent },
    missed: { backgroundColor: 'transparent', borderColor: colors.warning },
    rest: { backgroundColor: colors.border, borderColor: colors.border },
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.cardTop}>
        <MonoLabel>Week</MonoLabel>
        <View style={styles.legend}>
          {(['done', 'planned', 'missed', 'rest'] as const).map((status) => (
            <View key={status} style={styles.legendItem}>
              <View style={[styles.legendDot, dot[status]]} />
              <AppText variant="caption" tone="tertiary">
                {status === 'done' ? 'Done' : status === 'planned' ? 'Planned' : status === 'missed' ? 'Missed' : 'Rest'}
              </AppText>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.week}>
        {days.map(({ date, status }) => {
          const isToday = date === today;
          return (
            <View
              key={date}
              accessible
              accessibilityLabel={`${formatDayLabel(date)}: ${status}`}
              style={[styles.weekDay, isToday ? { backgroundColor: colors.primarySoft } : null]}
            >
              <AppText variant="caption" tone={isToday ? 'brand' : 'tertiary'}>
                {formatShortWeekday(date).slice(0, 2)}
              </AppText>
              <AppText variant="bodyStrong" isNumeric tone={isToday ? 'brand' : 'primary'}>
                {fromDateKey(date).getDate()}
              </AppText>
              <View style={[styles.weekDot, dot[status]]}>
                {status === 'done' ? <AppIcon name="check" size={10} color={colors.onPrimary} /> : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function IntensityPill({ intensity }: { intensity: string }) {
  const { colors } = useAppTheme();
  const tone = intensity === 'Hard' ? colors.danger : intensity === 'Moderate' ? colors.warning : colors.accent;
  const soft = intensity === 'Hard' ? colors.dangerSoft : intensity === 'Moderate' ? colors.warningSoft : colors.accentSoft;
  return (
    <View style={[styles.pill, { backgroundColor: soft }]}>
      <AppText variant="caption" style={{ color: tone }}>
        {intensity}
      </AppText>
    </View>
  );
}

function ToolTile({ icon, title, subtitle, href }: { icon: IconName; title: string; subtitle: string; href: Href }) {
  const { colors } = useAppTheme();
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push(href)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.tool, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={[styles.toolIcon, { backgroundColor: colors.accentSoft }]}>
        <AppIcon name={icon} size={20} color={colors.accent} />
      </View>
      <View>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" tone="tertiary">
          {subtitle}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  section: { gap: SPACING.md },
  card: { gap: SPACING.md, padding: SPACING.lg, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
  chip: { paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADIUS.pill },
  legend: { flexDirection: 'row', gap: SPACING.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1.5 },
  week: { flexDirection: 'row', marginHorizontal: -SPACING.xs },
  weekDay: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: SPACING.sm, borderRadius: RADIUS.lg },
  weekDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, marginTop: 4, alignItems: 'center', justifyContent: 'center' },
  list: { borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: SPACING.lg },
  upcoming: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: 64 },
  upcomingDay: { width: 36, alignItems: 'center' },
  pill: { paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.pill },
  bleed: { marginHorizontal: -SCREEN_GUTTER },
  plans: { paddingHorizontal: SCREEN_GUTTER, gap: SPACING.md },
  plan: { width: 156, height: 156, justifyContent: 'space-between', padding: SPACING.lg, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  planMinutes: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 32, lineHeight: 38, letterSpacing: -1 },
  newPlan: { borderStyle: 'dashed', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: SPACING.sm },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  tool: { width: '48%', flexGrow: 1, gap: SPACING.md, padding: SPACING.lg, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  toolIcon: { width: 40, height: 40, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  activity: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  activityIcon: { width: 48, height: 48, borderRadius: RADIUS.lg, alignItems: 'center', justifyContent: 'center' },
});