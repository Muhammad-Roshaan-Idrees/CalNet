
import {
  TextInput,
  View,
  StyleSheet,
  type TextInputProps,
} from 'react-native';
import { AppText } from './AppText';
import { lightColors, radius, spacing } from '@/theme';

type AppInputProps = TextInputProps & {
  label?: string;
  error?: string;
};

export function AppInput({
  label,
  error,
  style,
  ...props
}: AppInputProps) {
  return (
    <View style={styles.container}>
      {label && (
        <AppText variant="sm" weight="semibold">
          {label}
        </AppText>
      )}

      <TextInput
        {...props}
        placeholderTextColor={lightColors.muted}
        accessibilityLabel={props.accessibilityLabel ?? label}
        style={[
          styles.input,
          {
            borderColor: error
              ? lightColors.coral
              : lightColors.border,
          },
          style,
        ]}
      />

      {error && (
        <AppText variant="xs" color={lightColors.coral}>
          {error}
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
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: 16,
    fontFamily: 'DMSans',
    color: lightColors.text,
    backgroundColor: lightColors.surface,
  },
});
