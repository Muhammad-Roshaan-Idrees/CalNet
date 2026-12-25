import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon, AppText, MonoLabel } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

import { findExercise } from '../data/exercise-library';
import { getPlanDetails } from '../data/prototype-data';
import { estimatePlanMinutes } from '../lib/workout-math';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

/** Today's session, one tap from starting. Shared by Home and Fitness. */
export function TodayWorkoutCard() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { todaysPlan, isTodayDone, activeWorkout, openWorkout } = useFitnessPrototype();

  if (!todaysPlan) {
    return (
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <MonoLabel>Today</MonoLabel>
        <View>
          <AppText variant="title">No workout scheduled</AppText>
          <AppText variant="callout" tone="secondary">
            Create a plan or schedule a workout to see it here.
          </AppText>
        </View>
        <Pressable
        onPress={() => router.push('/fitness/plan')}
        accessibilityRole="button"
        accessibilityLabel="Create a plan"
        style={({ pressed }) => [
          styles.action,
          { backgroundColor: colors.primarySoft, opacity: pressed ? 0.85 : 1 },
        ]}
      >
        <AppIcon name="add" size={18} color={colors.onPrimarySoft} />
        <AppText variant="bodyStrong" style={{ color: colors.onPrimarySoft }}>
          Create a plan
        </AppText>
      </Pressable>
      </View>
    );
  }

  const isRunning = activeWorkout?.plan.id === todaysPlan.id;
  const action = isRunning ? 'Resume' : isTodayDone ? 'Do it again' : 'Start workout';
  const details = getPlanDetails(todaysPlan.id);
  const names = todaysPlan.exercises.map((item) => findExercise(item.exerciseId)?.name).filter(Boolean);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.top}>
        <MonoLabel color={colors.accent}>{isTodayDone ? 'Today · done' : 'Today'}</MonoLabel>
        {isTodayDone ? <AppIcon name="checkCircle" size={18} color={colors.success} /> : null}
      </View>
      <View>
        <AppText variant="title">{todaysPlan.name}</AppText>
        <AppText variant="callout" tone="secondary" isNumeric>
          {details.type} · {details.intensity} · {estimatePlanMinutes(todaysPlan)} min
        </AppText>
      </View>
      <AppText variant="footnote" tone="tertiary" numberOfLines={2}>
        {names.slice(0, 4).join(' · ')}
        {names.length > 4 ? ` · +${names.length - 4} more` : ''}
      </AppText>
      <Pressable
        onPress={() => openWorkout(todaysPlan)}
        accessibilityRole="button"
        accessibilityLabel={`${action}, ${todaysPlan.name}`}
        style={({ pressed }) => [styles.action, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
      >
        <AppIcon name={isTodayDone && !isRunning ? 'check' : 'play'} size={18} color={colors.onPrimary} />
        <AppText variant="bodyStrong" style={{ color: colors.onPrimary }}>
          {action}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: SPACING.md, padding: SPACING.lg, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  action: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, height: 48, borderRadius: RADIUS.pill },
});