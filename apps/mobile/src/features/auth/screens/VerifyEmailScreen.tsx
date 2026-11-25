import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppTextButton, FormAlert, Reveal, Screen } from '@/components/ui';
import { useOnboarding, type PostOnboardingRoute } from '@/features/onboarding/providers/onboarding-provider';
import { SPACING } from '@/theme';

import { OTP_LENGTH } from '../auth-schema';
import { AuthHeader } from '../components/AuthHeader';
import { OtpInput } from '../components/OtpInput';
import { ResendCodeButton } from '../components/ResendCodeButton';
import { toAuthError } from '../lib/auth-errors';
import { useSession } from '../providers/session-provider';

/** Step two of sign-up: the 6-digit code from the confirmation email. */
export function VerifyEmailScreen() {
  const { pendingVerificationEmail, verifyEmail, resendVerificationCode, cancelVerification } = useSession();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [isVerifying, setVerifying] = useState(false);
  const [sentAt] = useState(() => Date.now());
  const { setNextAuthRoute } = useOnboarding();

  /** Leaves the code screen. "Sign in" covers people who confirmed through an emailed link. */
  const leaveTo = (route: PostOnboardingRoute) => {
    setNextAuthRoute(route);
    void cancelVerification();
  };

  const submit = async (value: string) => {
    if (value.length !== OTP_LENGTH || isVerifying) return;
    setError(null);
    setNotice(null);
    setVerifying(true);
    try {
      // On success the account is signed in and profile setup opens.
      await verifyEmail(value);
    } catch (caught) {
      setError(toAuthError(caught).message);
      setErrorKey((key) => key + 1);
      setCode('');
      setVerifying(false);
    }
  };

  return (
    <Screen
      footer={
        <>
          <AppButton
            label="Verify email"
            onPress={() => void submit(code)}
            isLoading={isVerifying}
            isDisabled={code.length !== OTP_LENGTH}
          />
          <View style={styles.links}>
            <AppTextButton label="Use a different email" tone="secondary" onPress={() => leaveTo('/sign-up')} />
            <AppTextButton label="Already verified? Sign in" tone="secondary" onPress={() => leaveTo('/sign-in')} />
          </View>
        </>
      }
    >
      <AuthHeader
        icon="mail"
        title="Check your email"
        subtitle={`Enter the ${OTP_LENGTH}-digit code we sent to ${pendingVerificationEmail ?? 'your email'}.`}
      />

      <Reveal order={2} style={styles.group}>
        <OtpInput
          value={code}
          onChange={(next) => {
            setCode(next);
            if (error) setError(null);
          }}
          onComplete={(value) => void submit(value)}
          errorMessage={error}
          errorKey={errorKey}
          isDisabled={isVerifying}
        />
        {notice ? <FormAlert tone="success" message={notice} /> : null}
        <ResendCodeButton
          sentAt={sentAt}
          onResend={resendVerificationCode}
          onResult={({ error: resendError, sent }) => {
            if (resendError) setError(resendError);
            setNotice(sent ? 'A new code is on its way.' : null);
          }}
        />
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: SPACING.lg },
  links: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
});
