
import type { LucideIcon } from 'lucide-react-native';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableProps,
  type ViewStyle,
} from 'react-native';
import { AppText } from './AppText';
import { useAppTheme } from '@/hooks/use-app-theme';
import { radius, spacing } from '@/theme';

type AppButtonProps = Omit<PressableProps, 'style'> & {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline';
  loading?: boolean;
  fullWidth?: boolean;
  /** Icon after the label, e.g. an arrow for "continue" actions. */
  trailingIcon?: LucideIcon;
  style?: ViewStyle;
};

export function AppButton({
  title,
  variant = 'primary',
  loading = false,
  disabled = false,
  fullWidth = true,
  trailingIcon: TrailingIcon,
  style,
  ...props
}: AppButtonProps) {
  const { colors } = useAppTheme();
  const isDisabled = disabled || loading;

  const backgroundColor = {
    primary: colors.primary,
    secondary: colors.accentSoft,
    outline: 'transparent',
  }[variant];

  const textColor =
    variant === 'primary'
      ? colors.onPrimary
      : colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: colors.border,
          opacity: isDisabled ? 0.5 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.98 : 1 }],
          width: fullWidth ? '100%' : undefined,
        },
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          <AppText weight="semibold" color={textColor}>
            {title}
          </AppText>
          {TrailingIcon && <TrailingIcon size={20} color={textColor} strokeWidth={2.25} />}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
});
