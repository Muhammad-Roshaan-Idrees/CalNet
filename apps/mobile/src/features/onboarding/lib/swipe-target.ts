/** A drag past this share of the screen width turns the page, like standard pagers. */
export const DISTANCE_THRESHOLD = 0.16;
/** A flick faster than this (px/s) turns the page however short it was. */
export const VELOCITY_THRESHOLD = 350;

/**
 * Where the pager settles after a swipe.
 * @param origin page the swipe started on
 * @param dragFraction finger travel as a fraction of the page width (negative = towards the next page)
 * @param velocityX release speed in px/s (negative = towards the next page)
 */
export function resolveSwipeTarget(origin: number, dragFraction: number, velocityX: number, lastIndex: number): number {
  'worklet';
  let target = origin;
  if (-dragFraction > DISTANCE_THRESHOLD || -velocityX > VELOCITY_THRESHOLD) target = origin + 1;
  else if (dragFraction > DISTANCE_THRESHOLD || velocityX > VELOCITY_THRESHOLD) target = origin - 1;
  return Math.min(Math.max(target, 0), lastIndex);
}
