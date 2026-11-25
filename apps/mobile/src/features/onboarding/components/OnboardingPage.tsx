import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { AppIcon, type IconName } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY, RADIUS, SPACING } from '@/theme';

import type { OnboardingSlide, OnboardingSlideId } from '../data/onboarding-slides';
import { PARALLAX, PHOTO_BLEED, PHOTO_OFFCENTRE_SCALE, slideDistance } from '../lib/slide-motion';
import { cardStyles } from './cards/card-styles';
import { ExpertCard } from './cards/ExpertCard';
import { NutritionCard } from './cards/NutritionCard';
import { WorkoutCard } from './cards/WorkoutCard';
import { ParallaxLayer } from './ParallaxLayer';
import { PhotoShade } from './PhotoShade';

/** Gap between the photo card and the screen edge. */
export const PHOTO_INSET = 10;
export const PHOTO_RADIUS = 32;
/** Space at the top of the photo kept clear for the progress bar and buttons. */
export const PHOTO_HEADER_HEIGHT = 76;

const PINS: Record<OnboardingSlideId, { icon: IconName; label: string }> = {
  nutrition: { icon: 'nutrition', label: 'Lunch logged · 520 kcal' },
  fitness: { icon: 'fire', label: '318 kcal burned' },
  experts: { icon: 'verified', label: 'Verified professionals' },
};

type OnboardingPageProps = {
  slide: OnboardingSlide;
  index: number;
  width: number;
  photoHeight: number;
  /** Pager position in pages. */
  progress: SharedValue<number>;
  /** 0 → 1 once, when the screen first appears after the splash. */
  entrance: SharedValue<number>;
  isActive: boolean;
  /** Parallax off when the user prefers reduced motion. */
  motionScale: number;
};

export function OnboardingPage({
  slide,
  index,
  width,
  photoHeight,
  progress,
  entrance,
  isActive,
  motionScale,
}: OnboardingPageProps) {
  const { colors } = useAppTheme();
  const cardWidth = width - PHOTO_INSET * 2;
  const bleed = width * PHOTO_BLEED;

  const photoStyle = useAnimatedStyle(() => {
    const distance = slideDistance(progress.get(), index);
    return {
      transform: [
        { translateX: distance * width * PARALLAX.photo * motionScale },
        { scale: interpolate(Math.abs(distance), [0, 1], [1, 1 + (PHOTO_OFFCENTRE_SCALE - 1) * motionScale], 'clamp') },
      ],
    };
  });

  const layer = { index, width, progress, entrance, motionScale };

  const pin = PINS[slide.id];

  return (
    <View style={{ width }}>
      <View style={[styles.photoCard, { width: cardWidth, height: photoHeight, backgroundColor: colors.surfaceMuted }]}>
        <Animated.View
          // Decorative and non-interactive: on web this also stops the browser's native image drag
          // from stealing the swipe.
          pointerEvents="none"
          style={[styles.photoLayer, { left: -bleed, right: -bleed }, photoStyle]}
        >
          <Image
            source={slide.photo}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition={slide.photoPosition}
            accessibilityLabel={slide.photoDescription}
            accessibilityRole="image"
          />
        </Animated.View>
        <PhotoShade />

        <ParallaxLayer {...layer} factor={PARALLAX.pin} entranceStart={0.5} style={styles.pin}>
          <View style={cardStyles.pin}>
            <AppIcon name={pin.icon} size={13} color="#FFFFFF" />
            <Text style={cardStyles.pinText}>{pin.label}</Text>
          </View>
        </ParallaxLayer>

        <ParallaxLayer {...layer} factor={PARALLAX.card} entranceStart={0.35} style={styles.card}>
          {renderCard(slide.id, isActive)}
        </ParallaxLayer>
      </View>

      <View style={styles.copy}>
        <ParallaxLayer {...layer} factor={PARALLAX.eyebrow} entranceStart={0.1} style={styles.eyebrow}>
          <Text style={[styles.eyebrowIndex, { color: colors.accent }]}>{String(index + 1).padStart(2, '0')}</Text>
          <View style={[styles.eyebrowRule, { backgroundColor: colors.borderStrong }]} />
          <Text style={[styles.eyebrowLabel, { color: colors.textTertiary }]}>{slide.eyebrow}</Text>
        </ParallaxLayer>
        <ParallaxLayer {...layer} factor={PARALLAX.headline} entranceStart={0.2}>
          <Text
            style={[styles.headline, { color: colors.textPrimary }]}
            accessibilityRole="header"
            maxFontSizeMultiplier={1.25}
          >
            {slide.headline.map((segment) => (
              <Text key={segment.text} style={segment.isHighlighted ? { color: colors.accent } : undefined}>
                {segment.text}
              </Text>
            ))}
          </Text>
        </ParallaxLayer>
        <ParallaxLayer {...layer} factor={PARALLAX.body} entranceStart={0.3}>
          <Text style={[styles.body, { color: colors.textSecondary }]} maxFontSizeMultiplier={1.35}>
            {slide.body}
          </Text>
        </ParallaxLayer>
      </View>
    </View>
  );
}

function renderCard(slideId: OnboardingSlideId, isActive: boolean) {
  switch (slideId) {
    case 'nutrition':
      return <NutritionCard isActive={isActive} />;
    case 'fitness':
      return <WorkoutCard isActive={isActive} />;
    case 'experts':
      return <ExpertCard isActive={isActive} />;
  }
}

const styles = StyleSheet.create({
  photoCard: {
    marginHorizontal: PHOTO_INSET,
    borderRadius: PHOTO_RADIUS,
    overflow: 'hidden',
  },
  photoLayer: { position: 'absolute', top: 0, bottom: 0 },
  pin: { position: 'absolute', top: PHOTO_HEADER_HEIGHT + SPACING.xs, right: SPACING.lg },
  card: { position: 'absolute', left: SPACING.lg, bottom: SPACING.lg },
  copy: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.xl, gap: SPACING.md },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  eyebrowIndex: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 12, lineHeight: 16, letterSpacing: 0.4 },
  eyebrowRule: { width: 18, height: 1.5, borderRadius: RADIUS.pill },
  eyebrowLabel: {
    fontFamily: FONT_FAMILY.bodyBold,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  headline: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 30, lineHeight: 36, letterSpacing: -0.9 },
  body: { fontFamily: FONT_FAMILY.bodyRegular, fontSize: 16, lineHeight: 24 },
});
