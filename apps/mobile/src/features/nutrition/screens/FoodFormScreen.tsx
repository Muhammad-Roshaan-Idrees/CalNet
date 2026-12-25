import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppChipRow, AppIconButton, AppInput, AppText, AppTextButton, FormAlert, Reveal, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { createUuid } from '@/lib/uuid';
import { RADIUS, SPACING } from '@/theme';

import { roundNutrients, scaleNutrients } from '../lib/nutrient-math';
import { FOOD_CATEGORY_LABELS, type Food, type FoodCategory, type Serving } from '../nutrition-types';
import { useNutritionStore } from '../providers/nutrition-provider';

const CATEGORY_OPTIONS = (Object.keys(FOOD_CATEGORY_LABELS) as FoodCategory[]).map((value) => ({ value, label: FOOD_CATEGORY_LABELS[value] }));

type ExtraServing = { key: string; label: string; grams: string };

const toNumber = (text: string) => Number(text.replace(',', '.'));
const isNonNegative = (text: string) => text.trim() !== '' && Number.isFinite(toNumber(text)) && toNumber(text) >= 0;
const isStrictlyPositive = (text: string) => text.trim() !== '' && Number.isFinite(toNumber(text)) && toNumber(text) > 0;

/** Create or edit one of your own foods (FR 7–11). Only you can see them. */
export function FoodFormScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const store = useNutritionStore();
  const existing = id ? store.personalFoods.find((food) => food.id === id) : undefined;
  const base = existing?.servings[0];

  const [name, setName] = useState(existing?.name ?? '');
  const [category, setCategory] = useState<FoodCategory>(existing?.category ?? 'curries');
  const [servingLabel, setServingLabel] = useState(base?.label ?? '1 bowl');
  const [grams, setGrams] = useState(base?.grams ? String(base.grams) : '');
  const [calories, setCalories] = useState(base ? String(base.nutrients.calories) : '');
  const [protein, setProtein] = useState(base ? String(base.nutrients.proteinGrams) : '');
  const [carbs, setCarbs] = useState(base ? String(base.nutrients.carbsGrams) : '');
  const [fat, setFat] = useState(base ? String(base.nutrients.fatGrams) : '');
  const [extras, setExtras] = useState<ExtraServing[]>(
    existing?.servings.slice(1).map((serving) => ({ key: serving.id, label: serving.label, grams: String(serving.grams ?? '') })) ?? [],
  );
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    if (name.trim().length < 2) return setError('Give the food a name.');
    if (!isNonNegative(calories)) return setError('Enter the calories for one serving.');
    if (![protein, carbs, fat].every(isNonNegative)) return setError('Enter protein, carbs and fat. Use 0 if it has none.');
    if (grams.trim() !== '' && !isStrictlyPositive(grams)) {
      return setError('Serving weight must be greater than 0 g (or leave it empty).');
    }
    if (extras.length > 0 && !isStrictlyPositive(grams)) {
      return setError('Add a weight greater than 0 g for the first serving so other sizes can be worked out.');
    }
    if (extras.some((extra) => !extra.label.trim() || !isStrictlyPositive(extra.grams))) {
      return setError('Every extra serving needs a name and a weight greater than 0 g.');
    }

    const nutrients = { calories: toNumber(calories), proteinGrams: toNumber(protein), carbsGrams: toNumber(carbs), fatGrams: toNumber(fat) };
    const foodId = existing?.id ?? createUuid();
    const baseGrams = grams.trim() ? toNumber(grams) : null;
    const divisor = baseGrams && baseGrams > 0 ? baseGrams : 1;
    const servings: Serving[] = [
      { id: `${foodId}-serving-0`, label: servingLabel.trim() || '1 serving', grams: baseGrams, nutrients },
      ...extras.map((extra, index) => ({
        id: `${foodId}-serving-${index + 1}`,
        label: extra.label.trim(),
        grams: toNumber(extra.grams),
        nutrients: roundNutrients(scaleNutrients(nutrients, toNumber(extra.grams) / divisor)),
      })),
    ];
    const food: Food = { id: foodId, name: name.trim(), category, source: 'personal', servings };
    store.savePersonalFood(food);
    router.back();
  };

  return (
    <Screen hasNativeHeader footer={<AppButton label={existing ? 'Save changes' : 'Save food'} onPress={save} />}>
      {error ? <FormAlert message={error} /> : null}

      <Reveal order={0} style={styles.group}>
        <AppInput label="Name" value={name} onChangeText={setName} placeholder="Ammi’s daal mash" autoCapitalize="sentences" />
        <AppText variant="footnoteStrong" tone="secondary">
          Category
        </AppText>
        <AppChipRow options={CATEGORY_OPTIONS} selectedValue={category} onChange={setCategory} accessibilityLabel="Category" />
      </Reveal>

      <Reveal order={1} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="heading">One serving</AppText>
        <View style={styles.row}>
          <View style={styles.wide}>
            <AppInput label="Serving" value={servingLabel} onChangeText={setServingLabel} placeholder="1 bowl" />
          </View>
          <View style={styles.flex}>
            <AppInput label="Weight" unit="g" value={grams} onChangeText={setGrams} keyboardType="decimal-pad" placeholder="Optional" />
          </View>
        </View>
        <AppInput label="Calories" unit="kcal" value={calories} onChangeText={setCalories} keyboardType="decimal-pad" />
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppInput label="Protein" unit="g" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" />
          </View>
          <View style={styles.flex}>
            <AppInput label="Carbs" unit="g" value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" />
          </View>
          <View style={styles.flex}>
            <AppInput label="Fat" unit="g" value={fat} onChangeText={setFat} keyboardType="decimal-pad" />
          </View>
        </View>
        <AppText variant="footnote" tone="tertiary">
          Check the packet or recipe. Values you don’t know show as “not available”, never as zero.
        </AppText>
      </Reveal>

      <Reveal order={2} style={styles.group}>
        <AppText variant="heading">Other sizes</AppText>
        {extras.map((extra, index) => (
          <View key={extra.key} style={styles.extra}>
            <View style={styles.wide}>
              <AppInput
                label={`Size ${index + 2}`}
                value={extra.label}
                placeholder="1 plate"
                onChangeText={(label) => setExtras((current) => current.map((item) => (item.key === extra.key ? { ...item, label } : item)))}
              />
            </View>
            <View style={styles.flex}>
              <AppInput
                label="Weight"
                unit="g"
                value={extra.grams}
                keyboardType="decimal-pad"
                onChangeText={(value) => setExtras((current) => current.map((item) => (item.key === extra.key ? { ...item, grams: value } : item)))}
              />
            </View>
            <AppIconButton icon="delete" accessibilityLabel={`Remove size ${index + 2}`} onPress={() => setExtras((current) => current.filter((item) => item.key !== extra.key))} />
          </View>
        ))}
        <AppTextButton label="Add another size" onPress={() => setExtras((current) => [...current, { key: createUuid(), label: '', grams: '' }])} />
      </Reveal>

      {existing ? (
        <AppTextButton
          label="Delete this food"
          tone="danger"
          onPress={() => {
            store.deletePersonalFood(existing.id);
            router.back();
          }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wide: { flex: 1.6 },
  group: { gap: SPACING.md },
  card: { gap: SPACING.md, padding: SPACING.lg, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', gap: SPACING.sm },
  extra: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACING.sm },
});