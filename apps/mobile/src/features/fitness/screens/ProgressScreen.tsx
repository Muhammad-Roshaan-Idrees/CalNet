import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import {
  AppButton,
  AppChipRow,
  AppIcon,
  AppInput,
  AppSegmentedControl,
  AppStepper,
  AppText,
  BottomSheet,
  FormAlert,
  MonoLabel,
  Reveal,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { addDaysToKey, formatShortWeekday, fromDateKey, getTodayKey, getWeekdayIndex } from '@/lib/dates';
import { RADIUS, SPACING } from '@/theme';

import { findExercise } from '../data/exercise-library';
import { WEEKLY_SESSION_GOAL, WEIGHT_PACE_KG_PER_WEEK, type BodyMeasurement } from '../data/prototype-data';
import { useFitnessPrototype } from '../providers/fitness-prototype-provider';

type Period = 'weekly' | 'monthly';
const PERIODS: readonly { value: Period; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];
const DAY_MS = 86_400_000;
const CHART_HEIGHT = 150;
const BAR_HEIGHT = 110;
const LABEL_HEIGHT = 16;

/** Weight against the goal pace, workouts done, body measurements and best lifts. */
export function ProgressScreen() {
  const [period, setPeriod] = useState<Period>('weekly');

  return (
    <Screen hasNativeHeader>
      <AppSegmentedControl options={PERIODS} selectedValue={period} onChange={setPeriod} accessibilityLabel="Progress period" />
      <Reveal order={0}>
        <WeightSection period={period} />
      </Reveal>
      <Reveal order={1}>
        <WorkoutsSection period={period} />
      </Reveal>
      <Reveal order={2}>
        <MeasurementsSection />
      </Reveal>
      <Reveal order={3}>
        <StrengthSection />
      </Reveal>
    </Screen>
  );
}

function daysBetween(from: string, to: string): number {
  return Math.round((fromDateKey(to).getTime() - fromDateKey(from).getTime()) / DAY_MS);
}

function WeightSection({ period }: { period: Period }) {
  const { colors } = useAppTheme();
  const { weighIns, logWeight } = useFitnessPrototype();
  const [width, setWidth] = useState(0);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const today = getTodayKey();
  const start = addDaysToKey(today, period === 'weekly' ? -28 : -84);
  const points = weighIns.filter((item) => item.date >= start);
  const first = points[0];
  const latest = points.at(-1);
  const span = Math.max(daysBetween(start, today), 1);
  const goalAt = (date: string) => (first ? first.kg + (WEIGHT_PACE_KG_PER_WEEK / 7) * daysBetween(first.date, date) : 0);
  const values = [...points.map((item) => item.kg), ...(first ? [goalAt(today)] : [])];
  const min = Math.min(...values) - 0.5;
  const max = Math.max(...values) + 0.5;
  const x = (date: string) => 8 + ((width - 16) * daysBetween(start, date)) / span;
  const y = (kg: number) => 10 + (CHART_HEIGHT - 20) * (1 - (kg - min) / Math.max(max - min, 0.1));
  const change = first && latest ? latest.kg - first.kg : 0;
  const isOnPace = latest ? latest.kg <= goalAt(latest.date) + 0.5 : true;
  const weeks = first && latest ? Math.max(1, Math.round(daysBetween(first.date, latest.date) / 7)) : 0;

  const save = () => {
    const kg = Number(draft.replace(',', '.'));
    if (!Number.isFinite(kg) || kg < 30 || kg > 300) return setError('Enter a weight between 30 and 300 kg.');
    setError(null);
    logWeight(Math.round(kg * 10) / 10);
    setDraft('');
    setSaved(true);
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.cardTop}>
        <View style={styles.flex}>
          <MonoLabel>Weight</MonoLabel>
          <AppText variant="title" isNumeric>
            {latest ? `${latest.kg} kg` : '–'}
          </AppText>
          <AppText variant="footnoteStrong" tone={change <= 0 ? 'success' : 'secondary'} isNumeric>
            {points.length < 2 ? 'Log another weigh-in to track trend' : `${change <= 0 ? '▼' : '▲'} ${Math.abs(change).toFixed(1)} kg in ${weeks} ${weeks === 1 ? 'week' : 'weeks'}`}
          </AppText>
        </View>
        <View style={[styles.pace, { backgroundColor: isOnPace ? colors.accentSoft : colors.warningSoft }]}>
          <AppText variant="caption" style={{ color: isOnPace ? colors.accent : colors.warning }}>
            {points.length < 2 ? 'First weigh-in' : isOnPace ? 'On pace' : 'Behind pace'}
          </AppText>
        </View>
      </View>

      <View onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)} style={{ height: CHART_HEIGHT }}>
        {width > 0 && first ? (
          <Svg width={width} height={CHART_HEIGHT} accessibilityLabel={`Weight from ${first.kg} to ${latest?.kg} kilograms`}>
            {[0.25, 0.5, 0.75].map((share) => (
              <Line key={share} x1={0} x2={width} y1={CHART_HEIGHT * share} y2={CHART_HEIGHT * share} stroke={colors.border} strokeWidth={1} />
            ))}
            <Line x1={x(first.date)} y1={y(first.kg)} x2={x(today)} y2={y(goalAt(today))} stroke={colors.accent} strokeWidth={2} strokeDasharray="6 5" />
            {points.map((point, index) => (
              <Circle
                key={point.date}
                cx={x(point.date)}
                cy={y(point.kg)}
                r={index === points.length - 1 ? 6 : 4.5}
                fill={index === points.length - 1 ? colors.protein : colors.surface}
                stroke={colors.protein}
                strokeWidth={2}
              />
            ))}
          </Svg>
        ) : null}
      </View>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { borderColor: colors.protein }]} />
          <AppText variant="caption" tone="tertiary">
            Weigh-ins
          </AppText>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDash, { borderColor: colors.accent }]} />
          <AppText variant="caption" tone="tertiary" isNumeric>
            Goal pace {Math.abs(WEIGHT_PACE_KG_PER_WEEK)} kg a week
          </AppText>
        </View>
      </View>

      <View style={[styles.logRow, { borderTopColor: colors.border }]}>
        <View style={styles.flex}>
          <AppInput
            label="Log today’s weight"
            value={draft}
            onChangeText={(text) => {
              setDraft(text);
              setSaved(false);
            }}
            keyboardType="decimal-pad"
            unit="kg"
            placeholder={latest ? String(latest.kg) : '70'}
            errorMessage={error ?? undefined}
          />
        </View>
        <AppButton label="Save" size="medium" onPress={save} isDisabled={draft.trim().length === 0} />
      </View>
      {saved ? (
        <AppText variant="footnoteStrong" tone="success">
          Saved for today.
        </AppText>
      ) : null}
    </View>
  );
}

function WorkoutsSection({ period }: { period: Period }) {
  const { colors } = useAppTheme();
  const { sessions, fitnessProfile } = useFitnessPrototype();
  const weeklyGoal = fitnessProfile?.daysPerWeek ?? WEEKLY_SESSION_GOAL;
  const [isRecording, setRecording] = useState(false);
  const today = getTodayKey();
  const monday = addDaysToKey(today, -getWeekdayIndex(fromDateKey(today)));

  const bars =
    period === 'weekly'
      ? Array.from({ length: 7 }, (_, index) => {
          const date = addDaysToKey(monday, index);
          return { key: date, label: formatShortWeekday(date).slice(0, 2), count: sessions.filter((session) => session.date === date).length, isCurrent: date === today };
        })
      : Array.from({ length: 4 }, (_, index) => {
          const weekStart = addDaysToKey(monday, (index - 3) * 7);
          const weekEnd = addDaysToKey(weekStart, 6);
          return {
            key: weekStart,
            label: `${fromDateKey(weekStart).getDate()}/${fromDateKey(weekStart).getMonth() + 1}`,
            count: sessions.filter((session) => session.date >= weekStart && session.date <= weekEnd).length,
            isCurrent: index === 3,
          };
        });
  const goal = period === 'weekly' ? 1 : weeklyGoal;
  const scale = Math.max(goal + 1, ...bars.map((bar) => bar.count));
  const total = bars.reduce((sum, bar) => sum + bar.count, 0);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.cardTop}>
        <View style={styles.flex}>
          <MonoLabel>Workouts completed</MonoLabel>
          <AppText variant="title" isNumeric>
            {total}
            <AppText variant="callout" tone="secondary">
              {period === 'weekly' ? ` of ${weeklyGoal} this week` : ' in 4 weeks'}
            </AppText>
          </AppText>
        </View>
        <AppButton label="Record" icon="add" size="medium" variant="tonal" onPress={() => setRecording(true)} />
      </View>
      <View style={styles.bars} accessible accessibilityLabel={`Workouts: ${bars.map((bar) => `${bar.label} ${bar.count}`).join(', ')}`}>
        {period === 'monthly' ? (
          <View style={[styles.goalLine, { bottom: LABEL_HEIGHT + 4 + (BAR_HEIGHT * goal) / scale, borderColor: colors.borderStrong }]} />
        ) : null}
        {bars.map((bar) => (
          <View key={bar.key} style={styles.barColumn}>
            <AppText variant="caption" tone="secondary" isNumeric style={styles.barCount}>
              {bar.count > 0 ? bar.count : ' '}
            </AppText>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  {
                    height: bar.count > 0 ? (BAR_HEIGHT * bar.count) / scale : 4,
                    backgroundColor: bar.count === 0 ? colors.border : bar.isCurrent ? colors.accent : colors.primarySoft,
                  },
                ]}
              />
            </View>
            <AppText variant="caption" tone={bar.isCurrent ? 'primary' : 'tertiary'} style={styles.barLabel} numberOfLines={1}>
              {bar.label}
            </AppText>
          </View>
        ))}
      </View>
      {period === 'monthly' ? (
        <AppText variant="caption" tone="tertiary">
          Dashed line: your goal of {weeklyGoal} a week
        </AppText>
      ) : null}
      {isRecording ? <RecordWorkoutSheet onClose={() => setRecording(false)} /> : null}
    </View>
  );
}

/** Add a workout done without the timer, e.g. a class or a gym session. */
function RecordWorkoutSheet({ onClose }: { onClose: () => void }) {
  const { plans, recordWorkout } = useFitnessPrototype();
  const options = [...plans.map((plan) => ({ value: plan.id, label: plan.name })), { value: 'other', label: 'Other' }];
  const [planId, setPlanId] = useState(options[0].value);
  const [day, setDay] = useState<'today' | 'yesterday'>('today');
  const [minutes, setMinutes] = useState(40);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const planName = planId === 'other' ? name.trim() : (plans.find((plan) => plan.id === planId)?.name ?? 'Workout');
    if (planName.length < 2) return setError('Say what the workout was, e.g. “Gym class”.');
    recordWorkout(planName, minutes, day === 'today' ? getTodayKey() : addDaysToKey(getTodayKey(), -1));
    onClose();
  };

  return (
    <BottomSheet isOpen onClose={onClose} title="Record a workout" subtitle="For a session you did without the timer" footer={<AppButton label="Save workout" onPress={save} />}>
      {error ? <FormAlert message={error} /> : null}
      <AppChipRow options={options} selectedValue={planId} onChange={setPlanId} accessibilityLabel="Workout" />
      {planId === 'other' ? <AppInput label="What was it?" value={name} onChangeText={setName} placeholder="Gym class" autoCapitalize="sentences" /> : null}
      <AppSegmentedControl
        options={[
          { value: 'today', label: 'Today' },
          { value: 'yesterday', label: 'Yesterday' },
        ]}
        selectedValue={day}
        onChange={setDay}
        accessibilityLabel="Day"
      />
      <View style={styles.cardTop}>
        <AppText variant="bodyStrong">Duration</AppText>
        <AppStepper label="minutes" value={minutes} step={5} minimum={5} maximum={240} formatValue={(value) => `${value} min`} onChange={setMinutes} />
      </View>
    </BottomSheet>
  );
}

const MEASURES: readonly { key: keyof Omit<BodyMeasurement, 'id' | 'date'>; label: string }[] = [
  { key: 'waistCm', label: 'Waist' },
  { key: 'hipsCm', label: 'Hips' },
  { key: 'armCm', label: 'Arm' },
];

function MeasurementsSection() {
  const { colors } = useAppTheme();
  const { measurements } = useFitnessPrototype();
  const [isEditing, setEditing] = useState(false);
  const first = measurements[0];
  const latest = measurements.at(-1);

  return (
    <View style={styles.section}>
      <SectionHeader title="Body measurements" actionLabel={latest ? 'Update' : 'Add'} onActionPress={() => setEditing(true)} />
      {latest ? (
        <View style={styles.measures}>
          {MEASURES.map(({ key, label }) => {
            const value = latest[key];
            const change = value !== null && first?.[key] != null ? value - (first[key] as number) : null;
            return (
              <View key={key} style={[styles.measure, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <MonoLabel>{label}</MonoLabel>
                <AppText variant="heading" isNumeric>
                  {value !== null ? `${value} cm` : '–'}
                </AppText>
                {change !== null && change !== 0 ? (
                  <AppText variant="caption" tone={key === 'armCm' ? (change > 0 ? 'success' : 'secondary') : change < 0 ? 'success' : 'secondary'} isNumeric>
                    {change > 0 ? '+' : ''}
                    {change.toFixed(1)} cm
                  </AppText>
                ) : (
                  <AppText variant="caption" tone="tertiary">
                    No change
                  </AppText>
                )}
              </View>
            );
          })}
        </View>
      ) : (
        <AppText variant="callout" tone="secondary">
          Optional. Waist, hips and arm show change the scale can miss.
        </AppText>
      )}
      {isEditing ? <MeasurementSheet latest={latest} onClose={() => setEditing(false)} /> : null}
    </View>
  );
}

function MeasurementSheet({ latest, onClose }: { latest?: BodyMeasurement; onClose: () => void }) {
  const { saveMeasurement } = useFitnessPrototype();
  const [values, setValues] = useState<Record<string, string>>({ waistCm: '', hipsCm: '', armCm: '' });
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const parsed = Object.fromEntries(
      MEASURES.map(({ key }) => {
        const text = values[key].trim().replace(',', '.');
        return [key, text ? Number(text) : null];
      }),
    ) as Omit<BodyMeasurement, 'id' | 'date'>;
    const filled = Object.values(parsed).filter((value) => value !== null) as number[];
    if (filled.length === 0) return setError('Fill in at least one measurement.');
    if (filled.some((value) => !Number.isFinite(value) || value < 10 || value > 250)) return setError('Each measurement should be between 10 and 250 cm.');
    saveMeasurement(parsed);
    onClose();
  };

  return (
    <BottomSheet isOpen onClose={onClose} title="Body measurements" subtitle="Measure at the same time of day each time" footer={<AppButton label="Save" onPress={save} />}>
      {error ? <FormAlert message={error} /> : null}
      {MEASURES.map(({ key, label }) => (
        <AppInput
          key={key}
          label={label}
          value={values[key]}
          onChangeText={(text) => setValues((current) => ({ ...current, [key]: text }))}
          keyboardType="decimal-pad"
          unit="cm"
          placeholder={latest?.[key] != null ? String(latest[key]) : undefined}
        />
      ))}
    </BottomSheet>
  );
}

type PersonalRecordRow = {
  exercise_slug: string;
  exercise_name: string;
  weight_kg: number | null;
  reps: number | null;
  duration_seconds: number | null;
  session_date: string;
};

function StrengthSection() {
  const { colors } = useAppTheme();
  const [records, setRecords] = useState<PersonalRecordRow[]>([]);

  useEffect(() => {
    void (async () => {
      const { data } = await supabase
        .from('fit_personal_records')
        .select('exercise_slug, exercise_name, weight_kg, reps, duration_seconds, session_date')
        .limit(10);
      if (Array.isArray(data)) setRecords(data as PersonalRecordRow[]);
    })();
  }, []);

  return (
    <View style={styles.section}>
      <SectionHeader title="Personal records" />
      {records.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText variant="callout" tone="secondary">
            Complete a workout to start tracking your personal records.
          </AppText>
        </View>
      ) : (
        <View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {records.map((record, index) => {
            const label =
              record.weight_kg != null
                ? `${record.weight_kg} kg × ${record.reps ?? 0}`
                : record.duration_seconds != null
                  ? `${record.duration_seconds} s`
                  : `${record.reps ?? 0} reps`;
            return (
              <View key={record.exercise_slug} style={[styles.record, index > 0 ? { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth } : null]}>
                <AppIcon name="trophy" color={colors.warning} />
                <AppText variant="body" style={styles.flex} numberOfLines={1}>
                  {findExercise(record.exercise_slug)?.name ?? record.exercise_name}
                </AppText>
                <View style={styles.recordValue}>
                  <AppText variant="bodyStrong" isNumeric>
                    {label}
                  </AppText>
                  <AppText variant="caption" tone="secondary" isNumeric>
                    {record.session_date}
                  </AppText>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: { gap: SPACING.md },
  card: { gap: SPACING.md, padding: SPACING.lg, borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.md },
  pace: { alignSelf: 'flex-start', paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.pill },
  legend: { flexDirection: 'row', gap: SPACING.lg },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  legendDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  legendDash: { width: 18, borderTopWidth: 2, borderStyle: 'dashed' },
  logRow: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACING.sm, paddingTop: SPACING.md, borderTopWidth: StyleSheet.hairlineWidth },
  bars: { flexDirection: 'row', gap: SPACING.sm },
  goalLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1.5, borderStyle: 'dashed', zIndex: 1 },
  barColumn: { flex: 1, alignItems: 'center', gap: 4 },
  barTrack: { height: BAR_HEIGHT, alignSelf: 'stretch', justifyContent: 'flex-end' },
  barFill: { borderRadius: RADIUS.sm },
  barCount: { height: LABEL_HEIGHT },
  barLabel: { height: LABEL_HEIGHT },
  measures: { flexDirection: 'row', gap: SPACING.sm },
  measure: { flex: 1, gap: 2, padding: SPACING.md, borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth },
  list: { borderRadius: RADIUS.xl, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: SPACING.lg },
  record: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: 62 },
  recordValue: { alignItems: 'flex-end' },
});
