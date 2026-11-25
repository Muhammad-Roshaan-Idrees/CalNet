type TimelineStep = {
  /** Start time from mount, in ms. */
  delay: number;
  duration: number;
};

/**
 * The splash: the logo settles in, then soft waves breathe outward from behind it for as
 * long as the app is still loading.
 */
export const SPLASH_TIMELINE = {
  logo: { delay: 80, duration: 900 },
  /** One wave's full life, from appearing behind the logo to fading out at the edge. */
  wave: { delay: 260, duration: 3400 },
} as const satisfies Record<string, TimelineStep>;

/** Waves alive at once; they are spaced evenly across one wave's life for a steady rhythm. */
export const WAVE_COUNT = 4;

/** Earliest moment the splash may leave, so at least one wave has travelled out. */
export const SPLASH_MIN_DURATION = 1800;

/** With Reduce Motion on there are no waves; keep the logo up this long. */
export const SPLASH_REDUCED_MOTION_DURATION = 900;

/** Exit: the logo lifts away first, then the canvas fades to reveal the app. */
export const SPLASH_EXIT = {
  content: { delay: 0, duration: 340 },
  canvas: { delay: 160, duration: 400 },
} as const satisfies Record<string, TimelineStep>;
