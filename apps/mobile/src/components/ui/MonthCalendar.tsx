import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { fromDateKey, getTodayKey, toDateKey } from '@/lib/dates';
import { RADIUS, SPACING } from '@/theme';

import { AppIconButton } from './AppIconButton';
import { AppText } from './AppText';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

type MonthCalendarProps = {
  /** One selected day, or both ends of a range. */
  selected: string | { start: string; end: string };
  onSelect: (dateKey: string) => void;
  /** Days that have something on them get a dot. */
  markedDates?: ReadonlySet<string>;
  /** Days after this can't be picked (history), or before it (planning). */
  latest?: string;
  earliest?: string;
};

/** A month grid starting on Monday. */
export function MonthCalendar({ selected, onSelect, markedDates, latest, earliest }: MonthCalendarProps) {
  const { colors } = useAppTheme();
  const firstSelected = typeof selected === 'string' ? selected : selected.start;
  const [month, setMonth] = useState(() => {
    const date = fromDateKey(firstSelected);
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const today = getTodayKey();
  const offset = (month.getDay() + 6) % 7;
  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array<null>(offset).fill(null), ...Array.from({ length: dayCount }, (_, index) => index + 1)];
  const range = typeof selected === 'string' ? null : selected;
  const moveMonth = (step: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1));

  return (
    <View style={styles.calendar}>
      <View style={styles.header}>
        <AppIconButton icon="chevronLeft" accessibilityLabel="Previous month" onPress={() => moveMonth(-1)} />
        <AppText variant="heading" style={styles.month}>
          {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        </AppText>
        <AppIconButton icon="chevronRight" accessibilityLabel="Next month" onPress={() => moveMonth(1)} />
      </View>
      <View style={styles.grid}>
        {WEEKDAYS.map((day, index) => (
          <AppText key={`${day}${index}`} variant="caption" tone="tertiary" align="center" style={styles.cell}>
            {day}
          </AppText>
        ))}
        {cells.map((day, index) => {
          if (day === null) return <View key={`empty-${index}`} style={styles.cell} />;
          const key = toDateKey(new Date(month.getFullYear(), month.getMonth(), day));
          const isDisabled = Boolean((latest && key > latest) || (earliest && key < earliest));
          const isEdge = key === firstSelected || key === range?.end;
          const isInside = Boolean(range && key > range.start && key < range.end);
          return (
            <View key={key} style={[styles.cell, isInside ? { backgroundColor: colors.primarySoft } : null]}>
              <Pressable
                onPress={() => onSelect(key)}
                disabled={isDisabled}
                accessibilityRole="button"
                accessibilityLabel={fromDateKey(key).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
                accessibilityState={{ selected: isEdge, disabled: isDisabled }}
                style={[styles.day, isEdge ? { backgroundColor: colors.primary } : key === today ? { borderColor: colors.accent, borderWidth: 1.5 } : null]}
              >
                <AppText
                  variant={isEdge ? 'bodyStrong' : 'body'}
                  isNumeric
                  style={{ color: isEdge ? colors.onPrimary : isDisabled ? colors.textTertiary : colors.textPrimary, opacity: isDisabled ? 0.45 : 1 }}
                >
                  {day}
                </AppText>
                {markedDates?.has(key) && !isEdge ? <View style={[styles.dot, { backgroundColor: colors.accent }]} /> : null}
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: { gap: SPACING.sm },
  header: { flexDirection: 'row', alignItems: 'center' },
  month: { flex: 1, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: SPACING.xs },
  cell: { width: `${100 / 7}%`, alignItems: 'center', justifyContent: 'center', minHeight: 28 },
  day: { width: 42, height: 42, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', bottom: 5, width: 5, height: 5, borderRadius: 3 },
});
