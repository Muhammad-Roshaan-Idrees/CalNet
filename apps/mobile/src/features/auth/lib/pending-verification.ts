import AsyncStorage from '@react-native-async-storage/async-storage';

const PENDING_VERIFICATION_KEY = 'calnet:pending-verification:v1';

/** Remembers an unfinished sign-up, so reopening the app returns to the code screen. */
export async function readPendingVerificationEmail(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(PENDING_VERIFICATION_KEY);
  } catch {
    return null;
  }
}

export async function savePendingVerificationEmail(email: string | null): Promise<void> {
  try {
    if (email) await AsyncStorage.setItem(PENDING_VERIFICATION_KEY, email);
    else await AsyncStorage.removeItem(PENDING_VERIFICATION_KEY);
  } catch {
    // Non-critical: at worst the user signs in again to get a new code.
  }
}
