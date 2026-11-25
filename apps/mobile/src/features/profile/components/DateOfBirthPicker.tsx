import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, WheelPicker, type WheelItem } from '@/components/ui';
import { SPACING } from '@/theme';

import { ageOn, birthYearRange, clampDay, daysInMonth, isAllowedAge, MINIMUM_AGE, MONTH_LABELS, type DateParts } from '../lib/date-of-birth';

type DateOfBirthPickerProps = {
  value: DateParts;
  onChange: (value: DateParts) => void;
};

const MONTH_ITEMS: WheelItem[] = MONTH_LABELS.map((label, index) => ({ key: `m${index + 1}`, label }));

/** Day · Month · Year wheels, with the resulting age shown live underneath. */
export function DateOfBirthPicker({ value, onChange }: DateOfBirthPickerProps) {
  const years = useMemo(() => birthYearRange(), []);
  const yearItems = useMemo<WheelItem[]>(() => years.map((year) => ({ key: `y${year}`, label: String(year) })), [years]);
  const dayItems = useMemo<WheelItem[]>(
    () =>
      Array.from({ length: daysInMonth(value.year, value.month) }, (_, index) => ({
        key: `d${index + 1}`,
        label: String(index + 1),
      })),
    [value.year, value.month],
  );

  const age = ageOn(value);
  const isAllowed = isAllowedAge(value);
  const update = (changes: Partial<DateParts>) => onChange(clampDay({ ...value, ...changes }));

  return (
    <View style={styles.container}>
      <View style={styles.wheels}>
        <WheelPicker
          items={dayItems}
          selectedIndex={value.day - 1}
          onChange={(index) => update({ day: index + 1 })}
          accessibilityLabel="Day"
          flex={0.8}
        />
        <WheelPicker
          items={MONTH_ITEMS}
          selectedIndex={value.month - 1}
          onChange={(index) => update({ month: index + 1 })}
          accessibilityLabel="Month"
          flex={1}
        />
        <WheelPicker
          items={yearItems}
          selectedIndex={Math.max(0, years.indexOf(value.year))}
          onChange={(index) => update({ year: years[index] })}
          accessibilityLabel="Year"
          flex={1.1}
        />
      </View>
      <AppText variant="footnote" tone={isAllowed ? 'secondary' : 'danger'} align="center" accessibilityLiveRegion="polite">
        {isAllowed ? `${age} years old` : `CalNet is for people aged ${MINIMUM_AGE} and over.`}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: SPACING.sm },
  wheels: { flexDirection: 'row', gap: SPACING.xs },
});
