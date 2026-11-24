import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING } from '@/theme';

import { AppButton } from './AppButton';
import { AppIcon, ICON_SIZE, type IconName } from './AppIcon';
import { AppText } from './AppText';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  message: string;
  actionLabel?: string;
  onActionPress?: () => void;
};

export function EmptyState({ icon, title, message, actionLabel, onActionPress }: EmptyStateProps) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
        <AppIcon name={icon} size={ICON_SIZE.large} color={colors.onPrimarySoft} />
      </View>
      <View style={styles.text}>
        <AppText variant="heading" align="center">
          {title}
        </AppText>
        <AppText variant="callout" tone="secondary" align="center">
          {message}
        </AppText>
      </View>
      {actionLabel && onActionPress ? (
        <AppButton label={actionLabel} onPress={onActionPress} variant="tonal" size="medium" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: SPACING.lg, paddingVertical: SPACING.xxl, paddingHorizontal: SPACING.lg },
  iconCircle: { width: 56, height: 56, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  text: { gap: SPACING.xs, maxWidth: 300 },
});
