import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import type { WeightGoal } from '@/features/profile/profile-types';
import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY, RADIUS, SPACING } from '@/theme';

import { MACROS } from '../lib/nutrient-math';
import type { NutritionPlan } from '../lib/nutrition-targets';

const KCAL_PER_GRAM = { proteinGrams: 4, carbsGrams: 4, fatGrams: 9 } as const;

const GOAL_LABEL: Record<WeightGoal, string> = {
  lose: 'Goal: lose weight',
  maintain: 'Goal: maintain',
  gain: 'Goal: gain weight',
};

type PlanSummaryProps = {
  plan: NutritionPlan;
  goal: WeightGoal;
  /** When the targets shown are hand-set rather than recommended. */
  isCustom?: boolean;
};

/**
 * The daily plan at a glance: calories, the three macros, and how the number was reached
 * (rest → activity → goal), so a new user understands it without having to choose it.
 */
export function PlanSummary({ plan, goal, isCustom = false }: PlanSummaryProps) {
  const { colors } = useAppTheme();
  const { targets } = plan;
  const goalAdjustment = targets.calories - plan.maintenanceKcal;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.hero}>
        <AppText variant="overline" tone="tertiary">
          {isCustom ? 'Your custom target' : 'Recommended for you'}
        </AppText>
        <View style={styles.heroRow}>
          <AppText style={[styles.heroValue, { color: colors.textPrimary }]} isNumeric>
            {targets.calories.toLocaleString()}
          </AppText>
          <AppText variant="callout" tone="secondary">
            kcal a day
          </AppText>
        </View>
      </View>

      <View style={styles.macros}>
        {MACROS.map((macro) => {
          const grams = targets[macro.key];
          const share = targets.calories > 0 ? Math.round(((grams * KCAL_PER_GRAM[macro.key]) / targets.calories) * 100) : 0;
          return (
            <View key={macro.key} style={[styles.macro, { backgroundColor: colors.surfaceMuted }]}>
              <View style={[styles.macroDot, { backgroundColor: colors[macro.colorKey] }]} />
              <AppText variant="caption" tone="secondary">
                {macro.label}
              </AppText>
              <AppText variant="heading" isNumeric>
                {Math.round(grams)} g
              </AppText>
              <AppText variant="caption" tone="tertiary" isNumeric>
                {share}% of kcal
              </AppText>
            </View>
          );
        })}
      </View>

      <View style={[styles.breakdown, { borderTopColor: colors.border }]}>
        <BreakdownRow label="Energy at rest" value={`${plan.bmrKcal.toLocaleString()} kcal`} />
        <BreakdownRow label="With your activity" value={`${plan.maintenanceKcal.toLocaleString()} kcal`} />
        <BreakdownRow
          label={GOAL_LABEL[goal]}
          value={goal === 'maintain' && Math.abs(goalAdjustment) <= 10 ? '±0 kcal' : goalAdjustment === 0 ? '±0 kcal' : `${goalAdjustment > 0 ? '+' : '−'}${Math.abs(goalAdjustment).toLocaleString()} kcal`}
          isEmphasized
        />
      </View>
    </View>
  );
}

function BreakdownRow({ label, value, isEmphasized = false }: { label: string; value: string; isEmphasized?: boolean }) {
  return (
    <View style={styles.breakdownRow}>
      <AppText variant="footnote" tone="secondary">
        {label}
      </AppText>
      <AppText variant={isEmphasized ? 'footnoteStrong' : 'footnote'} tone={isEmphasized ? 'primary' : 'secondary'} isNumeric>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth, padding: SPACING.lg, gap: SPACING.lg },
  hero: { gap: SPACING.xs },
  heroRow: { flexDirection: 'row', alignItems: 'baseline', gap: SPACING.sm },
  heroValue: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 44, lineHeight: 50, letterSpacing: -1.2 },
  macros: { flexDirection: 'row', gap: SPACING.sm },
  macro: { flex: 1, borderRadius: RADIUS.lg, padding: SPACING.md, gap: 2 },
  macroDot: { width: 8, height: 8, borderRadius: 4, marginBottom: SPACING.xs },
  breakdown: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: SPACING.md, gap: SPACING.sm },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
