import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY, RADIUS, SPACING, TOUCH_TARGET } from '@/theme';

import { ChipEntrance } from '../components/ChipEntrance';
import { ConsultationBookedChip } from '../components/chips/ConsultationBookedChip';
import { NutritionLogChip } from '../components/chips/NutritionLogChip';
import { WorkoutSetChip } from '../components/chips/WorkoutSetChip';
import { OnboardingButton } from '../components/OnboardingButton';
import { OnboardingProgress } from '../components/OnboardingProgress';
import { OnboardingSlideView } from '../components/OnboardingSlideView';
import { useOnboarding } from '../providers/onboarding-provider';
import { ONBOARDING_SLIDES, type OnboardingSlide, type OnboardingSlideId } from '../data/onboarding-slides';
import { DARK_ONBOARDING_PALETTE, LIGHT_ONBOARDING_PALETTE, type OnboardingPalette } from '../onboarding-tokens';

const LAST_SLIDE_INDEX = ONBOARDING_SLIDES.length - 1;

/**
 * First-launch introduction: three swipeable slides (Nutrition, Fitness, Experts).
 * Shown once per device; Skip, Get Started and Sign In all mark it as done.
 */
export function OnboardingScreen() {
  const router = useRouter();
  const { isDark } = useAppTheme();
  const palette = isDark ? DARK_ONBOARDING_PALETTE : LIGHT_ONBOARDING_PALETTE;
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isReducedMotion = useReducedMotion();
  const { completeOnboarding } = useOnboarding();
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pagerHeight, setPagerHeight] = useState(0);

  const isLastSlide = activeIndex === LAST_SLIDE_INDEX;

  const finishOnboarding = async (destination: '/sign-up' | '/sign-in') => {
    await completeOnboarding();
    router.replace(destination);
  };

  const handleContinue = () => {
    if (isLastSlide) {
      void finishOnboarding('/sign-up');
      return;
    }
    const nextIndex = activeIndex + 1;
    listRef.current?.scrollToIndex({ index: nextIndex, animated: !isReducedMotion });
    setActiveIndex(nextIndex);
  };

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setActiveIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.background, paddingTop: insets.top + SPACING.sm }]}>
      <View style={styles.header}>
        <OnboardingProgress stepCount={ONBOARDING_SLIDES.length} activeIndex={activeIndex} palette={palette} />
        <View style={styles.skipRow}>
          {isLastSlide ? null : (
            <Pressable
              onPress={() => void finishOnboarding('/sign-up')}
              accessibilityRole="button"
              accessibilityLabel="Skip"
              accessibilityHint="Skips the introduction and goes to account creation"
              style={({ pressed }) => [
                styles.skip,
                {
                  backgroundColor: palette.skipBackground,
                  borderColor: palette.skipBorder,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <Text style={[styles.skipLabel, { color: palette.text }]} maxFontSizeMultiplier={1.4}>
                Skip
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={ONBOARDING_SLIDES}
        keyExtractor={(slide) => slide.id}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        style={styles.pager}
        onLayout={(event) => setPagerHeight(event.nativeEvent.layout.height)}
        renderItem={({ item, index }) => (
          <OnboardingSlideView
            slide={item}
            palette={palette}
            width={width}
            height={pagerHeight}
            chip={<ChipEntrance isActive={index === activeIndex}>{renderChip(item.id, palette, index === activeIndex)}</ChipEntrance>}
          />
        )}
      />

      <View style={[styles.footer, { paddingBottom: insets.bottom + SPACING.sm }]}>
        <OnboardingButton
          label={isLastSlide ? 'Get Started' : 'Continue'}
          onPress={handleContinue}
          palette={palette}
          accessibilityHint={isLastSlide ? 'Creates your CalNet account' : 'Shows the next introduction slide'}
        />
        <Pressable
          onPress={() => void finishOnboarding('/sign-in')}
          accessibilityRole="link"
          accessibilityLabel="I already have an account. Sign In"
          style={styles.signIn}
        >
          <Text style={[styles.signInText, { color: palette.textMuted }]} maxFontSizeMultiplier={1.4}>
            I already have an account <Text style={[styles.signInEmphasis, { color: palette.text }]}>Sign In</Text>
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function renderChip(slideId: OnboardingSlideId, palette: OnboardingPalette, isActive: boolean) {
  switch (slideId) {
    case 'nutrition':
      return <NutritionLogChip palette={palette} isActive={isActive} />;
    case 'fitness':
      return <WorkoutSetChip isActive={isActive} />;
    case 'experts':
      return <ConsultationBookedChip palette={palette} isActive={isActive} />;
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: SPACING.lg, gap: SPACING.sm },
  skipRow: { height: TOUCH_TARGET.minimum, flexDirection: 'row', justifyContent: 'flex-end' },
  skip: {
    minHeight: TOUCH_TARGET.minimum,
    paddingHorizontal: 20,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  skipLabel: { fontFamily: FONT_FAMILY.bodySemiBold, fontSize: 15, lineHeight: 20 },
  pager: { flex: 1 },
  footer: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xl, gap: SPACING.xs },
  signIn: { minHeight: TOUCH_TARGET.minimum, alignItems: 'center', justifyContent: 'center' },
  signInText: { fontFamily: FONT_FAMILY.bodyRegular, fontSize: 14, lineHeight: 20 },
  signInEmphasis: { fontFamily: FONT_FAMILY.bodySemiBold },
});
