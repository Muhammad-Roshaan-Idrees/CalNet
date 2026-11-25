import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppChoiceList, AppInput, AppSegmentedControl, AppText, FormAlert, Reveal, Screen } from '@/components/ui';
import { useSession } from '@/features/auth/providers/session-provider';
import { PlanSummary } from '@/features/nutrition/components/PlanSummary';
import { TargetsEditor } from '@/features/nutrition/components/TargetsEditor';
import { calculatePlan } from '@/features/nutrition/lib/nutrition-targets';
import type { NutritionTargets } from '@/features/nutrition/nutrition-types';
import { usePreferences } from '@/features/preferences/providers/preferences-provider';
import { describeCommit } from '@/features/sync/lib/describe-commit';
import { RemoteError } from '@/lib/supabase/remote-error';
import { cmToFeetInches, feetInchesToCm, kgToLb, lbToKg } from '@/lib/units';
import { SPACING } from '@/theme';

import { parseDecimal } from '../profile-schema';
import { ACTIVITY_LEVEL_OPTIONS, GOAL_OPTIONS, type ActivityLevel, type TargetsSource, type WeightGoal } from '../profile-types';

const TARGET_MODES: readonly { value: TargetsSource; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'custom', label: 'Custom' },
];

type Message = { tone: 'success' | 'info' | 'error'; text: string };

/**
 * Height, weight, activity and goal, with the daily plan recalculated live. Targets stay
 * recommended unless the user switches to Custom. Every new weight or height is kept in
 * the measurement history; past entries are never changed (FR-UA-01.9).
 */
export function BodyGoalsScreen() {
  const { account, updateAccount } = useSession();
  const { preferences } = usePreferences();
  const isImperial = preferences.units === 'imperial';
  const profile = account?.profile;

  const initialFeet = profile ? cmToFeetInches(profile.heightCm) : { feet: 0, inches: 0 };
  const [heightCm, setHeightCm] = useState(profile ? String(Math.round(profile.heightCm)) : '');
  const [feet, setFeet] = useState(String(initialFeet.feet));
  const [inches, setInches] = useState(String(initialFeet.inches));
  const [weight, setWeight] = useState(
    profile ? String(isImperial ? Math.round(kgToLb(profile.weightKg)) : Math.round(profile.weightKg * 10) / 10) : '',
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile?.activityLevel ?? 'light');
  const [goal, setGoal] = useState<WeightGoal>(profile?.goal ?? 'maintain');
  const [mode, setMode] = useState<TargetsSource>(account?.targetsSource ?? 'recommended');
  const [customTargets, setCustomTargets] = useState<NutritionTargets | null>(account?.targets ?? null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [isSaving, setSaving] = useState(false);

  const parsed = useMemo(() => {
    const cm = isImperial ? feetInchesToCm(Number(feet) || 0, Number(inches) || 0) : parseDecimal(heightCm);
    const kg = isImperial ? lbToKg(parseDecimal(weight)) : parseDecimal(weight);
    return { cm: Math.round(cm * 10) / 10, kg: Math.round(kg * 10) / 10 };
  }, [isImperial, feet, inches, heightCm, weight]);

  const isValid = parsed.cm >= 100 && parsed.cm <= 250 && parsed.kg >= 30 && parsed.kg <= 300;
  const plan = useMemo(
    () => (profile && isValid ? calculatePlan({ ...profile, heightCm: parsed.cm, weightKg: parsed.kg, activityLevel, goal }) : null),
    [profile, isValid, parsed, activityLevel, goal],
  );

  if (!account || !profile) return null;

  const save = async () => {
    if (!isValid) {
      setError(isImperial ? 'Enter a height of 3′3″–8′2″ and a weight of 66–660 lb.' : 'Enter a height of 100–250 cm and a weight of 30–300 kg.');
      return;
    }
    setError(null);
    setMessage(null);
    setSaving(true);
    const heightChanged = Math.abs(parsed.cm - profile.heightCm) >= 0.5;
    const weightChanged = Math.abs(parsed.kg - profile.weightKg) >= 0.05;
    try {
      const commit = await updateAccount({
        profile: {
          activityLevel,
          goal,
          ...(heightChanged ? { heightCm: parsed.cm } : {}),
          ...(weightChanged ? { weightKg: parsed.kg } : {}),
        },
        targetsSource: mode,
        ...(mode === 'custom' && customTargets ? { targets: customTargets } : {}),
      });
      setMessage(describeCommit(commit));
    } catch (caught) {
      setMessage({ tone: 'error', text: caught instanceof RemoteError ? caught.message : 'Your changes couldn’t be saved.' });
    } finally {
      setSaving(false);
    }
  };

  const shownPlan = plan && mode === 'custom' && customTargets ? { ...plan, targets: customTargets } : plan;

  return (
    <Screen hasNativeHeader footer={<AppButton label="Save changes" onPress={save} isLoading={isSaving} />}>
      <Reveal order={0} style={styles.group}>
        {message ? <FormAlert tone={message.tone} message={message.text} /> : null}
        {error ? <FormAlert message={error} /> : null}
        {isImperial ? (
          <View style={styles.row}>
            <View style={styles.flex}>
              <AppInput label="Height" unit="ft" value={feet} onChangeText={setFeet} keyboardType="number-pad" />
            </View>
            <View style={styles.flex}>
              <AppInput label=" " unit="in" value={inches} onChangeText={setInches} keyboardType="number-pad" />
            </View>
          </View>
        ) : (
          <AppInput label="Height" unit="cm" value={heightCm} onChangeText={setHeightCm} keyboardType="decimal-pad" />
        )}
        <AppInput
          label="Weight"
          unit={isImperial ? 'lb' : 'kg'}
          value={weight}
          onChangeText={setWeight}
          keyboardType="decimal-pad"
          helperText="A new weight is added to your history; past entries stay as they were."
        />
      </Reveal>

      <Reveal order={1} style={styles.group}>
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
          <AppChoiceList options={ACTIVITY_LEVEL_OPTIONS} selectedValue={activityLevel} onChange={setActivityLevel} accessibilityLabel="Activity level" />
        </View>
      </Reveal>

      <Reveal order={2} style={styles.group}>
        <View style={styles.field}>
          <AppText variant="footnoteStrong" tone="secondary">
            Daily targets
          </AppText>
          <AppSegmentedControl
            options={TARGET_MODES}
            selectedValue={mode}
            onChange={(next) => {
              setMode(next);
              if (next === 'custom' && !customTargets && plan) setCustomTargets(plan.targets);
            }}
            accessibilityLabel="Daily targets"
          />
        </View>
        {shownPlan ? <PlanSummary plan={shownPlan} goal={goal} isCustom={mode === 'custom'} /> : null}
        {mode === 'custom' && plan && customTargets ? (
          <TargetsEditor targets={customTargets} suggestedTargets={plan.targets} onChange={setCustomTargets} />
        ) : (
          <AppText variant="footnote" tone="tertiary">
            Recommended targets update automatically when your weight, activity or goal changes.
          </AppText>
        )}
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: SPACING.lg },
  field: { gap: SPACING.sm },
  row: { flexDirection: 'row', gap: SPACING.md },
  flex: { flex: 1 },
});
