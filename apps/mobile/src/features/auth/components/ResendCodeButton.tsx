import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, AppTextButton } from '@/components/ui';
import { formatMinutesSeconds, useCountdown } from '@/hooks/use-countdown';
import { SPACING } from '@/theme';

import { AuthError } from '../auth-types';
import { toAuthError } from '../lib/auth-errors';

/** Supabase allows one email per address every 60 seconds by default. */
export const RESEND_COOLDOWN_MS = 60_000;

type ResendCodeButtonProps = {
  onResend: () => Promise<void>;
  /** Reports the outcome so the screen can show it in its own message area. */
  onResult: (result: { error: string | null; sent: boolean }) => void;
  /** Start in cooldown because a code was just sent. */
  sentAt?: number | null;
};

/** "Resend code", disabled with a countdown until the server will accept another email. */
export function ResendCodeButton({ onResend, onResult, sentAt = null }: ResendCodeButtonProps) {
  const [availableAt, setAvailableAt] = useState<number | null>(sentAt ? sentAt + RESEND_COOLDOWN_MS : null);
  const [isSending, setSending] = useState(false);
  const secondsLeft = useCountdown(availableAt);

  const handlePress = async () => {
    setSending(true);
    try {
      await onResend();
      setAvailableAt(Date.now() + RESEND_COOLDOWN_MS);
      onResult({ error: null, sent: true });
    } catch (error) {
      const authError = error instanceof AuthError ? error : toAuthError(error);
      if (authError.retryAt) setAvailableAt(authError.retryAt);
      onResult({ error: authError.message, sent: false });
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.row}>
      <AppText variant="footnote" tone="secondary">
        Didn’t get it?
      </AppText>
      {secondsLeft > 0 ? (
        <AppText variant="footnoteStrong" tone="tertiary" isNumeric>
          Resend in {formatMinutesSeconds(secondsLeft)}
        </AppText>
      ) : (
        <AppTextButton label={isSending ? 'Sending…' : 'Resend code'} onPress={handlePress} isDisabled={isSending} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.xs, minHeight: 44 },
});
