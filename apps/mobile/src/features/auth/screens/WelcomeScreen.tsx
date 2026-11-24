import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BrandWordmark } from '@/components/brand/BrandWordmark';
import { AppButton, AppCard, AppIcon, AppText, ProgressBar, ProgressRing, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

/**
 * First screen for signed-out users. One message, one preview of the real product,
 * two choices (Hick's law), both in the thumb zone (Fitts's law).
 */
export function WelcomeScreen() {
  const router = useRouter();

  return (
    <Screen
      footer={
        <>
          <AppButton label="Create account" onPress={() => router.push('/sign-up')} />
          <AppButton label="I already have an account" variant="secondary" onPress={() => router.push('/sign-in')} />
        </>
      }
    >
      <BrandWordmark />
      <View style={styles.hero}>
        <AppText variant="display" accessibilityRole="header">
          Eat well.{'\n'}Train smart.
        </AppText>
        <AppText variant="body" tone="secondary">
          Log desi meals in seconds, hit your daily targets and follow a workout plan that fits your week.
        </AppText>
      </View>
      <ProductPreview />
    </Screen>
  );
}

/** A static slice of the Today screen, so people see the product rather than a stock photo. */
function ProductPreview() {
  const { colors } = useAppTheme();
  return (
    <View style={styles.previewStack} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <AppCard style={styles.previewCard}>
        <View style={styles.previewRow}>
          <ProgressRing progress={0.62} size={92} strokeWidth={9} accessibilityLabel="">
            <AppText variant="heading" isNumeric>
              1,024
            </AppText>
            <AppText variant="caption" tone="secondary">
              kcal
            </AppText>
          </ProgressRing>
          <View style={styles.previewMacros}>
            {[
              { label: 'Protein', value: 0.7, color: colors.protein },
              { label: 'Carbs', value: 0.55, color: colors.carbs },
              { label: 'Fat', value: 0.4, color: colors.fat },
            ].map((macro) => (
              <View key={macro.label} style={styles.previewMacro}>
                <AppText variant="caption" tone="secondary">
                  {macro.label}
                </AppText>
                <ProgressBar progress={macro.value} color={macro.color} />
              </View>
            ))}
          </View>
        </View>
      </AppCard>
      <AppCard style={styles.previewCard}>
        <View style={styles.previewMeal}>
          <View style={[styles.previewIcon, { backgroundColor: colors.primarySoft }]}>
            <AppIcon name="nutrition" color={colors.onPrimarySoft} />
          </View>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">Chicken karahi</AppText>
            <AppText variant="footnote" tone="secondary">
              1 plate · Lunch
            </AppText>
          </View>
          <AppText variant="callout" tone="secondary" isNumeric>
            480 kcal
          </AppText>
        </View>
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { gap: SPACING.md, marginTop: SPACING.lg },
  previewStack: { gap: SPACING.md, marginTop: SPACING.sm },
  previewCard: { borderRadius: RADIUS.xl },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xl },
  previewMacros: { flex: 1, gap: SPACING.md },
  previewMacro: { gap: SPACING.xs },
  previewMeal: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  previewIcon: { width: 40, height: 40, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
