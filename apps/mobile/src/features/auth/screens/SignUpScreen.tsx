import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { AppButton, AppCheckbox, AppInput, AppText, AppTextButton, FormAlert, Screen } from '@/components/ui';
import { getFieldErrors, hasErrors, type FieldErrors } from '@/lib/validation';
import { SPACING } from '@/theme';

import { PASSWORD_MIN_LENGTH, signUpSchema } from '../auth-schema';
import { AuthError } from '../auth-types';
import { AuthHeader } from '../components/AuthHeader';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { OrDivider } from '../components/OrDivider';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { useSession } from '../providers/session-provider';

type SignUpFormValues = {
  fullName: string;
  email: string;
  password: string;
  hasAcceptedTerms: boolean;
};

export function SignUpScreen() {
  const router = useRouter();
  const { signUp, signInWithGoogle } = useSession();
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const [values, setValues] = useState<SignUpFormValues>({
    fullName: '',
    email: '',
    password: '',
    hasAcceptedTerms: false,
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<SignUpFormValues>>({});
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<'email' | 'google' | null>(null);

  const updateField = <Field extends keyof SignUpFormValues>(field: Field, value: SignUpFormValues[Field]) => {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    setFormError(null);
    if (hasTriedSubmit) setFieldErrors(getFieldErrors(signUpSchema, nextValues));
  };

  const handleSubmit = async () => {
    setHasTriedSubmit(true);
    const parsed = signUpSchema.safeParse(values);
    const errors = getFieldErrors(signUpSchema, values);
    setFieldErrors(errors);
    if (hasErrors(errors) || !parsed.success) return;

    setPendingAction('email');
    try {
      await signUp(parsed.data);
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
          <AppButton
            label="Create account"
            onPress={handleSubmit}
            isLoading={pendingAction === 'email'}
            isDisabled={pendingAction === 'google'}
          />
          <View style={styles.switchRow}>
            <AppText variant="footnote" tone="secondary">
              Already have an account?
            </AppText>
            <AppTextButton label="Sign in" onPress={() => router.replace('/sign-in')} />
          </View>
        </>
      }
    >
      <AuthHeader title="Create your account" subtitle="It takes a minute. We’ll set your daily targets next." />

      <GoogleSignInButton onPress={handleGoogle} isLoading={pendingAction === 'google'} isDisabled={pendingAction === 'email'} />
      <OrDivider />

      <View style={styles.fields}>
        {formError ? <FormAlert message={formError} /> : null}
        <AppInput
          label="Full name"
          value={values.fullName}
          onChangeText={(text) => updateField('fullName', text)}
          errorMessage={fieldErrors.fullName}
          autoComplete="name"
          textContentType="name"
          autoCapitalize="words"
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
        />
        <AppInput
          ref={emailRef}
          label="Email"
          value={values.email}
          onChangeText={(text) => updateField('email', text)}
          errorMessage={fieldErrors.email}
          helperText="We’ll send a link to confirm it’s you."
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
            helperText={values.password ? undefined : `At least ${PASSWORD_MIN_LENGTH} characters.`}
            isPassword
            autoComplete="new-password"
            textContentType="newPassword"
          />
          {values.password ? <PasswordStrengthMeter password={values.password} /> : null}
        </View>
        <AppCheckbox
          isChecked={values.hasAcceptedTerms}
          onChange={(isChecked) => updateField('hasAcceptedTerms', isChecked)}
          accessibilityLabel="I agree to the Terms of Service and Privacy Policy"
          errorMessage={fieldErrors.hasAcceptedTerms}
        >
          <AppText variant="footnote" tone="secondary">
            I agree to the <AppText variant="footnoteStrong" tone="brand">Terms of Service</AppText> and{' '}
            <AppText variant="footnoteStrong" tone="brand">Privacy Policy</AppText>.
          </AppText>
        </AppCheckbox>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fields: { gap: SPACING.lg },
  passwordGroup: { gap: SPACING.md },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.xs },
});
