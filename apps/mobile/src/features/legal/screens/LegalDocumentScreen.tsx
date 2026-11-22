import { router, useCanGoBack, useLocalSearchParams } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { spacing } from '@/theme';

import { isLegalDocumentKey, LEGAL_DOCUMENTS } from '../legal-documents';

export function LegalDocumentScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const canGoBack = useCanGoBack();
  const { document } = useLocalSearchParams<{ document: string }>();
  const legalDocument = isLegalDocumentKey(document) ? LEGAL_DOCUMENTS[document] : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => (canGoBack ? router.back() : router.replace('/'))}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={styles.back}
        >
          <ChevronLeft size={26} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing['2xl'] }]}
      >
        <AppText variant="3xl" weight="extrabold" style={styles.title}>
          {legalDocument?.title ?? 'Document not found'}
        </AppText>
        {legalDocument?.body.map((paragraph) => (
          <AppText key={paragraph} color={colors.muted} style={styles.paragraph}>
            {paragraph}
          </AppText>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    height: 52,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing['2xl'],
    gap: spacing.lg,
  },
  title: {
    lineHeight: 36,
    letterSpacing: -0.5,
    marginBottom: spacing.sm,
  },
  paragraph: {
    lineHeight: 24,
  },
});
