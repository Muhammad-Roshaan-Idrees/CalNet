import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton, AppChipRow, AppIcon, AppInput, AppStepper, AppText, BottomSheet } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { addDaysToKey, getTodayKey } from '@/lib/dates';
import { RADIUS, SPACING } from '@/theme';

import { ACTIVITY_KINDS, type ActivityKind, type ActivityRecord } from '../data/prototype-data';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

const DAY_OPTIONS = [
  { value: '0', label: 'Today' },
  { value: '-1', label: 'Yesterday' },
  { value: '-2', label: '2 days ago' },
  { value: '-3', label: '3 days ago' },
] as const;

type ActivitySheetProps = {
  weightKg: number;
  /** Opens on an activity already logged, to change or delete it. */
  activity?: ActivityRecord;
  onClose: () => void;
};

/** Log a walk, run, ride, swim or anything else (FR 65–70). Render it only while it is open. */
export function ActivitySheet({ weightKg, activity, onClose }: ActivitySheetProps) {
  const { colors } = useAppTheme();
  const { saveActivity, deleteActivity } = useFitnessPrototype();
  const today = getTodayKey();
  const [kind, setKind] = useState<ActivityKind>(activity?.kind ?? 'walk');
  const [name, setName] = useState(activity?.name ?? '');
  const [minutes, setMinutes] = useState(activity?.minutes ?? 30);
  const [distanceKm, setDistanceKm] = useState(activity?.distanceKm ?? 3);
  const initialOffset = activity ? DAY_OPTIONS.find((option) => addDaysToKey(today, Number(option.value)) === activity.date)?.value ?? '0' : '0';
  const [dayOffset, setDayOffset] = useState<string>(initialOffset);
  const option = ACTIVITY_KINDS.find((item) => item.value === kind) ?? ACTIVITY_KINDS[0];

  const save = () => {
    saveActivity(
      {
        kind,
        name: kind === 'other' ? name.trim() || 'Activity' : undefined,
        minutes,
        distanceKm: option.hasDistance ? distanceKm : null,
        date: activity && !DAY_OPTIONS.some((item) => item.value === dayOffset) ? activity.date : addDaysToKey(today, Number(dayOffset)),
      },
      weightKg,
      activity?.id,
    );
    onClose();
  };

  return (
    <BottomSheet
      isOpen
      onClose={onClose}
      title={activity ? 'Edit activity' : 'Log activity'}
      footer={
        <View style={styles.footer}>
          {activity ? (
            <AppButton
              label="Delete"
              variant="destructive"
              onPress={() => {
                deleteActivity(activity.id);
                onClose();
              }}
            />
          ) : null}
          <AppButton label={activity ? 'Save changes' : 'Add activity'} onPress={save} style={styles.flex} />
        </View>
      }
    >
      <View style={styles.kinds}>
        {ACTIVITY_KINDS.map((item) => {
          const isSelected = item.value === kind;
          return (
            <Pressable
              key={item.value}
              onPress={() => setKind(item.value)}
              accessibilityRole="radio"
              accessibilityLabel={item.label}
              accessibilityState={{ checked: isSelected }}
              style={[styles.kind, { backgroundColor: isSelected ? colors.hero : colors.surfaceMuted }]}
            >
              <AppIcon name={item.icon} size={26} color={isSelected ? colors.heroAccent : colors.textSecondary} />
              <AppText variant="caption" style={{ color: isSelected ? colors.onHero : colors.textSecondary }}>
                {item.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {kind === 'other' ? <AppInput label="What was it?" value={name} onChangeText={setName} placeholder="Cricket, badminton, yoga…" /> : null}
      <View style={styles.row}>
        <AppText variant="bodyStrong">Minutes</AppText>
        <AppStepper label="minutes" value={minutes} step={5} minimum={5} maximum={300} onChange={setMinutes} />
      </View>
      {option.hasDistance ? (
        <View style={styles.row}>
          <AppText variant="bodyStrong">Distance</AppText>
          <AppStepper label="kilometres" value={distanceKm} step={0.5} minimum={0} maximum={200} formatValue={(value) => `${value} km`} onChange={setDistanceKm} />
        </View>
      ) : null}
      <AppChipRow options={DAY_OPTIONS} selectedValue={dayOffset} onChange={setDayOffset} accessibilityLabel="When" />
      <AppText variant="callout" tone="secondary" isNumeric>
        About {Math.round((option.metValue * weightKg * minutes) / 60)} kcal burned
      </AppText>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footer: { flexDirection: 'row', gap: SPACING.sm },
  kinds: { flexDirection: 'row', gap: SPACING.xs },
  kind: { flex: 1, alignItems: 'center', gap: SPACING.xs, paddingVertical: SPACING.md, borderRadius: RADIUS.lg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
