import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import { AppIcon } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY, RADIUS } from '@/theme';

const HEIGHT = 58;
const ARROW_SIZE = 42;

type OnboardingCtaProps = {
  /** Pager position in pages. */
  progress: SharedValue<number>;
  lastIndex: number;
  isLastSlide: boolean;
  onPress: () => void;
};

/**
 * The main button. Its label cross-fades from "Continue" to "Get started" as the last
 * slide swipes in, and the arrow turns to point up and onward.
 */
export function OnboardingCta({ progress, lastIndex, isLastSlide, onPress }: OnboardingCtaProps) {
  const { colors, isDark } = useAppTheme();
  // Leaf green on teal in light mode; a quiet tint on the mint button in dark mode.
  const arrowBackground = isDark ? 'rgba(5, 35, 26, 0.14)' : colors.accent;
  const press = useSharedValue(0);

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(press.get(), [0, 1], [1, 0.97]) }],
  }));
  const continueStyle = useAnimatedStyle(() => {
    const toLast = interpolate(progress.get(), [lastIndex - 0.6, lastIndex], [0, 1], 'clamp');
    return { opacity: 1 - toLast, transform: [{ translateY: -toLast * 12 }] };
  });
  const startStyle = useAnimatedStyle(() => {
    const toLast = interpolate(progress.get(), [lastIndex - 0.4, lastIndex], [0, 1], 'clamp');
    return { opacity: toLast, transform: [{ translateY: (1 - toLast) * 12 }] };
  });
  const arrowStyle = useAnimatedStyle(() => {
    const toLast = interpolate(progress.get(), [lastIndex - 1, lastIndex], [0, 1], 'clamp');
    return { transform: [{ rotate: `${toLast * -45}deg` }] };
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => press.set(withSpring(1, { duration: 180 }))}
      onPressOut={() => press.set(withSpring(0, { duration: 260 }))}
      accessibilityRole="button"
      accessibilityLabel={isLastSlide ? 'Get started' : 'Continue'}
      accessibilityHint={isLastSlide ? 'Creates your CalNet account' : 'Shows the next introduction slide'}
    >
      <Animated.View style={[styles.button, { backgroundColor: colors.primary }, buttonStyle]}>
        <View style={styles.labels}>
          <Animated.Text style={[styles.label, { color: colors.onPrimary }, continueStyle]}>Continue</Animated.Text>
          <Animated.Text style={[styles.label, styles.overlay, { color: colors.onPrimary }, startStyle]}>
            Get started
          </Animated.Text>
        </View>
        <Animated.View style={[styles.arrow, { backgroundColor: arrowBackground }, arrowStyle]}>
          <AppIcon name="arrowRight" size={18} color={colors.onPrimary} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: HEIGHT,
    borderRadius: RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 26,
    paddingRight: (HEIGHT - ARROW_SIZE) / 2,
  },
  labels: { flex: 1, height: 24, justifyContent: 'center' },
  label: { fontFamily: FONT_FAMILY.bodySemiBold, fontSize: 17, lineHeight: 24 },
  overlay: { position: 'absolute', left: 0, top: 0 },
  arrow: {
    width: ARROW_SIZE,
    height: ARROW_SIZE,
    borderRadius: ARROW_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
