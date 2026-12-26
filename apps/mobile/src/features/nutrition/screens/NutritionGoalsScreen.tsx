import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppText, Reveal, Screen, SectionHeader } from '@/components/ui';
import { SHOW_PROTOTYPE_DATA } from '@/config/dev-flags';
import { useSession } from '@/features/auth/providers/session-provider';
import { useAppTheme } from '@/hooks/use-app-theme';
import { addDaysToKey, fromDateKey, getTodayKey } from '@/lib/dates';
import { FONT_FAMILY, RADIUS, SPACING } from '@/theme';

import { MACROS } from '../lib/nutrient-math';
import { DEFAULT_TARGETS } from '../lib/nutrition-targets';
import { useNutritionStore } from '../providers/nutrition-provider';

/** Earlier targets for the UI prototype, newest first (FR-29). */
const PROTOTYPE_TARGET_HISTORY = [
  { daysAgo: 45, calories: 1800, reason: 'Goal changed to lose weight' },
  { daysAgo: 90, calories: 2050, reason: 'Weight updated to 67 kg' },
  { daysAgo: 120, calories: 2100, reason: 'First plan' },
] as const;
const WEEKS = 4;
const BAR_HEIGHT = 96;

/** Daily targets now, how closely recent weeks matched them, and how they've changed. */
export function NutritionGoalsScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { account } = useSession();
  const { getTotalsForDate } = useNutritionStore();
  const targets = account?.targets ?? DEFAULT_TARGETS;
  const today = getTodayKey();

  // Average of logged days for each of the last four weeks, oldest first.
  const weeks = Array.from({ length: WEEKS }, (_, index) => {
    const end = addDaysToKey(today, -7 * (WEEKS - 1 - index));
    const days = Array.from({ length: 7 }, (__, day) => getTotalsForDate(addDaysToKey(end, -day)).calories).filter((value) => value > 0);
    const average = days.length ? days.reduce((sum, value) => sum + value, 0) / days.length : 0;
    return { end, average, days: days.length };
  });
  const scale = Math.max(targets.calories * 1.25, ...weeks.map((week) => week.average));
  const sinceDate = account?.createdAt ? new Date(account.createdAt) : null;

  return (
    <Screen hasNativeHeader footer={<AppButton label="Change targets" variant="secondary" onPress={() => router.push('/account/body')} />}>
      <Reveal order={0} style={[styles.current, { backgroundColor: colors.hero }]}>
        <AppText variant="overline" style={{ color: colors.onHeroMuted }}>
          {account?.targetsSource === 'custom' ? 'Your custom target' : 'Recommended for you'}
        </AppText>
        <AppText isNumeric style={[styles.calories, { color: colors.onHero }]}>
          {targets.calories.toLocaleString()}
          <AppText variant="callout" style={{ color: colors.onHeroMuted }}>
            {' '}
            kcal a day
          </AppText>
        </AppText>
        <View style={styles.macros}>
          {MACROS.map((macro) => (
            <View key={macro.key} style={[styles.macro, { backgroundColor: colors.heroSurface }]}>
              <AppText variant="heading" isNumeric style={{ color: colors.onHero }}>
                {targets[macro.key]} g
              </AppText>
              <AppText variant="caption" style={{ color: colors.onHeroMuted }}>
                {macro.label}
              </AppText>
            </View>
          ))}
        </View>
      </Reveal>

      <Reveal order={1} style={styles.section}>
        <SectionHeader title="How you’re doing" />
        <View style={styles.weeks}>
          {weeks.map((week) => {
            const isOver = week.average > targets.calories * 1.1;
            return (
              <View key={week.end} style={styles.week}>
                <AppText variant="footnoteStrong" isNumeric tone={week.days ? 'primary' : 'tertiary'}>
                  {week.days ? Math.round(week.average).toLocaleString() : '–'}
                </AppText>
                <View style={styles.weekTrack}>
                  <View style={[styles.targetLine, { top: BAR_HEIGHT * (1 - targets.calories / scale), borderColor: colors.borderStrong }]} />
                  <View
                    style={[
                      styles.weekBar,
                      { height: Math.max((week.average / scale) * BAR_HEIGHT, 6), backgroundColor: isOver ? colors.warning : week.days ? colors.accent : colors.progressTrack },
                    ]}
                  />
                </View>
                <AppText variant="caption" tone="tertiary">
                  {week.end === today ? 'This week' : fromDateKey(week.end).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                </AppText>
              </View>
            );
          })}
        </View>
        <AppText variant="footnote" tone="secondary">
          Average calories on the days you logged, against your target line.
        </AppText>
      </Reveal>

      <Reveal order={2} style={styles.section}>
        <SectionHeader title="Target history" />
        <TimelineItem date="Now" calories={targets.calories} reason="Current target" isCurrent />
        {SHOW_PROTOTYPE_DATA
          ? PROTOTYPE_TARGET_HISTORY.map((item) => (
              <TimelineItem
                key={item.daysAgo}
                date={fromDateKey(addDaysToKey(today, -item.daysAgo)).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                calories={item.calories}
                reason={item.reason}
              />
            ))
          : (
              <AppText variant="footnote" tone="secondary">
                Changes to your daily target will appear here.
              </AppText>
            )}
        {sinceDate ? (
          <AppText variant="caption" tone="tertiary">
            Member since {sinceDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </AppText>
        ) : null}
      </Reveal>

      <AppText variant="caption" tone="tertiary">
        Daily targets are general estimates, not medical advice. Talk to a doctor or dietitian for medical nutrition needs.
      </AppText>
    </Screen>
  );
}

function TimelineItem({ date, calories, reason, isCurrent = false }: { date: string; calories: number; reason: string; isCurrent?: boolean }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.item}>
      <View style={styles.rail}>
        <View style={[styles.node, { backgroundColor: isCurrent ? colors.accent : colors.borderStrong }]} />
        <View style={[styles.line, { backgroundColor: colors.border }]} />
      </View>
      <View style={styles.itemText}>
        <AppText variant="caption" tone="tertiary">
          {date}
        </AppText>
        <AppText variant="bodyStrong" isNumeric>
          {calories.toLocaleString()} kcal
        </AppText>
        <AppText variant="footnote" tone="secondary">
          {reason}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  current: { gap: SPACING.sm, padding: SPACING.xl, borderRadius: RADIUS.xl },
  calories: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 48, lineHeight: 54, letterSpacing: -1.4 },
  macros: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm },
  macro: { flex: 1, padding: SPACING.md, borderRadius: RADIUS.lg },
  section: { gap: SPACING.md },
  weeks: { flexDirection: 'row', gap: SPACING.md, paddingTop: SPACING.sm },
  targetLine: { position: 'absolute', left: -SPACING.md / 2, right: -SPACING.md / 2, borderTopWidth: 1.5, borderStyle: 'dashed', zIndex: 1 },
  week: { flex: 1, alignItems: 'center', gap: SPACING.xs },
  weekTrack: { height: BAR_HEIGHT, alignSelf: 'stretch', justifyContent: 'flex-end' },
  weekBar: { borderRadius: RADIUS.md },
  item: { flexDirection: 'row', gap: SPACING.md },
  rail: { alignItems: 'center', width: 14 },
  node: { width: 12, height: 12, borderRadius: RADIUS.pill, marginTop: 4 },
  line: { flex: 1, width: 2, marginTop: SPACING.xs },
  itemText: { flex: 1, paddingBottom: SPACING.lg },
});