import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';
import { RADIUS, SPACING, TOUCH_TARGET } from '@/theme';

import { AppIcon, ICON_SIZE, type IconName } from './AppIcon';
import { AppText } from './AppText';

type ListRowProps = {
  title: string;
  subtitle?: string;
  /** Right-aligned value, e.g. "320 kcal". */
  trailingText?: string;
  leadingIcon?: IconName;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  isDestructive?: boolean;
  accessibilityHint?: string;
};

export function ListRow({
  title,
  subtitle,
  trailingText,
  leadingIcon,
  leading,
  trailing,
  onPress,
  isDestructive = false,
  accessibilityHint,
}: ListRowProps) {
  const { colors } = useAppTheme();
  const accessibilityLabel = [title, subtitle, trailingText].filter(Boolean).join(', ');

  const body = (
    <>
      {leading ??
        (leadingIcon ? (
          <View style={[styles.iconBadge, { backgroundColor: isDestructive ? colors.dangerSoft : colors.primarySoft }]}>
            <AppIcon
              name={leadingIcon}
              size={ICON_SIZE.medium}
              color={isDestructive ? colors.danger : colors.onPrimarySoft}
            />
          </View>
        ) : null)}
      <View style={styles.text}>
        <AppText variant="bodyStrong" tone={isDestructive ? 'danger' : 'primary'} numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="footnote" tone="secondary" numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailingText ? (
        <AppText variant="callout" tone="secondary" isNumeric>
          {trailingText}
        </AppText>
      ) : null}
      {trailing}
      {onPress && !trailing ? (
        <AppIcon name="chevronRight" size={ICON_SIZE.small} color={colors.textTertiary} />
      ) : null}
    </>
  );

  if (!onPress) {
    return (
      <View style={styles.row} accessible accessibilityLabel={accessibilityLabel}>
        {body}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.surfaceMuted : 'transparent' }]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: TOUCH_TARGET.primary + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: SPACING.xxs },
});
