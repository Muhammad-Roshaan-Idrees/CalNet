/** Site-wide facts. Edit here; every page reads from this file. */
export const SITE = {
  name: 'CalNet',
  url: 'https://calnet.tech',
  title: 'CalNet: nutrition, fitness and expert care in one app',
  description:
    'CalNet works out your daily calories and macros, helps you log meals and workouts, and connects you with verified nutrition and fitness experts. Free for Android.',
  contactEmail: 'hello@calnet.tech',
  supportEmail: 'support@calnet.tech',
  privacyEmail: 'privacy@calnet.tech',
} as const;

export const NAV_LINKS = [
  { label: 'Features', href: '/#features' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'FAQ', href: '/#faq' },
] as const;
