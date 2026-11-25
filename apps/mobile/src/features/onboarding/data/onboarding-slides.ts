import type { ImageContentPositionObject, ImageSource } from 'expo-image';

export type OnboardingSlideId = 'nutrition' | 'fitness' | 'experts';

/** A run of headline text; emphasised runs use the bold display weight. */
export type HeadlineSegment = { text: string; isEmphasized?: boolean };

export type OnboardingSlide = {
  id: OnboardingSlideId;
  photo: ImageSource;
  photoDescription: string;
  /** Keeps faces in frame when the photo is cropped on short screens. */
  photoPosition: ImageContentPositionObject;
  headline: readonly HeadlineSegment[];
  body: string;
};

/**
 * One slide per core module (M3 Nutrition, M4 Fitness, M5 Experts). Copy and chip data
 * must only show features in the 24 Nov feature baseline.
 */
export const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    id: 'nutrition',
    photo: require('@/assets/images/onboarding/onboarding-nutrition.jpg'),
    photoDescription: 'A woman scanning her lunch bowl with her phone',
    photoPosition: { top: '35%', left: '50%' },
    headline: [{ text: 'Track every ' }, { text: 'bite', isEmphasized: true }, { text: ', effortlessly' }],
    body: 'Snap a photo or search, and your calories and macros update as you go.',
  },
  {
    id: 'fitness',
    photo: require('@/assets/images/onboarding/onboarding-fitness.jpg'),
    photoDescription: 'A man doing a dumbbell curl',
    photoPosition: { top: '30%', left: '50%' },
    headline: [{ text: 'Move more, see real ' }, { text: 'progress', isEmphasized: true }],
    body: 'Build your own plans, schedule your week and log every set, rep and kilo.',
  },
  {
    id: 'experts',
    photo: require('@/assets/images/onboarding/onboarding-experts.jpg'),
    photoDescription: 'A doctor showing a patient results on a tablet',
    photoPosition: { top: '30%', left: '50%' },
    headline: [{ text: 'Expert', isEmphasized: true }, { text: ' advice, on your schedule' }],
    body: 'Book video consultations with certified dietitians, trainers and doctors.',
  },
];
