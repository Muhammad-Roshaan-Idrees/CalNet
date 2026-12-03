import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/hooks/use-app-theme';
import { SCREEN_GUTTER, SPACING, TAB_BAR_HEIGHT } from '@/theme';

type HeroScreenProps = {
  hero: ReactNode;
  tone?: 'brand' | 'deep';
  children: ReactNode;
};

/** A tab root whose top is a deep, edge-to-edge brand surface that scrolls with the page. */
export function HeroScreen({ hero, tone = 'brand', children }: HeroScreenProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const backgroundColor = tone === 'brand' ? colors.hero : colors.heroDeep;

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      {isFocused ? <StatusBar style="light" /> : null}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + Math.max(insets.bottom, SPACING.md) + SPACING.xl }}
      >
        <View style={[styles.hero, { backgroundColor, paddingTop: insets.top + SPACING.md }]}>
          {/* Keeps the colour when the page is pulled down on iOS. */}
          <View style={[styles.overscroll, { backgroundColor }]} />
          {hero}
        </View>
        <View style={styles.body}>{children}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hero: {
    paddingHorizontal: SCREEN_GUTTER,
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  overscroll: { position: 'absolute', top: -600, left: 0, right: 0, height: 600 },
  body: { paddingHorizontal: SCREEN_GUTTER, paddingTop: SPACING.xl, gap: SPACING.xxl },
});
