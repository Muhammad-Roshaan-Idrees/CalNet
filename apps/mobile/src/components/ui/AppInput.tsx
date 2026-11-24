import { useState, type Ref } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '@/theme';

import { AppIcon, ICON_SIZE, type IconName } from './AppIcon';
import { AppText } from './AppText';

export type AppInputProps = Omit<TextInputProps, 'style'> & {
  label: string;
  errorMessage?: string;
  helperText?: string;
  leadingIcon?: IconName;
  /** Text shown after the value, e.g. "kg" or "g". */
  unit?: string;
  /** Adds a show/hide toggle and hides the value by default. */
  isPassword?: boolean;
  ref?: Ref<TextInputInstance>;
};

/**
 * Labelled text field: visible label above, helper or error below (never placeholder-only).
 * Proximity: label↔field 8pt.
 */
export function AppInput({
  label,
  errorMessage,
  helperText,
  leadingIcon,
  unit,
  isPassword = false,
  onFocus,
  onBlur,
  ref,
  ...inputProps
}: AppInputProps) {
  const { colors } = useAppTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [isValueHidden, setIsValueHidden] = useState(isPassword);
  const hasError = Boolean(errorMessage);

  const borderColor = hasError ? colors.danger : isFocused ? colors.primary : colors.border;

  return (
    <View style={styles.container}>
      <AppText variant="footnoteStrong" tone="secondary" nativeID={`${label}-label`}>
        {label}
      </AppText>
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.surface,
            borderColor,
            borderWidth: isFocused || hasError ? 2 : 1,
          },
        ]}
      >
        {leadingIcon ? <AppIcon name={leadingIcon} size={ICON_SIZE.medium} color={colors.textTertiary} /> : null}
        <TextInput
          ref={ref}
          {...inputProps}
          accessibilityLabel={label}
          aria-labelledby={`${label}-label`}
          secureTextEntry={isPassword && isValueHidden}
          placeholderTextColor={colors.textTertiary}
          selectionColor={colors.primary}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, TYPOGRAPHY.body, { color: colors.textPrimary }]}
        />
        {unit ? (
          <AppText variant="callout" tone="secondary">
            {unit}
          </AppText>
        ) : null}
        {isPassword ? (
          <Pressable
            onPress={() => setIsValueHidden((current) => !current)}
            accessibilityRole="button"
            accessibilityLabel={isValueHidden ? 'Show password' : 'Hide password'}
            hitSlop={8}
            style={styles.trailingButton}
          >
            <AppIcon
              name={isValueHidden ? 'visibility' : 'visibilityOff'}
              size={ICON_SIZE.medium}
              color={colors.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>
      {hasError ? (
        <View style={styles.messageRow} accessibilityLiveRegion="polite">
          <AppIcon name="error" size={ICON_SIZE.small} color={colors.danger} />
          <AppText variant="footnote" tone="danger" style={styles.messageText}>
            {errorMessage}
          </AppText>
        </View>
      ) : helperText ? (
        <AppText variant="footnote" tone="secondary">
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: SPACING.sm },
  field: {
    minHeight: TOUCH_TARGET.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  input: {
    flex: 1,
    paddingVertical: SPACING.md,
    outlineStyle: 'none',
  } as object,
  trailingButton: {
    width: TOUCH_TARGET.minimum,
    height: TOUCH_TARGET.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -SPACING.sm,
  },
  messageRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  messageText: { flex: 1 },
});
