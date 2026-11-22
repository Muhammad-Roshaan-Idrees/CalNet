import AsyncStorage from '@react-native-async-storage/async-storage';

// Bump the version to show onboarding again after a major redesign.
const ONBOARDING_STORAGE_KEY = 'calnet.onboarding.v1';

export async function readHasOnboarded(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ONBOARDING_STORAGE_KEY)) === 'done';
  } catch {
    // Storage failure should never block the app; worst case onboarding shows again.
    return false;
  }
}

/** Development and demo use: show onboarding again on the next visit. */
export async function clearOnboarded(): Promise<void> {
  try {
    await AsyncStorage.removeItem(ONBOARDING_STORAGE_KEY);
  } catch {
    // Non-fatal: the in-memory state still sends the user back to onboarding.
  }
}

export async function markOnboarded(): Promise<void> {
  try {
    await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, 'done');
  } catch {
    // Non-fatal: the in-memory state still moves the user on.
  }
}
