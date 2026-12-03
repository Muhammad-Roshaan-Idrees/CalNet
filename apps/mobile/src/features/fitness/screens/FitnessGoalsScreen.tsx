import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppInput, AppStepper, AppText, AppTextButton, BottomSheet, EmptyState, FormAlert, MonthCalendar, ProgressBar, Reveal, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { formatDayLabel, fromDateKey, getTodayKey } from '@/lib/dates';
import { createId } from '@/lib/mock-network';
import { RADIUS, SPACING } from '@/theme';

import { GOAL_KINDS, type FitnessGoal, type GoalKind } from '../data/prototype-data';

import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

/** A sensible starting target for each kind of goal. */
const DEFAULT_TARGETS: Record<GoalKind, number> = { weight: 60, workouts: 4, distance: 20, lift: 30 };

/** Several goals at once, each with its own target and optional date (FR 72–77). */
export function FitnessGoalsScreen() {
  const { colors } = useAppTheme();
  const { goals } = useFitnessPrototype();
  const [editing, setEditing] = useState<FitnessGoal | 'new' | null>(null);
  const active = goals.filter((goal) => goal.status === 'active');
  const paused = goals.filter((goal) => goal.status === 'paused');

  return (
    <>
      <Screen hasNativeHeader footer={<AppButton label="New goal" icon="add" onPress={() => setEditing('new')} />}>
        {goals.length === 0 ? (
          <EmptyState icon="target" title="No goals yet" message="Set one: a weight to reach, workouts a week, a distance or a lift." />
        ) : null}
        {[
          { label: 'Active', items: active },
          { label: 'Paused', items: paused },
        ].map((group, index) =>
          group.items.length > 0 ? (
            <Reveal key={group.label} order={index} style={styles.group}>
              <AppText variant="overline" tone="tertiary">
                {group.label}
              </AppText>
              {group.items.map((goal) => {
                const kind = GOAL_KINDS.find((item) => item.value === goal.kind) ?? GOAL_KINDS[0];
                const progress = goal.target === goal.start ? 1 : (goal.current - goal.start) / (goal.target - goal.start);
                const isPaused = goal.status === 'paused';
                return (
                  <Pressable
                    key={goal.id}
                    onPress={() => setEditing(goal)}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.7 : isPaused ? 0.75 : 1 }]}
                  >
                    <View style={styles.cardTop}>
                      <View style={[styles.icon, { backgroundColor: isPaused ? colors.surfaceMuted : colors.accentSoft }]}>
                        <AppIcon name={kind.icon} color={isPaused ? colors.textTertiary : colors.accent} />
                      </View>
                      <View style={styles.flex}>
                        <AppText variant="bodyStrong">{goal.title}</AppText>
                        <AppText variant="footnote" tone="secondary">
                          {goal.targetDate ? `By ${fromDateKey(goal.targetDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : 'No deadline'}
                        </AppText>
                      </View>
                      <AppText variant="heading" isNumeric tone={isPaused ? 'tertiary' : 'primary'}>
                        {Math.round(Math.min(Math.max(progress, 0), 1) * 100)}%
                      </AppText>
                    </View>
                    <ProgressBar progress={progress} color={isPaused ? colors.borderStrong : colors.accent} height={8} accessibilityLabel={`${goal.title} progress`} />
                    <AppText variant="footnote" tone="tertiary" isNumeric>
                      {goal.current} of {goal.target} {kind.unit}
                    </AppText>
                  </Pressable>
                );
              })}
            </Reveal>
          ) : null,
        )}
      </Screen>
      {editing ? <GoalSheet goal={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} /> : null}
    </>
  );
}

function GoalSheet({ goal, onClose }: { goal?: FitnessGoal; onClose: () => void }) {
  const { colors } = useAppTheme();
  const { saveGoal, deleteGoal } = useFitnessPrototype();
  const [kind, setKind] = useState<GoalKind>(goal?.kind ?? 'workouts');
  const [title, setTitle] = useState(goal?.title ?? '');
  const [target, setTarget] = useState(goal?.target ?? 4);
  const [targetDate, setTargetDate] = useState<string | null>(goal?.targetDate ?? null);
  const [isPickingDate, setPickingDate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const kindOption = GOAL_KINDS.find((item) => item.value === kind) ?? GOAL_KINDS[0];

  const save = (changes: Partial<FitnessGoal> = {}) => {
    if (title.trim().length < 2) return setError('Give the goal a short name.');
    saveGoal({
      id: goal?.id ?? createId('goal'),
      kind,
      title: title.trim(),
      start: goal?.start ?? 0,
      current: goal?.current ?? 0,
      target,
      targetDate,
      status: goal?.status ?? 'active',
      ...changes,
    });
    onClose();
  };

  if (isPickingDate) {
    return (
      <BottomSheet isOpen onClose={onClose} onBack={() => setPickingDate(false)} title="Target date">
        <MonthCalendar
          selected={targetDate ?? getTodayKey()}
          earliest={getTodayKey()}
          onSelect={(day) => {
            setTargetDate(day);
            setPickingDate(false);
          }}
        />
      </BottomSheet>
    );
  }

  return (
    <BottomSheet
      isOpen
      onClose={onClose}
      title={goal ? 'Edit goal' : 'New goal'}
      footer={<AppButton label={goal ? 'Save changes' : 'Create goal'} onPress={() => save()} />}
    >
      {error ? <FormAlert message={error} /> : null}
      {goal ? null : (
        <View style={styles.kinds}>
          {GOAL_KINDS.map((item) => {
            const isSelected = item.value === kind;
            return (
              <Pressable
                key={item.value}
                onPress={() => {
                  setKind(item.value);
                  setTarget(DEFAULT_TARGETS[item.value]);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                style={[styles.kind, { backgroundColor: isSelected ? colors.hero : colors.surfaceMuted }]}
              >
                <AppIcon name={item.icon} color={isSelected ? colors.heroAccent : colors.textSecondary} />
                <AppText variant="footnoteStrong" style={{ color: isSelected ? colors.onHero : colors.textSecondary }}>
                  {item.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      )}
      <AppInput label="Name" value={title} onChangeText={setTitle} placeholder="Train 4 times a week" autoCapitalize="sentences" />
      <View style={styles.row}>
        <AppText variant="bodyStrong">Target</AppText>
        <AppStepper
          label="target"
          value={target}
          step={kind === 'workouts' ? 1 : 0.5}
          minimum={kind === 'workouts' ? 1 : 0.5}
          maximum={1000}
          formatValue={(value) => `${value} ${kindOption.unit}`}
          onChange={setTarget}
        />
      </View>
      <Pressable
        onPress={() => setPickingDate(true)}
        accessibilityRole="button"
        style={[styles.dateRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <AppIcon name="calendar" color={colors.textSecondary} />
        <AppText variant="body" style={styles.flex}>
          {targetDate ? `By ${formatDayLabel(targetDate)}` : 'Add a target date (optional)'}
        </AppText>
        {targetDate ? <AppTextButton label="Clear" tone="secondary" onPress={() => setTargetDate(null)} /> : <AppIcon name="chevronRight" size={18} color={colors.textTertiary} />}
      </Pressable>
      {goal ? (
        <View style={styles.actions}>
          <AppButton
            label={goal.status === 'paused' ? 'Resume' : 'Pause'}
            icon={goal.status === 'paused' ? 'play' : 'pause'}
            variant="secondary"
            onPress={() => save({ status: goal.status === 'paused' ? 'active' : 'paused' })}
            style={styles.flex}
          />
          <AppButton
            label="Cancel goal"
            variant="destructive"
            onPress={() => {
              deleteGoal(goal.id);
              onClose();
            }}
            style={styles.flex}
          />
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: SPACING.sm },
  card: { gap: SPACING.md, padding: SPACING.lg, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  icon: { width: 44, height: 44, borderRadius: RADIUS.lg, alignItems: 'center', justifyContent: 'center' },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  kind: { width: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, padding: SPACING.md, borderRadius: RADIUS.lg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: 56, paddingHorizontal: SPACING.lg, borderRadius: RADIUS.lg, borderWidth: 1 },
  actions: { flexDirection: 'row', gap: SPACING.sm },
});
