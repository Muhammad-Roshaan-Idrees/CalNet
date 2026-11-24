import { BRAND_COLORS } from '@/theme';

/**
 * A soft radial colour wash painted behind the splash content.
 * Positions and radii are fractions of the screen size so the composition scales.
 */
export type SplashWash = {
  id: string;
  color: string;
  opacity: number;
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
};

export type SplashPalette = {
  background: string;
  tagline: string;
  caption: string;
  progressTrack: string;
  progressFill: string;
  /** CSS `boxShadow` for the progress fill, or `undefined` for none. */
  progressGlow?: string;
  washes: readonly SplashWash[];
};

/**
 * Splash colours. They must match the native splash `backgroundColor` values in
 * `app.json` so the hand-off from the native splash is seamless.
 */
export const LIGHT_SPLASH_PALETTE: SplashPalette = {
  background: '#F4FBF6',
  tagline: '#444846',
  caption: '#5C605E',
  progressTrack: '#DDE4DF',
  progressFill: BRAND_COLORS.green,
  washes: [
    { id: 'nutrition', color: BRAND_COLORS.green, opacity: 0.16, centerX: 0.12, centerY: 0.04, radiusX: 0.6, radiusY: 0.4 },
    { id: 'calories', color: '#5A8DEE', opacity: 0.13, centerX: 0.92, centerY: 0.1, radiusX: 0.55, radiusY: 0.35 },
    { id: 'fitness', color: BRAND_COLORS.lime, opacity: 0.18, centerX: 0.5, centerY: 1.04, radiusX: 0.75, radiusY: 0.4 },
  ],
};

export const DARK_SPLASH_PALETTE: SplashPalette = {
  background: '#0E1512',
  tagline: '#C4C7C4',
  caption: '#8E928F',
  progressTrack: '#252B28',
  progressFill: BRAND_COLORS.limePulse,
  progressGlow: '0px 0px 18px rgba(200, 241, 53, 0.28)',
  washes: [
    { id: 'nutrition', color: BRAND_COLORS.green, opacity: 0.14, centerX: 0.12, centerY: 0.04, radiusX: 0.6, radiusY: 0.4 },
    { id: 'fitness', color: BRAND_COLORS.limePulse, opacity: 0.14, centerX: 0.5, centerY: 1.04, radiusX: 0.75, radiusY: 0.4 },
  ],
};
