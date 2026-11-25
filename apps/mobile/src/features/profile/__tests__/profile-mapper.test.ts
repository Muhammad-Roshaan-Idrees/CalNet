import { describe, expect, it } from '@jest/globals';

import type { ProfileRow } from '@/lib/supabase/database.types';

import { isSetupComplete, toAccount, toProfileSetupUpdate, toTargetsUpdate } from '../lib/profile-mapper';

const freshRow: ProfileRow = {
  id: 'u1',
  full_name: 'Ayesha Khan',
  date_of_birth: null,
  sex: null,
  height_cm: null,
  weight_kg: null,
  activity_level: null,
  goal: null,
  calorie_target: null,
  protein_target_g: null,
  carbs_target_g: null,
  fat_target_g: null,
  country: null,
  city: null,
  phone: null,
  avatar_url: null,
  setup_completed_at: null,
  created_at: '2026-11-26T00:00:00Z',
  updated_at: '2026-11-26T00:00:00Z',
};

const completedRow: ProfileRow = {
  ...freshRow,
  date_of_birth: '1999-04-12',
  sex: 'female',
  // Postgres numeric arrives as a string from PostgREST.
  height_cm: '163.0' as unknown as number,
  weight_kg: 64.5,
  activity_level: 'light',
  goal: 'lose',
  calorie_target: 1650,
  protein_target_g: 115,
  carbs_target_g: 180,
  fat_target_g: 50,
  setup_completed_at: '2026-11-26T10:00:00Z',
};

describe('toAccount', () => {
  it('maps a new user to an account that still needs setup', () => {
    const account = toAccount(freshRow, 'a@b.co');
    expect(account).toEqual({ id: 'u1', email: 'a@b.co', fullName: 'Ayesha Khan', profile: null, targets: null });
    expect(isSetupComplete(account)).toBe(false);
  });

  it('maps a finished setup, converting numeric strings', () => {
    const account = toAccount(completedRow, 'a@b.co');
    expect(account.profile).toEqual({
      dateOfBirth: '1999-04-12',
      sex: 'female',
      heightCm: 163,
      weightKg: 64.5,
      activityLevel: 'light',
      goal: 'lose',
    });
    expect(account.targets).toEqual({ calories: 1650, proteinGrams: 115, carbsGrams: 180, fatGrams: 50 });
    expect(isSetupComplete(account)).toBe(true);
  });

  it('treats a profile without setup_completed_at as unfinished', () => {
    expect(toAccount({ ...completedRow, setup_completed_at: null }, 'a@b.co').profile).toBeNull();
  });

  it('uses the sign-up name when the row has none', () => {
    expect(toAccount({ ...freshRow, full_name: '' }, 'a@b.co', 'From Metadata').fullName).toBe('From Metadata');
  });
});

describe('updates', () => {
  it('rounds targets to whole numbers', () => {
    expect(toTargetsUpdate({ calories: 1650.4, proteinGrams: 114.6, carbsGrams: 180, fatGrams: 49.5 })).toEqual({
      calorie_target: 1650,
      protein_target_g: 115,
      carbs_target_g: 180,
      fat_target_g: 50,
    });
  });

  it('writes every setup column and the completion time', () => {
    const update = toProfileSetupUpdate(
      { dateOfBirth: '1999-04-12', sex: 'male', heightCm: 180, weightKg: 80, activityLevel: 'active', goal: 'gain' },
      { calories: 3000, proteinGrams: 128, carbsGrams: 400, fatGrams: 83 },
      '2026-11-26T10:00:00Z',
    );
    expect(update).toMatchObject({ sex: 'male', height_cm: 180, goal: 'gain', setup_completed_at: '2026-11-26T10:00:00Z' });
  });
});
