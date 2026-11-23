import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, ShieldCheck } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton, AppChoiceList, AppInput, AppSegmentedControl, AppText } from '@/components/ui';
import { AuthHeader } from '@/features/auth/components/AuthHeader';
import { useAppTheme } from '@/hooks/use-app-theme';
import { haptics } from '@/lib/haptics';
import { spacing } from '@/theme';

import { DateOfBirthField } from '../components/DateOfBirthField';
import { FormSection } from '../components/FormSection';
import {
  ACTIVITY_OPTIONS,
  GOAL_OPTIONS,
  profileSchema,
  SEX_OPTIONS,
  type ProfileData,
  type ProfileFormValues,
} from '../profile-schema';

const GUTTER = spacing['2xl'];

export function ProfileSetupScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues, unknown, ProfileData>({
    resolver: zodResolver(profileSchema),
    mode: 'onTouched',
    defaultValues: {
      dateOfBirth: '',
      sex: undefined,
      heightCm: '',
      weightKg: '',
      // Smart defaults: the most common answers, so most people only confirm.
      goal: 'lose',
      activityLevel: 'moderate',
    },
  });

  const submitProfile = handleSubmit(async (data: ProfileData) => {
    // TODO(profile): save to Supabase `profiles` and `nutrition_settings` (WBS 3.4.2, 3.5.1),
    // then show the calculated daily targets.
    void data;
    haptics.success();
    router.replace('/');
  }, haptics.error);
  const handleCompleteProfile = () => {
    void submitProfile();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: colors.background }]}
      // Padding on both platforms: Android runs edge-to-edge, so the window does not resize.
      behavior="padding"
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.sm, paddingBottom: spacing['2xl'] },
        ]}
      >
        <AuthHeader step="Profile" />

        <View style={styles.heading}>
          <AppText variant="4xl" weight="extrabold" style={styles.title} accessibilityRole="header">
            Make CalNet work for you.
          </AppText>
          <AppText color={colors.muted} style={styles.subtitle}>
            A few details help us set your daily targets. You can change them later.
          </AppText>
        </View>

        <FormSection
          number={1}
          title="About you"
          description="Used to calculate your daily calories."
        >
          <Controller
            control={control}
            name="dateOfBirth"
            render={({ field: { onChange, onBlur, value } }) => (
              <DateOfBirthField
                value={value}
                onChange={onChange}
                onBlur={onBlur}
                error={errors.dateOfBirth?.message}
              />
            )}
          />
          <View style={styles.fieldGroup}>
            <AppText variant="sm" weight="semibold">
              Sex
            </AppText>
            <Controller
              control={control}
              name="sex"
              render={({ field: { onChange, value } }) => (
                <AppSegmentedControl
                  options={SEX_OPTIONS}
                  value={value}
                  onChange={onChange}
                  accessibilityLabel="Sex"
                  error={errors.sex?.message}
                />
              )}
            />
          </View>
          <View style={styles.measurements}>
            <View style={styles.measurement}>
              <Controller
                control={control}
                name="heightCm"
                render={({ field: { ref, onChange, onBlur, value } }) => (
                  <AppInput
                    ref={ref}
                    label="Height"
                    unit="cm"
                    placeholder="170"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.heightCm?.message}
                    keyboardType="decimal-pad"
                    maxLength={5}
                  />
                )}
              />
            </View>
            <View style={styles.measurement}>
              <Controller
                control={control}
                name="weightKg"
                render={({ field: { ref, onChange, onBlur, value } }) => (
                  <AppInput
                    ref={ref}
                    label="Current weight"
                    unit="kg"
                    placeholder="70"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.weightKg?.message}
                    keyboardType="decimal-pad"
                    maxLength={5}
                  />
                )}
              />
            </View>
          </View>
        </FormSection>

        <FormSection
          number={2}
          title="Your main goal"
          description="Sets whether your target is below, at or above maintenance."
        >
          <Controller
            control={control}
            name="goal"
            render={({ field: { onChange, value } }) => (
              <AppSegmentedControl
                options={GOAL_OPTIONS}
                value={value}
                onChange={onChange}
                accessibilityLabel="Main goal"
              />
            )}
          />
        </FormSection>

        <FormSection
          number={3}
          title="Typical activity"
          description="Your usual week, not your best one."
        >
          <Controller
            control={control}
            name="activityLevel"
            render={({ field: { onChange, value } }) => (
              <AppChoiceList
                options={ACTIVITY_OPTIONS}
                value={value}
                onChange={onChange}
                accessibilityLabel="Typical activity"
              />
            )}
          />
        </FormSection>

        <View style={styles.privacy}>
          <ShieldCheck size={18} color={colors.muted} />
          <AppText variant="sm" color={colors.muted} style={styles.privacyText}>
            Your health details stay private, and you can update them anytime.
          </AppText>
        </View>
      </ScrollView>

      {/* Fitts's law: the primary action stays pinned in the thumb zone while the form scrolls. */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + spacing.md,
          },
        ]}
      >
        <AppButton
          title="Complete profile"
          trailingIcon={ArrowRight}
          loading={isSubmitting}
          onPress={handleCompleteProfile}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: GUTTER,
    // Proximity: sections sit further apart than the fields inside them (16).
    gap: spacing['2xl'],
  },
  footer: {
    paddingHorizontal: GUTTER,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  heading: {
    gap: spacing.sm,
  },
  title: {
    lineHeight: 42,
    letterSpacing: -0.8,
  },
  subtitle: {
    lineHeight: 24,
  },
  fieldGroup: {
    gap: spacing.sm,
  },
  measurements: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  measurement: {
    flex: 1,
  },
  privacy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  privacyText: {
    flex: 1,
  },
});
