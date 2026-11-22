import { ScrollView, StyleSheet, View } from 'react-native';
import { AppButton, AppCard, AppInput, AppText } from '@/components/ui';
import { spacing } from '@/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useOnboarding } from '@/features/onboarding/onboarding-context';

// Temporary first screen behind the animated splash (SplashOverlay in _layout.tsx).
// Replaced by the onboarding / sign-in flow next.
export default function ComponentPreview() {
  const { colors } = useAppTheme();
  const { reset: resetOnboarding } = useOnboarding();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      <AppText variant="3xl" weight="bold">
        CalNet
      </AppText>

      <AppText variant="md" color={colors.muted}>
        Your fitness and nutrition companion.
      </AppText>

      <AppCard>
        <AppText variant="xl" weight="bold">
          Welcome!
        </AppText>

        <AppText color={colors.muted}>
          Build healthier habits with CalNet.
        </AppText>
      </AppCard>

      <View style={styles.section}>
        <AppText variant="lg" weight="semibold">
          Input
        </AppText>
        <AppInput
          label="Email address"
          placeholder="Enter your email"
          keyboardType="email-address"
        />
      </View>

      <View style={styles.section}>
        <AppText variant="lg" weight="semibold">
          Buttons
        </AppText>

        <AppButton title="Primary Button" onPress={() => {}} />

        <AppButton
          title="Secondary Button"
          variant="secondary"
          onPress={() => {}}
        />

        <AppButton
          title="Outline Button"
          variant="outline"
          onPress={() => {}}
        />
      </View>

      {__DEV__ && (
        <AppButton title="Reset onboarding (dev)" variant="outline" onPress={resetOnboarding} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: spacing.xl,
    paddingTop: 60,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.md,
  },
});
