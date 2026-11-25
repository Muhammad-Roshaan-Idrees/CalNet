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
  Reveal,
  Screen,
} from '@/components/ui';
import { toAuthError } from '@/features/auth/lib/auth-errors';
import { useSession } from '@/features/auth/providers/session-provider';
import { PlanSummary } from '@/features/nutrition/components/PlanSummary';
import { calculatePlan } from '@/features/nutrition/lib/nutrition-targets';
import { getFieldErrors, hasErrors } from '@/lib/validation';
import { RemoteError } from '@/lib/supabase/remote-error';
import { SPACING } from '@/theme';

import { DateOfBirthPicker } from '../components/DateOfBirthPicker';
import { defaultBirthDate, isAllowedAge, toIsoDate, type DateParts } from '../lib/date-of-birth';
import { bodySchema, parseDecimal } from '../profile-schema';
import {
  ACTIVITY_LEVEL_OPTIONS,
  GOAL_OPTIONS,
  SEX_OPTIONS,
  type ActivityLevel,
  type BiologicalSex,
  type UserProfile,
  type WeightGoal,
} from '../profile-types';

const STEPS = ['about', 'body', 'lifestyle', 'plan'] as const;
type SetupStep = (typeof STEPS)[number];

const STEP_COPY: Record<SetupStep, { title: string; subtitle: string }> = {
  about: { title: 'About you', subtitle: 'Your age and sex change how much energy your body uses.' },
  body: { title: 'Height and weight', subtitle: 'Used to work out your daily needs. Only you can see them.' },
  lifestyle: { title: 'Your week and goal', subtitle: 'Pick what fits a normal week, not your best one.' },
  plan: { title: 'Your daily plan', subtitle: 'Worked out from your details. No guessing needed.' },
};

/**
 * Profile setup after sign-up: one topic per step, then a recommended plan. A new user
 * never has to choose calorie or macro numbers; they can fine-tune them later in Profile.
 */
export function ProfileSetupScreen() {
  const { account, completeProfile, signOut } = useSession();
  const weightRef = useRef<TextInputInstance>(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [sex, setSex] = useState<BiologicalSex | undefined>(undefined);
  const [birthDate, setBirthDate] = useState<DateParts>(() => defaultBirthDate());
  const [body, setBody] = useState({ heightCm: '', weightKg: '' });
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('light');
  const [goal, setGoal] = useState<WeightGoal>('maintain');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [isSaving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const step = STEPS[stepIndex];
  const firstName = account?.fullName.split(' ')[0];

  const profile = useMemo<UserProfile | null>(() => {
    if (!sex || !body.heightCm || !body.weightKg) return null;
    return {
      sex,
      dateOfBirth: toIsoDate(birthDate),
      heightCm: parseDecimal(body.heightCm),
      weightKg: parseDecimal(body.weightKg),
      activityLevel,
      goal,
    };
  }, [sex, birthDate, body, activityLevel, goal]);

  const plan = useMemo(() => (profile ? calculatePlan(profile) : null), [profile]);

  const handleContinue = async () => {
    if (step === 'about') {
      const stepErrors = {
        sex: sex ? undefined : 'Choose one. It changes how we calculate your energy needs.',
        birthDate: isAllowedAge(birthDate) ? undefined : 'CalNet is for people aged 13 and over.',
      };
      setErrors(stepErrors);
      if (stepErrors.sex || stepErrors.birthDate) return;
    }
    if (step === 'body') {
      const stepErrors = getFieldErrors(bodySchema, body);
      setErrors(stepErrors);
      if (hasErrors(stepErrors)) return;
    }
    if (step === 'plan') {
      if (!profile) return;
      setSaving(true);
      setSaveError(null);
      try {
        // Saved on the phone at once; it reaches the server now, or when back online.
        await completeProfile(profile);
      } catch (error) {
        setSaveError(error instanceof RemoteError ? error.message : toAuthError(error).message);
        setSaving(false);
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
        <AppButton label={step === 'plan' ? 'Start my plan' : 'Continue'} onPress={handleContinue} isLoading={isSaving} />
      }
    >
      <View style={styles.topBar}>
        {stepIndex > 0 ? (
          <AppIconButton icon="back" accessibilityLabel="Previous step" onPress={() => setStepIndex((current) => current - 1)} />
        ) : (
          <AppTextButton label="Sign out" tone="secondary" onPress={() => void signOut()} />
        )}
        <AppText variant="footnote" tone="secondary" isNumeric>
          Step {stepIndex + 1} of {STEPS.length}
        </AppText>
      </View>
      <ProgressBar progress={progress} accessibilityLabel="Setup progress" />

      {/* Keyed by step so each step plays its entrance. */}
      <View key={step} style={styles.stepBody}>
        <Reveal order={0} style={styles.heading}>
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
        </Reveal>

        {step === 'about' ? (
          <Reveal order={1} style={styles.section}>
            <View style={styles.field}>
              <AppText variant="footnoteStrong" tone="secondary">
                Sex
              </AppText>
              <AppSegmentedControl
                options={SEX_OPTIONS}
                selectedValue={sex}
                onChange={(value) => {
                  setSex(value);
                  setErrors((current) => ({ ...current, sex: undefined }));
                }}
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
              <DateOfBirthPicker value={birthDate} onChange={setBirthDate} />
            </View>
          </Reveal>
        ) : null}

        {step === 'body' ? (
          <Reveal order={1} style={styles.section}>
            <AppInput
              label="Height"
              unit="cm"
              value={body.heightCm}
              onChangeText={(text) => setBody((current) => ({ ...current, heightCm: text }))}
              errorMessage={errors.heightCm}
              placeholder="165"
              keyboardType="decimal-pad"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => weightRef.current?.focus()}
              autoFocus
            />
            <AppInput
              ref={weightRef}
              label="Weight"
              unit="kg"
              value={body.weightKg}
              onChangeText={(text) => setBody((current) => ({ ...current, weightKg: text }))}
              errorMessage={errors.weightKg}
              placeholder="68"
              keyboardType="decimal-pad"
              returnKeyType="done"
              onSubmitEditing={handleContinue}
            />
          </Reveal>
        ) : null}

        {step === 'lifestyle' ? (
          <Reveal order={1} style={styles.section}>
            <View style={styles.field}>
              <AppText variant="footnoteStrong" tone="secondary">
                Goal
              </AppText>
              <AppSegmentedControl options={GOAL_OPTIONS} selectedValue={goal} onChange={setGoal} accessibilityLabel="Goal" />
            </View>
            <View style={styles.field}>
              <AppText variant="footnoteStrong" tone="secondary">
                Activity level
              </AppText>
              <AppChoiceList
                options={ACTIVITY_LEVEL_OPTIONS}
                selectedValue={activityLevel}
                onChange={setActivityLevel}
                accessibilityLabel="Activity level"
              />
            </View>
          </Reveal>
        ) : null}

        {step === 'plan' && plan && profile ? (
          <Reveal order={1} style={styles.section}>
            {saveError ? <FormAlert message={saveError} /> : null}
            <PlanSummary plan={plan} goal={profile.goal} />
            <AppText variant="footnote" tone="tertiary">
              Based on the Mifflin–St Jeor equation. You can fine-tune your targets any time in Profile → Body & goals.
            </AppText>
          </Reveal>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginBottom: -SPACING.md },
  stepBody: { gap: SPACING.xl },
  heading: { gap: SPACING.sm },
  section: { gap: SPACING.xl },
  field: { gap: SPACING.sm },
});
