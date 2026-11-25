import { DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold } from '@expo-google-fonts/dm-sans';
import { Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';

/**
 * Font files loaded during the splash. Each key becomes the `fontFamily` name used in styles.
 * Manrope for headings, DM Sans for text: the same pair as the admin panel.
 */
export const FONT_ASSETS = {
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} as const;

/**
 * Custom fonts ignore `fontWeight` on Android, so each weight is its own family:
 * pick the family, never set `fontWeight` alongside it.
 */
export const FONT_FAMILY = {
  displaySemiBold: 'Manrope_600SemiBold',
  displayBold: 'Manrope_700Bold',
  displayExtraBold: 'Manrope_800ExtraBold',
  bodyRegular: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodySemiBold: 'DMSans_600SemiBold',
  bodyBold: 'DMSans_700Bold',
} as const satisfies Record<string, keyof typeof FONT_ASSETS>;
