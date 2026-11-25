import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from './database.types';

/** Where the session is saved on the device. Fixed, so offline start-up can read it directly. */
export const AUTH_STORAGE_KEY = 'calnet-auth';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_KEY;

/** False when the build was made without the Supabase values (see apps/mobile/.env.example). */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

if (!isSupabaseConfigured) {
  console.error('CalNet: EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY are missing. Copy .env.example to .env.');
}

/**
 * The one Supabase client. The session is saved on the device, so a signed-in user
 * opens straight into the app, even offline.
 */
export const supabase = createClient<Database>(
  // A missing config must not crash the app at launch: requests fail with a clear message instead.
  supabaseUrl ?? 'https://missing-config.invalid',
  supabaseKey ?? 'missing-key',
  {
    auth: {
      storage: AsyncStorage,
      storageKey: AUTH_STORAGE_KEY,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

// Refresh tokens only while the app is in the foreground (Supabase's guidance for React Native).
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
}
