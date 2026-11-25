import { MOTION } from '@/theme';

type TimelineStep = {
  /** Start time from mount, in ms. */
  delay: number;
  duration: number;
};

/**
 * The splash intro, step by step. Mirrors the "Motion storyboard" artboard in the
 * design file; change both together.
 */
export const SPLASH_TIMELINE = {
  backdrop: { delay: 0, duration: 600 },
  logoMark: { delay: 150, duration: 350 },
  wordmarkReveal: { delay: 500, duration: 650 },
  tagline: { delay: 900, duration: MOTION.surfaceEnter },
  progressGroup: { delay: 1100, duration: MOTION.surfaceEnter },
  progressFill: { delay: 1200, duration: 900 },
} as const satisfies Record<string, TimelineStep>;

/** When the intro has fully played and the app may move on. */
export const SPLASH_INTRO_DURATION = 2100;

/** With Reduce Motion on, everything appears at once; keep the brand up this long. */
export const SPLASH_REDUCED_MOTION_DURATION = 1200;

export const SPLASH_EXIT_DURATION = MOTION.surfaceExit;

/** Distance (px) the tagline rises while fading in. */
export const SPLASH_RISE_DISTANCE = 12;
