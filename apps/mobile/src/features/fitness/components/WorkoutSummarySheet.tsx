import { StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppText, BottomSheet } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { formatDayLabel } from '@/lib/dates';
import { FONT_FAMILY, RADIUS, SPACING } from '@/theme';

import type { SessionRecord } from '../data/prototype-data';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

/** Shown once, right after a workout is finished. */
export function WorkoutSummarySheet() {
  const { lastSession, dismissSummary } = useFitnessPrototype();
  if (!lastSession) return null;
  return (
    <BottomSheet isOpen onClose={dismissSummary} title="Workout done" subtitle={lastSession.planName} footer={<AppButton label="Done" onPress={dismissSummary} />}>
      <SessionSummary session={lastSession} />
    </BottomSheet>
  );
}

/** Time, sets, calories and records for one session. Shared with the history screen. */
export function SessionSummary({ session }: { session: SessionRecord }) {
  const { colors } = useAppTheme();
  const minutes = Math.round(session.durationSeconds / 60);

  return (
    <View style={styles.summary}>
      <View style={[styles.hero, { backgroundColor: colors.heroDeep }]}>
        <View style={[styles.badge, { backgroundColor: colors.heroAccent }]}>
          <AppIcon name="check" size={26} color={colors.onHeroAccent} />
        </View>
        <AppText variant="footnote" style={{ color: colors.onHeroMuted }}>
          {formatDayLabel(session.date)}
        </AppText>
        <View style={styles.stats}>
          <Stat value={`${minutes}`} unit="min" />
          <Stat value={`${session.setsDone}/${session.setsTotal}`} unit="sets" />
          <Stat value={`${session.calories}`} unit="kcal" />
        </View>
      </View>
      {session.records.length > 0 ? (
        session.records.map((record) => (
          <View key={record} style={[styles.record, { backgroundColor: colors.warningSoft }]}>
            <AppIcon name="trophy" color={colors.warning} />
            <View style={styles.flex}>
              <AppText variant="footnoteStrong" style={{ color: colors.warning }}>
                New personal record
              </AppText>
              <AppText variant="bodyStrong">{record}</AppText>
            </View>
          </View>
        ))
      ) : (
        <AppText variant="callout" tone="secondary">
          No new records this time. Consistency is what moves them.
        </AppText>
      )}
    </View>
  );
}

function Stat({ value, unit }: { value: string; unit: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.stat}>
      <AppText isNumeric style={[styles.value, { color: colors.onHero }]}>
        {value}
      </AppText>
      <AppText variant="caption" style={{ color: colors.onHeroMuted }}>
        {unit}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  summary: { gap: SPACING.md },
  hero: { alignItems: 'center', gap: SPACING.sm, padding: SPACING.xl, borderRadius: 28 },
  badge: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.xs },
  stats: { flexDirection: 'row', alignSelf: 'stretch', marginTop: SPACING.sm },
  stat: { flex: 1, alignItems: 'center' },
  value: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 30, lineHeight: 36, letterSpacing: -0.8 },
  record: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.lg, borderRadius: RADIUS.xl },
});
