import { Pressable, StyleSheet, Text } from 'react-native';

import { FONT_FAMILY, RADIUS } from '@/theme';

import type { OnboardingPalette } from '../onboarding-tokens';

type OnboardingButtonProps = {
  label: string;
  onPress: () => void;
  palette: OnboardingPalette;
  accessibilityHint?: string;
};

const BUTTON_HEIGHT = 56;
const PRESSED_SCALE = 0.97;

/**
 * Vitalis primary pill. Onboarding-only until the shared `AppButton` moves to the
 * Vitalis theme; then this should be replaced by it.
 */
export function OnboardingButton({ label, onPress, palette, accessibilityHint }: OnboardingButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.buttonBackground, transform: [{ scale: pressed ? PRESSED_SCALE : 1 }] },
      ]}
    >
      <Text style={[styles.label, { color: palette.buttonText }]} maxFontSizeMultiplier={1.4}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: BUTTON_HEIGHT,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  label: { fontFamily: FONT_FAMILY.bodySemiBold, fontSize: 16, lineHeight: 22 },
});
