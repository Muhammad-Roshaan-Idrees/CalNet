/** Shared durations (ms). Exits are faster than entrances. */
export const MOTION = {
  pressFeedback: 120,
  short: 180,
  medium: 280,
  long: 600,
  /** Sheets, modals and elements entering the screen. */
  surfaceEnter: 260,
  /** Elements leaving the screen. */
  surfaceExit: 180,
  /** Progress arcs, rings and bars filling on mount. */
  gaugeFill: 450,
} as const;

/** Cubic-bezier control points `[x1, y1, x2, y2]`, framework-agnostic. */
export type BezierCurve = readonly [number, number, number, number];

/** Shared easing curves. Use with `Easing.bezier(...EASING.x)` in Reanimated. */
export const EASING = {
  /** Decelerate: things arriving on screen. */
  enter: [0.2, 0, 0, 1],
  /** Accelerate: things leaving the screen. */
  exit: [0.3, 0, 1, 1],
  /** Long, smooth settle for gauges, fills and reveals. */
  emphasized: [0.22, 1, 0.36, 1],
} as const satisfies Record<string, BezierCurve>;
