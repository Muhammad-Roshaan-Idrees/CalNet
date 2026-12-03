import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/hooks/use-app-theme';
import { SCREEN_GUTTER, SPACING } from '@/theme';

import { AppIconButton } from './AppIconButton';
import { AppText } from './AppText';
import { Reveal } from './Reveal';

type BottomSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** Shows a back arrow before the title. */
  onBack?: () => void;
  children: ReactNode;
  /** Pinned primary action. */
  footer?: ReactNode;
  /** Keeps the sheet at full height (lists and search) instead of hugging its content. */
  isTall?: boolean;
};

/** A panel over the current screen for a short task. Tapping outside, or Back, closes it. */
export function BottomSheet({ isOpen, onClose, title, subtitle, onBack, children, footer, isTall = false }: BottomSheetProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={isOpen} transparent animationType="fade" statusBarTranslucent onRequestClose={onBack ?? onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close panel"
        />
        <Reveal style={[styles.panel, { backgroundColor: colors.background }, isTall ? styles.tall : styles.hug]}>
          <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />
          <View style={styles.header}>
            {onBack ? <AppIconButton icon="back" accessibilityLabel="Back" onPress={onBack} /> : null}
            <View style={styles.headerText}>
              <AppText variant="title" accessibilityRole="header" numberOfLines={1}>
                {title}
              </AppText>
              {subtitle ? (
                <AppText variant="footnote" tone="secondary" numberOfLines={1}>
                  {subtitle}
                </AppText>
              ) : null}
            </View>
            <AppIconButton icon="close" accessibilityLabel="Close" variant="tonal" onPress={onClose} />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={isTall ? styles.fill : styles.shrink}
            contentContainerStyle={[styles.content, { paddingBottom: footer ? SPACING.lg : insets.bottom + SPACING.xl }]}
          >
            {children}
          </ScrollView>
          {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom + SPACING.lg }]}>{footer}</View> : null}
        </Reveal>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  shrink: { flexGrow: 0, flexShrink: 1 },
  panel: { marginTop: 'auto', borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden' },
  tall: { height: '90%' },
  hug: { maxHeight: '90%' },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: SPACING.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SCREEN_GUTTER,
    paddingVertical: SPACING.md,
  },
  headerText: { flex: 1 },
  content: { paddingHorizontal: SCREEN_GUTTER, gap: SPACING.lg },
  footer: { paddingHorizontal: SCREEN_GUTTER, paddingTop: SPACING.sm },
});
