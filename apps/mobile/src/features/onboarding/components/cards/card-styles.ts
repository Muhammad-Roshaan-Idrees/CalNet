import { StyleSheet } from 'react-native';

import { FONT_FAMILY, RADIUS } from '@/theme';

/** Shared shape and type for the small product cards that float over each photo. */
export const cardStyles = StyleSheet.create({
  card: {
    width: 248,
    borderRadius: RADIUS.xl - 4,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 12,
    boxShadow: '0px 14px 36px rgba(4, 22, 26, 0.28)',
  },
  pin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    backgroundColor: 'rgba(8, 30, 35, 0.42)',
  },
  pinText: { fontFamily: FONT_FAMILY.bodySemiBold, fontSize: 12, lineHeight: 16, color: '#FFFFFF' },
  overline: { fontFamily: FONT_FAMILY.bodyBold, fontSize: 10, lineHeight: 13, letterSpacing: 1.2, textTransform: 'uppercase' },
  title: { fontFamily: FONT_FAMILY.displayBold, fontSize: 16, lineHeight: 21, letterSpacing: -0.2 },
  value: { fontFamily: FONT_FAMILY.displayExtraBold, fontSize: 18, lineHeight: 22, letterSpacing: -0.3, fontVariant: ['tabular-nums'] },
  label: { fontFamily: FONT_FAMILY.bodyMedium, fontSize: 12, lineHeight: 16 },
  small: { fontFamily: FONT_FAMILY.bodySemiBold, fontSize: 11, lineHeight: 14, fontVariant: ['tabular-nums'] },
});
