import { describe, expect, it } from '@jest/globals';

import type { ProfileRow } from '@/lib/supabase/database.types';

import {
  applyAccountChanges,
  blankAccount,
  isSetupComplete,
  toAccount,
  toProfileColumns,
  toTargetsColumns,
} from '../lib/profile-mapper';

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
  email: 'a@b.co',
  gender: null,
  bmr_kcal: null,
  maintenance_kcal: null,
  targets_source: null,
  targets_updated_at: null,
  formula_version: null,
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
  country: 'Pakistan',
  gender: 'Prefer not to say',
  targets_source: 'custom',
};

describe('toAccount', () => {
  it('maps a new user to an account that still needs setup', () => {
    const account = toAccount(freshRow, 'a@b.co');
    expect(account.profile).toBeNull();
    expect(account.targets).toBeNull();
    expect(account.targetsSource).toBe('recommended');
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
    expect(account.targetsSource).toBe('custom');
    expect(isSetupComplete(account)).toBe(true);
  });

  it('reads older free-text gender values and ignores unknown ones', () => {
    expect(toAccount(completedRow, 'a@b.co').details.gender).toBe('preferNotToSay');
    expect(toAccount({ ...completedRow, gender: 'Female' }, 'a@b.co').details.gender).toBe('female');
    expect(toAccount({ ...completedRow, gender: 'something else' }, 'a@b.co').details.gender).toBeNull();
  });

  it('treats a profile without setup_completed_at as unfinished', () => {
    expect(toAccount({ ...completedRow, setup_completed_at: null }, 'a@b.co').profile).toBeNull();
  });

  it('uses the sign-up name when the row has none', () => {
    expect(toAccount({ ...freshRow, full_name: '' }, 'a@b.co', 'From Metadata').fullName).toBe('From Metadata');
  });
});

describe('changes', () => {
  const account = toAccount(completedRow, 'a@b.co');

  it('sends only the columns that changed', () => {
    expect(toProfileColumns({ fullName: '  New Name ', details: { city: 'Lahore' } })).toEqual({
      full_name: 'New Name',
      city: 'Lahore',
    });
  });

  it('clears optional fields with an empty value', () => {
    expect(toProfileColumns({ details: { phone: null, gender: null } })).toEqual({ phone: '', gender: '' });
  });

  it('maps body, targets and how they were made', () => {
    expect(
      toProfileColumns({
        profile: { weightKg: 70.2 },
        targets: { calories: 2000.4, proteinGrams: 120.6, carbsGrams: 230, fatGrams: 60 },
        targetsSource: 'custom',
        bmrKcal: 1500.7,
      }),
    ).toEqual({
      weight_kg: 70.2,
      calorie_target: 2000,
      protein_target_g: 121,
      carbs_target_g: 230,
      fat_target_g: 60,
      targets_source: 'custom',
      bmr_kcal: 1501,
    });
  });

  it('applies an edit locally exactly as the server will', () => {
    const updated = applyAccountChanges(account, { details: { city: 'Lahore' }, profile: { weightKg: 62 } });
    expect(updated.details.city).toBe('Lahore');
    expect(updated.details.country).toBe('Pakistan');
    expect(updated.profile?.weightKg).toBe(62);
    expect(updated.profile?.heightCm).toBe(163);
  });

  it('never invents a profile for an account without setup', () => {
    expect(applyAccountChanges(blankAccount('u2', 'x@y.z'), { profile: { weightKg: 60 } }).profile).toBeNull();
  });

  it('rounds targets to whole numbers', () => {
    expect(toTargetsColumns({ calories: 1650.4, proteinGrams: 114.6, carbsGrams: 180, fatGrams: 49.5 })).toEqual({
      calorie_target: 1650,
      protein_target_g: 115,
      carbs_target_g: 180,
      fat_target_g: 50,
    });
  });
});
