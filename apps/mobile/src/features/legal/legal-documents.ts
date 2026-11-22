export type LegalDocumentKey = 'terms' | 'privacy';

type LegalDocument = {
  title: string;
  /** Paragraphs in reading order. */
  body: string[];
};

/**
 * Draft text for the FYP build. Replace with the reviewed policy before any public release.
 */
export const LEGAL_DOCUMENTS: Record<LegalDocumentKey, LegalDocument> = {
  terms: {
    title: 'Terms of Service',
    body: [
      'CalNet helps you log food, follow nutrition targets and book sessions with verified experts. It does not replace advice from a doctor.',
      'You are responsible for keeping your login details private and for the information you add to your account.',
      'Calorie and nutrient values, including AI photo estimates, are approximate. Check them before relying on them.',
      'We may suspend accounts that misuse the service or harm other users or experts.',
      'This is a draft for the final-year project build and will be replaced before public release.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'We store the details you give us, such as your name, email, body measurements and food diary, to calculate your targets and show your history.',
      'Meal photos you scan are sent to our AI provider only to identify the food, and are not used for advertising.',
      'Experts you book can see only what you choose to share with them.',
      'You can request deletion of your account and personal data at any time from Settings.',
      'This is a draft for the final-year project build and will be replaced before public release.',
    ],
  },
};

export function isLegalDocumentKey(value: unknown): value is LegalDocumentKey {
  return value === 'terms' || value === 'privacy';
}
