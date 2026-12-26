import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/hooks/use-app-theme';
import { FONT_FAMILY } from '@/theme';

type AvatarProps = {
  name: string;
  imageUrl: string | null;
  size?: number;
};

/** The profile photo, or initials on the brand colour when there is none. */
export function Avatar({ name, imageUrl, size = 64 }: AvatarProps) {
  const { colors } = useAppTheme();
  const shape = { width: size, height: size, borderRadius: size / 2 };
  const [hasError, setHasError] = useState(false);
  useEffect(() => { setHasError(false); }, [imageUrl]);

  if (imageUrl && !hasError) {
    return (
      <Image
        source={{ uri: imageUrl }}
        style={[shape, { backgroundColor: colors.surfaceMuted }]}
        contentFit="cover"
        transition={180}
        onError={() => setHasError(true)}
        accessibilityLabel={`${name || 'Your'} profile photo`}
      />
    );
  }

  return (
    <View style={[shape, styles.initialsBox, { backgroundColor: colors.primary }]}>
      <AppText style={[styles.initials, { color: colors.onPrimary, fontSize: size * 0.36 }]}>{getInitials(name)}</AppText>
    </View>
  );
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const letters = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0];
  return letters.toUpperCase();
}

const styles = StyleSheet.create({
  initialsBox: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: FONT_FAMILY.displayBold, letterSpacing: 0.3 },
});
