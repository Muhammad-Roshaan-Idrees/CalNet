import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { AppButton, AppInput, AppText, AppTextButton, FormAlert, Screen } from '@/components/ui';
import { getFieldErrors, hasErrors, type FieldErrors } from '@/lib/validation';
import { SPACING } from '@/theme';

import { signInSchema, type SignInValues } from '../auth-schema';
import { AuthError } from '../auth-types';
import { AuthHeader } from '../components/AuthHeader';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { OrDivider } from '../components/OrDivider';
import { DEMO_ACCOUNT } from '../data/mock-users';
import { useSession } from '../providers/session-provider';

export function SignInScreen() {
  const router = useRouter();
  const { notice } = useLocalSearchParams<{ notice?: string }>();
  const { signIn, signInWithGoogle } = useSession();
  const passwordRef = useRef<TextInputInstance>(null);

  const [values, setValues] = useState<SignInValues>({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<SignInValues>>({});
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<'email' | 'google' | null>(null);

  const updateField = (field: keyof SignInValues, value: string) => {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    setFormError(null);
    if (hasTriedSubmit) setFieldErrors(getFieldErrors(signInSchema, nextValues));
  };

  const handleSubmit = async () => {
    setHasTriedSubmit(true);
    const errors = getFieldErrors(signInSchema, values);
    setFieldErrors(errors);
    if (hasErrors(errors)) return;

    setPendingAction('email');
    try {
      await signIn(values);
    } catch (error) {
      setFormError(error instanceof AuthError ? error.message : 'Something went wrong. Try again.');
      setPendingAction(null);
    }
  };

  const handleGoogle = async () => {
    setPendingAction('google');
    try {
      await signInWithGoogle();
    } catch {
      setFormError('Google sign-in didn’t finish. Try again.');
      setPendingAction(null);
    }
  };

  return (
    <Screen
      hasNativeHeader
      footer={
        <>
          <AppButton label="Sign in" onPress={handleSubmit} isLoading={pendingAction === 'email'} isDisabled={pendingAction === 'google'} />
          <View style={styles.switchRow}>
            <AppText variant="footnote" tone="secondary">
              New to CalNet?
            </AppText>
            <AppTextButton label="Create an account" onPress={() => router.replace('/sign-up')} />
          </View>
        </>
      }
    >
      <AuthHeader title="Welcome back" subtitle="Sign in to pick up where you left off." />

      <GoogleSignInButton onPress={handleGoogle} isLoading={pendingAction === 'google'} isDisabled={pendingAction === 'email'} />
      <OrDivider />

      <View style={styles.fields}>
        {formError ? (
          <FormAlert message={formError} />
        ) : notice === 'password-reset' ? (
          <FormAlert tone="success" message="Password updated. Sign in with your new password." />
        ) : null}
        <AppInput
          label="Email"
          value={values.email}
          onChangeText={(text) => updateField('email', text)}
          errorMessage={fieldErrors.email}
          placeholder="name@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <View style={styles.passwordGroup}>
          <AppInput
            ref={passwordRef}
            label="Password"
            value={values.password}
            onChangeText={(text) => updateField('password', text)}
            errorMessage={fieldErrors.password}
            isPassword
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={handleSubmit}
          />
          <View style={styles.forgotRow}>
            <AppTextButton label="Forgot password?" onPress={() => router.push('/forgot-password')} />
          </View>
        </View>
      </View>

      {__DEV__ ? (
        <View style={styles.demoBox}>
          <FormAlert tone="info" message={`Demo build: sign in with ${DEMO_ACCOUNT.email}.`} />
          <AppTextButton
            label="Fill demo account"
            onPress={() => setValues({ email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password })}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fields: { gap: SPACING.lg },
  passwordGroup: { gap: 0 },
  forgotRow: { alignItems: 'flex-end', marginBottom: -SPACING.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.xs },
  demoBox: { gap: SPACING.xs },
});
