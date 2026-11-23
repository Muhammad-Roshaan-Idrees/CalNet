import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { useId, useState, type ComponentRef, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import Animated from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/use-app-theme';
import { useShake } from '@/hooks/use-shake';
import { radius, spacing, typography } from '@/theme';

import { AppText } from './AppText';

type AppInputProps = TextInputProps & {
  ref?: Ref<ComponentRef<typeof TextInput>>;
  label?: string;
  /** Guidance shown under the field until there is an error. */
  helperText?: string;
  error?: string;
  /** Password field with a show/hide control. */
  isPassword?: boolean;
  /** Icon inside the field, before the text. Decorative. */
  leadingIcon?: LucideIcon;
  /** Unit shown inside the field after the value, e.g. "cm". */
  unit?: string;
};

export function AppInput({
  ref,
  label,
  helperText,
  error,
  isPassword = false,
  leadingIcon: LeadingIcon,
  unit,
  style,
  onFocus,
  onBlur,
  ...props
}: AppInputProps) {
  const { colors } = useAppTheme();
  const messageId = useId();
  const [isFocused, setIsFocused] = useState(false);
  const shakeStyle = useShake(Boolean(error));
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const borderColor = error ? colors.danger : isFocused ? colors.primary : colors.borderStrong;
  const message = error ?? helperText;
  const VisibilityIcon = isPasswordVisible ? EyeOff : Eye;

  return (
    <View style={styles.container}>
      {label && (
        <AppText variant="sm" weight="semibold">
          {label}
        </AppText>
      )}

      <Animated.View
        style={[
          shakeStyle,
          styles.field,
          { borderColor, backgroundColor: colors.surface, borderWidth: isFocused || error ? 1.5 : 1 },
        ]}
      >
        {LeadingIcon && (
          <View style={styles.leading} aria-hidden>
            <LeadingIcon size={20} color={isFocused ? colors.primary : colors.muted} />
          </View>
        )}
        <TextInput
          ref={ref}
          {...props}
          secureTextEntry={isPassword && !isPasswordVisible}
          placeholderTextColor={colors.muted}
          accessibilityLabel={props.accessibilityLabel ?? label}
          accessibilityHint={message}
          aria-invalid={Boolean(error)}
          aria-describedby={message ? messageId : undefined}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, LeadingIcon && styles.inputWithLeading, { color: colors.text }, style]}
        />
        {unit && (
          <AppText color={colors.muted} style={styles.unit} aria-hidden>
            {unit}
          </AppText>
        )}
        {isPassword && (
          <Pressable
            onPress={() => setIsPasswordVisible((visible) => !visible)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={isPasswordVisible ? 'Hide password' : 'Show password'}
            style={styles.accessory}
          >
            <VisibilityIcon size={20} color={colors.muted} />
          </Pressable>
        )}
      </Animated.View>

      {message && (
        <AppText
          nativeID={messageId}
          variant="xs"
          color={error ? colors.danger : colors.muted}
          accessibilityLiveRegion={error ? 'polite' : 'none'}
        >
          {message}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    width: '100%',
  },
  field: {
    minHeight: 52,
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 50,
    paddingHorizontal: spacing.lg,
    fontSize: typography.sizes.md,
    fontFamily: typography.families.body,
  },
  leading: {
    paddingLeft: spacing.lg,
  },
  inputWithLeading: {
    paddingLeft: spacing.md,
  },
  unit: {
    paddingRight: spacing.lg,
  },
  accessory: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
