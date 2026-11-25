import type { UserAccount } from '../auth-types';

/**
 * Seed account for demos while the app runs on the in-memory auth API.
 * Test value only — replaced by Supabase Auth.
 */
export const DEMO_ACCOUNT = {
  email: 'demo@calnet.app',
  password: 'CalNetDemo2026!',
} as const;

export const SEED_USERS: UserAccount[] = [
  {
    id: 'user_demo',
    fullName: 'Ayesha Khan',
    email: DEMO_ACCOUNT.email,
    provider: 'email',
    roles: ['customer'],
    isEmailVerified: true,
    profile: {
      dateOfBirth: '1999-04-12',
      sex: 'female',
      heightCm: 163,
      weightKg: 64,
      activityLevel: 'light',
      goal: 'lose',
    },
    targets: { calories: 1650, proteinGrams: 115, carbsGrams: 180, fatGrams: 50 },
  },
];
