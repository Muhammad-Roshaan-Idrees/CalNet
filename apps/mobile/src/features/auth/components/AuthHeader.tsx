import { router, useCanGoBack } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { radius, spacing } from '@/theme';

import { SetupProgress, type SetupStep } from './SetupProgress';

type AuthHeaderProps = {
  step: SetupStep;
};

/** Back button (only when there is somewhere to go back to) and setup progress. */
export function AuthHeader({ step }: AuthHeaderProps) {
  const { colors } = useAppTheme();
  const canGoBack = useCanGoBack();

  return (
    <View style={styles.header}>
      {canGoBack && (
        <Pressable
          onPress={() => router.back()}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={({ pressed }) => [
            styles.back,
            { borderColor: colors.border, backgroundColor: colors.surface },
            pressed && styles.pressed,
          ]}
        >
          <ChevronLeft size={22} color={colors.text} />
        </Pressable>
      )}
      <SetupProgress current={step} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});
