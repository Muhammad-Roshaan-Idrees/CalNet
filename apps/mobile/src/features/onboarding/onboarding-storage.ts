import AsyncStorage from '@react-native-async-storage/async-storage';

/** Versioned so a redesigned onboarding can be shown again by bumping the suffix. */
const ONBOARDING_SEEN_KEY = 'calnet:onboarding-seen:v1';

/** Whether this device has already finished or skipped onboarding. Fails closed to `false`. */
export async function readHasSeenOnboarding(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ONBOARDING_SEEN_KEY)) === 'true';
  } catch {
    return false;
  }
}

/** Remembers that onboarding is done. A storage failure only means it shows once more. */
export async function saveHasSeenOnboarding(): Promise<void> {
  try {
    await AsyncStorage.setItem(ONBOARDING_SEEN_KEY, 'true');
  } catch {
    // Non-critical: the worst case is onboarding appearing again next launch.
  }
}
