import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';

import type { Account } from '@/features/auth/auth-types';
import { calculatePlan, FORMULA_VERSION } from '@/features/nutrition/lib/nutrition-targets';
import type { NutritionTargets } from '@/features/nutrition/nutrition-types';
import { clearOutbox, hasPending, type MergeRule } from '@/lib/offline/outbox';
import { commitChange, registerOutboxHandler, type CommitResult } from '@/lib/offline/sync-engine';
import { supabase } from '@/lib/supabase/client';
import type { Json } from '@/lib/supabase/database.types';
import { RemoteError, toRemoteError } from '@/lib/supabase/remote-error';
import { createUuid } from '@/lib/uuid';

import {
  applyAccountChanges,
  blankAccount,
  toAccount,
  toProfileColumns,
  toTargetsColumns,
  PROFILE_SELECT_COLUMNS,
  type AccountChanges,
} from '../lib/profile-mapper';
import type { UserProfile } from '../profile-types';

/**
 * The account, local-first: every change is applied on the phone straight away and reaches
 * Supabase through the offline outbox (immediately when online, later when not).
 */

const CACHE_KEY_PREFIX = 'calnet:account:v2:';
const PROFILE_KINDS = ['profile.setup', 'profile.update', 'profile.avatar'] as const;
const AVATAR_BUCKET = 'avatars';

// ---------------------------------------------------------------------------------------
// Loading and the device cache
// ---------------------------------------------------------------------------------------

export async function loadAccount(user: User): Promise<Account> {
  const email = user.email ?? '';
  const fallbackName = typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '';
  const cached = await readCachedAccount(user.id);

  // Unsynced edits on this phone are newer than the server copy; keep them until they sync.
  if (cached && (await hasPending(user.id, PROFILE_KINDS))) return cached;

  const { data, error, status } = await supabase
  .from('profiles')
  .select(PROFILE_SELECT_COLUMNS)
  .eq('id', user.id)
  .maybeSingle();
  if (error) {
    if (cached) return cached;
    throw toRemoteError(error, status);
  }

  const account = data ? toAccount(data, email, fallbackName) : blankAccount(user.id, email, fallbackName);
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
    // Non-critical: the next launch reads from the server again.
  }
}

export async function clearCachedAccount(userId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(CACHE_KEY_PREFIX + userId);
  } catch {
    // Ignore: the cache is only an offline convenience.
  }
}

// ---------------------------------------------------------------------------------------
// Changes (each also registered with the outbox, so it can be sent later)
// ---------------------------------------------------------------------------------------

type SetupPayload = {
  profile: UserProfile;
  targets: NutritionTargets;
  bmrKcal: number;
  maintenanceKcal: number;
  measurementId: string;
};

type UpdatePayload = { columns: Record<string, unknown>; measurementId: string | null };

type AvatarPayload = { userId: string; localUri: string | null; mimeType: string; base64?: string };

export type SaveResult = { account: Account; commit: CommitResult };

/** Finishes profile setup with the recommended plan (targets are never typed by a new user). */
export async function completeSetup(account: Account, profile: UserProfile): Promise<SaveResult> {
  const plan = calculatePlan(profile);
  const payload: SetupPayload = {
    profile,
    targets: plan.targets,
    bmrKcal: plan.bmrKcal,
    maintenanceKcal: plan.maintenanceKcal,
    measurementId: createUuid(),
  };
  const commit = await commitChange(account.id, 'profile.setup', payload);
  const updated: Account = { ...account, profile, targets: plan.targets, targetsSource: 'recommended' };
  await writeCachedAccount(updated);
  return { account: updated, commit };
}

/** Any profile edit. A changed weight or height is also added to the measurement history. */
export async function updateAccount(account: Account, changes: AccountChanges): Promise<SaveResult> {
  const columns = toProfileColumns(changes);
  const touchesBody = changes.profile?.weightKg !== undefined || changes.profile?.heightCm !== undefined;
  const payload: UpdatePayload = { columns, measurementId: touchesBody ? createUuid() : null };
  const commit = await commitChange(account.id, 'profile.update', payload, { merge: mergeProfileUpdates });
  const updated = applyAccountChanges(account, changes);
  await writeCachedAccount(updated);
  return { account: updated, commit };
}

/** Recalculates recommended targets after body or goal changes (unless they are custom). */
export function withRecommendedTargets(account: Account, changes: AccountChanges): AccountChanges {
  if (!account.profile) return changes;
  const nextProfile = { ...account.profile, ...changes.profile };
  const plan = calculatePlan(nextProfile);
  const keepCustom = (changes.targetsSource ?? account.targetsSource) === 'custom' && !changes.targets;
  return {
    ...changes,
    bmrKcal: plan.bmrKcal,
    maintenanceKcal: plan.maintenanceKcal,
    ...(keepCustom ? {} : { targets: changes.targets ?? plan.targets }),
  };
}

/** Sets (or removes, with null) the profile photo. Shown at once; uploaded when online. */
export async function setAvatar(account: Account, localUri: string | null, mimeType = 'image/jpeg', base64?: string): Promise<SaveResult> {
  const payload: AvatarPayload = { userId: account.id, localUri, mimeType, base64 };
  const commit = await commitChange(account.id, 'profile.avatar', payload, { merge: (_waiting, incoming) => incoming });
  const updated = applyAccountChanges(account, { details: { avatarUrl: localUri } });
  await writeCachedAccount(updated);
  return { account: updated, commit };
}

/** Two plain edits merge into one; edits that add a measurement stay separate to keep history. */
const mergeProfileUpdates: MergeRule = (waiting, incoming) => {
  const before = waiting.payload as UpdatePayload;
  const after = incoming.payload as UpdatePayload;
  if (before.measurementId || after.measurementId) return null;
  return { ...waiting, payload: { columns: { ...before.columns, ...after.columns }, measurementId: null } };
};

// ---------------------------------------------------------------------------------------
// How each queued change reaches Supabase
// ---------------------------------------------------------------------------------------

registerOutboxHandler('profile.setup', async (raw) => {
  const payload = raw as SetupPayload;
  const targets = toTargetsColumns(payload.targets);
  const { error, status } = await supabase.rpc('complete_profile_setup', {
    p_date_of_birth: payload.profile.dateOfBirth,
    p_sex: payload.profile.sex,
    p_height_cm: payload.profile.heightCm,
    p_weight_kg: payload.profile.weightKg,
    p_activity_level: payload.profile.activityLevel,
    p_goal: payload.profile.goal,
    p_bmr_kcal: payload.bmrKcal,
    p_maintenance_kcal: payload.maintenanceKcal,
    p_calorie_target: targets.calorie_target,
    p_protein_target_g: targets.protein_target_g,
    p_carbs_target_g: targets.carbs_target_g,
    p_fat_target_g: targets.fat_target_g,
    p_measurement_id: payload.measurementId,
    p_formula_version: FORMULA_VERSION,
  });
  if (error) throw toRemoteError(error, status);
});

registerOutboxHandler('profile.update', async (raw) => {
  const payload = raw as UpdatePayload;
  const { error, status } = await supabase.rpc('update_my_profile', {
    p_changes: payload.columns as Json,
    p_measurement_id: payload.measurementId ?? undefined,
  });
  if (error) throw toRemoteError(error, status);
});

registerOutboxHandler('profile.avatar', async (raw) => {
  const payload = raw as AvatarPayload;
  const folder = payload.userId;
  const existing = await listAvatarFiles(folder).catch(() => [] as string[]);

  let publicUrl = '';
  if (payload.localUri) {
    const safeMime = payload.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
    const extension = safeMime === 'image/png' ? 'png' : 'jpg';
    const fileName = `avatar-${Date.now()}.${extension}`;
    const path = `${folder}/${fileName}`;

    if (!payload.base64) throw new RemoteError('Please choose the photo again.', false);
    const bytes = base64ToBytes(payload.base64);

    const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, bytes, {
      contentType: safeMime,
      upsert: true,
    });
    if (error) {
      console.warn('CalNet avatar upload error:', error);
      throw toRemoteError(error, statusOf(error));
    }
    publicUrl = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl;
  }

  const { error, status } = await supabase.rpc('update_my_profile', { p_changes: { avatar_url: publicUrl } });
  if (error) {
    console.warn('CalNet avatar profile save error:', error);
    throw toRemoteError(error, status);
  }

  // Old photos are removed only after the new one is live.
  if (existing.length > 0) {
    await supabase.storage
      .from(AVATAR_BUCKET)
      .remove(existing.map((name) => `${folder}/${name}`))
      .catch((err) => { if (__DEV__) console.warn('CalNet: avatar cleanup failed:', err); });
  }
});

async function listAvatarFiles(folder: string): Promise<string[]> {
  const { data, error } = await supabase.storage.from(AVATAR_BUCKET).list(folder);
  if (error) throw toRemoteError(error, statusOf(error));
  return (data ?? []).map((file) => file.name);
}

function statusOf(error: unknown): number | undefined {
  const value = (error as { statusCode?: unknown; status?: unknown }) ?? {};
  const raw = value.statusCode ?? value.status;
  const parsed = typeof raw === 'string' ? Number(raw) : raw;
  return typeof parsed === 'number' && !Number.isNaN(parsed) ? parsed : undefined;
}

// ---------------------------------------------------------------------------------------
// Account deletion (online only: it must be confirmed by the server)
// ---------------------------------------------------------------------------------------

export async function deleteAccount(account: Account): Promise<void> {
  const files = await listAvatarFiles(account.id).catch(() => [] as string[]);
  if (files.length > 0) {
    await supabase.storage.from(AVATAR_BUCKET).remove(files.map((name) => `${account.id}/${name}`));
  }
  const { error, status } = await supabase.rpc('delete_my_account');
  if (error) throw toRemoteError(error, status);
  await clearCachedAccount(account.id);
  await clearOutbox(account.id);
}

function base64ToBytes(b64: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = b64.replace(/[^A-Za-z0-9+/=]/g, '');
  const pad = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  const out = new Uint8Array((clean.length * 3) / 4 - pad);
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = chars.indexOf(clean[i]);
    const b = chars.indexOf(clean[i + 1]);
    const c = chars.indexOf(clean[i + 2]);
    const d = chars.indexOf(clean[i + 3]);
    out[p++] = (a << 2) | (b >> 4);
    if (c >= 0 && p < out.length) out[p++] = ((b & 15) << 4) | (c >> 2);
    if (d >= 0 && p < out.length) out[p++] = ((c & 3) << 6) | d;
  }
  return out;
}
