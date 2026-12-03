import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon, AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

import { estimatePlanMinutes } from '../lib/workout-math';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

const WORKOUT_PHOTO = require('../../../../assets/images/onboarding/onboarding-fitness.jpg');

/** Today's session, one tap from starting. Shared by Home and Fitness. */
export function TodayWorkoutCard() {
  const { colors } = useAppTheme();
  const { todaysPlan, isTodayDone, activeWorkout, openWorkout } = useFitnessPrototype();
  const isRunning = activeWorkout?.plan.id === todaysPlan.id;
  const action = isRunning ? 'Resume' : isTodayDone ? 'Do it again' : 'Start';

  return (
    <Pressable
      onPress={() => openWorkout(todaysPlan)}
      accessibilityRole="button"
      accessibilityLabel={`${action}, ${todaysPlan.name}`}
      style={({ pressed }) => [styles.card, { backgroundColor: colors.heroDeep, opacity: pressed ? 0.92 : 1 }]}
    >
      <Image source={WORKOUT_PHOTO} style={styles.photo} contentFit="cover" contentPosition={{ top: '12%', left: '50%' }} accessible={false} />
      <View style={styles.text}>
        <View>
          <AppText variant="title" style={{ color: colors.onHero }}>
            {todaysPlan.name}
          </AppText>
          <AppText variant="callout" isNumeric style={{ color: colors.onHeroMuted }}>
            {isTodayDone ? 'Done for today' : `${todaysPlan.exercises.length} exercises, ${estimatePlanMinutes(todaysPlan)} min`}
          </AppText>
        </View>
        <View style={[styles.action, { backgroundColor: colors.heroAccent }]}>
          <AppIcon name={isTodayDone && !isRunning ? 'check' : 'play'} size={18} color={colors.onHeroAccent} />
          <AppText variant="bodyStrong" style={{ color: colors.onHeroAccent }}>
            {action}
          </AppText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row-reverse', height: 188, borderRadius: 28, overflow: 'hidden' },
  photo: { width: '43%', height: '100%' },
  text: { flex: 1, justifyContent: 'space-between', padding: SPACING.xl - SPACING.xs },
  action: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    height: 44,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.lg,
    borderRadius: RADIUS.pill,
  },
});
