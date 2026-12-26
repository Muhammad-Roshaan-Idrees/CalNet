import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppInput, AppText, MonoLabel, ProgressBar, Screen, type IconName } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

import {
  LIMITATIONS,
  PROTOTYPE_FITNESS_PROFILE,
  SESSION_LENGTHS,
  TRAINING_GOALS,
  TRAINING_LEVELS,
  type FitnessProfile,
} from '../data/prototype-data';
import { EQUIPMENT_LABELS, type Equipment } from '../fitness-types';
import { generateStarterPlans } from '../lib/generate-starter-plans';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

const STEPS = ['Goal', 'Experience', 'Time', 'Equipment', 'Limitations', 'Review'] as const;
const DAY_OPTIONS = [2, 3, 4, 5, 6] as const;
const EQUIPMENT_OPTIONS = Object.keys(EQUIPMENT_LABELS) as Equipment[];

/** Six short questions that shape the weekly plan. Answering again rebuilds it. */
export function QuestionnaireScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { fitnessProfile, saveFitnessProfile, savePlan } = useFitnessPrototype();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<FitnessProfile>(fitnessProfile ?? { ...PROTOTYPE_FITNESS_PROFILE, limitations: [], equipment: [] });
  const update = (changes: Partial<FitnessProfile>) => setAnswers((current) => ({ ...current, ...changes }));
  const isLast = step === STEPS.length - 1;

  const next = () => {
    if (!isLast) return setStep(step + 1);
    const saved = { ...answers, notes: answers.notes.trim() };
    saveFitnessProfile(saved);
    for (const plan of generateStarterPlans(saved)) savePlan(plan);
    router.back();
  };

  return (
    <Screen
      hasNativeHeader
      footer={
        <View style={styles.footer}>
          {step > 0 ? <AppButton label="Back" variant="secondary" onPress={() => setStep(step - 1)} style={styles.back} /> : null}
          <AppButton label={isLast ? 'Build my plan' : 'Continue'} icon={isLast ? 'sparkles' : undefined} onPress={next} style={styles.flex} />
        </View>
      }
    >
      <View style={styles.progress}>
        <View style={styles.progressText}>
          <MonoLabel color={colors.accent}>{`Step ${step + 1} of ${STEPS.length}`}</MonoLabel>
          <MonoLabel>{STEPS[step]}</MonoLabel>
        </View>
        <ProgressBar progress={(step + 1) / STEPS.length} height={6} accessibilityLabel="Questionnaire progress" />
      </View>

      {step === 0 ? (
        <Question title="What’s your main goal?" hint="We weight the plan towards it.">
          {TRAINING_GOALS.map((goal) => (
            <Option
              key={goal.value}
              icon={goal.icon}
              title={goal.label}
              subtitle={goal.description}
              isSelected={answers.goal === goal.value}
              onPress={() => update({ goal: goal.value })}
            />
          ))}
        </Question>
      ) : null}

      {step === 1 ? (
        <Question title="How much have you trained?" hint="Sets, weights and rest start from here.">
          {TRAINING_LEVELS.map((level) => (
            <Option
              key={level.value}
              title={level.label}
              subtitle={level.description}
              isSelected={answers.level === level.value}
              onPress={() => update({ level: level.value })}
            />
          ))}
        </Question>
      ) : null}

      {step === 2 ? (
        <Question title="How much time do you have?" hint="Pick what you can keep up most weeks.">
          <MonoLabel>Days a week</MonoLabel>
          <View style={styles.pills}>
            {DAY_OPTIONS.map((days) => (
              <Pill key={days} label={String(days)} isSelected={answers.daysPerWeek === days} onPress={() => update({ daysPerWeek: days })} />
            ))}
          </View>
          <MonoLabel>Minutes a session</MonoLabel>
          <View style={styles.pills}>
            {SESSION_LENGTHS.map((minutes) => (
              <Pill key={minutes} label={`${minutes}`} isSelected={answers.sessionMinutes === minutes} onPress={() => update({ sessionMinutes: minutes })} />
            ))}
          </View>
        </Question>
      ) : null}

      {step === 3 ? (
        <Question title="What can you use?" hint="Choose all that apply. Leave empty for bodyweight only.">
          {EQUIPMENT_OPTIONS.map((item) => {
            const isSelected = answers.equipment.includes(item);
            return (
              <Option
                key={item}
                title={EQUIPMENT_LABELS[item]}
                isSelected={isSelected}
                isMulti
                onPress={() =>
                  update({
                    equipment:
                      item === 'none'
                        ? ['none']
                        : isSelected
                          ? answers.equipment.filter((value) => value !== item)
                          : [...answers.equipment.filter((value) => value !== 'none'), item],
                  })
                }
              />
            );
          })}
        </Question>
      ) : null}

      {step === 4 ? (
        <Question title="Anything we should go easy on?" hint="We swap exercises that load these areas.">
          {LIMITATIONS.map((item) => {
            const isSelected = answers.limitations.includes(item.value);
            return (
              <Option
                key={item.value}
                title={item.label}
                isSelected={isSelected}
                isMulti
                onPress={() =>
                  update({ limitations: isSelected ? answers.limitations.filter((value) => value !== item.value) : [...answers.limitations, item.value] })
                }
              />
            );
          })}
          <AppInput
            label="Anything else (optional)"
            value={answers.notes}
            onChangeText={(notes) => update({ notes })}
            placeholder="e.g. recovering from a sprained ankle"
            autoCapitalize="sentences"
            maxLength={200}
          />
          <AppText variant="caption" tone="tertiary">
            CalNet is not medical advice. If something hurts, stop and talk to a doctor.
          </AppText>
        </Question>
      ) : null}

      {step === 5 ? (
        <Question title="Your week will look like this" hint="You can change any plan afterwards.">
          <View style={[styles.review, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ReviewRow label="Goal" value={TRAINING_GOALS.find((goal) => goal.value === answers.goal)?.label ?? ''} onEdit={() => setStep(0)} />
            <ReviewRow label="Level" value={TRAINING_LEVELS.find((level) => level.value === answers.level)?.label ?? ''} onEdit={() => setStep(1)} />
            <ReviewRow label="Time" value={`${answers.daysPerWeek} days · ${answers.sessionMinutes} min`} onEdit={() => setStep(2)} />
            <ReviewRow
              label="Equipment"
              value={answers.equipment.length ? answers.equipment.map((item) => EQUIPMENT_LABELS[item]).join(', ') : 'Bodyweight only'}
              onEdit={() => setStep(3)}
            />
            <ReviewRow
              label="Go easy on"
              value={answers.limitations.length ? answers.limitations.map((item) => LIMITATIONS.find((option) => option.value === item)?.label).join(', ') : 'Nothing'}
              onEdit={() => setStep(4)}
            />
          </View>
          <View style={[styles.preview, { backgroundColor: colors.primarySoft }]}>
            <AppIcon name="calendar" size={18} color={colors.onPrimarySoft} />
            <AppText variant="footnote" style={[styles.flex, { color: colors.onPrimarySoft }]}>
              {answers.daysPerWeek} workouts of about {answers.sessionMinutes} minutes, with rest days between hard sessions.
            </AppText>
          </View>
        </Question>
      ) : null}
    </Screen>
  );
}

function Question({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <View style={styles.question}>
      <View style={styles.questionText}>
        <AppText variant="title" accessibilityRole="header">
          {title}
        </AppText>
        <AppText variant="callout" tone="secondary">
          {hint}
        </AppText>
      </View>
      {children}
    </View>
  );
}

type OptionProps = { icon?: IconName; title: string; subtitle?: string; isSelected: boolean; isMulti?: boolean; onPress: () => void };

function Option({ icon, title, subtitle, isSelected, isMulti = false, onPress }: OptionProps) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={isMulti ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: isSelected }}
      style={({ pressed }) => [
        styles.option,
        { backgroundColor: isSelected ? colors.primarySoft : colors.surface, borderColor: isSelected ? colors.primary : colors.border, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      {icon ? (
        <View style={[styles.optionIcon, { backgroundColor: isSelected ? colors.primary : colors.surfaceMuted }]}>
          <AppIcon name={icon} size={20} color={isSelected ? colors.onPrimary : colors.textSecondary} />
        </View>
      ) : null}
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{title}</AppText>
        {subtitle ? (
          <AppText variant="footnote" tone="secondary">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <View
        style={[
          isMulti ? styles.box : styles.radio,
          { borderColor: isSelected ? colors.primary : colors.borderStrong, backgroundColor: isSelected ? colors.primary : 'transparent' },
        ]}
      >
        {isSelected ? <AppIcon name="check" size={14} color={colors.onPrimary} /> : null}
      </View>
    </Pressable>
  );
}

function Pill({ label, isSelected, onPress }: { label: string; isSelected: boolean; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      style={[styles.pill, { backgroundColor: isSelected ? colors.primary : colors.surface, borderColor: isSelected ? colors.primary : colors.border }]}
    >
      <AppText variant="heading" isNumeric style={{ color: isSelected ? colors.onPrimary : colors.textPrimary }}>
        {label}
      </AppText>
    </Pressable>
  );
}

function ReviewRow({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable onPress={onEdit} accessibilityRole="button" accessibilityHint="Change this answer" style={[styles.reviewRow, { borderBottomColor: colors.border }]}>
      <View style={styles.flex}>
        <MonoLabel>{label}</MonoLabel>
        <AppText variant="bodyStrong">{value}</AppText>
      </View>
      <AppIcon name="edit" size={16} color={colors.textTertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footer: { flexDirection: 'row', gap: SPACING.sm },
  back: { minWidth: 110 },
  progress: { gap: SPACING.sm },
  progressText: { flexDirection: 'row', justifyContent: 'space-between' },
  question: { gap: SPACING.md },
  questionText: { gap: SPACING.xs, marginBottom: SPACING.xs },
  option: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: 64, padding: SPACING.md, borderRadius: RADIUS.lg, borderWidth: 1.5 },
  optionIcon: { width: 40, height: 40, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  pills: { flexDirection: 'row', gap: SPACING.sm },
  pill: { flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', borderRadius: RADIUS.lg, borderWidth: 1.5 },
  review: { borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: SPACING.lg },
  reviewRow: { flexDirection: 'row', alignItems: 'center', minHeight: 60, borderBottomWidth: StyleSheet.hairlineWidth },
  preview: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, padding: SPACING.md, borderRadius: RADIUS.lg },
});
