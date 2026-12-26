import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppButton, AppChipRow, AppIcon, AppSegmentedControl, AppStepper, AppText, AppTextButton, BottomSheet, EmptyState } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY, RADIUS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '@/theme';

import { CATALOGUE_CATEGORIES, FOOD_CATALOGUE } from '../data/food-catalogue';
import { formatGrams, MACROS, roundNutrients, scaleNutrients } from '../lib/nutrient-math';
import { FOOD_CATEGORY_LABELS, MEAL_TYPES, type DiaryEntry, type Food, type FoodCategory, type MealType } from '../nutrition-types';
import { buildEntryFromFood, useNutritionStore, type NewDiaryEntry } from '../providers/nutrition-provider';

type Filter = FoodCategory | 'recent' | 'mine';

const FILTERS: readonly { value: Filter; label: string }[] = [
  { value: 'recent', label: 'Recent' },
  { value: 'mine', label: 'My foods' },
  ...CATALOGUE_CATEGORIES.map((category) => ({ value: category, label: FOOD_CATEGORY_LABELS[category] })),
];

type FoodSheetProps = {
  date: string;
  initialMeal: MealType;
  /** Opens straight on an entry that is already in the diary, to change or remove it. */
  entry?: DiaryEntry;
  /** Opens straight on this food. */
  initialFood?: Food;
  /** Used instead of adding to the diary, e.g. by the meal plan. */
  onSave?: (entry: NewDiaryEntry) => void;
  onClose: () => void;
};

/** Find a food, choose how much, add it to a meal. Render it only while it is open. */
export function FoodSheet({ date, initialMeal, entry, initialFood, onSave, onClose }: FoodSheetProps) {
  const { colors } = useAppTheme();
  const router = useRouter();
  const store = useNutritionStore();
  const foundEntryFood = entry?.foodId ? store.findFood(entry.foodId) : undefined;
  const entryFood: Food | undefined = foundEntryFood ?? (entry ? {
    id: entry.foodId ?? entry.id,
    name: entry.foodName,
    category: 'snacks',
    source: entry.source === 'personal' ? 'personal' : 'catalogue',
    servings: [{
      id: entry.servingId ?? 'logged',
      label: entry.servingLabel,
      grams: null,
      nutrients: scaleNutrients(entry.nutrients, 1 / (entry.quantity || 1)),
    }],
  } : undefined);
  const [food, setFood] = useState<Food | null>(entryFood ?? initialFood ?? null);
  const [servingId, setServingId] = useState<string | null>(entry?.servingId ?? initialFood?.servings[0].id ?? null);
  const [quantity, setQuantity] = useState(entry?.quantity ?? 1);
  const [meal, setMeal] = useState<MealType>(initialMeal);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('recent');

  const chooseFood = (next: Food) => {
    setFood(next);
    setServingId(next.servings[0].id);
    setQuantity(1);
  };

  if (food) {
    const serving = food.servings.find((option) => option.id === servingId) ?? food.servings[0];
    const nutrients = roundNutrients(scaleNutrients(serving.nutrients, quantity));
    const save = () => {
      const next = buildEntryFromFood(food, serving.id, quantity, meal, date);
      if (onSave) onSave(next);
      else if (entry) store.updateEntry(entry.id, next);
      else store.addEntry(next);
      onClose();
    };

    return (
      <BottomSheet
        isOpen
        onClose={onClose}
        onBack={entry || initialFood ? undefined : () => setFood(null)}
        title={food.name}
        subtitle={food.alternateName ?? FOOD_CATEGORY_LABELS[food.category]}
        footer={
          <View style={styles.footer}>
            {entry ? (
              <AppButton
                label="Remove"
                variant="destructive"
                onPress={() => {
                  store.deleteEntry(entry.id);
                  onClose();
                }}
              />
            ) : null}
            <AppButton label={entry ? 'Save changes' : `Add to ${MEAL_TYPES.find((type) => type.value === meal)?.label ?? 'meal'}`} onPress={save} style={styles.flex} />
          </View>
        }
      >
        <View style={[styles.summary, { backgroundColor: colors.hero }]}>
          <View>
            <AppText isNumeric style={[styles.summaryValue, { color: colors.onHero }]}>
              {nutrients.calories}
            </AppText>
            <AppText variant="footnote" style={{ color: colors.onHeroMuted }}>
              kcal
            </AppText>
          </View>
          {MACROS.map((macro) => (
            <View key={macro.key} style={styles.summaryMacro}>
              <AppText variant="heading" isNumeric style={{ color: colors.onHero }}>
                {formatGrams(nutrients[macro.key])}
              </AppText>
              <AppText variant="caption" style={{ color: colors.onHeroMuted }}>
                {macro.label}
              </AppText>
            </View>
          ))}
        </View>

        <View style={styles.group}>
          {food.servings.map((option) => {
            const isSelected = option.id === serving.id;
            return (
              <Pressable
                key={option.id}
                onPress={() => setServingId(option.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                style={[
                  styles.serving,
                  { backgroundColor: isSelected ? colors.primarySoft : colors.surface, borderColor: isSelected ? colors.primary : colors.border },
                ]}
              >
                <AppText variant="bodyStrong" style={styles.flex}>
                  {option.label}
                </AppText>
                {option.grams && option.label !== `${option.grams} g` ? (
                  <AppText variant="footnote" tone="secondary" isNumeric>
                    {option.grams} g
                  </AppText>
                ) : null}
                <AppText variant="footnoteStrong" isNumeric>
                  {option.nutrients.calories} kcal
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.quantity}>
          <AppText variant="bodyStrong">How many?</AppText>
          <AppStepper label="servings" value={quantity} step={0.5} minimum={0.5} maximum={20} onChange={setQuantity} />
        </View>
        <AppSegmentedControl options={MEAL_TYPES} selectedValue={meal} onChange={setMeal} accessibilityLabel="Meal" />
        <AppTextButton
          label="Full nutrition details"
          tone="secondary"
          onPress={() => {
            onClose();
            router.push({ pathname: '/nutrition/food/[id]', params: { id: food.id } });
          }}
        />
      </BottomSheet>
    );
  }

  const text = query.trim().toLowerCase();
  const allFoods = [...store.personalFoods, ...FOOD_CATALOGUE];
  const results = text
    ? allFoods.filter((item) => `${item.name} ${item.alternateName ?? ''}`.toLowerCase().includes(text))
    : filter === 'recent'
      ? store.recentFoodIds.flatMap((id) => store.findFood(id) ?? [])
      : filter === 'mine'
        ? store.personalFoods
        : FOOD_CATALOGUE.filter((item) => item.category === filter);

  return (
    <BottomSheet isOpen isTall onClose={onClose} title="Add food">
      <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppIcon name="search" color={colors.textTertiary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Roti, karahi, chai…"
          placeholderTextColor={colors.textTertiary}
          accessibilityLabel="Search foods"
          autoCorrect={false}
          style={[TYPOGRAPHY.body, styles.searchInput, { color: colors.textPrimary }]}
        />
      </View>
      {text ? null : <AppChipRow options={FILTERS} selectedValue={filter} onChange={setFilter} accessibilityLabel="Food category" />}

      {results.length === 0 ? (
        <EmptyState icon="nutrition" title="Nothing here yet" message={text ? 'Try another spelling.' : 'Pick a category or search by name.'} />
      ) : (
        <View>
          {results.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => chooseFood(item)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.result, { borderBottomColor: colors.border, opacity: pressed ? 0.6 : 1 }]}
            >
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{item.name}</AppText>
                <AppText variant="footnote" tone="secondary">
                  {item.servings[0].label}
                  {item.alternateName ? `, ${item.alternateName}` : ''}
                </AppText>
              </View>
              <AppText variant="footnoteStrong" tone="secondary" isNumeric>
                {item.servings[0].nutrients.calories} kcal
              </AppText>
              <View style={[styles.addDot, { backgroundColor: colors.accentSoft }]}>
                <AppIcon name="add" size={18} color={colors.accent} />
              </View>
            </Pressable>
          ))}
        </View>
      )}
      <AppTextButton
        label="Can’t find it? Create your own food"
        onPress={() => {
          onClose();
          router.push('/nutrition/food-form');
        }}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footer: { flexDirection: 'row', gap: SPACING.sm },
  summary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: RADIUS.xl, padding: SPACING.xl - SPACING.xs },
  summaryValue: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 40, lineHeight: 44, letterSpacing: -1.2 },
  summaryMacro: { alignItems: 'center' },
  group: { gap: SPACING.sm },
  serving: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: TOUCH_TARGET.primary,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
  },
  quantity: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  search: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, borderRadius: RADIUS.lg, borderWidth: 1, paddingHorizontal: SPACING.lg },
  searchInput: { flex: 1, height: TOUCH_TARGET.primary, lineHeight: undefined },
  result: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.md, borderBottomWidth: StyleSheet.hairlineWidth },
  addDot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
