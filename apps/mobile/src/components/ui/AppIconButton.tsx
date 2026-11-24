import { Pressable, StyleSheet } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, TOUCH_TARGET } from '@/theme';

import { AppIcon, ICON_SIZE, type IconName } from './AppIcon';

type AppIconButtonProps = {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  variant?: 'plain' | 'filled' | 'tonal';
  isDisabled?: boolean;
};

export function AppIconButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'plain',
  isDisabled = false,
}: AppIconButtonProps) {
  const { colors } = useAppTheme();
  const background = { plain: 'transparent', filled: colors.primary, tonal: colors.primarySoft }[variant];
  const foreground = { plain: colors.textPrimary, filled: colors.onPrimary, tonal: colors.onPrimarySoft }[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled }}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: background, opacity: isDisabled ? 0.4 : pressed ? 0.6 : 1 },
      ]}
    >
      <AppIcon name={icon} size={ICON_SIZE.medium} color={foreground} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: TOUCH_TARGET.minimum,
    height: TOUCH_TARGET.minimum,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
