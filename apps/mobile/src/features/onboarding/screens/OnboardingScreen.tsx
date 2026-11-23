import { StatusBar } from 'expo-status-bar';
import { ArrowRight } from 'lucide-react-native';
import { useCallback, useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  scrollTo,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { BrandLockup } from '@/components/brand/BrandLockup';
import { haptics } from '@/lib/haptics';
import { AppButton, AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { radius, spacing } from '@/theme';

import { PageIndicator } from '../components/PageIndicator';
import { SlideCard } from '../components/SlideCard';
import { useOnboarding } from '../onboarding-context';
import { ONBOARDING_SLIDES, type OnboardingSlide } from '../slides';

const GUTTER = spacing['2xl'];
const LAST_PAGE_INDEX = ONBOARDING_SLIDES.length - 1;
const BOTTOM_BAR_MIN_HEIGHT = 132;

export function OnboardingScreen() {
  const { colors, isDark } = useAppTheme();
  const { complete } = useOnboarding();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const position = useSharedValue(0);
  const settledPage = useSharedValue(0);
  const [pageIndex, setPageIndex] = useState(0);

  const handlePageChange = useCallback((nextPage: number) => {
    setPageIndex(nextPage);
    haptics.selection();
  }, []);

  const handleScroll = useAnimatedScrollHandler((event) => {
    position.value = event.contentOffset.x / width;
    const nearestPage = Math.round(position.value);
    if (nearestPage !== settledPage.value) {
      settledPage.value = nearestPage;
      scheduleOnRN(handlePageChange, nearestPage);
    }
  });

  const scrollToPage = useCallback(
    (page: number) => {
      const x = page * width;
      const animated = !reduceMotion;
      scheduleOnUI(() => {
        'worklet';
        scrollTo(scrollRef, x, 0, animated);
      });
    },
    [reduceMotion, scrollRef, width],
  );

  // Card takes what's left after header, text block and bottom bar, within sane bounds.
  const cardHeight = Math.min(Math.max(height * 0.5, 280), 480);
  const cardWidth = width - GUTTER * 2;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={styles.header}>
        <BrandLockup size={30} />
        <LastPageFade position={position} visibleOn="others">
          <Pressable
            onPress={() => scrollToPage(LAST_PAGE_INDEX)}
            disabled={pageIndex === LAST_PAGE_INDEX}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Skip to the last page"
            style={({ pressed }) => [styles.skip, { opacity: pressed ? 0.6 : 1 }]}
          >
            <AppText weight="semibold" color={colors.muted}>
              Skip
            </AppText>
          </Pressable>
        </LastPageFade>
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.pager}
      >
        {ONBOARDING_SLIDES.map((slide, slideIndex) => (
          <Page
            key={slide.key}
            slide={slide}
            index={slideIndex}
            position={position}
            width={width}
            cardWidth={cardWidth}
            cardHeight={cardHeight}
          />
        ))}
      </Animated.ScrollView>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.lg }]}>
        {/* Slides 1-3: dots + next */}
        <LastPageFade position={position} visibleOn="others" style={styles.row} interactive={pageIndex !== LAST_PAGE_INDEX}>
          <PageIndicator count={ONBOARDING_SLIDES.length} position={position} activeIndex={pageIndex} />
          <Pressable
            onPress={() => scrollToPage(Math.min(pageIndex + 1, LAST_PAGE_INDEX))}
            accessibilityRole="button"
            accessibilityLabel="Next page"
            style={({ pressed }) => [
              styles.next,
              { backgroundColor: colors.primary, transform: [{ scale: pressed ? 0.94 : 1 }] },
            ]}
          >
            <ArrowRight size={24} color={colors.onPrimary} strokeWidth={2.25} />
          </Pressable>
        </LastPageFade>

        {/* Last slide: the two real choices */}
        <LastPageFade
          position={position}
          visibleOn="last"
          style={[styles.final, { bottom: insets.bottom + spacing.lg }]}
          interactive={pageIndex === LAST_PAGE_INDEX}
        >
          <AppButton title="Get started" onPress={() => complete('sign-up')} />
          <Pressable
            onPress={() => complete('sign-in')}
            accessibilityRole="button"
            style={({ pressed }) => [styles.secondary, { opacity: pressed ? 0.6 : 1 }]}
          >
            <AppText weight="semibold" color={colors.primary}>
              I already have an account
            </AppText>
          </Pressable>
        </LastPageFade>
      </View>
    </View>
  );
}

type PageProps = {
  slide: OnboardingSlide;
  index: number;
  position: SharedValue<number>;
  width: number;
  cardWidth: number;
  cardHeight: number;
};

function Page({ slide, index, position, width, cardWidth, cardHeight }: PageProps) {
  const { colors } = useAppTheme();
  const reduceMotion = useReducedMotion();

  // Text arrives a beat behind the card: fades and drifts in from the swipe direction.
  const textStyle = useAnimatedStyle(() => {
    const offset = position.value - index;
    return {
      opacity: interpolate(Math.abs(offset), [0, 0.6], [1, 0], 'clamp'),
      // Reduce Motion: cross-fade only, no drift.
      transform: [{ translateX: reduceMotion ? 0 : offset * -40 }],
    };
  });

  return (
    <View style={[styles.page, { width }]}>
      <SlideCard
        slide={slide}
        index={index}
        position={position}
        width={cardWidth}
        height={cardHeight}
      />
      <Animated.View style={[styles.text, textStyle]}>
        <AppText variant="3xl" weight="extrabold" color={colors.text} style={styles.title}>
          {slide.title}
        </AppText>
        <AppText variant="md" color={colors.muted} style={styles.body}>
          {slide.body}
        </AppText>
      </Animated.View>
    </View>
  );
}

type LastPageFadeProps = {
  position: SharedValue<number>;
  /** Which pages this content belongs to; it cross-fades as the last page arrives. */
  visibleOn: 'last' | 'others';
  interactive?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

function LastPageFade({ position, visibleOn, interactive = true, style, children }: LastPageFadeProps) {
  const animatedStyle = useAnimatedStyle(() => {
    const lastPageProgress = interpolate(
      position.value,
      [LAST_PAGE_INDEX - 0.6, LAST_PAGE_INDEX],
      [0, 1],
      'clamp',
    );
    const visibility = visibleOn === 'last' ? lastPageProgress : 1 - lastPageProgress;
    return { opacity: visibility, transform: [{ translateY: (1 - visibility) * 12 }] };
  });

  return (
    <Animated.View
      style={[style, animatedStyle]}
      pointerEvents={interactive ? 'auto' : 'none'}
      aria-hidden={!interactive}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    height: 56,
    paddingHorizontal: GUTTER,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skip: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  pager: {
    flex: 1,
  },
  page: {
    paddingHorizontal: GUTTER,
    paddingTop: spacing.sm,
  },
  text: {
    marginTop: spacing['3xl'],
    paddingRight: spacing['2xl'],
  },
  title: {
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  body: {
    marginTop: spacing.md,
    lineHeight: 24,
    maxWidth: 340,
  },
  bottom: {
    minHeight: BOTTOM_BAR_MIN_HEIGHT,
    paddingHorizontal: GUTTER,
    justifyContent: 'flex-end',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  next: {
    width: 60,
    height: 60,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  final: {
    position: 'absolute',
    left: GUTTER,
    right: GUTTER,
    gap: spacing.xs,
  },
  secondary: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
