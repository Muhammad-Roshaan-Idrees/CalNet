import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';

import type { Account } from '@/features/auth/auth-types';
import { toAuthError } from '@/features/auth/lib/auth-errors';
import type { NutritionTargets } from '@/features/nutrition/nutrition-types';
import { supabase } from '@/lib/supabase/client';

import { toAccount, toProfileSetupUpdate, toTargetsUpdate } from '../lib/profile-mapper';
import type { UserProfile } from '../profile-types';

const CACHE_KEY_PREFIX = 'calnet:account:v1:';

/**
 * Loads the signed-in user's account. The last good copy is kept on the device so the app
 * opens offline; the server copy replaces it whenever the network is available.
 */
export async function loadAccount(user: User): Promise<Account> {
  const email = user.email ?? '';
  const fallbackName = typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '';
  const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();

  if (error) {
    const cached = await readCachedAccount(user.id);
    if (cached) return cached;
    throw toAuthError(error);
  }

  const account: Account = data
    ? toAccount(data, email, fallbackName)
    : { id: user.id, email, fullName: fallbackName, profile: null, targets: null };
  await writeCachedAccount(account);
  return account;
}

export async function readCachedAccount(userId: string): Promise<Account | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY_PREFIX + userId);
    return raw ? (JSON.parse(raw) as Account) : null;
  } catch {
    return null;
  }
}

async function writeCachedAccount(account: Account): Promise<void> {
  try {
    await AsyncStorage.setItem(CACHE_KEY_PREFIX + account.id, JSON.stringify(account));
  } catch {
    // Non-critical: the next launch simply reads from the server again.
  }
}

export async function clearCachedAccount(userId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(CACHE_KEY_PREFIX + userId);
  } catch {
    // Ignore: the cache is only an offline convenience.
  }
}

/** Saves the setup answers and targets; upsert so it also works if the sign-up trigger was missed. */
export async function saveProfileSetup(
  account: Account,
  profile: UserProfile,
  targets: NutritionTargets,
): Promise<Account> {
  const { error } = await supabase
    .from('profiles')
    .upsert({ id: account.id, full_name: account.fullName, ...toProfileSetupUpdate(profile, targets, new Date().toISOString()) });
  if (error) throw toAuthError(error);

  const updated: Account = { ...account, profile, targets };
  await writeCachedAccount(updated);
  return updated;
}

export async function saveTargets(account: Account, targets: NutritionTargets): Promise<Account> {
  const { error } = await supabase.from('profiles').update(toTargetsUpdate(targets)).eq('id', account.id);
  if (error) throw toAuthError(error);

  const updated: Account = { ...account, targets };
  await writeCachedAccount(updated);
  return updated;
}
