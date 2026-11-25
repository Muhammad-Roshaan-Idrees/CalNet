import type { TextStyle } from 'react-native';

import { FONT_FAMILY } from './fonts';

/** Type ramp. Headings use Manrope, text uses DM Sans; weights come from the family. */
export const TYPOGRAPHY = {
  display: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 36, lineHeight: 42, letterSpacing: -0.9 },
  largeTitle: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 30, lineHeight: 36, letterSpacing: -0.7 },
  title: { fontFamily: FONT_FAMILY.displayBold, fontSize: 22, lineHeight: 28, letterSpacing: -0.35 },
  heading: { fontFamily: FONT_FAMILY.displayBold, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  body: { fontFamily: FONT_FAMILY.bodyRegular, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: FONT_FAMILY.bodySemiBold, fontSize: 16, lineHeight: 24 },
  callout: { fontFamily: FONT_FAMILY.bodyRegular, fontSize: 15, lineHeight: 21 },
  footnote: { fontFamily: FONT_FAMILY.bodyRegular, fontSize: 13, lineHeight: 18 },
  footnoteStrong: { fontFamily: FONT_FAMILY.bodySemiBold, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: FONT_FAMILY.bodyMedium, fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
  overline: {
    fontFamily: FONT_FAMILY.bodyBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof TYPOGRAPHY;
