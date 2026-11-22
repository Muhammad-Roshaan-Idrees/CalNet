import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';

import { AppText } from './AppText';

type AppTextButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  /** `link` navigates somewhere; `button` performs an action. */
  role?: 'link' | 'button';
  tone?: 'primary' | 'muted';
};

/**
 * A text-only action with a full 44pt touch target. Use instead of tappable inline text,
 * which leaves a target as small as the line of text.
 */
export function AppTextButton({
  title,
  role = 'button',
  tone = 'primary',
  disabled,
  ...props
}: AppTextButtonProps) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      {...props}
      disabled={disabled}
      accessibilityRole={role}
      accessibilityState={{ disabled: Boolean(disabled) }}
      hitSlop={4}
      style={({ pressed }) => [
        styles.button,
        // Muted tone already reads as inactive; dimming it further would fail contrast.
        { opacity: disabled ? (tone === 'muted' ? 1 : 0.5) : pressed ? 0.6 : 1 },
      ]}
    >
      <AppText variant="sm" weight="semibold" color={tone === 'primary' ? colors.primary : colors.muted}>
        {title}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
});
