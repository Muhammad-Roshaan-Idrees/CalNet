import type { ImageContentPositionObject } from 'expo-image';

export type OnboardingSlideId = 'nutrition' | 'fitness' | 'experts';

/** A run of headline text; highlighted runs use the accent colour. */
export type HeadlineSegment = { text: string; isHighlighted?: boolean };

export type OnboardingSlide = {
  id: OnboardingSlideId;
  /** Short section label above the headline. */
  eyebrow: string;
  headline: readonly HeadlineSegment[];
  body: string;
  /** Metro asset id from `require`. */
  photo: number;
  photoDescription: string;
  /** Keeps faces in frame when the photo is cropped on short screens. */
  photoPosition: ImageContentPositionObject;
};

/** One slide per core module: Nutrition, Fitness, Expert care. */
export const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    id: 'nutrition',
    eyebrow: 'Nutrition',
    headline: [{ text: 'Know exactly what ' }, { text: 'fuels you.', isHighlighted: true }],
    body: 'Log meals in seconds from everyday and Pakistani foods, and watch calories and macros track against your daily targets.',
    photo: require('@/assets/images/onboarding/onboarding-nutrition.jpg'),
    photoDescription: 'A woman checking her lunch bowl on her phone',
    photoPosition: { top: '35%', left: '50%' },
  },
  {
    id: 'fitness',
    eyebrow: 'Fitness',
    headline: [{ text: 'Train with ' }, { text: 'a plan,', isHighlighted: true }, { text: ' not a guess.' }],
    body: 'Build your weekly routine, log every set, rep and kilo, and turn steady effort into visible progress.',
    photo: require('@/assets/images/onboarding/onboarding-fitness.jpg'),
    photoDescription: 'A man doing a dumbbell curl',
    photoPosition: { top: '28%', left: '50%' },
  },
  {
    id: 'experts',
    eyebrow: 'Expert care',
    headline: [{ text: 'Real experts,', isHighlighted: true }, { text: ' whenever you need them.' }],
    body: 'Book verified nutritionists and trainers for video consultations, then keep the conversation going in chat.',
    photo: require('@/assets/images/onboarding/onboarding-experts.jpg'),
    photoDescription: 'A doctor showing a patient results on a tablet',
    photoPosition: { top: '30%', left: '50%' },
  },
];
