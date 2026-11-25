import { StyleSheet, View } from 'react-native';

import { AppIcon, AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY, RADIUS, SPACING } from '@/theme';

import { getPasswordChecks, getPasswordStrength, type PasswordStrength } from '../lib/password-strength';

const STRENGTH_LABEL: Record<PasswordStrength, string> = {
  empty: '',
  weak: 'Weak',
  fair: 'Fair',
  strong: 'Strong',
};

const FILLED_SEGMENTS: Record<PasswordStrength, number> = { empty: 0, weak: 1, fair: 2, strong: 3 };

export function PasswordStrengthMeter({ password }: { password: string }) {
  const { colors } = useAppTheme();
  const strength = getPasswordStrength(password);
  const checks = getPasswordChecks(password);
  const strengthColor = { empty: colors.border, weak: colors.danger, fair: colors.warning, strong: colors.success }[
    strength
  ];

  return (
    <View style={styles.container} accessibilityLabel={`Password strength: ${STRENGTH_LABEL[strength] || 'none'}`}>
      <View style={styles.barRow}>
        {[0, 1, 2].map((segment) => (
          <View
            key={segment}
            style={[
              styles.segment,
              { backgroundColor: segment < FILLED_SEGMENTS[strength] ? strengthColor : colors.progressTrack },
            ]}
          />
        ))}
        <AppText variant="caption" style={[styles.label, { color: strengthColor }]}>
          {STRENGTH_LABEL[strength]}
        </AppText>
      </View>
      <View style={styles.checks}>
        {checks.map((check) => (
          <View key={check.label} style={styles.check}>
            <AppIcon
              name={check.isMet ? 'checkCircle' : 'info'}
              size={14}
              color={check.isMet ? colors.success : colors.textTertiary}
            />
            <AppText variant="caption" tone={check.isMet ? 'primary' : 'secondary'}>
              {check.label}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: SPACING.sm },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  segment: { flex: 1, height: 4, borderRadius: RADIUS.pill },
  label: { width: 48, textAlign: 'right', fontFamily: FONT_FAMILY.bodyBold },
  checks: { flexDirection: 'row', flexWrap: 'wrap', columnGap: SPACING.md, rowGap: SPACING.xs },
  check: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
});
