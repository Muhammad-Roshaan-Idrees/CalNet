import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppIcon, AppText, HeroScreen, ProgressBar, Reveal, SectionHeader, TrendChart, type IconName } from '@/components/ui';
import { SHOW_PROTOTYPE_DATA } from '@/config/dev-flags';
import { useSession } from '@/features/auth/providers/session-provider';
import { ActivitySheet } from '@/features/fitness/components/ActivitySheet';
import { TodayWorkoutCard } from '@/features/fitness/components/TodayWorkoutCard';
import { useFitnessPrototype } from '@/features/fitness/providers/fitness-prototype-provider';
import { FoodSheet } from '@/features/nutrition/components/FoodSheet';
import { getRemainingCalories, MACROS } from '@/features/nutrition/lib/nutrient-math';
import { DEFAULT_TARGETS } from '@/features/nutrition/lib/nutrition-targets';
import type { MealType } from '@/features/nutrition/nutrition-types';
import { useNutritionStore } from '@/features/nutrition/providers/nutrition-provider';
import { useNotifications } from '@/features/notifications/providers/notifications-provider';
import { usePreferences } from '@/features/preferences/providers/preferences-provider';
import { Avatar } from '@/features/profile/components/Avatar';
import { useAppTheme } from '@/hooks/use-app-theme';
import { addDaysToKey, formatShortWeekday, getTodayKey } from '@/lib/dates';
import { formatWeight } from '@/lib/units';
import { RADIUS, SCREEN_GUTTER, SPACING, TOUCH_TARGET } from '@/theme';

import { DayArc } from '../components/DayArc';

const MAX_ARC_WIDTH = 330;
const DEFAULT_WEIGHT_KG = 70;
/** Share of the daily target each stretch of the arc stands for, in the order the day runs. */
const MEAL_SHARES: readonly { meal: MealType; label: string; share: number }[] = [
  { meal: 'breakfast', label: 'Breakfast', share: 0.27 },
  { meal: 'lunch', label: 'Lunch', share: 0.35 },
  { meal: 'snacks', label: 'Snacks', share: 0.1 },
  { meal: 'dinner', label: 'Dinner', share: 0.28 },
];
/** Sample weigh-ins relative to the current weight, oldest first. */
const PROTOTYPE_WEIGHT_OFFSETS = [2.4, 2.1, 2.2, 1.6, 1.2, 1.3, 0.7, 0.4, 0] as const;

type OpenSheet = 'food' | 'activity';

const WATER_GOAL = 8;
const MEAL_LABELS: Record<MealType, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snack' };

/** The day at a glance, with everything worth logging one tap away. */
export function HomeScreen() {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { account } = useSession();
  const { preferences } = usePreferences();
  const store = useNutritionStore();
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const { unreadCount } = useNotifications();

  const today = getTodayKey();
  const targets = account?.targets ?? DEFAULT_TARGETS;
  const totals = store.getTotalsForDate(today);
  const entries = store.getEntriesForDate(today);
  const weightKg = account?.profile?.weightKg ?? DEFAULT_WEIGHT_KG;
  const segments = MEAL_SHARES.map(({ meal, label, share }) => ({
    key: meal,
    label,
    budget: targets.calories * share,
    calories: entries.filter((entry) => entry.meal === meal).reduce((sum, entry) => sum + entry.nutrients.calories, 0),
  }));
  const nextMeal = MEAL_SHARES.find(({ meal }) => !entries.some((entry) => entry.meal === meal))?.meal ?? 'snacks';
  const firstName = account?.fullName.trim().split(/\s+/)[0];

  return (
    <>
      <HeroScreen
        hero={
          <View style={styles.hero}>
            <View style={styles.header}>
              <View style={styles.flex}>
                <AppText variant="footnote" style={{ color: colors.onHeroMuted }}>
                  {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
                </AppText>
                <AppText variant="title" accessibilityRole="header" numberOfLines={1} style={{ color: colors.onHero }}>
                  {firstName ? `Salam, ${firstName}` : 'Salam'}
                </AppText>
              </View>
              <Pressable
                onPress={() => router.push('/notifications')}
                accessibilityRole="button"
                accessibilityLabel={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
                style={[styles.bell, { backgroundColor: colors.heroSurface }]}
              >
                <AppIcon name="bell" color={colors.onHero} />
                {unreadCount > 0 ? <View style={[styles.badge, { backgroundColor: colors.heroAccent, borderColor: colors.hero }]} /> : null}
              </Pressable>
              <Pressable onPress={() => router.navigate('/profile')} accessibilityRole="button" accessibilityLabel="Open profile" hitSlop={6}>
                <View style={[styles.avatar, { borderColor: colors.heroAccent }]}>
                  <Avatar name={account?.fullName || account?.email || ''} imageUrl={account?.details.avatarUrl ?? null} size={40} />
                </View>
              </Pressable>
            </View>

            <DayArc
              width={Math.min(width - SCREEN_GUTTER * 2 - SPACING.lg, MAX_ARC_WIDTH)}
              segments={segments}
              caloriesLeft={getRemainingCalories(totals, targets)}
            />

            <View style={styles.legend}>
              {segments.map((segment) => (
                <View key={segment.key} style={styles.legendItem}>
                  <AppText variant="bodyStrong" isNumeric style={{ color: segment.calories > 0 ? colors.onHero : colors.onHeroMuted }}>
                    {segment.calories > 0 ? Math.round(segment.calories) : '–'}
                  </AppText>
                  <AppText variant="caption" style={{ color: colors.onHeroMuted }}>
                    {segment.label}
                  </AppText>
                </View>
              ))}
            </View>

            <View style={styles.actions}>
              <HeroAction icon="add" label="Log food" isPrimary onPress={() => setSheet('food')} />
              <HeroAction icon="run" label="Log activity" onPress={() => setSheet('activity')} />
            </View>
          </View>
        }
      >
        <Reveal order={0} style={styles.macros}>
          {MACROS.map((macro) => (
            <View key={macro.key} style={styles.macro}>
              <View style={styles.macroText}>
                <AppText variant="footnote" tone="secondary">
                  {macro.label}
                </AppText>
                <AppText variant="footnoteStrong" isNumeric>
                  {Math.round(totals[macro.key])}/{targets[macro.key]} g
                </AppText>
              </View>
              <ProgressBar
                progress={targets[macro.key] > 0 ? totals[macro.key] / targets[macro.key] : 0}
                color={colors[macro.colorKey]}
                height={8}
                accessibilityLabel={`${macro.label} today`}
              />
            </View>
          ))}
        </Reveal>

        <Reveal order={1} style={styles.section}>
          <SectionHeader title="Quick actions" />
          <QuickActions />
        </Reveal>

        <Reveal order={1} style={styles.duo}>
          <NextMealCard
            meal={nextMeal}
            caloriesLeft={Math.round(getRemainingCalories(totals, targets))}
            onAdd={() => setSheet('food')}
          />
          <WaterCard />
        </Reveal>

        <Reveal order={1} style={styles.section}>
          <SectionHeader title="Today’s workout" />
          <TodayWorkoutCard />
        </Reveal>

        <Reveal order={2} style={styles.section}>
          <SectionHeader title="This week" actionLabel="Diary" onActionPress={() => router.navigate('/nutrition')} />
          <WeekColumns target={targets.calories} />
        </Reveal>

        {SHOW_PROTOTYPE_DATA ? (
          <Reveal order={3} style={styles.section}>
            <View style={[styles.weight, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.weightHeader}>
                <View style={styles.flex}>
                  <AppText variant="footnote" tone="secondary">
                    Weight
                  </AppText>
                  <AppText variant="title" isNumeric>
                    {formatWeight(weightKg, preferences.units)}
                  </AppText>
                </View>
                <AppText variant="footnote" tone="secondary">
                  Last 2 months
                </AppText>
              </View>
              <TrendChart
                values={PROTOTYPE_WEIGHT_OFFSETS.map((offset) => weightKg + offset)}
                height={92}
                color={colors.protein}
                accessibilityLabel="Weight going down slowly over two months"
              />
            </View>
            <AppText variant="caption" tone="tertiary" align="center">
              Preview with sample data. Nothing here is saved yet.
            </AppText>
          </Reveal>
        ) : null}
      </HeroScreen>
      {sheet === 'food' ? <FoodSheet date={today} initialMeal={nextMeal} onClose={() => setSheet(null)} /> : null}
      {sheet === 'activity' ? <ActivitySheet weightKg={weightKg} onClose={() => setSheet(null)} /> : null}
    </>
  );
}

/** Shortcuts to the things people do most, one tap from Home. */
function QuickActions() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { todaysPlan, openWorkout } = useFitnessPrototype();
  const actions: { icon: IconName; label: string; onPress: () => void }[] = [
    { icon: 'play', label: 'Start workout', onPress: () => openWorkout(todaysPlan) },
    { icon: 'scale', label: 'Log weight', onPress: () => router.push('/fitness/progress') },
    { icon: 'calendar', label: 'Meal plan', onPress: () => router.push('/nutrition/meal-plan') },
    { icon: 'nutrition', label: 'My foods', onPress: () => router.push('/nutrition/my-foods') },
    { icon: 'library', label: 'Exercises', onPress: () => router.push('/fitness/exercises') },
    { icon: 'trophy', label: 'Progress', onPress: () => router.push('/fitness/progress') },
    { icon: 'target', label: 'Goals', onPress: () => router.push('/nutrition/goals') },
    { icon: 'history', label: 'History', onPress: () => router.push('/fitness/history') },
  ];

  return (
    <View style={styles.quickGrid}>
      {actions.map((action) => (
        <Pressable
          key={action.label}
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          style={({ pressed }) => [styles.quick, { opacity: pressed ? 0.6 : 1 }]}
        >
          <View style={[styles.quickIcon, { backgroundColor: colors.primarySoft }]}>
            <AppIcon name={action.icon} color={colors.onPrimarySoft} />
          </View>
          <AppText variant="caption" tone="secondary" align="center" numberOfLines={1}>
            {action.label}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

/** The next meal not logged yet, with what's left of today's calories. */
function NextMealCard({ meal, caloriesLeft, onAdd }: { meal: MealType; caloriesLeft: number; onAdd: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onAdd}
      accessibilityRole="button"
      accessibilityLabel={`Add ${MEAL_LABELS[meal].toLowerCase()}`}
      style={({ pressed }) => [styles.small, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.75 : 1 }]}
    >
      <View style={styles.smallTop}>
        <AppIcon name="nutrition" size={18} color={colors.accent} />
        <AppText variant="footnote" tone="secondary">
          Up next
        </AppText>
      </View>
      <AppText variant="heading">{MEAL_LABELS[meal]}</AppText>
      <AppText variant="footnote" tone="secondary" isNumeric>
        {caloriesLeft > 0 ? `${caloriesLeft} kcal left today` : 'Daily target reached'}
      </AppText>
      <View style={[styles.smallAction, { backgroundColor: colors.accentSoft }]}>
        <AppIcon name="add" size={16} color={colors.accent} />
        <AppText variant="footnoteStrong" style={{ color: colors.accent }}>
          Add food
        </AppText>
      </View>
    </Pressable>
  );
}

/** Today's glasses with quick + and −. */
function WaterCard() {
  const { colors } = useAppTheme();
  const [glasses, setGlasses] = useState(SHOW_PROTOTYPE_DATA ? 3 : 0);
  return (
    <View style={[styles.small, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.smallTop}>
        <AppIcon name="water" size={18} color={colors.protein} />
        <AppText variant="footnote" tone="secondary">
          Water
        </AppText>
      </View>
      <AppText variant="heading" isNumeric>
        {glasses}
        <AppText variant="footnote" tone="tertiary">
          {' '}
          / {WATER_GOAL} glasses
        </AppText>
      </AppText>
      <ProgressBar progress={glasses / WATER_GOAL} color={colors.protein} height={6} accessibilityLabel={`${glasses} of ${WATER_GOAL} glasses`} />
      <View style={styles.waterButtons}>
        <Pressable
          onPress={() => setGlasses(Math.max(0, glasses - 1))}
          accessibilityRole="button"
          accessibilityLabel="Remove a glass"
          style={[styles.waterButton, { backgroundColor: colors.surfaceMuted }]}
        >
          <AppIcon name="minus" size={18} color={colors.textSecondary} />
        </Pressable>
        <Pressable
          onPress={() => setGlasses(Math.min(20, glasses + 1))}
          accessibilityRole="button"
          accessibilityLabel="Add a glass"
          style={[styles.waterButton, styles.flex, { backgroundColor: colors.protein }]}
        >
          <AppIcon name="add" size={18} color={colors.onPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

type HeroActionProps = { icon: 'add' | 'run'; label: string; isPrimary?: boolean; onPress: () => void };

function HeroAction({ icon, label, isPrimary = false, onPress }: HeroActionProps) {
  const { colors } = useAppTheme();
  const foreground = isPrimary ? colors.onHeroAccent : colors.onHero;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.action, { backgroundColor: isPrimary ? colors.heroAccent : colors.heroSurface, opacity: pressed ? 0.8 : 1 }]}
    >
      <AppIcon name={icon} color={foreground} />
      <AppText variant="bodyStrong" style={{ color: foreground }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const COLUMN_HEIGHT = 112;

/** Calories for the last seven days against the target line. */
function WeekColumns({ target }: { target: number }) {
  const { colors } = useAppTheme();
  const { getTotalsForDate } = useNutritionStore();
  const today = getTodayKey();
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDaysToKey(today, index - 6);
    return { date, calories: getTotalsForDate(date).calories };
  });
  const scale = Math.max(target * 1.15, ...days.map((day) => day.calories));

  return (
    <View
      accessible
      accessibilityLabel={`Calories in the last seven days: ${days.map((day) => Math.round(day.calories)).join(', ')}. Target ${target}.`}
      style={styles.week}
    >
      <View style={[styles.targetLine, { top: COLUMN_HEIGHT * (1 - target / scale), borderColor: colors.borderStrong }]} />
      {days.map((day) => {
        const isToday = day.date === today;
        return (
          <View key={day.date} style={styles.column}>
            <View style={styles.columnTrack}>
              <View
                style={[
                  styles.columnFill,
                  {
                    height: Math.max((day.calories / scale) * COLUMN_HEIGHT, 6),
                    backgroundColor: day.calories > target ? colors.warning : isToday ? colors.accent : colors.primarySoft,
                  },
                ]}
              />
            </View>
            <AppText variant="caption" tone={isToday ? 'primary' : 'tertiary'}>
              {formatShortWeekday(day.date)}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { gap: SPACING.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  bell: { width: 44, height: 44, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 9, right: 10, width: 11, height: 11, borderRadius: 6, borderWidth: 2 },
  avatar: { padding: 2, borderWidth: 2, borderRadius: RADIUS.pill },
  legend: { flexDirection: 'row' },
  legendItem: { flex: 1, alignItems: 'center' },
  actions: { flexDirection: 'row', gap: SPACING.sm },
  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    height: TOUCH_TARGET.primary,
    borderRadius: RADIUS.pill,
  },
  macros: { flexDirection: 'row', gap: SPACING.lg },
  macro: { flex: 1, gap: SPACING.sm },
  macroText: { gap: 1 },
  section: { gap: SPACING.md },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: SPACING.lg },
  quick: { width: '25%', alignItems: 'center', gap: SPACING.xs },
  quickIcon: { width: 56, height: 56, borderRadius: RADIUS.xl, alignItems: 'center', justifyContent: 'center' },
  duo: { flexDirection: 'row', gap: SPACING.sm },
  small: { flex: 1, gap: SPACING.xs, padding: SPACING.lg, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  smallTop: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  smallAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, height: 36, marginTop: 'auto', borderRadius: RADIUS.pill },
  waterButtons: { flexDirection: 'row', gap: SPACING.sm, marginTop: 'auto', paddingTop: SPACING.xs },
  waterButton: { width: 44, height: 36, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row', gap: SPACING.sm },
  targetLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1.5, borderStyle: 'dashed', zIndex: 1 },
  column: { flex: 1, alignItems: 'center', gap: SPACING.sm },
  columnTrack: { height: COLUMN_HEIGHT, alignSelf: 'stretch', justifyContent: 'flex-end' },
  columnFill: { borderRadius: RADIUS.md },
  weight: { gap: SPACING.sm, padding: SPACING.lg, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  weightHeader: { flexDirection: 'row', alignItems: 'flex-start' },
});
