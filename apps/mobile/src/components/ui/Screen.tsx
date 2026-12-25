import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/hooks/use-app-theme';
import { SCREEN_GUTTER, SPACING, TAB_BAR_HEIGHT } from '@/theme';

type ScreenProps = {
  children: ReactNode;
  /**
   * Pinned bottom area for the primary action (Fitts's law: thumb zone, always reachable
   * even when the content scrolls).
   */
  footer?: ReactNode;
  /** Set when a native stack header already sits above the screen. */
  hasNativeHeader?: boolean;
  /** Set for tab roots so content clears the tab bar. */
  isTabRoot?: boolean;
  isScrollable?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
};

export function Screen({
  children,
  footer,
  hasNativeHeader = false,
  isTabRoot = false,
  isScrollable = true,
  contentStyle,
}: ScreenProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const topPadding = hasNativeHeader ? SPACING.lg : insets.top + SPACING.sm;
  // Tab roots clear the floating tab bar (see PillTabBar).
  const bottomPadding = footer
    ? SPACING.xl
    : isTabRoot
      ? TAB_BAR_HEIGHT + Math.max(insets.bottom, SPACING.md) + SPACING.xl
      : insets.bottom + SPACING.xl;

  const content = isScrollable ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior={hasNativeHeader ? 'automatic' : 'never'}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPadding, paddingBottom: bottomPadding },
        contentStyle,
      ]}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill, { paddingTop: topPadding, paddingBottom: bottomPadding }, contentStyle]}>
      {children}
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.fill, { backgroundColor: colors.background }]}
    >
      {content}
      {!hasNativeHeader && insets.top > 0 ? (
        <View
          pointerEvents="none"
          style={[
            styles.statusBarScrim,
            { height: insets.top, backgroundColor: colors.background },
          ]}
        />
      ) : null}
      {footer ? (
        <View
          style={[
            styles.footer,
            {
              paddingBottom: insets.bottom + SPACING.md,
              backgroundColor: colors.background,
              borderTopColor: colors.border,
            },
          ]}
        >
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: SCREEN_GUTTER, gap: SPACING.xl, flexGrow: 1 },
  statusBarScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  footer: {
    paddingHorizontal: SCREEN_GUTTER,
    paddingTop: SPACING.md,
    gap: SPACING.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});