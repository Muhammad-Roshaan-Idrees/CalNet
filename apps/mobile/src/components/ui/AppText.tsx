import { Text, type TextProps } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { TYPOGRAPHY, type ColorTokens, type TypographyVariant } from '@/theme';

export type TextTone = 'primary' | 'secondary' | 'tertiary' | 'brand' | 'danger' | 'success' | 'onPrimary';

const TONE_TO_TOKEN: Record<TextTone, keyof ColorTokens> = {
  primary: 'textPrimary',
  secondary: 'textSecondary',
  tertiary: 'textTertiary',
  brand: 'primary',
  danger: 'danger',
  success: 'success',
  onPrimary: 'onPrimary',
};

export type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  tone?: TextTone;
  align?: 'left' | 'center' | 'right';
  /** Fixed-width digits so changing numbers don't jitter. */
  isNumeric?: boolean;
};

export function AppText({
  variant = 'body',
  tone = 'primary',
  align,
  isNumeric = false,
  style,
  ...textProps
}: AppTextProps) {
  const { colors } = useAppTheme();
  return (
    <Text
      {...textProps}
      style={[
        TYPOGRAPHY[variant],
        { color: colors[TONE_TO_TOKEN[tone]] },
        align ? { textAlign: align } : null,
        isNumeric ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    />
  );
}
