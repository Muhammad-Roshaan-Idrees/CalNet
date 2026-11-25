import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
} from '@expo-google-fonts/instrument-sans';
import { RedHatMono_500Medium, RedHatMono_600SemiBold } from '@expo-google-fonts/red-hat-mono';
import {
  WixMadeforDisplay_400Regular,
  WixMadeforDisplay_600SemiBold,
  WixMadeforDisplay_700Bold,
} from '@expo-google-fonts/wix-madefor-display';

/**
 * Font files loaded once at start-up (see the root layout). Each key becomes the
 * `fontFamily` name used in styles.
 */
export const FONT_ASSETS = {
  WixMadeforDisplay_400Regular,
  WixMadeforDisplay_600SemiBold,
  WixMadeforDisplay_700Bold,
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  RedHatMono_500Medium,
  RedHatMono_600SemiBold,
} as const;

/**
 * Vitalis type families. Custom fonts ignore `fontWeight` on Android, so each weight is
 * its own family: pick the family, never set `fontWeight` alongside it.
 */
export const FONT_FAMILY = {
  displayRegular: 'WixMadeforDisplay_400Regular',
  displaySemiBold: 'WixMadeforDisplay_600SemiBold',
  displayBold: 'WixMadeforDisplay_700Bold',
  bodyRegular: 'InstrumentSans_400Regular',
  bodyMedium: 'InstrumentSans_500Medium',
  bodySemiBold: 'InstrumentSans_600SemiBold',
  monoMedium: 'RedHatMono_500Medium',
  monoSemiBold: 'RedHatMono_600SemiBold',
} as const satisfies Record<string, keyof typeof FONT_ASSETS>;
