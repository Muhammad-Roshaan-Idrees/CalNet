import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppIconButton, AppText, BottomSheet, FormAlert, MonthCalendar, Reveal, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { addDaysToKey, formatDayLabel, formatShortWeekday, fromDateKey, getTodayKey } from '@/lib/dates';
import { FONT_FAMILY, RADIUS, SCREEN_GUTTER, SPACING } from '@/theme';

import { FoodSheet } from '../components/FoodSheet';
import { MACROS, roundNutrients, sumNutrients } from '../lib/nutrient-math';
import { MEAL_TYPES, type MealType } from '../nutrition-types';
import { useMealPlans } from '../providers/meal-plan-provider';
import { useNutritionStore } from '../providers/nutrition-provider';

const DAYS_AHEAD = 10;

/** Plan meals for coming days, copy a day, then move it to the diary once (FR 31–38). */
export function MealPlanScreen() {
  const { colors } = useAppTheme();
  const plans = useMealPlans();
  const store = useNutritionStore();
  const today = getTodayKey();
  const [date, setDate] = useState(() => addDaysToKey(today, 1));
  const [addingMeal, setAddingMeal] = useState<MealType | null>(null);
  const [isCopying, setCopying] = useState(false);
  const [isConfirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const items = plans.getPlan(date);
  const totals = roundNutrients(sumNutrients(items.map((item) => item.nutrients)));
  const isAdded = plans.isAddedToDiary(date);

  const moveToDiary = () => {
    store.addEntries(items.map(({ id: _id, ...entry }) => entry));
    plans.markAddedToDiary(date);
    setConfirming(false);
    setNotice(`Added ${items.length} items to ${formatDayLabel(date).toLowerCase()}’s diary.`);
  };

  return (
    <>
      <Screen
        hasNativeHeader
        footer={
          items.length > 0 ? (
            <View style={styles.footer}>
              <AppButton label="Copy to…" icon="copy" variant="secondary" onPress={() => setCopying(true)} />
              <AppButton
                label={isAdded ? 'In your diary' : 'Add to diary'}
                icon={isAdded ? 'check' : undefined}
                isDisabled={isAdded}
                onPress={() => setConfirming(true)}
                style={styles.flex}
              />
            </View>
          ) : undefined
        }
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.days}>
          {Array.from({ length: DAYS_AHEAD }, (_, index) => {
            const day = addDaysToKey(today, index);
            const isSelected = day === date;
            return (
              <Pressable
                key={day}
                onPress={() => {
                  setDate(day);
                  setNotice(null);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={formatDayLabel(day)}
                style={[styles.day, { backgroundColor: isSelected ? colors.hero : colors.surface, borderColor: isSelected ? colors.hero : colors.border }]}
              >
                <AppText variant="caption" style={{ color: isSelected ? colors.onHeroMuted : colors.textTertiary }}>
                  {index === 0 ? 'Today' : formatShortWeekday(day)}
                </AppText>
                <AppText variant="heading" isNumeric style={{ color: isSelected ? colors.onHero : colors.textPrimary }}>
                  {fromDateKey(day).getDate()}
                </AppText>
                {plans.plannedDates.has(day) ? <View style={[styles.dayDot, { backgroundColor: isSelected ? colors.heroAccent : colors.accent }]} /> : null}
              </Pressable>
            );
          })}
        </ScrollView>

        {notice ? <FormAlert tone="success" message={notice} /> : null}

        <Reveal key={date} order={0} style={[styles.totals, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View>
            <AppText isNumeric style={styles.totalCalories}>
              {totals.calories.toLocaleString()}
            </AppText>
            <AppText variant="footnote" tone="secondary">
              kcal planned
            </AppText>
          </View>
          {MACROS.map((macro) => (
            <View key={macro.key} style={styles.totalMacro}>
              <View style={[styles.macroDot, { backgroundColor: colors[macro.colorKey] }]} />
              <AppText variant="bodyStrong" isNumeric>
                {Math.round(totals[macro.key])} g
              </AppText>
              <AppText variant="caption" tone="tertiary">
                {macro.label}
              </AppText>
            </View>
          ))}
        </Reveal>

        <View style={styles.meals}>
          {MEAL_TYPES.map((type) => {
            const mealItems = items.filter((item) => item.meal === type.value);
            return (
              <View key={type.value} style={[styles.meal, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                <View style={styles.mealHeader}>
                  <AppText variant="heading" style={styles.flex}>
                    {type.label}
                  </AppText>
                  <AppText variant="footnoteStrong" tone="secondary" isNumeric>
                    {Math.round(mealItems.reduce((sum, item) => sum + item.nutrients.calories, 0))} kcal
                  </AppText>
                  {isAdded ? null : <AppIconButton icon="add" accessibilityLabel={`Plan ${type.label.toLowerCase()}`} onPress={() => setAddingMeal(type.value)} />}
                </View>
                {mealItems.map((item) => (
                  <View key={item.id} style={[styles.item, { borderTopColor: colors.border }]}>
                    <View style={styles.flex}>
                      <AppText variant="body">{item.foodName}</AppText>
                      <AppText variant="footnote" tone="tertiary">
                        {item.quantity === 1 ? item.servingLabel : `${item.quantity} × ${item.servingLabel}`}, {Math.round(item.nutrients.calories)} kcal
                      </AppText>
                    </View>
                    {isAdded ? null : (
                      <Pressable
                        onPress={() => plans.removeItem(date, item.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${item.foodName}`}
                        hitSlop={10}
                        style={[styles.remove, { backgroundColor: colors.surfaceMuted }]}
                      >
                        <AppIcon name="close" size={14} color={colors.textSecondary} />
                      </Pressable>
                    )}
                  </View>
                ))}
                {mealItems.length === 0 ? (
                  <AppText variant="footnote" tone="tertiary" style={styles.emptyMeal}>
                    Nothing planned
                  </AppText>
                ) : null}
              </View>
            );
          })}
        </View>
      </Screen>

      {addingMeal ? (
        <FoodSheet date={date} initialMeal={addingMeal} onSave={(entry) => plans.addItem(entry)} onClose={() => setAddingMeal(null)} />
      ) : null}

      <BottomSheet isOpen={isCopying} onClose={() => setCopying(false)} title="Copy this plan to…" subtitle="The copy can be changed on its own">
        <MonthCalendar
          selected={date}
          earliest={today}
          markedDates={plans.plannedDates}
          onSelect={(target) => {
            if (target !== date) {
              plans.copyPlan(date, target);
              setNotice(`Copied to ${formatDayLabel(target).toLowerCase()}.`);
            }
            setCopying(false);
          }}
        />
      </BottomSheet>

      <BottomSheet
        isOpen={isConfirming}
        onClose={() => setConfirming(false)}
        title="Add this plan to your diary?"
        footer={<AppButton label={`Add ${items.length} items`} onPress={moveToDiary} />}
      >
        <AppText variant="body" tone="secondary">
          They’re logged for {formatDayLabel(date).toLowerCase()} as eaten. You can still change or remove each one in the diary, and the plan can only be added once.
        </AppText>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footer: { flexDirection: 'row', gap: SPACING.sm },
  bleed: { marginHorizontal: -SCREEN_GUTTER, flexGrow: 0 },
  days: { paddingHorizontal: SCREEN_GUTTER, gap: SPACING.sm },
  day: { width: 58, alignItems: 'center', gap: 2, paddingVertical: SPACING.md, borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth },
  dayDot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
  totals: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SPACING.lg, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  totalCalories: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 30, lineHeight: 34, letterSpacing: -0.8 },
  totalMacro: { alignItems: 'center' },
  macroDot: { width: 7, height: 7, borderRadius: 4, marginBottom: 2 },
  meals: { gap: SPACING.md },
  meal: { borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth, paddingLeft: SPACING.lg, paddingBottom: SPACING.sm },
  mealHeader: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingRight: SPACING.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: 54, paddingRight: SPACING.lg, borderTopWidth: StyleSheet.hairlineWidth },
  remove: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  emptyMeal: { paddingBottom: SPACING.sm },
});
