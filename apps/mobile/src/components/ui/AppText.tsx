
import { Text, type TextProps, StyleSheet } from 'react-native';
import { lightColors, typography } from '@/theme';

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
  color = lightColors.text,
  align = 'left',
  style,
  ...props
}: AppTextProps) {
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
      style={[
        styles.text,
        {
          fontSize: typography.sizes[variant],
          fontFamily,
          color,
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
