/**
 * Scroll-driven motion for the onboarding pager. `progress` is the pager position in pages
 * (0 = first slide, 1.5 = halfway between the second and third). Every layer reads the same
 * value, so the whole screen moves with the user's finger rather than on timers.
 */

/**
 * How far this slide is from the centre: 0 when centred, -1 when the next page is
 * centred, +1 when the previous page is centred.
 */
export function slideDistance(progress: number, index: number): number {
  'worklet';
  return progress - index;
}

/**
 * Parallax factors as a fraction of the screen width. Positive layers lag behind the page
 * (feel further away); negative layers lead it (feel closer).
 */
export const PARALLAX = {
  photo: 0.26,
  eyebrow: 0.06,
  headline: 0.12,
  body: 0.18,
  card: -0.16,
  pin: -0.34,
} as const;

/** Extra photo width on each side so the parallax never reveals the card edge. */
export const PHOTO_BLEED = PARALLAX.photo;

/** Photo zoom when the slide is fully off-centre; it settles to 1 as it arrives. */
export const PHOTO_OFFCENTRE_SCALE = 1.1;
