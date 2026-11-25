import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY, RADIUS, SPACING } from '@/theme';

import { OTP_LENGTH, sanitizeOtp } from '../auth-schema';

type OtpInputProps = {
  value: string;
  onChange: (code: string) => void;
  /** Called once all digits are entered (typed, pasted or autofilled). */
  onComplete: (code: string) => void;
  errorMessage?: string | null;
  /** Bump to replay the shake after a wrong code. */
  errorKey?: number;
  isDisabled?: boolean;
};

/**
 * Six boxes backed by one hidden field, so paste, SMS/email autofill ("one-time code") and
 * the system keyboard all work. A wrong code shakes the row and clears it.
 */
export function OtpInput({ value, onChange, onComplete, errorMessage, errorKey = 0, isDisabled = false }: OtpInputProps) {
  const { colors } = useAppTheme();
  const inputRef = useRef<TextInputInstance>(null);
  const [isFocused, setFocused] = useState(false);
  const shake = useSharedValue(0);
  const caret = useSharedValue(1);

  useEffect(() => {
    caret.set(withRepeat(withSequence(withTiming(0, { duration: 500 }), withTiming(1, { duration: 500 })), -1));
  }, [caret]);

  useEffect(() => {
    if (errorKey === 0) return;
    shake.set(
      withSequence(
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 70 }),
        withTiming(-6, { duration: 70 }),
        withTiming(6, { duration: 70 }),
        withTiming(0, { duration: 60 }),
      ),
    );
  }, [errorKey, shake]);

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));
  const caretStyle = useAnimatedStyle(() => ({ opacity: caret.get() }));

  const handleChange = (text: string) => {
    const code = sanitizeOtp(text);
    onChange(code);
    if (code.length === OTP_LENGTH) onComplete(code);
  };

  const activeIndex = Math.min(value.length, OTP_LENGTH - 1);
  const hasError = Boolean(errorMessage);

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => inputRef.current?.focus()}
        accessibilityRole="none"
        importantForAccessibility="no-hide-descendants"
        disabled={isDisabled}
      >
        <Animated.View style={[styles.row, rowStyle]}>
          {Array.from({ length: OTP_LENGTH }, (_, index) => {
            const digit = value[index] ?? '';
            const isActive = isFocused && index === activeIndex && value.length < OTP_LENGTH;
            const borderColor = hasError ? colors.danger : isActive || digit ? colors.primary : colors.border;
            return (
              <View
                key={index}
                style={[
                  styles.cell,
                  {
                    borderColor,
                    borderWidth: isActive || hasError ? 2 : 1,
                    backgroundColor: digit ? colors.surface : colors.surfaceMuted,
                  },
                ]}
              >
                {digit ? (
                  <AppText style={[styles.digit, { color: colors.textPrimary }]}>{digit}</AppText>
                ) : isActive ? (
                  <Animated.View style={[styles.caret, { backgroundColor: colors.primary }, caretStyle]} />
                ) : null}
              </View>
            );
          })}
        </Animated.View>
      </Pressable>

      {/* The real input sits over the boxes, invisible, so taps focus it and the OS can autofill it. */}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={!isDisabled}
        autoFocus
        keyboardType="number-pad"
        inputMode="numeric"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={OTP_LENGTH}
        caretHidden
        selectionColor="transparent"
        accessibilityLabel={`${OTP_LENGTH}-digit code`}
        style={styles.hiddenInput}
      />

      {hasError ? (
        <AppText variant="footnote" tone="danger" align="center" accessibilityLiveRegion="polite">
          {errorMessage}
        </AppText>
      ) : null}
    </View>
  );
}

const CELL_HEIGHT = 58;

const styles = StyleSheet.create({
  container: { gap: SPACING.md },
  row: { flexDirection: 'row', gap: SPACING.sm },
  cell: {
    flex: 1,
    height: CELL_HEIGHT,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: { fontFamily: FONT_FAMILY.displayBold, fontSize: 24, lineHeight: 30, fontVariant: ['tabular-nums'] },
  caret: { width: 2, height: 24, borderRadius: 1 },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: CELL_HEIGHT,
    opacity: 0.011,
    color: 'transparent',
  },
});
