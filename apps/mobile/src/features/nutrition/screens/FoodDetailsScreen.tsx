import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppChipRow, AppText, EmptyState, ProgressBar, Reveal, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { getTodayKey } from '@/lib/dates';
import { FONT_FAMILY, RADIUS, SPACING } from '@/theme';

import { FoodSheet } from '../components/FoodSheet';
import { formatGrams, MACROS } from '../lib/nutrient-math';
import { FOOD_CATEGORY_LABELS } from '../nutrition-types';
import { useNutritionStore } from '../providers/nutrition-provider';

const KCAL_PER_GRAM = { proteinGrams: 4, carbsGrams: 4, fatGrams: 9 } as const;
/** Shown so missing values are visibly missing, not zero (FR-06). */
const NOT_LISTED = ['Fibre', 'Sugar', 'Salt'] as const;

/** Everything known about one food, per serving (FR-03, FR-04). */
export function FoodDetailsScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { findFood } = useNutritionStore();
  const food = findFood(id);
  const [servingId, setServingId] = useState(food?.servings[0].id ?? '');
  const [isAdding, setAdding] = useState(false);

  if (!food) {
    return (
      <Screen hasNativeHeader>
        <EmptyState icon="nutrition" title="Food not found" message="It may have been deleted." />
      </Screen>
    );
  }

  const serving = food.servings.find((option) => option.id === servingId) ?? food.servings[0];
  const { nutrients } = serving;
  const isMine = food.source === 'personal';

  return (
    <>
      <Stack.Screen options={{ title: food.name }} />
      <Screen
        hasNativeHeader
        footer={
          <View style={styles.footer}>
            {isMine ? (
              <AppButton label="Edit" variant="secondary" onPress={() => router.push({ pathname: '/nutrition/food-form', params: { id: food.id } })} />
            ) : null}
            <AppButton label="Add to diary" icon="add" onPress={() => setAdding(true)} style={styles.flex} />
          </View>
        }
      >
        <Reveal order={0} style={[styles.hero, { backgroundColor: colors.hero }]}>
          <AppText variant="overline" style={{ color: colors.onHeroMuted }}>
            {isMine ? 'My food' : FOOD_CATEGORY_LABELS[food.category]}
            {food.alternateName ? ` · ${food.alternateName}` : ''}
          </AppText>
          <View style={styles.heroRow}>
            <AppText isNumeric style={[styles.calories, { color: colors.onHero }]}>
              {nutrients.calories}
            </AppText>
            <AppText variant="callout" style={{ color: colors.onHeroMuted }}>
              kcal in {serving.label}
              {serving.grams && serving.label !== `${serving.grams} g` ? ` (${serving.grams} g)` : ''}
            </AppText>
          </View>
        </Reveal>

        {food.servings.length > 1 ? (
          <AppChipRow
            options={food.servings.map((option) => ({ value: option.id, label: option.label }))}
            selectedValue={serving.id}
            onChange={setServingId}
            accessibilityLabel="Serving"
          />
        ) : null}

        <Reveal order={1} style={styles.group}>
          {MACROS.map((macro) => {
            const grams = nutrients[macro.key];
            const share = nutrients.calories > 0 ? (grams * KCAL_PER_GRAM[macro.key]) / nutrients.calories : 0;
            return (
              <View key={macro.key} style={styles.macro}>
                <View style={styles.macroRow}>
                  <View style={[styles.dot, { backgroundColor: colors[macro.colorKey] }]} />
                  <AppText variant="bodyStrong" style={styles.flex}>
                    {macro.label}
                  </AppText>
                  <AppText variant="bodyStrong" isNumeric>
                    {formatGrams(grams)}
                  </AppText>
                  <AppText variant="footnote" tone="tertiary" isNumeric style={styles.share}>
                    {Math.round(share * 100)}%
                  </AppText>
                </View>
                <ProgressBar progress={share} color={colors[macro.colorKey]} height={6} accessibilityLabel={`${macro.label} share of calories`} />
              </View>
            );
          })}
        </Reveal>

        <Reveal order={2} style={[styles.table, { borderColor: colors.border }]}>
          {NOT_LISTED.map((label) => (
            <View key={label} style={[styles.tableRow, { borderBottomColor: colors.border }]}>
              <AppText variant="body" style={styles.flex}>
                {label}
              </AppText>
              <AppText variant="footnote" tone="tertiary">
                Not available
              </AppText>
            </View>
          ))}
        </Reveal>
        <AppText variant="caption" tone="tertiary">
          {isMine ? 'Values you entered yourself.' : 'Typical home-cooked values. Portions and recipes vary.'}
        </AppText>
      </Screen>
      {isAdding ? <FoodSheet date={getTodayKey()} initialMeal="lunch" initialFood={food} onClose={() => setAdding(false)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footer: { flexDirection: 'row', gap: SPACING.sm },
  hero: { gap: SPACING.sm, padding: SPACING.xl, borderRadius: 28 },
  heroRow: { gap: SPACING.xs },
  calories: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 56, lineHeight: 60, letterSpacing: -1.8 },
  group: { gap: SPACING.lg },
  macro: { gap: SPACING.sm },
  macroRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  share: { width: 40, textAlign: 'right' },
  table: { borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: SPACING.lg },
  tableRow: { flexDirection: 'row', alignItems: 'center', minHeight: 50, borderBottomWidth: StyleSheet.hairlineWidth },
});
