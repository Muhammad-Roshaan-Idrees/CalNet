/**
 * CalNet colour tokens: "Deep Teal & Leaf", taken from the logo (teal cross, leaf green, lime ring).
 * Components read these through `useAppTheme()`; never hard-code hex values in a screen.
 */
export type ColorTokens = {
  background: string;
  surface: string;
  surfaceMuted: string;
  /** Raised surfaces that float over photos or content (sheets, overlay cards). */
  surfaceRaised: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  primarySoft: string;
  onPrimarySoft: string;
  /** Leaf green: highlights, emphasis and positive data. */
  accent: string;
  accentSoft: string;
  /** Fill for progress rings and bars. */
  progress: string;
  progressTrack: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  success: string;
  protein: string;
  carbs: string;
  fat: string;
  scrim: string;
  /** Deep brand surfaces at the top of Home and Fitness, and what sits on them (both themes). */
  hero: string;
  heroDeep: string;
  heroSurface: string;
  heroTrack: string;
  onHero: string;
  onHeroMuted: string;
  /** The logo's lime: the one bright note on a hero surface. */
  heroAccent: string;
  onHeroAccent: string;
};

export const LIGHT_COLORS: ColorTokens = {
  background: '#F7F9F8',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF3F1',
  surfaceRaised: 'rgba(255, 255, 255, 0.94)',
  border: '#E2E9E6',
  borderStrong: '#C6D2CE',
  textPrimary: '#0C2328',
  textSecondary: '#4B5F63',
  textTertiary: '#586C70', // 5.23:1 on background, 5.54:1 on surface (was #73868A)
  primary: '#0B3B44',
  primaryPressed: '#072B32',
  onPrimary: '#FFFFFF',
  primarySoft: '#E1EDEB',
  onPrimarySoft: '#0B3B44',
  accent: '#137A43',       // 5.39:1 on surface, 5.10:1 on background (was #178A4D)
  accentSoft: '#E2F4E9',
  progress: '#137A43',
  progressTrack: '#E4EBE8',
  danger: '#BA3328',
  dangerSoft: '#FBE7E5',
  warning: '#955800',
  warningSoft: '#FAEFDB',
  success: '#137A43',
  protein: '#2C67A0',
  carbs: '#A9690C',
  fat: '#B04A3B',
  scrim: 'rgba(6, 24, 28, 0.48)',
  hero: '#0B3B44',
  heroDeep: '#081E23',
  heroSurface: 'rgba(255, 255, 255, 0.09)',
  heroTrack: 'rgba(255, 255, 255, 0.14)',
  onHero: '#FFFFFF',
  onHeroMuted: 'rgba(255, 255, 255, 0.68)',
  heroAccent: '#B4E35A',
  onHeroAccent: '#0B2A10',
};

export const DARK_COLORS: ColorTokens = {
  background: '#13262B',
  surface: '#1A3036',
  surfaceMuted: '#223A40',
  surfaceRaised: 'rgba(29, 52, 58, 0.96)',
  border: '#2C474D',
  borderStrong: '#3B5A61',
  textPrimary: '#E9F2F0',
  textSecondary: '#B3C6C3',
  textTertiary: '#8EA5A2',
  primary: '#7FDCA6',
  primaryPressed: '#6BC994',
  onPrimary: '#05231A',
  primarySoft: '#22463F',
  onPrimarySoft: '#BFEFD3',
  accent: '#7FDCA6',
  accentSoft: '#22463F',
  progress: '#7FDCA6',
  progressTrack: '#2C474D',
  danger: '#F2A39A',
  dangerSoft: '#4A2A26',
  warning: '#E8C07B',
  warningSoft: '#433620',
  success: '#7FDCA6',
  protein: '#8DB8E0',
  carbs: '#E4AE6B',
  fat: '#E59A90',
  scrim: 'rgba(0, 0, 0, 0.5)',
  hero: '#17434C',
  heroDeep: '#143840',
  heroSurface: 'rgba(255, 255, 255, 0.09)',
  heroTrack: 'rgba(255, 255, 255, 0.14)',
  onHero: '#FFFFFF',
  onHeroMuted: 'rgba(255, 255, 255, 0.68)',
  heroAccent: '#B4E35A',
  onHeroAccent: '#0B2A10',
};
