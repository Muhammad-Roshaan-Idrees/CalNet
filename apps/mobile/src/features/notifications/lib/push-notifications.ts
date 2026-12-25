import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase/client';

const db = supabase as any;

// Show notifications even when the app is open in the foreground.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export type PushEnableResult =
  | { ok: true; tokenSaved: boolean; message: string }
  | { ok: false; message: string };

function getEasProjectId(): string | undefined {
  return Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'CalNet',
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
  });
}

async function registerCurrentToken(projectId: string): Promise<string | null> {
  const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId });
  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  const { error } = await db.rpc('register_push_token', {
    p_token: tokenResponse.data,
    p_platform: platform,
  });
  return error ? (error.message ?? 'Could not register this phone for notifications.') : null;
}

export async function isPushPermissionGranted(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

export async function enablePushNotifications(): Promise<PushEnableResult> {
  if (Platform.OS === 'web') {
    return { ok: false, message: 'Push notifications are only available on mobile devices.' };
  }

  await ensureAndroidChannel();

  const existing = await Notifications.getPermissionsAsync();
  let finalStatus = existing.status;

  if (finalStatus !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    finalStatus = requested.status;
  }

  if (finalStatus !== 'granted') {
    return { ok: false, message: 'Notification permission was denied. Enable it in phone Settings.' };
  }

  if (!Device.isDevice) {
    return { ok: true, tokenSaved: false, message: 'Notifications allowed (push token requires a real phone).' };
  }

  const projectId = getEasProjectId();
  if (!projectId) {
    return { ok: true, tokenSaved: false, message: 'Permission granted. Run eas init to link a push projectId.' };
  }

  try {
    const errMsg = await registerCurrentToken(projectId);
    if (errMsg) return { ok: false, message: errMsg };
    return { ok: true, tokenSaved: true, message: 'Push notifications turned on' };
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Could not get a push token on this build.';
    return { ok: false, message };
  }
}

/**
 * Silently re-registers this device's push token after sign-in / app restore
 * when OS permission is already granted (no prompt, no toast, non-blocking).
 */
export async function syncPushTokenIfGranted(): Promise<void> {
  if (Platform.OS === 'web' || !Device.isDevice) return;
  const projectId = getEasProjectId();
  if (!projectId) return;

  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
    await ensureAndroidChannel();
    await registerCurrentToken(projectId);
  } catch {
    // Non-blocking: retried on next sign-in or foreground restore.
  }
}

/**
 * Removes this phone's push token for the signed-in user before signing out,
 * so a shared device stops receiving the previous account's notifications.
 */
export async function unregisterPushToken(): Promise<void> {
  if (Platform.OS === 'web' || !Device.isDevice) return;
  const projectId = getEasProjectId();
  if (!projectId) return;

  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
    const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId });
    await db.from('push_tokens').delete().eq('token', tokenResponse.data);
  } catch {
    // Non-blocking: never prevent sign-out when offline or when no token exists.
  }
}