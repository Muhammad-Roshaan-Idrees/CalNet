import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppStepper, AppText, BottomSheet } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

import { ACTIVITY_KINDS, type ActivityKind } from '../data/prototype-data';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

/** Log a walk, run, ride or swim. Render it only while it is open. */
export function ActivitySheet({ weightKg, onClose }: { weightKg: number; onClose: () => void }) {
  const { colors } = useAppTheme();
  const { addActivity } = useFitnessPrototype();
  const [kind, setKind] = useState<ActivityKind>('walk');
  const [minutes, setMinutes] = useState(30);
  const metValue = ACTIVITY_KINDS.find((option) => option.value === kind)?.metValue ?? 4;

  return (
    <BottomSheet
      isOpen
      onClose={onClose}
      title="Log activity"
      footer={
        <AppButton
          label="Add activity"
          onPress={() => {
            addActivity(kind, minutes, weightKg);
            onClose();
          }}
        />
      }
    >
      <View style={styles.kinds}>
        {ACTIVITY_KINDS.map((option) => {
          const isSelected = option.value === kind;
          return (
            <Pressable
              key={option.value}
              onPress={() => setKind(option.value)}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: isSelected }}
              style={[styles.kind, { backgroundColor: isSelected ? colors.hero : colors.surfaceMuted }]}
            >
              <AppIcon name={option.icon} size={28} color={isSelected ? colors.heroAccent : colors.textSecondary} />
              <AppText variant="footnoteStrong" style={{ color: isSelected ? colors.onHero : colors.textSecondary }}>
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.row}>
        <AppText variant="bodyStrong">Minutes</AppText>
        <AppStepper label="minutes" value={minutes} step={5} minimum={5} maximum={300} onChange={setMinutes} />
      </View>
      <AppText variant="callout" tone="secondary" isNumeric>
        About {Math.round((metValue * weightKg * minutes) / 60)} kcal burned
      </AppText>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  kinds: { flexDirection: 'row', gap: SPACING.sm },
  kind: { flex: 1, alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.lg, borderRadius: RADIUS.xl },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
