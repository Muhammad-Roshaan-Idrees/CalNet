import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppText, AppTextButton, FormAlert, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { formatMinutesSeconds, useCountdown } from '@/hooks/use-countdown';
import { RADIUS, SPACING } from '@/theme';

import { sendVerificationEmail, VERIFICATION_LINK_LIFETIME_MS } from '../api/auth-api';
import { useSession } from '../providers/session-provider';

const RESEND_COOLDOWN_MS = 60 * 1000;

/** WBS 3.3.2: single-use link, 15-minute expiry, resend. */
export function VerifyEmailScreen() {
  const { colors } = useAppTheme();
  const { user, confirmEmailVerification, signOut } = useSession();

  const [linkExpiresAt, setLinkExpiresAt] = useState(() => Date.now() + VERIFICATION_LINK_LIFETIME_MS);
  const [resendAvailableAt, setResendAvailableAt] = useState(() => Date.now() + RESEND_COOLDOWN_MS);
  const [isResending, setIsResending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const secondsUntilExpiry = useCountdown(linkExpiresAt);
  const secondsUntilResend = useCountdown(resendAvailableAt);
  const hasExpired = secondsUntilExpiry === 0;

  const handleResend = async () => {
    if (!user) return;
    setIsResending(true);
    const { expiresAt } = await sendVerificationEmail(user.email);
    setLinkExpiresAt(expiresAt);
    setResendAvailableAt(Date.now() + RESEND_COOLDOWN_MS);
    setIsResending(false);
    setNotice('New link sent. The old one no longer works.');
  };

  const handleSimulateLink = async () => {
    setIsVerifying(true);
    await confirmEmailVerification();
  };

  return (
    <Screen
      footer={
        <>
          <AppButton label="Open email app" icon="mail" onPress={() => Linking.openURL('mailto:')} />
          <AppButton
            label={secondsUntilResend > 0 ? `Resend link in ${formatMinutesSeconds(secondsUntilResend)}` : 'Resend link'}
            variant="secondary"
            onPress={handleResend}
            isDisabled={secondsUntilResend > 0}
            isLoading={isResending}
          />
        </>
      }
    >
      <View style={styles.center}>
        <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
          <AppIcon name="mail" size={36} color={colors.onPrimarySoft} />
        </View>
        <View style={styles.text}>
          <AppText variant="largeTitle" align="center" accessibilityRole="header">
            Check your inbox
          </AppText>
          <AppText variant="body" tone="secondary" align="center">
            We sent a confirmation link to{'\n'}
            <AppText variant="bodyStrong">{user?.email}</AppText>
          </AppText>
        </View>

        <View style={[styles.timerPill, { backgroundColor: hasExpired ? colors.dangerSoft : colors.surfaceMuted }]}>
          <AppIcon name="timer" size={16} color={hasExpired ? colors.danger : colors.textSecondary} />
          <AppText variant="footnoteStrong" tone={hasExpired ? 'danger' : 'secondary'} isNumeric>
            {hasExpired ? 'Link expired — send a new one' : `Link expires in ${formatMinutesSeconds(secondsUntilExpiry)}`}
          </AppText>
        </View>
      </View>

      {notice && !hasExpired ? <FormAlert tone="success" message={notice} /> : null}

      <AppText variant="footnote" tone="secondary" align="center">
        Can’t find it? Check spam or promotions.
      </AppText>

      <View style={styles.links}>
        <AppTextButton label="Use a different email" tone="secondary" onPress={signOut} />
      </View>

      {__DEV__ ? (
        <View style={styles.demo}>
          <FormAlert tone="info" message="Demo build: no real email is sent. Tap below to act as if you opened the link." />
          <AppButton
            label="Simulate opening the link"
            variant="tonal"
            size="medium"
            onPress={handleSimulateLink}
            isLoading={isVerifying}
            isDisabled={hasExpired}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: SPACING.xl, marginTop: SPACING.xxl },
  iconCircle: { width: 88, height: 88, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  text: { gap: SPACING.sm },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
  },
  links: { alignItems: 'center' },
  demo: { gap: SPACING.sm, marginTop: 'auto' },
});
