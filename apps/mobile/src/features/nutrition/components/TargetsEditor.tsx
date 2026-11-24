import { StyleSheet, View } from 'react-native';

import { AppCard, AppStepper, AppText, AppTextButton } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { SPACING } from '@/theme';

import type { NutritionTargets } from '../nutrition-types';

type TargetsEditorProps = {
  targets: NutritionTargets;
  suggestedTargets: NutritionTargets;
  onChange: (targets: NutritionTargets) => void;
};

const MACRO_ROWS = [
  { key: 'proteinGrams', label: 'Protein', colorKey: 'protein', caloriesPerGram: 4 },
  { key: 'carbsGrams', label: 'Carbs', colorKey: 'carbs', caloriesPerGram: 4 },
  { key: 'fatGrams', label: 'Fat', colorKey: 'fat', caloriesPerGram: 9 },
] as const;

/** WBS 3.5.1.4–3.5.1.6: shows the suggested targets and lets the customer adjust them. */
export function TargetsEditor({ targets, suggestedTargets, onChange }: TargetsEditorProps) {
  const { colors } = useAppTheme();
  const isSuggested =
    targets.calories === suggestedTargets.calories &&
    targets.proteinGrams === suggestedTargets.proteinGrams &&
    targets.carbsGrams === suggestedTargets.carbsGrams &&
    targets.fatGrams === suggestedTargets.fatGrams;
  const macroCalories = targets.proteinGrams * 4 + targets.carbsGrams * 4 + targets.fatGrams * 9;
  const calorieGap = targets.calories - macroCalories;

  return (
    <View style={styles.container}>
      <AppCard tone="brand" style={styles.caloriesCard}>
        <AppText variant="overline" style={{ color: colors.onPrimary, opacity: 0.8 }}>
          Daily calories
        </AppText>
        <AppText variant="display" isNumeric style={{ color: colors.onPrimary }}>
          {targets.calories.toLocaleString()}
        </AppText>
        <AppText variant="footnote" style={{ color: colors.onPrimary, opacity: 0.85 }}>
          {isSuggested ? 'Suggested for your goal' : `Suggested: ${suggestedTargets.calories.toLocaleString()} kcal`}
        </AppText>
      </AppCard>

      <AppCard style={styles.rows}>
        <TargetRow label="Calories" unit="kcal" dotColor={colors.progress}>
          <AppStepper
            label="Daily calories"
            value={targets.calories}
            step={50}
            minimum={1000}
            maximum={5000}
            onChange={(calories) => onChange({ ...targets, calories })}
          />
        </TargetRow>
        {MACRO_ROWS.map((macro) => (
          <TargetRow
            key={macro.key}
            label={macro.label}
            unit={`g · ${Math.round(((targets[macro.key] * macro.caloriesPerGram) / targets.calories) * 100)}%`}
            dotColor={colors[macro.colorKey]}
          >
            <AppStepper
              label={`Daily ${macro.label.toLowerCase()} in grams`}
              value={targets[macro.key]}
              step={5}
              minimum={0}
              maximum={500}
              onChange={(grams) => onChange({ ...targets, [macro.key]: grams })}
            />
          </TargetRow>
        ))}
      </AppCard>

      {Math.abs(calorieGap) > 100 ? (
        <AppText variant="footnote" tone="secondary">
          Your macros add up to {macroCalories.toLocaleString()} kcal, {Math.abs(calorieGap)} kcal{' '}
          {calorieGap > 0 ? 'under' : 'over'} your calorie target.
        </AppText>
      ) : null}
      {!isSuggested ? (
        <View style={styles.reset}>
          <AppTextButton label="Reset to suggested" onPress={() => onChange(suggestedTargets)} />
        </View>
      ) : null}
    </View>
  );
}

function TargetRow({
  label,
  unit,
  dotColor,
  children,
}: {
  label: string;
  unit: string;
  dotColor: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <View style={styles.rowLabel}>
        <AppText variant="bodyStrong">{label}</AppText>
        <AppText variant="caption" tone="secondary">
          {unit}
        </AppText>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: SPACING.lg },
  caloriesCard: { gap: SPACING.xs, alignItems: 'flex-start', paddingVertical: SPACING.xl },
  rows: { gap: SPACING.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  dot: { width: 10, height: 10, borderRadius: 5 },
  rowLabel: { flex: 1 },
  reset: { alignItems: 'flex-start' },
});
