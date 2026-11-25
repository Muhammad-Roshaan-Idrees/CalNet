import { Pressable, StyleSheet } from 'react-native';

import { TOUCH_TARGET } from '@/theme';

import { AppText } from './AppText';

type AppTextButtonProps = {
  label: string;
  onPress: () => void;
  tone?: 'brand' | 'secondary' | 'danger';
  isDisabled?: boolean;
};

/** Low-emphasis inline action ("Forgot password?", "Resend"). Keeps a 44pt hit area. */
export function AppTextButton({ label, onPress, tone = 'brand', isDisabled = false }: AppTextButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled }}
      hitSlop={8}
      style={({ pressed }) => [styles.base, { opacity: isDisabled ? 0.45 : pressed ? 0.6 : 1 }]}
    >
      <AppText variant="footnoteStrong" tone={tone}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: TOUCH_TARGET.minimum, justifyContent: 'center' },
});
