import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { radius, spacing, typography } from '@/theme';

import { getDateOfBirthBounds, toIsoDate, type DateOfBirthFieldProps } from '../date-of-birth';

/** Web: the browser's own date input, which brings its native calendar button and popup. */
export function DateOfBirthField({ value, onChange, onBlur, error }: DateOfBirthFieldProps) {
  const { colors, isDark } = useAppTheme();
  const [isFocused, setIsFocused] = useState(false);
  const { minimumDate, maximumDate } = getDateOfBirthBounds();

  return (
    <View style={styles.container}>
      <AppText variant="sm" weight="semibold" nativeID="date-of-birth-label">
        Date of birth
      </AppText>
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : isFocused ? colors.primary : colors.borderStrong,
            borderWidth: isFocused || error ? 1.5 : 1,
          },
        ]}
      >
        <input
          type="date"
          aria-labelledby="date-of-birth-label"
          aria-invalid={Boolean(error)}
          value={value}
          min={toIsoDate(minimumDate)}
          max={toIsoDate(maximumDate)}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setIsFocused(false);
            onBlur();
          }}
          style={{
            flex: 1,
            minWidth: 0,
            height: 48,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: colors.text,
            colorScheme: isDark ? 'dark' : 'light',
            fontFamily: typography.families.body,
            fontSize: typography.sizes.md,
          }}
        />
      </View>
      {error && (
        <AppText variant="xs" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </AppText>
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
});
