import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton, AppChipRow, AppIcon, AppIconButton, AppText, BottomSheet, EmptyState, FormAlert, MonthCalendar, Reveal, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { formatDayLabel, getTodayKey } from '@/lib/dates';
import { RADIUS, SPACING } from '@/theme';

import { formatClock, START_TIMES } from '../data/prototype-data';
import { estimatePlanMinutes } from '../lib/workout-math';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

const TIME_OPTIONS = START_TIMES.map((minutes) => ({ value: String(minutes), label: formatClock(minutes) }));

/** Put plans on dates and see what's coming up (FR 55–57). */
export function ScheduleScreen() {
  const { colors } = useAppTheme();
  const { plans, schedule, scheduleWorkout, unscheduleWorkout, openWorkout } = useFitnessPrototype();
  const today = getTodayKey();
  const [date, setDate] = useState(today);
  const [isAdding, setAdding] = useState(false);
  const scheduledDates = new Set(schedule.map((workout) => workout.date));
  const dayWorkouts = schedule.filter((workout) => workout.date === date).sort((first, second) => first.startMinutes - second.startMinutes);

  return (
    <>
      <Screen hasNativeHeader footer={<AppButton label={`Schedule for ${formatDayLabel(date).toLowerCase()}`} icon="add" onPress={() => setAdding(true)} />}>
        <Reveal order={0} style={[styles.calendar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <MonthCalendar selected={date} onSelect={setDate} markedDates={scheduledDates} />
        </Reveal>
        <Reveal order={1} style={styles.group}>
          <AppText variant="heading">{formatDayLabel(date)}</AppText>
          {dayWorkouts.length === 0 ? (
            <EmptyState icon="calendar" title="Rest day" message="Nothing is planned. Add a workout, or enjoy the rest." />
          ) : (
            dayWorkouts.map((workout) => {
              const plan = plans.find((item) => item.id === workout.planId);
              if (!plan) return null;
              return (
                <View key={workout.id} style={[styles.workout, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={[styles.time, { backgroundColor: colors.hero }]}>
                    <AppText variant="footnoteStrong" align="center" style={{ color: colors.onHero }}>
                      {formatClock(workout.startMinutes)}
                    </AppText>
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong">{plan.name}</AppText>
                    <AppText variant="footnote" tone="secondary" isNumeric>
                      {plan.exercises.length} exercises, {estimatePlanMinutes(plan)} min
                    </AppText>
                  </View>
                  {date === today ? <AppIconButton icon="play" variant="tonal" accessibilityLabel={`Start ${plan.name}`} onPress={() => openWorkout(plan)} /> : null}
                  <AppIconButton icon="delete" accessibilityLabel={`Remove ${plan.name} from this day`} onPress={() => unscheduleWorkout(workout.id)} />
                </View>
              );
            })
          )}
        </Reveal>
      </Screen>
      {isAdding ? <AddWorkoutSheet date={date} onClose={() => setAdding(false)} onSave={scheduleWorkout} /> : null}
    </>
  );
}

type AddWorkoutSheetProps = {
  date: string;
  onClose: () => void;
  onSave: (workout: { planId: string; date: string; startMinutes: number }) => void;
};

function AddWorkoutSheet({ date, onClose, onSave }: AddWorkoutSheetProps) {
  const { colors } = useAppTheme();
  const { plans, schedule } = useFitnessPrototype();
  const [planId, setPlanId] = useState(plans[0]?.id ?? '');
  const [start, setStart] = useState(TIME_OPTIONS[3].value);
  const plan = plans.find((item) => item.id === planId);
  const startMinutes = Number(start);
  const end = startMinutes + (plan ? estimatePlanMinutes(plan) : 0);
  // FR-57: warn when this would overlap another workout on the same day.
  const clash = schedule.find((workout) => {
    if (workout.date !== date) return false;
    const other = plans.find((item) => item.id === workout.planId);
    const otherEnd = workout.startMinutes + (other ? estimatePlanMinutes(other) : 0);
    return startMinutes < otherEnd && workout.startMinutes < end;
  });
  const clashName = clash ? plans.find((item) => item.id === clash.planId)?.name : null;

  return (
    <BottomSheet
      isOpen
      onClose={onClose}
      title="Schedule a workout"
      subtitle={formatDayLabel(date)}
      footer={
        <AppButton
          label={clash ? 'Schedule anyway' : 'Schedule'}
          isDisabled={!plan}
          onPress={() => {
            onSave({ planId, date, startMinutes });
            onClose();
          }}
        />
      }
    >
      {plans.map((item) => {
        const isSelected = item.id === planId;
        return (
          <Pressable
            key={item.id}
            onPress={() => setPlanId(item.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            style={[styles.option, { backgroundColor: isSelected ? colors.primarySoft : colors.surface, borderColor: isSelected ? colors.primary : colors.border }]}
          >
            <AppIcon name="exercise" color={isSelected ? colors.primary : colors.textTertiary} />
            <AppText variant="bodyStrong" style={styles.flex}>
              {item.name}
            </AppText>
            <AppText variant="footnote" tone="secondary" isNumeric>
              {estimatePlanMinutes(item)} min
            </AppText>
          </Pressable>
        );
      })}
      <AppText variant="footnoteStrong" tone="secondary">
        Start time
      </AppText>
      <AppChipRow options={TIME_OPTIONS} selectedValue={start} onChange={setStart} accessibilityLabel="Start time" />
      {clash ? <FormAlert tone="info" message={`This overlaps ${clashName ?? 'another workout'} at ${formatClock(clash.startMinutes)}.`} /> : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  calendar: { padding: SPACING.md, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  group: { gap: SPACING.md },
  workout: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  time: { width: 76, paddingVertical: SPACING.sm, borderRadius: RADIUS.lg },
  option: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: 56, paddingHorizontal: SPACING.lg, borderRadius: RADIUS.lg, borderWidth: 1.5 },
});
