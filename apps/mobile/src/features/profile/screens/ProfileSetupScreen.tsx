import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import {
  AppButton,
  AppChoiceList,
  AppIconButton,
  AppInput,
  AppSegmentedControl,
  AppText,
  AppTextButton,
  FormAlert,
  ProgressBar,
  Screen,
} from '@/components/ui';
import { toAuthError } from '@/features/auth/lib/auth-errors';
import { useSession } from '@/features/auth/providers/session-provider';
import { TargetsEditor } from '@/features/nutrition/components/TargetsEditor';
import { calculateBmr, calculateMaintenanceCalories, calculateSuggestedTargets } from '@/features/nutrition/lib/nutrition-targets';
import type { NutritionTargets } from '@/features/nutrition/nutrition-types';
import { getFieldErrors, hasErrors } from '@/lib/validation';
import { SPACING } from '@/theme';

import { aboutYouSchema, bodySchema, toIsoDate } from '../profile-schema';
import {
  ACTIVITY_LEVEL_OPTIONS,
  GOAL_OPTIONS,
  SEX_OPTIONS,
  type ActivityLevel,
  type BiologicalSex,
  type UserProfile,
  type WeightGoal,
} from '../profile-types';

const STEPS = ['about', 'body', 'lifestyle', 'targets'] as const;
type SetupStep = (typeof STEPS)[number];

const STEP_COPY: Record<SetupStep, { title: string; subtitle: string }> = {
  about: { title: 'A bit about you', subtitle: 'Age and sex change how much energy your body uses at rest.' },
  body: { title: 'Height and weight', subtitle: 'Used to work out your daily calories. Only you can see them.' },
  lifestyle: { title: 'Your week and your goal', subtitle: 'Pick what fits a normal week, not your best one.' },
  targets: { title: 'Your daily targets', subtitle: 'Worked out from your details. Adjust them now or any time later.' },
};

type SetupFormValues = {
  sex: BiologicalSex | undefined;
  birthDay: string;
  birthMonth: string;
  birthYear: string;
  heightCm: string;
  weightKg: string;
  activityLevel: ActivityLevel;
  goal: WeightGoal;
};

/**
 * WBS 3.4.2 onboarding + 3.5.1 targets. One topic per step (Miller's law), a progress bar that
 * starts partly filled because the account step is already done (goal gradient), smart defaults.
 */
export function ProfileSetupScreen() {
  const { account, completeProfile, signOut } = useSession();
  const monthRef = useRef<TextInputInstance>(null);
  const yearRef = useRef<TextInputInstance>(null);
  const weightRef = useRef<TextInputInstance>(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [values, setValues] = useState<SetupFormValues>({
    sex: undefined,
    birthDay: '',
    birthMonth: '',
    birthYear: '',
    heightCm: '',
    weightKg: '',
    activityLevel: 'light',
    goal: 'maintain',
  });
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [adjustedTargets, setAdjustedTargets] = useState<NutritionTargets | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const step = STEPS[stepIndex];
  const firstName = account?.fullName.split(' ')[0];

  const profile = useMemo<UserProfile | null>(() => {
    const dateOfBirth = toIsoDate(values.birthYear, values.birthMonth, values.birthDay);
    if (!values.sex || !dateOfBirth || !values.heightCm || !values.weightKg) return null;
    return {
      sex: values.sex,
      dateOfBirth,
      heightCm: Number(values.heightCm.replace(',', '.')),
      weightKg: Number(values.weightKg.replace(',', '.')),
      activityLevel: values.activityLevel,
      goal: values.goal,
    };
  }, [values]);

  const suggestedTargets = useMemo(() => (profile ? calculateSuggestedTargets(profile) : null), [profile]);
  const targets = adjustedTargets ?? suggestedTargets;

  const updateField = <Field extends keyof SetupFormValues>(field: Field, value: SetupFormValues[Field]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    if (field === 'activityLevel' || field === 'goal' || field === 'weightKg') setAdjustedTargets(null);
  };

  const handleContinue = async () => {
    if (step === 'about') {
      const stepErrors = getFieldErrors(aboutYouSchema, values);
      setErrors(stepErrors);
      if (hasErrors(stepErrors)) return;
    }
    if (step === 'body') {
      const stepErrors = getFieldErrors(bodySchema, values);
      setErrors(stepErrors);
      if (hasErrors(stepErrors)) return;
    }
    if (step === 'targets') {
      if (!profile || !targets) return;
      setIsSaving(true);
      setSaveError(null);
      try {
        await completeProfile(profile, targets);
      } catch (error) {
        const authError = toAuthError(error);
        setSaveError(
          authError.code === 'offline' ? 'You’re offline. Connect to save your details.' : 'We couldn’t save your details. Please try again.',
        );
        setIsSaving(false);
      }
      return;
    }
    setStepIndex((current) => current + 1);
  };

  // Account creation counts as the first completed step (endowed progress).
  const progress = (stepIndex + 2) / (STEPS.length + 1);

  return (
    <Screen
      footer={
        <AppButton
          label={step === 'targets' ? 'Start tracking' : 'Continue'}
          onPress={handleContinue}
          isLoading={isSaving}
        />
      }
    >
      <View style={styles.topBar}>
        {stepIndex > 0 ? (
          <AppIconButton icon="back" accessibilityLabel="Previous step" onPress={() => setStepIndex((current) => current - 1)} />
        ) : (
          <AppTextButton label="Sign out" tone="secondary" onPress={signOut} />
        )}
        <AppText variant="footnote" tone="secondary" isNumeric>
          Step {stepIndex + 1} of {STEPS.length}
        </AppText>
      </View>
      <ProgressBar progress={progress} accessibilityLabel="Setup progress" />

      <View style={styles.heading}>
        {step === 'about' && firstName ? (
          <AppText variant="footnoteStrong" tone="brand">
            Welcome, {firstName}
          </AppText>
        ) : null}
        <AppText variant="largeTitle" accessibilityRole="header">
          {STEP_COPY[step].title}
        </AppText>
        <AppText variant="body" tone="secondary">
          {STEP_COPY[step].subtitle}
        </AppText>
      </View>

      {step === 'about' ? (
        <View style={styles.section}>
          <View style={styles.field}>
            <AppText variant="footnoteStrong" tone="secondary">
              Sex
            </AppText>
            <AppSegmentedControl
              options={SEX_OPTIONS}
              selectedValue={values.sex}
              onChange={(sex) => updateField('sex', sex)}
              accessibilityLabel="Sex"
            />
            {errors.sex ? (
              <AppText variant="footnote" tone="danger">
                {errors.sex}
              </AppText>
            ) : null}
          </View>
          <View style={styles.field}>
            <AppText variant="footnoteStrong" tone="secondary">
              Date of birth
            </AppText>
            <View style={styles.dateRow}>
              <View style={styles.dateDay}>
                <AppInput
                  label="Day"
                  value={values.birthDay}
                  onChangeText={(text) => {
                    updateField('birthDay', text.replace(/\D/g, ''));
                    if (text.length === 2) monthRef.current?.focus();
                  }}
                  placeholder="DD"
                  keyboardType="number-pad"
                  maxLength={2}
                  autoComplete="birthdate-day"
                />
              </View>
              <View style={styles.dateDay}>
                <AppInput
                  ref={monthRef}
                  label="Month"
                  value={values.birthMonth}
                  onChangeText={(text) => {
                    updateField('birthMonth', text.replace(/\D/g, ''));
                    if (text.length === 2) yearRef.current?.focus();
                  }}
                  placeholder="MM"
                  keyboardType="number-pad"
                  maxLength={2}
                  autoComplete="birthdate-month"
                />
              </View>
              <View style={styles.dateYear}>
                <AppInput
                  ref={yearRef}
                  label="Year"
                  value={values.birthYear}
                  onChangeText={(text) => updateField('birthYear', text.replace(/\D/g, ''))}
                  placeholder="YYYY"
                  keyboardType="number-pad"
                  maxLength={4}
                  autoComplete="birthdate-year"
                />
              </View>
            </View>
            {errors.birthDay || errors.birthMonth || errors.birthYear ? (
              <AppText variant="footnote" tone="danger" accessibilityLiveRegion="polite">
                {errors.birthDay ?? errors.birthMonth ?? errors.birthYear}
              </AppText>
            ) : null}
          </View>
        </View>
      ) : null}

      {step === 'body' ? (
        <View style={styles.section}>
          <AppInput
            label="Height"
            unit="cm"
            value={values.heightCm}
            onChangeText={(text) => updateField('heightCm', text)}
            errorMessage={errors.heightCm}
            placeholder="165"
            keyboardType="decimal-pad"
            returnKeyType="next"
            onSubmitEditing={() => weightRef.current?.focus()}
            autoFocus
          />
          <AppInput
            ref={weightRef}
            label="Weight"
            unit="kg"
            value={values.weightKg}
            onChangeText={(text) => updateField('weightKg', text)}
            errorMessage={errors.weightKg}
            placeholder="68"
            keyboardType="decimal-pad"
          />
        </View>
      ) : null}

      {step === 'lifestyle' ? (
        <View style={styles.section}>
          <View style={styles.field}>
            <AppText variant="footnoteStrong" tone="secondary">
              Goal
            </AppText>
            <AppSegmentedControl
              options={GOAL_OPTIONS}
              selectedValue={values.goal}
              onChange={(goal) => updateField('goal', goal)}
              accessibilityLabel="Goal"
            />
          </View>
          <View style={styles.field}>
            <AppText variant="footnoteStrong" tone="secondary">
              Activity level
            </AppText>
            <AppChoiceList
              options={ACTIVITY_LEVEL_OPTIONS}
              selectedValue={values.activityLevel}
              onChange={(activityLevel) => updateField('activityLevel', activityLevel)}
              accessibilityLabel="Activity level"
            />
          </View>
        </View>
      ) : null}

      {step === 'targets' && profile && targets && suggestedTargets ? (
        <View style={styles.section}>
          {saveError ? <FormAlert message={saveError} /> : null}
          <TargetsEditor targets={targets} suggestedTargets={suggestedTargets} onChange={setAdjustedTargets} />
          <AppText variant="footnote" tone="secondary">
            Your body uses about {Math.round(calculateBmr(profile)).toLocaleString()} kcal a day at rest and about{' '}
            {Math.round(calculateMaintenanceCalories(profile)).toLocaleString()} kcal with your activity (Mifflin–St Jeor).
          </AppText>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginBottom: -SPACING.md },
  heading: { gap: SPACING.sm },
  section: { gap: SPACING.xl },
  field: { gap: SPACING.sm },
  dateRow: { flexDirection: 'row', gap: SPACING.md },
  dateDay: { flex: 1 },
  dateYear: { flex: 1.6 },
});
