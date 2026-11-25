/**
 * Colours sampled from the CalNet logo. The logo itself is a bitmap and is never
 * recoloured; these values exist so brand moments around it (splash, wordmark) match.
 */
export const BRAND_COLORS = {
  teal: '#0B3B44',
  green: '#1FA35C',
  lime: '#8CCB2E',
  /** Canvas behind the splash; matches the native splash in app.json. */
  splash: '#FFFFFF',
} as const;
