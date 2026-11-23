import type { ImageSource } from 'expo-image';

export type OnboardingSlide = {
  key: string;
  /** Benefit in 20 characters or fewer, so it sits on one line on a standard phone. */
  title: string;
  /** One sentence, fourteen words or fewer: what it does for the person. */
  body: string;
  /** Photo for the card. Until provided, the card is an empty slot. */
  image?: ImageSource;
  /** What the photo must show. Shown on the empty slot in development builds only. */
  photoBrief: string;
};

/**
 * To add photos: put them in assets/images/onboarding/ and set `image`, e.g.
 *   image: require('@/assets/images/onboarding/portions.jpg'),
 * Portrait, 4:5, at least 1080 x 1350, JPEG under 400 KB. The card crops to fill.
 */
export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    key: 'portions',
    image: require('@/assets/images/onboarding/portions.jpg'),
    title: 'Log real portions',
    body: 'Roti, daal, biryani or a salad: log it the way you actually eat it.',
    photoBrief: 'Top-down home meal: rotis, daal, salad, on a real table',
  },
  {
    key: 'scan',
    image: require('@/assets/images/onboarding/scan.jpg'),
    title: 'Just take a photo',
    body: 'Take a photo and CalNet suggests the food and portion. You confirm it.',
    photoBrief: 'Hand holding a phone over a plate, taking its photo',
  },
  {
    key: 'targets',
    image: require('@/assets/images/onboarding/targets.jpg'),
    title: 'Targets made for you',
    body: 'Daily calories and macros worked out from your age, height, weight and goal.',
    photoBrief: 'Person preparing a balanced meal in a home kitchen',
  },
  {
    key: 'experts',
    image: require('@/assets/images/onboarding/experts.jpg'),
    title: 'Talk to real experts',
    body: 'Book verified nutritionists and trainers when you want a second opinion.',
    photoBrief: 'Nutritionist on a video call, warm and natural light',
  },
];
