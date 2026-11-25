import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { MARK_ASPECT_RATIO, MARK_SOURCE } from '@/components/brand/logo-asset';
import { useAppTheme } from '@/hooks/use-app-theme';
import { EASING, FONT_FAMILY, RADIUS, SPACING, TOUCH_TARGET } from '@/theme';

import { OnboardingCta } from '../components/OnboardingCta';
import { OnboardingPage, PHOTO_HEADER_HEIGHT, PHOTO_INSET } from '../components/OnboardingPage';
import { OnboardingProgressBar } from '../components/OnboardingProgressBar';
import { ONBOARDING_SLIDES } from '../data/onboarding-slides';
import { useOnboarding } from '../providers/onboarding-provider';

const LAST_INDEX = ONBOARDING_SLIDES.length - 1;
/** Height kept below the photo for the eyebrow, headline and body. */
const COPY_RESERVED_HEIGHT = 222;
const PHOTO_MIN_HEIGHT = 280;
const PHOTO_MAX_HEIGHT = 560;
const ENTRANCE_DURATION = 1100;

/**
 * First-launch introduction: three swipeable slides (Nutrition, Fitness, Expert care).
 * A single scroll position drives every layer (progress line, photo parallax, floating
 * cards and text) so the screen moves with the finger. Shown once per device.
 */
export function OnboardingScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isReducedMotion = useReducedMotion();
  const { completeOnboarding } = useOnboarding();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const progress = useSharedValue(0);
  const entrance = useSharedValue(isReducedMotion ? 1 : 0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pagerHeight, setPagerHeight] = useState(0);

  const isLastSlide = activeIndex === LAST_INDEX;
  const motionScale = isReducedMotion ? 0 : 1;
  const photoTop = insets.top + SPACING.xs;
  const photoHeight = Math.min(
    PHOTO_MAX_HEIGHT,
    Math.max(PHOTO_MIN_HEIGHT, pagerHeight - photoTop - COPY_RESERVED_HEIGHT),
  );

  useEffect(() => {
    if (isReducedMotion) return;
    entrance.set(withTiming(1, { duration: ENTRANCE_DURATION, easing: Easing.bezier(...EASING.enter) }));
  }, [entrance, isReducedMotion]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      if (width === 0) return;
      const position = event.contentOffset.x / width;
      progress.set(position);
      const nearest = Math.round(position);
      // Settle the active slide as soon as it is mostly in view, not only when the swipe ends.
      if (Math.abs(position - nearest) < 0.35) scheduleOnRN(setActiveIndex, nearest);
    },
  });

  const finishOnboarding = async (destination: '/sign-up' | '/sign-in') => {
    await completeOnboarding();
    router.replace(destination);
  };

  const handleContinue = () => {
    if (isLastSlide) {
      void finishOnboarding('/sign-up');
      return;
    }
    scrollRef.current?.scrollTo({ x: (activeIndex + 1) * width, animated: true });
  };

  const skipStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [LAST_INDEX - 0.7, LAST_INDEX - 0.2], [1, 0], 'clamp'),
  }));
  const chromeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(entrance.get(), [0, 0.4], [0, 1], 'clamp'),
  }));
  const footerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(entrance.get(), [0.45, 0.9], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(entrance.get(), [0.45, 1], [16, 0], 'clamp') }],
  }));

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.pager} onLayout={(event: LayoutChangeEvent) => setPagerHeight(event.nativeEvent.layout.height)}>
        {pagerHeight > 0 ? (
          <Animated.ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            bounces={false}
            overScrollMode="never"
            showsHorizontalScrollIndicator={false}
            onScroll={scrollHandler}
            scrollEventThrottle={16}
            contentContainerStyle={{ paddingTop: photoTop }}
            accessibilityLabel="Introduction"
          >
            {ONBOARDING_SLIDES.map((slide, index) => (
              <OnboardingPage
                key={slide.id}
                slide={slide}
                index={index}
                width={width}
                photoHeight={photoHeight}
                progress={progress}
                entrance={entrance}
                isActive={index === activeIndex}
                motionScale={motionScale}
              />
            ))}
          </Animated.ScrollView>
        ) : null}

        {/* Fixed over the photo: it stays put while the slides move underneath. */}
        <Animated.View
          pointerEvents="box-none"
          style={[styles.chrome, { top: photoTop, left: PHOTO_INSET, right: PHOTO_INSET }, chromeStyle]}
        >
          <OnboardingProgressBar stepCount={ONBOARDING_SLIDES.length} progress={progress} />
          <View style={styles.chromeRow} pointerEvents="box-none">
            <View style={styles.brand}>
              <View style={styles.brandBadge}>
                <Image source={MARK_SOURCE} style={styles.brandMark} contentFit="contain" />
              </View>
              <Text style={styles.brandName}>CalNet</Text>
            </View>
            <Animated.View style={skipStyle} pointerEvents={isLastSlide ? 'none' : 'auto'}>
              <Pressable
                onPress={() => void finishOnboarding('/sign-up')}
                accessibilityRole="button"
                accessibilityLabel="Skip"
                accessibilityHint="Skips the introduction and goes to account creation"
                hitSlop={8}
                style={({ pressed }) => [styles.skip, pressed && styles.skipPressed]}
              >
                <Text style={styles.skipLabel}>Skip</Text>
              </Pressable>
            </Animated.View>
          </View>
        </Animated.View>
      </View>

      <Animated.View style={[styles.footer, { paddingBottom: insets.bottom + SPACING.sm }, footerStyle]}>
        <OnboardingCta progress={progress} lastIndex={LAST_INDEX} isLastSlide={isLastSlide} onPress={handleContinue} />
        <Pressable
          onPress={() => void finishOnboarding('/sign-in')}
          accessibilityRole="link"
          accessibilityLabel="I already have an account. Sign in"
          style={styles.signIn}
        >
          <Text style={[styles.signInText, { color: colors.textSecondary }]} maxFontSizeMultiplier={1.4}>
            Already have an account?{' '}
            <Text style={[styles.signInEmphasis, { color: colors.textPrimary }]}>Sign in</Text>
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const BADGE_SIZE = 30;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  pager: { flex: 1 },
  chrome: {
    position: 'absolute',
    height: PHOTO_HEADER_HEIGHT,
    paddingTop: 14,
    paddingHorizontal: SPACING.lg,
    gap: 14,
  },
  chromeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandBadge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMark: { width: 22, height: 22 / MARK_ASPECT_RATIO },
  brandName: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 16, letterSpacing: -0.3, color: '#FFFFFF' },
  skip: {
    minHeight: 32,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    backgroundColor: 'rgba(8, 30, 35, 0.32)',
  },
  skipPressed: { backgroundColor: 'rgba(8, 30, 35, 0.5)' },
  skipLabel: { fontFamily: FONT_FAMILY.bodySemiBold, fontSize: 13, lineHeight: 18, color: '#FFFFFF' },
  footer: { paddingHorizontal: SPACING.xl - SPACING.xs, paddingTop: SPACING.md, gap: SPACING.xxs },
  signIn: { minHeight: TOUCH_TARGET.minimum, alignItems: 'center', justifyContent: 'center' },
  signInText: { fontFamily: FONT_FAMILY.bodyRegular, fontSize: 14, lineHeight: 20 },
  signInEmphasis: { fontFamily: FONT_FAMILY.bodySemiBold },
});
