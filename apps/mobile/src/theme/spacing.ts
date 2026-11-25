/** 4-pt spacing scale. Proximity: label↔field 8, field↔field 16, groups 24–32. */
export const SPACING = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/** Horizontal gutter for every screen. */
export const SCREEN_GUTTER = SPACING.xl - SPACING.xs;

/** Fitts's law: primary actions are at least this tall; every target at least 44. */
export const TOUCH_TARGET = {
  minimum: 44,
  primary: 52,
} as const;

/** Height of the floating tab bar; tab screens leave this much room at the bottom. */
export const TAB_BAR_HEIGHT = 64;
