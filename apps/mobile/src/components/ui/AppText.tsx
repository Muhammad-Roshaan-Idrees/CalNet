
import { Text, type TextProps, StyleSheet } from 'react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { typography } from '@/theme';

/** Headlines grow with the system text size, but capped so a 36pt title can't overflow. */
const DISPLAY_SIZE_THRESHOLD = 24;
const DISPLAY_MAX_SCALE = 1.3;

type AppTextProps = TextProps & {
  variant?: keyof typeof typography.sizes;
  weight?: keyof typeof typography.weights;
  color?: string;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
};

export function AppText({
  children,
  variant = 'md',
  weight = 'regular',
  color,
  align = 'left',
  style,
  maxFontSizeMultiplier,
  ...props
}: AppTextProps) {
  const { colors } = useAppTheme();
  const fontFamily = {
    regular: 'DMSans',
    medium: 'DMSans-Medium',
    semibold: 'DMSans-SemiBold',
    bold: 'DMSans-Bold',
    extrabold: 'Manrope-ExtraBold',
  }[weight];

  return (
    <Text
      {...props}
      maxFontSizeMultiplier={
        maxFontSizeMultiplier ??
        (typography.sizes[variant] >= DISPLAY_SIZE_THRESHOLD ? DISPLAY_MAX_SCALE : undefined)
      }
      style={[
        styles.text,
        {
          fontSize: typography.sizes[variant],
          fontFamily,
          color: color ?? colors.text,
          textAlign: align,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    includeFontPadding: false,
  },
});
