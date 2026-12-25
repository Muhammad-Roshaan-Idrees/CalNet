import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppCard, AppIcon, AppIconButton, AppText, BottomSheet, ListRow, MonthCalendar, Reveal, Screen } from '@/components/ui';
import { useSession } from '@/features/auth/providers/session-provider';
import { useAppTheme } from '@/hooks/use-app-theme';
import { addDaysToKey, formatDayLabel, formatShortWeekday, fromDateKey, getTodayKey } from '@/lib/dates';
import { RADIUS, SCREEN_GUTTER, SPACING } from '@/theme';

import { clampWaterGlasses, loadWaterGlasses, saveWaterGlasses, WATER_GOAL } from '../api/water-api';
import { FoodSheet } from '../components/FoodSheet';
import { ThaliPlate } from '../components/ThaliPlate';
import { DEFAULT_TARGETS } from '../lib/nutrition-targets';
import { MEAL_TYPES, type DiaryEntry, type MealType } from '../nutrition-types';
import { useNutritionStore } from '../providers/nutrition-provider';

const MAX_PLATE_SIZE = 340;
const WEEK_OFFSETS = [-6, -5, -4, -3, -2, -1, 0] as const;

type OpenSheet = { meal: MealType; entry?: DiaryEntry };

/** The food diary: the day as a thali, then what went into it, meal by meal. */
export function NutritionScreen() {
  const { width } = useWindowDimensions();
  const { account } = useSession();
  const store = useNutritionStore();
  const [date, setDate] = useState(getTodayKey);
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [isCalendarOpen, setCalendarOpen] = useState(false);
  const router = useRouter();
  const loggedDates = new Set(store.entries.map((entry) => entry.date));

  const targets = account?.targets ?? DEFAULT_TARGETS;
  const totals = store.getTotalsForDate(date);
  const entries = store.getEntriesForDate(date);
  const plateSize = Math.min(width - SCREEN_GUTTER * 2, MAX_PLATE_SIZE);
  const nextMeal = MEAL_TYPES.find((type) => !entries.some((entry) => entry.meal === type.value))?.value ?? 'snacks';

  return (
    <>
      <Screen isTabRoot>
        <View style={styles.header}>
          <AppText variant="largeTitle" accessibilityRole="header">
            {formatDayLabel(date)}
          </AppText>
          <View style={styles.headerActions}>
            <AppIconButton icon="calendar" variant="tonal" accessibilityLabel="Pick a date" onPress={() => setCalendarOpen(true)} />
            <AppIconButton icon="add" variant="filled" accessibilityLabel="Add food" onPress={() => setSheet({ meal: nextMeal })} />
          </View>
        </View>

        <DayStrip selectedDate={date} targetCalories={targets.calories} onSelect={setDate} />

        <Reveal order={1}>
          <ThaliPlate size={plateSize} totals={totals} targets={targets} />
        </Reveal>

        <Reveal order={2} style={styles.meals}>
          {MEAL_TYPES.map((type) => (
            <MealSection
              key={type.value}
              label={type.label}
              entries={entries.filter((entry) => entry.meal === type.value)}
              onAdd={() => setSheet({ meal: type.value })}
              onOpenEntry={(entry) => setSheet({ meal: type.value, entry })}
            />
          ))}
        </Reveal>

        <Reveal order={3}>
          <WaterRow key={date} date={date} />
        </Reveal>

        <Reveal order={4}>
          <AppCard isList>
            <ListRow title="My foods" subtitle="Recipes and packets you added" leadingIcon="nutrition" onPress={() => router.push('/nutrition/my-foods')} />
            <ListRow title="Meal plan" subtitle="Plan the coming days" leadingIcon="calendar" onPress={() => router.push('/nutrition/meal-plan')} />
            <ListRow title="Goals & history" subtitle="Targets and how weeks went" leadingIcon="target" onPress={() => router.push('/nutrition/goals')} />
          </AppCard>
        </Reveal>
      </Screen>
      <BottomSheet isOpen={isCalendarOpen} onClose={() => setCalendarOpen(false)} title="Go to a day" subtitle="Dots mark days with food logged">
        <MonthCalendar
          selected={date}
          latest={getTodayKey()}
          markedDates={loggedDates}
          onSelect={(day) => {
            setDate(day);
            setCalendarOpen(false);
          }}
        />
      </BottomSheet>
      {sheet ? <FoodSheet date={date} initialMeal={sheet.meal} entry={sheet.entry} onClose={() => setSheet(null)} /> : null}
    </>
  );
}

type DayStripProps = { selectedDate: string; targetCalories: number; onSelect: (date: string) => void };

/** The last seven days; each little column shows how close that day came to its target. */
function DayStrip({ selectedDate, targetCalories, onSelect }: DayStripProps) {
  const { colors } = useAppTheme();
  const { getTotalsForDate } = useNutritionStore();

  return (
    <View style={styles.strip}>
      {WEEK_OFFSETS.map((offset) => {
        const lastDay = selectedDate < addDaysToKey(getTodayKey(), -6) ? addDaysToKey(selectedDate, 3) : getTodayKey();
        const day = addDaysToKey(lastDay, offset);
        const isSelected = day === selectedDate;
        const calories = getTotalsForDate(day).calories;
        const isOver = targetCalories > 0 && calories > targetCalories;
        const share = targetCalories > 0 ? Math.min(calories / targetCalories, 1) : 0;
        const fillColor = isOver ? colors.danger : isSelected ? colors.heroAccent : colors.progress;

        return (
          <Pressable
            key={day}
            onPress={() => onSelect(day)}
            accessibilityRole="button"
            accessibilityLabel={`${formatDayLabel(day)}, ${Math.round(share * 100)}% of target${isOver ? ', over limit' : ''}`}
            accessibilityState={{ selected: isSelected }}
            style={[styles.day, isSelected ? { backgroundColor: colors.hero } : null]}
          >
            <AppText variant="caption" style={{ color: isSelected ? colors.onHeroMuted : colors.textTertiary }}>
              {formatShortWeekday(day)}
            </AppText>
            <AppText variant="bodyStrong" isNumeric style={{ color: isSelected ? colors.onHero : colors.textPrimary }}>
              {fromDateKey(day).getDate()}
            </AppText>
            <View style={[styles.dayTrack, { backgroundColor: isSelected ? colors.heroTrack : colors.progressTrack }]}>
              <View style={[styles.dayFill, { width: `${share * 100}%`, backgroundColor: fillColor }]} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

type MealSectionProps = { label: string; entries: DiaryEntry[]; onAdd: () => void; onOpenEntry: (entry: DiaryEntry) => void };

function MealSection({ label, entries, onAdd, onOpenEntry }: MealSectionProps) {
  const { colors } = useAppTheme();
  const calories = entries.reduce((sum, entry) => sum + entry.nutrients.calories, 0);

  if (entries.length === 0) {
    return (
      <Pressable
        onPress={onAdd}
        accessibilityRole="button"
        accessibilityLabel={`Add ${label.toLowerCase()}`}
        style={({ pressed }) => [styles.emptyMeal, { borderColor: colors.borderStrong, opacity: pressed ? 0.6 : 1 }]}
      >
        <AppText variant="bodyStrong" tone="secondary" style={styles.flex}>
          {label}
        </AppText>
        <AppIcon name="add" color={colors.accent} />
      </Pressable>
    );
  }

  return (
    <View style={[styles.meal, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.mealHeader}>
        <AppText variant="heading" style={styles.flex}>
          {label}
        </AppText>
        <AppText variant="footnoteStrong" tone="secondary" isNumeric>
          {Math.round(calories)} kcal
        </AppText>
        <AppIconButton icon="add" accessibilityLabel={`Add to ${label.toLowerCase()}`} onPress={onAdd} />
      </View>
      {entries.map((entry) => (
        <Pressable
          key={entry.id}
          onPress={() => onOpenEntry(entry)}
          accessibilityRole="button"
          accessibilityHint="Change or remove it"
          style={({ pressed }) => [styles.entry, { borderTopColor: colors.border, opacity: pressed ? 0.6 : 1 }]}
        >
          <View style={styles.flex}>
            <AppText variant="body" numberOfLines={1}>
              {entry.foodName}
            </AppText>
            <AppText variant="footnote" tone="tertiary">
              {entry.quantity === 1 ? entry.servingLabel : `${entry.quantity} × ${entry.servingLabel}`}
            </AppText>
          </View>
          <AppText variant="callout" tone="secondary" isNumeric>
            {Math.round(entry.nutrients.calories)}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

/** Water glasses for the selected day, local-first and synced with `public.water_logs`. */
function WaterRow({ date }: { date: string }) {
  const { colors } = useAppTheme();
  const { account } = useSession();
  const userId = account?.id;
  const [glasses, setGlasses] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return undefined;
      let active = true;

      void (async () => {
        const next = await loadWaterGlasses(userId, date);
        if (!active || next === null) return;
        setGlasses(next);
      })();

      return () => {
        active = false;
      };
    }, [date, userId]),
  );

  const updateGlasses = (next: number) => {
    const clamped = clampWaterGlasses(next);
    if (!userId || clamped === glasses) return;
    setGlasses(clamped);
    void saveWaterGlasses(userId, date, clamped);
  };

  return (
    <View style={styles.water}>
      <View style={styles.waterHeader}>
        <AppText variant="heading" style={styles.flex}>
          Water
        </AppText>
        <AppText variant="footnoteStrong" tone="secondary" isNumeric>
          {glasses} of {WATER_GOAL} glasses
        </AppText>
      </View>
      <View style={styles.glasses}>
        {Array.from({ length: WATER_GOAL }, (_, index) => {
          const isFull = index < glasses;
          return (
            <Pressable
              key={index}
              // Tapping the last full glass empties it again.
              onPress={() => updateGlasses(glasses === index + 1 ? index : index + 1)}
              accessibilityRole="button"
              accessibilityLabel={`Glass ${index + 1}`}
              accessibilityState={{ selected: isFull }}
              style={[styles.glass, { borderColor: isFull ? colors.protein : colors.borderStrong }]}
            >
              {isFull ? <View style={[styles.glassWater, { backgroundColor: colors.protein }]} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerActions: { flexDirection: 'row', gap: SPACING.sm },
  strip: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -SPACING.xs },
  day: { flex: 1, alignItems: 'center', paddingVertical: SPACING.sm, paddingBottom: SPACING.md, borderRadius: RADIUS.lg },
  dayTrack: { width: 22, height: 4, borderRadius: 2, marginTop: SPACING.xs, overflow: 'hidden' },
  dayFill: { height: 4, borderRadius: 2 },
  meals: { gap: SPACING.md },
  emptyMeal: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  meal: { borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth, paddingLeft: SPACING.lg, paddingBottom: SPACING.xs },
  mealHeader: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingRight: SPACING.xs },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 58,
    paddingRight: SPACING.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  water: { gap: SPACING.md },
  waterHeader: { flexDirection: 'row', alignItems: 'center' },
  glasses: { flexDirection: 'row', gap: SPACING.sm },
  // A tumbler: open corners at the top, rounded base.
  glass: {
    flex: 1,
    height: 52,
    padding: 3,
    justifyContent: 'flex-end',
    borderWidth: 2,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderBottomLeftRadius: 13,
    borderBottomRightRadius: 13,
  },
  glassWater: { height: '78%', borderTopLeftRadius: 2, borderTopRightRadius: 2, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 },
});