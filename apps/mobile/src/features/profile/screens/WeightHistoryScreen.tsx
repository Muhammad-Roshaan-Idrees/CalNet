import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppStepper, AppText, BottomSheet, Reveal, Screen, TrendChart } from '@/components/ui';
import { SHOW_PROTOTYPE_DATA } from '@/config/dev-flags';
import { useSession } from '@/features/auth/providers/session-provider';
import { usePreferences } from '@/features/preferences/providers/preferences-provider';
import { useAppTheme } from '@/hooks/use-app-theme';
import { addDaysToKey, formatDayLabel, getTodayKey } from '@/lib/dates';
import { createId } from '@/lib/mock-network';
import { formatWeight } from '@/lib/units';
import { FONT_FAMILY, RADIUS, SPACING } from '@/theme';

type WeighIn = { id: string; date: string; weightKg: number };

const DEFAULT_WEIGHT_KG = 70;
/** Sample weigh-ins for the UI prototype, relative to today's weight (days ago, kg above it). */
const PROTOTYPE_OFFSETS: readonly [number, number][] = [[63, 2.4], [56, 2.1], [49, 2.2], [42, 1.6], [35, 1.2], [28, 1.3], [21, 0.7], [14, 0.4], [0, 0]];

/** Every weight ever recorded, never overwritten (FR-UA-01.9). */
export function WeightHistoryScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { account } = useSession();
  const { preferences } = usePreferences();
  const current = account?.profile?.weightKg ?? DEFAULT_WEIGHT_KG;
  const today = getTodayKey();
  const [entries, setEntries] = useState<WeighIn[]>(() =>
    (SHOW_PROTOTYPE_DATA ? PROTOTYPE_OFFSETS : [[0, 0] as [number, number]]).map(([daysAgo, above]) => ({
      id: `w${daysAgo}`,
      date: addDaysToKey(today, -daysAgo),
      weightKg: Math.round((current + above) * 10) / 10,
    })),
  );
  const [isAdding, setAdding] = useState(false);
  const [draft, setDraft] = useState(current);

  const newestFirst = [...entries].sort((first, second) => second.date.localeCompare(first.date));
  const latest = newestFirst[0].weightKg;
  const change = Math.round((latest - entries[0].weightKg) * 10) / 10;
  const format = (kg: number) => formatWeight(kg, preferences.units);
  const goal = account?.profile?.goal;

  return (
    <>
      <Screen hasNativeHeader footer={<AppButton label="Add weigh-in" icon="add" onPress={() => setAdding(true)} />}>
        <Reveal order={0} style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.heroTop}>
            <View style={styles.flex}>
              <AppText variant="footnote" tone="secondary">
                Now
              </AppText>
              <AppText isNumeric style={styles.weight}>
                {format(latest)}
              </AppText>
            </View>
            {entries.length > 1 ? (
              <View style={[styles.change, { backgroundColor: (goal === 'gain' ? change >= 0 : change <= 0) ? colors.accentSoft : colors.warningSoft }]}>
                <AppText variant="footnoteStrong" isNumeric>
                  {change > 0 ? '+' : change < 0 ? '−' : ''}
                  {format(Math.abs(change))}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  since {formatDayLabel(entries[0].date)}
                </AppText>
              </View>
            ) : null}
          </View>
          {entries.length > 1 ? (
            <TrendChart values={entries.map((entry) => entry.weightKg)} height={150} color={colors.protein} accessibilityLabel="Weight over time" />
          ) : null}
        </Reveal>

        <Reveal order={1} style={[styles.list, { borderColor: colors.border }]}>
          {newestFirst.map((entry, index) => {
            const previous = newestFirst[index + 1];
            const difference = previous ? Math.round((entry.weightKg - previous.weightKg) * 10) / 10 : 0;
            return (
              <View key={entry.id} style={[styles.row, { borderBottomColor: colors.border }]}>
                <AppText variant="body" style={styles.flex}>
                  {formatDayLabel(entry.date)}
                </AppText>
                {previous && difference !== 0 ? (
                  <AppText variant="footnote" tone="tertiary" isNumeric>
                    {difference > 0 ? '+' : '−'}
                    {Math.abs(difference)}
                  </AppText>
                ) : null}
                <AppText variant="bodyStrong" isNumeric style={styles.value}>
                  {format(entry.weightKg)}
                </AppText>
              </View>
            );
          })}
        </Reveal>
        <View style={styles.note}>
          <AppIcon name="info" size={16} color={colors.textTertiary} />
          <AppText variant="footnote" tone="tertiary" style={styles.flex}>
            Past entries are kept as they were. To change your height or goal, open{' '}
            <AppText variant="footnoteStrong" tone="brand" onPress={() => router.push('/account/body')}>
              Body & goals
            </AppText>
            .
          </AppText>
        </View>
      </Screen>

      <BottomSheet
        isOpen={isAdding}
        onClose={() => setAdding(false)}
        title="Today’s weight"
        footer={
          <AppButton
            label="Save"
            onPress={() => {
              setEntries((current) => [...current.filter((entry) => entry.date !== today), { id: createId('weigh'), date: today, weightKg: draft }]);
              setAdding(false);
            }}
          />
        }
      >
        <View style={styles.stepper}>
          <AppStepper label="weight" value={draft} step={0.1} minimum={30} maximum={300} formatValue={format} onChange={setDraft} />
        </View>
        <AppText variant="footnote" tone="tertiary" align="center">
          Weigh yourself at the same time of day for the clearest trend.
        </AppText>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { gap: SPACING.md, padding: SPACING.lg, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start' },
  weight: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 44, lineHeight: 50, letterSpacing: -1.2 },
  change: { alignItems: 'flex-end', paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.lg },
  list: { borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: SPACING.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: 52, borderBottomWidth: StyleSheet.hairlineWidth },
  value: { minWidth: 70, textAlign: 'right' },
  note: { flexDirection: 'row', gap: SPACING.sm },
  stepper: { alignItems: 'center', paddingVertical: SPACING.lg },
});
