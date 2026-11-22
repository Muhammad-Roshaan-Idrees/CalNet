import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { radius } from '@/theme';

import type { OnboardingSlide } from '../slides';

const PARALLAX = 0.22;

type SlideCardProps = {
  slide: OnboardingSlide;
  index: number;
  position: SharedValue<number>;
  width: number;
  height: number;
};

/** Photo card. The picture drifts slower than the page (parallax) so the swipe has depth. */
export function SlideCard({ slide, index, position, width, height }: SlideCardProps) {
  const { colors } = useAppTheme();
  const reduceMotion = useReducedMotion();

  const contentStyle = useAnimatedStyle(() => {
    // Reduce Motion: the page still slides with the finger, but the photo doesn't drift or zoom.
    if (reduceMotion) return { transform: [] };
    const offset = position.value - index; // -1 … 0 … 1
    return {
      transform: [
        { translateX: offset * width * PARALLAX },
        { scale: interpolate(Math.abs(offset), [0, 1], [1, 1.06], 'clamp') },
      ],
    };
  });

  return (
    <View style={[styles.card, { width, height, backgroundColor: colors.soft }]}>
      <Animated.View style={[styles.fill, contentStyle]}>
        {slide.image ? (
          <Image
            source={slide.image}
            style={styles.photo}
            contentFit="cover"
            transition={200}
            accessibilityIgnoresInvertColors
          />
        ) : null}
      </Animated.View>
      {!slide.image && __DEV__ && (
        <AppText variant="xs" color={colors.muted} style={styles.brief}>
          Photo needed: {slide.photoBrief}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius['2xl'],
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  // Wider than the card so parallax never reveals an edge.
  photo: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '-15%',
    right: '-15%',
  },
  brief: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
  },
});
