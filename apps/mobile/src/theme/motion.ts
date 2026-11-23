import { Easing } from 'react-native-reanimated';

/**
 * Motion tokens. Durations follow distance and consequence: feedback is near-instant,
 * state changes are quick, and only the one focal moment per flow takes longer.
 */
export const motion = {
  duration: {
    /** Acknowledging a tap: tick, dot, press. */
    feedback: 150,
    /** A control changing state: sliding highlight, meter fill. */
    state: 240,
    /** The one authored moment in a flow (setup progress filling in). */
    focal: 550,
  },
  /** Confident deceleration for arrivals; no bounce. */
  easeOut: Easing.bezier(0.16, 1, 0.3, 1),
} as const;
