import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton, AppChip, AppIcon, AppInput, AppText, Reveal, Screen, useToast } from '@/components/ui';
import { useSession } from '@/features/auth/providers/session-provider';
import { describeCommit } from '@/features/sync/lib/describe-commit';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useZodForm } from '@/hooks/use-zod-form';
import { RemoteError } from '@/lib/supabase/remote-error';
import { RADIUS, SPACING, TOUCH_TARGET } from '@/theme';

import { Avatar } from '../components/Avatar';
import { CountryPicker } from '../components/CountryPicker';
import { DateOfBirthPicker } from '../components/DateOfBirthPicker';
import { formatBirthDate, fromIsoDate, isAllowedAge, toIsoDate, type DateParts } from '../lib/date-of-birth';
import { personalDetailsSchema } from '../profile-schema';
import { GENDER_OPTIONS, type Gender } from '../profile-types';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];

/** FR-UA-01: name, photo, birthday, gender, contact and location. Email is read-only. */
export function PersonalDetailsScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { account, updateAccount, setAvatar } = useSession();
  const details = account?.details;

  const form = useZodForm(personalDetailsSchema, {
    fullName: account?.fullName ?? '',
    phone: details?.phone ?? '',
    country: details?.country ?? 'Pakistan',
    city: details?.city ?? '',
  });
  const [gender, setGender] = useState<Gender | null>(details?.gender ?? null);
  const [birthDate, setBirthDate] = useState<DateParts | null>(fromIsoDate(account?.profile?.dateOfBirth));
  const [isPickingDate, setPickingDate] = useState(false);
  const [isSaving, setSaving] = useState(false);

  if (!account) return null;

  const showCommitToast = (commit: Awaited<ReturnType<typeof updateAccount>>) => {
    const { tone, text } = describeCommit(commit);
    toast.show(text, tone);
  };

  const choosePhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const mimeType = (asset.mimeType ?? 'image/jpeg').toLowerCase();
    if (!PHOTO_TYPES.includes(mimeType)) {
      toast.error('Use a JPG or PNG photo.');
      return;
    }
    if (asset.fileSize && asset.fileSize > MAX_PHOTO_BYTES) {
      toast.error('Use a photo up to 5 MB.');
      return;
    }
    try {
      const commit = await setAvatar(asset.uri, mimeType === 'image/png' ? 'image/png' : 'image/jpeg', asset.base64 ?? undefined);
      showCommitToast(commit);
    } catch (error) {
      toast.error(error instanceof RemoteError ? error.message : 'Your photo couldn’t be saved.');
    }
  };

  const removePhoto = async () => {
    try {
      showCommitToast(await setAvatar(null));
    } catch (error) {
      toast.error(error instanceof RemoteError ? error.message : 'Your photo couldn’t be removed.');
    }
  };

  const save = async () => {
    const values = form.validate();
    if (!values) return;
    if (birthDate && !isAllowedAge(birthDate)) {
      toast.error('CalNet is for people aged 13 and over.');
      return;
    }
    setSaving(true);
    try {
      const commit = await updateAccount({
        fullName: values.fullName,
        details: { gender, phone: values.phone || null, country: values.country, city: values.city || null },
        ...(birthDate && account.profile ? { profile: { dateOfBirth: toIsoDate(birthDate) } } : {}),
      });
      showCommitToast(commit);
    } catch (error) {
      toast.error(error instanceof RemoteError ? error.message : 'Your details couldn’t be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen hasNativeHeader footer={<AppButton label="Save changes" onPress={save} isLoading={isSaving} />}>
      <Reveal order={0} style={styles.photoRow}>
        <Avatar name={account.fullName || account.email} imageUrl={details?.avatarUrl ?? null} size={80} />
        <View style={styles.photoText}>
          <AppText variant="bodyStrong">Profile photo</AppText>
          <AppText variant="footnote" tone="secondary">
            JPG or PNG, up to 5 MB.
          </AppText>
          <View style={styles.photoActions}>
            <AppButton label={details?.avatarUrl ? 'Replace' : 'Upload'} size="medium" variant="tonal" onPress={() => void choosePhoto()} />
            {details?.avatarUrl ? (
              <AppButton label="Remove" size="medium" variant="secondary" onPress={() => void removePhoto()} />
            ) : null}
          </View>
        </View>
      </Reveal>

      <Reveal order={1} style={styles.group}>
        <AppInput
          label="Full name"
          value={form.values.fullName}
          onChangeText={(text) => form.setField('fullName', text)}
          errorMessage={form.errors.fullName}
          autoCapitalize="words"
          autoComplete="name"
        />

        {account.profile ? (
          <View style={styles.field}>
            <AppText variant="footnoteStrong" tone="secondary">
              Date of birth
            </AppText>
            <Pressable
              onPress={() => setPickingDate((current) => !current)}
              accessibilityRole="button"
              accessibilityLabel={`Date of birth, ${birthDate ? formatBirthDate(birthDate) : 'not set'}`}
              style={[styles.trigger, { backgroundColor: colors.surface, borderColor: isPickingDate ? colors.primary : colors.border }]}
            >
              <AppText variant="body" style={styles.flex}>
                {birthDate ? formatBirthDate(birthDate) : 'Not set'}
              </AppText>
              <AppIcon name={isPickingDate ? 'check' : 'calendar'} size={18} color={colors.textSecondary} />
            </Pressable>
            {isPickingDate && birthDate ? <DateOfBirthPicker value={birthDate} onChange={setBirthDate} /> : null}
          </View>
        ) : null}

        <View style={styles.field}>
          <AppText variant="footnoteStrong" tone="secondary">
            Gender (optional)
          </AppText>
          <View style={styles.chips}>
            {GENDER_OPTIONS.map((option) => (
              <AppChip
                key={option.value}
                label={option.label}
                isSelected={gender === option.value}
                onPress={() => setGender(gender === option.value ? null : option.value)}
              />
            ))}
          </View>
        </View>

        <AppInput
          label="Phone (optional)"
          value={form.values.phone}
          onChangeText={(text) => form.setField('phone', text)}
          errorMessage={form.errors.phone}
          placeholder="+92 300 1234567"
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
        />
        <CountryPicker value={form.values.country} onChange={(country) => form.setField('country', country)} errorMessage={form.errors.country} />
        <AppInput
          label="City (optional)"
          value={form.values.city}
          onChangeText={(text) => form.setField('city', text)}
          errorMessage={form.errors.city}
          autoCapitalize="words"
          autoComplete="postal-address-locality"
        />
      </Reveal>

      <Reveal order={2} style={[styles.readOnly, { backgroundColor: colors.surfaceMuted }]}>
        <AppIcon name="mail" size={18} color={colors.textSecondary} />
        <View style={styles.flex}>
          <AppText variant="caption" tone="tertiary">
            Email
          </AppText>
          <AppText variant="body" numberOfLines={1}>
            {account.email}
          </AppText>
        </View>
        <AppIcon name="lock" size={14} color={colors.textTertiary} />
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.lg },
  photoText: { flex: 1, gap: 2 },
  photoActions: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm },
  group: { gap: SPACING.lg },
  field: { gap: SPACING.sm },
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  trigger: {
    minHeight: TOUCH_TARGET.primary,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  readOnly: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md, borderRadius: RADIUS.md },
});