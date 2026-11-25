type TimelineStep = {
  /** Start time from mount, in ms. */
  delay: number;
  duration: number;
};

/**
 * The splash intro, step by step:
 * the mark lands with a quarter-turn settle, pulse rings start breathing out from it,
 * the wordmark rises letter by letter, then the tagline fades up.
 */
export const SPLASH_TIMELINE = {
  canvas: { delay: 0, duration: 900 },
  mark: { delay: 120, duration: 820 },
  pulses: { delay: 560, duration: 2400 },
  wordmark: { delay: 640, duration: 560 },
  tagline: { delay: 1180, duration: 420 },
} as const satisfies Record<string, TimelineStep>;

/** Delay between each wordmark letter. */
export const WORDMARK_LETTER_STAGGER = 45;

/** Rings emitted per pulse cycle; they are spread evenly across `pulses.duration`. */
export const PULSE_RING_COUNT = 3;

/** Earliest moment the splash may leave, so the intro always reads as finished. */
export const SPLASH_MIN_DURATION = 1900;

/** If start-up is still running after this, a quiet "preparing" hint appears. */
export const SPLASH_SLOW_HINT_DELAY = 2600;

/** With Reduce Motion on, everything appears at once; keep the brand up this long. */
export const SPLASH_REDUCED_MOTION_DURATION = 900;

/** Exit: the content lifts away first, then the canvas fades to reveal the app. */
export const SPLASH_EXIT = {
  content: { delay: 0, duration: 320 },
  canvas: { delay: 140, duration: 380 },
} as const satisfies Record<string, TimelineStep>;
