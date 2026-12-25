import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppText, BottomSheet, EmptyState, Reveal, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { formatDayLabel, fromDateKey } from '@/lib/dates';
import { RADIUS, SPACING } from '@/theme';

import { SessionSummary } from '../components/WorkoutSummarySheet';
import type { SessionRecord } from '../data/prototype-data';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

/** Every finished workout, newest first (FR 61–64). */
export function WorkoutHistoryScreen() {
  const { colors } = useAppTheme();
  const { sessions, deleteSession } = useFitnessPrototype();
  const [openSession, setOpenSession] = useState<SessionRecord | null>(null);
  const months = [...new Set(sessions.map((session) => session.date.slice(0, 7)))];
  const totalMinutes = Math.round(sessions.reduce((sum, session) => sum + session.durationSeconds, 0) / 60);

  return (
    <>
      <Screen hasNativeHeader>
        {sessions.length === 0 ? (
          <EmptyState icon="history" title="No workouts yet" message="Finish a workout and it’s kept here, with its time, sets and records." />
        ) : (
          <>
            <Reveal order={0} style={[styles.summary, { backgroundColor: colors.heroDeep }]}>
              <Total value={sessions.length} label="workouts" />
              <Total value={totalMinutes} label="minutes" />
              <Total value={sessions.reduce((sum, session) => sum + session.calories, 0)} label="kcal" />
            </Reveal>
            {months.map((month, index) => (
              <Reveal key={month} order={index + 1} style={styles.group}>
                <AppText variant="overline" tone="tertiary">
                  {fromDateKey(`${month}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                </AppText>
                {sessions
                  .filter((session) => session.date.startsWith(month))
                  .map((session) => (
                    <Pressable
                      key={session.id}
                      onPress={() => setOpenSession(session)}
                      accessibilityRole="button"
                      style={({ pressed }) => [styles.row, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
                    >
                      <View style={[styles.date, { backgroundColor: colors.surfaceMuted }]}>
                        <AppText variant="heading" isNumeric>
                          {fromDateKey(session.date).getDate()}
                        </AppText>
                        <AppText variant="caption" tone="tertiary">
                          {fromDateKey(session.date).toLocaleDateString(undefined, { weekday: 'short' })}
                        </AppText>
                      </View>
                      <View style={styles.flex}>
                        <AppText variant="bodyStrong">{session.planName}</AppText>
                        <AppText variant="footnote" tone="secondary" isNumeric>
                          {Math.round(session.durationSeconds / 60)} min · {session.setsDone}/{session.setsTotal} sets · {session.calories} kcal
                        </AppText>
                      </View>
                      {session.records.length > 0 ? <AppIcon name="trophy" size={18} color={colors.warning} /> : null}
                    </Pressable>
                  ))}
              </Reveal>
            ))}
          </>
        )}
      </Screen>
      {openSession ? (
        <BottomSheet
          isOpen
          onClose={() => setOpenSession(null)}
          title={openSession.planName}
          subtitle={formatDayLabel(openSession.date)}
          footer={
            <AppButton
              label="Delete this workout"
              variant="destructive"
              onPress={() => {
                deleteSession(openSession.id);
                setOpenSession(null);
              }}
            />
          }
        >
          <SessionSummary session={openSession} />
        </BottomSheet>
      ) : null}
    </>
  );
}

function Total({ value, label }: { value: number; label: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.total}>
      <AppText variant="title" isNumeric style={{ color: colors.onHero }}>
        {value.toLocaleString()}
      </AppText>
      <AppText variant="caption" style={{ color: colors.onHeroMuted }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  summary: { flexDirection: 'row', padding: SPACING.xl, borderRadius: RADIUS.xl },
  total: { flex: 1, alignItems: 'center' },
  group: { gap: SPACING.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  date: { width: 52, height: 56, borderRadius: RADIUS.lg, alignItems: 'center', justifyContent: 'center' },
});
