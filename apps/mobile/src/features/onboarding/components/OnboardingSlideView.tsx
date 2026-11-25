import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FONT_FAMILY, SPACING } from '@/theme';

import type { OnboardingSlide } from '../data/onboarding-slides';
import type { OnboardingPalette } from '../onboarding-tokens';

type OnboardingSlideViewProps = {
  slide: OnboardingSlide;
  palette: OnboardingPalette;
  width: number;
  /** Visible pager height; a horizontal list doesn't bound page height on its own. */
  height: number;
  /** The data chip shown over the photo's bottom edge. */
  chip: ReactNode;
};

/** Ideal photo height on a 390 × 844 screen; it shrinks first on shorter screens. */
const PHOTO_IDEAL_HEIGHT = 360;
const PHOTO_MIN_HEIGHT = 200;
const PHOTO_RADIUS = 28;
/** Clears the chip that hangs 28 below the photo, plus breathing room. */
const CHIP_CLEARANCE = 52;

/**
 * One onboarding page: photo with its data chip, then headline and body. A flexible
 * stack, so it adapts from iPhone SE to Pro Max and to large text sizes.
 */
export function OnboardingSlideView({ slide, palette, width, height, chip }: OnboardingSlideViewProps) {
  return (
    <View style={[styles.page, { width, height }]}>
      <View style={styles.photoFrame}>
        <View style={[styles.photoClip, { backgroundColor: palette.photoPlaceholder }]}>
          <Image
            source={slide.photo}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition={slide.photoPosition}
            accessibilityLabel={slide.photoDescription}
            accessibilityRole="image"
            transition={200}
          />
        </View>
        {chip}
      </View>

      <View style={styles.spacer} />

      <View style={styles.copy}>
        <Text style={[styles.headline, { color: palette.text }]} accessibilityRole="header" maxFontSizeMultiplier={1.3}>
          {slide.headline.map((segment) => (
            <Text key={segment.text} style={segment.isEmphasized ? styles.headlineEmphasis : undefined}>
              {segment.text}
            </Text>
          ))}
        </Text>
        <Text style={[styles.body, { color: palette.textMuted }]} maxFontSizeMultiplier={1.5}>
          {slide.body}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: SPACING.lg },
  photoFrame: {
    marginTop: SPACING.lg,
    flexGrow: 0,
    flexShrink: 1,
    flexBasis: PHOTO_IDEAL_HEIGHT,
    minHeight: PHOTO_MIN_HEIGHT,
  },
  photoClip: { flex: 1, borderRadius: PHOTO_RADIUS, overflow: 'hidden' },
  spacer: { flexGrow: 1, minHeight: CHIP_CLEARANCE },
  copy: { gap: SPACING.md },
  headline: {
    fontFamily: FONT_FAMILY.displayRegular,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  headlineEmphasis: { fontFamily: FONT_FAMILY.displayBold },
  body: { fontFamily: FONT_FAMILY.bodyRegular, fontSize: 16, lineHeight: 24 },
});
