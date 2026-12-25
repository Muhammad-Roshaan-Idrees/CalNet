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

export async function isPushPermissionGranted(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

export async function enablePushNotifications(): Promise<PushEnableResult> {
  if (Platform.OS === 'web') {
    return { ok: false, message: 'Push notifications are only available on mobile devices.' };
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'CalNet',
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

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

  const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
  if (!projectId) {
    return { ok: true, tokenSaved: false, message: 'Permission granted. Run eas init to link a push projectId.' };
  }

  try {
    const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId });
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    const { error } = await db.rpc('register_push_token', {
      p_token: tokenResponse.data,
      p_platform: platform,
    });
    if (error) {
      return { ok: false, message: error.message ?? 'Could not register this phone for notifications.' };
    }
    return { ok: true, tokenSaved: true, message: 'Push notifications turned on' };
  } catch (e: any) {
    return { ok: false, message: e?.message ?? 'Could not get a push token on this build.' };
  }
}