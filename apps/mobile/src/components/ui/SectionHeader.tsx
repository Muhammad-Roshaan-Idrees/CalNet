import { StyleSheet, View } from 'react-native';

import { SPACING } from '@/theme';

import { AppText } from './AppText';
import { AppTextButton } from './AppTextButton';

type SectionHeaderProps = {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
};

export function SectionHeader({ title, actionLabel, onActionPress }: SectionHeaderProps) {
  return (
    <View style={styles.row}>
      <AppText variant="heading" accessibilityRole="header" style={styles.title} numberOfLines={1}>
        {title}
      </AppText>
      {actionLabel && onActionPress ? <AppTextButton label={actionLabel} onPress={onActionPress} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    minHeight: 44,
    marginBottom: -SPACING.sm,
  },
  title: {
    flex: 1,
  },
});
