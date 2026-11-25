import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, AppInput, Screen } from '@/components/ui';
import { getFieldErrors, hasErrors, type FieldErrors } from '@/lib/validation';
import { SPACING } from '@/theme';

import { resetPassword } from '../api/auth-api';
import { PASSWORD_MIN_LENGTH, resetPasswordSchema, type ResetPasswordValues } from '../auth-schema';
import { AuthHeader } from '../components/AuthHeader';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';

/** Opened from the reset link (deep link). The email comes from the link's token in production. */
export function ResetPasswordScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email?: string }>();

  const [values, setValues] = useState<ResetPasswordValues>({ password: '', confirmPassword: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<ResetPasswordValues>>({});
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const updateField = (field: keyof ResetPasswordValues, value: string) => {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    if (hasTriedSubmit) setFieldErrors(getFieldErrors(resetPasswordSchema, nextValues));
  };

  const handleSubmit = async () => {
    setHasTriedSubmit(true);
    const errors = getFieldErrors(resetPasswordSchema, values);
    setFieldErrors(errors);
    if (hasErrors(errors)) return;

    setIsSaving(true);
    await resetPassword(email ?? '', values.password);
    router.dismissTo({ pathname: '/sign-in', params: { notice: 'password-reset' } });
  };

  return (
    <Screen hasNativeHeader footer={<AppButton label="Save new password" onPress={handleSubmit} isLoading={isSaving} />}>
      <AuthHeader
        title="Choose a new password"
        subtitle={email ? `For ${email}. You’ll use it to sign in from now on.` : 'You’ll use it to sign in from now on.'}
      />
      <View style={styles.fields}>
        <View style={styles.passwordGroup}>
          <AppInput
            label="New password"
            value={values.password}
            onChangeText={(text) => updateField('password', text)}
            errorMessage={fieldErrors.password}
            helperText={values.password ? undefined : `At least ${PASSWORD_MIN_LENGTH} characters.`}
            isPassword
            autoComplete="new-password"
            textContentType="newPassword"
            autoFocus
          />
          {values.password ? <PasswordStrengthMeter password={values.password} /> : null}
        </View>
        <AppInput
          label="Confirm new password"
          value={values.confirmPassword}
          onChangeText={(text) => updateField('confirmPassword', text)}
          errorMessage={fieldErrors.confirmPassword}
          isPassword
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fields: { gap: SPACING.lg },
  passwordGroup: { gap: SPACING.md },
});
