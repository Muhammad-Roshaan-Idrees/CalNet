import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Calendar, ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { radius, spacing } from '@/theme';

import {
  formatBirthDate,
  fromIsoDate,
  getDateOfBirthBounds,
  getDefaultBirthDate,
  toIsoDate,
  type DateOfBirthFieldProps,
} from '../date-of-birth';

/**
 * One field that opens the platform calendar: the system dialog on Android, a bottom
 * sheet with a date wheel on iOS. Web uses DateOfBirthField.web.tsx.
 */
export function DateOfBirthField({ value, onChange, onBlur, error }: DateOfBirthFieldProps) {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [draftDate, setDraftDate] = useState<Date>(() => fromIsoDate(value) ?? getDefaultBirthDate());
  const { minimumDate, maximumDate } = getDateOfBirthBounds();
  const formattedValue = formatBirthDate(value);

  const openCalendar = () => {
    const startDate = fromIsoDate(value) ?? getDefaultBirthDate();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: startDate,
        mode: 'date',
        minimumDate,
        maximumDate,
        onChange: (event, selectedDate) => {
          if (event.type === 'set' && selectedDate) onChange(toIsoDate(selectedDate));
          onBlur();
        },
      });
      return;
    }
    setDraftDate(startDate);
    setIsSheetOpen(true);
  };

  const closeSheet = (shouldSave: boolean) => {
    if (shouldSave) onChange(toIsoDate(draftDate));
    setIsSheetOpen(false);
    onBlur();
  };

  return (
    <View style={styles.container}>
      <AppText variant="sm" weight="semibold">
        Date of birth
      </AppText>
      <Pressable
        onPress={openCalendar}
        accessibilityRole="button"
        accessibilityLabel={`Date of birth, ${formattedValue || 'not set'}`}
        accessibilityHint="Opens a calendar"
        style={({ pressed }) => [
          styles.field,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : isSheetOpen ? colors.primary : colors.borderStrong,
            borderWidth: isSheetOpen || error ? 1.5 : 1,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Calendar size={20} color={colors.muted} />
        <AppText style={styles.value} color={formattedValue ? colors.text : colors.muted}>
          {formattedValue || 'Select your date of birth'}
        </AppText>
        <ChevronDown size={20} color={colors.muted} />
      </Pressable>
      {error && (
        <AppText variant="xs" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}

      {Platform.OS === 'ios' && (
        <Modal
          visible={isSheetOpen}
          transparent
          animationType="slide"
          onRequestClose={() => closeSheet(false)}
        >
          <Pressable
            style={[styles.backdrop, { backgroundColor: colors.scrim }]}
            onPress={() => closeSheet(false)}
            accessibilityLabel="Close calendar"
          />
          <View
            style={[
              styles.sheet,
              { backgroundColor: colors.surface, paddingBottom: insets.bottom + spacing.md },
            ]}
          >
            <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
              <AppText
                color={colors.muted}
                accessibilityRole="button"
                onPress={() => closeSheet(false)}
                style={styles.sheetAction}
              >
                Cancel
              </AppText>
              <AppText weight="semibold">Date of birth</AppText>
              <AppText
                weight="semibold"
                color={colors.primary}
                align="right"
                accessibilityRole="button"
                onPress={() => closeSheet(true)}
                style={styles.sheetAction}
              >
                Done
              </AppText>
            </View>
            <DateTimePicker
              value={draftDate}
              mode="date"
              display="spinner"
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              themeVariant={isDark ? 'dark' : 'light'}
              onChange={(_event, selectedDate) => selectedDate && setDraftDate(selectedDate)}
            />
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  field: {
    minHeight: 52,
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  value: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetAction: {
    paddingVertical: spacing.lg,
    minWidth: 60,
  },
});
