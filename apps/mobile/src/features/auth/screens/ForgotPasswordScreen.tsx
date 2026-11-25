import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppInput, AppText, FormAlert, Screen } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { getFieldErrors } from '@/lib/validation';
import { RADIUS, SPACING } from '@/theme';

import { requestPasswordReset } from '../api/auth-api';
import { forgotPasswordSchema } from '../auth-schema';
import { AuthHeader } from '../components/AuthHeader';

export function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [isSending, setIsSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const handleSubmit = async () => {
    const errors = getFieldErrors(forgotPasswordSchema, { email });
    setEmailError(errors.email);
    if (errors.email) return;

    setIsSending(true);
    await requestPasswordReset(email);
    setIsSending(false);
    setSentTo(email.trim());
  };

  if (sentTo) {
    return (
      <Screen
        hasNativeHeader
        footer={<AppButton label="Back to sign in" onPress={() => router.dismissTo('/sign-in')} />}
      >
        <View style={styles.sent}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
            <AppIcon name="mail" size={32} color={colors.onPrimarySoft} />
          </View>
          <AuthHeader
            title="Check your email"
            subtitle={`If an account exists for ${sentTo}, you’ll get a link to reset your password. It works once and expires in 15 minutes.`}
          />
        </View>
        {__DEV__ ? (
          <View style={styles.demo}>
            <FormAlert tone="info" message="Demo build: no real email is sent." />
            <AppButton
              label="Open the reset link"
              variant="tonal"
              size="medium"
              onPress={() => router.push({ pathname: '/reset-password', params: { email: sentTo } })}
            />
          </View>
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen
      hasNativeHeader
      footer={<AppButton label="Send reset link" onPress={handleSubmit} isLoading={isSending} />}
    >
      <AuthHeader title="Reset your password" subtitle="Enter the email you signed up with and we’ll send you a reset link." />
      <AppInput
        label="Email"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          if (emailError) setEmailError(getFieldErrors(forgotPasswordSchema, { email: text }).email);
        }}
        errorMessage={emailError}
        placeholder="name@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={handleSubmit}
        autoFocus
      />
      <AppText variant="footnote" tone="secondary">
        Signed up with Google? Use “Continue with Google” instead — there’s no CalNet password to reset.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sent: { gap: SPACING.xl },
  iconCircle: { width: 72, height: 72, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  demo: { gap: SPACING.sm },
});
