import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppStepper, AppText, BottomSheet, FormAlert, Reveal, Screen, TrendChart } from '@/components/ui';
import { useSession } from '@/features/auth/providers/session-provider';
import { usePreferences } from '@/features/preferences/providers/preferences-provider';
import { useAppTheme } from '@/hooks/use-app-theme';
import { formatDayLabel, getTodayKey } from '@/lib/dates';
import { supabase } from '@/lib/supabase/client';
import { formatWeight } from '@/lib/units';
import { createUuid } from '@/lib/uuid';
import { FONT_FAMILY, RADIUS, SPACING } from '@/theme';

type WeighIn = { id: string; date: string; weightKg: number };

const DEFAULT_WEIGHT_KG = 70;
const MEASUREMENT_COLUMNS = 'id, weight_kg, recorded_at' as const;

function toDateKey(iso: string): string {
  return iso.slice(0, 10);
}

/** Every weight ever recorded, synced with `public.body_measurements` (FR-UA-01.9). */
export function WeightHistoryScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { account } = useSession();
  const { preferences } = usePreferences();
  const userId = account?.id;
  const current = account?.profile?.weightKg ?? DEFAULT_WEIGHT_KG;
  const today = getTodayKey();

  const [entries, setEntries] = useState<WeighIn[]>([{ id: 'initial', date: today, weightKg: current }]);
  const [isAdding, setAdding] = useState(false);
  const [isSaving, setSaving] = useState(false);
  const [draft, setDraft] = useState(current);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return undefined;
      let active = true;

      void (async () => {
        const { data, error } = await supabase
          .from('body_measurements')
          .select(MEASUREMENT_COLUMNS)
          .eq('user_id', userId)
          .not('weight_kg', 'is', null)
          .order('recorded_at', { ascending: true })
          .limit(200);

        if (!active) return;
        if (error) {
          setErrorMessage('Could not load weight history. Showing your latest profile weight.');
          return;
        }

        setErrorMessage(null);
        const mapped: WeighIn[] = (data ?? [])
          .filter((row) => row.weight_kg !== null)
          .map((row) => ({
            id: row.id,
            date: toDateKey(row.recorded_at),
            weightKg: Number(row.weight_kg),
          }));

        if (mapped.length > 0) {
          setEntries(mapped);
          setDraft(mapped[mapped.length - 1].weightKg);
        } else {
          setEntries([{ id: 'initial', date: today, weightKg: current }]);
        }
      })();

      return () => {
        active = false;
      };
    }, [userId, current, today]),
  );

  const saveWeighIn = async () => {
    if (!userId || isSaving) return;
    setSaving(true);
    setErrorMessage(null);

    const id = createUuid();
    const recordedAt = new Date().toISOString();
    const { error } = await supabase.from('body_measurements').insert({
      id,
      user_id: userId,
      weight_kg: Math.round(draft * 10) / 10,
      recorded_at: recordedAt,
      source: 'profile',
    });

    setSaving(false);

    if (error) {
      setErrorMessage('Could not save your weigh-in. Please try again.');
      return;
    }

    const saved: WeighIn = { id, date: toDateKey(recordedAt), weightKg: Math.round(draft * 10) / 10 };
    setEntries((list) => [...list.filter((entry) => entry.id !== 'initial'), saved]);
    setAdding(false);
  };

  const newestFirst = [...entries].sort((first, second) => second.date.localeCompare(first.date));
  const oldestFirst = [...entries].sort((first, second) => first.date.localeCompare(second.date));
  const latest = newestFirst[0].weightKg;
  const change = Math.round((latest - oldestFirst[0].weightKg) * 10) / 10;
  const format = (kg: number) => formatWeight(kg, preferences.units);
  const goal = account?.profile?.goal;

  return (
    <>
      <Screen hasNativeHeader footer={<AppButton label="Add weigh-in" icon="add" onPress={() => setAdding(true)} />}>
        {errorMessage ? <FormAlert tone="info" message={errorMessage} /> : null}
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
            {oldestFirst.length > 1 ? (
              <View style={[styles.change, { backgroundColor: (goal === 'gain' ? change >= 0 : change <= 0) ? colors.accentSoft : colors.warningSoft }]}>
                <AppText variant="footnoteStrong" isNumeric>
                  {change > 0 ? '+' : change < 0 ? '−' : ''}
                  {format(Math.abs(change))}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  since {formatDayLabel(oldestFirst[0].date)}
                </AppText>
              </View>
            ) : null}
          </View>
          {oldestFirst.length > 1 ? (
            <TrendChart values={oldestFirst.map((entry) => entry.weightKg)} height={150} color={colors.protein} accessibilityLabel="Weight over time" />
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
        footer={<AppButton label="Save" isLoading={isSaving} onPress={() => void saveWeighIn()} />}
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